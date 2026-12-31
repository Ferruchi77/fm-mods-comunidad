// V3.17 · TST-02 · public/js/app.js EJECUTADO en jsdom sobre el HTML REAL compilado (tests/_sitio.js), con fetch simulado.
// Sustituye a las aserciones por regex sobre el código fuente de app.js: aquí se comprueba lo que el visitante ve y lo que se guarda/envía.
// Las expectativas se calculan desde el propio DOM (p. ej. «las tarjetas cuyo data-v incluye FM27»), no desde slugs fijos del contenido.
// Sin jsdom (npm ci no ejecutado) estas pruebas se saltan igual que las de envio-form/decap-ui; tests/dependencias.test.js hace que esa ausencia falle en el CI.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path'),{sitio}=require('./_sitio.js');
const loadJsdom=()=>{try{return require('jsdom')}catch{return null}};
const sleep=ms=>new Promise(r=>setTimeout(r,ms)),resp=(cuerpo,ok=true)=>({ok,status:ok?200:500,json:async()=>cuerpo});
const FICHA=(()=>{let s;return()=>{if(s)return s;const {OUT}=sitio(),L=JSON.parse(fs.readFileSync(p.join(OUT,'data/search.json'),'utf8'));
  s=L.map(m=>m.s).find(x=>{const h=fs.readFileSync(p.join(OUT,'mod',x,'index.html'),'utf8');return h.includes('data-works=')&&h.includes('data-rate=')&&h.includes('data-like=')&&h.includes('data-dlc=')});
  assert.ok(s,'ninguna ficha tiene a la vez «me gusta», valoración, «¿te funciona?» y descarga');return s}})();

// Abre una página compilada en jsdom. o: {url, ls (localStorage previo), antes(w), stats, statsCae, statsOk, post(body)→respuesta, search}
const abre=async(ruta,o={})=>{
  const {JSDOM,VirtualConsole}=loadJsdom(),{OUT}=sitio(),errores=[],vc=new VirtualConsole();
  vc.on('jsdomError',e=>{if(e.type==='unhandled exception'||(!e.type&&!/^Not implemented|Could not parse CSS/.test(e.message)))errores.push(e.message)});   // solo cuentan las excepciones del código (no «not implemented» ni CSS que jsdom no entiende)
  const html=fs.readFileSync(p.join(OUT,ruta),'utf8');
  const dom=new JSDOM(html,{url:'https://fm.example'+(o.url||'/'+ruta.replace(/index\.html$/,'')),runScripts:'outside-only',pretendToBeVisual:true,virtualConsole:vc}),w=dom.window,d=w.document,llamadas=[];
  w.fetch=async(url,init={})=>{const m=(init.method||'GET').toUpperCase(),u=String(url),body=init.body?JSON.parse(init.body):null;llamadas.push({u,m,body});
    if(u==='/api/stats'&&m==='GET'){if(o.statsCae)throw new Error('sin red');return resp(o.stats||{},o.statsOk!==false)}
    if(u==='/api/stats'&&m==='POST')return o.post?o.post(body):resp(null,false);
    if(u==='/data/search.json')return resp(o.search||JSON.parse(fs.readFileSync(p.join(OUT,'data/search.json'),'utf8')));
    return resp(null,false)};
  w.Element.prototype.scrollIntoView=function(){};w.scrollTo=()=>{};
  d.addEventListener('click',e=>{if(e.target.closest&&e.target.closest('a[href]'))e.preventDefault()},true);   // jsdom no navega: evita avisos de «navigation not implemented»
  for(const [k,v] of Object.entries(o.ls||{}))w.localStorage.setItem(k,JSON.stringify(v));
  const scripts=[...d.querySelectorAll('script')].filter(s=>s.type!=='application/ld+json');
  for(const s of scripts.filter(s=>!s.src))w.eval(s.textContent);          // scripts en línea (FM_REN, tema…)
  if(o.antes)o.antes(w);
  for(const s of scripts.filter(s=>s.src))w.eval(fs.readFileSync(p.join(OUT,new URL(s.src).pathname),'utf8'));   // los «defer», en orden de documento
  await sleep(20);
  const ls=k=>{const v=w.localStorage.getItem(k);return v==null?undefined:JSON.parse(v)},raw=k=>w.localStorage.getItem(k);   // ls: valores en JSON (ls.set de app.js); raw: tema y plegado se guardan como texto suelto
  const click=(el,init={})=>el.dispatchEvent(new w.MouseEvent('click',{bubbles:true,cancelable:true,...init}));
  const cambia=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('change',{bubbles:true}))};
  const escribe=(el,v)=>{el.value=v;el.dispatchEvent(new w.Event('input',{bubbles:true}))};
  const tecla=(el,key)=>el.dispatchEvent(new w.KeyboardEvent('keydown',{key,bubbles:true,cancelable:true}));
  const $=s=>d.querySelector(s),$$=s=>[...d.querySelectorAll(s)],posts=()=>llamadas.filter(c=>c.m==='POST');
  return{w,d,$,$$,ls,raw,click,cambia,escribe,tecla,sleep,llamadas,posts,errores,cierra:()=>w.close()}};
