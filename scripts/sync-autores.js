#!/usr/bin/env node
// V3.14 · COD-09 · Autores automáticos: crea content/autores/<slug>.json para los autores escritos a mano en las fichas. Antes lo hacía el build (lib/autores.js);
// ahora el build ya NO escribe nada en content/: esto se ejecuta aparte (la acción «Sincronizar autores y optimizar imágenes» y, a mano, `node scripts/sync-autores.js`).
const fs=require('fs'),p=require('path');
const {isDraft}=require('../lib/estado.js');   // V3.8 · SEG-05
const U=require('../lib/util.js');   // V3.14 · COD-04
const D='content/mods';
// Si un mod trae un autor escrito a mano (nombre + enlace) que no existe en content/autores/, se crea su ficha JSON.
// Compara sin distinguir mayúsculas ni acentos. Si el nombre ya existe pero con otro enlace NO crea un duplicado: avisa.
// Uso: node scripts/sync-autores.js
const syncAuthors=()=>{
  const AD='content/autores',key=s=>String(s||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/\s+/g,' ').trim();
  const slugify=s=>U.slugify(s,{plain:true});   // V3.14 · COD-04
  const known=new Map();// nombre normalizado -> {slug,url}
  const slugs=new Set();
  if(fs.existsSync(AD))for(const f of fs.readdirSync(AD).filter(f=>f.endsWith('.json'))){
    slugs.add(f.slice(0,-5));try{const a=JSON.parse(fs.readFileSync(p.join(AD,f),'utf8'));if(key(a.name))known.set(key(a.name),{slug:f.slice(0,-5),url:String(a.url||'').trim()})}catch(e){console.warn(`⚠ autores/${f}: JSON inválido (${e.message})`)}}
  const found=new Map();// autores manuales detectados en los mods
  if(fs.existsSync(D))for(const f of fs.readdirSync(D).filter(f=>f.endsWith('.json')).sort()){
    let m;try{m=JSON.parse(fs.readFileSync(p.join(D,f),'utf8'))}catch{continue}
    if(isDraft(m&&m.status))continue; // V3.8 · SEG-05: un borrador (p. ej. un envío anónimo) sin revisar NO crea autores en content/autores/ (acabarían en main y en /data/meta.json)
    const list=[].concat(m.authors==null?[]:m.authors).map(a=>typeof a==='string'?{name:a}:a).filter(a=>a&&!a.ref); // con «ref» ya viene de la lista
    if(!list.length&&m.author)list.push({name:m.author,url:m.author_url}); // fichas antiguas
    for(const a of list){const name=String(a.name||'').trim(),url=String(a.url||'').trim(),k=key(name);if(!k)continue;
      const prev=found.get(k);
      if(!prev)found.set(k,{name,url,from:f});
      else if(!prev.url&&url)prev.url=url;
      else if(prev.url&&url&&key(prev.url)!==key(url))console.warn(`⚠ autor «${name}»: enlaces distintos en ${prev.from} y ${f}; se usa el primero (${prev.url})`)}}
  let n=0;
  for(const [k,a] of found){
    const ex=known.get(k);
    if(ex){if(a.url&&ex.url&&key(a.url)!==key(ex.url))console.warn(`⚠ autor «${a.name}» (${a.from}): ya existe en Autores con otro enlace (${ex.url} ≠ ${a.url}). No se crea un duplicado; corrígelo en la sección «Autores».`);continue}
    if(a.url&&!/^https?:\/\//i.test(a.url))console.warn(`⚠ autor «${a.name}»: el enlace «${a.url}» no empieza por https:// y no se mostrará como enlace`);
    let slug=slugify(a.name)||'autor-'+require('crypto').createHash('md5').update(k).digest('hex').slice(0,6),base=slug,i=2;
    while(slugs.has(slug))slug=base+'-'+i++;
    slugs.add(slug);known.set(k,{slug,url:a.url});
    fs.mkdirSync(AD,{recursive:true});
    fs.writeFileSync(p.join(AD,slug+'.json'),JSON.stringify(a.url?{name:a.name,url:a.url}:{name:a.name},null,2)+'\n');
    console.log(`+ autor nuevo: ${a.name} → ${AD}/${slug}.json`);n++}
  return n};
module.exports={syncAuthors};
if(require.main===module){const n=syncAuthors();console.log(n?`OK: ${n} autor(es) creados`:'OK: no hay autores nuevos')}
