import {randomUUID} from 'node:crypto';
import {json,hid,checkOrigin} from './_lib/guard.mjs';   // V3.9 · COD-03
import estados from '../../lib/estado.js';   // V3.8 · COD-05: valor estable del estado (antes: texto con emoji)
// V3.4 · «Envía tu mod»: recibe el formulario de /envia-tu-mod/ y crea un BORRADOR en content/mods/ (estado «borrador»).
// Un envío NUNCA publica nada: build.js no muestra los borradores; tú los revisas en el panel y los pasas a «🟢 Publicado».
// Seguridad: cuerpo máximo 20 KB, campo trampa y tiempo mínimo contra bots, validación estricta (solo https, longitudes máximas, sin caracteres
// de control), límite por persona y por día (V3.9: cupo reservado antes de crear y devuelto si falla; si el almacén cae, 503) y un token de GitHub
// con el permiso mínimo (variable de entorno de Netlify, nunca en el código). No se guarda ningún dato de contacto (la ficha vive en
// un repositorio que puede ser público): el nombre y el perfil del autor son lo que quiere que figure en la ficha.
// V3.9 · SEG-20: la comprobación de Origin / Sec-Fetch-Site solo frena el uso desde otras webs en un navegador; curl la salta (no manda esas
// cabeceras), así que NO es un control antiabuso: el control real son los cupos por IP y global.
// Variables de entorno en Netlify:
//   ENVIOS_GITHUB_TOKEN  (obligatoria) token «fine-grained» solo de este repositorio con «Contents: Read and write»; sin él, 503 y el formulario avisa
//   STATS_SALT           (obligatoria, ya la usa /api/stats) clave del hash de la IP; sin ella, 503
//   ENVIOS_REPO          (opcional) «usuario/repositorio»; por defecto Ferruchi77/fm-mods-comunidad
//   ENVIOS_BRANCH        (opcional) rama; por defecto main
export const STATUS=estados.BORRADOR,MAXBODY=20000,MIN_MS=2500,HOUR=3600e3,PER_HOUR=3,PER_DAY=40;
export const slugify=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' y ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'')||'mod-enviado';
const line=(v,max)=>typeof v==='string'?v.replace(/[\u0000-\u001f\u007f\u2028\u2029]/g,' ').replace(/\s+/g,' ').trim().slice(0,max+1):null;
const text=(v,max)=>typeof v==='string'?v.replace(/\r\n?/g,'\n').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u2028\u2029]/g,'').replace(/\n{3,}/g,'\n\n').trim().slice(0,max+1):null;
// Solo https, sin usuario/contraseña, con un dominio de verdad (nada de IP ni localhost)
export const httpsUrl=(v,max)=>{const s=line(v,max);if(!s||s.length>max||/\s/.test(s))return null;let u;try{u=new URL(s)}catch{return null}
  if(u.protocol!=='https:'||u.username||u.password||!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.[a-z]{2,}$/i.test(u.hostname))return null;return u.href};
const VER=/^FM\d{2}$/;

// Devuelve {ok:true,ficha} o {ok:false,field}
export const validate=b=>{
  const title=line(b.title,100);if(!title||title.length<2||title.length>100)return{ok:false,field:'title'};
  const url=httpsUrl(b.url,500);if(!url)return{ok:false,field:'url'};
  const author=line(b.author,80);if(!author||author.length<2||author.length>80)return{ok:false,field:'author'};
  let aurl='';if(b.author_url!=null&&String(b.author_url).trim()!==''){aurl=httpsUrl(b.author_url,300);if(!aurl)return{ok:false,field:'author_url'}}
  const desc=text(b.desc,2000);if(!desc||desc.length<20||desc.length>2000)return{ok:false,field:'desc'};
  const vers=Array.isArray(b.versions)?[...new Set(b.versions)]:null;if(!vers||!vers.length||vers.length>6||!vers.every(v=>typeof v==='string'&&VER.test(v)))return{ok:false,field:'versions'};
  if(b.consent!==true)return{ok:false,field:'consent'};
  return{ok:true,ficha:{title,download_url:url,description:desc,fm_versions:vers.sort().reverse(),authors:[{name:author,...(aurl?{url:aurl}:{})}]}}};

