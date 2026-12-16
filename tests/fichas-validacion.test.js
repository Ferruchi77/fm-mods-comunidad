// V3.17 · TST-03 · lib/fichas.js: carga de content/mods y validación («una ficha rota no se publica en silencio»), con carpeta temporal.
// Se monta el BX mínimo con las piezas reales (normalize de ficha.js, readDir de util.js) y se intercepta process.exit para ver cuándo aborta el build.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path');
const F=require('../public/js/ficha.js'),{readJson}=require('../lib/util.js'),fichas=require('../lib/fichas.js');
const RAIZ=process.cwd();
const OK={title:'Ficha buena',status:'publicado',date:'2026-12-01',download_url:'https://mods.example.com/x',description:'Descripción suficiente.',categories:['skins'],fm_versions:['FM27'],cover:'/img/x.webp'};

// Ejecuta lib/fichas.js dentro de una carpeta temporal con los mods y autores dados. Devuelve lo que salió por consola, el código de salida (si abortó) y el resultado.
const cargar=(mods,{autores={},env={},crudos={}}={})=>{
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm317-fichas-'));
  fs.mkdirSync(p.join(T,'content/mods'),{recursive:true});fs.mkdirSync(p.join(T,'content/autores'),{recursive:true});
  for(const [n,o] of Object.entries(mods))fs.writeFileSync(p.join(T,'content/mods',n+'.json'),JSON.stringify(o));
  for(const [n,o] of Object.entries(autores))fs.writeFileSync(p.join(T,'content/autores',n+'.json'),JSON.stringify(o));
  for(const [ruta,txt] of Object.entries(crudos))fs.writeFileSync(p.join(T,ruta),txt);
  const readDir=d=>fs.existsSync(d)?fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>({...readJson(p.join(d,f)),slug:f.slice(0,-5)})):[];
  const strictW=[],BX={CATS:{skins:{n:'Skins'},plugins:{n:'Plugins'}},D:'content/mods',fs,normalize:F.normalize,p,readDir,strictW};
  const out={warn:[],error:[],log:[],strictW,exit:null,res:null,lanzo:null};
  const orig={warn:console.warn,error:console.error,log:console.log,exit:process.exit,v:process.env.VALIDATE};
  const SALIDA=new Error('exit');
  try{process.chdir(T);
    console.warn=x=>out.warn.push(String(x));console.error=x=>out.error.push(String(x));console.log=x=>out.log.push(String(x));
    process.exit=c=>{out.exit=c;throw SALIDA};
    if(env.VALIDATE===undefined)delete process.env.VALIDATE;else process.env.VALIDATE=env.VALIDATE;
    try{out.res=fichas(BX)}catch(e){if(e!==SALIDA)out.lanzo=e}
  }finally{process.chdir(RAIZ);Object.assign(console,{warn:orig.warn,error:orig.error,log:orig.log});process.exit=orig.exit;
    if(orig.v===undefined)delete process.env.VALIDATE;else process.env.VALIDATE=orig.v;fs.rmSync(T,{recursive:true,force:true})}
  return out};
const errs=o=>o.error.filter(x=>x.startsWith('✖'));

test('una ficha correcta: se publica, sin errores ni avisos, y el build no aborta',()=>{
  const o=cargar({buena:OK});assert.equal(o.exit,null);assert.equal(o.lanzo,null);assert.deepEqual(o.error,[]);assert.deepEqual(o.warn,[]);
  assert.deepEqual(o.res.mods.map(m=>m.slug),['buena'])});

test('sin título: error con el slug y el build aborta con código 1 (no se publica en silencio)',()=>{
  const o=cargar({rota:{...OK,title:'   '}});assert.equal(o.exit,1);assert.deepEqual(errs(o),['✖ rota: falta el título']);assert.ok(o.error.some(x=>/1 error\(es\): la compilación se detiene/.test(x)))});

