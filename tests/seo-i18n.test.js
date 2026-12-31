// V3.16 · SEO e i18n menor (I18N-02, 04, 05, 07, 08). Usa la compilación base compartida (tests/_sitio.js); solo lectura.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const {OUT}=require('./_sitio.js').sitio();
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const htmls=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?htmls(p.join(d,e.name)):e.name.endsWith('.html')?[p.join(d,e.name)]:[]);
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};

test('I18N-05 · ninguna página pública repite un id (la bandera inglesa va en el botón y en el menú)',()=>{
  const malas=[];
  for(const f of htmls(OUT)){if(f.includes(p.sep+'admin'+p.sep))continue;
    const vistos={};for(const m of fs.readFileSync(f,'utf8').matchAll(/<[a-z][^>]*?\sid="([^"]+)"/g))vistos[m[1]]=(vistos[m[1]]||0)+1;
    const d=Object.keys(vistos).filter(k=>vistos[k]>1);if(d.length)malas.push(`${p.relative(OUT,f)}: ${d.join(', ')}`)}
  assert.deepEqual(malas.slice(0,5),[],`${malas.length} página(s) con ids duplicados`)});
test('I18N-05 · la bandera inglesa sigue completa: cada clipPath tiene su url(#id) en la misma página',()=>{
  const h=rd('en/index.html'),ids=[...h.matchAll(/<clipPath id="([^"]+)"/g)].map(m=>m[1]);
  assert.equal(ids.length,2,'botón + menú');
  for(const id of ids)assert.ok(h.includes(`clip-path="url(#${id})"`),id)});