const con=(ruta,o,f)=>async t=>{if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre(ruta,o);try{await f(s)}finally{s.cierra()}};
const vis=s=>s.$$('#grid .card:not([hidden])'),slugs=els=>els.map(c=>c.dataset.slug);
const tiene=(c,attr,v)=>c.dataset[attr].split(' ').includes(v);
const M='mods/index.html';

// ---------- arranque ----------
for(const [ruta,nombre] of [['index.html','portada'],[M,'catálogo'],['novedades/index.html','novedades'],['en/mods/index.html','catálogo en inglés']])
  test(`app.js arranca sin excepciones en ${nombre}`,async t=>{if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre(ruta);try{assert.deepEqual(s.errores,[])}finally{s.cierra()}});
test('app.js arranca sin excepciones en una ficha',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre(`mod/${FICHA()}/index.html`);try{assert.deepEqual(s.errores,[])}finally{s.cierra()}});

// ---------- catálogo: filtros ----------
test('filtro de versión: solo quedan las fichas de esa versión; el contador, la URL y «Limpiar filtros» lo reflejan',con(M,{},async s=>{
  const cards=s.$$('#grid .card'),vers=s.$$('#ver option').map(o=>o.value).filter(Boolean),n=v=>cards.filter(c=>tiene(c,'v',v)).length;
  const v=vers.filter(x=>n(x)>0&&n(x)<=50).sort((a,b)=>n(a)-n(b))[0];assert.ok(v,'alguna versión con 1-50 fichas');
  assert.equal(s.$('#reset').hidden,true,'sin filtros no hay botón de limpiar');
  s.cambia(s.$('#ver'),v);
  assert.equal(vis(s).length,n(v));assert.ok(vis(s).every(c=>tiene(c,'v',v)));
  assert.match(s.$('#count').textContent,new RegExp(`^${n(v)} mod`));assert.equal(s.w.location.search,'?ver='+v);assert.equal(s.$('#reset').hidden,false);
  s.click(s.$('#reset'));assert.equal(vis(s).length,Math.min(50,cards.length));assert.equal(s.w.location.search,'');assert.equal(s.$('#reset').hidden,true)}));

test('las píldoras de versión se crean desde el <select>, lo ocultan y lo mantienen sincronizado',con(M,{},async s=>{
  const op=s.$$('#ver option'),pills=s.$$('.vpills .vp');assert.equal(pills.length,op.length);assert.equal(s.$('#ver').closest('.vsel').hidden,true);
  const cards=s.$$('#grid .card'),v=op.map(o=>o.value).filter(x=>x&&cards.some(c=>tiene(c,'v',x))).pop(),pill=pills.find(b=>b.dataset.v===v);
  s.click(pill);assert.equal(s.$('#ver').value,v);assert.ok(pill.classList.contains('on'));assert.equal(pill.getAttribute('aria-pressed'),'true');
  assert.ok(vis(s).every(c=>tiene(c,'v',v)));assert.equal(pills.filter(b=>b.getAttribute('aria-pressed')==='true').length,1)}));

test('categoría: pulsar una píldora filtra, marca la activa y «Limpiar filtros» la quita',con(M,{},async s=>{
  const cards=s.$$('#grid .card'),n=c=>cards.filter(x=>tiene(x,'c',c)).length,a=s.$$('a[data-cat]').find(x=>n(x.dataset.cat)>0&&n(x.dataset.cat)<=50);assert.ok(a);
  const cat=a.dataset.cat;s.click(a);
  assert.equal(vis(s).length,n(cat));assert.ok(vis(s).every(c=>tiene(c,'c',cat)));assert.equal(s.w.location.search,'?cat='+JSON.parse(s.$(`button[data-cat="${cat}"]`).dataset.u).es);
  assert.ok(s.$$('[data-cat]').filter(b=>b.classList.contains('on')).every(b=>b.dataset.cat===cat));
  s.click(s.$('#reset'));const on=s.$$('[data-cat].on');assert.equal(on.length,1,'solo queda marcada «Todas»');assert.equal(on[0].dataset.cat,'');assert.equal(vis(s).length,Math.min(50,cards.length))}));

