const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const P=require('../public/admin/panel.js');
const d={mods:[{slug:'a',title:'Atmósfera',status:'publicado',categories:['skins'],fm_versions:['FM27']},
  {slug:'b',title:'Pendiente Kit',status:'borrador',categories:['borrada'],fm_versions:['FM26']}],categorias:[{slug:'skins',name:'Skins'},{slug:'vacia',name:'Vacía'}]};
test('panel: busca sin acentos y combina filtros',()=>{
  assert.deepEqual(P.filtrar(d.mods,{q:'atmosfera'}).map(m=>m.slug),['a']);
  assert.deepEqual(P.filtrar(d.mods,{estado:'borrador',version:'FM26'}).map(m=>m.slug),['b']);
  assert.equal(P.filtrar(d.mods,{estado:'borrador',cat:'skins'}).length,0)});
test('panel: cuenta usos de cada categoría y detecta referencias rotas',()=>{
  const u=P.usos(d.mods,d.categorias,'categories');
  assert.deepEqual(u.filas.map(x=>x.n),[1,0]);assert.deepEqual(u.rotas,['borrada'])});
test('panel: la etiqueta de estado sale del final del resumen, no del título',()=>{
  assert.match(fs.readFileSync('public/admin/ui.js','utf8'),/split\(' · '\)\.pop\(\)/)});
test('panel: las tres pantallas cargan el tema y estadísticas tiene buscador y pestañas por teclado',()=>{
  for(const f of ['index','panel','estadisticas'])assert.match(fs.readFileSync(`public/admin/${f}.html`,'utf8'),/src="\/admin\/tema\.js"/,f);
  const h=fs.readFileSync('public/admin/estadisticas.html','utf8');for(const re of [/type="search"/,/ArrowRight/,/role="tabpanel"/])assert.match(h,re)});
