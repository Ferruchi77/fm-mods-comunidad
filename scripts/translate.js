#!/usr/bin/env node
// Traducciones de los textos libres que escriben los editores en español:
//   · el texto de cada novedad (updates[].note)   · el texto breve de la tarjeta (card_text)   · el nombre del mod (title, V1.9)
// Se guardan en content/traducciones.json  { "<hash del texto>": { en, ca, fr, pt, it } }  y build.js los usa en cada idioma.
// Las traducciones las hace Claude (no hay servicio de pago): tú solo le pasas lo que falta.
//
//   node scripts/translate.js --check              lista los textos que faltan por traducir (cópialos y pégalos en el chat)
//   node scripts/translate.js --import nuevas.json  añade las traducciones que te devuelva Claude: { "<hash>": { "en": "...", "ca": "...", "fr": "...", "pt": "...", "it": "..." } }
//
// Si un texto aún no está traducido, la web lo muestra en español en los demás idiomas (no se rompe nada).
// V2.8 · NADA de lo que pase aquí devuelve código de fallo: un archivo ilegible, una entrada incompleta o un texto que ya no coincide se tratan como «pendientes» y se avisan.
// Para corregir una traducción a mano, edita su entrada en content/traducciones.json; no se toca mientras el texto original no cambie.
// «pt» = portugués de Brasil.
const fs=require('fs'),p=require('path'),crypto=require('crypto');
const {isDraft}=require('../lib/estado.js');   // V3.8 · SEG-06
const LANGS=['en','ca','fr','pt','it'];
const DIR=process.env.MODS_DIR||'content/mods',FILE=process.env.TR_FILE||'content/traducciones.json';
const hash=t=>crypto.createHash('sha1').update(String(t).trim(),'utf8').digest('hex').slice(0,12);

const src=new Map();
// V3.8 · SEG-06: el texto de los borradores (p. ej. envíos anónimos sin revisar) NO entra en `src`: ni se traduce, ni sale en el issue público «Traducciones pendientes»,
// ni cuenta como pendiente. `keep` solo evita que guardar borre una traducción ya hecha de una ficha que se pasó a borrador un tiempo.
const keep=new Set();
for(const f of fs.existsSync(DIR)?fs.readdirSync(DIR).filter(f=>f.endsWith('.json')):[]){
  let m;try{m=JSON.parse(fs.readFileSync(p.join(DIR,f),'utf8'))}catch(e){console.warn(`⚠ ${p.join(DIR,f)}: ilegible (${e.message}); se ignora`);continue}
  if(!m||typeof m!=='object')continue;
  const draft=isDraft(m.status),add=t=>{t=String(t||'').trim();if(t){if(draft)keep.add(hash(t));else src.set(hash(t),t)}};
  add(m.title);add(m.card_text);add(m.description);add(m.instructions);add(m.compat_note);(m.updates||[]).forEach(u=>add(u&&u.note))}
let cache={},cacheBad=false;   // cacheBad: el archivo existe pero no se puede leer; antes de reescribirlo se guarda una copia (.bak) para no perder lo que hubiera
try{const j=JSON.parse(fs.readFileSync(FILE,'utf8'));if(j&&typeof j==='object'&&!Array.isArray(j))cache=j;else{cacheBad=true;console.warn(`⚠ ${FILE}: formato no válido (se esperaba un objeto): todos los textos cuentan como pendientes`)}}
catch(e){if(e.code!=='ENOENT'){cacheBad=true;console.warn(`⚠ ${FILE}: ilegible (${e.message}): todos los textos cuentan como pendientes`)}else console.warn(`⚠ ${FILE} no existe: todos los textos cuentan como pendientes`)}
for(const h of Object.keys(cache))if(!cache[h]||typeof cache[h]!=='object'||Array.isArray(cache[h]))delete cache[h];   // entradas mal formadas = sin traducir
const ok=(e,l)=>!!e&&typeof e[l]==='string'&&!!e[l].trim();   // traducción válida de un idioma
const done=e=>!!e&&LANGS.every(l=>ok(e,l));
const missingLangs=e=>LANGS.filter(l=>!ok(e,l));
const save=()=>{for(const h of Object.keys(cache))if(!src.has(h)&&!keep.has(h))delete cache[h];   // limpia lo que ya no se usa
  const out=JSON.stringify(Object.fromEntries(Object.entries(cache).sort()),null,2)+'\n';
  if(!fs.existsSync(FILE)||fs.readFileSync(FILE,'utf8')!==out){fs.mkdirSync(p.dirname(FILE),{recursive:true});
    if(cacheBad&&fs.existsSync(FILE)){fs.copyFileSync(FILE,FILE+'.bak');console.warn(`⚠ Copia del archivo ilegible en ${FILE}.bak`)}
    fs.writeFileSync(FILE,out);console.log('Guardado',FILE)}else console.log('Sin cambios en',FILE)};

