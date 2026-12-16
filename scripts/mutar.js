#!/usr/bin/env node
// V3.17 · TST-06 · Mutador manual SIN dependencias. NO se ejecuta en el CI ni en `npm test`: es una herramienta para saber si las pruebas «se enteran» cuando el código cambia.
// Cambia UNA cosa cada vez en un módulo (=== por !==, && por ||, < por >, true por false, quita un «!», sube un número…), ejecuta las pruebas que cubren ese módulo
// sobre una COPIA del proyecto (el repo no se toca) y anota si alguna falla («muerto», bien) o si todas pasan («sobrevive»: ahí falta una prueba o sobra código).
// Uso: node scripts/mutar.js [--modulo lib/fichas.js]… [--max 30] [--semilla 1] [--timeout 180] [--lista] [--min 70]
//   sin --modulo: los 5 críticos de TST-06. --max = mutantes por módulo (muestreo reproducible con --semilla; 0 = todos). --lista = solo enumera, no ejecuta.
//   --min N = sale con 1 si la puntuación (muertos/válidos) de algún módulo baja de N %. Sin --min siempre sale con 0.
// Un mutante que no compila se descarta (no cuenta). Los que se quedan sin terminar antes del --timeout cuentan como muertos (un bucle infinito también lo detecta una prueba).
const fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const PRUEBAS={   // pruebas que ejercitan cada módulo (sin FM_SITIO: las que compilan el sitio lo hacen con el módulo mutado)
  'lib/fichas.js':['tests/fichas-validacion.test.js','tests/borradores.test.js','tests/sync-autores-ramas.test.js'],
  'lib/estado.js':['tests/estado.test.js','tests/borradores.test.js','tests/sync-autores-ramas.test.js','tests/fichas-validacion.test.js'],
  'lib/salida.js':['tests/csp.test.js','tests/legal-404.test.js','tests/build.test.js','tests/seo-i18n.test.js'],
  'netlify/functions/_lib/guard.mjs':['tests/envio.test.mjs','tests/stats.test.mjs','tests/login.test.mjs'],
  'lib/datos.js':['tests/rendimiento.test.js','tests/marcado.test.js','tests/seo-i18n.test.js','tests/build.test.js']};
