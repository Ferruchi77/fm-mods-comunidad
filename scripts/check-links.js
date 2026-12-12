#!/usr/bin/env node
// Comprueba los enlaces de descarga de content/mods/*.json y escribe link-report.md (+ link-report.json).
//   rotos   → 404/410, dominio que no existe o conexión rechazada: casi seguro caídos.
//   dudosos → 403/429/5xx o tiempo agotado: muchos hosts bloquean a los robots; conviene mirarlos a mano.
// Falsos positivos conocidos (ver `classify`):
//   · steamcommunity.com devuelve 403/404 a los runners de GitHub Actions aunque la página exista → se da por válido
//     (un objeto del Workshop borrado responde 200 con una página de error, así que ese 404 nunca es una señal real).
//   · sortitoutsi, patreon, fmsite, fmscout, fminside y mediafire protegen con anti-bot (Cloudflare…): un 403 es «dominio
//     protegido», no un aviso. Siguen contando como roto un 404/410 o un fallo real de conexión.
//   · errores de socket/TLS puntuales (UND_ERR_SOCKET, ECONNRESET…): se reintenta una vez con otro User-Agent de navegador.
// Se usa siempre GET (nunca HEAD: varios hosts responden 404 a HEAD) con cabeceras de navegador; el cuerpo se descarta sin leerlo.
// Limitación: MEGA, Discord y Drive devuelven «200» aunque el archivo/invitación ya no exista; esos casos no se detectan.
// Además:
//   · comprueba las portadas y capturas que son enlaces externos (si caen, la tarjeta se queda sin imagen; scripts/imagenes.js las descarga al repo);
//   · lleva la cuenta de semanas seguidas con el enlace roto en .github/link-state.json y, con AUTO_MARK=1, pasa la ficha a
//     «🔴 Pendiente de actualización» al llegar a MARK_AFTER semanas (3 por defecto). Un enlace dudoso nunca cuenta como roto.
// Uso: node scripts/check-links.js   (MODS_DIR=ruta para otra carpeta; STATE_FILE=ruta del estado)
const fs=require('fs'),p=require('path');
const {isDraft,isPublished,ESTADOS}=require('../lib/estado.js');   // V3.8 · COD-05 / SEG-07
const TO=15000;
// User-Agents de navegador real: el 1.º va en la petición inicial, el 2.º en el reintento por error de socket/TLS
const UAS=['Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:133.0) Gecko/20100101 Firefox/133.0'];
const headersFor=ua=>({'user-agent':ua,accept:'text/html,application/xhtml+xml,application/xml;q=0.9,image/avif,image/webp,*/*;q=0.8','accept-language':'es-ES,es;q=0.9,en;q=0.8'});
// V3.8 · SEG-07: las redirecciones se siguen a mano (antes: redirect:'follow', sin tope y a cualquier destino). Máximo MAXHOPS saltos, y solo a https y a un
// host público (nombre de dominio normal): nunca a http, a una IP (ni 127.0.0.1, ni 169.254.169.254, ni IPv6), a localhost/*.local/*.internal, a un nombre sin punto
// ni a una URL con usuario:contraseña. Una redirección no permitida o una cadena demasiado larga da «dudoso» (no «roto») y NO se hace la petición.
const MAXHOPS=5,REDIRS=[301,302,303,307,308];
const isPublicHost=h=>{h=String(h||'').toLowerCase().replace(/\.$/,'');
  if(!h||h.startsWith('[')||/^\d+(\.\d+){3}$/.test(h))return false;                 // cualquier IP literal (v4 o v6)
  if(!/^[a-z0-9-]+(\.[a-z0-9-]+)+$/.test(h))return false;                          // nombre de dominio con al menos un punto
  return !/(^|\.)(localhost|local|internal|intranet|lan|home|corp|private|home\.arpa)$/.test(h)};