// ---- I18N-04 · textos sueltos fuera del sistema de claves ----
const LANGS=Object.keys(PREF),LOC=Object.fromEntries(LANGS.map(l=>[l,JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'))]));
test('I18N-04 · las claves nuevas existen en los 6 idiomas (ninguna queda pendiente)',()=>{
  for(const k of ['facts_mods','ad_label'])for(const l of LANGS)assert.ok(typeof LOC[l][k]==='string'&&LOC[l][k].trim(),`${l}.${k}`);
  for(const l of LANGS.slice(1))assert.notEqual(LOC[l].ad_label,LOC.es.ad_label,`${l}.ad_label sigue en español`)});
test('I18N-04 · la portada traduce «mods» (el italiano dice «mod»)',()=>{
  for(const l of LANGS){const h=rd(PREF[l]+'index.html'),m=h.match(/<span><b>(\d+)<\/b> (mods?)<\/span>/);
    assert.ok(m,`${l}: falta el contador de la portada`);assert.equal(m[2],l==='it'?'mod':'mods',l)}});
test('I18N-04 · aria-label de la publicidad sale de locales (sin AdSense activo se prueba el componente)',()=>{
  const warn=console.warn;console.warn=()=>{};   // idiomas.js avisa de las claves legales pendientes
  try{const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
    const BX={fs,p,V:{},esc,C:{x:'x',kofi:'https://k',adsense:'ca-pub-1',slots:{'bajo-titulo':'9'}}};
    Object.assign(BX,require('../lib/idiomas.js')(BX));
    for(const l of ['es','en','fr']){BX.CUR=l;const {ad}=require('../lib/componentes.js')(BX);
      assert.match(ad('bajo-titulo'),new RegExp(`aria-label="${LOC[l].ad_label}"`),l)}}
  finally{console.warn=warn}});
test('I18N-04 · meta description de categorías y versiones: ≤155 y nunca cortada a media palabra',()=>{
  let n=0;for(const l of LANGS)for(const k of ['categoria','version']){const d=p.join(OUT,PREF[l],k);if(!fs.existsSync(d))continue;
    for(const s of fs.readdirSync(d)){const m=rd(p.join(PREF[l],k,s,'index.html')).match(/<meta name="description" content="([^"]*)"/);n++;
      assert.ok(m&&m[1].length<=155,`${l}/${k}/${s}: ${m&&m[1].length}`);
      assert.match(m[1],/[.…]$/,`${l}/${k}/${s}: acaba a media palabra: …${m[1].slice(-20)}`)}}
  assert.ok(n>=40,'se han recorrido las páginas de categoría y versión')});

// ---- I18N-07 · una sola clave de búsqueda (parrilla y sugerencias) ----
test('I18N-07 · el buscador de sugerencias (search.json) y el de la parrilla (data-t) usan la misma clave',()=>{
  const un=s=>s.replace(/&quot;/g,'"').replace(/&#39;/g,"'").replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
  const S=JSON.parse(rd('data/search.json')),T={};
  for(const m of rd('mods/index.html').matchAll(/<article class="card" data-slug="([^"]+)"[^>]*? data-t="([^"]*)"/g))T[m[1]]=un(m[2]);
  assert.equal(Object.keys(T).length,S.length,'una tarjeta por mod');
  const dif=S.filter(x=>T[x.s]!==x.n).map(x=>x.s);assert.deepEqual(dif.slice(0,5),[],`${dif.length} mod(s) con clave distinta`)});
test('I18N-07 · el texto breve (card_text) ya cuenta en las sugerencias',()=>{
  const S=JSON.parse(rd('data/search.json')),norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
  let n=0;for(const x of S){const m=JSON.parse(fs.readFileSync(`content/mods/${x.s}.json`,'utf8'));if(!String(m.card_text||'').trim())continue;n++;
    assert.ok(x.n.includes(norm(String(m.card_text).trim().split(/\s+/)[0])),x.s)}
  assert.ok(n>0,'hay fichas con texto breve para probarlo')});

// ---- I18N-02 · un feed RSS por idioma ----
const LMN={es:{loc:'es-ES',base:''},en:{loc:'en-GB',base:'/en'},ca:{loc:'ca-ES',base:'/ca'},fr:{loc:'fr-FR',base:'/fr'},pt:{loc:'pt-BR',base:'/pt-br'},it:{loc:'it-IT',base:'/it'}};
const xe=t=>String(t).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');   // como esc() del build
test('I18N-02 · cada idioma tiene su rss.xml con canal, textos y enlaces en ese idioma',()=>{
  for(const l of LANGS){const {loc,base}=LMN[l],x=rd(`${PREF[l]}rss.xml`),D=LOC[l];
    assert.match(x,/^<\?xml[^>]*\?><rss version="2.0"/,l);assert.ok(x.endsWith('</rss>'),l);
    assert.ok(x.includes(`<language>${loc}</language>`),`${l}: language`);
    assert.ok(x.includes(` — ${xe(D.nav_news)}</title>`),`${l}: título del canal desde locales`);
    assert.match(x,new RegExp(`<atom:link href="[^"]*${base}/rss\\.xml"`),`${l}: enlace propio`);
    assert.ok(x.includes(`<description>${xe(D.rss_desc.split('{name}')[0])}`),`${l}: descripción del canal desde locales`);
    const it=[...x.matchAll(/<item><title>([^<]*)<\/title><link>([^<]*)<\/link>/g)];assert.ok(it.length>0,`${l}: sin items`);
    for(const [,t,link] of it){assert.ok(t.startsWith(D.b_new+': ')||t.startsWith(D.b_upd+': '),`${l}: «${t}» no empieza por Nuevo/Actualizado de locales`);
      assert.match(link,new RegExp(`^https?://[^/]+${base}/mod/[^/]+/$`),`${l}: ${link}`)}}});
test('I18N-02 · el feed de un idioma no lleva «Nuevo:»/«Actualizado:» escritos en español',()=>{
  for(const l of LANGS.filter(l=>l!=='es'))assert.ok(!/<title>(Nuevo|Actualizado):/.test(rd(`${PREF[l]}rss.xml`)),l)});
test('I18N-02 · cada página anuncia y enlaza el feed de su idioma (cabecera y pie)',()=>{
  for(const l of LANGS){const h=rd(`${PREF[l]}index.html`),f=`${LMN[l].base}/rss.xml`;
    assert.ok(h.includes(`type="application/rss+xml" title="`),l);assert.ok(h.includes(`href="${f}">`),`${l}: <link rel=alternate>`);
    assert.ok(h.includes(`<a href="${f}"`),`${l}: enlace del pie`)}});

// ---- I18N-08 · theme-color alineado con el fondo real y manifiesto con lang e id ----
test('I18N-08 · theme-color (páginas y manifiesto) = fondo oscuro real del CSS; el manifiesto declara lang e id',()=>{
  const bg=fs.readFileSync('public/css/style.css','utf8').match(/--bg:\s*(#[0-9a-f]{6})/i)[1].toLowerCase(),
    M=JSON.parse(fs.readFileSync('public/manifest.webmanifest','utf8'));
  for(const l of LANGS)assert.equal(rd(`${PREF[l]}index.html`).match(/<meta name="theme-color" content="([^"]+)"/)[1].toLowerCase(),bg,`${l}: <meta theme-color>`);
  assert.equal(M.theme_color.toLowerCase(),bg,'manifest.theme_color');assert.equal(M.background_color.toLowerCase(),bg,'manifest.background_color');
  assert.equal(M.lang,'es','el manifiesto es único y se sirve en la raíz (español)');
  assert.ok(typeof M.id==='string'&&M.id.startsWith('/'),'id estable (no depende de start_url)')});
