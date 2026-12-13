// V3.11 · TST-05: la compilación «estándar» (la de build.test.js, envio-form.test.js y rendimiento.test.js) se hace UNA vez por ejecución.
// `npm test` (tests/_run.js) la compila y pasa su carpeta en FM_SITIO; si se lanza un archivo suelto (node --test tests/x.test.js) no hay
// FM_SITIO y se compila aquí, una vez por proceso. Las pruebas que compilan VARIANTES (analítica, copias del proyecto, traducciones rotas…) siguen haciéndolo ellas.
// Solo lectura: ninguna prueba debe modificar la carpeta devuelta.
const fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const ENV={SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1',ANALYTICS:''};   // base sin analítica (el valor por defecto se prueba aparte)
const compilar=out=>{const r=cp.spawnSync(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:out,...ENV},encoding:'utf8'});return{status:r.status,stdout:r.stdout,stderr:r.stderr}};
let memo;
const sitio=()=>{
  if(memo)return memo;
  const c=process.env.FM_SITIO;
  if(c&&fs.existsSync(p.join(c,'build.json'))){memo={OUT:p.join(c,'out'),r:JSON.parse(fs.readFileSync(p.join(c,'build.json'),'utf8'))};return memo}
  const OUT=fs.mkdtempSync(p.join(os.tmpdir(),'fm-sitio-'));memo={OUT,r:compilar(OUT)};return memo};
module.exports={sitio,compilar};
