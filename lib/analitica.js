// Analítica sin cookies (V3.2): script, hosts de la CSP y nombre de cada proveedor. Valor mal escrito = se ignora con aviso.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {C}=BX;
// V3.2 · analítica sin cookies. Cada proveedor: script, hosts que la CSP debe admitir y nombre para la página de Privacidad. Valor mal escrito = se ignora con aviso (la web nunca se rompe).
const ANA=(()=>{const v=String(C.analytics||'').trim();if(!v)return null;
  const m=v.match(/^(goatcounter|plausible|umami|cloudflare):(.+)$/i),k=m&&m[1].toLowerCase(),a=m?m[2].trim():'';
  const bad=()=>{console.warn(`⚠ analytics «${v}» no es válido: se ignora y la web va sin estadísticas (ver README, «Estadísticas»)`);return null};
  if(!m)return bad();
  if(k==='goatcounter'){if(!/^[a-z0-9-]{1,63}$/i.test(a))return bad();return{name:'GoatCounter',tag:`<script data-goatcounter="https://${a}.goatcounter.com/count" async src="https://gc.zgo.at/count.js"></script>`,script:['https://gc.zgo.at'],connect:[`https://${a}.goatcounter.com`]}}
  if(k==='plausible'){if(!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(a))return bad();return{name:'Plausible',tag:`<script defer data-domain="${a}" src="https://plausible.io/js/script.js"></script>`,script:['https://plausible.io'],connect:['https://plausible.io']}}
  if(k==='umami'){const u=a.match(/^([0-9a-f-]{36})@([a-z0-9.-]+\.[a-z]{2,})$/i);if(!u)return bad();return{name:'Umami',tag:`<script defer src="https://${u[2]}/script.js" data-website-id="${u[1]}"></script>`,script:[`https://${u[2]}`],connect:[`https://${u[2]}`]}}
  if(!/^[0-9a-f]{20,64}$/i.test(a))return bad();
  return{name:'Cloudflare Web Analytics',tag:`<script defer src="https://static.cloudflareinsights.com/beacon.min.js" data-cf-beacon='{"token":"${a}"}'></script>`,script:['https://static.cloudflareinsights.com'],connect:['https://cloudflareinsights.com']}})();
return {ANA};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['C'];   // lo que lee de BX al cargarse
module.exports.provides=['ANA'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
