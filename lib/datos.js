// Versiones, imágenes (miniaturas, srcset), estadísticas al compilar y extractos/meta descripciones.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {C,LM,ad,catOf,ctx,esc,fs,mods,norm,p,plain,readDir,titles,tx,verYear,vk}=BX;
const ALLV=[...new Set([...readDir('content/versiones').map(v=>v.name),...mods.flatMap(m=>m.vers)])].filter(v=>vk(v).toUpperCase()!=='FM25').sort((a,b)=>verYear(b)-verYear(a)||String(a).localeCompare(String(b)));
const LATEST=ALLV[0];ctx.LATEST=LATEST;ctx.ad=ad;
const VPAGES=ALLV.filter(v=>mods.some(m=>m.vers.includes(v))),vslug=v=>vk(v).toLowerCase();   // versiones con página propia (/version/fm27/)
const variant=(u,w)=>{const x=String(u||''),t=x.replace(/\.webp$/i,`-${w}.webp`);return /^\/img\/(covers|uploads)\//.test(x)&&t!==x&&fs.existsSync(p.join('public',t))?t:''};   // miniaturas -320/-640 que crea scripts/imagenes.js
const thumb=u=>variant(u,640)||String(u||'');
// Ancho real de un WebP leyendo su cabecera (VP8, VP8L o VP8X): permite poner el descriptor «Nw» correcto a la imagen original en el srcset
const webpW=file=>{try{const fd=fs.openSync(file,'r'),b=Buffer.alloc(32);fs.readSync(fd,b,0,32,0);fs.closeSync(fd);
  if(b.toString('ascii',0,4)!=='RIFF'||b.toString('ascii',8,12)!=='WEBP')return 0;
  const k=b.toString('ascii',12,16);
  if(k==='VP8 ')return b.readUInt16LE(26)&0x3fff;
  if(k==='VP8L')return 1+(((b[22]&0x3f)<<8)|b[21]);
  if(k==='VP8X')return 1+(b[24]|(b[25]<<8)|(b[26]<<16));
  return 0}catch{return 0}};
// srcset con las miniaturas existentes (320, 640) y la imagen original con su ancho real; `sizes` dice cuánto ocupa en pantalla para que el navegador elija la justa
const srcset=(u,sizes,max=Infinity)=>{const x=String(u||''),L=[320,640].filter(w=>w<=max&&variant(x,w)).map(w=>`${esc(variant(x,w))} ${w}w`);
  if(!L.length)return '';
  const W=/^\/img\//.test(x)?webpW(p.join('public',x)):0;if(W>640&&W<=max)L.push(`${esc(x)} ${W}w`);
  return ` srcset="${L.join(', ')}" sizes="${sizes}"`};
ctx.variant=variant;ctx.imgW=u=>/^\/img\//.test(String(u||''))?webpW(p.join('public',u)):0;   // la ficha usa las mismas miniaturas que las tarjetas
const SZ_CARD='(max-width:600px) 46vw, 260px';   // tarjeta (≤240 px en la parrilla, 2 columnas en móvil)
const lmOf=m=>[m.upd[0]&&m.upd[0].date,m.modified,m.date].filter(Boolean).map(x=>String(x).slice(0,10)).sort().pop()||'';
const isPaid=m=>m.badges.some(b=>/pago|paid|premium/i.test(b));
const AUTH_OPTS=[...new Map(mods.flatMap(m=>m.auth.map(a=>[norm(a.name).trim(),a.name]))).entries()].filter(([k])=>k&&k!=='autor desconocido').sort((a,b)=>a[1].localeCompare(b[1],'es',{sensitivity:'base'}));
// Estadísticas públicas en el momento de compilar (solo para el JSON-LD con la valoración media). Sin red, o si el sitio aún no existe, se omite sin error.
// V3.14 · COD-12: espera máxima 3 s (antes 7 s, con tope de 9 s del proceso): una API lenta ya no alarga el build ni lo hace distinto de una compilación a otra.
let STATS={};
if(process.env.NO_STATS_FETCH!=='1'&&/^https?:/.test(C.url)){try{STATS=JSON.parse(require('child_process').execFileSync(process.execPath,['-e',"fetch(process.argv[1],{signal:AbortSignal.timeout(3000)}).then(r=>r.ok?r.text():'{}').then(t=>process.stdout.write(t)).catch(()=>process.stdout.write('{}'))",C.url+'/api/stats'],{timeout:4500,encoding:'utf8'}))||{}}catch{STATS={}}}
const DLTOT=Object.values(STATS||{}).reduce((a,x)=>a+(x&&Number.isFinite(x.downloads)&&x.downloads>0?x.downloads:0),0);   // V3.1: descargas totales (0 = sin datos: no se muestra)
const dts=d=>d?new Date(d).toLocaleDateString(LM[BX.CUR].loc,{day:'numeric',month:'short',year:'numeric'}):'';
// Extracto de ~140 caracteres: corta en la última palabra completa (nunca a media palabra) y quita la puntuación final antes del «…»
// Recorta a n caracteres en la última palabra completa (nunca a media palabra)
const cut=(t,n)=>{t=String(t||'');if(t.length<=n)return t;let c=t.slice(0,n-1);const i=c.lastIndexOf(' ');if(i>n*.6)c=c.slice(0,i);return c.replace(/[\s,;:.\-–—(«"]+$/,'')+'…'};
// V3.2 · meta descripción de la ficha (también og:description y twitter:description): el texto breve de la tarjeta (card_text) o, si falta, el extracto; máx. 160 caracteres y en el idioma de la página
const metaDesc=m=>{const c=String(m.card_text||'').trim();return cut(c?plain(tx(c)):exc(tx(m.description)),160)};
const exc=t=>{t=plain(t);if(t.length<=160)return t;let c=t.slice(0,159).replace(/[\uD800-\uDBFF]$/,'');   // V3.0: sin partir un emoji por la mitad
  const i=c.lastIndexOf(' ');if(i>110)c=c.slice(0,i);   // V2.8: ~160 caracteres para aprovechar las 4-5 líneas de la tarjeta
 return c.replace(/[\s,;:.\-–—(«"]+$/,'')+'…'};
// V3.16 · I18N-07: UNA clave de búsqueda por ficha. La usan la parrilla (data-t de la tarjeta) y las sugerencias (n de search.json): antes la de sugerencias no incluía el texto breve y los mismos términos daban resultados distintos.
const searchKey=m=>norm([...titles(m),...m.auth.map(a=>a.name),...m.vers,...m.cats.map(c=>catOf(c).n),...m.cats.flatMap(c=>Object.values(catOf(c).t||{})),...m.tags,m.card_text||''].join(' '));
return {ALLV,LATEST,VPAGES,vslug,variant,thumb,srcset,SZ_CARD,lmOf,isPaid,AUTH_OPTS,STATS,DLTOT,dts,cut,metaDesc,exc,searchKey};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['C','LM','ad','catOf','ctx','esc','fs','mods','norm','p','plain','readDir','titles','tx','verYear','vk'];   // lo que lee de BX al cargarse
module.exports.late=['CUR'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=['ALLV','LATEST','VPAGES','vslug','variant','thumb','srcset','SZ_CARD','lmOf','isPaid','AUTH_OPTS','STATS','DLTOT','dts','cut','metaDesc','exc','searchKey'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
