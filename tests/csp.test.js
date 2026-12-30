// V3.13 · SEG-08, SEG-21 y SEG-22. La CSP pública va en cabecera (dist/_headers) con el sha256 de cada script inline y SIN 'unsafe-inline' en scripts ni en <style>;
// el panel /admin/* tiene la suya; meta.json sale bajo /admin/; y solo hay un origen de cabeceras. Sin navegador: los hashes se recalculan aquí, de forma independiente de build.js.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),crypto=require('crypto');
const {OUT,r}=require('./_sitio.js').sitio();
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p.join(d,e.name)):[p.join(d,e.name)]);
const htmls=walk(OUT).filter(f=>f.endsWith('.html')).map(f=>({rel:p.relative(OUT,f).split(p.sep),h:fs.readFileSync(f,'utf8')}));
const sha=t=>`'sha256-${crypto.createHash('sha256').update(t,'utf8').digest('base64')}'`;
const inline=h=>[...h.matchAll(/<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g)].filter(m=>!/ld\+json/i.test(m[1])).map(m=>m[2]);
const regla=ruta=>{const m=[...rd('_headers').matchAll(new RegExp('^'+ruta.replace(/[*/.]/g,'\\$&')+'\\n((?:  .*\\n?)+)','gm'))];return m.length?m.map(x=>x[1]).join(''):null};   // une todos los bloques de la misma ruta
const csp=ruta=>{const b=regla(ruta);const m=b&&b.match(/^  Content-Security-Policy: (.*)$/m);return m&&m[1]};
const dir=(pol,d)=>(pol.split('; ').find(x=>x.startsWith(d+' '))||'').split(' ').slice(1);

test('la compilación estricta termina bien',()=>{assert.equal(r.status,0,r.stderr+r.stdout)});

