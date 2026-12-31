// V3.19 · interfaz: tarjetas válidas (un solo enlace), portada con buscador y controles, movimiento reducido y CSS de portada consolidado.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const {OUT}=require('./_sitio.js').sitio();
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8'),read=f=>fs.readFileSync(f,'utf8');
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};

test('la tarjeta es un <article> con un único enlace (el título) y ningún <button> dentro de un <a>',()=>{
  for(const f of ['mods/index.html','index.html']){const h=rd(f),cards=[...h.matchAll(/<article class="card"[\s\S]*?<\/article>/g)].map(m=>m[0]);
    assert.ok(cards.length>3,f);
    assert.ok(!/<a class="card"/.test(h),`${f}: quedan tarjetas como <a>`);
    for(const c of cards){assert.equal((c.match(/<a /g)||[]).length,1,'un solo enlace por tarjeta');assert.ok(/<h3><a class="card-link" href="\/mod\/[^"]+\/">/.test(c));assert.ok(!/<a [^>]*>(?:(?!<\/a>)[^])*<button/.test(c))}}});

test('la portada (en los 6 idiomas) lleva buscador, categorías, flechas y pausa dentro del marco de la captura, y ya no la franja repetida',()=>{
  for(const [l,pre] of Object.entries(PREF)){const h=rd(p.join(pre,'index.html'));
    assert.equal((h.match(/role="search"/g)||[]).length,1,`${l}: un buscador`);
    assert.ok(/<nav class="hcats"[^>]*>(<a class="pill" href="\/(?:[a-z-]+\/)?mods\/\?cat=[^"]+">[\s\S]*?<\/a>)+<\/nav>/.test(h),`${l}: categorías`);
    const frame=h.slice(h.indexOf('class="pt-frame"'),h.indexOf('class="pt-now"'));
    assert.ok(/class="pt-bar"><button[^>]*id="pt-pause"[\s\S]*?class="pt-frame"/.test(h),`${l}: pausa encima de la captura`);
    for(const id of ['pt-prev','pt-next'])assert.ok(frame.includes(`id="${id}"`),`${l}: ${id} dentro del marco`);
    assert.ok(!h.includes('pt-tape'),`${l}: sin franja`);
    const imgs=[...frame.matchAll(/<img [^>]*>/g)].map(m=>m[0]);assert.ok(imgs.length>1);
    assert.ok(/alt="[^"]+"/.test(imgs[0])&&imgs.slice(1).every(i=>/ alt=""/.test(i)),`${l}: solo la captura visible lleva alt`);
    for(const id of ['pt-prev','pt-next','pt-pause'])assert.ok(new RegExp(`id="${id}"[^>]*aria-label="[^"]{3,}"`).test(h),`${l}: ${id} con nombre`)}});

test('los textos nuevos existen en los 6 idiomas',()=>{
  for(const l of Object.keys(PREF)){const j=JSON.parse(read(`locales/${l}.json`));for(const k of ['pt_pause','pt_play','app_note','pt_prev','pt_next'])assert.ok(String(j[k]||'').trim(),`${l}.${k}`)}});

test('movimiento reducido: la portada arranca en pausa y el brillo del bloque «café» se apaga',()=>{
  assert.match(read('public/js/portada.js'),/prefers-reduced-motion:reduce/);
  assert.match(read('public/css/style.css'),/prefers-reduced-motion:reduce\)\{\.donate,\.rv-num\{animation:none!important\}/)});

test('portada.css consolidado: una sola declaración de .pt-stage, sin animaciones CSS en bucle ni franja oculta',()=>{
  const css=read('public/css/portada.css');
  assert.equal((css.match(/(^|\n)\.pt-stage\{/g)||[]).length,1);
  assert.ok(!/@keyframes|infinite|pt-tape|::after/.test(css));
  assert.ok((css.match(/!important/g)||[]).length<=3)});

test('versión V3.21 coherente en build.js, package.json y CHANGELOG',()=>{
  assert.match(read('build.js'),/version:'V3\.21'/);assert.equal(JSON.parse(read('package.json')).version,'3.21.0');
  assert.match(read('CHANGELOG.md'),/^## V3\.21 /m)});

test('revista.js trae sus textos en los 6 idiomas y la cabecera de la ficha no recorta la captura',()=>{
  const js=read('public/js/revista.js');for(const l of Object.keys(PREF))assert.match(js,new RegExp(`\\n ${l}:\\{pub:`),l);
  assert.match(read('public/css/style.css'),/\.rv-cover>img\{[^}]*object-fit:contain\}/)});
