import test from 'node:test';
import assert from 'node:assert/strict';
import {handle} from '../netlify/functions/stats.mjs';

// Almacén en memoria con la misma interfaz que @netlify/blobs que usa stats.mjs
const store=()=>{const m=new Map();return{m,
  get:async(k)=>m.has(k)?JSON.parse(m.get(k)):null,
  setJSON:async(k,v)=>{m.set(k,JSON.stringify(v))},
  delete:async(k)=>{m.delete(k)},
  list:async({prefix=''}={})=>({blobs:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))})}};
const mk=()=>({stats:store(),votes:store(),exists:async s=>s!=='nope',salt:'t'});
const post=(env,ip,body,now)=>handle(new Request('http://x/api/stats',{method:'POST',body:JSON.stringify(body)}),ip,{...env,now});
const get=(env,now)=>handle(new Request('http://x/api/stats'),'1.1.1.1',{...env,now});
const j=r=>r.json();

test('me gusta: una vez por persona, y se puede quitar',async()=>{
  const e=mk();
  assert.equal((await j(await post(e,'a',{slug:'m1',action:'like'}))).likes,1);
  assert.equal((await j(await post(e,'a',{slug:'m1',action:'like'}))).likes,1);
  assert.equal((await j(await post(e,'b',{slug:'m1',action:'like'}))).likes,2);
  assert.equal((await j(await post(e,'a',{slug:'m1',action:'unlike'}))).likes,1);
});
test('valoración: se puede cambiar y se mantiene la media',async()=>{
  const e=mk();
  await post(e,'a',{slug:'m1',action:'rate',value:5});
  const r=await j(await post(e,'a',{slug:'m1',action:'rate',value:3}));
  assert.equal(r.ratingCount,1);assert.equal(r.ratingSum,3);
  assert.equal((await post(e,'a',{slug:'m1',action:'rate',value:5.3})).status,400);
  assert.equal((await post(e,'a',{slug:'m1',action:'rate',value:0})).status,400);
});
test('descarga: una cada 24 h por persona',async()=>{
  const e=mk(),t=1e12;
  await post(e,'a',{slug:'m1',action:'download'},t);
  assert.equal((await j(await post(e,'a',{slug:'m1',action:'download'},t+1000))).downloads,1);
  assert.equal((await j(await post(e,'a',{slug:'m1',action:'download'},t+25*3600e3))).downloads,2);
});
test('«funciona / no funciona»: un voto por versión, cambiable',async()=>{
  const e=mk();
  let r=await j(await post(e,'a',{slug:'m1',action:'works',ver:'FM27',value:'ok'}));
  assert.deepEqual(r.works.FM27,{ok:1,ko:0});
  r=await j(await post(e,'a',{slug:'m1',action:'works',ver:'FM27',value:'ok'}));
  assert.deepEqual(r.works.FM27,{ok:1,ko:0});
  r=await j(await post(e,'a',{slug:'m1',action:'works',ver:'FM27',value:'ko'}));
  assert.deepEqual(r.works.FM27,{ok:0,ko:1});
  r=await j(await post(e,'b',{slug:'m1',action:'works',ver:'FM26',value:'ok'}));
  assert.deepEqual(r.works,{FM27:{ok:0,ko:1},FM26:{ok:1,ko:0}});
  assert.equal((await post(e,'a',{slug:'m1',action:'works',ver:'27',value:'ok'})).status,400);
  assert.equal((await post(e,'a',{slug:'m1',action:'works',ver:'FM27',value:'x'})).status,400);
});
test('fichas inexistentes, slug o acción inválidos',async()=>{
  const e=mk();
  assert.equal((await post(e,'a',{slug:'nope',action:'like'})).status,404);
  assert.equal((await post(e,'a',{slug:'../x',action:'like'})).status,400);
  assert.equal((await post(e,'a',{slug:'m1',action:'hack'})).status,400);
  assert.equal((await handle(new Request('http://x/api/stats',{method:'DELETE'}),'a',e)).status,405);
});
test('límite de 40 acciones por hora',async()=>{
  const e=mk(),t=1e12;let last;
  for(let i=0;i<41;i++)last=await post(e,'a',{slug:'m1',action:'like'},t+i);
  assert.equal(last.status,429);
  assert.equal((await post(e,'a',{slug:'m1',action:'like'},t+3601e3)).status,200);
});
test('GET devuelve todas las fichas desde el índice y lo reconstruye al caducar',async()=>{
  const e=mk(),t=1e12;
  await post(e,'a',{slug:'m1',action:'like'},t);await post(e,'a',{slug:'m2',action:'like'},t);
  let d=await j(await get(e,t+1000));
  assert.deepEqual(Object.keys(d).sort(),['m1','m2']);
  assert.ok(e.stats.m.has('_index'));
  // el índice no se incluye como ficha
  assert.ok(!('_index' in d));
  // un voto nuevo se refleja al instante
  await post(e,'b',{slug:'m1',action:'like'},t+2000);
  assert.equal((await j(await get(e,t+3000))).m1.likes,2);
  // si el índice se pierde, se reconstruye desde las fichas
  e.stats.m.delete('_index');
  assert.equal((await j(await get(e,t+4000))).m1.likes,2);
});

