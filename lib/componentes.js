// Iconos, banderas, buscador y cajas reutilizables (donación, X).
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
const {AM,C,I,LM,S,T,esc,fs,p}=BX;
const W=(f,t)=>{fs.mkdirSync(p.dirname(f),{recursive:true});fs.writeFileSync(f,t)};
const XI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>';
const TI='<svg class="ic-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9L7 7M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/></svg><svg class="ic-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>';
const KI='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h14v4.5a5.5 5.5 0 0 1-5.5 5.5h-3A5.5 5.5 0 0 1 3 13.5V9z"/><path d="M17 10.5h1.2a2.3 2.3 0 0 1 0 4.6H16.4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/><path d="M7 2.5v3M10 2.5v3M13 2.5v3" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>';
const GI='<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="2"/><path d="M3 12h18M12 3c2.6 2.7 3.9 5.7 3.9 9S14.6 18.3 12 21c-2.6-2.7-3.9-5.7-3.9-9S9.4 5.7 12 3z" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>';
const FL={
es:'<svg viewBox="0 0 30 20" preserveAspectRatio="none"><path fill="#c60b1e" d="M0 0h30v20H0z"/><path fill="#ffc400" d="M0 5h30v10H0z"/></svg>',
en:'<svg viewBox="0 0 60 30" preserveAspectRatio="none"><clipPath id="fmuj"><path d="M30 15h30v15zv15H0zH0V15zV0h30z"/></clipPath><path d="M0 0v30h60V0z" fill="#012169"/><path d="M0 0l60 30M60 0L0 30" stroke="#fff" stroke-width="6"/><path d="M0 0l60 30M60 0L0 30" clip-path="url(#fmuj)" stroke="#c8102e" stroke-width="4"/><path d="M30 0v30M0 15h60" stroke="#fff" stroke-width="10"/><path d="M30 0v30M0 15h60" stroke="#c8102e" stroke-width="6"/></svg>',
ca:'<svg viewBox="0 0 9 9" preserveAspectRatio="none"><path fill="#fcdd09" d="M0 0h9v9H0z"/><path stroke="#da121a" stroke-width="1" d="M0 1h9M0 3h9M0 5h9M0 7h9"/></svg>',
fr:'<svg viewBox="0 0 3 2" preserveAspectRatio="none"><path fill="#ed2939" d="M0 0h3v2H0z"/><path fill="#fff" d="M0 0h2v2H0z"/><path fill="#002395" d="M0 0h1v2H0z"/></svg>',
it:'<svg viewBox="0 0 3 2" preserveAspectRatio="none"><path fill="#ce2b37" d="M0 0h3v2H0z"/><path fill="#fff" d="M0 0h2v2H0z"/><path fill="#009246" d="M0 0h1v2H0z"/></svg>',
pt:'<svg viewBox="0 0 20 14" preserveAspectRatio="none"><rect width="20" height="14" fill="#009c3b"/><path d="M10 1.3 18.4 7 10 12.7 1.6 7z" fill="#ffdf00"/><circle cx="10" cy="7" r="3.2" fill="#002776"/><path d="M6.9 6.2c2-.5 4.3-.2 6.2 1" stroke="#fff" stroke-width=".55" fill="none"/></svg>'};
// V3.16 · I18N-05: la bandera inglesa lleva un clipPath con id y /en/ la pinta dos veces (botón y menú): cada uso recibe el suyo (k)
const flag=(l,k)=>FL[l].replace(/fmuj/g,'fmuj-'+k);
const XU=`https://x.com/${C.x}`;
const ad=l=>C.adsense&&C.slots[l]?`<aside class="ad" ${AM({'aria-label':'ad_label'})}><ins class="adsbygoogle" style="display:block;width:100%" data-ad-client="${C.adsense}" data-ad-slot="${C.slots[l]}" data-ad-format="auto" data-full-width-responsive="true"></ins><script>(adsbygoogle=window.adsbygoogle||[]).push({})</script></aside>`:'';
// Iconos minimalistas de las píldoras (categorías) y de la lupa
const sv=d=>`<svg viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
const CI={
 'bases-de-datos':sv('<path d="M9 3v4M15 3v4M7 7h10v5a5 5 0 0 1-10 0V7zM12 17v4"/>'),
 'dia-de-partido':sv('<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M12 5v14"/><circle cx="12" cy="12" r="2.5"/>'),
 'editor-data':sv('<ellipse cx="12" cy="6" rx="7" ry="3"/><path d="M5 6v6c0 1.7 3.1 3 7 3s7-1.3 7-3V6M5 12v6c0 1.7 3.1 3 7 3s7-1.3 7-3v-6"/>'),
 'skins':sv('<path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.4 17 3 12 3z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7.5" r="1"/><circle cx="14.5" cy="7.5" r="1"/>'),
 'app-externa':sv('<rect x="3" y="4" width="18" height="14" rx="2"/><path d="M8 21h8M12 18v3"/>')};
const ci=k=>CI[k]||sv('<circle cx="12" cy="12" r="8"/>');
const ALLI=sv('<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>');
const SI=sv('<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>');
// El buscador se pinta en la cabecera de todas las páginas salvo la portada, donde ocupa el centro del hero
const searchForm=(cls='')=>`<form class="search${cls}" action="/mods/" role="search"><input id="q" name="q" type="search" ${AM({placeholder:'search_ph','aria-label':'search_aria'})} autocomplete="off" role="combobox" aria-expanded="false" aria-controls="sg-l" aria-autocomplete="list"><div class="sg" id="sg" hidden></div></form>`;
// V3.1 · mensaje genérico (no cita cuántos mods hay); las descargas solo salen si /api/stats respondió (nunca un 0)
const donMsg=()=>{const d=typeof BX.DLTOT==='number'&&BX.DLTOT>0?new Intl.NumberFormat(LM[BX.CUR].loc).format(BX.DLTOT):'';
  return S('donate_p',null,'p')+(d?S('donate_dl',{d},'p','meta'):'')+S('donate_auth',null,'p','meta')};
// V3.12 · UI-11: UN solo componente de donación para los 5 puntos (mismo icono, texto, enlace y evento de estadísticas kofi/<lugar>).
// kind: 'btn' (cabecera) · 'box' (portada) · 'compact' (ficha, justo bajo la descarga) · 'link' (pie). El aviso tras la descarga (app.js) copia el enlace del botón de la cabecera.
const donation=(where,kind)=>{const go=`href="${esc(C.kofi)}" target="_blank" rel="noopener" data-ev="kofi/${where}"`;
  if(kind==='btn')return `<a class="x kofi" ${go} ${AM({'aria-label':'kofi_label',title:'kofi_label'})}>${KI}<span class="kt"${I('kofi_label')}>${esc(T('kofi_label'))}</span></a>`;
  if(kind==='link')return `<a ${go}${I('nav_support')}>${esc(T('nav_support'))}</a>`;
  return `<div class="box donate${kind==='compact'?' donate-c':''}"><span class="bl-ic">${KI}</span><div class="bl-b">${S(kind==='compact'?'nav_support':'donate_h2',null,'h2')}${donMsg()}</div><a class="btn primary" ${go}${I('kofi_label')}>${esc(T('kofi_label'))}</a></div>`};
const xcta=()=>`<div class="box xcta"><span class="bl-ic">${XI}</span><div class="bl-b">${S('xcta_h2',null,'h2')}${S('xcta_p',{x:C.x},'p')}</div><a class="btn" href="${XU}" target="_blank" rel="noopener">${XI}${S('xcta_btn',{x:C.x})}</a></div>`;
return {W,XI,TI,KI,FL,flag,XU,ad,ci,ALLI,SI,searchForm,donation,xcta};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['AM','C','I','LM','S','T','esc','fs','p'];   // lo que lee de BX al cargarse
module.exports.late=['CUR','DLTOT'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=['W','XI','TI','KI','FL','flag','XU','ad','ci','ALLI','SI','searchForm','donation','xcta'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
