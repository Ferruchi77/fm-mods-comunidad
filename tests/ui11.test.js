// V3.12 · UI-11: un único componente de donación y un único flujo de «reportar enlace».
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),p=require('path');
const {OUT}=require('./_sitio.js').sitio();
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};

test('UI-11 · solo lib/componentes.js escribe el enlace de Ko-fi; el resto llama a donation()',()=>{
  for(const f of fs.readdirSync('lib'))if(f!=='componentes.js')assert.ok(!/C\.kofi/.test(fs.readFileSync(p.join('lib',f),'utf8')),`${f} escribe C.kofi`);
  assert.match(fs.readFileSync('lib/componentes.js','utf8'),/const donation=\(where,kind\)=>/)});

test('UI-11 · los 5 puntos salen del componente con su evento kofi/<lugar> (aviso tras la descarga incluido) en los 6 idiomas',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    const ev=(h,w)=>(h.match(new RegExp(`data-ev="kofi/${w}"`,'g'))||[]).length,home=rd(`${pre}index.html`),fic=rd(`${pre}mod/atmosfera-360/index.html`);
    assert.equal(ev(home,'cabecera'),1,l);assert.equal(ev(home,'portada'),1,l);assert.equal(ev(home,'pie'),1,l);
    assert.equal(ev(fic,'ficha'),1,l);assert.equal(ev(fic,'cabecera'),1,l);assert.equal(ev(fic,'pie'),1,l);
    assert.ok(/<div class="box donate">/.test(home)&&/<div class="box donate donate-c">/.test(fic),l)}
  assert.ok(fs.readFileSync('public/js/aviso.js','utf8').includes("a.dataset.ev='kofi/aviso'"))});

test('UI-11 · «reportar enlace»: un solo flujo (mailto + copiar dirección), sin Gmail, Outlook ni X de reserva',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    const h=rd(`${pre}mod/atmosfera-360/index.html`),w=h.match(/<p class="rep-w">.*?<\/p>/)[0];
    assert.equal((w.match(/href="mailto:/g)||[]).length,1,`${l}: mailto`);
    assert.match(w,/<button class="btn small" type="button" data-copy="[^"@]+@[^"]+"/,`${l}: copiar dirección`);
    assert.ok(!/mail\.google|outlook|x\.com/.test(w),`${l}: sin variantes`);
    assert.equal((h.match(/class="rep-w"/g)||[]).length,1,`${l}: un solo bloque`)}
  const L=Object.fromEntries(Object.keys(PREF).map(l=>[l,JSON.parse(fs.readFileSync(`locales/${l}.json`,'utf8'))]));
  for(const l of Object.keys(L)){assert.ok(L[l].rep_copy,`${l}: rep_copy`);assert.ok(!('rep_alt' in L[l])&&!('rep_xalt' in L[l]),`${l}: claves retiradas`)}});
