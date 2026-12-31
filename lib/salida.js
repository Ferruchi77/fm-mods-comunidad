// Sitemap, RSS, robots, datos del buscador, redirecciones, informe de calidad, sw.js y avisos finales.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {ALLV,AUTHORS,BADGE,C,CATS,DICT,cli,FEAT,I18N_JS,LANGS,LATEST,LM,OUT,SITE,V,W,authText,catOf,cspPublica,esc,fs,mods,p,plain,searchKey,strictW,trMissing,trTo,ups,variant}=BX;
// SEO + estáticos
W(`${OUT}/sitemap.xml`,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${SITE.pages.map(({path:u,alt,paths})=>{
  const m=mods.find(x=>u==='/mod/'+x.slug+'/'),ap=SITE.authPages.find(x=>u==='/autor/'+x.slug+'/'),lm=x=>(x.upd[0]&&x.upd[0].date)||x.date,d=m?lm(m):ap?ap.ms.map(lm).filter(Boolean).sort().pop():/^\/(aviso-legal|privacidad)\//.test(u)?'':String((ups[0]&&ups[0].date)||'').slice(0,10);
  const url=l=>C.url+(LM[l].slug?'/'+LM[l].slug:'')+((paths&&paths[l])||u),alts=alt?LANGS.map(l=>`<xhtml:link rel="alternate" hreflang="${LM[l].hl}" href="${url(l)}"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${url('es')}"/>`:'';
  return(alt?LANGS:['es']).map(l=>`<url><loc>${url(l)}</loc>${alts}${d?`<lastmod>${String(d).slice(0,10)}</lastmod>`:''}</url>`).join('')}).join('')}</urlset>`);
const rd=d=>new Date(d).toUTCString();
// V3.16 · I18N-02: un feed por idioma (español en /rss.xml; el resto en /en/rss.xml, /ca/…, /fr/…, /pt-br/…, /it/…). Canal, «Nuevo:»/«Actualizado:» y categorías salen de locales/*.json; nombre y texto de cada novedad, de content/traducciones.json (sin traducir: el original, como en las páginas).
for(const l of LANGS){const D=DICT[l],base=LM[l].slug?'/'+LM[l].slug:'',cn=c=>{const x=catOf(c);return (x.t&&x.t[l])||x.n};
W(`${OUT}${base}/rss.xml`,`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(C.name+' — '+D.nav_news)}</title><link>${C.url}${base}/</link><atom:link href="${C.url}${base}/rss.xml" rel="self" type="application/rss+xml"/><description>${esc(D.rss_desc.replace('{name}',()=>C.name))}</description><language>${LM[l].loc}</language>${ups.length?`<lastBuildDate>${rd(ups[0].date)}</lastBuildDate>`:''}${ups.slice(0,30).map(u=>{const link=`${C.url}${base}/mod/${u.m.slug}/`,ti=trTo(u.m.title,l),t=u.type==='new'?D.b_new+': '+ti:D.b_upd+': '+ti+(u.ver?' '+u.ver:''),dsc=plain(trTo(u.type==='new'?(u.m.description||''):(u.note||u.m.description||''),l));return `<item><title>${esc(t+' ('+u.m.vers.join(', ')+')')}</title><link>${link}</link><guid isPermaLink="false">${link}#${u.type}-${String(u.date).slice(0,10)}</guid><pubDate>${rd(u.date)}</pubDate>${u.m.cats.map(c=>`<category>${esc(cn(c))}</category>`).join('')}<description>${esc(String(dsc).replace(/\s+/g,' ').trim().slice(0,300).replace(/[\uD800-\uDBFF]$/,''))}</description></item>`}).join('')}</channel></rss>`);}
W(`${OUT}/robots.txt`,`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${C.url}/sitemap.xml\n`);
W(`${OUT}/data/search.json`,JSON.stringify(mods.map(m=>({s:m.slug,t:m.title,tt:Object.fromEntries(LANGS.map(l=>[l,trTo(m.title,l)]).filter(([l,x])=>x&&x!==String(m.title).trim())),a:authText(m),v:m.vers,c:m.cats.map(c=>catOf(c).n),cx:m.cats.map(c=>catOf(c).t||null),i:variant(m.cover,320)||m.cover||'',n:searchKey(m)}))));
// V3.13 · SEG-21: meta.json (correo, autores…) solo lo lee el panel → se emite bajo /admin/ (noindex y CSP del panel), ya no en /data/
W(`${OUT}/admin/meta.json`,JSON.stringify({C:{url:C.url,email:C.email,x:C.x,reload:C.reload},CATS,BADGE,LATEST,versions:ALLV,AUTHORS,ES:cli(DICT.es),version:C.version}));
fs.cpSync('public',OUT,{recursive:true});
fs.copyFileSync('lib/estado.js',p.join(OUT,'admin/estado.js'));   // V3.8 · COD-05: el panel usa la misma definición de estado que el build (window.FMEstado)
// V3.11 · SEG-15: Decap CMS ya no se carga de unpkg. Viene de la devDependency `decap-cms` (versión exacta en package-lock.json, vigilada por Dependabot)
// y se copia a /admin/: el bundle, sus trozos «NNN.decap-cms.js» y los .wasm (los carga desde su propia carpeta); sin los .map (24 MB).
{const D='node_modules/decap-cms/dist';
 if(fs.existsSync(D+'/decap-cms.js')){for(const f of fs.readdirSync(D)){if(/decap-cms\.js(\.LICENSE\.txt)?$|\.wasm$/.test(f))fs.copyFileSync(p.join(D,f),p.join(OUT,'admin',f))}}
 else{console.warn('⚠ Falta node_modules/decap-cms: el panel /admin/ no cargaría (ejecuta «npm ci»).');
  if(process.env.NETLIFY){console.error('✖ En Netlify no se publica un panel sin Decap: falla el build y se conserva el despliegue anterior (¿se instalan las devDependencies?). Fuera de Netlify solo avisa: las pruebas compilan copias del proyecto sin node_modules.');process.exit(1)}}}
// Redirecciones 301 de las fichas renombradas (scripts/renombrados.json) en cada idioma, para no romper enlaces, favoritos ni posicionamiento
try{const REN=JSON.parse(fs.readFileSync('scripts/renombrados.json','utf8')).slugs||{};
  const lines=Object.entries(REN).flatMap(([o,n])=>['',...LANGS.slice(1).map(l=>l==='pt'?'/pt-br':'/'+l)].map(b=>`${b}/mod/${o}/ ${b}/mod/${n}/ 301`));
  if(lines.length)fs.appendFileSync(p.join(OUT,'_redirects'),(fs.existsSync('public/_redirects')?'\n':'')+'# Fichas renombradas (generado desde scripts/renombrados.json)\n'+lines.join('\n')+'\n')}catch{}
// V3.20: las URL antiguas de categoría (/categoria/<id>/) van a la nueva de cada idioma
{const R=LANGS.flatMap(l=>{const b=LM[l].slug?'/'+LM[l].slug:'';return Object.entries(CATS).filter(([k,c])=>k!==c.u[l]).map(([k,c])=>`${b}/categoria/${k}/ ${b}/categoria/${c.u[l]}/ 301`)});
 const rf=p.join(OUT,'_redirects'),pre=fs.existsSync(rf)&&!/\n$/.test(fs.readFileSync(rf,'utf8'))?'\n':'';
 if(R.length)fs.appendFileSync(rf,pre+'# Categorías (generado)\n'+R.join('\n')+'\n')}
// V3.12 · I18N-06: cada /<idioma>/* sin página va a su 404.html (el español usa /404.html, que Netlify sirve solo). Las reglas no pisan archivos que existen.
{const rf=p.join(OUT,'_redirects'),pre=fs.existsSync(rf)&&!/\n$/.test(fs.readFileSync(rf,'utf8'))?'\n':'';
 fs.appendFileSync(rf,pre+'# 404 propia por idioma (generado)\n'+LANGS.slice(1).map(l=>`/${LM[l].slug}/* /${LM[l].slug}/404.html 404`).join('\n')+'\n')}
fs.rmSync(p.join(OUT,'js/i18n.js'),{force:true});LANGS.forEach(l=>W(`${OUT}/js/i18n.${l}.js`,I18N_JS[l])); // V3.10 · PER-02: el núcleo + es + el idioma (un archivo por idioma, con su hash en la URL)
// El panel carga /js/marcado.js, /js/ficha.js, /js/richtext.js, /js/widgets.js (V3.14 · COD-01: una sola copia, ya no hay otra en /admin/) y /css/style.css: se versionan también (esas rutas se cachean un año)
{const f=p.join(OUT,'admin/index.html'),g=p.join(OUT,'admin/preview.js');
 if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('/js/marcado.js"','/js/marcado.js?v='+V.marcado+'"').replace('/js/ficha.js"','/js/ficha.js?v='+V.ficha+'"').replace('/js/richtext.js"','/js/richtext.js?v='+V.richtext+'"').replace('/js/widgets.js"','/js/widgets.js?v='+V.widgets+'"'));
 if(fs.existsSync(g))fs.writeFileSync(g,fs.readFileSync(g,'utf8').replace("'/css/style.css'","'/css/style.css?v="+V.css+"'"))}
try{const up='public/img/uploads';fs.readdirSync(up).forEach(f=>{const sz=fs.statSync(p.join(up,f)).size;if(sz>400*1024)console.warn(`⚠ ${f} pesa ${(sz/1048576).toFixed(1)} MB: súbela más ligera (JPG o WebP, ~1200 px de ancho) para que cargue rápido`)})}catch{}
// Informe de calidad de las fichas (lo muestra /admin/estadisticas.html) y service worker con versión
{const miss=m=>[!m.screenshots.length&&'capturas',!String(m.card_text||'').trim()&&'texto breve',!m.modified&&'fecha de modificación',!/^\/img\//.test(String(m.cover||''))&&'portada externa'].filter(Boolean);
 // V3.3 · «feat» = ficha Imprescindible (distintivo destacado o campo featured): el informe las pone primero. Solo informa; nunca hace fallar el build ni el CI.
 const Q=mods.map(m=>({slug:m.slug,title:m.title,status:m.status||'',feat:!!(m.featured||(m.badges||[]).some(b=>FEAT.includes(b))),missing:miss(m)}));
 W(`${OUT}/admin/calidad.json`,JSON.stringify({generated:new Date().toISOString().slice(0,10),mods:Q}));
 const bad=Q.filter(q=>q.missing.length),badF=bad.filter(q=>q.feat);console.log(`· calidad: ${bad.length} de ${Q.length} fichas con algún campo opcional sin rellenar (${badF.length} de ${Q.filter(q=>q.feat).length} imprescindibles; detalle en /admin/estadisticas.html)`)}
{const f=p.join(OUT,'sw.js');if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/__BUILD__/g,C.version+'-'+V.css+V.app+V.i18n))}
// V3.13 · SEG-08 · CSP por cabecera. Sustituye al <meta> con 'unsafe-inline': se recorren los .html ya generados, se calcula el sha256 de cada <script> inline
// (el JSON-LD no ejecuta código y no cuenta) y se añade a dist/_headers (parte fija: public/_headers). Las reglas públicas se escriben por carpeta de primer nivel
// con páginas (nunca «/*») para que no se solapen con /admin/*: si Netlify sumase dos CSP, el panel quedaría limitado por la pública.
{const sha=t=>'sha256-'+require('crypto').createHash('sha256').update(t,'utf8').digest('base64'),
 htmls=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmls(p.join(d,e.name)):e.name.endsWith('.html')?[p.join(d,e.name)]:[]),
 inline=h=>[...h.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/type=["']?application\/ld\+json/i.test(m[1])).map(m=>m[2]),
 pub=new Set(),adm=new Set(),tops=new Set();
 for(const f of htmls(OUT)){const rel=p.relative(OUT,f).split(p.sep),h=fs.readFileSync(f,'utf8');
  if(rel[0]==='admin'){inline(h).forEach(t=>adm.add(sha(t)));continue}
  inline(h).forEach(t=>pub.add(sha(t)));tops.add(rel.length===1?(rel[0]==='index.html'?'/':'/'+rel[0]):'/'+rel[0]+'/*')}
 // El panel: sus <script> inline, los atributos onload/onerror de la vista previa (hace falta 'unsafe-hashes' y el hash de cada valor).
 // 'unsafe-eval' SOLO en el panel: Decap valida config.yml con AJV, que compila el esquema con new Function; sin él no arranca (EvalError). La CSP pública no lo lleva.
 // 'unsafe-inline' en style-src es inevitable: Decap inyecta <style>. connect-src https: porque la vista previa sondea los enlaces de descarga (fetch no-cors a cualquier web); blob: porque Decap lee con fetch() la imagen recién elegida antes de subirla a GitHub (sin él, «TypeError: Failed to fetch» al guardar).
 const pv=p.join(OUT,'admin/preview.js'),hand=fs.existsSync(pv)?[...fs.readFileSync(pv,'utf8').matchAll(/\son(?:load|error)="([^"]*)"/g)].map(m=>sha(m[1])):[];
 const ADM=["default-src 'self'",`script-src 'self' 'unsafe-eval' 'wasm-unsafe-eval' 'unsafe-hashes'${[...new Set([...adm,...hand])].sort().map(h=>` '${h}'`).join('')}`,"style-src 'self' 'unsafe-inline'","img-src 'self' data: blob: https:","font-src 'self' data:","connect-src 'self' https: blob:","frame-src 'self' blob:","object-src 'none'","base-uri 'self'","form-action 'self'","manifest-src 'self'","worker-src 'self' blob:","frame-ancestors 'self'"].join('; ');
 const hf=p.join(OUT,'_headers'),base=fs.existsSync(hf)?fs.readFileSync(hf,'utf8').replace(/\s*$/,'\n'):'';
 fs.writeFileSync(hf,base+'# CSP por cabecera (generado por build.js · V3.13 · SEG-08; no editar aquí: se cambia en lib/layout.js y lib/salida.js)\n'
  +[...tops].sort().map(t=>`${t}\n  ${C.adsense&&C.adsCsp!=='enforce'?'Content-Security-Policy-Report-Only':'Content-Security-Policy'}: ${cspPublica([...pub].sort())}\n`).join('')
  +`/admin/*\n  Content-Security-Policy: ${ADM}\n`)}
if(C.adsense)W(`${OUT}/ads.txt`,`google.com, ${C.adsense.replace(/^ca-/,'')}, DIRECT, f08c47fec0942fa0\n`);
if(trMissing.size){const per=LANGS.slice(1).map(l=>[l,[...trMissing.values()].filter(x=>x.has(l)).length]).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join(' · ');
  console.warn(`⚠ ${trMissing.size} texto(s) de novedades/tarjetas sin traducir (se ven en español en los demás idiomas${per?'; '+per:''}). Pásaselos a Claude: node scripts/translate.js --check`)}
if(strictW.length&&process.env.STRICT==='1'){console.error(`\n${strictW.length} problema(s) con STRICT=1:`);strictW.forEach(x=>console.error('  '+x));process.exit(1)}
console.log(`OK: ${mods.length} mods → ${OUT}/`);
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['ALLV','AUTHORS','BADGE','C','CATS','DICT','cli','FEAT','I18N_JS','LANGS','LATEST','LM','OUT','SITE','V','W','authText','catOf','cspPublica','esc','fs','mods','p','plain','searchKey','strictW','trMissing','trTo','ups','variant'];   // lo que lee de BX al cargarse
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
