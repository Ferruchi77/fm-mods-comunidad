// V3.8 · SEG-03 · Regresión: un título, descripción o autor con «</script>» NO puede salirse del bloque JSON-LD y ejecutar código.
// (Auditoría V3.6: reproducido con jsdom, PWNED_*=1.) Una ficha de prueba con la carga en título, descripción y autor se compila y se
// comprueba, página por página, que el HTML fuera de los bloques JSON-LD no contiene nada de la carga y que cada bloque sigue siendo JSON válido.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const X=require('./_proyecto.js');
const PAY={title:'Pwn</script><script>window.PWNED_T=1</script>',desc:'Desc </script><script>window.PWNED_D=1</script> fin <!-- x',author:'Aut</script><script>window.PWNED_A=1</script>'};
// un <script> real cuyo contenido (hasta su primera «</script>») lleva la carga; el texto escapado con esc() en el cuerpo (&lt;script&gt;…) no cuenta
const SCRIPT_CON_CARGA=/<script\b[^>]*>(?:(?!<\/script>)[\s\S])*?PWNED_/;
const BLOQUE=/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;   // lo que cierra el navegador: la PRIMERA «</script>»

let T,out,paginas;
test.before(()=>{
  // el autor va en la colección «Autores» (solo esos tienen página /autor/<slug>/) y la ficha lo referencia; así se prueban las 5 plantillas
  T=X.crear({'seg03-prueba':X.ficha({title:PAY.title,description:PAY.desc,card_text:'texto',authors:[{ref:'aut-pwn'}]})},{'aut-pwn':{name:PAY.author,url:'https://autor.example.com/perfil'}});
  const b=X.compilar(T,{SYNC_AUTHORS:'0'});assert.equal(b.r.status,0,b.r.stderr+b.r.stdout);out=b.out;
  paginas=X.walk(out).filter(f=>f.endsWith('.html'))});
test.after(()=>X.limpiar(T));

test('SEG-03 · ninguna página tiene código inyectado fuera de los bloques JSON-LD',()=>{
  assert.ok(paginas.length>100);let conLd=0;
  for(const f of paginas){const h=fs.readFileSync(f,'utf8');if(!h.includes('application/ld+json'))continue;conLd++;
    const fuera=h.replace(BLOQUE,'');
    assert.ok(!SCRIPT_CON_CARGA.test(fuera),`${p.relative(out,f)}: la carga se sale del bloque JSON-LD y queda dentro de un <script>`);
    assert.ok(!/<script>window\.PWNED/.test(h),`${p.relative(out,f)}: <script> inyectado`)}
  assert.ok(conLd>20,'hay muchas páginas con JSON-LD')});
test('SEG-03 · cada bloque JSON-LD sigue siendo JSON válido y conserva el texto original (solo cambia cómo se escribe «<»)',()=>{
  const f=p.join(out,'mod/seg03-prueba/index.html'),h=fs.readFileSync(f,'utf8');const bl=[...h.matchAll(BLOQUE)].map(m=>m[1]);
  assert.ok(bl.length>=1);const ld=bl.map(x=>JSON.parse(x)).flat().find(x=>x['@type']==='SoftwareApplication');
  assert.equal(ld.name,PAY.title);assert.ok(ld.description.includes('</script>'));assert.equal(ld.author[0].name,PAY.author);
  for(const b of bl){assert.ok(!b.includes('<'),'ningún «<» en crudo dentro del bloque');assert.ok(!/[\u2028\u2029]/.test(b))}
  assert.match(bl.join(''),/\\u003c\/script>/)});
test('SEG-03 · las 5 plantillas con JSON-LD (portada, ficha, autor, categoría y la propia ficha) salen escapadas',()=>{
  const rel=f=>p.relative(out,f).replace(/\\/g,'/'),con=n=>paginas.filter(f=>rel(f)===n);
  const aut=paginas.filter(f=>/^autor\/[^/]+\/index\.html$/.test(rel(f))&&/Aut\\u003c\/script>/.test(fs.readFileSync(f,'utf8')));
  assert.equal(con('index.html').length,1);assert.equal(con('mods/index.html').length,1);assert.equal(con('mod/seg03-prueba/index.html').length,1);
  assert.equal(aut.length,1,'la página del autor con la carga lleva el JSON-LD escapado');
  const cat=paginas.filter(f=>/^categoria\/[^/]+\/index\.html$/.test(rel(f)));assert.ok(cat.length>0);
  for(const f of [...con('index.html'),...con('mods/index.html'),...con('mod/seg03-prueba/index.html'),...aut,...cat])
    for(const m of fs.readFileSync(f,'utf8').matchAll(BLOQUE))assert.doesNotThrow(()=>JSON.parse(m[1]),rel(f))});
test('SEG-03 · con jsdom (si está instalado) la página de la ficha no ejecuta nada',async t=>{
  let JSDOM,VirtualConsole;try{({JSDOM,VirtualConsole}=require('jsdom'))}catch{return t.skip('jsdom no instalado')}
  // consola virtual sin salida: los scripts de la página pueden quejarse de cosas del navegador que jsdom no tiene; aquí solo importa si se ejecuta la carga
  const f=p.join(out,'mod/seg03-prueba/index.html'),dom=new JSDOM(fs.readFileSync(f,'utf8'),{runScripts:'dangerously',virtualConsole:new VirtualConsole(),url:'https://fm-mods-comunidad.netlify.app/mod/seg03-prueba/'});
  await new Promise(r=>setTimeout(r,200));
  for(const k of ['PWNED_T','PWNED_D','PWNED_A'])assert.equal(dom.window[k],undefined,k+' no debe existir');dom.window.close()});
test('SEG-03 · ldJson() (helper único): escapa «<», U+2028 y U+2029 y el resultado se parsea igual',()=>{
  const src=fs.readFileSync('lib/layout.js','utf8');assert.match(src,/ldJson/,'lib/layout.js define y usa ldJson()');
  assert.ok(!/<script type="application\/ld\+json">\$\{JSON\.stringify\(ld\)\}/.test(src),'ya no se serializa el JSON-LD con JSON.stringify a pelo');
  const m=src.match(/const ldJson=[^\n]*/);assert.ok(m,'const ldJson=…');const ldJson=new Function(m[0]+';return ldJson')();
  const o={a:'</script><!--',b:'x\u2028y\u2029z',c:['<b>']},s=ldJson(o);
  assert.ok(!s.includes('<')&&!/[\u2028\u2029]/.test(s));assert.deepEqual(JSON.parse(s),o);assert.equal(ldJson(undefined),undefined)});
