// Lectura de content/ (categorías, distintivos), hashes de los archivos estáticos y carga de public/js/ficha.js.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {fs,p}=BX;
const {readJson}=require('./util.js');   // V3.14 · COD-10
const readDir=d=>fs.existsSync(d)?fs.readdirSync(d).filter(f=>f.endsWith('.json')).map(f=>({...readJson(p.join(d,f)),slug:f.slice(0,-5)})):[];
const {slugify}=require('./slug.js');
const CATS={}; // se rellena desde content/categorias (editable en /admin)
readDir('content/categorias').sort((a,b)=>(a.order??99)-(b.order??99)||String(a.name).localeCompare(String(b.name),'es')).forEach(c=>{const t={es:c.name};['en','ca','fr','pt','it'].forEach(l=>{const v=String(c['name_'+l]||'').trim();if(v)t[l]=v});const u={},app={};['es','en','ca','fr','pt','it'].forEach(l=>{u[l]=slugify(t[l]||c.name)||c.slug;app[l]=String(c[l==='es'?'app_text':'app_text_'+l]||'').trim()});
  CATS[c.slug]={u,s:u.es,app,note:app.es,n:c.name,n0:c.name,d:c.description||'',dir:String(c.install_dir==null?'graphics/':c.install_dir).trim(),...(Object.keys(t).length>1?{t}:{})}});
const BADGE={};readDir('content/distintivos').forEach(b=>BADGE[b.name]={color:b.color||'gris',hex:b.hex||'',icon:b.icon||'',featured:!!b.featured});
if(!Object.keys(BADGE).length)Object.assign(BADGE,{Imprescindible:{color:'violeta',featured:true},Probado:{color:'verde'},Oficial:{color:'amarillo'}});
const FEAT=Object.keys(BADGE).filter(k=>BADGE[k].featured);if(BADGE.Imprescindible&&!FEAT.includes('Imprescindible'))FEAT.push('Imprescindible'); // distintivos que llevan al carrusel de la portada
// La lógica de la ficha vive en public/js/ficha.js (la comparte la vista previa del panel)
const hv=f=>require('crypto').createHash('md5').update(fs.readFileSync(f)).digest('hex').slice(0,8);
const V={css:hv('public/css/style.css'),app:hv('public/js/app.js'),eventos:hv('public/js/eventos.js'),aviso:hv('public/js/aviso.js'),marcado:hv('public/js/marcado.js'),ficha:hv('public/js/ficha.js'),richtext:hv('public/js/richtext.js'),widgets:hv('public/js/widgets.js'),envio:hv('public/js/envio.js')};
const F=require('../public/js/ficha.js'),{esc,vk,verYear,dt,UI,normalize,rich,plain}=F;
return {readDir,CATS,BADGE,FEAT,V,F,esc,vk,verYear,UI,normalize,rich,plain};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['fs','p'];   // lo que lee de BX al cargarse
module.exports.provides=['readDir','CATS','BADGE','FEAT','V','F','esc','vk','verYear','UI','normalize','rich','plain'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
