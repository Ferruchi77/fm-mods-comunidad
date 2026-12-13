// V3.8 · SEG-05 / SEG-06 / SEG-07 · Regresión: un borrador anónimo (estado «borrador», o el texto antiguo «🟡 Borrador / En revisión») NO
// puede crear autores, salir en /admin/meta.json o /data/search.json, entrar en el issue público de traducciones ni en el chequeo de enlaces.
// Cada prueba reproduce el hallazgo de la auditoría V3.6 y se escribió ANTES del arreglo.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),http=require('http'),cp=require('child_process');
const X=require('./_proyecto.js');
const BORR=['borrador','🟡 Borrador / En revisión'];      // valor estable y texto antiguo: los dos son borrador
const anon=(i,st,extra={})=>X.ficha({title:`Borrador anónimo ${i} SECRETO${i}`,status:st,description:`Texto secreto del borrador ${i} que nadie ha revisado todavía.`,
  authors:[{name:`Autor Anónimo ${i}`,url:`https://anon${i}.example.com/perfil`}],download_url:`https://anon${i}.example.com/descarga`,...extra});
const pub=()=>X.ficha({title:'Mod revisado',description:'Descripción revisada del mod publicado, con texto suficiente.',authors:[{name:'Autor Revisado'}]});

// ——— SEG-05 ———
test('SEG-05 · syncAuthors ignora los borradores: no crea content/autores/<slug>.json, ni sale en /admin/meta.json ni en /data/search.json',()=>{
  const T=X.crear({'borr-1':anon(1,BORR[0]),'borr-2':anon(2,BORR[1]),'publicado':pub()});
  try{
    // 1) el paso de «Sincronizar autores» del workflow
    let r=cp.spawnSync(process.execPath,['build.js','--authors-only'],{cwd:T,encoding:'utf8'});assert.equal(r.status,0,r.stderr+r.stdout);
    const a=fs.readdirSync(p.join(T,'content/autores'));
    assert.ok(a.includes('autor-revisado.json'),'la ficha publicada sí crea su autor');
    assert.ok(!a.some(f=>/anonimo/.test(f)),'ningún autor de un borrador: '+a.filter(f=>/anonimo/.test(f)));
    assert.ok(!/Anónimo/.test(r.stdout),'ni lo menciona en el registro: '+r.stdout);
    // 2) el build completo (con la sincronización por defecto) y los datos públicos
    const b=X.compilar(T);assert.equal(b.r.status,0,b.r.stderr);
    for(const f of ['admin/meta.json','data/search.json']){const t=fs.readFileSync(p.join(b.out,f),'utf8');assert.ok(!/Anónimo|anon\d\.example|SECRETO/.test(t),f+' filtra datos de un borrador')}
    assert.ok(!fs.readdirSync(p.join(T,'content/autores')).some(f=>/anonimo/.test(f)))
  }finally{X.limpiar(T)}});
test('SEG-05 · una ficha pasada a borrador deja de aportar autores nuevos, pero los autores ya creados no se borran',()=>{
  const T=X.crear({'b':anon(3,'borrador')},{'autor-existente':{name:'Autor Existente'}});
  try{const r=cp.spawnSync(process.execPath,['build.js','--authors-only'],{cwd:T,encoding:'utf8'});assert.equal(r.status,0,r.stderr);
    assert.match(r.stdout,/no hay autores nuevos/);assert.ok(fs.existsSync(p.join(T,'content/autores/autor-existente.json')))}finally{X.limpiar(T)}});

// ——— SEG-06 ———
const tr=(cwd,args,env)=>cp.spawnSync(process.execPath,[p.resolve(__dirname,'../scripts/translate.js'),...args],{cwd,env:{...process.env,...env},encoding:'utf8'});
const mkTr=mods=>{const d=fs.mkdtempSync(p.join(os.tmpdir(),'fm38t-')),m=p.join(d,'mods');fs.mkdirSync(m);
  for(const [n,o] of Object.entries(mods))fs.writeFileSync(p.join(m,n+'.json'),JSON.stringify(o));return{d,m,f:p.join(d,'tr.json'),env:{MODS_DIR:m,TR_FILE:p.join(d,'tr.json')}}};
