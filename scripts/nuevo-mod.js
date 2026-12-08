#!/usr/bin/env node
// V3.3 · Importador por URL: crea un BORRADOR de ficha a partir de la página de un mod.
//   node scripts/nuevo-mod.js <url>          (o: npm run nuevo -- <url>)
//   node scripts/nuevo-mod.js <url> --dry    solo muestra lo que haría, no escribe nada
// Lee título, descripción e imagen (etiquetas Open Graph) y crea content/mods/<slug>.json con el estado «🟡 Borrador / En revisión»
// (los borradores NO salen en la web). Descarga la portada a public/img/covers/ (en WebP si `sharp` está instalado).
// Garantías: nunca sobrescribe una ficha existente (el archivo se crea con la opción «wx»; si el nombre ya existe se añade -2, -3…);
// si otra ficha ya usa ese enlace de descarga, no crea nada. Si la página bloquea a los robots (Sortitoutsi, Patreon, MediaFire…), avisa
// y crea la ficha solo con la URL para rellenar a mano. Variables: MODS_DIR (content/mods), PUBLIC_DIR (public).
const fs=require('fs'),p=require('path'),crypto=require('crypto');
const UA='Mozilla/5.0 (compatible; FMModsImport/1.0)',MAXHTML=2*1024*1024,MAXIMG=25*1024*1024,STATUS='🟡 Borrador / En revisión';

const ENT={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'",nbsp:' ',ndash:'–',mdash:'—',hellip:'…',rsquo:'’',lsquo:'‘',rdquo:'”',ldquo:'“'};
const decode=s=>String(s==null?'':s).replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi,(m,e)=>{
  if(e[0]==='#'){const n=e[1].toLowerCase()==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);try{return n>0&&n<=0x10ffff?String.fromCodePoint(n):m}catch{return m}}
  const v=ENT[e.toLowerCase()];return v==null?m:v});
const clean=s=>decode(s).replace(/\s+/g,' ').trim();