const redirBlock=u=>u.protocol!=='https:'?'solo https':(u.username||u.password)?'con usuario y contraseña':!isPublicHost(u.hostname)?'destino no público':'';
// GET con cabeceras de navegador; solo interesa el código, así que se cancela el cuerpo en cuanto llegan las cabeceras
const req=async(url,ua,fetchImpl)=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),TO);
  try{let cur=url;
    for(let hop=0;;hop++){
      const r=await fetchImpl(cur,{method:'GET',redirect:'manual',signal:c.signal,headers:headersFor(ua)});
      try{if(r.body)await r.body.cancel()}catch{}
      const loc=REDIRS.includes(r.status)&&r.headers&&typeof r.headers.get==='function'?r.headers.get('location'):null;
      if(!loc)return r.status;
      if(hop>=MAXHOPS)throw new Error(`demasiadas redirecciones (más de ${MAXHOPS})`);
      let next;try{next=new URL(loc,cur)}catch{throw new Error('redirección no permitida (destino no válido)')}
      const why=redirBlock(next);if(why)throw new Error(`redirección no permitida (${why})`);
      cur=next.href}}finally{clearTimeout(t)}};
const inDomains=(host,list)=>list.some(d=>host===d||host.endsWith('.'+d));
// Webs que bloquean a los robots aunque el enlace sea correcto (X/Twitter): se dan por buenas para no abrir falsos avisos
const SKIP=['x.com','twitter.com','t.co'];
// Steam bloquea a los runners de GitHub Actions con 403/404 aunque el enlace funcione en el navegador
const STEAM=['steamcommunity.com'];
// Dominios habituales de mods de FM con protección anti-bot: un 403 es normal y no indica que el enlace esté caído
const PROTECTED_403=['sortitoutsi.net','patreon.com','fmsite.net','fmscout.com','fminside.net','mediafire.com'];
// Errores de red puntuales (socket cerrado, reset, fallo de TLS) que merecen un reintento con otro User-Agent
const RETRYABLE=/^(UND_ERR_SOCKET|ECONNRESET|EPIPE|EPROTO|ERR_SSL_\w+)$/;
const classify=(status,host)=>{
  if(status<400)return{s:'ok',d:'HTTP '+status};
  if(inDomains(host,STEAM)&&(status===403||status===404))return{s:'ok',d:`HTTP ${status} (Steam bloquea robots; se da por válido)`};
  if(status===404||status===410)return{s:'broken',d:'HTTP '+status};
  if(status===403&&inDomains(host,PROTECTED_403))return{s:'ok',d:'HTTP 403 (dominio con protección anti-bot; se da por válido)'};
  return{s:'unsure',d:'HTTP '+status}};
const failure=(e,retried)=>{const c=(e.cause&&e.cause.code)||e.code||'';
  if(['ENOTFOUND','ECONNREFUSED','ERR_INVALID_URL'].includes(c))return{s:'broken',d:c};
  return{s:'unsure',d:e.name==='AbortError'?'tiempo agotado':(c||e.message)+(retried?' (tras reintento)':'')}};
// opts.fetchImpl / opts.retryDelay existen para las pruebas
const check=async(url,{fetchImpl=fetch,retryDelay=800}={})=>{
  let host;try{host=new URL(url).hostname.toLowerCase()}catch(e){return failure(e)}
  if(inDomains(host,SKIP))return{s:'ok',d:'omitido (X bloquea robots)'};
  for(let n=0;;n++){
    try{return classify(await req(url,UAS[n],fetchImpl),host)}
    catch(e){const c=(e.cause&&e.cause.code)||e.code||'';
      if(n<UAS.length-1&&RETRYABLE.test(c)){await new Promise(r=>setTimeout(r,retryDelay));continue}
      return failure(e,n>0)}}};
