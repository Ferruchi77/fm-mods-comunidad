import test from 'node:test';
import assert from 'node:assert/strict';
import {handle,validate,httpsUrl,slugify,STATUS,PER_HOUR,PER_DAY,MIN_MS} from '../netlify/functions/envio.mjs';

// Almacén en memoria con la interfaz de @netlify/blobs y «GitHub» simulado (guarda lo que se crearía)
// V3.9: el cupo usa una clave por intento, así que el almacén también simula list({prefix}) y delete (y, con «lento», latencias al azar para que las peticiones se crucen)
const store=({lento=false}={})=>{const m=new Map(),t=()=>lento?new Promise(r=>setTimeout(r,Math.random()*4)):Promise.resolve();return{m,
  get:async k=>{await t();return m.has(k)?JSON.parse(m.get(k)):null},
  setJSON:async(k,v)=>{await t();m.set(k,JSON.stringify(v))},
  delete:async k=>{await t();m.delete(k)},
  list:async({prefix=''}={})=>{await t();return{blobs:[...m.keys()].filter(k=>k.startsWith(prefix)).map(key=>({key}))}}}};
const gh=(taken=[])=>{const calls=[];const fetchFn=async(url,o)=>{const b=JSON.parse(o.body),slug=url.match(/mods\/(.+)\.json$/)[1];calls.push({url,o,b,slug});
  return new Response('{}',{status:taken.includes(slug)?422:201})};return{fetchFn,calls}};
const GOOD={title:'Marcador Pro',url:'https://www.mediafire.com/file/abc/marcador.zip',author:'Ferran',author_url:'https://x.com/ferran',desc:'Marcador nuevo para los partidos con más datos y dos colores.',versions:['FM26','FM27'],consent:true,web:'',ms:9000};
const env=(over={})=>({store:store(),salt:'s',token:'t',...gh(),now:Date.UTC(2026,11,8,12),...over});
const post=(e,body,{ip='1.2.3.4',headers={}}={})=>handle(new Request('https://fm.example/api/envio',{method:'POST',headers:{'content-type':'application/json',...headers},body:typeof body==='string'?body:JSON.stringify(body)}),ip,e);
const J=r=>r.json();

test('envío válido: crea un borrador (nunca publicado) con los datos y sin contacto',async()=>{
  const e=env(),r=await post(e,GOOD),j=await J(r);
  assert.equal(r.status,200);assert.equal(j.ok,true);assert.equal(j.slug,'marcador-pro');
  assert.equal(e.calls.length,1);const c=e.calls[0];
  assert.match(c.url,/^https:\/\/api\.github\.com\/repos\/Ferruchi77\/fm-mods-comunidad\/contents\/content\/mods\/marcador-pro\.json$/);
  assert.equal(c.o.method,'PUT');assert.equal(c.o.headers.authorization,'Bearer t');assert.equal(c.b.branch,'main');assert.match(c.b.message,/^Borrador de envío: Marcador Pro$/);
  const f=JSON.parse(Buffer.from(c.b.content,'base64').toString('utf8'));
  assert.equal(f.status,STATUS);assert.equal(f.status,'borrador');assert.equal(f.date,'2026-12-08');
  assert.equal(f.download_url,GOOD.url);assert.deepEqual(f.fm_versions,['FM27','FM26']);assert.deepEqual(f.authors,[{name:'Ferran',url:'https://x.com/ferran'}]);
  assert.deepEqual(f.categories,[]);assert.deepEqual(f.badges,[]);assert.deepEqual(f.screenshots,[]);
  assert.ok(!('email' in f)&&!('consent' in f)&&!('ms' in f)&&!('web' in f),'no se guarda nada de contacto ni de control')});
test('el perfil del autor es opcional',async()=>{
  const e=env(),r=await post(e,{...GOOD,author_url:''});assert.equal(r.status,200);
  assert.deepEqual(JSON.parse(Buffer.from(e.calls[0].b.content,'base64').toString()).authors,[{name:'Ferran'}])});