test('SEG-06 · el texto de un borrador no entra en el informe/issue público de traducciones ni cuenta como pendiente',()=>{
  const t=mkTr({pub:pub(),b1:anon(1,BORR[0],{card_text:'Tarjeta SECRETO1',instructions:'Instrucciones SECRETO1',updates:[{version:'1',note:'Nota SECRETO1'}]}),b2:anon(2,BORR[1])});
  try{const r=tr(t.d,['--check','--report'],t.env);assert.equal(r.status,0,r.stderr);
    const md=fs.readFileSync(p.join(t.d,'trad-report.md'),'utf8'),js=JSON.parse(fs.readFileSync(p.join(t.d,'trad-report.json'),'utf8'));
    assert.ok(!/SECRETO/.test(r.stdout+md+JSON.stringify(js)),'filtra texto de un borrador:\n'+md);
    assert.match(md,/Mod revisado/,'el texto publicado sí está pendiente');
    const solo=mkTr({b1:anon(1,BORR[0])});const r2=tr(solo.d,['--check','--report'],solo.env);
    assert.match(r2.stdout,/Textos: 0 /,'un borrador no aporta ningún texto');assert.equal(JSON.parse(fs.readFileSync(p.join(solo.d,'trad-report.json'),'utf8')).total,0);
    assert.equal(fs.readFileSync(p.join(solo.d,'trad-report.md'),'utf8'),'','sin pendientes el issue se cierra (informe vacío)')
  }finally{fs.rmSync(t.d,{recursive:true,force:true})}});
test('SEG-06 · no entra en el trabajo de traducción: --import ignora el hash de un borrador, y guardar no borra traducciones ya hechas de una ficha pasada a borrador',()=>{
  const sha=require('crypto').createHash('sha1'),h=x=>require('crypto').createHash('sha1').update(String(x).trim(),'utf8').digest('hex').slice(0,12);
  const b=anon(1,'borrador'),t=mkTr({b1:b,pub:pub()});
  try{const full={en:'a',ca:'b',fr:'c',pt:'d',it:'e'};
    fs.writeFileSync(t.f,JSON.stringify({[h(b.title)]:full}));
    const inc=p.join(t.d,'nuevas.json');fs.writeFileSync(inc,JSON.stringify({[h(b.description)]:full}));
    let r=tr(t.d,['--import',inc],t.env);assert.equal(r.status,0,r.stderr);assert.match(r.stdout+r.stderr,/no corresponde a ningún texto actual/,'texto de borrador = fuera del trabajo de traducción');
    const c=JSON.parse(fs.readFileSync(t.f,'utf8'));assert.ok(!(h(b.description) in c));
    assert.ok(h(b.title) in c,'la traducción ya hecha del título (ficha pasada a borrador) se conserva al guardar')}finally{fs.rmSync(t.d,{recursive:true,force:true})}});

// ——— SEG-07 ———
const servidor=async()=>{const vistos=[],srv=http.createServer((q,s)=>{vistos.push(q.url);s.statusCode=q.url==='/rota'?404:200;s.end('x')});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));return{srv,vistos,base:'http://127.0.0.1:'+srv.address().port}};
test('SEG-07 · el chequeo de enlaces no hace ninguna petición por las URLs de un borrador (descarga, portada ni capturas) ni las lista en el informe',async()=>{
  const {srv,vistos,base}=await servidor(),d=fs.mkdtempSync(p.join(os.tmpdir(),'fm38l-')),m=p.join(d,'mods');fs.mkdirSync(m);
  const w=(n,o)=>fs.writeFileSync(p.join(m,n+'.json'),JSON.stringify(o));
  w('pub',{title:'P',status:'🟢 Publicado',download_url:base+'/pub'});
  w('pub-estable',{title:'PE',status:'publicado',download_url:base+'/pub-estable',cover:base+'/cover-pub.png'});
  w('b1',{title:'B1',status:BORR[0],download_url:base+'/borr-descarga',cover:base+'/borr-portada.png',screenshots:[base+'/borr-captura.png']});
  w('b2',{title:'B2',status:BORR[1],download_url:base+'/borr-descarga-2'});
  w('sinestado',{title:'S',download_url:base+'/sin-estado'});
  try{await new Promise((res,rej)=>cp.execFile(process.execPath,[p.resolve(__dirname,'../scripts/check-links.js')],{cwd:d,env:{...process.env,MODS_DIR:m,STATE_FILE:p.join(d,'state.json'),AUTO_MARK:'1'}},e=>e?rej(e):res()));
    assert.ok(!vistos.some(u=>/borr/.test(u)),'peticiones por un borrador: '+vistos.filter(u=>/borr/.test(u)));
    assert.deepEqual(vistos.filter(u=>!/cover/.test(u)).sort(),['/pub','/pub-estable','/sin-estado'],'lo que no es borrador se sigue comprobando igual que antes');
    const j=JSON.parse(fs.readFileSync(p.join(d,'link-report.json'),'utf8'));assert.equal(j.total,3);
    assert.ok(!/borr|b1|b2/.test(fs.readFileSync(p.join(d,'link-report.md'),'utf8')+JSON.stringify(j)))
  }finally{srv.close();fs.rmSync(d,{recursive:true,force:true})}});

