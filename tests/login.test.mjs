import test from 'node:test';
import assert from 'node:assert/strict';
import auth from '../netlify/functions/auth.mjs';
import callback, {page,allowed} from '../netlify/functions/callback.mjs';

// V3.7 · Login del panel con GitHub (SEG-01, SEG-02, SEG-19, TST-01). Sin red: fetch y las variables de entorno se simulan.
const SITE='https://fm.example',EVIL='https://evil.example',TOKEN='gho_secreto123';
let JSDOM=null;try{({JSDOM}=await import('jsdom'))}catch{}

const ENV=['GITHUB_CLIENT_ID','GITHUB_CLIENT_SECRET','GITHUB_ALLOWED_USERS','GITHUB_ALLOWED_IDS','GITHUB_OAUTH_SCOPE'];
const withEnv=async(env,fn)=>{const old={};for(const k of ENV){old[k]=process.env[k];delete process.env[k]}Object.assign(process.env,env);
  try{return await fn()}finally{for(const k of ENV){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k]}}};
// GitHub simulado: access_token devuelve TOKEN y /user devuelve el usuario indicado; cuenta las llamadas
const withGitHub=async(user,fn)=>{const real=globalThis.fetch,calls=[];
  globalThis.fetch=async url=>{calls.push(String(url));return String(url).includes('/login/oauth/access_token')?Response.json({access_token:TOKEN}):Response.json(user)};
  try{return await fn(calls)}finally{globalThis.fetch=real}};
const cb=(state='abc123',{cookie='fm_oauth=abc123',code='c0de'}={})=>new Request(`${SITE}/api/callback?${code?`code=${code}&`:''}state=${state}`,{headers:cookie?{cookie}:{}});
const login=async(user,env,req=cb())=>withEnv({GITHUB_CLIENT_ID:'id',GITHUB_CLIENT_SECRET:'sec',...env},()=>withGitHub(user,async calls=>{const r=await callback(req);return{r,body:await r.text(),calls}}));

// ── auth.mjs: inicio del login ──────────────────────────────────────────────
test('auth: redirige a GitHub con state aleatorio, cookie HttpOnly/Secure/SameSite y redirect_uri propio',async()=>{
  await withEnv({GITHUB_CLIENT_ID:'abc'},async()=>{
    const r=await auth(new Request(`${SITE}/api/auth`)),to=new URL(r.headers.get('location')),ck=r.headers.get('set-cookie');
    assert.equal(r.status,302);assert.equal(to.origin+to.pathname,'https://github.com/login/oauth/authorize');
    assert.equal(to.searchParams.get('client_id'),'abc');assert.equal(to.searchParams.get('redirect_uri'),`${SITE}/api/callback`);
    const st=to.searchParams.get('state');assert.match(st,/^[a-f0-9]{32}$/);assert.ok(ck.startsWith(`fm_oauth=${st};`),'la cookie guarda el mismo state');
    for(const a of ['HttpOnly','Secure','SameSite=Lax','Path=/api'])assert.ok(ck.includes(a),a);
    const r2=await auth(new Request(`${SITE}/api/auth`));assert.notEqual(new URL(r2.headers.get('location')).searchParams.get('state'),st,'state distinto en cada login')})});
test('auth: sin GITHUB_CLIENT_ID responde 500 y no redirige',async()=>{
  await withEnv({},async()=>{const r=await auth(new Request(`${SITE}/api/auth`));assert.equal(r.status,500);assert.equal(r.headers.get('location'),null)})});
test('SEG-02 · auth pide solo public_repo (sin «repo» ni «user»); «repo» solo si se configura a propósito (repo privado)',async()=>{
  const scope=async env=>withEnv({GITHUB_CLIENT_ID:'abc',...env},async()=>new URL((await auth(new Request(`${SITE}/api/auth`))).headers.get('location')).searchParams.get('scope'));
  assert.equal(await scope({}),'public_repo');
  assert.equal(await scope({GITHUB_OAUTH_SCOPE:'repo'}),'repo');
  assert.equal(await scope({GITHUB_OAUTH_SCOPE:'repo,user,admin:org'}),'public_repo','un valor raro no amplía permisos')});

// ── callback.mjs: state/cookie y usuario no autorizado ──────────────────────
test('callback: sin cookie, sin code o con state distinto → 400, sin llamar a GitHub ni entregar token',async()=>{
  for(const req of [cb('abc123',{cookie:''}),cb('abc123',{code:''}),cb('otro',{cookie:'fm_oauth=abc123'}),cb('abc123',{cookie:'fm_oauth=ZZZ'})]){
    const {r,body,calls}=await login({id:1,login:'ana'},{GITHUB_ALLOWED_USERS:'ana'},req);
    assert.equal(r.status,400);assert.equal(calls.length,0);assert.ok(!body.includes(TOKEN));assert.ok(body.includes('authorization:github:error:'))}});
test('callback: usuario fuera de la lista → 403 y el token no aparece en la respuesta',async()=>{
  const {r,body}=await login({id:2,login:'eva'},{GITHUB_ALLOWED_USERS:'ana'});
  assert.equal(r.status,403);assert.ok(!body.includes(TOKEN));assert.ok(body.includes('authorization:github:error:'))});
test('callback: sin ninguna lista blanca configurada nadie entra',async()=>{
  const {r,body}=await login({id:1,login:'ana'},{});assert.equal(r.status,403);assert.ok(!body.includes(TOKEN))});