test('búsqueda en el catálogo: sin mayúsculas ni acentos, con retardo, y la consulta queda en la URL',con(M,{},async s=>{
  const cards=s.$$('#grid .card'),t=cards[0].dataset.t.split(/[^a-z0-9]+/).find(x=>x.length>=4);assert.ok(t);
  const esp=cards.filter(c=>c.dataset.t.includes(t));
  s.escribe(s.$('#q'),t.toUpperCase());assert.equal(vis(s).length,Math.min(50,cards.length),'antes del retardo (120 ms) no filtra');
  await s.sleep(220);assert.equal(vis(s).length,Math.min(50,esp.length));assert.ok(vis(s).every(c=>c.dataset.t.includes(t)));assert.equal(s.w.location.search,'?q='+t.toUpperCase())}));

test('sin resultados: aparece el estado vacío con la búsqueda en el mensaje, y se recupera al limpiar',con(M,{},async s=>{
  s.escribe(s.$('#q'),'zzzzqqxx');await s.sleep(220);
  assert.equal(vis(s).length,0);assert.equal(s.$('#empty').hidden,false);assert.match(s.$('#empty-msg').textContent,/zzzzqqxx/);assert.match(s.$('#count').textContent,/^0 mods/);
  s.click(s.$('#empty-reset'));assert.equal(s.$('#empty').hidden,true);assert.ok(vis(s).length>0);assert.equal(s.$('#q').value,'')}));

test('los filtros de la URL se aplican al abrir (cat, ver, q); un valor que no existe se ignora',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const base=await abre(M),cards=base.$$('#grid .card'),a=cards[0],cat=a.dataset.c.split(' ')[0],ver=a.dataset.v.split(' ')[0];base.cierra();
  const s=await abre(M,{url:`/mods/?cat=${cat}&ver=${ver}&sort=hackeado&price=inventado`});
  try{const esp=cards.filter(c=>tiene(c,'c',cat)&&tiene(c,'v',ver));assert.equal(vis(s).length,Math.min(50,esp.length));
    assert.equal(s.$('#ver').value,ver);assert.equal(s.$('#sort').value,'','orden desconocido → el de por defecto');assert.equal(s.$('#price').value,'')}finally{s.cierra()}});

test('«Cargar más»: 50 de golpe y de 50 en 50 hasta mostrarlas todas',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre(M);
  try{const total=s.$$('#grid .card').length;if(total<=50)return t.skip('el catálogo tiene ≤50 fichas');
    assert.equal(vis(s).length,50);assert.equal(s.$('#more-w').hidden,false);assert.match(s.$('#more-n').textContent,new RegExp(`50.*${total}`));
    s.click(s.$('#more'));assert.equal(vis(s).length,Math.min(100,total));assert.equal(s.$('#more-w').hidden,total<=100)}finally{s.cierra()}});

test('vista en lista/cuadrícula: alterna, cambia el texto del botón y se recuerda entre visitas',con(M,{},async s=>{
  assert.equal(s.$('#grid').classList.contains('list'),false);s.click(s.$('#view'));
  assert.ok(s.$('#grid').classList.contains('list'));assert.equal(s.ls('fm_view'),'list');assert.equal(s.$('#view').textContent,'Vista en cuadrícula');assert.equal(s.$('#view').getAttribute('aria-pressed'),'true');
  s.click(s.$('#view'));assert.equal(s.$('#grid').classList.contains('list'),false);assert.equal(s.ls('fm_view'),'grid')}));
test('la vista elegida se aplica al volver',async t=>{if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre(M,{ls:{fm_view:'list'}});try{assert.ok(s.$('#grid').classList.contains('list'))}finally{s.cierra()}});

// ---------- catálogo: orden y estadísticas (fetch simulado) ----------
test('orden «valorados»: media ponderada (1 voto de 5★ no gana a 50 votos de 4,8★) y las tarjetas muestran sus datos',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const base=await abre(M),sl=base.$$('#grid .card').map(c=>c.dataset.slug);base.cierra();const [A,B]=[sl[10],sl[20]];
  const s=await abre(M,{stats:{[A]:{ratingSum:5,ratingCount:1},[B]:{ratingSum:240,ratingCount:50}}});
  try{s.cambia(s.$('#sort'),'valorados');const o=slugs(s.$$('#grid .card'));assert.deepEqual(o.slice(0,2),[B,A]);
    assert.doesNotMatch(s.$('#count').textContent,/no disponibles/,'con datos de la comunidad no avisa');
    const tb=s.$(`[data-s="${B}"]`);assert.equal(tb.hidden,false);assert.match(tb.textContent,/4,8/);assert.match(tb.textContent,/50/)}finally{s.cierra()}});