test('repositorio y rama se pueden cambiar',async()=>{
  const e=env({repo:'a/b',branch:'dev'});await post(e,GOOD);assert.match(e.calls[0].url,/repos\/a\/b\/contents/);assert.equal(e.calls[0].b.branch,'dev')});
test('nunca pisa una ficha: si el nombre existe prueba -2, -3… y a la sexta renuncia',async()=>{
  let e=env({...gh(['marcador-pro','marcador-pro-2'])});let j=await J(await post(e,GOOD));assert.equal(j.slug,'marcador-pro-3');
  e=env({...gh(['marcador-pro','marcador-pro-2','marcador-pro-3','marcador-pro-4','marcador-pro-5'])});const r=await post(e,GOOD);assert.equal(r.status,502);assert.equal((await J(r)).error,'upstream')});
test('si GitHub falla (401, 500 o red) responde 502 sin romper',async()=>{
  for(const fetchFn of [async()=>new Response('{}',{status:401}),async()=>new Response('{}',{status:500}),async()=>{throw new Error('red')}]){
    const r=await post(env({fetchFn}),GOOD);assert.equal(r.status,502)}});
test('campo trampa relleno o envío demasiado rápido: responde «correcto» pero no crea nada',async()=>{
  let e=env();let r=await post(e,{...GOOD,web:'http://spam'});assert.equal(r.status,200);assert.deepEqual(await J(r),{ok:true});assert.equal(e.calls.length,0);
  e=env();r=await post(e,{...GOOD,ms:MIN_MS-1});assert.equal(r.status,200);assert.equal(e.calls.length,0);
  e=env();r=await post(e,{...GOOD,ms:undefined});assert.equal(e.calls.length,0)});
test('validación: título, enlace, autor, descripción, versiones y consentimiento',async()=>{
  const bad=async(over,field)=>{const e=env(),r=await post(e,{...GOOD,...over}),j=await J(r);assert.equal(r.status,400,JSON.stringify(over));assert.equal(j.field,field);assert.equal(e.calls.length,0)};
  await bad({title:''},'title');await bad({title:'x'.repeat(101)},'title');await bad({title:42},'title');
  await bad({url:'http://sitio.com/a'},'url');await bad({url:'javascript:alert(1)'},'url');await bad({url:'https://user:pw@sitio.com/a'},'url');
  await bad({url:'https://127.0.0.1/a'},'url');await bad({url:'https://localhost/a'},'url');await bad({url:'https://sitio.com/'+'a'.repeat(500)},'url');await bad({url:'https://si tio.com/a'},'url');
  await bad({author:'a'},'author');await bad({author_url:'http://x.com/a'},'author_url');
  await bad({desc:'corta'},'desc');await bad({desc:'x'.repeat(2001)},'desc');
  await bad({versions:[]},'versions');await bad({versions:['FM2']},'versions');await bad({versions:'FM27'},'versions');await bad({versions:['FM27','x']},'versions');await bad({versions:['FM20','FM21','FM22','FM23','FM24','FM25','FM26']},'versions');
  await bad({consent:false},'consent');await bad({consent:'true'},'consent')});
test('limpieza: caracteres de control fuera, espacios colapsados y versiones sin duplicados',()=>{
  const v=validate({...GOOD,title:'  Mi\u0000  \n mod  ',desc:'Línea 1\r\n\r\n\r\n\r\nLínea 2 con texto suficiente',versions:['FM26','FM26','FM27']});
  assert.ok(v.ok);assert.equal(v.ficha.title,'Mi mod');assert.equal(v.ficha.description,'Línea 1\n\nLínea 2 con texto suficiente');assert.deepEqual(v.ficha.fm_versions,['FM27','FM26'])});