const day=now=>new Date(now).toISOString().slice(0,10);
// Crea content/mods/<slug>.json con la API de contenidos de GitHub. Sin «sha» GitHub rechaza (422) si el archivo ya existe: nunca pisa una ficha.
const create=async(fetchFn,{token,repo,branch},ficha,now)=>{
  const base=slugify(ficha.title),body={title:ficha.title,status:STATUS,date:day(now),download_url:ficha.download_url,description:ficha.description,categories:[],fm_versions:ficha.fm_versions,badges:[],authors:ficha.authors,screenshots:[]};
  const b64=Buffer.from(JSON.stringify(body,null,2)+'\n','utf8').toString('base64');
  for(let n=1;n<=5;n++){const slug=n===1?base:`${base}-${n}`;
    const r=await fetchFn(`https://api.github.com/repos/${repo}/contents/content/mods/${slug}.json`,{method:'PUT',headers:{authorization:'Bearer '+token,accept:'application/vnd.github+json','x-github-api-version':'2022-11-28','user-agent':'fm-mods-comunidad-envios','content-type':'application/json'},
      body:JSON.stringify({message:`Borrador de envío: ${ficha.title.slice(0,70)}`,content:b64,branch})});
    if(r.status===201)return slug;
    if(r.status!==422)throw new Error('github '+r.status)}
  throw new Error('slug')};

// Reserva un hueco en «grupo»: escribe una clave única y cuenta las del grupo; si hay más de «max» la devuelve. Con lectura fuerte, de N intentos
// simultáneos pasan como mucho «max» (el último en escribir ve a todos); puede rechazar de más, nunca de menos. Lanza si el almacén falla.
const reserve=async(store,group,max,now)=>{
  const key=`${group}/${String(now).padStart(15,'0')}-${randomUUID()}`;
  await store.setJSON(key,{t:now});
  let blobs;try{({blobs}=await store.list({prefix:group+'/'}))}catch(e){await store.delete(key).catch(()=>{});throw e}
  if(blobs.length>max){await store.delete(key).catch(()=>{});return{ok:false}}
  return{ok:true,key}};
const release=(store,keys)=>Promise.all(keys.map(k=>store.delete(k).catch(()=>{})));

export const handle=async(req,ip,{store,salt,token,repo='Ferruchi77/fm-mods-comunidad',branch='main',fetchFn=globalThis.fetch,now=Date.now()}={})=>{
  if(req.method!=='POST')return json({error:'method'},405);
  const bad=checkOrigin(req);if(bad)return bad;
  if(!/application\/json/i.test(req.headers.get('content-type')||''))return json({error:'type'},415);
  if(Number(req.headers.get('content-length')||0)>MAXBODY)return json({error:'size'},413);
  let raw;try{raw=await req.text()}catch{return json({error:'body'},400)}
  if(raw.length>MAXBODY)return json({error:'size'},413);
  let b;try{b=JSON.parse(raw)}catch{return json({error:'json'},400)}
  if(!b||typeof b!=='object'||Array.isArray(b))return json({error:'json'},400);
  // Bots: campo trampa relleno o envío demasiado rápido → respuesta «correcta» sin crear nada (para que no sepan qué los delata)
  if(String(b.web||'').trim()!==''||!(Number(b.ms)>=MIN_MS))return json({ok:true});
  const v=validate(b);if(!v.ok)return json({error:'invalid',field:v.field},400);
  if(!salt||!token||!store)return json({error:'config'},503);
  if(!ip)return json({error:'ip'},400);
  // Límites: PER_HOUR envíos por persona y hora (IP con hash y clave, nunca en claro) y PER_DAY en total al día, contados por separado.
  // V3.9 · SEG-04/09: cada intento reserva su cupo con una clave propia (sin leer-comparar-escribir) y se devuelve si no llega el 201.
  // Si el almacén falla no se crea nada (503).
  const mine=`ip-${hid(salt,ip)}-${Math.floor(now/HOUR)}`,all=`day-${day(now)}`,held=[];
  try{
    const a=await reserve(store,mine,PER_HOUR,now);if(!a.ok)return json({error:'rate'},429);held.push(a.key);
    const g=await reserve(store,all,PER_DAY,now);if(!g.ok){await release(store,held);return json({error:'rate'},429)}held.push(g.key);
  }catch{await release(store,held);return json({error:'store'},503)}
  try{const slug=await create(fetchFn,{token,repo,branch},v.ficha,now);return json({ok:true,slug})}
  catch{await release(store,held);return json({error:'upstream'},502)}};

export default async (req,context)=>{const {getStore}=await import('@netlify/blobs');
  return handle(req,context?.ip||req.headers.get('x-nf-client-connection-ip')||'',{store:getStore({name:'mod-envios',consistency:'strong'}),salt:process.env.STATS_SALT||undefined,token:process.env.ENVIOS_GITHUB_TOKEN||undefined,
    repo:process.env.ENVIOS_REPO||undefined,branch:process.env.ENVIOS_BRANCH||undefined})};
export const config={path:'/api/envio'};
