// V3.8 · Ayuda para las pruebas de regresión: copia el proyecto a una carpeta temporal (build.js, lib/, locales/, scripts/, public/, content/)
// para añadir fichas de prueba sin tocar el repositorio real. No es una prueba (no acaba en .test.js).
const fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const crear=(mods={},autores={})=>{
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm38-'));
  for(const d of ['content','locales','public','scripts','lib'])fs.cpSync(d,p.join(T,d),{recursive:true});
  for(const f of ['build.js','package.json'])fs.copyFileSync(f,p.join(T,f));
  for(const [n,o] of Object.entries(mods))fs.writeFileSync(p.join(T,'content/mods',n+'.json'),JSON.stringify(o,null,2)+'\n');
  fs.mkdirSync(p.join(T,'content/autores'),{recursive:true});
  for(const [n,o] of Object.entries(autores))fs.writeFileSync(p.join(T,'content/autores',n+'.json'),JSON.stringify(o,null,2)+'\n');
  return T};
// Compila el proyecto temporal; devuelve {r,out}. SYNC_AUTHORS se deja como esté en `env` (por defecto el build sincroniza autores, como en producción).
const compilar=(T,env={})=>{const out=p.join(T,'out'),r=cp.spawnSync(process.execPath,['build.js'],{cwd:T,env:{...process.env,OUT_DIR:out,NO_STATS_FETCH:'1',ANALYTICS:'',...env},encoding:'utf8'});return{r,out}};
const cat0=()=>fs.readdirSync('content/categorias').filter(f=>f.endsWith('.json')).sort()[0].slice(0,-5);
const ficha=(extra={})=>({title:'Ficha de prueba',status:'publicado',date:'2026-12-01',download_url:'https://mods.example.com/x',description:'Descripción de prueba suficientemente larga.',categories:[cat0()],fm_versions:['FM27'],badges:[],authors:[],screenshots:[],...extra});
const limpiar=T=>fs.rmSync(T,{recursive:true,force:true});
const walk=d=>fs.readdirSync(d,{withFileTypes:true}).flatMap(e=>e.isDirectory()?walk(p.join(d,e.name)):[p.join(d,e.name)]);
module.exports={crear,compilar,ficha,limpiar,walk,cat0};
