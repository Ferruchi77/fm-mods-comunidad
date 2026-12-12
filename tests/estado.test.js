// V3.8 · COD-05 · lib/estado.js (única definición de «borrador / publicado») y scripts/migrar-estado.js (valores estables en config.yml y fichas).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),vm=require('vm'),cp=require('child_process');
const E=require('../lib/estado.js'),M=require('../scripts/migrar-estado.js');
const SCRIPT=p.resolve(__dirname,'../scripts/migrar-estado.js');

// ——— Lo que decidía el código ANTES de V3.8 en cada sitio (copiado literalmente): estado.js debe dar lo mismo ———
const OLD={
  draft:s=>/borrador|revisi[oó]n/i.test(String(s||'')),                 // lib/fichas.js, preview.js
  pend:s=>/pendiente/i.test(String(s||'')),incomp:s=>/incompatible/i.test(String(s||'')),   // preview.js
  published:s=>/Publicado/.test(s||''),                                 // check-links.js (AUTO_MARK)
  marcar:(s,from)=>String(s||'').includes(from.slice(2).split(' ')[0]) // marcar-pendientes.js
};
const LEGACY=['🟢 Publicado','🟡 Borrador / En revisión','🔴 Pendiente de actualización','⚪ Incompatible'];
const CASOS=[...LEGACY,'publicado','borrador','pendiente','incompatible','','   ',undefined,null,'🟡 Borrador','En revisión','en revision','algo raro','🟢 Publicado (copia)',12];

test('estado.js: mismas decisiones que la lógica antigua con regex/emoji (borrador, pendiente, incompatible)',()=>{
  for(const s of CASOS){
    assert.equal(E.isDraft(s),OLD.draft(s),`isDraft(${JSON.stringify(s)})`);
    assert.equal(E.estado(s)==='pendiente',OLD.pend(s)&&!OLD.draft(s),`pendiente(${JSON.stringify(s)})`);
    assert.equal(E.estado(s)==='incompatible',OLD.incomp(s)&&!OLD.draft(s)&&!OLD.pend(s),`incompatible(${JSON.stringify(s)})`)}});
test('estado.js: isPublished coincide con /Publicado/ (marca automática de enlaces) en los textos antiguos',()=>{
  for(const s of LEGACY)assert.equal(E.isPublished(s),OLD.published(s),s)});
test('estado.js: corrige el filtro de marcar-pendientes, que con los emoji dejaba pasar cualquier estado',()=>{
  // 'from.slice(2)' cortaba por la mitad un emoji de 2 unidades UTF-16 y dejaba '' → includes('') siempre true: marcaba también borradores
  assert.equal(OLD.marcar('🟡 Borrador / En revisión','🟢 Publicado'),true,'comportamiento antiguo (defecto)');
  assert.equal(E.isPublished('🟡 Borrador / En revisión'),false);assert.equal(E.isPublished('🟢 Publicado'),true);
  assert.equal(E.estado('🔴 Pendiente de actualización')==='pendiente',true)});
test('estado.js: entiende el valor estable y el texto antiguo; una ficha sin estado NO es borrador (se publica como siempre) ni «publicada»',()=>{
  for(const o of E.OPCIONES){assert.equal(E.estado(o.value),o.value);assert.equal(E.estado(o.label),o.value,'el texto antiguo da la misma clave')}
  assert.equal(E.isDraft('borrador'),true);assert.equal(E.isDraft('🟡 Borrador / En revisión'),true);assert.equal(E.isDraft('publicado'),false);
  for(const s of ['',undefined,null,'algo raro']){assert.equal(E.isDraft(s),false);assert.equal(E.isPublished(s),false)}
  assert.deepEqual(E.OPCIONES.map(o=>o.value),['publicado','borrador','pendiente','incompatible'])});
test('estado.js: en el navegador se expone como window.FMEstado (el panel lo carga desde /admin/estado.js)',()=>{
  const w={};w.self=w;vm.runInNewContext(fs.readFileSync('lib/estado.js','utf8'),w);
  assert.equal(typeof w.FMEstado.isDraft,'function');assert.equal(w.FMEstado.isDraft('borrador'),true);assert.equal(w.FMEstado.estado('🟢 Publicado'),'publicado')});

