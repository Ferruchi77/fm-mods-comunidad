// V3.4 · Formulario «Envía tu mod»: la página compilada en los 6 idiomas, sus textos, Privacidad, netlify.toml y el script del navegador (jsdom).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const OUT=fs.mkdtempSync(p.join(os.tmpdir(),'fm34-'));
const r=cp.spawnSync(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:OUT,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1',ANALYTICS:''},encoding:'utf8'});
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};
const L=Object.fromEntries(Object.keys(PREF).map(l=>[l,JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'))]));
const KEYS=Object.keys(L.es).filter(k=>/^env_/.test(k));
const loadJsdom=()=>{try{return require('jsdom')}catch{return null}};

test('compila en estricto',()=>assert.equal(r.status,0,r.stderr+r.stdout));
test('hay 22 claves env_* con los mismos marcadores en los 6 idiomas y ya no existe sub_cta_btn',()=>{
  assert.equal(KEYS.length,22);
  const vars=s=>[...String(s).matchAll(/\{(\w+)\}/g)].map(m=>m[1]).sort().join(',');
  for(const [l,d] of Object.entries(L)){assert.ok(!('sub_cta_btn' in d),l+': sub_cta_btn');
    for(const k of KEYS){assert.ok(typeof d[k]==='string'&&d[k].trim(),`${l}: falta ${k}`);assert.equal(vars(d[k]),vars(L.es[k]),`${l}: ${k} marcadores`)}
}
  for(const l of ['en','ca','fr','pt','it'])assert.notEqual(L[l].env_title,L.es.env_title,l+' sin traducir')});
test('la página de cada idioma lleva el formulario propio, con sus textos y sin marcadores sueltos',()=>{
  for(const [l,pre] of Object.entries(PREF)){const h=rd(p.join(pre,'envia-tu-mod/index.html'));
    assert.match(h,/<form class="envio" id="envio" method="post" action="\/api\/envio" novalidate hidden /,l);
    for(const n of ['title','url','author','author_url','desc','consent','web'])assert.match(h,new RegExp(`name="${n}"`),`${l}: ${n}`);
    for(const v of ['FM24','FM26','FM27'])assert.match(h,new RegExp(`name="versions" value="${v}"`),`${l}: ${v}`);
    assert.ok(!/value="FM25"/.test(h),'FM25 no se ofrece (igual que en el resto de la web)');
    for(const k of ['req','https','short','vers','consent','invalid','rate','down','sending','ok'])assert.match(h,new RegExp(`data-m-${k}="[^"]{3,}"`),`${l}: data-m-${k}`);
    assert.ok(h.includes(`>${L[l].env_title}</label>`),`${l}: etiqueta traducida`);
    assert.match(h,/<noscript>/);assert.match(h,/src="\/js\/envio\.js\?v=[0-9a-f]{8}" defer/);
    assert.match(h,/class="hp" aria-hidden="true"/);assert.match(h,/tabindex="-1"/);
    assert.ok(!/\{(email|url|name|n)\}/.test(h),l+': marcador sin sustituir');
    assert.ok(!/class="btn primary"[^>]*href="https:\/\/forms\.gle/.test(h),l+': el botón principal ya no es el Google Form');
    // respaldo: el formulario externo sigue disponible debajo, abierto en pestaña nueva
    assert.match(h,/class="envio-fb"[^>]*>[^]*href="https:\/\/forms\.gle\/[^"]+" target="_blank" rel="noopener"/,l+': respaldo')}});
test('la CSP deja a la página mandar el formulario a su propio dominio y nada más',()=>{
  const h=rd('envia-tu-mod/index.html');assert.match(h,/connect-src 'self'[;"]/);assert.match(h,/form-action 'self'/)});
test('cada campo tiene su etiqueta y su mensaje de error accesible',()=>{
  const h=rd('envia-tu-mod/index.html');
  for(const id of ['f-title','f-url','f-author','f-author_url','f-desc','f-consent']){assert.match(h,new RegExp(`for="${id}"|<label class="cons"><input type="checkbox" id="${id}"`),id+' etiqueta');assert.match(h,new RegExp(`id="${id}-e" role="alert" hidden`),id+' error')}
  assert.match(h,/id="f-versions-e" role="alert" hidden/);assert.match(h,/id="envio-st" role="status" aria-live="polite"/)});
test('Privacidad describe el envío de mods y ya no dice que no hay formularios',()=>{
  const h=rd('privacidad/index.html');assert.match(h,/<h2>Envío de mods<\/h2>/);assert.match(h,/No pedimos correo/);assert.match(h,/no se publica en la web hasta que lo revisamos/);
  assert.ok(!/ni formularios propios/.test(h))});
test('netlify.toml: los commits «Borrador de envío» no lanzan despliegue y el resto sigue igual',()=>{
  const t=fs.readFileSync('netlify.toml','utf8');
  assert.match(t,/ignore = "git diff --quiet \$CACHED_COMMIT_REF \$COMMIT_REF -- content\/[^"]*\|\| git log -1 --pretty=%s \$COMMIT_REF \| grep -q '\^Borrador de envío'"/);
  assert.match(t,/\[functions\]\s+directory = "netlify\/functions"/)});
test('el aviso de «Borrador de envío» coincide con el mensaje de commit que crea la función',async()=>{
  const {handle}=await import('../netlify/functions/envio.mjs');let msg='';
  await handle(new Request('https://x.test/api/envio',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({title:'Mod',url:'https://a.com/m',author:'Yo',desc:'Descripción con texto suficiente.',versions:['FM27'],consent:true,ms:9999})}),'1.1.1.1',
    {store:{get:async()=>null,setJSON:async()=>{},delete:async()=>{},list:async()=>({blobs:[]})},salt:'s',token:'t',fetchFn:async(u,o)=>{msg=JSON.parse(o.body).message;return new Response('{}',{status:201})}});
  assert.ok(/^Borrador de envío/.test(msg),msg)});
// --- public/js/envio.js en un navegador simulado ---
const setup=(over={})=>{const {JSDOM}=loadJsdom();
  const dom=new JSDOM(rd('envia-tu-mod/index.html'),{url:'https://fm.example/envia-tu-mod/',runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window,calls=[];
  w.fetch=over.fetch||(async(u,o)=>{calls.push({u,o,body:JSON.parse(o.body)});return{status:200,json:async()=>({ok:true,slug:'x'})}});
  w.eval(fs.readFileSync('public/js/envio.js','utf8'));
  const d=w.document,f=d.getElementById('envio'),set=(n,v)=>{f.elements[n].value=v},submit=()=>f.dispatchEvent(new w.Event('submit',{cancelable:true,bubbles:true})),tick=()=>new Promise(r=>setTimeout(r,20));
  const fill=()=>{set('title','Marcador Pro');set('url','https://www.mediafire.com/file/a');set('author','Ferran');set('author_url','');set('desc','Un marcador nuevo con muchos datos y colores.');
    f.querySelector('input[value=FM27]').checked=true;f.elements.consent.checked=true};
  return{w,d,f,calls,set,submit,tick,fill}};
test('envio.js: muestra el formulario y no manda nada si hay errores, marcando cada campo',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const s=setup();assert.equal(s.f.hidden,false);
  s.set('url','http://inseguro.com');s.set('author_url','ftp://x');s.set('title','a');s.submit();await s.tick();
  assert.equal(s.calls.length,0);
  for(const id of ['f-title','f-url','f-author','f-author_url','f-desc','f-versions','f-consent']){const e=s.d.getElementById(id+'-e');assert.equal(e.hidden,false,id);assert.ok(e.textContent.length>3,id)}
  assert.equal(s.d.getElementById('f-title').getAttribute('aria-invalid'),'true');
  assert.equal(s.d.activeElement.id,'f-title','el foco va al primer error');
  assert.equal(s.d.getElementById('f-url-e').textContent,s.f.getAttribute('data-m-https'))});
test('envio.js: un envío correcto manda el JSON esperado, confirma y oculta los campos',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const s=setup();s.fill();s.set('web','');s.submit();await s.tick();
  assert.equal(s.calls.length,1);const c=s.calls[0];assert.equal(c.u,'/api/envio');assert.equal(c.o.method,'POST');assert.equal(c.o.headers['content-type'],'application/json');
  assert.deepEqual({...c.body,ms:0},{title:'Marcador Pro',url:'https://www.mediafire.com/file/a',author:'Ferran',author_url:'',desc:'Un marcador nuevo con muchos datos y colores.',versions:['FM27'],consent:true,web:'',ms:0});
  assert.equal(typeof c.body.ms,'number');
  const st=s.d.getElementById('envio-st');assert.equal(st.textContent,s.f.getAttribute('data-m-ok'));assert.match(st.className,/\bok\b/);assert.equal(s.f.querySelector('.envio-fields').hidden,true)});
test('envio.js: si un bot rellena el campo trampa, se manda tal cual (el servidor lo descarta)',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const s=setup();s.fill();s.set('web','http://spam');s.submit();await s.tick();assert.equal(s.calls[0].body.web,'http://spam')});
test('envio.js: errores del servidor (429, 400 con campo, 502, red caída) muestran su mensaje y dejan reintentar',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const cases=[[{status:429,json:async()=>({error:'rate'})},'rate'],[{status:502,json:async()=>({error:'upstream'})},'down'],[{status:503,json:async()=>{throw new Error('no json')}},'down'],[null,'down'],[{status:400,json:async()=>({error:'invalid',field:'url'})},'invalid']];
  for(const [resp,key] of cases){
    const s=setup({fetch:async()=>{if(!resp)throw new Error('red');return resp}});s.fill();s.submit();await s.tick();
    const st=s.d.getElementById('envio-st');assert.equal(st.textContent,s.f.getAttribute('data-m-'+key),key);assert.match(st.className,/\bbad\b/);
    assert.equal(s.f.querySelector('button[type=submit]').disabled,false,'se puede reintentar');assert.equal(s.f.querySelector('.envio-fields').hidden,false);
    if(key==='invalid'){assert.equal(s.d.getElementById('f-url').getAttribute('aria-invalid'),'true');assert.equal(s.d.getElementById('f-url-e').hidden,false)}}});
test('envio.js: mientras envía, el botón queda desactivado (no hay doble envío)',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  let release;const s=setup({fetch:()=>new Promise(r=>{release=()=>r({status:200,json:async()=>({ok:true})})})});s.fill();s.submit();await s.tick();
  assert.equal(s.f.querySelector('button[type=submit]').disabled,true);assert.equal(s.d.getElementById('envio-st').textContent,s.f.getAttribute('data-m-sending'));release();await s.tick()});
