// V3.14 · COD-13 · fmpaths y fmlinks salen de la misma fábrica perVersionControl(). Sin jsdom: se carga widgets.js en un contexto simulado del panel.
const test=require('node:test'),assert=require('node:assert/strict'),vm=require('vm'),fs=require('fs');
const load=()=>{const reg={},win={CMS:{registerWidget:(n,c,p)=>{reg[n]={c,p}}},h:(tag,props,...kids)=>({tag,props,kids}),createClass:d=>d,setInterval:()=>1,clearInterval(){},console:{warn(){},log(){}}};
  win.window=win;vm.runInNewContext(fs.readFileSync('public/js/widgets.js','utf8'),win);return reg};
const inst=(def,props)=>Object.assign(Object.create(def),{props,forceUpdate(){}});
const entry=v=>({get:()=>({get:()=>({toJS:()=>v})})});
const texts=n=>JSON.stringify(n);
test('COD-13 · fmpaths y fmlinks se registran y comparten fábrica (una sola definición de versions/set/render)',()=>{
  const reg=load();assert.ok(reg.fmpaths&&reg.fmlinks);
  const s=fs.readFileSync('public/js/widgets.js','utf8');assert.equal((s.match(/setInterval\(/g)||[]).length,1);assert.equal((s.match(/perVersionControl\(/g)||[]).length,2)});
test('COD-13 · con menos de 2 versiones muestra el aviso propio de cada campo',()=>{
  const reg=load(),mk=w=>texts(inst(reg[w].c,{getEntry:()=>entry(['FM27']),forID:'x'}).render());
  assert.match(mk('fmpaths'),/ruta distinta/);assert.match(mk('fmlinks'),/enlace de descarga distinto/)});
test('COD-13 · set(): fmpaths guarda el valor tal cual y fmlinks lo recorta; ordena por versión y vacío = quitar',()=>{
  const reg=load(),all=['FM24','FM26','FM27'];
  for(const [w,f,val,exp] of [['fmpaths','path',' C:\\x ',' C:\\x '],['fmlinks','url',' https://a.es ','https://a.es']]){
    const out=[],o=inst(reg[w].c,{value:{toJS:()=>[{version:'FM27',[f]:'z'}]},onChange:v=>out.push(v)});
    o.set('FM24',val,all);assert.equal(JSON.stringify(out[0]),JSON.stringify([{version:'FM24',[f]:exp},{version:'FM27',[f]:'z'}]));
    o.set('FM27','  ',all);assert.equal(JSON.stringify(out[1]),'[]')}});
