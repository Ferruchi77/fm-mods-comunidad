// «Envía tu mod» (formulario V3.4) y «Peticiones».
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {ALLV,AM,C,I,S,SH,T,V,W,XU,esc,mods,mt,page,readDir,vk}=BX;
const {OL}=RX;
// ===== PÁGINAS DE COMUNIDAD =====
const ctaK=(hk,pk,href,bk,{ext=1,pp=null}={})=>`<div class="cta">${S(hk,null,'h2')}${S(pk,pp,'p')}<a class="btn primary" href="${href}"${ext?' target="_blank" rel="noopener"':''}${I(bk)}>${esc(T(bk))}</a></div>`;
const nl=(p,n)=>Array.from({length:n},(_,k)=>p+(k+1));
// V3.4 · formulario propio «Envía tu mod»: public/js/envio.js lo valida y lo manda a /api/envio (netlify/functions/envio.mjs), que crea un BORRADOR (nunca publica).
// Sin JavaScript el formulario no se muestra (hidden) y sale el aviso <noscript>. Los mensajes van en data-m-* ya traducidos: cada idioma tiene su propia URL.
const envioForm=()=>{
  const fld=(id,k,inner,hk)=>`<div class="fld"><label for="${id}"${I(k)}>${esc(T(k))}</label>${inner}${hk?`<small class="hint"${I(hk)}>${esc(T(hk))}</small>`:''}<small class="err" id="${id}-e" role="alert" hidden></small></div>`;
  const msgs=['req','https','short','vers','consent','invalid','rate','down'].map(k=>`data-m-${k}="${esc(T('env_e_'+k))}"`).join(' ')+` data-m-sending="${esc(T('env_sending'))}" data-m-ok="${esc(T('env_ok'))}"`;
  return `<div class="box envio-box" id="enviar">${S('sub_cta_h',null,'h2')}${S('sub_cta_p',null,'p')}
<form class="envio" id="envio" method="post" action="/api/envio" novalidate hidden ${msgs}><div class="envio-fields">
${fld('f-title','env_title','<input id="f-title" name="title" type="text" maxlength="100" required autocomplete="off">')}
${fld('f-url','env_url','<input id="f-url" name="url" type="url" maxlength="500" required inputmode="url" placeholder="https://" autocomplete="off">','env_url_h')}
${fld('f-author','env_author','<input id="f-author" name="author" type="text" maxlength="80" required autocomplete="nickname">')}
${fld('f-author_url','env_author_url','<input id="f-author_url" name="author_url" type="url" maxlength="300" inputmode="url" placeholder="https://" autocomplete="off">')}
${fld('f-desc','env_desc','<textarea id="f-desc" name="desc" rows="6" maxlength="2000" required></textarea>','env_desc_h')}
<div class="fld"><fieldset class="vers" id="f-versions"><legend${I('env_vers')}>${esc(T('env_vers'))}</legend>${ALLV.map(v=>`<label class="vchk"><input type="checkbox" name="versions" value="${esc(vk(v).toUpperCase())}"><span>${esc(v)}</span></label>`).join('')}</fieldset><small class="err" id="f-versions-e" role="alert" hidden></small></div>
<div class="hp" aria-hidden="true"><label>Web <input type="text" name="web" tabindex="-1" autocomplete="off"></label></div>
<div class="fld"><label class="cons"><input type="checkbox" id="f-consent" name="consent" required><span data-i18n-html="env_consent">${T('env_consent')}</span></label><small class="err" id="f-consent-e" role="alert" hidden></small></div>
<button class="btn primary" type="submit"${I('env_send')}>${esc(T('env_send'))}</button></div>
<p class="envio-st" id="envio-st" role="status" aria-live="polite" tabindex="-1"></p></form>
<noscript>${SH('env_noscript',{email:C.email},'p')}</noscript>
${C.submit?`<p class="envio-fb" data-i18n-html="env_fallback" data-p="${esc(JSON.stringify({url:C.submit}))}">${T('env_fallback',{url:esc(C.submit)})}</p>`:''}
<script src="/js/envio.js?v=${V.envio}" defer></script></div>`};
W(`${OL}/envia-tu-mod/index.html`,page({path:'/envia-tu-mod/',title:T('seo_sub_t',{name:C.name}),
 desc:T('seo_sub_d'),
 body:`<div class="wrap prose">${S('sub_h1',null,'h1')}
${S('sub_lead',{name:C.name},'p','lead')}
${envioForm()}
${S('sub_seek_h',null,'h2')}
<div class="cards3">${[1,2,3,4].map(n=>`<div class="box">${S('sub_c'+n+'_h',null,'h3')}${S('sub_c'+n+'_p',null,'p')}</div>`).join('')}</div>
${S('sub_req_h',null,'h2')}
<ul class="checks">${nl('sub_r',7).map(k=>S(k,null,'li')).join('')}</ul>
${S('sub_no_h',null,'h2')}
<ul class="checks no">${nl('sub_n',3).map(k=>S(k,null,'li')).join('')}</ul>
${S('sub_how_h',null,'h2')}
<ol class="steps4">${nl('sub_s',4).map(k=>SH(k,null,'li')).join('')}</ol>
${S('sub_fix_h',null,'h2')}${SH('sub_fix_p',{email:C.email,xurl:XU},'p')}
${SH('sub_end',null,'p')}</div>`}));

