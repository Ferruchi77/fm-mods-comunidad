// Comprobación de enlaces: falsos positivos (Steam, anti-bot 403) y reintento por errores de socket/TLS.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),http=require('http');
const {execFile}=require('child_process'),{check,classify,UAS}=require('../scripts/check-links.js');

// fetch simulado: cada respuesta es un nº (status) o un Error que se lanza; guarda las llamadas
const fake=(...answers)=>{const calls=[];const f=async(url,o)=>{calls.push({url,...o});const a=answers[Math.min(calls.length-1,answers.length-1)];
  if(a instanceof Error)throw a;return{status:a,body:{cancel:async()=>{f.cancelled=(f.cancelled||0)+1}}}};f.calls=calls;return f};
const netErr=code=>{const e=new TypeError('fetch failed');e.cause={code};return e};
const run=(u,...answers)=>{const f=fake(...answers);return check(u,{fetchImpl:f,retryDelay:0}).then(r=>({r,f}))};

test('Steam · usa GET con cabeceras de navegador (nunca HEAD ni Range)',async()=>{
  const {r,f}=await run('https://steamcommunity.com/sharedfiles/filedetails/?id=1',200);
  assert.equal(r.s,'ok');assert.equal(f.calls.length,1);
  const c=f.calls[0];assert.equal(c.method,'GET');
  assert.match(c.headers['user-agent'],/^Mozilla\/5\.0 .*Chrome\/\d+/);assert.ok(!/FMModsLinkCheck|compatible/.test(c.headers['user-agent']));
  assert.match(c.headers.accept,/text\/html/);assert.match(c.headers['accept-language'],/^es/);assert.equal(c.headers.range,undefined);
  assert.equal(f.cancelled,1,'el cuerpo se descarta sin leerlo');
});
test('Steam · 404 y 403 del runner se dan por válidos, no por rotos',async()=>{
  for(const st of [404,403])for(const u of ['https://steamcommunity.com/sharedfiles/filedetails/?id=3848349833','https://www.steamcommunity.com/x'])
    assert.equal((await run(u,st)).r.s,'ok',st+' '+u);
});
test('Steam · otros fallos no se ocultan; un dominio parecido no se beneficia',async()=>{
  assert.equal((await run('https://steamcommunity.com/x',500)).r.s,'unsure');
  assert.equal((await run('https://notsteamcommunity.com/x',404)).r.s,'broken');
  assert.equal((await run('https://steamcommunity.com.evil.io/x',403)).r.s,'unsure');
});

const PROT=['sortitoutsi.net','patreon.com','fmsite.net','fmscout.com','fminside.net','mediafire.com'];
test('Anti-bot · un 403 en los dominios protegidos de FM es válido (no «dudoso»)',async()=>{
  for(const d of PROT)for(const h of [d,'www.'+d])assert.deepEqual((await run(`https://${h}/algo`,403)).r.s,'ok',h);
});
test('Anti-bot · en esos dominios 404/410 siguen siendo roto y 429/5xx siguen siendo dudosos',async()=>{
  for(const d of PROT){
    assert.equal((await run(`https://www.${d}/x`,404)).r.s,'broken',d);assert.equal((await run(`https://www.${d}/x`,410)).r.s,'broken',d);
    for(const st of [429,500,503])assert.equal((await run(`https://www.${d}/x`,st)).r.s,'unsure',d+' '+st);
  }
});
test('Anti-bot · fuera de la lista, el 403 sigue siendo dudoso; fallos reales de conexión siguen avisando',async()=>{
  assert.equal((await run('https://fmtigrotto.com/x',403)).r.s,'unsure');
  assert.equal((await run('https://evilsortitoutsi.net/x',403)).r.s,'unsure');
  assert.equal(classify(200,'a.com').s,'ok');assert.equal(classify(403,'a.com').s,'unsure');
  assert.equal((await run('https://www.fmscout.com/x',netErr('ENOTFOUND'))).r.s,'broken');
  assert.equal((await run('https://www.fmscout.com/x',netErr('ECONNREFUSED'))).r.s,'broken');
  const t=Object.assign(new Error('x'),{name:'AbortError'});
  assert.deepEqual((await run('https://www.fmscout.com/x',t)).r,{s:'unsure',d:'tiempo agotado'});
});

