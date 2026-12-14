// V3.14 · COD-04 · lib/util.js es la ÚNICA copia de slugify y del hash de texto. Paridad con las cinco implementaciones que sustituye (copiadas aquí tal cual estaban).
const test=require('node:test'),assert=require('node:assert/strict'),crypto=require('crypto'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const U=require('../lib/util.js'),TR=require('./_trad.js');
// Antes · scripts/nuevo-mod.js y netlify/functions/envio.mjs (este con valor de reserva)
const oldNuevo=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/&/g,' y ').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60).replace(/-+$/,'');
// Antes · lib/autores.js
const key=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
const oldAutores=s=>key(s).replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
// Antes · lib/traducciones.js y scripts/translate.js
const oldSha=x=>crypto.createHash('sha1').update(x,'utf8').digest('hex').slice(0,12);
const oldHash=t=>crypto.createHash('sha1').update(String(t).trim(),'utf8').digest('hex').slice(0,12);
const MUESTRAS=['','  ',null,undefined,'Hola mundo','Marcador & Gráficos TV 27','¡¡¡','  --Hola--  ','Ñandú Çà Éü','A&B','&&&','a'.repeat(200),'ab '.repeat(40),'x'.repeat(59)+' y','x'.repeat(59)+'&z','İstanbul','Football Manager 2027 · FM27','日本語','a\tb\nc','Mod: «Ligas» (v2.0)!',42,'  espacios   internos  '];

test('COD-04 · slugify (por defecto) = copia de nuevo-mod.js / envio.mjs; con {plain:true} = copia de autores.js',()=>{
  for(const s of MUESTRAS){
    assert.equal(U.slugify(s),oldNuevo(s),`defecto: ${JSON.stringify(s)}`);
    assert.equal(U.slugify(s,{plain:true}),oldAutores(s),`plain: ${JSON.stringify(s)}`)}});
test('COD-04 · los tres módulos que usaban su propia copia ya devuelven lo mismo que antes',async()=>{
  const N=require('../scripts/nuevo-mod.js'),{slugify:E}=await import('../netlify/functions/envio.mjs');
  for(const s of MUESTRAS){assert.equal(N.slugify(s),oldNuevo(s));assert.equal(E(s),oldNuevo(s)||'mod-enviado')}});
test('COD-04 · hashText = sha de traducciones.js; translate.js (que recorta antes) da la misma clave que el build',()=>{
  for(const s of ['Texto','  con espacios  ','Ñandú','','a'.repeat(500)]){
    assert.equal(U.hashText(s),oldSha(s));assert.equal(TR.sha(s.trim()),U.hashText(s.trim()));assert.equal(U.hashText(String(s).trim()),oldHash(s))}});
test('COD-04 · translate.js usa la clave de lib/util.js: una traducción guardada con hashText cuenta como hecha',()=>{
  const d=fs.mkdtempSync(p.join(os.tmpdir(),'fmu-')),mods=p.join(d,'mods'),tr=p.join(d,'tr.json');fs.mkdirSync(mods);
  const txt='Novedad de prueba para el hash',ficha={title:txt,status:'publicado'};
  fs.writeFileSync(p.join(mods,'uno.json'),JSON.stringify(ficha));
  const run=env=>cp.spawnSync(process.execPath,['scripts/translate.js','--check'],{env:{...process.env,MODS_DIR:mods,TR_FILE:tr,...env},encoding:'utf8'}),pend=r=>+(r.stdout.match(/pendientes: (\d+)/)||[])[1];
  fs.writeFileSync(tr,'{}');const antes=pend(run());
  fs.writeFileSync(tr,JSON.stringify({[U.hashText(txt)]:{en:'a',ca:'b',fr:'c',pt:'d',it:'e'}}));const despues=pend(run());
  assert.equal(antes,1);assert.equal(despues,0);fs.rmSync(d,{recursive:true,force:true})});
test('COD-04 · no quedan copias: nadie más define slugify ni calcula el sha1 de los textos libres',()=>{
  const rd=f=>fs.readFileSync(f,'utf8');
  for(const f of ['lib/autores.js','scripts/nuevo-mod.js','netlify/functions/envio.mjs'])assert.ok(!/replace\(\/\[\^a-z0-9\]\+\/g/.test(rd(f)),f+' define su propio slugify');
  for(const f of ['lib/traducciones.js','scripts/translate.js'])assert.ok(!/createHash\('sha1'\)/.test(rd(f)),f+' calcula su propio hash')});

// V3.14 · COD-10 · un JSON roto aborta el build (como siempre) pero el error dice QUÉ archivo es.
const X=require('./_proyecto.js');
test('COD-10 · readJson: lee un JSON válido y, si está roto, el error nombra el archivo',()=>{
  const d=fs.mkdtempSync(p.join(os.tmpdir(),'fmj-')),ok=p.join(d,'ok.json'),mal=p.join(d,'mal.json');
  fs.writeFileSync(ok,'{"a":1}');fs.writeFileSync(mal,'{ roto');
  try{assert.deepEqual(U.readJson(ok),{a:1});assert.throws(()=>U.readJson(mal),e=>e.message.includes(mal)&&/JSON no válido/.test(e.message));
    assert.throws(()=>U.readJson(p.join(d,'no-existe.json')),{code:'ENOENT'})}finally{fs.rmSync(d,{recursive:true,force:true})}});
test('COD-10 · build con una ficha o una categoría con JSON roto: falla y nombra el archivo',()=>{
  for(const [dir,name] of [['content/mods','ficha-rota'],['content/categorias','cat-rota'],['content/distintivos','dist-roto']]){
    const T=X.crear();
    try{fs.writeFileSync(p.join(T,dir,name+'.json'),'{ "title": ');const b=X.compilar(T,{SYNC_AUTHORS:'0'});
      assert.notEqual(b.r.status,0,dir);assert.ok(b.r.stderr.includes(`${dir}/${name}.json`),`${dir}: ${b.r.stderr.slice(0,300)}`)}finally{X.limpiar(T)}}});
