// V3.3 · importador por URL (scripts/nuevo-mod.js): con fetch simulado, sin red.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path');
const N=require('../scripts/nuevo-mod.js'),F=require('../public/js/ficha.js');
const PNG=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==','base64');
const HTML=`<!doctype html><html><head><title>Ignorado | Sitio</title>
<meta property="og:title" content="Marcador &amp; Gráficos TV 27 - FM Sitio">
<meta property="og:site_name" content="FM Sitio">
<meta property="og:description" content="Un pack con &quot;todo&quot; incluido&#39;s&nbsp;listo.">
<meta content="/img/portada.png" property="og:image"></head><body>x</body></html>`;
const res=(body,{status=200,type='text/html; charset=utf-8'}={})=>new Response(status===200?body:'no',{status,headers:{'content-type':type}});
const mk=()=>{const d=fs.mkdtempSync(p.join(os.tmpdir(),'nm-'));return{d,modsDir:p.join(d,'mods'),publicDir:p.join(d,'public'),log:()=>{},warn:()=>{}}};
const okFetch=async u=>/\.png$/.test(u)?res(PNG,{type:'image/png'}):res(HTML);

test('V3.3 · parseMeta lee Open Graph, decodifica entidades, quita el sitio del título y resuelve la imagen relativa',()=>{
  const m=N.parseMeta(HTML,'https://sitio.example/mods/12-pack');
  assert.equal(m.title,'Marcador & Gráficos TV 27');assert.equal(m.description,'Un pack con "todo" incluido\'s listo.');
  assert.equal(m.image,'https://sitio.example/img/portada.png');assert.equal(m.site,'FM Sitio')});
test('V3.3 · parseMeta cae a <title> y a la meta description, y descarta imágenes con esquema no válido',()=>{
  const m=N.parseMeta('<title>Solo título</title><meta name="description" content="Texto"><meta property="og:image" content="javascript:alert(1)">','https://a.example/');
  assert.equal(m.title,'Solo título');assert.equal(m.description,'Texto');assert.equal(m.image,'');
  assert.deepEqual(N.parseMeta('','https://a.example/'),{title:'',description:'',image:'',site:''})});
test('V3.3 · slugify quita tildes y símbolos, limita la longitud y no deja guiones sueltos',()=>{
  assert.equal(N.slugify('Marcador & Gráficos TV 27'),'marcador-y-graficos-tv-27');assert.equal(N.slugify('¡¡¡'),'');
  assert.ok(N.slugify('a'.repeat(200)).length<=60);assert.ok(!/^-|-$/.test(N.slugify('  --Hola--  ')))});
test('V3.3 · crea un borrador con estado «Borrador / En revisión», portada local y una ficha que el build entiende',async()=>{
  const t=mk(),r=await N.run('https://sitio.example/mods/12-pack',{...t,fetch:okFetch,sharp:null,now:new Date(2026,11,8)});
  assert.equal(r.slug,'marcador-y-graficos-tv-27');const j=JSON.parse(fs.readFileSync(p.join(t.modsDir,r.slug+'.json'),'utf8'));
  assert.equal(j.status,'🟡 Borrador / En revisión');assert.ok(/borrador|revisi[oó]n/i.test(j.status),'el build lo trata como borrador (no se publica)');
  assert.equal(j.title,'Marcador & Gráficos TV 27');assert.equal(j.date,'2026-12-08');assert.equal(j.download_url,'https://sitio.example/mods/12-pack');
  assert.match(j.cover,/^\/img\/covers\/marcador-y-graficos-tv-27-cover-[0-9a-f]{8}\.png$/);
  assert.ok(fs.existsSync(p.join(t.publicDir,j.cover)),'la portada está en disco');
  assert.doesNotThrow(()=>F.normalize(j,r.slug,()=>{},{}),'normalize acepta el borrador')});
test('V3.3 · con sharp convierte la portada a WebP y crea las miniaturas -320 y -640',async()=>{
  let sharp;try{sharp=require('sharp')}catch{return}
  const t=mk(),r=await N.run('https://sitio.example/mods/12-pack',{...t,fetch:okFetch,sharp});
  assert.match(r.ficha.cover,/\.webp$/);for(const s of ['','-320','-640'])assert.ok(fs.existsSync(p.join(t.publicDir,r.ficha.cover.replace(/\.webp$/,s+'.webp'))),'existe '+s)});
test('V3.3 · nunca sobrescribe: si el nombre existe añade -2, y si el enlace ya está en otra ficha no crea nada',async()=>{
  const t=mk();fs.mkdirSync(t.modsDir,{recursive:true});
  fs.writeFileSync(p.join(t.modsDir,'marcador-y-graficos-tv-27.json'),'{"title":"Original","download_url":"https://otro.example/x"}');
  const r=await N.run('https://sitio.example/mods/12-pack',{...t,fetch:okFetch,sharp:null});
  assert.equal(r.slug,'marcador-y-graficos-tv-27-2');
  assert.equal(JSON.parse(fs.readFileSync(p.join(t.modsDir,'marcador-y-graficos-tv-27.json'),'utf8')).title,'Original','la ficha existente no se toca');
  await assert.rejects(()=>N.run('https://sitio.example/mods/12-pack',{...t,fetch:okFetch,sharp:null}),/Ya existe una ficha con ese enlace/);
  assert.equal(fs.readdirSync(t.modsDir).filter(f=>f.endsWith('.json')).length,2,'no se creó una tercera')});