// ——— Migración ———
const tmp=()=>{const d=fs.mkdtempSync(p.join(os.tmpdir(),'fmmig-')),mods=p.join(d,'mods');fs.mkdirSync(mods);
  const put=(n,o)=>fs.writeFileSync(p.join(mods,n+'.json'),JSON.stringify(o,null,2)+'\n');
  put('a',{title:'A',status:'🟢 Publicado',updates:[{status:'x'}]});put('b',{title:'B',status:'🟡 Borrador / En revisión'});put('c',{title:'C',status:'🔴 Pendiente de actualización'});
  put('d',{title:'D',status:'⚪ Incompatible'});put('e',{title:'E'});put('f',{title:'F',status:'rarísimo'});put('g',{title:'G',status:'borrador'});
  fs.copyFileSync('public/admin/config.yml',p.join(d,'config.yml'));
  return{d,mods,cfg:p.join(d,'config.yml'),journal:p.join(d,'j.json'),env:{...process.env,CONFIG_FILE:p.join(d,'config.yml'),MODS_DIR:mods,JOURNAL:p.join(d,'j.json')}}};
const run=(t,...a)=>cp.spawnSync(process.execPath,[SCRIPT,...a],{env:t.env,encoding:'utf8'});
const snap=dir=>Object.fromEntries(fs.readdirSync(dir).map(f=>[f,fs.readFileSync(p.join(dir,f),'utf8')]));

test('migración de config.yml: sin --apply no escribe; adelante deja {label,value}; atrás devuelve el archivo idéntico byte a byte; es idempotente',()=>{
  const t=tmp(),orig=fs.readFileSync(t.cfg,'utf8');
  const cfg0=orig.includes('- { label: "🟢 Publicado", value: publicado }')?'estable':'antiguo';
  if(cfg0==='estable'){   // la rama ya trae el config migrado: se prueba el camino inverso primero
    assert.equal(run(t,'--config','--rollback','--apply').status,0);assert.equal(M.estadoConfig(fs.readFileSync(t.cfg,'utf8')),'antiguo')}
  const antiguo=fs.readFileSync(t.cfg,'utf8');
  assert.equal(M.estadoConfig(antiguo),'antiguo');
  let r=run(t,'--config');assert.equal(r.status,0,r.stderr);assert.equal(fs.readFileSync(t.cfg,'utf8'),antiguo,'simulación: no escribe');
  r=run(t,'--config','--apply');assert.equal(r.status,0,r.stderr);const nuevo=fs.readFileSync(t.cfg,'utf8');
  assert.equal(M.estadoConfig(nuevo),'estable');
  for(const o of E.OPCIONES)assert.ok(nuevo.includes(`- { label: "${o.label}", value: ${o.value} }`),o.value);
  assert.match(nuevo,/default: publicado\n/);assert.match(nuevo,/field: status, pattern: "borrador" }/);
  assert.equal(nuevo.split('\n').length,antiguo.split('\n').length,'mismas líneas: solo cambia el contenido de 9');
  assert.equal(run(t,'--config','--apply').status,0);assert.equal(fs.readFileSync(t.cfg,'utf8'),nuevo,'idempotente');
  assert.equal(run(t,'--config','--rollback','--apply').status,0);assert.equal(fs.readFileSync(t.cfg,'utf8'),antiguo,'vuelta atrás exacta');
  if(cfg0==='estable'){assert.equal(run(t,'--config','--apply').status,0);assert.equal(fs.readFileSync(t.cfg,'utf8'),orig)}});
