import {json,hid,checkOrigin} from './_lib/guard.mjs';   // V3.9 · COD-03
// Contadores públicos (descargas, me gusta, valoraciones, «funciona / no funciona») con protección contra abuso:
//  · cada persona (IP + clave secreta, en hash; nunca se guarda la IP) cuenta UNA vez por ficha: un «me gusta», una valoración (puede cambiarla),
//    un voto «funciona / no funciona» por versión de FM (puede cambiarlo) y una descarga cada 24 h;
//  · el estado «ya ha votado» lo decide el servidor, no el navegador (el `prev` que envía el cliente se ignora);
//  · máximo LIMIT acciones por hora y persona.
// Lectura barata: GET devuelve un índice único (`_index`) en vez de leer un blob por ficha. El índice se reconstruye desde las fichas
// (la fuente de verdad) como mucho cada INDEX_TTL; cada POST lo actualiza al momento. Si dos votos coinciden y uno se pisa en el índice,
// el siguiente reconstruido lo corrige.
// V3.9 · SEG-13: el GET lleva `netlify-cdn-cache-control` (CDN de Netlify: 60 s + 300 s «stale-while-revalidate»), así que una visita ya no es una invocación.
// V3.9 · SEG-14: al caducar el índice solo uno lo reconstruye (marca `b`); el resto sirve el caducado. Si Blobs cae responde 503 {error:'down'} en vez de 500.
// V3.9 · SEG-12: retención. Los registros de «ya votó» (<ficha>:<hash>) se borran tras RETAIN (12 meses) sin actividad y los contadores horarios rl:<mes>:<hash> al cambiar de mes;
//   la limpieza corre como mucho una vez al día dentro de la reconstrucción del índice y toca GC_MAX registros por pasada.
// V3.9 · SEG-20: la comprobación de Origin / Sec-Fetch-Site no es un control antiabuso (curl no manda esas cabeceras); el control real es el límite por IP.
// STATS_SALT es OBLIGATORIA (sin ella los votos devuelven 503). Defínela en Netlify (Site settings → Environment variables) con un texto largo y aleatorio.
const SLUG=/^[a-z0-9][a-z0-9-]{0,119}$/,VER=/^FM\d{2}$/,HOUR=3600e3,DAY=24*HOUR,LIMIT=40,INDEX_TTL=5*60e3,IDX='_index',GC='_gc',LEASE=30e3,RETAIN=365*DAY,GC_MAX=200;
const ACTIONS=['download','like','unlike','rate','works'];
const half=x=>Number.isFinite(x)&&Number.isInteger(x*2);
const blank=()=>({likes:0,downloads:0,ratingSum:0,ratingCount:0});

// Reconstruye el índice leyendo cada ficha (solo cuando el índice falta o ha caducado). Una sola reconstrucción a la vez por instancia.
let building=null;
const rebuild=(stats,votes,now,limpiar)=>building||(building=(async()=>{
  const {blobs}=await stats.list();const data={};
  await Promise.all(blobs.filter(b=>!b.key.startsWith('_')).map(async b=>{const v=await stats.get(b.key,{type:'json'});if(v)data[b.key]=v}));
  await stats.setJSON(IDX,{t:now,data});
  await (limpiar||gc)(stats,votes,now).catch(()=>{});
  return data;
})().finally(()=>{building=null}));

// V3.9 · SEG-12: limpieza diaria y acotada. Borra rl:<mes anterior>:* (y los rl:<hash> de antes de V3.9) y los «ya votó» sin actividad en RETAIN.
// Los de V3.9 sin marca `u` la reciben ahora (empieza a contar su caducidad). Pasada = como mucho GC_MAX operaciones, con cursor en `_gc`.
const gc=async(stats,votes,now)=>{
  const st=(await stats.get(GC,{type:'json'}))||{t:0,off:0};if(now-st.t<DAY)return;
  await stats.setJSON(GC,{...st,t:now});
  const mes=new Date(now).toISOString().slice(0,7);
  const {blobs}=await votes.list(),viejos=blobs.map(b=>b.key).filter(k=>k.startsWith('rl:')&&!k.startsWith('rl:'+mes+':')).slice(0,GC_MAX);
  await Promise.all(viejos.map(k=>votes.delete(k)));let ops=viejos.length;
  const keys=blobs.map(b=>b.key).filter(k=>!k.startsWith('rl:')),n=keys.length,lote=[];
  for(let i=0;i<n&&ops+lote.length<GC_MAX;i++)lote.push(keys[(st.off+i)%n]);   // en paralelo: la limpieza viaja dentro de una petición GET
  await Promise.all(lote.map(async k=>{const v=await votes.get(k,{type:'json'});if(!v)return;
    if(v.u&&now-v.u>RETAIN)await votes.delete(k);else if(!v.u)await votes.setJSON(k,{...v,u:now})}));ops+=lote.length;
  await stats.setJSON(GC,{t:now,off:n?(st.off+GC_MAX)%n:0})};

