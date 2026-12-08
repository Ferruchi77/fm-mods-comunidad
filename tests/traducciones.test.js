// V2.8 · Una traducción que falta, está rota o no coincide NUNCA tumba el build, translate.js ni las pruebas: es un texto PENDIENTE
// (se ve el original en español en esa página y se avisa). Aquí se fuerzan esos casos y se comprueba que no hay fallo ni basura en las páginas.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process'),TR=require('./_trad.js');
const mk=pre=>fs.mkdtempSync(p.join(os.tmpdir(),pre));
const out=r=>(r.stdout||'')+(r.stderr||'');
// Compila la web real con variables de entorno extra (p. ej. TR_FILE con otro archivo de traducciones); siempre con STRICT=1
const build=(env={},cwd)=>{const O=mk('fmtr-');const r=cp.spawnSync(process.execPath,[cwd?p.join(cwd,'build.js'):'build.js'],{cwd,env:{...process.env,OUT_DIR:O,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1',...env},encoding:'utf8'});return {r,O}};
const slug=fs.readdirSync('content/mods').filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).sort()[0];
const mod=JSON.parse(fs.readFileSync(`content/mods/${slug}.json`,'utf8'));
const titleOf=(O,pre)=>TR.decode(fs.readFileSync(p.join(O,pre,'mod',slug,'index.html'),'utf8').match(/<title>([^<]*)<\/title>/)[1]);
const tmp=(name,txt)=>{const d=mk('fmtf-'),f=p.join(d,name);fs.writeFileSync(f,txt);return f};

test('build estricto sin traducciones.json: todo queda pendiente, avisa y la ficha sale en español en cada idioma',()=>{
  const {r,O}=build({TR_FILE:p.join(mk('fmno-'),'no-existe.json')});
  assert.equal(r.status,0,out(r));assert.match(out(r),/no existe/);assert.match(out(r),/sin traducir/);
  for(const pre of ['en/','ca/','fr/','pt-br/','it/'])assert.ok(titleOf(O,pre).startsWith(String(mod.title).trim()),`${pre}: nombre original como fallback`);
  fs.rmSync(O,{recursive:true,force:true})});

test('build estricto con traducciones.json ilegible o con formato no válido: no falla, avisa',()=>{
  for(const [txt,re] of [['{ esto no es json',/ilegible/],['[1,2,3]',/formato no válido/],['null',/formato no válido/],['',/ilegible/]]){
    const {r,O}=build({TR_FILE:tmp('t.json',txt)});
    assert.equal(r.status,0,`«${txt}»: ${out(r)}`);assert.match(out(r),re);assert.match(out(r),/sin traducir/);
    fs.rmSync(O,{recursive:true,force:true})}});

test('entradas mal formadas (valores que no son texto, vacíos, nulos…): se tratan como pendientes y no ensucian las páginas',()=>{
  const bad={[TR.sha(mod.title)]:{en:123,ca:null,fr:['x'],pt:{a:1},it:'   '},[TR.sha(mod.description||'x')]:'cadena suelta',[TR.sha('otro')]:null,[TR.sha('y')]:[]};
  const {r,O}=build({TR_FILE:tmp('t.json',JSON.stringify(bad))});
  assert.equal(r.status,0,out(r));
  for(const pre of ['en/','ca/','fr/','pt-br/','it/']){const h=fs.readFileSync(p.join(O,pre,'mod',slug,'index.html'),'utf8');
    assert.ok(TR.decode(h.match(/<title>([^<]*)<\/title>/)[1]).startsWith(String(mod.title).trim()),`${pre}: fallback al nombre original`);
    assert.ok(!/\[object Object\]|>undefined<|>null<|>123</.test(h),`${pre}: sin basura de valores no válidos`)}
  fs.rmSync(O,{recursive:true,force:true})});

test('un idioma sin rellenar solo afecta a ese idioma (fallback por idioma)',()=>{
  const e={[TR.sha(mod.title)]:{en:'Prueba EN',ca:'',fr:'Prueba FR',pt:'Prueba PT',it:'Prueba IT'}};
  const {r,O}=build({TR_FILE:tmp('t.json',JSON.stringify(e))});
  assert.equal(r.status,0,out(r));assert.match(out(r),/ca: \d+/,'el aviso detalla los idiomas pendientes');
  assert.ok(titleOf(O,'en/').startsWith('Prueba EN'));assert.ok(titleOf(O,'fr/').startsWith('Prueba FR'));
  assert.ok(titleOf(O,'ca/').startsWith(String(mod.title).trim()),'ca: sin traducir → original');
  fs.rmSync(O,{recursive:true,force:true})});

test('textos de la interfaz (locales/*.json) con claves que faltan, vacías, con marcadores distintos o archivo roto: pendientes, no fallo (STRICT=1)',()=>{
  const T=mk('fmloc-');for(const d of ['content','locales','public','scripts'])fs.cpSync(d,p.join(T,d),{recursive:true});
  for(const f of ['build.js','package.json'])fs.copyFileSync(f,p.join(T,f));fs.cpSync('lib',p.join(T,'lib'),{recursive:true});   // V3.6: build.js usa lib/
  const es=JSON.parse(fs.readFileSync(p.join(T,'locales/es.json'),'utf8')),k=Object.keys(es).find(x=>/^desc_h$/.test(x))||Object.keys(es)[0];
  const k2=Object.keys(es).find(x=>x!==k&&/\{\w+\}/.test(es[x])),k3=Object.keys(es).find(x=>x!==k&&x!==k2&&!/\{/.test(es[x]));
  const en=JSON.parse(fs.readFileSync(p.join(T,'locales/en.json'),'utf8'));delete en[k];if(k2)en[k2]=en[k2].replace(/\{\w+\}/g,'');en[k3]='';
  fs.writeFileSync(p.join(T,'locales/en.json'),JSON.stringify(en));
  fs.writeFileSync(p.join(T,'locales/fr.json'),'{ roto');   // archivo de idioma ilegible = todo ese idioma pendiente
  const O=p.join(T,'out'),r=cp.spawnSync(process.execPath,['build.js'],{cwd:T,env:{...process.env,OUT_DIR:O,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1'},encoding:'utf8'});
  assert.equal(r.status,0,out(r));assert.match(out(r),/locales\/en\.json: \d+ texto\(s\) de la interfaz pendientes/);assert.match(out(r),/locales\/fr\.json:/);
  const h=fs.readFileSync(p.join(O,'en/mod',slug,'index.html'),'utf8');
  assert.ok(h.includes(TR.decode(es[k]).replace(/&/g,'&amp;')),'la clave que falta se ve en español');
  assert.ok(!/<[^>]*data-i18n="[^"]*"[^>]*><\/[a-z0-9]+>/.test(h.replace(/data-copy/g,'')),'ningún texto de la interfaz queda vacío');
  fs.rmSync(T,{recursive:true,force:true})});

test('lo estricto sigue siendo estricto: una clave que sobra en un idioma SÍ falla con STRICT=1',()=>{
  const T=mk('fmextra-');for(const d of ['content','locales','public','scripts'])fs.cpSync(d,p.join(T,d),{recursive:true});
  for(const f of ['build.js','package.json'])fs.copyFileSync(f,p.join(T,f));fs.cpSync('lib',p.join(T,'lib'),{recursive:true});   // V3.6: build.js usa lib/
  const en=JSON.parse(fs.readFileSync(p.join(T,'locales/en.json'),'utf8'));en.clave_que_no_existe_en_es='x';fs.writeFileSync(p.join(T,'locales/en.json'),JSON.stringify(en));
  const r=cp.spawnSync(process.execPath,['build.js'],{cwd:T,env:{...process.env,OUT_DIR:p.join(T,'out'),SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1'},encoding:'utf8'});
  assert.equal(r.status,1);assert.match(out(r),/clave_que_no_existe_en_es/);fs.rmSync(T,{recursive:true,force:true})});

// ---- scripts/translate.js: nunca devuelve código de fallo ----
const tj=(args,env={})=>cp.spawnSync(process.execPath,['scripts/translate.js',...args],{env:{...process.env,...env},encoding:'utf8'});
test('translate.js --check con traducciones.json ausente, roto o mal formado: avisa, cuenta todo como pendiente y sale con 0',()=>{
  for(const f of [p.join(mk('fmx-'),'no.json'),tmp('t.json','{ roto'),tmp('t.json','[]'),tmp('t.json','{"a":null,"b":"x","c":[1]}')]){
    const r=tj(['--check'],{TR_FILE:f});assert.equal(r.status,0,out(r));assert.match(r.stdout,/pendientes: \d+/);assert.match(out(r),/pendientes|ilegible|no existe|formato/)}});
test('translate.js --import con archivo inexistente, sin argumento, JSON inválido, null o array: avisa y sale con 0 sin tocar nada',()=>{
  const tr=tmp('tr.json','{}'),before=fs.readFileSync(tr,'utf8');
  for(const args of [['--import',p.join(mk('fmx-'),'nada.json')],['--import'],['--import',tmp('i.json','NO JSON')],['--import',tmp('i.json','null')],['--import',tmp('i.json','[1]')],['--import',tmp('i.json','"texto"')]]){
    const r=tj(args,{TR_FILE:tr});assert.equal(r.status,0,args.join(' ')+': '+out(r));assert.match(out(r),/⚠/)}
  assert.equal(fs.readFileSync(tr,'utf8'),before,'una importación inválida no reescribe el archivo')});
test('translate.js --import: hash que ya no coincide, entradas raras e idiomas incompletos se tratan como pendientes (sin fallo); lo válido se guarda',()=>{
  const dir=mk('fmimp-'),tr=p.join(dir,'tr.json');fs.writeFileSync(tr,'{ roto');   // además la caché está rota: se hace copia .bak y no se pierde nada
  const full=Object.fromEntries(TR.LANGS.map(l=>[l,l+' ok'])),inc={[TR.sha(mod.title)]:full,zzzzzzzzzzzz:full,[TR.sha(mod.description||'d')]:{en:'solo en',ca:'',fr:5},[TR.sha(mod.card_text||mod.title+'x')]:'cadena',[TR.sha('nada')]:null};
  const incf=p.join(dir,'inc.json');fs.writeFileSync(incf,JSON.stringify(inc));
  const r=tj(['--import',incf],{TR_FILE:tr});assert.equal(r.status,0,out(r));
  assert.match(out(r),/no corresponde a ningún texto actual/);assert.ok(fs.existsSync(tr+'.bak'),'copia de seguridad del archivo ilegible');
  const saved=JSON.parse(fs.readFileSync(tr,'utf8'));assert.deepEqual(saved[TR.sha(mod.title)],full);assert.ok(!('zzzzzzzzzzzz' in saved));
  if(mod.description){assert.deepEqual(saved[TR.sha(mod.description)],{en:'solo en'});assert.match(out(r),/incompleto \(faltan: ca, fr, pt, it\)/)}});
test('translate.js: un texto cuyo original cambió deja su traducción obsoleta y vuelve a pendiente (se avisa, sin fallo)',()=>{
  const dir=mk('fmobs-'),tr=p.join(dir,'tr.json');fs.writeFileSync(tr,JSON.stringify({[TR.sha('texto que ya no existe')]:Object.fromEntries(TR.LANGS.map(l=>[l,'x']))}));
  const r=tj(['--check'],{TR_FILE:tr});assert.equal(r.status,0);assert.match(r.stdout,/Traducciones obsoletas[^\n]*: 1/)});
