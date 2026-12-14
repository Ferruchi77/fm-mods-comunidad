// Página /novedades/.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {ALLV,AM,C,I,LM,S,SH,T,W,esc,page,ups,vk}=BX;
const {OL,nvItem}=RX;
// ===== NOVEDADES (V1.9) =====
const mkey=d=>String(d).slice(0,7),mlbl=k=>{const [y,mo]=k.split('-').map(Number);return new Date(Date.UTC(y,mo-1,1)).toLocaleDateString(LM[BX.CUR].loc,{month:'long',year:'numeric',timeZone:'UTC'})};
const nNew=ups.filter(u=>u.type==='new').length,nUpd=ups.length-nNew,nVers=ALLV.filter(v=>ups.some(u=>u.m.vers.includes(v)));
const nMonths=[...new Set(ups.map(u=>mkey(u.date)))].map(k=>({k,l:ups.filter(u=>mkey(u.date)===k)}));
const nvTools=`<div class="nv-tools"><div class="nv-seg" role="group" ${AM({'aria-label':'nv_filter_aria'})}><button type="button" class="on" data-nt="" aria-pressed="true">${S('nv_f_all')} <i>${ups.length}</i></button><button type="button" data-nt="new" aria-pressed="false">${S('nv_f_new')} <i>${nNew}</i></button><button type="button" data-nt="update" aria-pressed="false">${S('nv_f_upd')} <i>${nUpd}</i></button></div><div class="selects"><label class="vsel">${S('nv_per')}<select id="nv-per"><option value=""${I('nv_per_all')}>${esc(T('nv_per_all'))}</option><option value="7">${esc(T('nv_per_7'))}</option><option value="30">${esc(T('nv_per_30'))}</option></select></label><label class="vsel">${S('f_ver')}<select id="nv-ver"><option value=""${I('f_ver_all')}>${esc(T('f_ver_all'))}</option>${nVers.map(v=>`<option value="${esc(vk(v))}">${esc(v)}</option>`).join('')}</select></label></div></div>
<p class="meta resline"><span id="nv-count" aria-live="polite">${esc(T(ups.length===1?'nv_count_one':'nv_count_other',{n:ups.length}))}</span> <button class="btn small" id="nv-reset" type="button"${I('f_reset')} hidden>${esc(T('f_reset'))}</button></p>`;
W(`${OL}/novedades/index.html`,page({path:'/novedades/',title:T('seo_news_t',{name:C.name}),
 desc:T('seo_news_d',{name:C.name}),
 body:`<div class="wrap nv-page">${S('news_h1',null,'h1')}
${S('news_lead',null,'p','lead')}
<p class="nv-sum" id="nv-sum" role="status" hidden></p>
${ups.length?`${nvTools}
<nav class="nv-jump" ${AM({'aria-label':'nv_jump_aria'})}><span class="meta"${I('nv_jump')}>${esc(T('nv_jump'))}</span>${nMonths.map(g=>`<a href="#m-${g.k}">${esc(mlbl(g.k))} <i>${g.l.length}</i></a>`).join('')}</nav>
<div id="nv-list">${nMonths.map(g=>`<section class="nv-m" id="m-${g.k}"><h2 class="month">${esc(mlbl(g.k))}</h2><ul class="nvl">${g.l.map(u=>nvItem(u)).join('')}</ul></section>`).join('')}</div>
<div id="nv-empty" class="nv-empty" role="status" hidden><p>${esc(T('nv_none'))}</p></div>`:`<p>${esc(T('news_none'))}</p>`}
${SH('news_foot',null,'p','meta')}</div>`}));
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['ALLV','AM','C','I','LM','S','SH','T','W','esc','page','ups','vk'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL','nvItem'];   // lo que lee de RX (la página que se genera)
module.exports.late=['CUR'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