const {check}=require('../scripts/check-links.js');
// fetch simulado con cabeceras: cada paso es [status, location?]; guarda las llamadas
const cadena=(...pasos)=>{const calls=[];const f=async(url,o)=>{calls.push({url,...o});const [status,loc]=pasos[Math.min(calls.length-1,pasos.length-1)];
  return{status,headers:{get:k=>/^location$/i.test(k)&&loc?loc:null},body:{cancel:async()=>{}}}};f.calls=calls;return f};
const ir=async(u,...pasos)=>{const f=cadena(...pasos);return{r:await check(u,{fetchImpl:f,retryDelay:0}),f}};
test('SEG-07 · las redirecciones se siguen a mano (redirect:manual), con la política y el resultado de siempre',async()=>{
  const {r,f}=await ir('https://a.example.com/x',[301,'https://cdn.example.org/f'],[302,'/otra'],[200]);
  assert.equal(r.s,'ok');assert.equal(f.calls.length,3);assert.ok(f.calls.every(c=>c.redirect==='manual'&&c.method==='GET'));
  assert.deepEqual(f.calls.map(c=>c.url),['https://a.example.com/x','https://cdn.example.org/f','https://cdn.example.org/otra'],'la ruta relativa se resuelve contra la URL actual');
  assert.equal((await ir('https://a.example.com/x',[308,'https://b.example.org/y'],[404])).r.s,'broken','un 404 al final de la cadena sigue siendo roto');
  assert.equal((await ir('https://a.example.com/x',[301])).r.s,'ok','3xx sin Location: como antes, no es un error')});
test('SEG-07 · tope de saltos: una cadena o bucle de redirecciones se corta (dudoso, no roto) en 5 saltos',async()=>{
  const {r,f}=await ir('https://a.example.com/x',[302,'https://a.example.com/x']);
  assert.equal(r.s,'unsure');assert.match(r.d,/redirecciones/);assert.ok(f.calls.length<=6,'peticiones: '+f.calls.length);
  const {r:r2,f:f2}=await ir('https://a.example.com/x',[302,'https://a.example.com/1'],[302,'https://a.example.com/2'],[302,'https://a.example.com/3'],[302,'https://a.example.com/4'],[302,'https://a.example.com/5'],[200]);
  assert.equal(r2.s,'ok');assert.equal(f2.calls.length,6,'5 saltos sí se siguen')});
test('SEG-07 · una redirección solo se sigue si va a https y a un host público; si no, NO se hace la petición',async()=>{
  const malos=['http://cdn.example.org/f','ftp://cdn.example.org/f','file:///etc/passwd','https://localhost/x','https://127.0.0.1/x','https://127.1/x','https://0.0.0.0/x','https://10.0.0.5/x','https://172.16.0.1/x','https://192.168.1.10/x',
    'https://169.254.169.254/latest/meta-data/','https://100.64.0.1/x','https://8.8.8.8/x','https://[::1]/x','https://[fe80::1]/x','https://[::ffff:127.0.0.1]/x','https://intranet/x','https://servidor.local/x','https://db.internal/x','https://x.localhost/x','https://user:pw@cdn.example.org/x'];
  for(const loc of malos){const {r,f}=await ir('https://a.example.com/x',[302,loc],[200]);
    assert.equal(f.calls.length,1,`se siguió a ${loc}`);assert.equal(r.s,'unsure',loc);assert.match(r.d,/redirecci[oó]n/i,loc)}});
