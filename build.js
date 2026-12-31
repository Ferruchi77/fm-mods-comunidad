// Generador estático sin dependencias: lee content/mods/*.json y crea /dist
const fs=require('fs'),p=require('path');
// ====== AJUSTES (edita solo esto) ======
const C={
  name:'FM Mods Comunidad',
  url:process.env.URL||(process.env.VERCEL_PROJECT_PRODUCTION_URL&&'https://'+process.env.VERCEL_PROJECT_PRODUCTION_URL)||'https://fmmodscomunidad.com',
  x:'FMModsComunidad',
  kofi:'https://ko-fi.com/fmmodscomunidad',      // Ko-fi / Buy Me a Coffee / PayPal.me
  domain:'',                                // V3.2 · dominio propio sin https:// (p. ej. 'fmmodscomunidad.com'). Si Netlify ya lo tiene como principal, la variable URL manda y esto no hace falta
  analytics:process.env.ANALYTICS!==undefined?process.env.ANALYTICS:'goatcounter:fmmods',      // V3.2/V3.3 · estadísticas SIN cookies (GoatCounter: fmmods.goatcounter.com). La variable de entorno ANALYTICS manda; ANALYTICS vacía = sin script. Formatos: 'goatcounter:CODIGO' · 'plausible:tudominio.com' · 'umami:ID_DEL_SITIO@cloud.umami.is' · 'cloudflare:TOKEN'
  adsense:/^ca-pub-\d{16}$/.test(process.env.ADSENSE||'')?process.env.ADSENSE:'',   // 'ca-pub-XXXXXXXXXXXXXXXX' cuando te aprueben AdSense. Se activa con la variable de entorno ADSENSE (si no tiene ese formato, se ignora)
  adsCsp:process.env.ADS_CSP==='enforce'?'enforce':'report',   // con AdSense: 'report' (por defecto) envía la CSP como Content-Security-Policy-Report-Only (avisa en la consola pero no bloquea anuncios); ADS_CSP=enforce la aplica
  email:'fmmodscomunidad@gmail.com',            // recibe los "enlace caído"
  requests:'',       // formulario de peticiones (otro Google Form). Si lo dejas vacío, se pide por X
  requestsEmbed:'',  // opcional: URL de "incrustar" del formulario para verlo dentro de la página
  version:'V3.22',   // versión del proyecto, formato V<mayor>.<menor> (V2.3 → V2.4 → … → V3.16 → V3.17). Súbela en cada entrega: sale en el pie de la web y en el panel
  reload:['FM24'],   // versiones de FM en las que hay que recargar el skin/caché (en el resto el juego lo hace solo)
  slots:{'bajo-titulo':/^\d{6,12}$/.test(process.env.SLOT_BAJO_TITULO||'')?process.env.SLOT_BAJO_TITULO:'','junto-descarga':/^\d{6,12}$/.test(process.env.SLOT_JUNTO_DESCARGA||'')?process.env.SLOT_JUNTO_DESCARGA:''}, // IDs de bloque de anuncio (data-ad-slot) de AdSense
  submit:'https://forms.gle/MRgz9tF5xXea5EAn8'   // V3.4 · respaldo: formulario externo de Google que se ofrece DEBAJO del formulario propio de /envia-tu-mod/. Vacío ('') = sin respaldo
};
if(C.domain&&!process.env.URL)C.url='https://'+String(C.domain).trim().replace(/^https?:\/\//i,'').replace(/\/+$/,'');   // V3.2: dominio propio (la variable URL de Netlify manda sobre esto)
// ====== A PARTIR DE AQUÍ (V3.6): el generador está dividido en lib/*.js. No hace falta tocarlo para cambiar ajustes. ======
// Cada módulo recibe el contexto compartido BX (todo lo que han creado los anteriores) y devuelve lo que usan los siguientes.
// El orden importa: es el mismo en que estaba el código cuando era un solo archivo. Las páginas (pag-*.js) reciben además RX
// (lo de la página que se está generando: idioma, carpeta de salida, funciones locales).
const BX={fs,p,C};
const ORDEN=require('./lib/orden.js');
// V3.14 · COD-06: cada módulo declara lo que necesita y lo que aporta; si falta algo o devuelve otra cosa, falla aquí con el nombre del módulo (en vez de un «undefined» más tarde).
const cargar=(n,RX)=>{const m=require('./lib/'+n+'.js'),T=RX||BX,falta=[...(m.needs||[]).filter(k=>!(k in BX)),...(m.needsRx||[]).filter(k=>!(RX&&k in RX))];
  if(falta.length)throw new Error(`lib/${n}.js necesita «${falta.join('», «')}» y ningún módulo anterior lo ha creado`);
  const r=m(BX,RX),dado=Object.keys(r).sort().join(),dec=[...(m.provides||[])].sort().join();
  if(dado!==dec)throw new Error(`lib/${n}.js devuelve [${dado}] pero declara provides [${dec}]`);
  return Object.assign(T,r)};
for(const n of ORDEN.BASE)cargar(n);
const PAGINAS=ORDEN.PAGINAS;
const renderSite=Lang=>{
const RX={L:Lang};
BX.CUR=Lang;BX.BASE=BX.LM[Lang].slug?'/'+BX.LM[Lang].slug:'';BX.F.setLocale(BX.LM[Lang].loc);RX.OL=BX.OUT+BX.BASE;
for(const c of Object.values(BX.CATS)){c.n=(c.t&&c.t[Lang])||c.n0;c.s=c.u[Lang];c.note=c.app[Lang]}
for(const n of PAGINAS)cargar(n,RX);
};
for(const Lang of BX.LANGS)renderSite(Lang);
BX.CUR='es';BX.BASE='';BX.F.setLocale('es-ES');for(const c of Object.values(BX.CATS)){c.n=c.n0;c.s=c.u.es;c.note=c.app.es}
for(const n of ORDEN.FINAL)cargar(n);