const a=process.argv.slice(2),i=a.indexOf('--import');
try{
if(i>-1){
  let inc=null;
  if(!a[i+1]||a[i+1].startsWith('--'))console.warn('⚠ Falta el archivo de traducciones: node scripts/translate.js --import nuevas.json. No se importa nada (los textos siguen pendientes).');
  else try{inc=JSON.parse(fs.readFileSync(a[i+1],'utf8'));if(!inc||typeof inc!=='object'||Array.isArray(inc)){console.warn('⚠ El archivo de traducciones debe ser un objeto { "<hash>": { "en": "...", ... } }. No se importa nada (los textos siguen pendientes).');inc=null}}
  catch(e){console.warn(`⚠ No se pudo leer el archivo de traducciones (${e.message}). No se importa nada (los textos siguen pendientes).`)}
  if(inc){
    let n=0,parc=0;
    for(const [h,e] of Object.entries(inc)){
      if(!src.has(h)){console.warn('⚠ ',h,'no corresponde a ningún texto actual: se ignora (el texto cambió o ya no existe)');continue}
      if(!e||typeof e!=='object'){console.warn('⚠ ',h,'entrada no válida: se deja pendiente');continue}
      // Idiomas válidos de la entrada; «es» es opcional: solo para nombres/textos escritos en otro idioma en el panel (p. ej. un mod con título en inglés) que en la web en español deben salir en español
      const good=Object.fromEntries([...LANGS,'es'].filter(l=>ok(e,l)).map(l=>[l,String(e[l]).trim()]));
      if(!LANGS.some(l=>good[l])&&!good.es){console.warn('⚠ ',h,'sin ningún idioma válido: se deja pendiente');continue}
      cache[h]={...(cache[h]||{}),...good};
      if(!done(cache[h])){parc++;console.warn('⚠ ',h,'incompleto (faltan: '+missingLangs(cache[h]).join(', ')+'): se guardan los idiomas válidos y el texto sigue pendiente; en los idiomas que faltan se ve en español')}else n++}
    console.log(`Importadas ${n} traducción(es)${parc?` · ${parc} incompleta(s) (siguen pendientes)`:''}`);
    save()}   // solo se reescribe el archivo si se pudo leer lo que se importa
}else{
  const todo=[...src].filter(([h])=>!done(cache[h]));
  console.log(`Textos: ${src.size} · traducidos: ${src.size-todo.length} · pendientes: ${todo.length}`);
  const byLang=LANGS.map(l=>[l,todo.filter(([h])=>!ok(cache[h],l)).length]).filter(x=>x[1]);
  if(byLang.length)console.log('Sin traducir por idioma: '+byLang.map(x=>x[0]+' '+x[1]).join(' · '));
  const obs=Object.keys(cache).filter(h=>!src.has(h)&&!keep.has(h)).length;
  if(obs)console.log(`Traducciones obsoletas (el texto original cambió o ya no existe): ${obs}; se limpian al guardar (sin --check)`);
  if(todo.length){console.log('\nPásale esto a Claude para que lo traduzca a en, ca, fr, pt (Brasil) e it:\n');console.log(JSON.stringify(Object.fromEntries(todo),null,2))}
  // --report: deja trad-report.md y trad-report.json para la acción de GitHub «Traducciones pendientes» (abre/cierra un issue)
  if(a.includes('--report')){
    fs.writeFileSync('trad-report.json',JSON.stringify({pending:todo.length,total:src.size,byLang:Object.fromEntries(byLang)}));
    fs.writeFileSync('trad-report.md',todo.length?`Hay **${todo.length}** texto(s) de novedades o tarjetas sin traducir (se ven en español en en, ca, fr, pt-br e it).\n\n**Cómo resolverlo:** pega el JSON de abajo en un chat con Claude, pídele que lo traduzca a en, ca, fr, pt (Brasil) e it manteniendo las claves, guarda su respuesta como \`nuevas.json\` y ejecuta \`node scripts/translate.js --import nuevas.json\`.\n\n\`\`\`json\n${JSON.stringify(Object.fromEntries(todo),null,2).slice(0,55000)}\n\`\`\`\n`:'');
  }
  if(!a.includes('--check'))save();
}
}catch(e){console.warn(`⚠ translate.js: ${e.message}. Se continúa sin error: los textos afectados siguen como pendientes.`)}
process.exitCode=0;