test('el HTML en los campos no se interpreta aquí: se guarda como texto (build.js lo escapa al pintarlo)',async()=>{
  const e=env(),r=await post(e,{...GOOD,title:'<img src=x onerror=alert(1)>',desc:'<script>alert(1)</script> descripción con texto suficiente'});assert.equal(r.status,200);
  const f=JSON.parse(Buffer.from(e.calls[0].b.content,'base64').toString());assert.equal(f.title,'<img src=x onerror=alert(1)>');assert.equal(e.calls[0].slug,'img-src-x-onerror-alert-1')});
test('httpsUrl: acepta https normal y rechaza lo demás',()=>{
  assert.equal(httpsUrl('https://x.com/Perfil?a=1',300),'https://x.com/Perfil?a=1');
  for(const u of ['','ftp://x.com','//x.com','https://x','https://x.c','data:text/html,hola',null,undefined,5])assert.equal(httpsUrl(u,300),null,String(u))});
test('slugify: sin tildes, sin símbolos y con valor de reserva',()=>{
  assert.equal(slugify('Gráficos Épicos & Más!'),'graficos-epicos-y-mas');assert.equal(slugify('¿¿??'),'mod-enviado');assert.equal(slugify('a'.repeat(80)).length,60)});
test('solo desde esta web: Origin y Sec-Fetch-Site ajenos → 403',async()=>{
  for(const headers of [{origin:'https://malo.example'},{'sec-fetch-site':'cross-site'}]){const e=env(),r=await post(e,GOOD,{headers});assert.equal(r.status,403);assert.equal(e.calls.length,0)}
  assert.equal((await post(env(),GOOD,{headers:{origin:'https://fm.example','sec-fetch-site':'same-origin'}})).status,200)});
test('método, tipo de contenido, tamaño y JSON inválido',async()=>{
  const e=env();assert.equal((await handle(new Request('https://fm.example/api/envio'),'1.1.1.1',e)).status,405);
  assert.equal((await handle(new Request('https://fm.example/api/envio',{method:'POST',headers:{'content-type':'text/plain'},body:'{}'}),'1.1.1.1',e)).status,415);
  assert.equal((await post(e,'x'.repeat(20001))).status,413);
  assert.equal((await post(e,'no es json')).status,400);assert.equal((await post(e,'[1,2]')).status,400);assert.equal((await post(e,'null')).status,400)});
test('sin token, sin STATS_SALT o sin almacén: 503 y no se crea nada',async()=>{
  for(const over of [{token:undefined},{salt:undefined},{store:undefined}]){const e=env(over),r=await post(e,GOOD);assert.equal(r.status,503);assert.equal((await J(r)).error,'config');assert.equal(e.calls.length,0)}});
test('sin IP no hay forma de limitar: 400',async()=>{assert.equal((await post(env(),GOOD,{ip:''})).status,400)});
test(`límite: ${PER_HOUR} envíos por persona y hora (otra persona o la hora siguiente sí pueden)`,async()=>{
  const e=env();for(let i=0;i<PER_HOUR;i++)assert.equal((await post(e,GOOD,{ip:'9.9.9.9'})).status,200);
  const r=await post(e,GOOD,{ip:'9.9.9.9'});assert.equal(r.status,429);assert.equal((await J(r)).error,'rate');
  assert.equal((await post(e,GOOD,{ip:'8.8.8.8'})).status,200);
  assert.equal((await post({...e,now:e.now+3600e3},GOOD,{ip:'9.9.9.9'})).status,200)});
test(`límite diario: ${PER_DAY} envíos en total`,async()=>{
  const e=env();for(let i=0;i<PER_DAY;i++)assert.equal((await post(e,GOOD,{ip:'10.0.'+Math.floor(i/200)+'.'+i%200+(i%7)})).status,200,'envío '+i);
  assert.equal((await post(e,GOOD,{ip:'11.1.1.1'})).status,429)});
test('la IP no se guarda en claro y IPv6 cuenta por /64',async()=>{
  const e=env();await post(e,GOOD,{ip:'203.0.113.7'});assert.ok(![...e.store.m.keys()].some(k=>k.includes('203.0.113.7')));
  const e2=env();for(let i=0;i<PER_HOUR;i++)await post(e2,GOOD,{ip:`2001:db8:1:2:${i}::1`});assert.equal((await post(e2,GOOD,{ip:'2001:db8:1:2:ffff::9'})).status,429)});
