// V3.17 · TST-03 · scripts/sync-autores.js sobre una carpeta temporal (solo content/mods y content/autores, sin copiar el proyecto).
// Completa sync-autores.test.js (que prueba el camino feliz) con las ramas de decisión: duplicados, enlaces distintos, borradores, formatos antiguos, colisiones de slug y JSON roto.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path');
const {syncAuthors}=require('../scripts/sync-autores.js');
const RAIZ=process.cwd();

// Ejecuta syncAuthors dentro de T (las rutas del script son relativas a la carpeta de trabajo) y recoge lo que escribe en consola.
const sandbox=(mods={},autores={},{crudos={}}={})=>{
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm317-sync-'));
  fs.mkdirSync(p.join(T,'content/mods'),{recursive:true});
  if(autores!==null)fs.mkdirSync(p.join(T,'content/autores'),{recursive:true});
  for(const [n,o] of Object.entries(mods))fs.writeFileSync(p.join(T,'content/mods',n+'.json'),JSON.stringify(o));
  for(const [n,o] of Object.entries(autores||{}))fs.writeFileSync(p.join(T,'content/autores',n+'.json'),JSON.stringify(o));
  for(const [ruta,txt] of Object.entries(crudos)){fs.mkdirSync(p.dirname(p.join(T,ruta)),{recursive:true});fs.writeFileSync(p.join(T,ruta),txt)}
  const out={warn:[],log:[]},w=console.warn,l=console.log;
  const ejecutar=()=>{process.chdir(T);console.warn=x=>out.warn.push(String(x));console.log=x=>out.log.push(String(x));
    try{out.n=syncAuthors()}finally{process.chdir(RAIZ);console.warn=w;console.log=l}return out};
  const lee=n=>JSON.parse(fs.readFileSync(p.join(T,'content/autores',n+'.json'),'utf8'));
  const ficheros=()=>fs.existsSync(p.join(T,'content/autores'))?fs.readdirSync(p.join(T,'content/autores')).sort():null;
  return{T,ejecutar,lee,ficheros,limpiar:()=>fs.rmSync(T,{recursive:true,force:true})}};
const con=async(s,f)=>{try{return await f(s)}finally{s.limpiar()}};

test('sin content/autores y sin mods: devuelve 0, no crea nada y no falla',()=>{
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm317-vacio-'));
  try{process.chdir(T);const n=syncAuthors();process.chdir(RAIZ);assert.equal(n,0);assert.deepEqual(fs.readdirSync(T),[])}finally{process.chdir(RAIZ);fs.rmSync(T,{recursive:true,force:true})}});

test('crea el autor con la carpeta content/autores que no existía, y el fichero sale con salto de línea final',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Ana',url:'https://ana.example.com'}]}},null),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);
    const txt=fs.readFileSync(p.join(s.T,'content/autores/ana.json'),'utf8');
    assert.ok(txt.endsWith('}\n'));assert.deepEqual(JSON.parse(txt),{name:'Ana',url:'https://ana.example.com'});
    assert.ok(r.log.some(x=>/autor nuevo: Ana/.test(x)))}));

test('autor sin enlace: el JSON solo lleva name (no escribe url vacía)',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Sin Enlace'}]}}),s=>{s.ejecutar();assert.deepEqual(s.lee('sin-enlace'),{name:'Sin Enlace'})}));

test('el nombre se compara sin mayúsculas, acentos ni espacios repetidos: un autor ya existente no se duplica ni avisa si el enlace coincide',()=>
  con(sandbox({a:{title:'A',authors:[{name:'  JOSÉ   Pérez ',url:'https://x.example.com/'}]}},{'jose-perez':{name:'jose perez',url:'https://x.example.com/'}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,0);assert.deepEqual(s.ficheros(),['jose-perez.json']);assert.deepEqual(r.warn,[])}));

test('autor existente con OTRO enlace: avisa de que no se crea duplicado y no toca nada',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Ana',url:'https://nuevo.example.com'}]}},{ana:{name:'Ana',url:'https://viejo.example.com'}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,0);assert.deepEqual(s.ficheros(),['ana.json']);
    assert.equal(r.warn.length,1);assert.match(r.warn[0],/ya existe en Autores con otro enlace/);assert.match(r.warn[0],/viejo\.example\.com/);
    assert.deepEqual(s.lee('ana'),{name:'Ana',url:'https://viejo.example.com'})}));

test('autor existente sin enlace y el mod sí lo trae: no hay aviso (no hay conflicto) ni duplicado',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Ana',url:'https://ana.example.com'}]}},{ana:{name:'Ana'}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,0);assert.deepEqual(r.warn,[])}));

test('el mismo autor en dos mods: se crea una sola vez; si el primero no tenía enlace se queda con el del segundo',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Luis'}]},b:{title:'B',authors:[{name:'luis',url:'https://luis.example.com'}]}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);assert.deepEqual(s.lee('luis'),{name:'Luis',url:'https://luis.example.com'});assert.deepEqual(r.warn,[])}));

test('el mismo autor con enlaces distintos en dos mods: avisa y gana el del primer mod por orden de nombre de archivo',()=>
  con(sandbox({b:{title:'B',authors:[{name:'Eva',url:'https://segundo.example.com'}]},a:{title:'A',authors:[{name:'Eva',url:'https://primero.example.com'}]}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);assert.equal(s.lee('eva').url,'https://primero.example.com');
    assert.equal(r.warn.length,1);assert.match(r.warn[0],/enlaces distintos en a\.json y b\.json/)}));

test('mismo autor con el mismo enlace escrito distinto (mayúsculas): no se considera conflicto',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Eva',url:'https://E.example.com'}]},b:{title:'B',authors:[{name:'Eva',url:'https://e.example.com'}]}}),s=>{
    assert.deepEqual(s.ejecutar().warn,[])}));