test('seguridad: sin salt, sin IP y desde otro sitio se rechaza; IPv6 cuenta por /64', async()=>{
  const e=mk();
  assert.equal((await post({...e,salt:undefined},'1.1.1.1',{slug:'a',action:'like'})).status,503);
  assert.equal((await post(e,'',{slug:'a',action:'like'})).status,400);
  const x=await handle(new Request('http://x/api/stats',{method:'POST',headers:{origin:'https://malo.example'},body:JSON.stringify({slug:'a',action:'like'})}),'1.1.1.1',{...e,now:1});
  assert.equal(x.status,403);
  const y=await handle(new Request('http://x/api/stats',{method:'POST',headers:{'sec-fetch-site':'cross-site'},body:JSON.stringify({slug:'a',action:'like'})}),'1.1.1.1',{...e,now:1});
  assert.equal(y.status,403);
  await post(e,'2001:db8:1:2:aaaa::1',{slug:'a',action:'like'},1);
  const r=await post(e,'2001:db8:1:2:bbbb::2',{slug:'a',action:'like'},2);
  assert.equal((await r.json()).likes,1);   // misma /64 = la misma persona
});

test('fichas renombradas: sus votos siguen guardados con el slug antiguo y se leen con el nuevo',async()=>{
  const e={...mk(),alias:{'ficha-nueva':'ficha-vieja'}};
  await post(e,'1.1.1.1',{slug:'ficha-nueva',action:'like'},1);
  assert.ok(e.stats.m.has('ficha-vieja')&&!e.stats.m.has('ficha-nueva'),'se guarda con la clave antigua');
  const g=await handle(new Request('http://x/api/stats'),'1.1.1.1',{...e,now:2}),d=await g.json();
  assert.equal(d['ficha-nueva'].likes,1);assert.ok(!d['ficha-vieja'],'al leer sale con el slug nuevo');
});

// ---- V3.9 · TST-04 (SEG-11) y pruebas de SEG-12/13/14 ----
test('SEG-11: la valoración exige un número de verdad (true, «4», null y listas se rechazan y no cuentan)',async()=>{
  const e=mk();
  for(const value of [true,false,'4','5',null,[4],{},undefined]){
    const r=await post(e,'a',{slug:'m1',action:'rate',value});assert.equal(r.status,400,JSON.stringify(value))}
  assert.ok(!e.stats.m.has('m1'),'ningún voto inválido llegó a contar');
  const ok=await j(await post(e,'a',{slug:'m1',action:'rate',value:4.5}));assert.equal(ok.ratingCount,1);assert.equal(ok.ratingSum,4.5)});
test('SEG-13: el GET lleva la caché del CDN de Netlify y el POST (y los errores) no',async()=>{
  const e=mk(),g=await get(e,1e12);
  assert.equal(g.headers.get('netlify-cdn-cache-control'),'public, s-maxage=60, stale-while-revalidate=300');
  assert.equal(g.headers.get('cache-control'),'public, max-age=30');
  const p=await post(e,'a',{slug:'m1',action:'like'},1e12);assert.equal(p.headers.get('netlify-cdn-cache-control'),null);assert.equal(p.headers.get('cache-control'),'no-store');
  const bad=await post(e,'a',{slug:'m1',action:'hack'},1e12);assert.equal(bad.headers.get('netlify-cdn-cache-control'),null)});
