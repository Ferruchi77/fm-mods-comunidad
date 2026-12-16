// V3.17 · TST-02 · sw.js se EJECUTA (el sw.js compilado, con __BUILD__ ya sustituido) en un contexto vm con caché y red simuladas.
// Se comprueba el comportamiento (qué se cachea, qué se ignora, qué se sirve sin conexión), no el texto del código.
// El caso PER-04 (clave sin ?query y portada del idioma sin conexión) ya vive en rendimiento.test.js y no se repite aquí.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),vm=require('vm'),{sitio}=require('./_sitio.js');
const SW=()=>fs.readFileSync(p.join(sitio().OUT,'sw.js'),'utf8');
const ORIGIN='https://x.test',tick=(ms=2)=>new Promise(r=>setTimeout(r,ms));

// Navegador mínimo: una caché por nombre, red que se puede apagar y un registro de lo pedido.
const entorno=()=>{
  const H={},caches=new Map(),pedidos=[],st={online:true,ok:true,claimed:0,skipped:0};
  const key=k=>new URL(k.url||k,ORIGIN+'/').href;
  const abre=nombre=>{if(!caches.has(nombre))caches.set(nombre,new Map());const m=caches.get(nombre);
    return{put:async(k,v)=>{m.set(key(k),v)},match:async k=>m.get(key(k)),keys:async()=>[...m.keys()].map(url=>({url})),delete:async k=>m.delete(key(k)),addAll:async ks=>{for(const k of ks)m.set(key(k),{id:'shell'})}}};
  const ctx={URL,Request,location:{origin:ORIGIN},
    caches:{open:async n=>abre(n),keys:async()=>[...caches.keys()],delete:async n=>caches.delete(n),
      match:async k=>{for(const m of caches.values())if(m.has(key(k)))return m.get(key(k))}},
    fetch:async r=>{pedidos.push(key(r));if(!st.online)throw new Error('offline');return{ok:st.ok,id:'red:'+key(r),clone(){return this}}},
    self:{addEventListener:(t,f)=>{H[t]=f},skipWaiting(){st.skipped++},clients:{claim(){st.claimed++}}}};
  vm.runInNewContext(SW(),ctx);
  const evento=request=>{const e={request,waited:[],responded:false,value:undefined};
    e.waitUntil=x=>{e.waited.push(x)};e.respondWith=x=>{e.responded=true;e.value=x};return e};
  const pide=async(url,over={})=>{const e=evento({url,method:'GET',mode:'cors',...over});H.fetch(e);
    const r=e.responded?await e.value:undefined;await tick();return{responded:e.responded,r}};
  return{H,caches,pedidos,st,evento,pide,nav:url=>pide(url,{mode:'navigate'})};
};
const nombreCache=env=>[...env.caches.keys()].find(k=>/^fm-/.test(k));

test('sw.js compilado: __BUILD__ sustituido y la caché lleva el nombre de la versión del despliegue',async()=>{
  assert.ok(!SW().includes('__BUILD__'));
  const env=entorno(),e=env.evento();env.H.install(e);await Promise.all(e.waited);
  assert.match(nombreCache(env),/^fm-[^_\s]+$/,'nombre de caché con el identificador del build')});

test('install: guarda la portada como shell y activa el worker sin esperar (skipWaiting)',async()=>{
  const env=entorno(),e=env.evento();env.H.install(e);await Promise.all(e.waited);
  assert.equal(env.st.skipped,1);
  assert.ok(env.caches.get(nombreCache(env)).has(ORIGIN+'/'),'la portada está en la caché')});

test('activate: borra las cachés de despliegues anteriores, conserva la actual y toma el control de las pestañas',async()=>{
  const env=entorno(),i=env.evento();env.H.install(i);await Promise.all(i.waited);
  env.caches.set('fm-viejo',new Map([['https://x.test/a',1]]));env.caches.set('otra-app',new Map());
  const a=env.evento();env.H.activate(a);await Promise.all(a.waited);
  assert.deepEqual([...env.caches.keys()],[nombreCache(env)],'solo queda la caché de este despliegue (también se borran las que no son suyas)');
  assert.ok(!env.caches.has('fm-viejo'),'la caché antigua se borra');
  assert.ok(env.caches.has(nombreCache(env)),'la actual se conserva');
  assert.equal(env.st.claimed,1)});

