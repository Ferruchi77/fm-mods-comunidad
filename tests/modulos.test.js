// V3.14 · COD-06 · Grafo de módulos de lib/: cada uno declara needs/needsRx/late/provides y el orden de carga los cumple.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const O=require('../lib/orden.js'),ALL=[...O.BASE,...O.PAGINAS,...O.FINAL],mod=n=>require('../lib/'+n+'.js'),src=n=>fs.readFileSync(`lib/${n}.js`,'utf8');
const names=m=>m?m[1].split(',').map(x=>x.trim()).filter(Boolean):[];
test('COD-06 · todos los módulos de lib/ con la forma (BX,RX) están en el orden, y solo ellos',()=>{
  const ap=fs.readdirSync('lib').filter(f=>f.endsWith('.js')).map(f=>f.slice(0,-3)).filter(n=>typeof mod(n)==='function'&&n!=='estado').sort();
  assert.deepEqual([...ALL].sort(),ap)});
test('COD-06 · lo declarado coincide con el código: needs = const {…}=BX, needsRx = const {…}=RX, provides = return {…}',()=>{
  for(const n of ALL){const m=mod(n),s=src(n);
    assert.deepEqual(m.needs,names(s.match(/^const \{([^}]*)\}=BX;$/m)),n+': needs');
    assert.deepEqual(m.needsRx||[],names(s.match(/^const \{([^}]*)\}=RX;$/m)),n+': needsRx');
    assert.deepEqual(m.provides,names(s.match(/^return \{([^}]*)\};$/m)),n+': provides');
    const late=[...new Set([...s.matchAll(/\bBX\.([A-Za-z_]\w*)/g)].map(x=>x[1]))].filter(x=>!m.needs.includes(x)).sort();
    assert.deepEqual([...(m.late||[])].sort(),late,n+': late')}});
test('COD-06 · en el orden de carga, cada módulo solo necesita lo que ya existe y nadie crea dos veces lo mismo',()=>{
  const BX=new Set(O.INICIAL),dueño={};for(const k of O.INICIAL)dueño[k]='inicio';
  for(const n of O.BASE){const m=mod(n);for(const k of m.needs)assert.ok(BX.has(k),`${n} necesita «${k}» antes de que exista`);
    for(const k of m.provides){assert.ok(!(k in dueño),`${n} vuelve a crear «${k}» (ya lo creó ${dueño[k]})`);dueño[k]=n;BX.add(k)}}
  const RX=new Set(O.RX_INICIAL);
  for(const n of [...O.PAGINAS,...O.FINAL]){const m=mod(n);
    for(const k of m.needs)assert.ok(BX.has(k),`${n} necesita «${k}» de BX y no existe`);
    for(const k of m.needsRx||[])assert.ok(RX.has(k),`${n} necesita «${k}» de RX y ninguna página anterior lo crea`);
    for(const k of m.provides){assert.ok(!RX.has(k),`${n} vuelve a crear «${k}» en RX`);RX.add(k)}}
  for(const n of ALL)for(const k of mod(n).late||[])assert.ok(BX.has(k)||O.EN_EJECUCION.includes(k),`${n} lee «${k}» de BX y nadie lo crea`)});
test('COD-06 · build.js comprueba el grafo al cargar: un módulo que pide algo inexistente falla con su nombre',()=>{
  const b=fs.readFileSync('build.js','utf8');assert.match(b,/necesita «/);assert.match(b,/declara provides/)});
