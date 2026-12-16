#!/usr/bin/env node
// V3.17 · TST-07 · Presupuesto de peso por página sobre dist/ (sin dependencias).
// Peso de una página = su HTML + los css/js/fuentes del mismo sitio que carga con <link href> o <script src>, todo en gzip (lo que Netlify sirve).
// Las imágenes no cuentan (van con loading=lazy y varían por ficha). Avisa, no falla: el CI muestra un aviso por página que se pasa; con --falla sale con código 1.
// Uso: node scripts/presupuesto.js [carpeta=dist] [--html KB] [--total KB] [--falla]     (también PRESUPUESTO_HTML y PRESUPUESTO_TOTAL, en KB)
// Límites por defecto: HTML ≤ 100 KB y total ≤ 300 KB (gzip). Medido en V3.14: la página más pesada (novedades) tiene 63 KB de HTML y 226 KB en total, así que hay ~30 % de margen.
const fs=require('fs'),p=require('path'),zlib=require('zlib');
const LIMITES={html:100,total:300};
const gz=buf=>zlib.gzipSync(buf).length;
const recursos=html=>[...new Set([...html.matchAll(/<(?:link\b[^>]*?\bhref|script\b[^>]*?\bsrc)=["'](\/[^"'?#]+)/gi)].map(m=>m[1]).filter(r=>/\.(css|js|woff2?)$/i.test(r)))];
const paginas=dir=>{const sal=[],rec=d=>{for(const e of fs.readdirSync(d,{withFileTypes:true})){const f=p.join(d,e.name);
  if(e.isDirectory()){if(!(d===dir&&e.name==='admin'))rec(f)}else if(e.name.endsWith('.html'))sal.push(f)}};rec(dir);return sal.sort()};   // /admin/ es el panel, no una página pública
// Mide cada página. `cache` evita comprimir cien veces el mismo css/js.
const medir=dir=>{const cache=new Map(),pesoRec=r=>{if(!cache.has(r)){const f=p.join(dir,r);cache.set(r,fs.existsSync(f)?gz(fs.readFileSync(f)):0)}return cache.get(r)};
  return paginas(dir).map(f=>{const h=fs.readFileSync(f),txt=h.toString('utf8'),rs=recursos(txt),html=gz(h),res=rs.reduce((a,r)=>a+pesoRec(r),0);
    return{pagina:'/'+p.relative(dir,f).split(p.sep).join('/').replace(/index\.html$/,''),html,recursos:res,total:html+res,n:rs.length}})};
// Devuelve las páginas que se pasan de alguno de los límites (en KB; 1 KB = 1024 bytes).
const pasadas=(filas,lim={})=>{const L={...LIMITES,...lim};return filas.filter(r=>r.html>L.html*1024||r.total>L.total*1024).map(r=>({...r,motivos:[r.html>L.html*1024&&`HTML ${kb(r.html)} KB (límite ${L.html})`,r.total>L.total*1024&&`total ${kb(r.total)} KB (límite ${L.total})`].filter(Boolean)}))};
const kb=n=>(n/1024).toFixed(1);
module.exports={LIMITES,medir,pasadas,recursos};
if(require.main===module){
  const a=process.argv.slice(2),val=k=>{const i=a.indexOf(k);return i>=0?+a[i+1]:NaN},dir=a.find((x,i)=>!x.startsWith('--')&&!(i&&/^--(html|total)$/.test(a[i-1])))||process.env.OUT_DIR||'dist';
  const lim={html:val('--html')||+process.env.PRESUPUESTO_HTML||LIMITES.html,total:val('--total')||+process.env.PRESUPUESTO_TOTAL||LIMITES.total};
  if(!fs.existsSync(dir)){console.error(`No existe «${dir}»: compila antes con node build.js`);process.exit(2)}
  const filas=medir(dir),mal=pasadas(filas,lim),max=filas.reduce((m,r)=>r.total>m.total?r:m,{total:0,pagina:'-'});
  console.log(`Presupuesto de peso (gzip, HTML ≤ ${lim.html} KB y total ≤ ${lim.total} KB): ${filas.length} páginas; la más pesada, ${max.pagina} con ${kb(max.total)} KB.`);
  const gh=!!process.env.GITHUB_ACTIONS;
  mal.sort((x,y)=>y.total-x.total).forEach((r,i)=>{const msg=`${r.pagina} supera el presupuesto: ${r.motivos.join('; ')}`;
    console.log(gh&&i<10?`::warning title=Presupuesto de peso::${msg}`:'⚠ '+msg)});   // GitHub solo muestra bien unas pocas anotaciones: 10 y un resumen
  if(gh&&mal.length>10)console.log(`::warning title=Presupuesto de peso::y ${mal.length-10} páginas más (están en el registro del paso)`);
  console.log(mal.length?`${mal.length} página(s) fuera de presupuesto.`:'Todas las páginas dentro de presupuesto.');
  process.exit(mal.length&&a.includes('--falla')?1:0)}
