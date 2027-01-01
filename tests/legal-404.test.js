// V3.12 · I18N-01, I18N-06 y SEG-12. Ninguna prueba exige «0 pendientes»: un texto legal sin traducir se ve en español (lang="es") y solo avisa.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const {OUT}=require('./_sitio.js').sitio();
const X=require('./_proyecto.js');
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'},HL={es:'es',en:'en',ca:'ca',fr:'fr',pt:'pt-BR',it:'it'};
const EMAIL=fs.readFileSync('build.js','utf8').match(/email:'([^']+)'/)[1];   // el de los ajustes, no uno fijo
const ES=JSON.parse(fs.readFileSync('locales/es.json','utf8'));
const LEGAL=Object.keys(ES).filter(k=>k.startsWith('legal_'));

test('I18N-01 · Aviso legal y Privacidad existen en los 6 idiomas, con hreflang de los 6 + x-default y salen en el sitemap',()=>{
  for(const [l,pre] of Object.entries(PREF))for(const s of ['aviso-legal','privacidad']){
    const h=rd(`${pre}${s}/index.html`);
    assert.ok(h.includes(`<html lang="${HL[l]}"`),`${l}/${s}: lang`);
    for(const [m,q] of Object.entries(PREF))assert.ok(h.includes(`<link rel="alternate" hreflang="${HL[m]}" href="https://`)&&h.includes(`/${q}${s}/">`),`${l}/${s}: hreflang ${m}`);
    assert.ok(h.includes('hreflang="x-default"'),`${l}/${s}: x-default`);
    assert.match(h,new RegExp(`rel="canonical" href="https://[^"]+/${pre}${s}/"`),`${l}/${s}: canonical`)}
  const sm=rd('sitemap.xml');
  for(const pre of Object.values(PREF))for(const s of ['aviso-legal','privacidad'])assert.ok(sm.includes(`/${pre}${s}/</loc>`),`sitemap ${pre}${s}`)});

test('I18N-01 · el pie de cada idioma enlaza a SU Aviso legal y Privacidad; el consentimiento del formulario también',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    const h=rd(`${pre}index.html`),f=h.slice(h.indexOf('<footer'));
    assert.ok(f.includes(`href="/${pre}aviso-legal/"`)&&f.includes(`href="/${pre}privacidad/"`),`${l}: pie`);
    assert.ok(rd(`${pre}envia-tu-mod/index.html`).includes(`href="/${pre}privacidad/"`),`${l}: consentimiento`)}});

test('I18N-01 · el texto en español sale de locales/es.json (claves legal_*), con los marcadores rellenos, y no viaja al navegador',()=>{
  assert.equal(LEGAL.length,13);
  const pv=rd('privacidad/index.html'),av=rd('aviso-legal/index.html');
  for(const k of ['legal_priv_resp','legal_priv_local','legal_priv_votos','legal_priv_envio','legal_priv_alojamiento','legal_priv_terceros','legal_priv_derechos'])
    assert.ok(pv.includes(ES[k].replace(/\{email\}/g,EMAIL)),k);
  assert.ok(av.includes(ES.legal_aviso_titular.replace('{email}',EMAIL))&&av.includes(ES.legal_aviso_texto.replace('{name}','FM Mods Comunidad')));
  assert.ok(!/\{(email|name|ana)\}/.test(pv+av),'marcador sin sustituir');
  assert.ok(!pv.includes('Estadísticas de visitas'),'sin analítica: sin sección (ANALYTICS vacía en la compilación base)');
  for(const l of Object.keys(PREF)){const js=rd(`js/i18n.${l}.js`);assert.ok(!/legal_/.test(js),`${l}: i18n.js sin claves legales`)}
  assert.ok(!/legal_/.test(rd('admin/meta.json')))});