test('orden «descargados» y «gustados»: de más a menos; el resto conserva su orden original',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const base=await abre(M),sl=base.$$('#grid .card').map(c=>c.dataset.slug);base.cierra();const [X,Y]=[sl[40],sl[50]];
  const s=await abre(M,{stats:{[X]:{downloads:5,likes:90},[Y]:{downloads:500,likes:3}}});
  try{s.cambia(s.$('#sort'),'descargados');assert.deepEqual(slugs(s.$$('#grid .card')).slice(0,2),[Y,X]);
    s.cambia(s.$('#sort'),'gustados');assert.deepEqual(slugs(s.$$('#grid .card')).slice(0,2),[X,Y]);
    s.cambia(s.$('#sort'),'');assert.deepEqual(slugs(s.$$('#grid .card')),sl,'sin orden: el original');assert.equal(s.ls('fm_sort'),'')}finally{s.cierra()}});

test('orden por estadísticas con el servicio caído: avisa de que no hay datos y las estadísticas «no disponibles» se muestran',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  for(const o of [{statsCae:true},{statsOk:false}]){const s=await abre(M,o);
    try{s.cambia(s.$('#sort'),'valorados');assert.match(s.$('#count').textContent,/datos de la comunidad no disponibles/);assert.ok(s.$$('[data-stats-off]').every(e=>e.hidden===false))}finally{s.cierra()}}});

test('orden «actualizados»: por fecha de última actualización, de más reciente a más antigua',con(M,{},async s=>{
  const c=s.$$('#grid .card'),pos=new Map(c.map((x,i)=>[x,i])),lm=x=>Date.parse(x.dataset.lm)||0;
  const esp=slugs([...c].sort((a,b)=>lm(b)-lm(a)||pos.get(a)-pos.get(b)));s.cambia(s.$('#sort'),'actualizados');assert.deepEqual(slugs(s.$$('#grid .card')),esp);assert.equal(s.w.location.search,'?sort=actualizados')}));

// ---------- favoritos y fichas renombradas ----------
test('favoritos: se marcan al cargar, «Mis favoritos» solo muestra esos y sin favoritos explica cómo añadirlos',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const base=await abre(M),sl=base.$$('#grid .card').map(c=>c.dataset.slug);base.cierra();
  const s=await abre(M,{ls:{fm_favs:[sl[3],sl[7],'ya-no-existe']}});
  try{assert.deepEqual(slugs(s.$$('.card.is-fav')).sort(),[sl[3],sl[7]].sort());
    assert.equal(s.$('#favbar').hidden,true);s.cambia(s.$('#show'),'favs');assert.deepEqual(slugs(vis(s)).sort(),[sl[3],sl[7]].sort());assert.equal(s.$('#favbar').hidden,false)}finally{s.cierra()}
  const v=await abre(M);try{v.cambia(v.$('#show'),'favs');assert.equal(vis(v).length,0);assert.match(v.$('#empty-msg').textContent,/Aún no tienes favoritos/)}finally{v.cierra()}});

test('fichas renombradas: favoritos, «me gusta» y valoraciones del slug antiguo pasan al nuevo (y lo demás no se toca)',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  let R;const s=await abre(M,{antes:w=>{R=w.FM_REN;const [viejo]=Object.keys(R);
    w.localStorage.setItem('fm_favs',JSON.stringify([viejo,'otro']));w.localStorage.setItem('fm_likes',JSON.stringify([viejo]));
    w.localStorage.setItem('fm_rate',JSON.stringify({[viejo]:4,otro:3}));w.localStorage.setItem('fm_rate_sync',JSON.stringify({[viejo]:1}))}});
  try{const [viejo]=Object.keys(R),nuevo=R[viejo];
    assert.deepEqual(s.ls('fm_favs'),[nuevo,'otro']);assert.deepEqual(s.ls('fm_likes'),[nuevo]);
    assert.deepEqual(s.ls('fm_rate'),{otro:3,[nuevo]:4});assert.deepEqual(s.ls('fm_rate_sync'),{[nuevo]:1});assert.deepEqual(s.errores,[])}finally{s.cierra()}});

