// Sitemap, RSS, robots, datos del buscador, redirecciones, informe de calidad, sw.js y avisos finales.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {ALLV,AUTHORS,BADGE,C,CATS,DICT,cli,FEAT,I18N_JS,LANGS,LATEST,LM,OUT,SITE,V,W,authText,catOf,esc,fs,mods,norm,p,plain,strictW,titles,trMissing,trTo,ups,variant}=BX;
// SEO + estáticos
W(`${OUT}/sitemap.xml`,`<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">${SITE.pages.map(({path:u,alt})=>{
  const m=mods.find(x=>u==='/mod/'+x.slug+'/'),ap=SITE.authPages.find(x=>u==='/autor/'+x.slug+'/'),lm=x=>(x.upd[0]&&x.upd[0].date)||x.date,d=m?lm(m):ap?ap.ms.map(lm).filter(Boolean).sort().pop():/^\/(aviso-legal|privacidad)\//.test(u)?'':String((ups[0]&&ups[0].date)||'').slice(0,10);
  const url=l=>C.url+(LM[l].slug?'/'+LM[l].slug:'')+u,alts=alt?LANGS.map(l=>`<xhtml:link rel="alternate" hreflang="${LM[l].hl}" href="${url(l)}"/>`).join('')+`<xhtml:link rel="alternate" hreflang="x-default" href="${url('es')}"/>`:'';
  return(alt?LANGS:['es']).map(l=>`<url><loc>${url(l)}</loc>${alts}${d?`<lastmod>${String(d).slice(0,10)}</lastmod>`:''}</url>`).join('')}).join('')}</urlset>`);
const rd=d=>new Date(d).toUTCString();
W(`${OUT}/rss.xml`,`<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel><title>${esc(C.name)} — Novedades</title><link>${C.url}/</link><atom:link href="${C.url}/rss.xml" rel="self" type="application/rss+xml"/><description>Mods nuevos y actualizaciones de Football Manager publicados en ${esc(C.name)}.</description><language>es-ES</language>${ups.length?`<lastBuildDate>${rd(ups[0].date)}</lastBuildDate>`:''}${ups.slice(0,30).map(u=>{const link=`${C.url}/mod/${u.m.slug}/`,t=u.type==='new'?'Nuevo: '+u.m.title:'Actualizado: '+u.m.title+(u.ver?' '+u.ver:''),dsc=plain(u.type==='new'?(u.m.description||''):(u.note||u.m.description||''));return `<item><title>${esc(t+' ('+u.m.vers.join(', ')+')')}</title><link>${link}</link><guid isPermaLink="false">${link}#${u.type}-${String(u.date).slice(0,10)}</guid><pubDate>${rd(u.date)}</pubDate>${u.m.cats.map(c=>`<category>${esc(catOf(c).n)}</category>`).join('')}<description>${esc(String(dsc).replace(/\s+/g,' ').trim().slice(0,300).replace(/[\uD800-\uDBFF]$/,''))}</description></item>`}).join('')}</channel></rss>`);
W(`${OUT}/robots.txt`,`User-agent: *\nAllow: /\nDisallow: /admin/\nSitemap: ${C.url}/sitemap.xml\n`);
W(`${OUT}/data/search.json`,JSON.stringify(mods.map(m=>({s:m.slug,t:m.title,tt:Object.fromEntries(LANGS.map(l=>[l,trTo(m.title,l)]).filter(([l,x])=>x&&x!==String(m.title).trim())),a:authText(m),v:m.vers,c:m.cats.map(c=>catOf(c).n),cx:m.cats.map(c=>catOf(c).t||null),i:variant(m.cover,320)||m.cover||'',n:norm([...titles(m),...m.auth.map(a=>a.name),...m.vers,...m.cats.map(c=>catOf(c).n),...m.cats.flatMap(c=>Object.values(catOf(c).t||{})),...m.tags].join(' '))}))));
W(`${OUT}/data/meta.json`,JSON.stringify({C:{url:C.url,email:C.email,x:C.x,reload:C.reload},CATS,BADGE,LATEST,versions:ALLV,AUTHORS,ES:cli(DICT.es),version:C.version}));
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
// V3.12 · I18N-06: cada /<idioma>/* sin página va a su 404.html (el español usa /404.html, que Netlify sirve solo). Las reglas no pisan archivos que existen.
{const rf=p.join(OUT,'_redirects'),pre=fs.existsSync(rf)&&!/\n$/.test(fs.readFileSync(rf,'utf8'))?'\n':'';
 fs.appendFileSync(rf,pre+'# 404 propia por idioma (generado)\n'+LANGS.slice(1).map(l=>`/${LM[l].slug}/* /${LM[l].slug}/404.html 404`).join('\n')+'\n')}
fs.rmSync(p.join(OUT,'js/i18n.js'),{force:true});LANGS.forEach(l=>W(`${OUT}/js/i18n.${l}.js`,I18N_JS[l])); // V3.10 · PER-02: el núcleo + es + el idioma (un archivo por idioma, con su hash en la URL)
// El panel carga /js/ficha.js y /css/style.css: se versionan también (esas rutas se cachean un año)
{const f=p.join(OUT,'admin/index.html'),g=p.join(OUT,'admin/preview.js');
 if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace('/js/ficha.js"','/js/ficha.js?v='+V.ficha+'"'));
 if(fs.existsSync(g))fs.writeFileSync(g,fs.readFileSync(g,'utf8').replace("'/css/style.css'","'/css/style.css?v="+V.css+"'"))}
