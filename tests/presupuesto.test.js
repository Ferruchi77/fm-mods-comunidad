// V3.17 · TST-07 · scripts/presupuesto.js: el presupuesto de peso avisa cuando una página se pasa. Se prueba con una carpeta dist/ artificial (no con la real: que el sitio crezca no debe romper npm test; eso lo avisa el CI).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process'),crypto=require('crypto');
const P=require('../scripts/presupuesto.js');
const ruido=n=>crypto.randomBytes(n).toString('base64');   // no comprime: el gzip pesa ≈ lo mismo que el texto
const dist=(archivos)=>{const T=fs.mkdtempSync(p.join(os.tmpdir(),'fm317-peso-'));for(const [f,c] of Object.entries(archivos)){fs.mkdirSync(p.dirname(p.join(T,f)),{recursive:true});fs.writeFileSync(p.join(T,f),c)}return T};
const html=(extra='',cabeza='<link rel="stylesheet" href="/css/s.css?v=1"><script src="/js/a.js?v=2" defer></script>')=>`<!doctype html><head>${cabeza}</head><body>${extra}</body>`;
const cli=(T,...args)=>cp.spawnSync(process.execPath,['scripts/presupuesto.js',T,...args],{encoding:'utf8',env:{...process.env,GITHUB_ACTIONS:''}});
const limpiar=T=>fs.rmSync(T,{recursive:true,force:true});

test('recursos(): css, js y fuentes locales con o sin ?v=; ignora imágenes, otros dominios y rutas relativas',()=>{
  const r=P.recursos(html('<img src="/img/a.webp">','<link rel="stylesheet" href="/css/s.css?v=1"><link rel="preload" as="font" href="/fonts/f.woff2" crossorigin><script src="/js/a.js" defer></script><script src="https://cdn.example.com/x.js"></script><link rel="icon" href="/favicon.ico"><script src="rel.js"></script><script src="/js/a.js"></script>'));
  assert.deepEqual(r.sort(),['/css/s.css','/fonts/f.woff2','/js/a.js'])});

test('medir(): suma el HTML y sus recursos en gzip, cuenta cada recurso una vez y deja fuera /admin/',()=>{
  const T=dist({'index.html':html(),'mod/x/index.html':html(),'css/s.css':ruido(3000),'js/a.js':ruido(2000),'admin/index.html':html(ruido(50000))});
  try{const f=P.medir(T);assert.deepEqual(f.map(r=>r.pagina),['/','/mod/x/']);
    for(const r of f){assert.equal(r.n,2);assert.ok(r.recursos>3000&&r.recursos<6000,'css+js ≈ 5 KB: '+r.recursos);assert.equal(r.total,r.html+r.recursos)}}finally{limpiar(T)}});

test('medir(): un recurso que no existe en disco pesa 0 (no rompe)',()=>{
  const T=dist({'index.html':html()});try{const [r]=P.medir(T);assert.equal(r.recursos,0);assert.equal(r.total,r.html)}finally{limpiar(T)}});

test('pasadas(): detecta HTML por encima del límite, total por encima del límite, y respeta ambos límites configurables',()=>{
  const T=dist({'index.html':html(),'gorda/index.html':html(ruido(160*1024)),'css/s.css':ruido(150*1024),'js/a.js':'x'});
  try{const f=P.medir(T);
    const m=P.pasadas(f,{html:100,total:300});assert.deepEqual(m.map(r=>r.pagina),['/gorda/'],'solo la de HTML enorme (>100 KB gz)');assert.match(m[0].motivos[0],/^HTML /);
    const m2=P.pasadas(f,{html:500,total:100});assert.deepEqual(m2.map(r=>r.pagina).sort(),['/','/gorda/'],'con total 100 KB las dos pasan por el CSS compartido');assert.ok(m2.every(r=>r.motivos.some(x=>/^total /.test(x))));
    assert.deepEqual(P.pasadas(f,{html:500,total:500}),[],'dentro de presupuesto: nada')}finally{limpiar(T)}});

test('CLI: una página pasada de peso genera un aviso, pero no falla (exit 0); con --falla sale con 1',()=>{
  const T=dist({'index.html':html(ruido(160*1024)),'css/s.css':'a','js/a.js':'b'});
  try{const r=cli(T);assert.equal(r.status,0,r.stderr);assert.match(r.stdout,/⚠ \/ supera el presupuesto: HTML/);assert.match(r.stdout,/1 página\(s\) fuera de presupuesto/);
    assert.equal(cli(T,'--falla').status,1);
    assert.equal(cli(T,'--html','500','--total','500','--falla').status,0,'subiendo los límites por argumento deja de avisar')}finally{limpiar(T)}});

test('CLI: en GitHub Actions el aviso sale como anotación ::warning y se resume a partir de 10 páginas',()=>{
  const a={'css/s.css':'a','js/a.js':'b'};for(let i=0;i<13;i++)a[`p${i}/index.html`]=html(ruido(120*1024));
  const T=dist(a);try{const r=cp.spawnSync(process.execPath,['scripts/presupuesto.js',T],{encoding:'utf8',env:{...process.env,GITHUB_ACTIONS:'true'}});
    assert.equal(r.status,0);const w=r.stdout.split('\n').filter(l=>l.startsWith('::warning title=Presupuesto de peso::'));
    assert.equal(w.length,11,'10 por página + 1 resumen');assert.match(w[10],/y 3 páginas más/)}finally{limpiar(T)}});

test('CLI: dentro de presupuesto lo dice y sale con 0; una carpeta que no existe da error claro (exit 2)',()=>{
  const T=dist({'index.html':html(),'css/s.css':'a','js/a.js':'b'});
  try{const r=cli(T);assert.equal(r.status,0);assert.match(r.stdout,/Todas las páginas dentro de presupuesto/)}finally{limpiar(T)}
  const x=cli(p.join(os.tmpdir(),'fm317-no-existe'));assert.equal(x.status,2);assert.match(x.stderr,/No existe/)});

test('el CI ejecuta el presupuesto sobre la compilación estricta de dist/ (TST-07)',()=>{
  const y=fs.readFileSync('.github/workflows/ci.yml','utf8');
  assert.match(y,/node scripts\/presupuesto\.js/);
  assert.ok(y.indexOf('node scripts/presupuesto.js')>y.indexOf('node build.js'),'se ejecuta DESPUÉS de compilar')});