const REQ=readDir('content/peticiones').sort((a,b)=>new Date(b.date||0)-new Date(a.date||0));
const ST={abierta:['st_open','b-azul'],desarrollo:['st_dev','b-amarillo'],completada:['st_done','b-verde']};
const reqItem=r=>{const st=ST[r.status]||ST.abierta,mod=r.mod&&mods.find(m=>m.slug===r.mod);
  return `<div class="req"><div><span class="b ${st[1]}">${S(st[0])}</span></div><div><h3>${esc(r.title)}</h3>${r.description?`<p>${esc(r.description)}</p>`:''}${mod?`<p><a href="/mod/${mod.slug}/"${I('req_see',{t:mt(mod)})}>${esc(T('req_see',{t:mt(mod)}))}</a></p>`:''}</div></div>`};
const reqOpen=REQ.filter(r=>r.status!=='completada'),reqDone=REQ.filter(r=>r.status==='completada');
const reqUrl=C.requests||XU;
W(`${OL}/peticiones/index.html`,page({path:'/peticiones/',title:T('seo_req_t',{name:C.name}),
 desc:T('seo_req_d'),
 body:`<div class="wrap prose">${S('req_h1',null,'h1')}
${S('req_lead',null,'p','lead')}
${ctaK('req_cta_h',C.requests?'req_cta_p_form':'req_cta_p_x',reqUrl,C.requests?'req_cta_btn_form':'req_cta_btn_x',{pp:{x:C.x}})}
${C.requestsEmbed?`<iframe class="embed" src="${esc(C.requestsEmbed)}" ${AM({title:'req_form_title'})} loading="lazy">…</iframe>`:''}
${S('req_ex_h',null,'h2')}
<div class="cards3">${[1,2,3,4].map(n=>`<div class="box">${S('req_e'+n+'_h',null,'h3')}${S('req_e'+n+'_p',null,'p')}</div>`).join('')}</div>
${S('req_how_h',null,'h2')}
<ul class="checks">${[1,2,3].map(n=>S('req_t'+n,null,'li')).join('')}${SH('req_t4',null,'li')}</ul>
${SH('req_note',null,'p')}
${reqOpen.length?`${S('req_open_h',null,'h2')}${reqOpen.map(reqItem).join('')}`:''}
${reqDone.length?`${S('req_done_h',null,'h2')}${reqDone.map(reqItem).join('')}`:''}</div>`}));
return {nl};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['ALLV','AM','C','I','S','SH','T','V','W','XU','esc','mods','mt','page','readDir','vk'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL'];   // lo que lee de RX (la página que se genera)
module.exports.provides=['nl'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