test('un borrador (valor estable o texto antiguo con emoji) NO crea autores; lo publicado sí',()=>
  con(sandbox({a:{title:'A',status:'borrador',authors:[{name:'Anónimo'}]},b:{title:'B',status:'🟡 Borrador / En revisión',authors:[{name:'Otro Anónimo'}]},c:{title:'C',status:'publicado',authors:[{name:'Real'}]},d:{title:'D',status:'pendiente',authors:[{name:'Pendiente'}]}}),s=>{
    const r=s.ejecutar();assert.deepEqual(s.ficheros().filter(f=>/anonimo|otro/.test(f)),[]);assert.ok(s.ficheros().includes('real.json'));
    assert.ok(s.ficheros().includes('pendiente.json'),'«pendiente» es un mod visible: sí crea autor (solo el borrador se excluye)');assert.equal(r.n,2)}));

test('autores con «ref» (ya vienen de la lista), nulos y vacíos se ignoran; los textos sueltos se aceptan como nombre',()=>
  con(sandbox({a:{title:'A',authors:[{ref:'ana',name:'Ana'},null,{name:'   '},{url:'https://sin-nombre.example.com'},'Texto Suelto']}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);assert.deepEqual(s.ficheros(),['texto-suelto.json'])}));

test('fichas antiguas: sin «authors» se usa author + author_url; con «authors» vacío también; sin ninguno no hace nada',()=>
  con(sandbox({a:{title:'A',author:'Vieja Guardia',author_url:'https://vg.example.com'},b:{title:'B',authors:[],author:'Otra Vieja'},c:{title:'C'}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,2);assert.deepEqual(s.lee('vieja-guardia'),{name:'Vieja Guardia',url:'https://vg.example.com'});assert.deepEqual(s.lee('otra-vieja'),{name:'Otra Vieja'})}));

test('«authors» como un solo objeto (no lista) también se acepta',()=>
  con(sandbox({a:{title:'A',authors:{name:'Solo Uno',url:'https://s.example.com'}}}),s=>{assert.equal(s.ejecutar().n,1);assert.equal(s.lee('solo-uno').name,'Solo Uno')}));

test('enlace que no empieza por http(s): avisa pero crea igualmente el autor con el enlace tal cual',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Mal Enlace',url:'www.malo.example.com'}]}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);assert.ok(r.warn.some(x=>/no empieza por https:\/\//.test(x)));assert.equal(s.lee('mal-enlace').url,'www.malo.example.com')}));

test('colisión de slug: dos autores distintos que dan el mismo slug se quedan con -2, -3…',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Ana'}]},b:{title:'B',authors:[{name:'ANA!'},{name:'Ána?'}]}},{ana:{name:'Otra Persona'}}),s=>{
    const r=s.ejecutar();
    assert.ok(r.n>=1);const f=s.ficheros();assert.ok(f.includes('ana.json'));assert.ok(f.includes('ana-2.json'),f.join());
    assert.equal(s.lee('ana').name,'Otra Persona','el existente no se pisa')}));

test('nombre sin letras ni números (slug vacío): usa un slug «autor-xxxxxx» estable derivado del nombre',()=>
  con(sandbox({a:{title:'A',authors:[{name:'★★★'}]}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);const f=s.ficheros();assert.equal(f.length,1);assert.match(f[0],/^autor-[0-9a-f]{6}\.json$/);
    const otra=sandbox({a:{title:'A',authors:[{name:'★★★'}]}});try{otra.ejecutar();assert.deepEqual(otra.ficheros(),f,'mismo nombre → mismo slug')}finally{otra.limpiar()}}));

test('JSON roto en content/autores: avisa con el nombre del archivo y sigue; JSON roto en un mod se salta sin parar',()=>
  con(sandbox({buena:{title:'B',authors:[{name:'Valida'}]}},{},{crudos:{'content/autores/rota.json':'{no es json','content/mods/rota.json':'{tampoco'}}),s=>{
    const r=s.ejecutar();assert.equal(r.n,1);assert.ok(r.warn.some(x=>/autores\/rota\.json: JSON inválido/.test(x)));assert.ok(s.ficheros().includes('valida.json'))}));

test('el slug de un autor roto cuenta como ocupado (no se sobrescribe su archivo)',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Rota'}]}},{},{crudos:{'content/autores/rota.json':'{no es json'}}),s=>{
    s.ejecutar();assert.equal(fs.readFileSync(p.join(s.T,'content/autores/rota.json'),'utf8'),'{no es json');assert.ok(s.ficheros().includes('rota-2.json'))}));

test('idempotente: una segunda ejecución no crea ni avisa de nada',()=>
  con(sandbox({a:{title:'A',authors:[{name:'Ana',url:'https://ana.example.com'},{name:'Bea'}]}}),s=>{
    assert.equal(s.ejecutar().n,2);const r=s.ejecutar();assert.equal(r.n,0);assert.deepEqual(r.warn,[])}));
