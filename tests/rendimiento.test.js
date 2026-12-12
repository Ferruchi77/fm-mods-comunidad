// V3.10 · Rendimiento: pruebas de regresión de PER-01 a PER-04 (no exigen «0 traducciones pendientes»).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process'),vm=require('vm');
let sharp;try{sharp=require('sharp')}catch{}
const skip=!sharp&&'sharp no instalado';

test('PER-01 · crea -320/-640 de las capturas (subidas y ya descargadas) sin tocar la ficha y es idempotente',{skip},async()=>{
  const dir=fs.mkdtempSync(p.join(os.tmpdir(),'per01-')),M=p.join(dir,'content/mods'),P=p.join(dir,'public');
  for(const d of [M,p.join(P,'img/uploads'),p.join(P,'img/covers')])fs.mkdirSync(d,{recursive:true});
  const img=await sharp({create:{width:1200,height:675,channels:3,background:{r:20,g:90,b:200}}}).webp().toBuffer();
  fs.writeFileSync(p.join(P,'img/uploads/cap.webp'),img);fs.writeFileSync(p.join(P,'img/covers/uno-s1-1a2b3c4d.webp'),img);
  const ficha=JSON.stringify({cover:'/img/covers/uno-s1-1a2b3c4d.webp',screenshots:['/img/uploads/cap.webp','/img/covers/uno-s1-1a2b3c4d.webp']});
  fs.writeFileSync(p.join(M,'uno.json'),ficha);
  const run=()=>cp.spawnSync(process.execPath,[p.resolve('scripts/imagenes.js'),'--no-download'],{env:{...process.env,MODS_DIR:M,PUBLIC_DIR:P},encoding:'utf8'});
  const r=run();assert.equal(r.status,0,r.stdout+r.stderr);
  for(const f of ['uploads/cap','covers/uno-s1-1a2b3c4d'])for(const w of [320,640]){
    const t=p.join(P,'img',`${f}-${w}.webp`);assert.ok(fs.existsSync(t),t);assert.equal((await sharp(t).metadata()).width,w)}
  assert.equal(fs.readFileSync(p.join(M,'uno.json'),'utf8'),ficha,'la ficha no debe cambiar');
  const antes=fs.readdirSync(p.join(P,'img/uploads')).concat(fs.readdirSync(p.join(P,'img/covers'))).sort().join();
  run();assert.equal(fs.readdirSync(p.join(P,'img/uploads')).concat(fs.readdirSync(p.join(P,'img/covers'))).sort().join(),antes);
  fs.rmSync(dir,{recursive:true,force:true})});

// Compilación completa (la misma que build.test.js)
const OUT=fs.mkdtempSync(p.join(os.tmpdir(),'per-'));
const b=cp.spawnSync(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:OUT,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',ANALYTICS:''},encoding:'utf8'});
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};

test('PER-02 · cada idioma carga su propio i18n.<idioma>.js (solo es + ese idioma) con hash propio',()=>{
  assert.equal(b.status,0,b.stderr);
  assert.ok(!fs.existsSync(p.join(OUT,'js/i18n.js')),'no debe quedar el i18n.js con todo');
  const hashes=new Set();
  for(const [l,pre] of Object.entries(PREF)){
    const m=rd(pre+'index.html').match(new RegExp(`<script src="/js/i18n\\.${l}\\.js\\?v=([0-9a-f]{8})" defer>`));assert.ok(m,l+': script');hashes.add(m[1]);
    const ctx={window:{},document:{documentElement:{lang:'es'},getElementById:()=>null,addEventListener(){}},localStorage:{}};vm.runInNewContext(rd(`js/i18n.${l}.js`),ctx);
    assert.deepEqual(Object.keys(ctx.window.FM_DICT).sort(),[...new Set(['es',l])].sort(),l+': diccionarios');
    assert.ok(Object.keys(ctx.window.FM_LM).length===6,l+': FM_LM completo')}
  assert.equal(hashes.size,6,'un hash por idioma');
  for(const l of Object.keys(PREF))assert.ok(fs.statSync(p.join(OUT,`js/i18n.${l}.js`)).size<60*1024,l+': pesa demasiado (antes 126 KB con los 6)')});

test('PER-03 · search.json guarda la variante -320 de la portada cuando existe',()=>{
  const s=JSON.parse(rd('data/search.json'));let n=0;
  for(const m of s){const f=JSON.parse(fs.readFileSync(`content/mods/${m.s}.json`,'utf8')).cover||'';
    if(/^\/img\/(covers|uploads)\//.test(f)&&fs.existsSync(p.join('public',f.replace(/\.webp$/,'-320.webp')))){assert.equal(m.i,f.replace(/\.webp$/,'-320.webp'),m.s);n++}
    else assert.equal(m.i,f,m.s+': sin -320 se conserva la portada')}
  assert.ok(n>0)});

test('PER-04 · service worker: la clave de caché ignora ?query y sin conexión usa la portada del idioma',async()=>{
  const store=new Map(),H={},key=k=>new URL(k.url||k,'https://x.test/').href;
  const cache={put:async(k,v)=>{store.set(key(k),v)},match:async k=>store.get(key(k)),keys:async()=>[...store.keys()].map(url=>({url})),delete:async k=>{store.delete(key(k))}};
  let online=true;
  const ctx={URL,Request,location:{origin:'https://x.test'},caches:{open:async()=>cache,match:async k=>store.get(key(k)),keys:async()=>[],delete:async()=>{}},
    fetch:async()=>{if(!online)throw new Error('offline');return{ok:true,id:'red',clone(){return this}}},
    self:{addEventListener:(t,f)=>{H[t]=f},skipWaiting(){},clients:{claim(){}}}};
  vm.runInNewContext(rd('sw.js'),ctx);
  const nav=async url=>{let pr;H.fetch({request:{url,method:'GET',mode:'navigate'},respondWith:x=>{pr=x}});const r=await pr;await new Promise(z=>setTimeout(z,5));return r};
  await nav('https://x.test/mod/a/?q=1');await nav('https://x.test/mod/a/?q=2');
  assert.deepEqual([...store.keys()],['https://x.test/mod/a/'],'una sola entrada por página, sin ?query');
  store.set('https://x.test/en/',{id:'portada-en'});store.set('https://x.test/',{id:'portada-es'});online=false;
  assert.equal((await nav('https://x.test/mod/a/?q=9')).id,'red','copia guardada de la página (con otro ?query)');
  assert.equal((await nav('https://x.test/en/mod/zzz/')).id,'portada-en','sin copia: portada de su idioma');
  assert.equal((await nav('https://x.test/mod/zzz/')).id,'portada-es','español: portada /');
});