test('V3.3 · si la página bloquea a los robots (403) avisa y crea la ficha solo con la URL',async()=>{
  const t=mk(),av=[];t.warn=x=>av.push(x);
  const r=await N.run('https://www.patreon.com/posts/mi-super-skin-12345678',{...t,fetch:async()=>res('',{status:403}),sharp:null});
  assert.ok(r.blocked&&/403/.test(r.blocked));assert.ok(av.some(x=>/bloquean a los robots/.test(x)),'avisa');
  const j=JSON.parse(fs.readFileSync(r.file,'utf8'));assert.equal(j.title,'Mi super skin');assert.equal(j.download_url,'https://www.patreon.com/posts/mi-super-skin-12345678');
  assert.equal(j.cover,undefined);assert.equal(j.status,'🟡 Borrador / En revisión')});
test('V3.3 · fallos de red, páginas que no son HTML y portadas rotas no impiden crear el borrador',async()=>{
  const t=mk(),av=[];t.warn=x=>av.push(x);
  let r=await N.run('https://a.example/pack-uno',{...t,fetch:async()=>{throw new Error('ECONNRESET')},sharp:null});assert.equal(r.ficha.title,'Pack uno');
  r=await N.run('https://a.example/pack-dos.zip',{...t,fetch:async()=>res(PNG,{type:'application/zip'}),sharp:null});assert.ok(/no es una página web/.test(r.blocked));
  r=await N.run('https://a.example/pack-tres',{...t,fetch:async u=>/\.png$/.test(u)?res('',{status:404}):res(HTML),sharp:null});
  assert.equal(r.ficha.cover,undefined);assert.ok(av.some(x=>/No se pudo descargar la portada/.test(x)))});
test('V3.3 · rechaza direcciones que no son http(s) y --dry no escribe nada',async()=>{
  const t=mk();for(const u of ['','nada','ftp://a.example/x','javascript:alert(1)'])await assert.rejects(()=>N.run(u,{...t,fetch:okFetch,sharp:null}),/empezando por https/);
  const r=await N.run('https://sitio.example/mods/12-pack',{...t,fetch:okFetch,sharp:null,dry:true});assert.ok(r.dry);
  assert.ok(!fs.existsSync(t.modsDir)&&!fs.existsSync(t.publicDir),'no se crea ningún archivo')});
test('V3.3 · el script está enlazado en package.json (npm run nuevo) y no toca content/ por sí solo',()=>{
  const pk=JSON.parse(fs.readFileSync('package.json','utf8'));assert.equal(pk.scripts.nuevo,'node scripts/nuevo-mod.js');
  assert.ok(/MODS_DIR/.test(fs.readFileSync('scripts/nuevo-mod.js','utf8')))});

// V3.3 · informe de fichas incompletas en /admin/estadisticas.html (necesita jsdom; sin él se omite, igual que tests/richtext.test.js)
let JSDOM=null;try{({JSDOM}=require('jsdom'))}catch{}
test('V3.3 · el informe de fichas incompletas pone las Imprescindible primero, filtra, resume por campo y enlaza al panel',{skip:JSDOM?false:'jsdom no instalado (npm i --no-save jsdom)'},async()=>{
  const html=fs.readFileSync('public/admin/estadisticas.html','utf8'),S=[{s:'a',t:'Alfa'},{s:'b',t:'Beta'},{s:'c',t:'Gamma'},{s:'d',t:'Delta'}],
    Q={mods:[{slug:'a',title:'Alfa',status:'x',feat:false,missing:['capturas']},{slug:'b',title:'Beta',status:'x',feat:true,missing:['capturas','texto breve']},{slug:'c',title:'Gamma',status:'x',feat:true,missing:[]},{slug:'d',title:'Delta',status:'x',feat:false,missing:[]}]};
  const dom=new JSDOM(html,{runScripts:'dangerously',url:'http://localhost/admin/estadisticas.html',beforeParse(w){w.fetch=u=>Promise.resolve({ok:true,json:()=>Promise.resolve(/search/.test(u)?S:/calidad/.test(u)?Q:{})})}});
  await new Promise(r=>setTimeout(r,150));const d=dom.window.document,ev=(sel,v)=>{const e=d.querySelector(sel);e.checked=v;e.dispatchEvent(new dom.window.Event('change'))},rows=()=>[...d.querySelectorAll('#b tr')].map(r=>r.children[0].textContent);
  d.querySelector('[data-t=ql]').click();assert.deepEqual(rows(),['Beta','Alfa'],'Imprescindible primero y sin las completas');
  ev('#onlyI',false);assert.deepEqual(rows(),['Beta','Gamma','Alfa','Delta'],'con las completas, las Imprescindible siguen delante');
  ev('#onlyF',true);assert.deepEqual(rows(),['Beta','Gamma'],'solo imprescindibles');ev('#onlyF',false);
  assert.deepEqual([...d.querySelectorAll('#qs button')].map(b=>b.textContent),['capturas · 2','texto breve · 1'],'resumen por campo');
  d.querySelector('#qs button').click();assert.deepEqual(rows(),['Beta','Alfa'],'filtro por campo');
  assert.ok(d.querySelector('#b a[href="/admin/#/collections/mods/entries/b"]'),'enlace a la ficha en el panel');
  assert.ok(/Imprescindibles incompletas/.test(d.querySelector('#cards').textContent));
  d.querySelector('[data-t=st]').click();assert.equal(d.querySelector('#qf').hidden,true,'los filtros solo se ven en la pestaña de incompletas')});