test('un envío que falla en validación no gasta el límite de la persona',async()=>{
  const e=env();for(let i=0;i<10;i++)await post(e,{...GOOD,desc:'corta'},{ip:'5.5.5.5'});assert.equal((await post(e,GOOD,{ip:'5.5.5.5'})).status,200)});

// ---- V3.9 · TST-04 (SEG-04, SEG-09): regresión del límite bajo concurrencia y con el almacén caído ----
test(`SEG-04: con límite ${PER_HOUR}, 10 peticiones concurrentes de la misma IP crean como máximo ${PER_HOUR} borradores (20 rondas con latencias al azar)`,async()=>{
  for(let r=0;r<20;r++){
    const e=env({store:store({lento:true})}),res=await Promise.all(Array.from({length:10},()=>post(e,GOOD,{ip:'7.7.7.7'})));
    const st=res.map(x=>x.status);
    assert.ok(e.calls.length<=PER_HOUR,`ronda ${r}: ${e.calls.length} borradores`);
    assert.ok(st.every(x=>x===200||x===429),'ronda '+r+': '+st);
    assert.equal(st.filter(x=>x===200).length,e.calls.length,'cada 200 corresponde a un borrador')}});
test(`SEG-04: con ${PER_DAY+20} personas distintas a la vez, el cupo diario global no pasa de ${PER_DAY}`,async()=>{
  const e=env({store:store({lento:true})}),res=await Promise.all(Array.from({length:PER_DAY+20},(_,i)=>post(e,GOOD,{ip:`10.1.${i}.1`})));
  assert.ok(e.calls.length<=PER_DAY,String(e.calls.length));assert.ok(res.every(x=>x.status===200||x.status===429))});
test('SEG-04: con el almacén caído (get, set, list o delete lanzan) responde 503 y no crea nada',async()=>{
  const down=()=>{throw new Error('blobs caído')};
  for(const broken of [{get:down,setJSON:down,delete:down,list:down},{...store(),list:down},{...store(),setJSON:down}]){
    const e=env({store:broken}),res=await Promise.all(Array.from({length:8},()=>post(e,GOOD,{ip:'6.6.6.6'})));
    assert.ok(res.every(x=>x.status===503),res.map(x=>x.status).join());assert.equal((await J(res[0])).error,'store');assert.equal(e.calls.length,0)}});
test('SEG-09: el cupo se descuenta solo tras el 201: si GitHub falla, el intento no gasta ni el de la persona ni el global',async()=>{
  const e=env({fetchFn:async()=>new Response('{}',{status:500})});
  for(let i=0;i<PER_HOUR+3;i++)assert.equal((await post(e,GOOD,{ip:'4.4.4.4'})).status,502);
  assert.equal(e.store.m.size,0,'no queda ninguna reserva');
  const ok=gh();Object.assign(e,ok);
  for(let i=0;i<PER_HOUR;i++)assert.equal((await post(e,GOOD,{ip:'4.4.4.4'})).status,200);
  assert.equal((await post(e,GOOD,{ip:'4.4.4.4'})).status,429)});
test('SEG-09: cupo por persona y global van por separado: quien ya superó su límite no gasta el cupo del día',async()=>{
  const e=env();for(let i=0;i<PER_HOUR;i++)await post(e,GOOD,{ip:'3.3.3.3'});
  for(let i=0;i<5;i++)assert.equal((await post(e,GOOD,{ip:'3.3.3.3'})).status,429);
  const dia=[...e.store.m.keys()].filter(k=>k.startsWith('day-')).length,ip=[...e.store.m.keys()].filter(k=>k.startsWith('ip-')).length;
  assert.equal(dia,PER_HOUR);assert.equal(ip,PER_HOUR);
  assert.ok(![...e.store.m.keys()].some(k=>k.includes('3.3.3.3')))});