test('enlace de descarga: falta, vacío, sin protocolo, con otro protocolo o con espacios → error y aborta',()=>{
  for(const url of [undefined,'','  ','mods.example.com/x','ftp://mods.example.com/x','javascript:alert(1)','https://mods.example.com/con espacio']){
    const o=cargar({rota:{...OK,download_url:url}});assert.equal(o.exit,1,String(url));assert.match(errs(o)[0],/rota: el enlace de descarga falta o no empieza por http:\/\/ o https:\/\//,String(url))}});

test('enlace de descarga válido en http:// o HTTPS en mayúsculas: se acepta',()=>{
  for(const url of ['http://mods.example.com/x','HTTPS://MODS.EXAMPLE.COM/X']){const o=cargar({ok:{...OK,download_url:url}});assert.equal(o.exit,null,url);assert.deepEqual(errs(o),[])}});

test('varios errores: se listan todos (de cada ficha), se cuentan y aborta una sola vez',()=>{
  const o=cargar({a:{...OK,title:''},b:{...OK,download_url:'nada'},c:OK});
  assert.equal(o.exit,1);assert.equal(errs(o).length,2);assert.ok(o.error.some(x=>/2 error\(es\)/.test(x)));assert.ok(errs(o).some(x=>x.includes('a:'))&&errs(o).some(x=>x.includes('b:')))});

test('VALIDATE=warn: los errores se imprimen pero no abortan, y la ficha rota sigue en el resultado',()=>{
  const o=cargar({rota:{...OK,title:''}},{env:{VALIDATE:'warn'}});assert.equal(o.exit,null);assert.equal(errs(o).length,1);assert.deepEqual(o.res.mods.map(m=>m.slug),['rota'])});

test('VALIDATE con otro valor (p. ej. «0» o «») no relaja nada: sigue abortando',()=>{
  for(const v of ['0','','strict','WARN']){const o=cargar({rota:{...OK,title:''}},{env:{VALIDATE:v}});assert.equal(o.exit,1,'VALIDATE='+JSON.stringify(v))}});

test('un borrador roto no frena el build ni se valida: se avisa en el log y no se publica',()=>{
  const o=cargar({borrador:{title:'',status:'borrador'},buena:OK});assert.equal(o.exit,null);assert.deepEqual(errs(o),[]);
  assert.deepEqual(o.res.mods.map(m=>m.slug),['buena']);assert.ok(o.log.some(x=>/borrador: borrador, no se publica/.test(x)))});

test('avisos (no abortan): sin descripción, sin categoría, sin versión de FM, sin fecha y sin portada',()=>{
  const o=cargar({floja:{title:'Floja',status:'publicado',download_url:'https://mods.example.com/x'}});assert.equal(o.exit,null);
  for(const t of ['no tiene descripción','no tiene categoría','no tiene versión de FM','no tiene fecha de publicación','no tiene portada'])assert.ok(o.warn.some(x=>x.includes(t)),t);
  assert.ok(o.warn.every(x=>x.startsWith('⚠ floja: ')));assert.deepEqual(errs(o),[])});

test('categoría inexistente: avisa y la anota en strictW (la compilación STRICT falla por ella)',()=>{
  const o=cargar({a:{...OK,categories:['skins','no-existe','tampoco']}});assert.equal(o.exit,null);
  assert.ok(o.warn.some(x=>x.includes('la categoría «no-existe» no existe')));
  assert.deepEqual(o.strictW,['a: la categoría «no-existe» no existe','a: la categoría «tampoco» no existe']);
  assert.ok(!o.warn.some(x=>x.includes('«skins»')),'la que existe no avisa')});

test('download_urls: enlace sin http(s) o vacío avisa; enlace de una versión no marcada en la ficha avisa que no se mostrará',()=>{
  const o=cargar({a:{...OK,fm_versions:['FM27'],download_urls:[{version:'FM27',url:'https://ok.example.com/1'},{version:'FM27',url:'ftp://malo'},{version:'FM26',url:'https://ok.example.com/2'},null,{version:'FM27'}]}});
  assert.equal(o.exit,null);
  assert.equal(o.warn.filter(x=>/no empieza por http/.test(x)).length,3,'ftp, null y sin url');
  assert.equal(o.warn.filter(x=>/hay un enlace para FM26 pero esa versión no está marcada/.test(x)).length,1);
  assert.ok(!o.warn.some(x=>/hay un enlace para FM27/.test(x)),'el de FM27 marcada es correcto')});

test('download_urls que no es una lista se ignora sin romper',()=>{
  const o=cargar({a:{...OK,download_urls:'texto'}});assert.equal(o.exit,null);assert.deepEqual(o.error,[])});

test('el resultado va de más reciente a más antiguo; una ficha sin fecha queda al final',()=>{
  const o=cargar({a:{...OK,date:'2026-01-01'},b:{...OK,date:'2026-12-31'},c:{...OK,date:undefined},d:{...OK,date:'2026-06-15'}},{env:{VALIDATE:'warn'}});
  assert.deepEqual(o.res.mods.map(m=>m.slug),['b','d','a','c'])});

test('solo se leen los .json de content/mods; sin la carpeta de mods no hay fichas y no falla',()=>{
  const o=cargar({a:OK},{crudos:{'content/mods/LEEME.md':'# no soy una ficha','content/mods/notas.txt':'x'}});assert.deepEqual(o.res.mods.map(m=>m.slug),['a']);
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm317-sin-'));try{process.chdir(T);const r=fichas({CATS:{},D:'content/mods',fs,normalize:F.normalize,p,readDir:()=>[],strictW:[]});assert.deepEqual(r.mods,[])}finally{process.chdir(RAIZ);fs.rmSync(T,{recursive:true,force:true})}});

test('un JSON roto en content/mods aborta el build nombrando el archivo (no se ignora)',()=>{
  const o=cargar({a:OK},{crudos:{'content/mods/rota.json':'{"title": '}});assert.ok(o.lanzo,'debe fallar');assert.match(o.lanzo.message,/rota\.json/)});

test('AUTHORS: solo entran los de content/autores con nombre (recortado); url vacía si falta',()=>{
  const o=cargar({a:OK},{autores:{ana:{name:'  Ana  ',url:' https://ana.example.com '},sinnombre:{name:'   ',url:'https://x.example.com'},sinurl:{name:'Bea'}}});
  assert.deepEqual(o.res.AUTHORS,{ana:{name:'Ana',url:'https://ana.example.com'},sinurl:{name:'Bea',url:''}})});
