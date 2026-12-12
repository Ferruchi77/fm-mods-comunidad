#!/usr/bin/env node
// V3.8 · COD-05 · Migra el estado de las fichas de «texto con emoji» a valores estables, y vuelve atrás si hace falta.
//   antes:  status: "🟢 Publicado" · "🟡 Borrador / En revisión" · "🔴 Pendiente de actualización" · "⚪ Incompatible"
//   ahora:  status: publicado · borrador · pendiente · incompatible      (el panel sigue mostrando las etiquetas con emoji)
// Son DOS migraciones independientes y los dos formatos conviven (lib/estado.js entiende ambos), así que no hay prisa ni orden obligatorio
// para que la web siga igual. Pero el panel solo reconoce el valor que dice config.yml: con config.yml ya migrado, una ficha con el texto antiguo
// se ve con el «Estado» en blanco hasta que se migre (se guarda igual y no se pierde nada). Por eso conviene migrar las dos cosas juntas.
//
//   node scripts/migrar-estado.js                     informe: qué está en formato antiguo/nuevo (NO escribe nada)
//   node scripts/migrar-estado.js --config --apply    public/admin/config.yml → {label, value}
//   node scripts/migrar-estado.js --fichas --apply    content/mods/*.json → valores estables (toca CONTENIDO: ejecútalo solo cuando lo confirmes)
//   … --rollback --apply                              vuelta atrás de cada una (--config y/o --fichas)
// Sin --apply nunca se escribe nada (simulación). Es idempotente: repetirlo no cambia nada más. Nunca borra ni reordena nada; solo cambia el valor de `status`.
// --fichas guarda los textos originales en .github/estado-migracion.json para que --rollback los devuelva exactamente como estaban.
// Variables (para pruebas): CONFIG_FILE, MODS_DIR, JOURNAL.
const fs=require('fs'),p=require('path');
const E=require('../lib/estado.js');
const CONFIG=process.env.CONFIG_FILE||'public/admin/config.yml',DIR=process.env.MODS_DIR||'content/mods',JOURNAL=process.env.JOURNAL||'.github/estado-migracion.json';

// ───── config.yml: pares [formato antiguo, formato nuevo]; cada uno debe aparecer UNA vez ─────
const FILTROS=[['publicado','Publicado'],['borrador','Borrador'],['pendiente','Pendiente'],['incompatible','Incompatible']];
const PARES=[
  ...E.OPCIONES.map(o=>[`- "${o.label}"`,`- { label: "${o.label}", value: ${o.value} }`]),
  [`default: "${E.ESTADOS.publicado.label}"`,`default: ${E.ESTADOS.publicado.value}`],
  ...FILTROS.map(([k,viejo])=>[`field: status, pattern: "${viejo}" }`,`field: status, pattern: "${E.ESTADOS[k].value}" }`])
];
const cuenta=(t,s)=>t.split(s).length-1;
// Estado del config: 'antiguo' | 'estable' | 'mixto' (a medias) | 'desconocido' (no encuentro lo esperado)
const estadoConfig=t=>{let a=0,n=0,x=0;for(const [v,e] of PARES){const cv=cuenta(t,v),ce=cuenta(t,e);if(cv===1&&ce===0)a++;else if(ce===1&&cv===0)n++;else x++}
  return x?'desconocido':a===PARES.length?'antiguo':n===PARES.length?'estable':'mixto'};
// Convierte el texto (pure, sin tocar disco). dir='adelante' → estable; 'atras' → antiguo. Idempotente; si no reconoce el texto, lanza error y no cambia nada.
const convertirConfig=(t,dir)=>{
  const from=dir==='adelante'?0:1,to=1-from,st=estadoConfig(t);
  if(st==='desconocido')throw new Error('config.yml no tiene el formato esperado (¿se editó a mano el bloque «status» o los filtros?). No se cambia nada.');
  let out=t;for(const par of PARES){if(cuenta(out,par[from])===1&&cuenta(out,par[to])===0)out=out.replace(par[from],()=>par[to])}
  return out};

// ───── fichas ─────
const reStatus=/^  "status": ("(?:[^"\\]|\\.)*")(,?)$/m;   // línea de primer nivel tal y como la escribe el panel (JSON con 2 espacios)
const leerJournal=()=>{try{const j=JSON.parse(fs.readFileSync(JOURNAL,'utf8'));return j&&typeof j==='object'&&!Array.isArray(j)?j:{}}catch{return {}}};
// Decide el nuevo status de una ficha, o null si no hay nada que hacer. Devuelve {to} | {skip:motivo}
const planFicha=(st,dir,journal,slug)=>{
  if(typeof st!=='string')return{skip:'sin estado'};
  const k=E.estado(st);if(!k)return{skip:'estado no reconocido'};
  if(dir==='adelante'){const to=E.ESTADOS[k].value;return st===to?{}:{to}}
  // atrás: solo lo que ya es valor estable; se devuelve el texto original guardado (o la etiqueta estándar)
  if(st!==E.ESTADOS[k].value)return{};
  const orig=journal[slug];return{to:typeof orig==='string'&&E.estado(orig)===k?orig:E.ESTADOS[k].label}};