test('sin fichas renombradas en el navegador no se reescribe nada en localStorage',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const s=await abre(M,{ls:{fm_favs:['a','b']}});try{assert.deepEqual(s.ls('fm_favs'),['a','b']);assert.equal(s.ls('fm_likes'),undefined)}finally{s.cierra()}});

// ---------- búsqueda en vivo (sugerencias) ----------
const buscaTermino=async()=>{const {OUT}=sitio(),L=JSON.parse(fs.readFileSync(p.join(OUT,'data/search.json'),'utf8')),nm=x=>x.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),t=nm(L[0].t).split(/[^a-z0-9]+/).find(x=>x.length>=4);assert.ok(t,'el primer título tiene una palabra de 4+ letras');return{L,t}};   // palabra del TÍTULO de la primera ficha
test('sugerencias: con 2+ letras muestra hasta 6 fichas que coinciden, con enlace a su ficha y la coincidencia resaltada',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const {L,t:q}=await buscaTermino(),s=await abre('como-instalar/index.html');
  try{const esp=L.filter(m=>m.n.includes(q));s.escribe(s.$('#q'),q);await s.sleep(220);
    const it=s.$$('#sg .sg-i');assert.equal(it.length,Math.min(6,esp.length));assert.equal(s.$('#sg').hidden,false);assert.equal(s.$('#q').getAttribute('aria-expanded'),'true');
    for(const a of it)assert.match(a.getAttribute('href'),/^\/mod\/[^/]+\/$/);assert.ok(it.every(a=>esp.some(m=>a.getAttribute('href')==='/mod/'+m.s+'/')));
    assert.ok(s.$$('#sg mark').length>0,'resalta lo escrito')}finally{s.cierra()}});

test('sugerencias: una sola letra no busca; sin coincidencias muestra «sin resultados»; Escape cierra',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const s=await abre('como-instalar/index.html');
  try{s.escribe(s.$('#q'),'a');await s.sleep(220);assert.equal(s.$('#sg').hidden,true);
    s.escribe(s.$('#q'),'zzzzqqxx');await s.sleep(220);assert.equal(s.$('#sg').hidden,false);assert.equal(s.$$('#sg .sg-i').length,0);assert.match(s.$('#sg .sg-no').textContent,/zzzzqqxx/);
    s.tecla(s.$('#q'),'Escape');assert.equal(s.$('#sg').hidden,true);assert.equal(s.$('#q').getAttribute('aria-expanded'),'false')}finally{s.cierra()}});

test('sugerencias con teclado: ↓ recorre las opciones marcándolas (aria-activedescendant) y es cíclico',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const {t:q}=await buscaTermino(),s=await abre('como-instalar/index.html');
  try{s.escribe(s.$('#q'),q);await s.sleep(220);const n=s.$$('#sg .sg-i').length;assert.ok(n>=1);
    s.tecla(s.$('#q'),'ArrowDown');const on=s.$$('#sg .sg-i.on');assert.equal(on.length,1);assert.equal(on[0],s.$$('#sg .sg-i')[0]);assert.equal(on[0].getAttribute('aria-selected'),'true');assert.equal(s.$('#q').getAttribute('aria-activedescendant'),on[0].id);
    for(let i=0;i<n;i++)s.tecla(s.$('#q'),'ArrowDown');assert.equal(s.$$('#sg .sg-i.on').length,1);assert.ok(s.$$('#sg .sg-i')[0].classList.contains('on'),'tras n pulsaciones más vuelve a la primera');
    if(n>1){s.tecla(s.$('#q'),'ArrowDown');assert.ok(s.$$('#sg .sg-i')[1].classList.contains('on'));assert.ok(!s.$$('#sg .sg-i')[0].classList.contains('on'),'solo una marcada a la vez')}}finally{s.cierra()}});

test('sugerencias: el nombre del mod sale en el idioma de la página (traducción si la hay, el original si no)',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const E=[{s:'x',t:'Título ES',tt:{en:'English Title'},a:'A',v:['FM27'],c:[],cx:[],i:'/img/placeholder.svg',n:'titulo es english title'}];
  for(const [ruta,esperado] of [['como-instalar/index.html','Título ES'],['en/como-instalar/index.html','English Title']]){const s=await abre(ruta,{search:E});
    try{s.escribe(s.$('#q'),'titulo');await s.sleep(220);assert.equal(s.$('#sg .sg-t b').textContent,esperado,ruta)}finally{s.cierra()}}});

