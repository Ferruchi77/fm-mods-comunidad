/* Tokenizador del marcado de texto enriquecido de las fichas (V3.14 · COD-02). UNA sola copia de lo que antes estaba duplicado en
   ficha.js (rich(): lo que se ve en la web y en la vista previa) y richtext.js (el editor del panel):
     · esc(s)                 escapa el texto (siempre ANTES de aplicar el formato: nada del texto puede inyectar HTML)
     · line(raw)              clasifica una línea: {k:'ul',t} («- » o «• ») · {k:'ol',n,t} («1. », «2) »…) · {k:'blank'} · {k:'p'}
     · inline(s,fmt,open)     escapa, aparta los enlaces [texto](https://…) (para que un «_» o «*» de la URL no rompa el formato), aplica fmt()
                              (el formato propio de cada uso: color, negrita…) y vuelve a poner los enlaces con open(url) … </a>
   Archivo UMD sin dependencias: lo cargan ficha.js y richtext.js (require en Node, window.FMMarcado en el navegador). */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FMMarcado=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const esc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const LINK=/\[([^\[\]\n]+?)\]\((https?:\/\/[^\s()]+)\)/g;   // [texto](https://…) · V3.0
const UL=/^\s*[-•]\s+(\S.*)$/,OL=/^\s*(\d{1,2})[.)]\s+(\S.*)$/;   // «- texto» · «1. texto» (V2.6: si no empieza en 1 se respeta el número)
const line=raw=>{const u=UL.exec(raw);if(u)return{k:'ul',t:u[1]};const o=OL.exec(raw);if(o)return{k:'ol',n:+o[1],t:o[2]};return{k:String(raw).trim()?'p':'blank'}};
const inline=(s,fmt,open)=>{const U=[];
  const r=fmt(esc(String(s).replace(/[\u0001-\u0003]/g,'')).replace(LINK,(_,t,u)=>{U.push(u);return '\u0001'+(U.length-1)+'\u0002'+t+'\u0003'}));
  return r.replace(/\u0001(\d+)\u0002/g,(_,i)=>open(U[i])).replace(/\u0003/g,'</a>')};
return{esc,LINK,line,inline}});