test('fetch: no interviene en POST, otros dominios, /api/, /admin/, /.netlify/ ni en el propio /sw.js',async()=>{
  const env=entorno();
  for(const [url,over] of [[ORIGIN+'/api/stats',{}],[ORIGIN+'/api/stats',{method:'POST'}],[ORIGIN+'/admin/index.html',{}],[ORIGIN+'/.netlify/functions/x',{}],[ORIGIN+'/sw.js',{}],['https://otro.test/css/style.css',{}],[ORIGIN+'/mod/a/',{method:'POST',mode:'navigate'}]]){
    const {responded}=await env.pide(url,over);assert.equal(responded,false,`${over.method||'GET'} ${url} debe pasar de largo`)}
  assert.deepEqual(env.pedidos,[],'el worker no pidió nada por su cuenta')});

test('páginas: con red se sirve la de la red y se guarda; una respuesta no válida (404/500) no se guarda',async()=>{
  const env=entorno();
  const bien=await env.nav(ORIGIN+'/mod/uno/');assert.equal(bien.r.id,'red:'+ORIGIN+'/mod/uno/');
  assert.ok(env.caches.get(nombreCache(env)).has(ORIGIN+'/mod/uno/'));
  env.st.ok=false;const mal=await env.nav(ORIGIN+'/mod/roto/');assert.equal(mal.r.ok,false,'al visitante se le sirve lo que respondió la red');
  assert.ok(!env.caches.get(nombreCache(env)).has(ORIGIN+'/mod/roto/'),'pero no se cachea')});

test('páginas: se conservan como máximo 40 recientes, la portada nunca se expulsa y se van las más antiguas',async()=>{
  const env=entorno();
  await env.nav(ORIGIN+'/');
  for(let i=0;i<50;i++)await env.nav(`${ORIGIN}/mod/p${i}/`);
  const c=env.caches.get(nombreCache(env)),claves=[...c.keys()];
  assert.ok(claves.length<=41,'40 páginas + la portada; hay '+claves.length);
  assert.ok(c.has(ORIGIN+'/'),'la portada se conserva');
  assert.ok(c.has(ORIGIN+'/mod/p49/'),'la última visitada se conserva');
  assert.ok(!c.has(ORIGIN+'/mod/p0/'),'la más antigua se expulsa')});

test('páginas: el trim no toca los estáticos (css/js/img/manifiesto) aunque haya muchas páginas',async()=>{
  const env=entorno();
  await env.pide(ORIGIN+'/css/style.css');await env.pide(ORIGIN+'/manifest.webmanifest');
  for(let i=0;i<48;i++)await env.nav(`${ORIGIN}/mod/q${i}/`);
  const c=env.caches.get(nombreCache(env));
  assert.ok(c.has(ORIGIN+'/css/style.css')&&c.has(ORIGIN+'/manifest.webmanifest'),'los estáticos siguen')});

test('estáticos: primero la caché y se actualiza en segundo plano; sin copia se va a la red y se guarda',async()=>{
  const env=entorno(),url=ORIGIN+'/js/app.js?v=1';
  const primera=await env.pide(url);assert.equal(primera.r.id,'red:'+url,'sin copia: red');
  assert.ok(env.caches.get(nombreCache(env)).has(url),'y queda guardado');
  env.caches.get(nombreCache(env)).set(url,{id:'copia'});env.pedidos.length=0;
  const segunda=await env.pide(url);assert.equal(segunda.r.id,'copia','con copia: se sirve la guardada');
  assert.deepEqual(env.pedidos,[url],'a la vez se pide a la red para renovarla');
  assert.equal(env.caches.get(nombreCache(env)).get(url).id,'red:'+url,'la copia se renueva')});

test('estáticos: sin conexión se sirve la copia guardada; con la red caída y sin copia no revienta el worker',async()=>{
  const env=entorno(),url=ORIGIN+'/img/a.webp';
  await env.pide(url);env.st.online=false;
  assert.equal((await env.pide(url)).r.id,'red:'+url,'sin conexión: la guardada');
  const sin=await env.pide(ORIGIN+'/img/nunca.webp');assert.equal(sin.responded,true);assert.equal(sin.r,undefined,'sin copia ni red: respuesta vacía, sin excepción')});

test('estáticos: solo /data/search.json y /data/meta.json se cachean; otros /data/ y rutas ajenas pasan de largo',async()=>{
  const env=entorno();
  for(const u of ['/data/search.json','/data/meta.json','/manifest.webmanifest'])assert.equal((await env.pide(ORIGIN+u)).responded,true,u);
  for(const u of ['/data/otro.json','/robots.txt','/rss.xml'])assert.equal((await env.pide(ORIGIN+u)).responded,false,u+' no se intercepta')});

test('estáticos: una respuesta no válida no machaca la copia buena',async()=>{
  const env=entorno(),url=ORIGIN+'/css/style.css';
  await env.pide(url);const buena=env.caches.get(nombreCache(env)).get(url);
  env.st.ok=false;await env.pide(url);
  assert.equal(env.caches.get(nombreCache(env)).get(url),buena)});