test('I18N-01 · texto legal sin traducir: se ve en español marcado lang="es"; el traducido, no; nada falla',()=>{
  const T=X.crear();
  try{
    const f=p.join(T,'locales/en.json'),j=JSON.parse(fs.readFileSync(f,'utf8'));delete j.legal_priv_envio;j.legal_priv_terceros='<h2>Third parties</h2><p>Prueba.</p>';fs.writeFileSync(f,JSON.stringify(j,null,2)+'\n');
    const {r,out}=X.compilar(T,{SYNC_AUTHORS:'0',STRICT:'1'});assert.equal(r.status,0,r.stderr);
    const en=fs.readFileSync(p.join(out,'en/privacidad/index.html'),'utf8'),fr=fs.readFileSync(p.join(out,'fr/privacidad/index.html'),'utf8');
    assert.ok(en.includes('<h2>Third parties</h2><p>Prueba.</p>')&&!en.includes('<div lang="es"><h2>Third parties'),'bloque traducido, sin lang="es"');
    assert.ok(en.includes(`<div lang="es">${ES.legal_priv_envio.replace(/\{email\}/g,EMAIL)}</div>`),'bloque pendiente en español con lang="es"');
    assert.ok(!/<div lang="es"><h2>Enlaces a terceros/.test(en)&&!/<div lang="es"><h2>Hébergement|<div lang="es"><h2>Hosting/.test(en)&&fr.includes('<h2>Hébergement</h2>')&&!fr.includes('<div lang="es"><h2>Hébergement'),'solo el pendiente, y fr usa su traducción');
    assert.match(r.stderr+r.stdout,/locales\/en\.json: 1 texto\(s\) de la interfaz pendientes/)}
  finally{X.limpiar(T)}});

test('SEG-12 · Privacidad refleja la retención de /api/stats (12 meses sin actividad; contador por hora, al mes siguiente) y coincide con el código',()=>{
  const pv=rd('privacidad/index.html'),st=fs.readFileSync('netlify/functions/stats.mjs','utf8');
  assert.match(pv,/se borran automáticamente tras 12 meses sin actividad/);assert.match(pv,/contadores de límite por hora se borran al mes siguiente/);
  assert.match(st,/RETAIN=365\*DAY/,'stats.mjs: 12 meses');assert.match(st,/rl:\$\{new Date\(now\)\.toISOString\(\)\.slice\(0,7\)\}:/,'stats.mjs: el contador lleva el mes')});

test('I18N-06 · cada idioma tiene su 404.html: con idioma, buscador y enlaces, noindex, sin canonical ni hreflang, fuera del sitemap',()=>{
  const sm=rd('sitemap.xml'),ES404=JSON.parse(fs.readFileSync('locales/es.json','utf8'));
  for(const [l,pre] of Object.entries(PREF)){
    const h=rd(`${pre}404.html`),L=JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'));
    assert.ok(h.includes(`<html lang="${HL[l]}"`),`${l}: lang`);
    assert.ok(h.includes('<meta name="robots" content="noindex">'),`${l}: noindex`);
    assert.ok(!h.includes('rel="canonical"')&&!h.includes('<link rel="alternate" hreflang'),`${l}: sin canonical ni hreflang`);
    assert.ok(h.includes(`<h1>${L.nf_h1}</h1>`),`${l}: h1 traducido`);
    assert.ok(h.includes(`<form class="search search-hero" action="/${pre}mods/" role="search"><input name="q" type="search"`),`${l}: buscador`);
    for(const href of ['','mods/','como-instalar/','novedades/','categoria/skins/'])assert.ok(h.includes(`href="/${pre}${href}"`),`${l}: enlace /${pre}${href}`);
    assert.ok(!sm.includes('404.html'),'404 fuera del sitemap')}
  assert.notEqual(JSON.parse(fs.readFileSync('locales/en.json','utf8')).nf_h1,ES404.nf_h1)});

test('I18N-06 · _redirects manda /<idioma>/* a su 404 con estado 404; el español usa /404.html (Netlify lo sirve solo)',()=>{
  const r=rd('_redirects');
  for(const pre of ['en','ca','fr','pt-br','it'])assert.ok(r.includes(`/${pre}/* /${pre}/404.html 404\n`),pre);
  assert.ok(!/^\/\* /m.test(r),'sin regla global que pise el 404 del español');
  const lines=r.split('\n').filter(x=>x&&!x.startsWith('#'));
  assert.ok(lines.findIndex(x=>/\/\* \/[\w-]+\/404\.html 404/.test(x))>lines.map(x=>/301$/.test(x)).lastIndexOf(true),'las reglas 404 van detrás de las redirecciones 301 de fichas renombradas')});