test('SEG-08 · ninguna página pública lleva CSP en <meta>, manejadores on*= ni javascript:',()=>{
  for(const {rel,h} of htmls){if(rel[0]==='admin')continue;
    assert.ok(!/http-equiv="Content-Security-Policy"/i.test(h),rel.join('/')+': CSP en <meta>');
    assert.ok(!/<[a-z][^>]*\son[a-z]+=/i.test(h.replace(/<script[\s\S]*?<\/script>/g,'')),rel.join('/')+': manejador inline');
    assert.ok(!/(?:href|src|action)="\s*javascript:/i.test(h),rel.join('/')+': javascript:')}});

test('SEG-08 · todo <script> inline de las páginas públicas tiene su sha256 en la CSP pública (JSON-LD aparte: no ejecuta código)',()=>{
  const pol=csp('/mod/*'),ss=dir(pol,'script-src');assert.ok(ss.includes("'self'"));
  let n=0;for(const {rel,h} of htmls){if(rel[0]==='admin')continue;
    for(const t of inline(h)){n++;assert.ok(ss.includes(sha(t)),`${rel.join('/')}: falta el hash de «${t.slice(0,60)}»`)}}
  assert.ok(n>0,'hay scripts inline que comprobar');
  const idx=csp('/mod/*');for(const ruta of ['/','/404.html','/en/*','/pt-br/*','/mods/*','/autor/*','/categoria/*','/version/*','/privacidad/*'])assert.equal(csp(ruta),idx,ruta+': misma CSP pública')});

test('SEG-08 · la CSP pública no lleva unsafe-inline en scripts ni en <style> y añade frame-ancestors; los atributos style="" son lo único que lo conserva',()=>{
  const pol=csp('/mod/*');
  assert.ok(!/unsafe-inline|unsafe-eval|unsafe-hashes/.test(dir(pol,'script-src').join(' ')),'script-src');
  assert.deepEqual(dir(pol,'style-src'),["'self'"],'style-src sin unsafe-inline');
  assert.deepEqual(dir(pol,'style-src-attr'),["'unsafe-inline'"]);
  assert.deepEqual(dir(pol,'frame-ancestors'),["'self'"]);
  for(const d of ['default-src',"object-src",'base-uri','form-action'])assert.ok(dir(pol,d).length,d);
  assert.ok(!htmls.some(({rel,h})=>rel[0]!=='admin'&&/<style[\s>]/i.test(h)),'las páginas públicas no llevan <style> inline (style-src \'self\')')});

test('SEG-08/22 · «/*» conserva X-Frame-Options y suma las cabeceras de netlify.toml, sin CSP (no se solapa con /admin/*)',()=>{
  const g=regla('/*');assert.ok(g);
  assert.match(g,/X-Frame-Options: SAMEORIGIN/);assert.match(g,/X-Content-Type-Options: nosniff/);assert.match(g,/Referrer-Policy: strict-origin-when-cross-origin/);assert.match(g,/Strict-Transport-Security/);
  assert.ok(!/Content-Security-Policy/.test(g),'«/*» no lleva CSP');
  const rutas=[...rd('_headers').matchAll(/^(\/\S*)$/gm)].map(m=>m[1]),conCsp=rutas.filter(x=>csp(x));
  assert.ok(conCsp.includes('/admin/*')&&conCsp.length>5);
  for(const x of conCsp)if(x!=='/admin/*')assert.ok(!x.startsWith('/admin'),x+' pisaría al panel');
  assert.equal((rd('_headers').match(/^\/admin\/\*$/gm)||[]).length,2,'/admin/* = noindex (fijo) + CSP (generada)');
  assert.match(regla('/admin/*'),/X-Robots-Tag: noindex/)});

test('SEG-08 · CSP del panel: scripts propios + hashes (inline y onload/onerror de la vista previa), unsafe-eval (AJV de Decap) y lo que Decap necesita',()=>{
  const pol=csp('/admin/*');assert.ok(pol);const ss=dir(pol,'script-src');
  assert.ok(ss.includes("'self'")&&ss.includes("'wasm-unsafe-eval'")&&ss.includes("'unsafe-hashes'"));
  assert.ok(!ss.includes("'unsafe-inline'"));
  assert.ok(ss.includes("'unsafe-eval'"),'Decap compila el esquema de config.yml con new Function');
  const ad=htmls.filter(x=>x.rel[0]==='admin');assert.ok(ad.length>=2);
  for(const {rel,h} of ad)for(const t of inline(h))assert.ok(ss.includes(sha(t)),rel.join('/')+': hash de script inline');
  const prev=rd('admin/preview.js'),hs=[...prev.matchAll(/\son(?:load|error)="([^"]*)"/g)].map(m=>m[1]);assert.ok(hs.length>=3,'la vista previa usa onload/onerror');
  for(const t of hs)assert.ok(ss.includes(sha(t)),'hash del manejador «'+t.slice(0,40)+'»');
  assert.ok(dir(pol,'style-src').includes("'unsafe-inline'"),'Decap inyecta <style>');
  assert.ok(dir(pol,'connect-src').includes('https:'),'GitHub API y sondeo de enlaces de la vista previa');
  assert.ok(dir(pol,'connect-src').includes('blob:'),'Decap lee con fetch() la imagen recién elegida antes de subirla (V3.18)');
  for(const k of ['img-src','frame-src'])assert.ok(dir(pol,k).includes("'self'")||dir(pol,k).includes('https:'),k);
  assert.ok(dir(pol,'img-src').includes('blob:'));assert.deepEqual(dir(pol,'frame-ancestors'),["'self'"]);assert.deepEqual(dir(pol,'object-src'),["'none'"]);
  const ix=rd('admin/index.html');assert.ok(!inline(ix).length&&!/<script[^>]*src="https?:/i.test(ix),'/admin/ solo carga scripts propios')});

test('SEG-21 · meta.json sale bajo /admin/ (no en /data/) y el panel lo pide ahí',()=>{
  assert.ok(fs.existsSync(p.join(OUT,'admin/meta.json')));assert.ok(!fs.existsSync(p.join(OUT,'data/meta.json')));
  assert.ok(JSON.parse(rd('admin/meta.json')).version);
  for(const f of ['admin/ui.js','admin/preview.js']){const s=rd(f);assert.ok(s.includes("fetch('/admin/meta.json')")&&!s.includes('/data/meta.json'),f)}
  assert.ok(!walk('public/js').some(f=>/meta\.json/.test(fs.readFileSync(f,'utf8'))),'la web pública no lo usa')});

test('SEG-22 · un único origen de cabeceras: ni vercel.json ni [[headers]] en netlify.toml',()=>{
  assert.ok(!fs.existsSync('vercel.json'));assert.ok(!/^\[\[headers\]\]/m.test(fs.readFileSync('netlify.toml','utf8')));
  assert.match(fs.readFileSync('public/_headers','utf8'),/X-Content-Type-Options: nosniff/)});