try{const up='public/img/uploads';fs.readdirSync(up).forEach(f=>{const sz=fs.statSync(p.join(up,f)).size;if(sz>400*1024)console.warn(`⚠ ${f} pesa ${(sz/1048576).toFixed(1)} MB: súbela más ligera (JPG o WebP, ~1200 px de ancho) para que cargue rápido`)})}catch{}
// Informe de calidad de las fichas (lo muestra /admin/estadisticas.html) y service worker con versión
{const miss=m=>[!m.screenshots.length&&'capturas',!String(m.card_text||'').trim()&&'texto breve',!String(m.compat_patch||'').trim()&&'parche probado',!m.modified&&'fecha de modificación',!/^\/img\//.test(String(m.cover||''))&&'portada externa'].filter(Boolean);
 // V3.3 · «feat» = ficha Imprescindible (distintivo destacado o campo featured): el informe las pone primero. Solo informa; nunca hace fallar el build ni el CI.
 const Q=mods.map(m=>({slug:m.slug,title:m.title,status:m.status||'',feat:!!(m.featured||(m.badges||[]).some(b=>FEAT.includes(b))),missing:miss(m)}));
 W(`${OUT}/admin/calidad.json`,JSON.stringify({generated:new Date().toISOString().slice(0,10),mods:Q}));
 const bad=Q.filter(q=>q.missing.length),badF=bad.filter(q=>q.feat);console.log(`· calidad: ${bad.length} de ${Q.length} fichas con algún campo opcional sin rellenar (${badF.length} de ${Q.filter(q=>q.feat).length} imprescindibles; detalle en /admin/estadisticas.html)`)}
{const f=p.join(OUT,'sw.js');if(fs.existsSync(f))fs.writeFileSync(f,fs.readFileSync(f,'utf8').replace(/__BUILD__/g,C.version+'-'+V.css+V.app+V.i18n))}
if(C.adsense)W(`${OUT}/ads.txt`,`google.com, ${C.adsense.replace(/^ca-/,'')}, DIRECT, f08c47fec0942fa0\n`);
if(trMissing.size){const per=LANGS.slice(1).map(l=>[l,[...trMissing.values()].filter(x=>x.has(l)).length]).filter(x=>x[1]).map(x=>x[0]+': '+x[1]).join(' · ');
  console.warn(`⚠ ${trMissing.size} texto(s) de novedades/tarjetas sin traducir (se ven en español en los demás idiomas${per?'; '+per:''}). Pásaselos a Claude: node scripts/translate.js --check`)}
if(strictW.length&&process.env.STRICT==='1'){console.error(`\n${strictW.length} problema(s) con STRICT=1:`);strictW.forEach(x=>console.error('  '+x));process.exit(1)}
console.log(`OK: ${mods.length} mods → ${OUT}/`);
return {};
};