// Lee las etiquetas <meta> y <title> de un HTML. Devuelve {title,description,image,site}.
function parseMeta(html,base){
  const h=String(html||'').slice(0,MAXHTML),M={};
  for(const t of h.match(/<meta\b[^>]*>/gi)||[]){
    const A={};for(const m of t.matchAll(/([a-zA-Z:_-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g))A[m[1].toLowerCase()]=m[2]!=null?m[2]:m[3]!=null?m[3]:m[4];
    const k=String(A.property||A.name||'').toLowerCase(),v=clean(A.content);if(k&&v&&!(k in M))M[k]=v}
  const tt=(h.match(/<title[^>]*>([\s\S]*?)<\/title>/i)||[])[1];
  let title=M['og:title']||M['twitter:title']||clean(tt),site=M['og:site_name']||'';
  if(site&&title.length>site.length){const t2=title.replace(new RegExp(`\\s*[-–—|·:]\\s*${site.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')}\\s*$`,'i'),'').trim();if(t2)title=t2}
  let image=M['og:image:secure_url']||M['og:image']||M['twitter:image']||M['twitter:image:src']||'';
  if(image){try{image=new URL(image,base).href}catch{image=''}if(!/^https?:\/\//i.test(image))image=''}
  return{title:title.slice(0,120),description:(M['og:description']||M['twitter:description']||M.description||'').slice(0,2000),image,site}}

const slugify=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' y ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'');
const today=d=>{const x=d||new Date();return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,'0')}-${String(x.getDate()).padStart(2,'0')}`};
const isUrl=u=>{try{const x=new URL(u);return x.protocol==='https:'||x.protocol==='http:'}catch{return false}};

// Título de reserva cuando la página no se puede leer: último tramo de la ruta (o el dominio), con mayúscula inicial.
const titleFromUrl=u=>{const x=new URL(u),seg=decodeURIComponent(x.pathname).split('/').filter(Boolean).pop()||x.hostname.replace(/^www\./,'');
  const t=seg.replace(/\.[a-z0-9]{2,4}$/i,'').replace(/[-_.+]+/g,' ').replace(/\b\d{5,}\b/g,'').replace(/\s+/g,' ').trim()||x.hostname;return t.charAt(0).toUpperCase()+t.slice(1)};

async function get(fetchFn,url,{max,type}){
  const c=new AbortController(),t=setTimeout(()=>c.abort(),20000);
  try{const r=await fetchFn(url,{signal:c.signal,redirect:'follow',headers:{'user-agent':UA,accept:type==='img'?'image/*,*/*;q=0.8':'text/html,application/xhtml+xml,*/*;q=0.8','accept-language':'es,en;q=0.8'}});
    if(!r.ok)throw new Error('HTTP '+r.status);
    const ct=String(r.headers.get('content-type')||'').toLowerCase();
    if(type==='html'&&ct&&!/html|xml/.test(ct))throw new Error('la dirección no es una página web ('+ct.split(';')[0]+')');
    if(type==='img'&&ct&&!/^image\//.test(ct))throw new Error('no es una imagen ('+ct.split(';')[0]+')');
    const buf=Buffer.from(await r.arrayBuffer());if(buf.length>max)throw new Error('demasiado grande');
    return{buf,ct}}
  catch(e){throw new Error(e&&e.name==='AbortError'?'tiempo de espera agotado':(e&&e.message)||String(e))}
  finally{clearTimeout(t)}}

const EXT={'image/png':'png','image/jpeg':'jpg','image/jpg':'jpg','image/gif':'gif','image/webp':'webp','image/avif':'avif','image/svg+xml':'svg'};

// Descarga la portada a public/img/covers/. Con sharp: WebP de 1200 px + miniaturas -320/-640 (como scripts/imagenes.js). Sin sharp: el archivo tal cual.
async function saveCover(fetchFn,imgUrl,slug,coversDir,sharpFn){
  const {buf,ct}=await get(fetchFn,imgUrl,{max:MAXIMG,type:'img'}),h=crypto.createHash('sha1').update(imgUrl).digest('hex').slice(0,8);
  fs.mkdirSync(coversDir,{recursive:true});
  if(sharpFn){
    const enc=w=>sharpFn(buf,{failOn:'none'}).rotate().resize({width:w,withoutEnlargement:true}).webp({quality:72,effort:5}).toBuffer(),name=`${slug}-cover-${h}.webp`;
    const out=await enc(1200);fs.writeFileSync(p.join(coversDir,name),out);
    for(const w of [320,640])fs.writeFileSync(p.join(coversDir,name.replace(/\.webp$/,`-${w}.webp`)),await enc(w));
    return '/img/covers/'+name}
  const ext=EXT[ct.split(';')[0].trim()]||(p.extname(new URL(imgUrl).pathname).slice(1).toLowerCase().replace(/[^a-z0-9]/g,'')||'jpg'),name=`${slug}-cover-${h}.${ext}`;
  fs.writeFileSync(p.join(coversDir,name),buf);return '/img/covers/'+name}

// opts: fetch, now, modsDir, publicDir, sharp (null = sin conversión), dry, log
async function run(url,opts={}){
  const o={fetch:opts.fetch||globalThis.fetch,modsDir:opts.modsDir||process.env.MODS_DIR||'content/mods',publicDir:opts.publicDir||process.env.PUBLIC_DIR||'public',log:opts.log||console.log,warn:opts.warn||console.warn,dry:!!opts.dry};
  let sharpFn=opts.sharp;if(sharpFn===undefined){try{sharpFn=require('sharp')}catch{sharpFn=null}}
  url=String(url||'').trim();
  if(!isUrl(url))throw new Error('Pon la dirección completa del mod, empezando por https://  (ejemplo: npm run nuevo -- https://…)');
  const existing=fs.existsSync(o.modsDir)?fs.readdirSync(o.modsDir).filter(f=>f.endsWith('.json')):[];
  for(const f of existing){let m;try{m=JSON.parse(fs.readFileSync(p.join(o.modsDir,f),'utf8'))}catch{continue}
    const urls=[m.download_url,...(Array.isArray(m.download_urls)?m.download_urls.map(x=>x&&x.url):[]),...(m.download_urls&&!Array.isArray(m.download_urls)?Object.values(m.download_urls):[])].filter(Boolean);
    if(urls.includes(url))throw new Error(`Ya existe una ficha con ese enlace de descarga: content/mods/${f}. No se ha creado nada.`)}
  let meta={title:'',description:'',image:'',site:''},blocked=null;
  try{const {buf}=await get(o.fetch,url,{max:MAXHTML,type:'html'});meta=parseMeta(buf.toString('utf8'),url)}
  catch(e){blocked=e.message;o.warn(`⚠ No se pudo leer la página (${blocked}). Algunos sitios bloquean a los robots: se crea la ficha solo con el enlace, para rellenar a mano.`)}
  if(!blocked&&!meta.title&&!meta.description&&!meta.image)o.warn('⚠ La página no trae datos Open Graph: se crea la ficha solo con el enlace, para rellenar a mano.');
  const title=meta.title||titleFromUrl(url),base=slugify(title)||slugify(new URL(url).hostname)||'mod-nuevo';
  let slug=base,n=2;while(fs.existsSync(p.join(o.modsDir,slug+'.json')))slug=`${base}-${n++}`;
  let cover='';
  if(meta.image){
    if(o.dry)cover='(se descargaría '+meta.image+')';
    else try{cover=await saveCover(o.fetch,meta.image,slug,p.join(o.publicDir,'img/covers'),sharpFn)}catch(e){o.warn(`⚠ No se pudo descargar la portada (${e.message}): ponla a mano en el panel.`)}}
  const ficha={title,status:STATUS,date:today(opts.now),download_url:url,description:meta.description,categories:[],fm_versions:[],badges:[],authors:[],screenshots:[],...(cover?{cover}:{})};
  const file=p.join(o.modsDir,slug+'.json');
  if(o.dry){o.log(`(simulación) crearía ${file}\n${JSON.stringify(ficha,null,2)}`);return{slug,file,ficha,dry:true,blocked}}
  fs.mkdirSync(o.modsDir,{recursive:true});
  fs.writeFileSync(file,JSON.stringify(ficha,null,2)+'\n',{flag:'wx'});   // «wx»: falla si el archivo ya existe, nunca pisa una ficha
  o.log(`✔ Borrador creado: ${file}${cover?`\n✔ Portada: ${cover}`:''}`);
  o.log('Siguiente paso: abre la ficha en el panel (/admin/), elige categoría, versiones de FM y autor, revisa el texto y pasa el estado a «🟢 Publicado».');
  return{slug,file,ficha,dry:false,blocked}}

module.exports={parseMeta,slugify,titleFromUrl,decode,run,STATUS};
if(require.main===module){
  const a=process.argv.slice(2),url=a.find(x=>!x.startsWith('--')),dry=a.includes('--dry');
  if(!url||a.includes('--help')){console.log('Uso: node scripts/nuevo-mod.js <url-del-mod> [--dry]\n     npm run nuevo -- <url-del-mod>');process.exit(url?0:1)}
  run(url,{dry}).catch(e=>{console.error('✖ '+e.message);process.exit(1)})}