test('sugerencias: el título de una ficha con HTML se escapa (no se inserta como marcado)',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const mal=[{s:'x',t:'<img src=x onerror=alert(1)>',tt:{},a:'A&B <b>',v:['FM27'],c:[],cx:[],i:'/img/placeholder.svg',n:'inyeccion'}],s=await abre('como-instalar/index.html',{search:mal});
  try{s.escribe(s.$('#q'),'inyeccion');await s.sleep(220);const it=s.$$('#sg .sg-i');assert.equal(it.length,1);
    assert.equal(it[0].querySelectorAll('img').length,1,'solo la portada, no una <img> inyectada');assert.equal(it[0].querySelectorAll('b').length,1,'solo el título en <b>, no el <b> del autor');
    assert.ok(it[0].textContent.includes('<img src=x onerror=alert(1)>'));assert.ok(it[0].textContent.includes('A&B <b>'))}finally{s.cierra()}});

// ---------- ficha: me gusta, valoración, descargas, «¿te funciona?», favorito (votos con fetch simulado) ----------
const F=()=>`mod/${FICHA()}/index.html`;
const stats=(o={})=>({likes:0,downloads:0,ratingSum:0,ratingCount:0,...o});

test('«me gusta»: guarda en el navegador, manda like/unlike al servidor y usa los totales que devuelve',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA();
  const s=await abre(F(),{post:b=>resp(stats({likes:b.action==='like'?7:6}))});
  try{const btn=s.$('[data-like]');assert.equal(btn.getAttribute('aria-pressed'),'false');
    s.click(btn);assert.deepEqual(s.ls('fm_likes'),[slug]);assert.equal(btn.getAttribute('aria-pressed'),'true');assert.ok(btn.classList.contains('on'));
    await s.sleep(20);assert.deepEqual(s.posts().map(c=>c.body),[{slug,action:'like'}]);assert.equal(btn.querySelector('b').textContent,'7');
    s.click(btn);assert.deepEqual(s.ls('fm_likes'),[]);assert.equal(btn.getAttribute('aria-pressed'),'false');await s.sleep(20);
    assert.deepEqual(s.posts().map(c=>c.body.action),['like','unlike']);assert.equal(btn.querySelector('b').textContent,'6')}finally{s.cierra()}});

test('«me gusta» con el servidor caído: el voto se guarda y se ve igualmente (optimista), sin errores',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),s=await abre(F());
  try{s.click(s.$('[data-like]'));await s.sleep(20);assert.deepEqual(s.ls('fm_likes'),[slug]);assert.equal(s.$('[data-like] b').textContent,'1');assert.deepEqual(s.errores,[])}finally{s.cierra()}});

test('valoración: estrella entera con clic, media estrella con Mayús; guarda, manda el valor y marca el sincronizado solo si el servidor responde',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA();
  const s=await abre(F(),{post:b=>resp(stats({ratingSum:b.value,ratingCount:1}))});
  try{const st=n=>s.$(`[data-star="${n}"]`);
    s.click(st(4));assert.deepEqual(s.ls('fm_rate'),{[slug]:4});await s.sleep(20);
    assert.deepEqual(s.posts().map(c=>c.body),[{slug,action:'rate',value:4}]);assert.deepEqual(s.ls('fm_rate_sync'),{[slug]:1});
    assert.deepEqual([1,2,3,4,5].map(n=>st(n).getAttribute('aria-pressed')),['true','true','true','true','false']);
    assert.match(s.$('[data-rate] .rtxt').textContent,/4,0 de 5 · 1 voto/);assert.match(s.$('[data-rate] .rtxt').textContent,/Tu voto: 4/);
    s.click(st(4),{shiftKey:true});assert.deepEqual(s.ls('fm_rate'),{[slug]:3.5});await s.sleep(20);assert.equal(s.posts()[1].body.value,3.5);
    assert.ok(st(4).classList.contains('half'),'la 4.ª estrella queda a medias');assert.equal(st(4).getAttribute('aria-pressed'),'true');assert.equal(st(5).getAttribute('aria-pressed'),'false')}finally{s.cierra()}});

test('valoración con el servidor caído: se guarda en el navegador, se avisa de que los totales no están y NO se marca como sincronizada',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),s=await abre(F());
  try{s.click(s.$('[data-star="5"]'));await s.sleep(20);assert.deepEqual(s.ls('fm_rate'),{[slug]:5});assert.equal(s.ls('fm_rate_sync'),undefined);
    assert.match(s.$('[data-rate] .rtxt').textContent,/Tu voto: 5/);assert.deepEqual(s.errores,[])}finally{s.cierra()}});

