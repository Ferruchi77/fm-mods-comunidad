// V3.14 · COD-09 · El build NO escribe en content/: los autores nuevos los crea scripts/sync-autores.js.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),cp=require('child_process'),X=require('./_proyecto.js');
const snap=T=>X.walk(p.join(T,'content')).map(f=>f+':'+fs.statSync(f).size).sort().join('|');
test('COD-09 · build.js (con y sin SYNC_AUTHORS) no crea ni cambia nada en content/',()=>{
  const T=X.crear({'nuevo':X.ficha({authors:[{name:'Autora Nueva',url:'https://autora.example.com'}]})});
  try{const antes=snap(T);
    for(const env of [{},{SYNC_AUTHORS:'1'}]){const b=X.compilar(T,env);assert.equal(b.r.status,0,b.r.stderr);assert.equal(snap(T),antes)}
    assert.ok(!fs.existsSync(p.join(T,'content/autores/autora-nueva.json')))}finally{X.limpiar(T)}});
test('COD-09 · scripts/sync-autores.js crea el autor nuevo; una segunda pasada no cambia nada',()=>{
  const T=X.crear({'nuevo':X.ficha({authors:[{name:'Autora Nueva',url:'https://autora.example.com'}]})});
  try{const run=()=>cp.spawnSync(process.execPath,['scripts/sync-autores.js'],{cwd:T,encoding:'utf8'});
    let r=run();assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/autor nuevo: Autora Nueva/);
    assert.deepEqual(JSON.parse(fs.readFileSync(p.join(T,'content/autores/autora-nueva.json'),'utf8')),{name:'Autora Nueva',url:'https://autora.example.com'});
    const s=snap(T);r=run();assert.match(r.stdout,/no hay autores nuevos/);assert.equal(snap(T),s)}finally{X.limpiar(T)}});