const main=()=>{
  const a=process.argv.slice(2),apply=a.includes('--apply'),back=a.includes('--rollback'),dir=back?'atras':'adelante';
  const doConfig=a.includes('--config'),doFichas=a.includes('--fichas'),report=!doConfig&&!doFichas;
  let fail=0;
  // —— config.yml ——
  if(report||doConfig){
    const t=fs.readFileSync(CONFIG,'utf8'),st=estadoConfig(t);
    console.log(`config.yml (${CONFIG}): ${st}`);
    if(doConfig){
      try{const out=convertirConfig(t,dir);
        if(out===t)console.log('  · sin cambios (ya estaba así)');
        else if(apply){fs.writeFileSync(CONFIG,out);console.log(`  ✓ ${back?'vuelta atrás hecha':'migrado'}: ${PARES.length} líneas`)}
        else console.log(`  · se cambiarían ${PARES.length} líneas (añade --apply para guardar)`)}
      catch(e){console.error('  ✖ '+e.message);fail=1}}}
  // —— fichas ——
  if(report||doFichas){
    const journal=leerJournal(),files=fs.existsSync(DIR)?fs.readdirSync(DIR).filter(f=>f.endsWith('.json')).sort():[];
    const cnt={estable:0,antiguo:0,otro:0},plan=[],skip=[];
    for(const f of files){const file=p.join(DIR,f),slug=f.slice(0,-5);let txt,m;
      try{txt=fs.readFileSync(file,'utf8');m=JSON.parse(txt)}catch(e){skip.push(`${slug}: JSON ilegible`);continue}
      const k=E.estado(m&&m.status);
      if(!k)cnt.otro++;else if(m.status===E.ESTADOS[k].value)cnt.estable++;else cnt.antiguo++;
      if(!doFichas)continue;
      const r=planFicha(m&&m.status,dir,journal,slug);
      if(r.skip){if(r.skip!=='sin estado'||dir==='adelante')skip.push(`${slug}: ${r.skip} (no se toca)`);continue}
      if(r.to==null)continue;
      const mm=txt.match(reStatus);
      if(!mm){skip.push(`${slug}: formato del archivo no estándar (cambia el estado a mano en el panel)`);continue}
      const nuevo=txt.replace(reStatus,()=>`  "status": ${JSON.stringify(r.to)}${mm[2]}`);
      let ok=false;try{const n=JSON.parse(nuevo);ok=JSON.stringify({...m,status:r.to})===JSON.stringify(n)}catch{}
      if(!ok){skip.push(`${slug}: la comprobación posterior no coincide (no se toca)`);continue}
      plan.push({file,slug,from:m.status,to:r.to,nuevo})}
    console.log(`fichas (${DIR}): ${files.length} · formato nuevo ${cnt.estable} · formato antiguo ${cnt.antiguo} · sin estado reconocido ${cnt.otro}`);
    skip.forEach(s=>console.log('  ⚠ '+s));
    if(doFichas){
      plan.forEach(x=>console.log(`  ${apply?'✓':'·'} ${x.slug}: ${JSON.stringify(x.from)} → ${JSON.stringify(x.to)}`));
      if(!plan.length)console.log('  · sin cambios (ya estaban así)');
      else if(!apply)console.log(`  Se cambiarían ${plan.length} ficha(s). Añade --apply para guardar (esto modifica content/).`);
      else{
        const j={...journal};
        // el diario se guarda ANTES de tocar las fichas: si algo falla a medias, los originales ya están a salvo
        if(dir==='adelante'){for(const x of plan)if(!(x.slug in j))j[x.slug]=x.from;fs.mkdirSync(p.dirname(JOURNAL),{recursive:true});fs.writeFileSync(JOURNAL,JSON.stringify(j,null,1)+'\n')}
        for(const x of plan)fs.writeFileSync(x.file,x.nuevo);
        if(dir==='atras'){for(const x of plan)delete j[x.slug];if(Object.keys(j).length)fs.writeFileSync(JOURNAL,JSON.stringify(j,null,1)+'\n');else if(fs.existsSync(JOURNAL))fs.rmSync(JOURNAL)}
        console.log(`  ✓ ${plan.length} ficha(s) ${back?'devueltas al formato antiguo':'migradas'}`)}}}
  if(fail)process.exitCode=1;
};
module.exports={PARES,estadoConfig,convertirConfig,planFicha,reStatus};
if(require.main===module)main();
