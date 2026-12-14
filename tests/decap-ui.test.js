// V3.14 · COD-14 · public/admin/ui.js depende de la estructura interna de Decap (ids, clases, Toastify). Dos redes de seguridad:
//  1) la versión de Decap está FIJADA (sin ^) y coincide con package-lock.json: no cambia sola; Dependabot propone la subida y estas pruebas la validan;
//  2) un test de humo en jsdom con el DOM que Decap pinta (tabs, etiquetas de estado, aviso de campos que faltan).
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs');
const pkg=JSON.parse(fs.readFileSync('package.json','utf8')),lock=JSON.parse(fs.readFileSync('package-lock.json','utf8'));
const UI=fs.readFileSync('public/admin/ui.js','utf8');
const loadJsdom=()=>{try{return require('jsdom')}catch{return null}};

test('COD-14 · la versión de Decap está fijada (sin ^ ni ~) y coincide con package-lock.json',()=>{
  const v=pkg.devDependencies['decap-cms'];
  assert.match(v,/^\d+\.\d+\.\d+$/,'decap-cms debe ir con versión exacta: ui.js depende de su HTML interno');
  assert.equal(lock.packages[''].devDependencies['decap-cms'],v,'package-lock.json (raíz) no coincide con package.json');
  assert.equal(lock.packages['node_modules/decap-cms'].version,v,'la versión instalada en el lock no es la fijada')});
test('COD-14 · ui.js usa estos puntos internos de Decap: si Decap los cambia, el test de humo (jsdom) y esta lista son lo primero que hay que revisar',()=>{
  for(const k of ['-field-','ControlErrorsList','ControlTopbar','ControlError','Toastify__toast--error','Toastify__toast-body','#/collections/mods/'])assert.ok(UI.includes(k),'ui.js ya no usa «'+k+'»: actualiza esta lista y el test de humo')});

const FIELDS={1:['title','status','categories','fm_versions'],2:['authors','download_url'],3:['cover','description','updates']};
const html=`<!doctype html><body><div id="root"><form>${Object.values(FIELDS).flat().map(n=>`<div class="fld"><div class="css-ControlTopbar"><label>${n}</label></div><input id="${n}-field-1"></div>`).join('')}</form>
<ul><li><a href="#/collections/mods/entries/uno">🟢 Publicado</a></li><li><a href="#/collections/mods/entries/dos">🟡 Borrador / En revisión</a></li></ul>
<div class="Toastify__toast--error"><div class="Toastify__toast-body">Hay un campo obligatorio vacío</div></div></div></body>`;
const arranca=async(hash)=>{const {JSDOM}=loadJsdom();
  const dom=new JSDOM(html,{url:'https://x.test/admin/'+hash,runScripts:'outside-only',pretendToBeVisual:true}),w=dom.window;
  w.fetch=()=>Promise.reject(new Error('sin red'));w.scrollTo=()=>{};
  w.eval(fs.readFileSync('lib/estado.js','utf8'));w.eval(UI);
  await new Promise(r=>setTimeout(r,80));return w};

test('COD-14 · humo (jsdom): en una ficha aparecen las 3 pestañas y cada campo cae en la suya',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const w=await arranca('#/collections/mods/new'),d=w.document;
  assert.equal(d.querySelectorAll('.fm-tabs button[data-t]').length,3);
  for(const [tab,names] of Object.entries(FIELDS))for(const n of names){
    let e=d.querySelector(`[id^="${n}-field-"]`);while(e&&!e.dataset.fmt)e=e.parentElement;assert.equal(e&&e.dataset.fmt,tab,`${n} debe estar en la pestaña ${tab}`)}
  assert.equal(d.body.dataset.fmTab,'1');
  d.querySelector('.fm-tabs button[data-t="2"]').click();assert.equal(d.body.dataset.fmTab,'2');assert.ok(d.querySelector('.fm-tabs button[data-t="2"]').classList.contains('on'));
  w.close()});
test('COD-14 · humo (jsdom): fuera de una ficha no hay pestañas, y la lista de mods recibe su etiqueta de estado',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const w=await arranca('#/collections/mods'),d=w.document;
  assert.equal(d.querySelector('.fm-tabs'),null);
  const a=[...d.querySelectorAll('a[href*="#/collections/mods/entries/"]')];
  assert.equal(a[0].dataset.fmSt,'pub');assert.equal(a[1].dataset.fmSt,'draft');w.close()});
test('COD-14 · humo (jsdom): el aviso de Decap «campo obligatorio» se completa con la lista de lo que falta',async t=>{
  if(!loadJsdom())return t.skip('jsdom no instalado');
  const w=await arranca('#/collections/mods/new'),d=w.document;
  const top=d.querySelector('[class*="ControlTopbar"]');top.insertAdjacentHTML('beforeend','<ul class="css-ControlErrorsList"><li>Este campo es obligatorio</li></ul>');
  await new Promise(r=>setTimeout(r,80));
  assert.match(d.querySelector('.Toastify__toast--error .fm-miss').textContent,/Falta por revisar \(1\)/);w.close()});
