// V3.14 · COD-02 · Un solo tokenizador (public/js/marcado.js) para rich() de la web y el editor del panel: mismas listas, mismos enlaces, mismo escapado.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const M=require('../public/js/marcado.js'),F=require('../public/js/ficha.js'),R=require('../public/js/richtext.js');
test('COD-02 · line() clasifica guiones, numeradas (con su número), blancos y párrafos',()=>{
  assert.deepEqual(M.line('- uno'),{k:'ul',t:'uno'});assert.deepEqual(M.line('  • dos'),{k:'ul',t:'dos'});
  assert.deepEqual(M.line('3. tres'),{k:'ol',n:3,t:'tres'});assert.deepEqual(M.line('4) cuatro'),{k:'ol',n:4,t:'cuatro'});
  for(const x of ['','   ','-','- '])assert.equal(M.line(x).k,x.trim()==='-'?'p':'blank',JSON.stringify(x));
  assert.equal(M.line('123. no').k,'p');assert.equal(M.line('texto').k,'p')});
test('COD-02 · inline() escapa antes de dar formato y aparta la URL (un «_» o «*» de la URL no rompe nada)',()=>{
  const out=M.inline('<i>&</i> [a](https://x.com/a_b*c) **n**',r=>r.replace(/\*\*([^*\n]+?)\*\*/g,'<b>$1</b>'),u=>`<a href="${u}">`);
  assert.equal(out,'&lt;i&gt;&amp;&lt;/i&gt; <a href="https://x.com/a_b*c">a</a> <b>n</b>');
  assert.ok(!/\u0001|\u0002|\u0003/.test(M.inline('a\u0001b\u0003c',x=>x,u=>u)))});
test('COD-02 · la web (rich) y el editor (toHtml) ven las mismas listas y los mismos enlaces',()=>{
  const t='- a\n- b\n3. c\n4. d\n[x](https://e.com)',w=F.rich(t),e=R.toHtml(t);
  assert.match(w,/<ul><li>a<\/li><li>b<\/li><\/ul><ol start="3"><li>c<\/li><li>d<\/li><\/ol>/);assert.match(e,/<ul><li>a<\/li><li>b<\/li><\/ul><ol start="3"><li>c<\/li><li>d<\/li><\/ol>/);
  assert.match(w,/<a href="https:\/\/e\.com" target="_blank" rel="noopener nofollow ugc">x<\/a>/);assert.match(e,/<a href="https:\/\/e\.com">x<\/a>/)});
test('COD-02 · ya no quedan copias del tokenizador en ficha.js ni en richtext.js, y el panel carga marcado.js primero',()=>{
  for(const f of ['public/js/ficha.js','public/js/richtext.js']){const s=fs.readFileSync(f,'utf8');assert.ok(!/const LINK=/.test(s)&&!/\\u0001/.test(s)&&!/const esc=s=>/.test(s),f+' repite el tokenizador')}
  const ix=fs.readFileSync('public/admin/index.html','utf8');assert.ok(ix.indexOf('/js/marcado.js')>-1&&ix.indexOf('/js/marcado.js')<ix.indexOf('/js/ficha.js')&&ix.indexOf('/js/marcado.js')<ix.indexOf('/js/richtext.js'))});