// ---- operadores ----
const OPS=[['===','!=='],['!==','==='],['&&','||'],['||','&&'],['<=','<'],['>=','>'],['<','>'],['>','<'],['+','-'],['true','false'],['false','true']];
// Enmascara comentarios, cadenas, textos de plantillas y expresiones regulares (mismas posiciones, contenido en espacios) para buscar operadores solo en código.
// El código dentro de ${…} de una plantilla SÍ se conserva (ahí también hay condiciones que mutar), incluso con plantillas anidadas.
const enmascara=src=>{const n=src.length;let o='',prev='';
  const blank=x=>x.replace(/[^\n]/g,' '),regexOk=()=>prev===''||/[(,=:[!&|?{};+\-*%<>~^]$/.test(prev)||/(?:return|typeof|case|in|of|else|do)$/.test(prev);
  const plantilla=i=>{while(i<n&&src[i]!=='`'){
      if(src[i]==='\\'){o+=blank(src.slice(i,i+2));i+=2;continue}
      if(src[i]==='$'&&src[i+1]==='{'){o+='${';i=codigo(i+2,true);o+='}';i++;continue}
      o+=src[i]==='\n'?'\n':' ';i++}
    o+='`';return i+1};
  const codigo=(i,dentro)=>{let prof=0;
    while(i<n){const c=src[i],d=src[i+1];
      if(dentro){if(c==='{')prof++;else if(c==='}'){if(!prof)return i;prof--}}
      if(c==='/'&&d==='/'){let j=src.indexOf('\n',i);if(j<0)j=n;o+=blank(src.slice(i,j));i=j;continue}
      if(c==='/'&&d==='*'){let j=src.indexOf('*/',i+2);j=j<0?n:j+2;o+=blank(src.slice(i,j));i=j;continue}
      if(c==='"'||c==="'"){let j=i+1;while(j<n&&src[j]!==c&&src[j]!=='\n'){if(src[j]==='\\')j++;j++}o+=c+blank(src.slice(i+1,j))+(src[j]===c?c:'');i=j+1;prev='x';continue}
      if(c==='`'){o+='`';i=plantilla(i+1);prev='x';continue}
      if(c==='/'&&regexOk()){let j=i+1,cl=false;while(j<n&&src[j]!=='\n'&&(src[j]!=='/'||cl)){if(src[j]==='\\')j++;else if(src[j]==='[')cl=true;else if(src[j]===']')cl=false;j++}
        if(src[j]==='/'){j++;while(/[a-z]/i.test(src[j]||''))j++;o+='/'+blank(src.slice(i+1,j-1))+'/';i=j;prev='x';continue}}
      o+=c;if(!/\s/.test(c))prev=(prev+c).slice(-8);i++}
    return i};
  codigo(0,false);return o};
// Genera todos los mutantes posibles de un archivo: {pos, largo, de, a, linea}
const mutantes=src=>{const m=enmascara(src),res=[],linea=pos=>src.slice(0,pos).split('\n').length;
  for(const [de,a] of OPS){const re=new RegExp(de==='true'||de==='false'?`\\b${de}\\b`:de.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'),'g');let x;
    while((x=re.exec(m))){const pos=x.index,ant=m[pos-1]||'',sig=m[pos+de.length]||'';
      if(de.length===1&&/[<>+]/.test(de)){if(/[<>=+\-]/.test(ant)||/[<>=+\-]/.test(sig))continue}   // ni «=>», «<=», «<<», «++», «+=»…
      if(de==='||'&&sig==='=')continue;
      res.push({pos,largo:de.length,de,a,linea:linea(pos)})}}
  for(const x of m.matchAll(/(^|[^=!&|\w)\]])!(?=[\w(])/g)){const pos=x.index+x[1].length;res.push({pos,largo:1,de:'!',a:'',linea:linea(pos)})}   // quitar un «!» de negación
  for(const x of m.matchAll(/(?<![\w.$])(\d+)(?![\w.])/g)){const pos=x.index;res.push({pos,largo:x[1].length,de:x[1],a:String(+x[1]+1),linea:linea(pos)})}   // entero literal → +1
  return res.sort((u,v)=>u.pos-v.pos)};
const aplica=(src,mu)=>src.slice(0,mu.pos)+mu.a+src.slice(mu.pos+mu.largo);
// Muestreo reproducible (mulberry32).
const muestra=(lista,max,semilla)=>{if(!max||lista.length<=max)return lista;let s=semilla>>>0;const rnd=()=>{s=(s+0x6D2B79F5)>>>0;let t=s;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296};
  const c=[...lista];for(let i=c.length-1;i>0;i--){const j=Math.floor(rnd()*(i+1));[c[i],c[j]]=[c[j],c[i]]}return c.slice(0,max).sort((u,v)=>u.pos-v.pos)};
const sintaxisOk=(ruta,src)=>{const r=cp.spawnSync(process.execPath,['--check',ruta.endsWith('.mjs')?ruta:ruta],{encoding:'utf8'});return r.status===0};
module.exports={mutantes,aplica,enmascara,muestra,PRUEBAS};
if(require.main===module){
  const a=process.argv.slice(2),vals=k=>a.flatMap((x,i)=>x===k?[a[i+1]]:[]),val=(k,d)=>{const v=vals(k)[0];return v===undefined?d:+v};
  const mods=vals('--modulo').length?vals('--modulo'):Object.keys(PRUEBAS),max=val('--max',30),semilla=val('--semilla',1),tmax=val('--timeout',180),lista=a.includes('--lista'),min=val('--min',-1);
  for(const m of mods)if(!PRUEBAS[m]){console.error(`«${m}» no está entre los módulos con pruebas asignadas: ${Object.keys(PRUEBAS).join(', ')}`);process.exit(2)}
  let T=null;
  if(!lista){T=fs.mkdtempSync(p.join(os.tmpdir(),'fm-mutar-'));   // copia de trabajo (sin node_modules ni .git): el repo real no se modifica
    fs.cpSync('.',T,{recursive:true,filter:s=>!/(^|[\\/])(node_modules|\.git|dist)([\\/]|$)/.test(s)&&!s.startsWith(T)});
    for(const m of ['node_modules'])if(fs.existsSync(m))try{fs.symlinkSync(p.resolve(m),p.join(T,m),'dir')}catch{}}
  let bajo=false;const informe=[];
  for(const mod of mods){const orig=fs.readFileSync(mod,'utf8'),todos=mutantes(orig),sel=muestra(todos,max,semilla);
    console.log(`\n== ${mod}: ${todos.length} mutantes posibles, ${sel.length} a probar (pruebas: ${PRUEBAS[mod].join(' ')})`);
    if(lista){for(const m of sel)console.log(`  l.${m.linea}: ${JSON.stringify(m.de)} → ${JSON.stringify(m.a)}`);continue}
    const dest=p.join(T,mod),base=cp.spawnSync(process.execPath,['--test',...PRUEBAS[mod]],{cwd:T,encoding:'utf8',timeout:tmax*1000,env:{...process.env,FM_SITIO:''}});
    if(base.status!==0){console.error(`  ✖ las pruebas YA fallan sin mutar (código ${base.status}); no tiene sentido mutar. Arréglalas primero.`);process.exit(2)}
    let muertos=0,vivos=[],invalidos=0;
    for(const m of sel){fs.writeFileSync(dest,aplica(orig,m));
      if(!sintaxisOk(dest)){invalidos++;continue}
      const r=cp.spawnSync(process.execPath,['--test',...PRUEBAS[mod]],{cwd:T,encoding:'utf8',timeout:tmax*1000,env:{...process.env,FM_SITIO:''}});
      if(r.status!==0||r.error)muertos++;else{vivos.push(m);console.log(`  ✗ SOBREVIVE l.${m.linea}: ${JSON.stringify(m.de)} → ${JSON.stringify(m.a)}   ${orig.split('\n')[m.linea-1].trim().slice(0,110)}`)}}
    fs.writeFileSync(dest,orig);
    const validos=muertos+vivos.length,pt=validos?Math.round(100*muertos/validos):100;
    console.log(`  → ${muertos} muertos, ${vivos.length} sobreviven, ${invalidos} no compilan · puntuación ${pt} %`);informe.push({mod,pt,muertos,vivos:vivos.length,invalidos});
    if(min>=0&&pt<min)bajo=true}
  if(T)fs.rmSync(T,{recursive:true,force:true});
  if(!lista)console.log('\nResumen: '+informe.map(r=>`${r.mod} ${r.pt} %`).join(' · '));
  process.exit(bajo?1:0)}