test('cambiar la valoración no suma un voto más: corrige el total local con la diferencia',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),s=await abre(F(),{stats:{[slug]:stats({ratingSum:8,ratingCount:2})},ls:{fm_rate:{[FICHA()]:3}}});
  try{s.click(s.$('[data-star="5"]'));await s.sleep(20);assert.match(s.$('[data-rate] .rtxt').textContent,/5,0 de 5 · 2 votos/,'(8 - 3 + 5) / 2 votos = 5,0')}finally{s.cierra()}});

test('descarga: cuenta una vez por mod y navegador, muestra el aviso de agradecimiento solo la primera vez en la sesión',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),ev=[],s=await abre(F(),{post:()=>resp(stats({downloads:1})),antes:w=>{w.goatcounter={count:e=>ev.push(e)}}});
  try{const a=s.$('[data-dlc]');assert.equal(s.$('.thx').classList.contains('on'),false);
    s.click(a);await s.sleep(20);assert.deepEqual(s.posts().map(c=>c.body),[{slug,action:'download'}]);assert.deepEqual(s.ls('fm_dl'),[slug]);assert.ok(s.$('.thx').classList.contains('on'),'aparece el aviso');assert.equal(ev.length,1,'y se manda el evento a la analítica');assert.equal(ev[0].path,'ev/descarga/'+slug);
    s.click(s.$('.thx .btn:not([href])'));assert.equal(s.$('.thx').classList.contains('on'),false,'se puede cerrar');
    s.click(a);await s.sleep(20);assert.equal(s.posts().length,1,'la segunda descarga del mismo mod no se vuelve a contar');assert.equal(ev.length,2,'(el evento de analítica sí se manda en cada clic)');assert.equal(s.$('.thx').classList.contains('on'),false,'ni vuelve a salir el aviso')}finally{s.cierra()}});

test('barra de descarga móvil: se oculta mientras el botón de la caja de descarga está a la vista y reaparece cuando no',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const s=await abre(F(),{antes:w=>{w.IntersectionObserver=class{constructor(cb){w.__io=cb}observe(el){w.__visto=el}disconnect(){}}}});
  try{const bar=s.$('[data-dlbar]');assert.ok(bar);assert.equal(s.w.__visto,s.$('.dlbox .btn.big'),'observa el botón grande de la caja');
    assert.equal(bar.classList.contains('off'),false);s.w.__io([{isIntersecting:true}]);assert.ok(bar.classList.contains('off'));s.w.__io([{isIntersecting:false}]);assert.equal(bar.classList.contains('off'),false)}finally{s.cierra()}});

test('«¿Te funciona?»: un voto por versión, se puede cambiar (corrige los totales), no repite el mismo y manda cada cambio',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),s=await abre(F());
  try{const fila=s.$('.wk'),ver=fila.dataset.ver,ok=fila.querySelector('[data-w="ok"]'),ko=fila.querySelector('[data-w="ko"]'),sum=fila.querySelector('[data-wsum]');
    assert.match(sum.textContent,/Sin votos todavía/);
    s.click(ok);assert.deepEqual(s.ls('fm_works'),{[slug]:{[ver]:'ok'}});assert.match(sum.textContent,/^1 ✓ · 0 ✗$/);assert.equal(ok.getAttribute('aria-pressed'),'true');assert.equal(ko.getAttribute('aria-pressed'),'false');assert.equal(s.$('.wk-thx').hidden,false);
    s.click(ok);await s.sleep(20);assert.equal(s.posts().length,1,'repetir el mismo voto no manda nada');
    s.click(ko);assert.deepEqual(s.ls('fm_works'),{[slug]:{[ver]:'ko'}});assert.match(sum.textContent,/^0 ✓ · 1 ✗$/,'el cambio quita el voto anterior');await s.sleep(20);
    assert.deepEqual(s.posts().map(c=>c.body),[{slug,action:'works',ver,value:'ok'},{slug,action:'works',ver,value:'ko'}])}finally{s.cierra()}});

test('favorito de la ficha: añade y quita de fm_favs y cambia el estado del botón',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA(),s=await abre(F(),{ls:{fm_favs:['otro']}});
  try{const b=s.$('[data-fav]');assert.equal(b.getAttribute('aria-pressed'),'false');
    s.click(b);assert.deepEqual(s.ls('fm_favs'),['otro',slug]);assert.equal(b.getAttribute('aria-pressed'),'true');assert.ok(b.querySelector('.fav-ic').classList.contains('is-on'));
    s.click(b);assert.deepEqual(s.ls('fm_favs'),['otro']);assert.equal(b.getAttribute('aria-pressed'),'false')}finally{s.cierra()}});