test('Socket · UND_ERR_SOCKET reintenta con otro User-Agent estándar y, si responde, queda bien',async()=>{
  const {r,f}=await run('https://fmdaveincid.com/x',netErr('UND_ERR_SOCKET'),200);
  assert.equal(r.s,'ok');assert.equal(f.calls.length,2);
  assert.notEqual(f.calls[0].headers['user-agent'],f.calls[1].headers['user-agent']);
  assert.deepEqual(f.calls.map(c=>c.headers['user-agent']),UAS);
  for(const c of f.calls){assert.equal(c.method,'GET');assert.match(c.headers['user-agent'],/^Mozilla\/5\.0/)}
});
test('Socket · si el reintento también falla, es dudoso (no roto) y se avisa del reintento',async()=>{
  const {r,f}=await run('https://fmdaveincid.com/x',netErr('UND_ERR_SOCKET'));
  assert.equal(f.calls.length,2);assert.deepEqual(r,{s:'unsure',d:'UND_ERR_SOCKET (tras reintento)'});
});
test('Socket · el reintento también respeta la política (404 tras el reintento = roto)',async()=>{
  assert.equal((await run('https://fmdaveincid.com/x',netErr('UND_ERR_SOCKET'),404)).r.s,'broken');
});
test('Socket · ECONNRESET y fallos TLS se reintentan; DNS/rechazo/timeout no',async()=>{
  for(const c of ['ECONNRESET','EPIPE','EPROTO','ERR_SSL_SSLV3_ALERT_HANDSHAKE_FAILURE'])assert.equal((await run('https://a.com/',netErr(c),200)).f.calls.length,2,c);
  for(const c of ['ENOTFOUND','ECONNREFUSED','CERT_HAS_EXPIRED'])assert.equal((await run('https://a.com/',netErr(c),200)).f.calls.length,1,c);
  const t=Object.assign(new Error('x'),{name:'AbortError'});assert.equal((await run('https://a.com/',t,200)).f.calls.length,1);
});
test('Varios · X/Twitter se omite sin hacer peticiones y una URL inválida es rota',async()=>{
  const {r,f}=await run('https://x.com/u/status/1',403);assert.equal(r.s,'ok');assert.equal(f.calls.length,0);
  assert.equal((await run('no es una url',200)).r.s,'broken');
});

test('Script completo · genera el informe con rotos y dudosos y no cuenta 200/OK',async()=>{
  const srv=http.createServer((q,s)=>{s.statusCode={'/ok':200,'/gone':404,'/blocked':403}[q.url]||500;
    if(q.method==='HEAD')s.statusCode=405;s.end('x')});
  await new Promise(r=>srv.listen(0,'127.0.0.1',r));const base='http://127.0.0.1:'+srv.address().port;
  const d=fs.mkdtempSync(p.join(os.tmpdir(),'cl-')),mods=p.join(d,'mods');fs.mkdirSync(mods);
  for(const n of ['ok','gone','blocked'])fs.writeFileSync(p.join(mods,n+'.json'),JSON.stringify({title:n,status:'🟢 Publicado',download_url:`${base}/${n}`}));
  try{
    await new Promise((res,rej)=>execFile(process.execPath,[p.resolve(__dirname,'../scripts/check-links.js')],{cwd:d,env:{...process.env,MODS_DIR:mods,STATE_FILE:p.join(d,'state.json')}},e=>e?rej(e):res()));
    const j=JSON.parse(fs.readFileSync(p.join(d,'link-report.json'),'utf8'));
    assert.equal(j.total,3);assert.equal(j.broken,1);assert.equal(j.unsure,1);
    const md=fs.readFileSync(p.join(d,'link-report.md'),'utf8');
    assert.match(md,/### Rotos\n- \*\*gone\*\* — HTTP 404/);assert.match(md,/### Dudosos[^]*blocked/);
  }finally{srv.close();fs.rmSync(d,{recursive:true,force:true})}
});
