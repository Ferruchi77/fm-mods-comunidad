const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),TR=require('./_trad.js');
const L=['es','en','ca','fr','pt','it'];
// V2.8 · una traducción que falta, está vacía, no casa o no se puede leer es un texto PENDIENTE: se avisa (t.diagnostic) y build.js usa el español; nunca falla.
// Lo único estricto aquí: es.json (idioma de origen) completo y que no sobren claves en los demás idiomas.
const loadErr=[],D=Object.fromEntries(L.map(l=>{try{const j=JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'));if(!j||typeof j!=='object'||Array.isArray(j))throw new Error('formato no válido');return [l,j]}catch(e){loadErr.push(`locales/${l}.json: ${e.message}`);return [l,{}]}}));
const vars=t=>[...String(t).matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
const aviso=(t,txt,lista)=>{if(lista.length)t.diagnostic(`AVISO: ${txt}: ${lista.slice(0,8).join(', ')}${lista.length>8?`, … (${lista.length})`:''}`)};
test('es.json (idioma de origen) se puede leer y no tiene textos vacíos',()=>{
  assert.ok(!loadErr.some(x=>x.startsWith('locales/es.json')),'locales/es.json debe ser un JSON válido');
  for(const [k,v] of Object.entries(D.es))assert.ok(String(v).trim(),`es.${k} vacío`)});
test('los demás idiomas: las claves que faltan son traducciones pendientes (aviso); las que sobran sí son un error',(t)=>{
  aviso(t,'archivos de idioma ilegibles (todo pendiente)',loadErr.filter(x=>!x.startsWith('locales/es.json')));
  for(const l of L.slice(1)){
    const miss=Object.keys(D.es).filter(k=>!(k in D[l])),extra=Object.keys(D[l]).filter(k=>!(k in D.es));
    aviso(t,`${l}: faltan claves (pendientes, se ven en español)`,miss);
    assert.deepEqual(extra,[],`${l}: sobran claves`)}});
test('los marcadores {x} de cada texto coinciden con el español (si no, se avisa y se usa el español)',(t)=>{
  for(const l of L.slice(1))aviso(t,`${l}: marcadores {x} distintos del español (pendientes)`,Object.keys(D.es).filter(k=>k in D[l]&&vars(D[l][k])!==vars(D.es[k])))});
test('textos vacíos en otros idiomas: pendientes (aviso)',(t)=>{
  for(const l of L.slice(1))aviso(t,`${l}: textos vacíos (pendientes)`,Object.entries(D[l]).filter(([k,v])=>!String(v).trim()).map(([k])=>k))});
test('las traducciones de novedades: las incompletas o ilegibles son pendientes (aviso), no un error',(t)=>{
  let tr={};try{tr=JSON.parse(fs.readFileSync('content/traducciones.json','utf8'))}catch(e){t.diagnostic(`AVISO: content/traducciones.json no se puede leer (${e.message}); todos los textos libres quedan pendientes`);return}
  if(!tr||typeof tr!=='object'||Array.isArray(tr)){t.diagnostic('AVISO: content/traducciones.json no tiene el formato esperado; todos los textos libres quedan pendientes');return}
  aviso(t,'entradas de traducciones.json incompletas (idiomas sin rellenar = pendientes)',Object.entries(tr).filter(([h,e])=>!e||typeof e!=='object'||TR.LANGS.some(l=>!(typeof e[l]==='string'&&e[l].trim()))).map(([h])=>h))});
test('fichas: avisa (sin fallar) si el nombre del archivo no coincide con el título',()=>{
  const sl=t=>String(t).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  for(const f of fs.readdirSync('content/mods')){const m=JSON.parse(fs.readFileSync('content/mods/'+f,'utf8')),s=f.replace(/\.json$/,'');
    if(sl(m.title)!==s)console.log(`::warning file=content/mods/${f}::El archivo se llama «${s}» pero el título «${m.title}» daría «${sl(m.title)}». Si quieres renombrarlo, añádelo a scripts/renombrados.json (conserva enlaces y estadísticas).`)}
  assert.ok(true);
});