test('SEG-14: si Blobs cae, GET y POST responden 503 {error:\'down\'} en JSON (no un 500 sin cuerpo)',async()=>{
  const down=async()=>{throw new Error('caído')},broken={get:down,setJSON:down,list:down,delete:down};
  const e={stats:broken,votes:broken,exists:async()=>true,salt:'t'};
  for(const r of [await get(e,1e12),await post(e,'a',{slug:'m1',action:'like'},1e12)]){assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:'down'})}});
test('SEG-14: con el índice caducado, 10 lecturas simultáneas lo reconstruyen una sola vez y las demás reciben datos',async()=>{
  const e=mk(),t=1e12;await post(e,'a',{slug:'m1',action:'like'},t);await get(e,t);   // crea el índice
  let lists=0;const l0=e.stats.list;e.stats.list=async(...a)=>{lists++;await new Promise(r=>setTimeout(r,5));return l0(...a)};
  const res=await Promise.all(Array.from({length:10},()=>get(e,t+10*60e3)));
  assert.equal(lists,1);for(const r of res){assert.equal(r.status,200);assert.equal((await r.json()).m1.likes,1)}});
test('SEG-14: índice caducado y ya «en reconstrucción» (marca reciente): se sirve el caducado sin reconstruir; si la reconstrucción falla, también',async()=>{
  const e=mk(),t=1e12;await post(e,'a',{slug:'m1',action:'like'},t);await get(e,t);   // crea el índice
  const idx=JSON.parse(e.stats.m.get('_index'));e.stats.m.set('_index',JSON.stringify({...idx,b:t+10*60e3-1000}));
  let lists=0;const l0=e.stats.list;e.stats.list=async(...a)=>{lists++;return l0(...a)};
  assert.equal((await (await get(e,t+10*60e3)).json()).m1.likes,1);assert.equal(lists,0,'no reconstruye mientras otro lo hace');
  e.stats.m.set('_index',JSON.stringify(idx));e.stats.list=async()=>{throw new Error('caído')};
  const r=await get(e,t+10*60e3);assert.equal(r.status,200);assert.equal((await r.json()).m1.likes,1)});
test('SEG-12: el contador horario lleva el mes en la clave; la limpieza diaria borra el de meses anteriores y los «ya votó» caducados (12 meses) y deja el resto',async()=>{
  const e=mk(),DAY=864e5,t=Date.UTC(2026,11,12,12);
  await post(e,'a',{slug:'m1',action:'like'},t);
  assert.ok([...e.votes.m.keys()].some(k=>/^rl:2026-12:[0-9a-f]{24}$/.test(k)),'rl:AAAA-MM:hash');
  e.votes.m.set('rl:2026-11:abc',JSON.stringify({t:1,c:3}));e.votes.m.set('rl:viejo',JSON.stringify({t:1,c:3}));   // mes anterior y formato anterior a V3.9
  e.votes.m.set('m2:viejo',JSON.stringify({like:true,u:t-400*DAY}));e.votes.m.set('m2:reciente',JSON.stringify({like:true,u:t-30*DAY}));e.votes.m.set('m2:sinmarca',JSON.stringify({like:true}));
  e.stats.m.delete('_index');await get(e,t+1000);   // reconstruye → limpia
  const k=[...e.votes.m.keys()];
  assert.ok(!k.includes('rl:2026-11:abc')&&!k.includes('rl:viejo')&&!k.includes('m2:viejo'),'borrados');
  assert.ok(k.includes('m2:reciente'),'el reciente se conserva');
  assert.equal(JSON.parse(e.votes.m.get('m2:sinmarca')).u,t+1000,'sin marca: empieza a contar ahora');
  const n=e.votes.m.size;e.votes.m.set('rl:2026-10:x','{}');e.stats.m.delete('_index');await get(e,t+2000);
  assert.ok(e.votes.m.has('rl:2026-10:x'),'solo una limpieza al día');
  e.stats.m.delete('_index');await get(e,t+DAY+5000);assert.ok(!e.votes.m.has('rl:2026-10:x'),'al día siguiente sí');
  assert.ok(!('_gc' in await (await get(e,t+DAY+6000)).json()),'_gc no sale como ficha')});
