// Tarjeta de un mod (card) e imagen para Open Graph.
// V3.19: la tarjeta es un <article> con UN enlace en el título que se estira por toda la tarjeta (.card-link::after); así el botón de favoritos
// (revista.js) ya no queda dentro de un <a> y el lector de pantalla lee solo el título.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {AM,C,SZ_CARD,UI,authText,badges,catOf,dts,esc,exc,isPaid,lmOf,mt,norm,searchKey,srcset,thumb,trAttr,tx,vchips,vk}=BX;
const card=(m,eager)=>`<article class="card" data-slug="${m.slug}" data-lm="${esc(lmOf(m))}" data-nw="${esc(String(m.date||'').slice(0,10))}" data-p="${isPaid(m)?1:0}" data-ss="${m.screenshots.length?1:0}" data-h="${esc((()=>{try{return new URL(m.download_url).hostname.replace(/^www\./,'')}catch{return ''}})())}" data-a="${esc(m.auth.map(a=>norm(a.name).trim()).join('|'))}" data-c="${esc(m.cats.join(' '))}" data-v="${esc(m.vers.map(vk).join(' '))}" data-t="${esc(searchKey(m))}"><div class="ph"><img src="${esc(thumb(m.cover)||'/img/placeholder.svg')}"${srcset(m.cover,SZ_CARD)} alt="" loading="${eager?'eager':'lazy'}" decoding="async" width="640" height="360">${m.vers.length?`<span class="ph-v" ${AM({'aria-label':'card_vers'})}>${vchips(m)}</span>`:''}<span class="ph-b">${badges(m)}</span></div><div class="cb"><h3><a class="card-link" href="/mod/${m.slug}/">${esc(mt(m))}</a></h3><p class="by">${UI}<strong title="${esc(authText(m))}">${esc(authText(m))}</strong></p><p class="ex${m.card_text?' hook':''}">${esc(m.card_text?tx(String(m.card_text).trim()):exc(tx(m.description)))}</p><div class="cf"><span class="cat">${m.cats.map(c=>{const x=catOf(c);return `<span${trAttr(x)}>${esc(x.n)}</span>`}).join(', ')}</span>${m.upd[0]?`<time datetime="${esc(m.upd[0].date)}" data-d="short" data-pre="↻ " ${AM({title:'card_upd'})}>↻ ${dts(m.upd[0].date)}</time>`:m.date?`<time datetime="${esc(m.date)}" data-d="short">${dts(m.date)}</time>`:''}</div><p class="st" data-s="${m.slug}" hidden></p></div></article>`;

const absImg=i=>!i?C.url+'/img/og-image.jpg':/^https?:/i.test(i)?i:C.url+encodeURI(i);
const ogImg=m=>[m.cover,...m.screenshots].find(i=>i&&!/\.(avif|svg)(\?|$)/i.test(i));
return {card,absImg,ogImg};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['AM','C','SZ_CARD','UI','authText','badges','catOf','dts','esc','exc','isPaid','lmOf','mt','norm','searchKey','srcset','thumb','trAttr','tx','vchips','vk'];   // lo que lee de BX al cargarse
module.exports.provides=['card','absImg','ogImg'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
