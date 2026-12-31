// Páginas de categoría y de versión de FM.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {C,CATS,LANGS,I,S,T,VPAGES,W,card,cut,esc,mods,mt,page,vslug}=BX;
const {OL}=RX;
// CATEGORÍAS y VERSIONES: páginas propias e indexables (/categoria/skins/, /version/fm27/)
const browse=(cur)=>`<div class="browse"><p class="meta">${S('browse_cat')}</p><div class="chips">${Object.entries(CATS).filter(([k])=>mods.some(m=>m.cats.includes(k))).map(([k,v])=>`<a class="${cur==='c:'+k?'on':''}" href="/categoria/${v.s}/">${esc(v.n)}</a>`).join('')}</div><p class="meta">${S('browse_ver')}</p><div class="chips">${VPAGES.map(v=>`<a class="${cur==='v:'+vslug(v)?'on':''}" href="/version/${vslug(v)}/">${esc(v)}</a>`).join('')}<a href="/">${esc(T('browse_all'))}</a></div></div>`;
const listPage=({paths,url,title,desc,h1,lead,ms,cur,name})=>W(`${OL}${url}index.html`,page({path:url,paths,title,desc:cut(desc,155),wide:1,
  ld:[{'@context':'https://schema.org','@type':'CollectionPage',name:h1,url:C.url+BX.BASE+url,numberOfItems:ms.length},{'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:T('crumb_home'),item:C.url+BX.BASE+'/'},{'@type':'ListItem',position:2,name:h1}]}],
  body:`<div class="wrap"><p class="crumb"><a href="/"${I('crumb_home')}>${esc(T('crumb_home'))}</a> / ${esc(h1)}</p><h1>${esc(h1)}</h1>${lead?`<p class="lead">${esc(lead)}</p>`:''}<p class="meta">${S(ms.length===1?'count_one':'count_other',{n:ms.length})}</p>${S('results_h2',null,'h2','sr')}<div class="grid">${ms.map(m=>card(m)).join('')}</div>${browse(cur)}</div>`}));
for(const [slug,c] of Object.entries(CATS)){const ms=mods.filter(m=>m.cats.includes(slug));if(!ms.length)continue;
  listPage({url:`/categoria/${c.s}/`,paths:Object.fromEntries(LANGS.map(l=>[l,`/categoria/${c.u[l]}/`])),cur:'c:'+slug,ms,h1:c.n,lead:c.d,title:T('seo_cat_t',{c:c.n,name:C.name}),desc:T('seo_cat_d',{c:c.n,l:ms.slice(0,4).map(mt).join(', ')})})}
for(const v of VPAGES){const ms=mods.filter(m=>m.vers.includes(v));
  listPage({url:`/version/${vslug(v)}/`,cur:'v:'+vslug(v),ms,h1:T('ver_h1',{v}),title:T('seo_ver_t',{v,name:C.name}),desc:T('seo_ver_d',{v,l:ms.slice(0,4).map(mt).join(', ')})})}
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['C','CATS','LANGS','I','S','T','VPAGES','W','card','cut','esc','mods','mt','page','vslug'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL'];   // lo que lee de RX (la página que se genera)
module.exports.late=['BASE'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
