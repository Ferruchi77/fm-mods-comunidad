// V3.20 · URL de categoría por idioma, redirecciones, apps externas y pasos genéricos.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const {OUT}=require('./_sitio.js').sitio();
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
test('categorías: slug propio por idioma, hreflang coherente y 301 desde la URL antigua',()=>{
  assert.match(rd('categoria/plugins/index.html'),/rel="canonical" href="[^"]+\/categoria\/plugins\/"/);
  const en=rd('en/categoria/graphics/index.html');
  assert.match(en,/hreflang="es" href="[^"]+\/categoria\/graficos\/"/);assert.match(en,/hreflang="en" href="[^"]+\/en\/categoria\/graphics\/"/);
  const r=rd('_redirects');assert.ok(r.includes('/categoria/bases-de-datos/ /categoria/plugins/ 301'));assert.ok(r.includes('/en/categoria/dia-de-partido/ /en/categoria/graphics/ 301'));
  assert.match(rd('sitemap.xml'),/\/en\/categoria\/graphics\/<\/loc>/)});
test('app externa: texto en lugar del selector de ruta; sin pasos genéricos',()=>{
  const h=rd('mod/fm-27-skin-manager/index.html');
  assert.match(h,/class="app-note">[^<]+</);assert.ok(!/data-vers=|class="path"/.test(h));
  assert.ok(!rd('mod/stadium-director/index.html').includes('Si la carpeta no existe'))});