// alias = {slugNuevo: slugAntiguo} (scripts/renombrados.json): al renombrar una ficha, sus votos, valoraciones y descargas siguen guardados con el slug antiguo.
// Se guardan siempre con la clave antigua y al leer se devuelven con el slug nuevo.
const run=async(req,ip,{stats,votes,exists,salt,alias={},now=Date.now(),limpiar})=>{
  if(req.method==='GET'){
    let idx=null;try{idx=await stats.get(IDX,{type:'json'})}catch{}
    const has=idx&&idx.data,fresh=has&&now-idx.t<INDEX_TTL,leased=has&&idx.b&&now-idx.b<LEASE;
    let data;
    if(fresh||leased)data=idx.data;   // índice vigente, o caducado pero alguien ya lo está reconstruyendo: se sirve tal cual
    else{
      if(has)try{await stats.setJSON(IDX,{...idx,b:now})}catch{}   // marca «reconstruyendo» para que el resto sirva el caducado
      try{data=await rebuild(stats,votes,now,limpiar)}catch(e){if(has)data=idx.data;else throw e}   // si falla y hay un índice viejo, mejor eso que nada
    }
    const inv=Object.fromEntries(Object.entries(alias).map(([n,o])=>[o,n])),out={};
    for(const [k,v] of Object.entries(data))out[inv[k]||k]=v;
    return json(out,200,{'cache-control':'public, max-age=30','netlify-cdn-cache-control':'public, s-maxage=60, stale-while-revalidate=300'});
  }
  if(req.method!=='POST')return json({error:'method'},405);
  if(!salt)return json({error:'config'},503);   // sin STATS_SALT no se aceptan votos: nunca se usa una clave pública por defecto
  // Se rechazan peticiones de otras webs desde un navegador (Origin / Sec-Fetch-Site). No es un control antiabuso: curl no manda esas cabeceras.
  const bad=checkOrigin(req);if(bad)return bad;
  if(!ip)return json({error:'ip'},400);   // sin IP no hay forma de contar a cada persona una sola vez
  let b;try{b=await req.json()}catch{return json({error:'json'},400)}
  const {slug,action}=b||{};
  if(!SLUG.test(slug||'')||!ACTIONS.includes(action))return json({error:'bad'},400);
  const key=alias[slug]||slug;   // clave con la que se guardan sus datos
  const me=hid(salt,ip);
  // límite por hora y persona
  const rk=`rl:${new Date(now).toISOString().slice(0,7)}:${me}`,rl=(await votes.get(rk,{type:'json'}))||{t:now,c:0};
  if(now-rl.t>HOUR){rl.t=now;rl.c=0}
  if(rl.c>=LIMIT)return json({error:'rate'},429,{'retry-after':'3600'});
  rl.c++;await votes.setJSON(rk,rl);
  if(!(await exists(slug)))return json({error:'unknown'},404);
  const cur={...blank(),...((await stats.get(key,{type:'json'}))||{})};
  const vk=`${key}:${me}`,mine={like:false,rate:0,dl:0,w:{},...((await votes.get(vk,{type:'json'}))||{})};
  if(action==='download'&&now-mine.dl>DAY){cur.downloads++;mine.dl=now}
  if(action==='like'&&!mine.like){cur.likes++;mine.like=true}
  if(action==='unlike'&&mine.like){cur.likes=Math.max(0,cur.likes-1);mine.like=false}
  if(action==='rate'){
    const v=b.value;   // V3.9 · SEG-11: solo número de verdad (Number(true) valía 1 y Number('4') valía 4)
    if(typeof v!=='number'||!half(v)||v<.5||v>5)return json({error:'bad'},400);
    if(mine.rate&&cur.ratingCount>0)cur.ratingSum+=v-mine.rate;else{cur.ratingSum+=v;cur.ratingCount++}
    cur.ratingSum=Math.min(5*cur.ratingCount,Math.max(.5*cur.ratingCount,cur.ratingSum));
    mine.rate=v;
  }
  if(action==='works'){
    // «¿Te funciona con FMxx?»: un voto por persona y versión; se puede cambiar (ok ⇄ ko)
    const ver=String(b.ver||'').toUpperCase(),v=b.value;
    if(!VER.test(ver)||!['ok','ko'].includes(v))return json({error:'bad'},400);
    const w=cur.works=cur.works||{},c=w[ver]=w[ver]||{ok:0,ko:0},prev=mine.w[ver];
    if(prev!==v){if(prev)c[prev]=Math.max(0,c[prev]-1);c[v]++;mine.w[ver]=v}
  }
  mine.u=now;   // última actividad: base de la caducidad (SEG-12)
  await Promise.all([stats.setJSON(key,cur),votes.setJSON(vk,mine)]);
  // actualiza el índice al momento (si falla, se reconstruirá solo)
  try{const idx=await stats.get(IDX,{type:'json'});if(idx&&idx.data){idx.data[key]=cur;await stats.setJSON(IDX,idx)}}catch{}
  return json(cur);
};

export const handle=async(req,ip,env)=>{try{return await run(req,ip,env)}catch{return json({error:'down'},503)}};

// @netlify/blobs se importa aquí (y no arriba) para que las pruebas de handle() no lo necesiten
export default async (req,context)=>{const {getStore}=await import('@netlify/blobs');
  let alias={};try{const R=(await import('../../scripts/renombrados.json',{with:{type:'json'}})).default.slugs||{};alias=Object.fromEntries(Object.entries(R).map(([o,n])=>[n,o]))}catch{}
  return handle(req,context?.ip||req.headers.get('x-nf-client-connection-ip')||'',{
  stats:getStore('mod-stats'),votes:getStore('mod-votes'),salt:process.env.STATS_SALT||undefined,alias,
  exists:slug=>fetch(new URL(`/mod/${slug}/`,req.url),{method:'HEAD'}).then(r=>r.ok).catch(()=>false)})};
export const config={path:'/api/stats'};