const main=async()=>{
  const DIR=process.env.MODS_DIR||'content/mods';
const mods=fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).map(f=>{try{return{slug:f.slice(0,-5),...JSON.parse(fs.readFileSync(p.join(DIR,f),'utf8'))}}catch{return null}})
  .filter(m=>m&&!isDraft(m.status)&&/^https?:\/\//i.test(m.download_url||''));   // V3.8 · SEG-07: ni un borrador sin revisar (m.draft/m.borrador no existen en el esquema)
const all=fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).map(f=>{try{return{slug:f.slice(0,-5),file:p.join(DIR,f),...JSON.parse(fs.readFileSync(p.join(DIR,f),'utf8'))}}catch{return null}}).filter(m=>m&&!isDraft(m.status));
const imgUrls=new Map();for(const m of all)for(const u of [m.cover,...(Array.isArray(m.screenshots)?m.screenshots:[])])if(/^https?:\/\//i.test(u||''))(imgUrls.get(u)||imgUrls.set(u,[]).get(u)).push(m.slug);
const byUrl=new Map();for(const m of mods){const u=m.download_url.trim();(byUrl.get(u)||byUrl.set(u,[]).get(u)).push(m)}
  const urls=[...byUrl.keys(),...[...imgUrls.keys()].filter(u=>!byUrl.has(u))],res=new Map();let i=0;
  await Promise.all(Array.from({length:6},async()=>{while(i<urls.length){const u=urls[i++];res.set(u,await check(u))}}));
  const imgRows=[...imgUrls.keys()].map(u=>({url:u,...res.get(u),mods:[...new Set(imgUrls.get(u))]})).filter(r=>r.s==='broken');
  const rows=[...byUrl.keys()].map(u=>({url:u,...res.get(u),mods:byUrl.get(u).map(m=>m.slug)}));
  // si TODO falla por red, el problema es del ejecutor, no de los enlaces
  if(rows.length&&rows.every(r=>r.s!=='ok')&&rows.every(r=>/ENOTFOUND|tiempo agotado|ECONNREFUSED|fetch failed/.test(r.d))){console.error('Ningún enlace responde: parece que no hay red. No se genera informe.');process.exit(2)}
  const B=rows.filter(r=>r.s==='broken'),U=rows.filter(r=>r.s==='unsure');
  // semanas seguidas con el enlace roto
  const STATE=process.env.STATE_FILE||'.github/link-state.json',AFTER=+process.env.MARK_AFTER||3;let st={};try{st=JSON.parse(fs.readFileSync(STATE,'utf8'))}catch{}
  const next={};for(const r of B)next[r.url]={fails:((st[r.url]&&st[r.url].fails)||0)+1};
  const marked=[];
  if(process.env.AUTO_MARK==='1')for(const r of B.filter(r=>next[r.url].fails>=AFTER))for(const sl of r.mods){const m=all.find(x=>x.slug===sl);
    if(m&&isPublished(m.status)){const {slug,file,...raw}=m;raw.status=ESTADOS.pendiente.value;fs.writeFileSync(file,JSON.stringify(raw,null,2)+'\n');marked.push(sl)}}
  fs.mkdirSync(p.dirname(STATE),{recursive:true});fs.writeFileSync(STATE,JSON.stringify(next,null,1)+'\n');
  const line=r=>`- **${r.mods.join(', ')}** — ${r.d} — ${r.url}`;
  const wk=r=>` (${next[r.url]?next[r.url].fails:0} semana(s) seguida(s))`;
  const md=B.length||U.length||imgRows.length?`Revisión automática de enlaces de descarga (${new Date().toISOString().slice(0,10)}): ${rows.length} enlaces, ${B.length} rotos, ${U.length} dudosos, ${imgRows.length} imagen(es) externa(s) caída(s).\n\n`
    +(B.length?`### Rotos\n${B.map(r=>line(r)+wk(r)).join('\n')}\n\n`:'')+(marked.length?`### Marcados automáticamente como «Pendiente de actualización»\n${marked.map(x=>'- '+x).join('\n')}\n\n`:'')
    +(imgRows.length?`### Imágenes externas caídas (ejecuta scripts/imagenes.js o sube otra imagen)\n${imgRows.map(line).join('\n')}\n\n`:'')+(U.length?`### Dudosos (revisar a mano)\n${U.map(line).join('\n')}\n`:''):'';
  fs.writeFileSync('link-report.md',md);fs.writeFileSync('link-report.json',JSON.stringify({total:rows.length,broken:B.length,unsure:U.length,imgBroken:imgRows.length,marked,rows},null,1));
  console.log(`${rows.length} enlaces: ${rows.length-B.length-U.length} bien, ${B.length} rotos, ${U.length} dudosos · ${imgRows.length} imagen(es) externa(s) caída(s)${marked.length?` · marcados: ${marked.join(', ')}`:''}`);B.concat(U,imgRows).forEach(r=>console.log(line(r)));
};
module.exports={check,classify,req,UAS,STEAM,PROTECTED_403,isPublicHost,MAXHOPS};
if(require.main===module)main();
