// Carga de content/mods y validación: una ficha rota no se publica en silencio.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {CATS,D,fs,normalize,p,readDir,strictW}=BX;
const {isDraft}=require('./estado.js');   // V3.8 · COD-05: una sola definición de «borrador»
const AUTHORS={};readDir('content/autores').forEach(a=>{if(String(a.name||'').trim())AUTHORS[a.slug]={name:String(a.name).trim(),url:String(a.url||'').trim()}});
const mods=(fs.existsSync(D)?fs.readdirSync(D).filter(f=>f.endsWith('.json')):[]).map(f=>normalize(JSON.parse(fs.readFileSync(p.join(D,f),'utf8')),f.slice(0,-5),console.warn,AUTHORS)).filter(m=>{if(isDraft(m.status)){console.log('· '+m.slug+': borrador, no se publica');return false}return true})
  .sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
// ===== VALIDACIÓN: una ficha rota no se publica en silencio =====
{const errs=[];
 for(const m of mods){const e=x=>errs.push(`✖ ${m.slug}: ${x}`),w=x=>console.warn(`⚠ ${m.slug}: ${x}`);
  if(!String(m.title||'').trim())e('falta el título');
  if(!/^https?:\/\/\S+$/i.test(String(m.download_url||'').trim()))e('el enlace de descarga falta o no empieza por http:// o https://');
  if(!String(m.description||'').trim())w('no tiene descripción');
  (Array.isArray(m.download_urls)?m.download_urls:[]).forEach(x=>{if(!x||!/^https?:\/\/\S+$/i.test(String(x.url||'').trim()))w(`el enlace de descarga de ${x&&x.version||'una versión'} no empieza por http:// o https://`);else if(!(m.fm_versions||[]).includes(String(x.version||'').trim()))w(`hay un enlace para ${x.version} pero esa versión no está marcada en la ficha (no se mostrará)`)});
  if(!m.cats.length)w('no tiene categoría');m.cats.filter(c=>!CATS[c]).forEach(c=>{w(`la categoría «${c}» no existe`);strictW.push(`${m.slug}: la categoría «${c}» no existe`)});
  if(!m.vers.length)w('no tiene versión de FM');
  if(!m.date)w('no tiene fecha de publicación');
  if(!m.cover)w('no tiene portada')}
 if(errs.length){errs.forEach(x=>console.error(x));
  if(process.env.VALIDATE!=='warn'){console.error(`\n${errs.length} error(es): la compilación se detiene para no publicar fichas rotas (VALIDATE=warn solo avisa).`);process.exit(1)}}}
return {AUTHORS,mods};
};
