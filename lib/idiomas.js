// Idiomas: locales/*.json, URLs por idioma y funciones de texto (T, S, SH, I, AM).
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {V,esc,fs}=BX;
// ===== i18n =====
// Diccionarios en locales/*.json (es = texto base del HTML). Se incrustan en dist/js/i18n.<idioma>.js; el navegador traduce lo marcado con data-i18n.
const LANGS=['es','en','ca','fr','pt','it'],DICT={};
// Una URL por idioma: español en la raíz (/) y el resto bajo /en/, /ca/, /fr/, /pt-br/, /it/.
// «pt» es portugués de Brasil (pt-BR): la dirección es /pt-br/ y el atributo lang es pt-BR.
const LM={es:{slug:'',html:'es',hl:'es',loc:'es-ES',og:'es_ES',name:'Español',code:'ES'},en:{slug:'en',html:'en',hl:'en',loc:'en-GB',og:'en_GB',name:'English',code:'EN'},
ca:{slug:'ca',html:'ca',hl:'ca',loc:'ca-ES',og:'ca_ES',name:'Català',code:'CA'},fr:{slug:'fr',html:'fr',hl:'fr',loc:'fr-FR',og:'fr_FR',name:'Français',code:'FR'},
pt:{slug:'pt-br',html:'pt-BR',hl:'pt-BR',loc:'pt-BR',og:'pt_BR',name:'Português (Brasil)',code:'PT-BR'},it:{slug:'it',html:'it',hl:'it',loc:'it-IT',og:'it_IT',name:'Italiano',code:'IT'}};
BX.CUR='es';BX.BASE='';   // idioma que se está generando y su prefijo de URL
const strictW=[],sw=x=>{console.warn(x);strictW.push(x)};   // avisos que con STRICT=1 son errores (los usa la acción de GitHub «Comprobar»)
LANGS.forEach(l=>{try{const j=JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'));if(!j||typeof j!=='object'||Array.isArray(j))throw new Error('formato no válido (se esperaba un objeto)');DICT[l]=j}catch(e){console.warn(`⚠ locales/${l}.json: ${e.message}${l==='es'?'':' (todos sus textos se tratan como pendientes de traducir y se verán en español)'}`);DICT[l]={}}});
// V2.8 · traducción de la interfaz pendiente (falta, vacía o con marcadores {x} distintos del español): no es un error; se muestra el texto en español y se avisa (con STRICT=1 tampoco falla)
const dvars=x=>[...String(x).matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
LANGS.slice(1).forEach(l=>{const pend=[];
  Object.keys(DICT.es).forEach(k=>{const v=DICT[l][k];let why='';
    if(!(k in DICT[l]))why='falta';else if(typeof v!=='string'||!v.trim())why='vacío';else if(dvars(v)!==dvars(DICT.es[k]))why='marcadores {x} distintos del español';
    if(why){DICT[l][k]=DICT.es[k];pend.push(`${k} (${why})`)}});
  if(pend.length)console.warn(`⚠ locales/${l}.json: ${pend.length} texto(s) de la interfaz pendientes de traducir (se muestran en español): ${pend.slice(0,8).join(', ')}${pend.length>8?', …':''}`);
  Object.keys(DICT[l]).forEach(k=>{if(!(k in DICT.es))sw(`⚠ locales/${l}.json: «${k}» no existe en es.json`)})});
// V3.10 · PER-02: un archivo por idioma con solo es (texto de reserva) + ese idioma, y hash propio: cada página descarga ~21 KB en vez de los 6 diccionarios (126 KB).
const I18N_CORE=fs.readFileSync('public/js/i18n.js','utf8'),I18N_JS={},md5=x=>require('crypto').createHash('md5').update(x).digest('hex').slice(0,8);
V.i18nL={};
// V3.12 · I18N-01: los textos legales (claves legal_*) los monta el build; no se envían al navegador en i18n.<idioma>.js
const cli=d=>Object.fromEntries(Object.entries(d).filter(([k])=>!k.startsWith('legal_')));
LANGS.forEach(l=>{I18N_JS[l]='window.FM_DICT='+JSON.stringify(l==='es'?{es:cli(DICT.es)}:{es:cli(DICT.es),[l]:cli(DICT[l])})+';window.FM_LM='+JSON.stringify(LM)+';\n'+I18N_CORE;V.i18nL[l]=md5(I18N_JS[l])});
V.i18n=md5(LANGS.map(l=>V.i18nL[l]).join(''));   // hash conjunto: lo usa la clave de caché del service worker (cambia si cambia cualquier idioma)
const fmtT=(s,v)=>String(s).replace(/\{(\w+)\}/g,(_,k)=>v&&v[k]!=null?v[k]:'');
const T=(k,v)=>k in DICT.es?fmtT((DICT[BX.CUR]&&DICT[BX.CUR][k])??DICT.es[k],v):(console.warn('⚠ clave i18n sin definir: '+k),k);
const pj=v=>v?` data-p="${esc(JSON.stringify(v))}"`:'';
const I=(k,v)=>` data-i18n="${k}"${pj(v)}`;                                                    // atributo para un elemento que solo lleva texto
const S=(k,v,tag='span',cls='')=>`<${tag}${cls?` class="${cls}"`:''}${I(k,v)}>${esc(T(k,v))}</${tag}>`;
const SH=(k,v,tag='span',cls='')=>`<${tag}${cls?` class="${cls}"`:''} data-i18n-html="${k}"${pj(v)}>${T(k,v)}</${tag}>`;  // textos propios con <b>/<a>
const AM=(a,v)=>Object.entries(a).map(([n,k])=>`${n}="${esc(T(k,v))}"`).join(' ')+` data-i18n-attr="${Object.entries(a).map(([n,k])=>n+':'+k).join(';')}"${pj(v)}`;
return {LANGS,DICT,cli,LM,strictW,I18N_JS,T,I,S,SH,AM};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['V','esc','fs'];   // lo que lee de BX al cargarse
module.exports.late=['BASE','CUR'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=['LANGS','DICT','cli','LM','strictW','I18N_JS','T','I','S','SH','AM'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
