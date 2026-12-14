// Textos libres de los editores traducidos (content/traducciones.json), fichas renombradas y helpers de ficha.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {BADGE,C,CATS,F,LANGS,T,fs}=BX;
// Textos libres de los editores (novedades, texto breve) traducidos por scripts/translate.js → content/traducciones.json
const TR_FILE=process.env.TR_FILE||'content/traducciones.json';
// V2.8 · si traducciones.json falta, está roto o tiene entradas mal formadas NO falla nada: esos textos son «pendientes» (se ven en español) y se avisa
let TRC={};try{const j=JSON.parse(fs.readFileSync(TR_FILE,'utf8'));if(j&&typeof j==='object'&&!Array.isArray(j))TRC=j;else console.warn(`⚠ ${TR_FILE}: formato no válido (se esperaba un objeto): todos los textos libres quedan pendientes de traducir`)}
catch(e){console.warn(e.code==='ENOENT'?`⚠ ${TR_FILE} no existe: todos los textos libres quedan pendientes de traducir (se ven en español)`:`⚠ ${TR_FILE} ilegible (${e.message}): todos los textos libres quedan pendientes de traducir (se ven en español)`)}
const trMissing=new Map();   // hash del texto → idiomas en los que falta su traducción
const markMissing=(h,l)=>{(trMissing.get(h)||trMissing.set(h,new Set()).get(h)).add(l)};
// Fichas renombradas (scripts/renombrados.json): {slugAntiguo: slugNuevo}
let REN={};try{REN=JSON.parse(fs.readFileSync('scripts/renombrados.json','utf8')).slugs||{}}catch{}
const sha=require('./util.js').hashText;   // V3.14 · COD-04
// Traducción válida de un texto a un idioma (cadena no vacía) o null: cualquier otra cosa (sin entrada, idioma sin rellenar, valor que no es texto…) cuenta como pendiente
const trGet=(x,l)=>{const e=x?TRC[sha(x)]:null,v=e&&typeof e==='object'?e[l]:null;return typeof v==='string'&&v.trim()?v:null};
// Devuelve el texto libre del editor en el idioma de la página (si aún no está traducido, el original en español, y se anota como pendiente)
const tx=t=>{const x=String(t==null?'':t).trim();if(!x)return t;
  if(BX.CUR==='es'){const v=trGet(x,'es');return v===null?t:v}   // en español solo cambia si hay entrada «es» (texto escrito en otro idioma en el panel)
  const v=trGet(x,BX.CUR);if(v!==null)return v;markMissing(sha(x),BX.CUR);return t};
// Nombre del mod en cada idioma (V1.9): usa las mismas traducciones (content/traducciones.json) y, si falta, el original (anotado como pendiente).
const trTo=(t,l)=>{const x=String(t==null?'':t).trim();if(!x)return x;const v=trGet(x,l);if(v!==null)return v;if(l!=='es')markMissing(sha(x),l);return x};
const titles=m=>[...new Set([String(m.title||'').trim(),...LANGS.map(l=>trTo(m.title,l))].filter(Boolean))];   // el nombre en todos los idiomas (para que el buscador lo encuentre en cualquiera)
const ctx={C,CATS,BADGE,LATEST:'',ad:null,T,tx},R=F.make(ctx);
const {catOf,badges,authText,vchips,compat,needsReload,installPaths,hist,report,trAttr,mt}=R;
return {trMissing,REN,tx,trTo,titles,ctx,R,catOf,badges,authText,vchips,trAttr,mt};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['BADGE','C','CATS','F','LANGS','T','fs'];   // lo que lee de BX al cargarse
module.exports.late=['CUR'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=['trMissing','REN','tx','trTo','titles','ctx','R','catOf','badges','authText','vchips','trAttr','mt'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
