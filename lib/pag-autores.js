// Una página por autor (/autor/<slug>/).
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {AUTHORS,C,I,S,SITE,T,W,card,esc,mods,mt,norm,page}=BX;
const {OL}=RX;
// AUTORES: una página por autor de la colección «Autores» que tenga mods publicados (/autor/<slug>/)
const nk=s=>norm(String(s||'').trim());
const authPages=Object.entries(AUTHORS).map(([slug,a])=>({slug,a,ms:mods.filter(m=>m.auth.some(x=>nk(x.name)===nk(a.name)))})).filter(x=>x.ms.length);
SITE.authPages=authPages;
for(const {slug,a,ms} of authPages){
 const url=`/autor/${slug}/`,ext=/^https?:/i.test(a.url||'');
 W(`${OL}${url}index.html`,page({path:url,title:T('seo_auth_t',{a:a.name,name:C.name}),
  desc:T(ms.length===1?'seo_auth_d_one':'seo_auth_d_other',{n:ms.length,a:a.name,l:ms.slice(0,3).map(mt).join(', ')}).slice(0,155),
  ld:{'@context':'https://schema.org','@type':'Person',name:a.name,url:ext?a.url:undefined,sameAs:ext?[a.url]:undefined},
  wide:1,body:`<div class="wrap">${S('auth_h1',{n:a.name},'h1')}<p class="meta">${S(ms.length===1?'count_one':'count_other',{n:ms.length})}${ext?` · <a href="${esc(a.url)}" target="_blank" rel="noopener nofollow"${I('auth_profile')}>${esc(T('auth_profile'))}</a>`:''}</p>${S('results_h2',null,'h2','sr')}<div class="grid">${ms.map(m=>card(m)).join('')}</div></div>`}));
}
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['AUTHORS','C','I','S','SITE','T','W','card','esc','mods','mt','norm','page'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL'];   // lo que lee de RX (la página que se genera)
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