test('ficha: totales de la comunidad (valoración, me gusta, descargas) se pintan al llegar /api/stats; si no responde se avisa',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');const slug=FICHA();
  const s=await abre(F(),{stats:{[slug]:stats({likes:12,downloads:340,ratingSum:45,ratingCount:10})}});
  try{assert.match(s.$('[data-fr]').textContent,/4,5/);assert.match(s.$('[data-fl]').textContent,/12/);assert.match(s.$('[data-dl]').textContent,/340/);assert.equal(s.$('[data-stats-off]').hidden,true)}finally{s.cierra()}
  const x=await abre(F(),{statsCae:true});try{assert.equal(x.$('[data-stats-off]').hidden,false)}finally{x.cierra()}});

// ---------- novedades ----------
test('novedades: el filtro por tipo muestra solo ese tipo, actualiza contador, botones y URL, y «Limpiar» lo deja todo',con('novedades/index.html',{},async s=>{
  const items=s.$$('#nv-list .nv'),n=t=>items.filter(i=>i.dataset.nt===t).length,hid=()=>items.filter(i=>!i.hidden);
  assert.equal(hid().length,items.length);assert.equal(s.$('#nv-reset').hidden,true);
  s.click(s.$('.nv-seg [data-nt="new"]'));assert.equal(hid().length,n('new'));assert.ok(hid().every(i=>i.dataset.nt==='new'));
  assert.match(s.$('#nv-count').textContent,new RegExp(`^${n('new')} novedad`));assert.equal(s.$('.nv-seg [data-nt="new"]').getAttribute('aria-pressed'),'true');assert.equal(s.$('.nv-seg [data-nt=""]').getAttribute('aria-pressed'),'false');
  assert.equal(s.w.location.search,'?t=new');assert.equal(s.$('#nv-reset').hidden,false);
  assert.ok(s.$$('#nv-list .nv-m').every(m=>m.hidden===!m.querySelector('.nv:not([hidden])')),'los meses vacíos se ocultan');
  s.click(s.$('#nv-reset'));assert.equal(hid().length,items.length);assert.equal(s.w.location.search,'')}));

test('novedades: tipo + versión combinados desde la URL; una versión o un tipo inventados se ignoran',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const base=await abre('novedades/index.html'),items=base.$$('#nv-list .nv'),ver=base.$$('#nv-ver option').map(o=>o.value).filter(Boolean)[0];base.cierra();
  const s=await abre('novedades/index.html',{url:`/novedades/?t=update&v=${ver}`});
  try{const esp=items.filter(i=>i.dataset.nt==='update'&&i.dataset.v.split(' ').includes(ver));
    assert.equal(s.$$('#nv-list .nv:not([hidden])').length,esp.length);assert.equal(s.$('#nv-ver').value,ver);assert.equal(s.$('.nv-seg [data-nt="update"]').getAttribute('aria-pressed'),'true')}finally{s.cierra()}
  const x=await abre('novedades/index.html',{url:'/novedades/?t=hackeado&v=FM99'});try{assert.equal(x.$$('#nv-list .nv:not([hidden])').length,items.length);assert.equal(x.$('#nv-ver').value,'')}finally{x.cierra()}});

// ---------- cabecera: tema y plegado ----------
test('tema: el botón alterna claro/oscuro, lo guarda y actualiza su etiqueta accesible',con('index.html',{},async s=>{
  const b=s.$('#theme'),root=s.d.documentElement,antes=b.getAttribute('aria-label');
  s.click(b);const t1=root.getAttribute('data-theme');assert.ok(['light','dark'].includes(t1));assert.equal(s.raw('fm_theme'),t1);assert.notEqual(b.getAttribute('aria-label'),antes);assert.equal(b.title,b.getAttribute('aria-label'));
  s.click(b);assert.notEqual(root.getAttribute('data-theme'),t1);assert.equal(b.getAttribute('aria-label'),antes)}));

test('portada: el botón de pausa detiene y reanuda el movimiento',con('index.html',{},async s=>{
  const b=s.$('#pt-pause');assert.ok(b);const t0=b.getAttribute('aria-label');assert.ok(s.$('.pt-slides img')&&s.$('.pt-wall[data-mods]')&&s.$('.pt-now'));
  s.w.eval(require('fs').readFileSync('public/js/portada.js','utf8'));
  s.click(b);assert.notEqual(b.getAttribute('aria-label'),t0);assert.ok(s.d.body.classList.contains('pt-off'));s.click(b);assert.equal(b.getAttribute('aria-label'),t0)}));
