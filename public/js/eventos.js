/* Eventos de estadísticas sin cookies (V3.2) · V3.14 · COD-07: antes vivía dentro de app.js (marcado con «// V3.2·track:start/end» para poder probarlo).
   make(win) devuelve track(nombre, lugar): solo hace algo si la página cargó un script de analítica (GoatCounter, Plausible o Umami); nunca lanza error. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FMEventos=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const make=win=>(name,place)=>{try{
  if(win.goatcounter&&typeof win.goatcounter.count==='function')win.goatcounter.count({path:'ev/'+name+(place?'/'+place:''),title:name+(place?' · '+place:''),event:true});
  else if(typeof win.plausible==='function')win.plausible(name,place?{props:{lugar:place}}:undefined);
  else if(win.umami&&typeof win.umami.track==='function')win.umami.track(name,place?{lugar:place}:undefined)}catch{}};
return{make}});
