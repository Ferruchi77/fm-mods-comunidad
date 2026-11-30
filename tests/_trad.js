// Ayudas para las pruebas que dependen de content/traducciones.json.
// Regla del proyecto (V2.8): una traducción que falta, está vacía o no casa con el texto original es un texto PENDIENTE:
// la web muestra el original en español y se avisa, pero ninguna prueba falla por eso. Lo que sí se comprueba (estrictamente) es que
// la página muestre justo lo esperado: la traducción si existe o, si no, el texto base.
const fs=require('fs'),crypto=require('crypto');
const LANGS=['en','ca','fr','pt','it'];
const sha=x=>crypto.createHash('sha1').update(String(x).trim(),'utf8').digest('hex').slice(0,12);
let TRC={};try{const j=JSON.parse(fs.readFileSync('content/traducciones.json','utf8'));if(j&&typeof j==='object'&&!Array.isArray(j))TRC=j}catch{}
// Traducción válida (cadena no vacía) de un texto a un idioma, o null si está pendiente
const get=(text,l)=>{const x=String(text==null?'':text).trim(),e=x&&TRC[sha(x)],v=e&&typeof e==='object'?e[l]:null;return typeof v==='string'&&v.trim()?v:null};
// Texto que debe aparecer en la página de ese idioma: la traducción o el original; pending=true si falta (en es solo cuenta la entrada «es», que es opcional)
const expected=(text,l)=>{const v=get(text,l);return {text:v!==null?v:String(text==null?'':text).trim(),pending:v===null&&l!=='es'}};
const decode=s=>String(s).replace(/&(amp|lt|gt|quot|#39|#x27);/g,m=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&#39;':"'",'&#x27;':"'"}[m]));
const flat=s=>decode(String(s).replace(/<[^>]+>/g,' ')).replace(/\s+/g,' ').trim();
// Resumen de avisos: se enseña con t.diagnostic, nunca falla
const warn=(t,pend)=>{if(pend.size)t.diagnostic(`AVISO: ${pend.size} texto(s) pendientes de traducir (se muestran en español): ${[...pend].slice(0,6).join(', ')}${pend.size>6?', …':''}`)};
module.exports={LANGS,sha,get,expected,decode,flat,warn};
