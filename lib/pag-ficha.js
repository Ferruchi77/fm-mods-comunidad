// Fichas de mod: cajas laterales y una página por mod.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {C,R,S,STATS,T,W,XI,absImg,card,catOf,cut,donation,esc,isPaid,metaDesc,mods,mt,norm,ogImg,page,plain,tx,vk,xcta}=BX;
const {OL}=RX;
// Cajas laterales de la ficha: «¿te funciona?», compartir y relacionados
const qe=encodeURIComponent;
const worksBox=m=>m.vers.length?`<div class="box works" data-works="${m.slug}">${S('works_h',null,'h2')}${m.vers.map(v=>`<div class="wk" data-ver="${esc(vk(v).toUpperCase())}"><span class="vchip">${esc(v)}</span><span class="wk-s meta" data-wsum>${esc(T('works_none'))}</span><span class="wk-b"><button class="btn small" type="button" data-w="ok" aria-pressed="false"><span class="ic ic-up" aria-hidden="true"></span> ${S('works_yes')}</button><button class="btn small" type="button" data-w="ko" aria-pressed="false"><span class="ic ic-down" aria-hidden="true"></span> ${S('works_no')}</button></span></div>`).join('')}<p class="meta wk-thx" role="status" hidden>${S('works_thanks')}</p><p class="meta" data-stats-off hidden>${esc(T('stats_off'))}</p></div>`:'';
const shareBox=m=>{const u=C.url+BX.BASE+'/mod/'+m.slug+'/',t=T('share_text',{t:mt(m)});
  return `<div class="box share">${S('share_h',null,'h2')}<div class="share-b"><button class="btn small" type="button" data-i18n="share_copy" data-copy="${esc(u)}">${esc(T('share_copy'))}</button><a class="btn small" href="https://x.com/intent/post?text=${qe(t)}&url=${qe(u)}" target="_blank" rel="noopener">${XI}${S('share_x')}</a><a class="btn small" href="https://wa.me/?text=${qe(t+' '+u)}" target="_blank" rel="noopener">WhatsApp</a></div></div>`};
const relatedBox=m=>{const sc=x=>x.cats.filter(c=>m.cats.includes(c)).length*2+x.auth.filter(a=>m.auth.some(b=>norm(a.name)===norm(b.name))).length*3+x.vers.filter(v=>m.vers.includes(v)).length;
  const L=mods.filter(x=>x!==m).map(x=>({x,s:sc(x)})).filter(o=>o.s>0).sort((a,b)=>b.s-a.s||new Date(b.x.date||0)-new Date(a.x.date||0)).slice(0,4).map(o=>o.x);
  // V1.9: exactamente la misma tarjeta (card) y la misma parrilla (.feat-grid) que «Mods imprescindibles» de la portada
  return L.length?`<section class="rel-sec">${S('related_h',null,'h2')}<div class="grid feat-grid">${L.map(x=>card(x)).join('')}</div></section>`:''};

// FICHAS
for(const m of mods){
 if(m.cover&&/\.avif(\?|$)/i.test(m.cover))console.warn(`⚠ ${m.slug}: la portada es AVIF y X/WhatsApp no la muestran; para la vista previa se usa otra imagen. Súbela en JPG, PNG o WebP.`);
 const cn=m.cats.map(catOf),url=`/mod/${m.slug}/`;
 W(`${OL}${url}index.html`,page({path:url,img:ogImg(m),type:'article',imgAlt:T('seo_cover',{t:mt(m)}),title:`${mt(m)} (${m.vers.join(', ')}) | ${C.name}`,
  desc:metaDesc(m),
  ld:[{'@context':'https://schema.org','@type':'SoftwareApplication',applicationCategory:'GameApplication',operatingSystem:'Windows, macOS, Linux',...(isPaid(m)?{}:{offers:{'@type':'Offer',price:0,priceCurrency:'EUR'}}),name:mt(m),description:cut(plain(tx(m.description)),300),author:m.auth.map(a=>({'@type':'Person',name:a.name,url:/^https?:/i.test(a.url||'')?a.url:undefined})),datePublished:m.date,dateModified:(m.upd[0]&&m.upd[0].date)||m.date,image:m.cover?absImg(m.cover):undefined,genre:cn.map(x=>x.n),url:C.url+BX.BASE+url,...(()=>{const st=STATS[m.slug];return st&&st.ratingCount>=3?{aggregateRating:{'@type':'AggregateRating',ratingValue:+(st.ratingSum/st.ratingCount).toFixed(1),ratingCount:st.ratingCount,bestRating:5,worstRating:0.5}}:{}})()},
   {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:T('crumb_home'),item:C.url+BX.BASE+'/'},...(m.cats[0]?[{'@type':'ListItem',position:2,name:cn[0].n,item:C.url+BX.BASE+'/categoria/'+m.cats[0]+'/'}]:[]),{'@type':'ListItem',position:m.cats[0]?3:2,name:mt(m)}]}],
  dlbar:1,body:R.detail(m,{extras:donation('ficha','compact')+worksBox(m)+shareBox(m)+xcta(),below:relatedBox(m)})+R.dlBar(m,{paid:isPaid(m)})}));
}
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['C','R','S','STATS','T','W','XI','absImg','card','catOf','cut','donation','esc','isPaid','metaDesc','mods','mt','norm','ogImg','page','plain','tx','vk','xcta'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL'];   // lo que lee de RX (la página que se genera)
module.exports.late=['BASE'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
