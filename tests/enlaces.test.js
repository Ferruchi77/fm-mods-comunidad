// V3.0 · Enlaces [texto](https://…) y emojis/banderas en el texto enriquecido (descripción y notas de versión).
const test=require('node:test'),assert=require('node:assert/strict'),FM=require('../public/js/ficha.js'),RT=require('../public/admin/richtext.js');

test('V3.0 · rich() convierte [texto](https://…) en enlace seguro y respeta el resto del formato',()=>{
  const h=FM.rich('Mira [la **web**](https://a.com/x_y*z*?a=1&b=2) ya');
  assert.match(h,/<a href="https:\/\/a\.com\/x_y\*z\*\?a=1&amp;b=2" target="_blank" rel="noopener nofollow ugc">la <strong>web<\/strong><\/a>/);
});
test('V3.0 · solo http(s): javascript:, data: y comillas no generan enlaces ni HTML',()=>{
  for(const bad of ['[x](javascript:alert(1))','[x](data:text/html;base64,AAA)','[x](https://a.com/"onmouseover="alert(1))'])
    assert.ok(!/<a [^>]*(javascript|data:|onmouseover=")/.test(FM.rich(bad)),bad);
  assert.ok(!FM.rich('<script>alert(1)</script> [a](https://e.com)').includes('<script>'));
});
test('V3.0 · plain() deja solo el texto del enlace (extractos, SEO y RSS)',()=>{
  assert.equal(FM.plain('Ver [aquí](https://e.com/a) ahora'),'Ver aquí ahora');
});
test('V3.0 · las banderas y emojis pasan intactos por rich(), plain() y el editor',()=>{
  const t='🇪🇸 España · 🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra · 🏆 [Web](https://e.com) 🇮🇹';
  assert.ok(FM.rich(t).includes('🇪🇸 España · 🏴󠁧󠁢󠁥󠁮󠁧󠁿 Inglaterra · 🏆'));
  assert.ok(FM.plain(t).includes('🇮🇹'));
  assert.ok(RT.toHtml(t).includes('🇪🇸')&&RT.toHtml(t).includes('<a href="https://e.com">Web</a>'));
});
test('V3.0 · el editor convierte el marcado en HTML con enlace y vuelve al mismo marcado',()=>{
  assert.equal(RT.toHtml('[hola](https://a.com/p)'),'<div><a href="https://a.com/p">hola</a></div>');
});