test('migración de config.yml: si el bloque «status» fue editado a mano, falla con código 1 y no cambia nada',()=>{
  const t=tmp();let c=fs.readFileSync(t.cfg,'utf8');
  if(M.estadoConfig(c)==='estable')run(t,'--config','--rollback','--apply');c=fs.readFileSync(t.cfg,'utf8').replace('- "⚪ Incompatible"','- "⚪ Incompatibles"');fs.writeFileSync(t.cfg,c);
  const r=run(t,'--config','--apply');assert.equal(r.status,1);assert.match(r.stderr,/formato esperado/);assert.equal(fs.readFileSync(t.cfg,'utf8'),c)});
test('el config.yml de la rama usa valores estables y los pares de la migración existen una sola vez',()=>{
  const c=fs.readFileSync('public/admin/config.yml','utf8');assert.equal(M.estadoConfig(c),'estable');
  assert.equal(c.split('field: status, pattern: ').length-1,4)});

test('migración de fichas: sin --apply no toca nada; con --apply cambia SOLO el status, guarda los originales y --rollback los devuelve exactos',()=>{
  const t=tmp(),antes=snap(t.mods);
  let r=run(t,'--fichas');assert.equal(r.status,0,r.stderr);assert.deepEqual(snap(t.mods),antes,'simulación: no escribe');assert.ok(!fs.existsSync(t.journal));
  assert.match(r.stdout,/Se cambiarían 4 ficha/,'a,b,c,d; «g» ya está en formato nuevo; «e» sin estado y «f» desconocido no se tocan');
  r=run(t,'--fichas','--apply');assert.equal(r.status,0,r.stderr);const des=snap(t.mods);
  const st=n=>JSON.parse(des[n+'.json']).status;
  assert.deepEqual(['a','b','c','d','g'].map(st),['publicado','borrador','pendiente','incompatible','borrador']);
  assert.equal(st('e'),undefined);assert.equal(st('f'),'rarísimo');assert.equal(des['e.json'],antes['e.json']);assert.equal(des['f.json'],antes['f.json']);
  assert.deepEqual(JSON.parse(des['a.json']).updates,[{status:'x'}],'el «status» anidado no se toca');
  assert.equal(des['a.json'].replace('"publicado"','"🟢 Publicado"'),antes['a.json'],'solo cambia esa línea');
  assert.deepEqual(Object.keys(JSON.parse(fs.readFileSync(t.journal,'utf8'))).sort(),['a','b','c','d']);
  r=run(t,'--fichas','--apply');assert.match(r.stdout,/sin cambios/);assert.deepEqual(snap(t.mods),des,'idempotente');
  r=run(t,'--fichas','--rollback','--apply');assert.equal(r.status,0,r.stderr);
  const vuelta=snap(t.mods);for(const n of ['a','b','c','d','e','f'])assert.equal(vuelta[n+'.json'],antes[n+'.json'],n+' idéntica a la original');
  assert.equal(JSON.parse(vuelta['g.json']).status,'🟡 Borrador / En revisión','lo que ya era estable también vuelve al texto antiguo: el panel con el config antiguo no reconocería el valor estable');
  assert.ok(!fs.existsSync(t.journal),'el diario se borra al vaciarse')});
test('migración de fichas: un archivo con formato no estándar o JSON roto se avisa y se salta; el resto se migra',()=>{
  const t=tmp();fs.writeFileSync(p.join(t.mods,'x.json'),'{"title":"X","status":"🟢 Publicado"}');fs.writeFileSync(p.join(t.mods,'y.json'),'{roto');
  const r=run(t,'--fichas','--apply');assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/x: formato del archivo no estándar/);assert.match(r.stdout,/y: JSON ilegible/);
  assert.equal(JSON.parse(fs.readFileSync(p.join(t.mods,'x.json'),'utf8')).status,'🟢 Publicado');assert.equal(JSON.parse(fs.readFileSync(p.join(t.mods,'a.json'),'utf8')).status,'publicado')});
test('el informe sobre el repositorio real no escribe nada (la migración de content/ solo se hace con --fichas --apply y tras confirmarla)',()=>{
  const antes=snap('content/mods'),r=cp.spawnSync(process.execPath,[SCRIPT],{encoding:'utf8'});
  assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/fichas \(content\/mods\): \d+/);assert.deepEqual(snap('content/mods'),antes)});
