// V3.11 · Dependencias y CI reproducible (SEG-15, SEG-16, SEG-17, COD-11, SEG-18, TST-05). Solo lee archivos: no usa la red ni exige «0 traducciones pendientes».
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const read=f=>fs.readFileSync(f,'utf8'),pkg=JSON.parse(read('package.json'));

test('COD-11 · package-lock.json coincide con package.json (nombre, versión, engines y dependencias): npm ci no falla por desfase',()=>{
  const lock=JSON.parse(read('package-lock.json')),root=lock.packages[''];
  assert.equal(lock.name,pkg.name);assert.equal(lock.version,pkg.version);assert.equal(root.version,pkg.version);
  assert.deepEqual(root.engines,pkg.engines);
  assert.deepEqual(root.dependencies||{},pkg.dependencies||{});assert.deepEqual(root.devDependencies||{},pkg.devDependencies||{})});

test('SEG-17 · sharp y jsdom son devDependencies (la única dependencia de producción es @netlify/blobs) y ningún workflow instala sin lock',()=>{
  assert.deepEqual(Object.keys(pkg.dependencies),['@netlify/blobs']);
  for(const d of ['sharp','jsdom'])assert.ok(pkg.devDependencies[d],d+' debe estar en devDependencies');
  for(const f of ['ci.yml','sync-autores.yml'])assert.match(read('.github/workflows/'+f),/^\s*(- run: |\s+)npm ci\b/m,f+': debe usar npm ci');
  for(const f of fs.readdirSync('.github/workflows'))assert.ok(!/npm (i|install)\b/.test(read('.github/workflows/'+f)),f+': instala sin lockfile');
  for(const [k,v] of Object.entries(pkg.scripts))assert.ok(!/--no-save|--no-package-lock/.test(v),'script '+k+': instala sin lockfile')});

test('SEG-16 · Dependabot vigila npm además de las acciones de GitHub',()=>{
  const y=read('.github/dependabot.yml');
  assert.match(y,/package-ecosystem:\s*npm\b/);assert.match(y,/package-ecosystem:\s*github-actions\b/);
  assert.equal((y.match(/^\s+directory:\s*\/\s*$/gm)||[]).length,2,'cada ecosistema apunta a la raíz del repo')});

test('SEG-15 · el panel carga Decap desde /admin/ (devDependency decap-cms), no desde unpkg ni ningún otro host',()=>{
  const h=read('public/admin/index.html');
  assert.ok(!/unpkg\.com/.test(h),'index.html sigue cargando de unpkg');
  assert.ok(!/<script[^>]+src="https?:/i.test(h),'script externo en el panel');
  assert.match(h,/<script src="\/admin\/decap-cms\.js"><\/script>/);
  assert.ok(pkg.devDependencies['decap-cms'],'decap-cms debe ser devDependency (Dependabot lo vigila)');
  assert.ok(!('decap-cms' in pkg.dependencies));
  assert.match(read('lib/salida.js'),/node_modules\/decap-cms\/dist/,'build.js debe copiar Decap a /admin/')});

test('SEG-15 · en Netlify, si faltan las devDependencies (sin Decap) el build falla en vez de publicar un /admin/ muerto; fuera de Netlify solo avisa',()=>{
  const P=require('./_proyecto.js'),T=P.crear();
  try{const a=P.compilar(T,{SYNC_AUTHORS:'0'});assert.equal(a.r.status,0,a.r.stderr);assert.match(a.r.stderr,/Falta node_modules\/decap-cms/);
    const b=P.compilar(T,{SYNC_AUTHORS:'0',NETLIFY:'true'});assert.equal(b.r.status,1);assert.match(b.r.stderr,/sin Decap/)}
  finally{P.limpiar(T)}});

test('SEG-18 · acciones fijadas a SHA (con su versión en un comentario), timeout-minutes en cada job y persist-credentials:false donde no se hace push',()=>{
  for(const f of fs.readdirSync('.github/workflows')){
    const y=read('.github/workflows/'+f),usos=[...y.matchAll(/^\s*- uses:\s*(\S+)(.*)$/gm)];
    assert.ok(usos.length>0,f);
    for(const [,a,rest] of usos)assert.match(a+rest,/@[0-9a-f]{40}\s+#\s*v\d+\.\d+\.\d+\s*$/,`${f}: ${a} debe ir fijada a un SHA de 40 caracteres con «# vX.Y.Z»`);
    const jobs=(y.split(/^jobs:\s*$/m)[1]||'').match(/^  [\w-]+:\s*$/gm)||[];
    assert.ok(jobs.length>0&&(y.match(/^    timeout-minutes:\s*\d+\s*$/gm)||[]).length===jobs.length,`${f}: cada job necesita timeout-minutes`);
    if(!/git (push|commit)/.test(y))assert.match(y,/persist-credentials:\s*false/,`${f}: no hace push, no debe dejar el token en .git/config`)}});

test('TST-05 · jsdom y sharp están instalados (npm ci): sin ellos las pruebas del editor, el login y las imágenes se saltarían en silencio',()=>{
  for(const m of ['jsdom','sharp'])assert.doesNotThrow(()=>require(m),`${m} no está instalado: ejecuta «npm ci»`)});

test('SEG-15 · la compilación real copia Decap a /admin/ (bundle, trozos y .wasm; sin los .map)',()=>{
  const {OUT,r}=require('./_sitio.js').sitio();assert.equal(r.status,0,r.stderr+r.stdout);
  const A=fs.readdirSync(OUT+'/admin');
  assert.ok(A.includes('decap-cms.js'),'falta admin/decap-cms.js (¿falta npm ci?)');
  assert.ok(A.some(f=>/^\d+\.decap-cms\.js$/.test(f)),'faltan los trozos NNN.decap-cms.js que el bundle carga bajo demanda');
  assert.ok(A.some(f=>/\.wasm$/.test(f)),'faltan los .wasm');
  assert.ok(!A.some(f=>/\.map$/.test(f)),'los .map (24 MB) no se publican');
  const lock=JSON.parse(read('package-lock.json')).packages['node_modules/decap-cms'].version;
  assert.equal(JSON.parse(read('node_modules/decap-cms/package.json')).version,lock,'node_modules no coincide con package-lock.json')});