test('callback: mantenedor autorizado → 200 con el token y borra la cookie',async()=>{
  const {r,body}=await login({id:1,login:'Ana'},{GITHUB_ALLOWED_USERS:'ana'});
  assert.equal(r.status,200);assert.ok(body.includes(TOKEN));assert.match(r.headers.get('set-cookie'),/^fm_oauth=; Max-Age=0/);assert.equal(r.headers.get('cache-control'),'no-store')});
test('callback: GitHub sin token o con error de red → error sin token',async()=>{
  const real=globalThis.fetch;try{
    globalThis.fetch=async()=>Response.json({error:'bad_verification_code'});
    let r=await withEnv({GITHUB_CLIENT_ID:'i',GITHUB_ALLOWED_USERS:'ana'},()=>callback(cb()));assert.equal(r.status,401);
    globalThis.fetch=async()=>{throw new Error('red')};
    r=await withEnv({GITHUB_CLIENT_ID:'i',GITHUB_ALLOWED_USERS:'ana'},()=>callback(cb()));assert.equal(r.status,502)}finally{globalThis.fetch=real}});

// ── SEG-19: lista blanca por id numérico ────────────────────────────────────
test('SEG-19 · con GITHUB_ALLOWED_IDS manda el id numérico: un login reasignado con otro id no entra',async()=>{
  const env={GITHUB_ALLOWED_IDS:'1001, 1002',GITHUB_ALLOWED_USERS:'ana'};
  let x=await login({id:1001,login:'cualquiera'},env);assert.equal(x.r.status,200,'entra por id aunque el login haya cambiado');
  x=await login({id:9999,login:'ana'},env);assert.equal(x.r.status,403,'mismo login pero otro id: no entra');assert.ok(!x.body.includes(TOKEN));
  x=await login({id:'1001abc',login:'ana'},env);assert.equal(x.r.status,403);
  x=await login({login:'ana'},env);assert.equal(x.r.status,403,'sin id en la respuesta no entra')});
test('SEG-19 · sin GITHUB_ALLOWED_IDS sigue valiendo GITHUB_ALLOWED_USERS (transición, el login del mantenedor no se rompe)',async()=>{
  const x=await login({id:5,login:'Ana'},{GITHUB_ALLOWED_USERS:'ana'});assert.equal(x.r.status,200)});
test('allowed(): sigue comparando logins sin distinguir mayúsculas y no admite listas vacías',()=>{
  assert.equal(allowed('Ana, luis','ana'),true);assert.equal(allowed('ana','eva'),false);assert.equal(allowed('','ana'),false)});

// ── SEG-01: la página del popup solo habla con su propio origen (jsdom) ─────
// Ventana «opener» simulada que respeta la semántica de postMessage: solo entrega si targetOrigin es '*' o su propio origen.
const opener=origin=>{const got=[];let popup=null;return{origin,got,bind:w=>{popup=w},
  postMessage:(m,target)=>{if(target==='*'||target===origin)got.push(m)},
  // lo que haría la ventana de ese origen: escribir al popup (el mensaje llega con e.origin = su origen)
  send:data=>popup.dispatchEvent(new popup.MessageEvent('message',{data,origin}))}};
const open=(op,html)=>{const dom=new JSDOM(html,{url:`${SITE}/api/callback?code=x&state=y`,runScripts:'dangerously',beforeParse:w=>{Object.defineProperty(w,'opener',{value:op,configurable:true})}});op.bind(dom.window);return dom};
const OK=page('success',{token:TOKEN,provider:'github'});

test('SEG-01 · una ventana de otro origen no recibe ni el saludo ni el token, aunque le escriba al popup',{skip:JSDOM?false:'jsdom no instalado (npm i --no-save jsdom)'},()=>{
  const evil=opener(EVIL);open(evil,OK);
  assert.deepEqual(evil.got,[],'el saludo «authorizing:github» no va a «*»');
  evil.send('authorizing:github');evil.send('cualquier cosa');
  assert.deepEqual(evil.got,[],'el token no llega a otro origen');
  assert.ok(!evil.got.join('').includes(TOKEN))});
test('SEG-01 · el panel (mismo origen) completa el saludo y recibe el token: el login sigue funcionando',{skip:JSDOM?false:'jsdom no instalado (npm i --no-save jsdom)'},()=>{
  const panel=opener(SITE);open(panel,OK);
  assert.deepEqual(panel.got,['authorizing:github']);
  panel.send('authorizing:github');
  assert.equal(panel.got.length,2);
  const m=panel.got[1];assert.ok(m.startsWith('authorization:github:success:'));
  assert.deepEqual(JSON.parse(m.slice('authorization:github:success:'.length)),{token:TOKEN,provider:'github'})});
test('SEG-01 · el mensaje de error también va solo al origen propio',{skip:JSDOM?false:'jsdom no instalado (npm i --no-save jsdom)'},()=>{
  const evil=opener(EVIL),panel=opener(SITE),ERR=page('error',{message:'Usuario no autorizado'});
  open(evil,ERR);evil.send('authorizing:github');assert.deepEqual(evil.got,[]);
  open(panel,ERR);panel.send('authorizing:github');assert.ok(panel.got[1].startsWith('authorization:github:error:'))});
