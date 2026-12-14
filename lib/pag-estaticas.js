// Páginas legales (aviso, privacidad), 404 y «Cómo instalar».
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {ANA,C,CATS,DICT,I,S,SH,AM,T,W,esc,page,trAttr}=BX;
const {OL,nl}=RX;
// V3.12 · I18N-01: el texto de Aviso legal y Privacidad vive en locales/*.json (claves legal_*), una por bloque; aquí solo se monta. Se genera en los 6 idiomas con hreflang.
// Un bloque sin traducir (clave que falta o igual al español) es un texto PENDIENTE: se muestra el español, marcado lang="es", y avisa el build; nunca hace fallar nada.
// Los marcadores {email}, {name} y {ana} los rellena el build (C.email, C.name, nombre del proveedor de estadísticas).
const lg=k=>{const h=T(k,{email:C.email,name:C.name,ana:ANA?ANA.name:''});return BX.CUR!=='es'&&DICT[BX.CUR][k]===DICT.es[k]?`<div lang="es">${h}</div>`:h};
const legal=(s,t,h)=>W(`${OL}/${s}/index.html`,page({path:`/${s}/`,title:`${t} | ${C.name}`,desc:t,body:`<div class="wrap prose"><h1>${esc(t)}</h1>${h}</div>`}));
legal('aviso-legal',T('ft_legal'),lg('legal_aviso_titular')+lg('legal_aviso_texto'));
legal('privacidad',T('ft_privacy'),[lg('legal_priv_resp')+lg('legal_priv_intro')+lg('legal_priv_sw'),lg('legal_priv_local'),lg('legal_priv_votos'),lg('legal_priv_envio'),lg('legal_priv_alojamiento'),C.adsense?lg('legal_priv_publicidad'):'',ANA?lg('legal_priv_stats'):'',lg('legal_priv_terceros'),lg('legal_priv_derechos')].join('\n'));
// V3.12 · I18N-06: 404 propia en cada idioma (/404.html y /<idioma>/404.html). Netlify sirve /404.html por defecto; las reglas de _redirects (lib/salida.js) llevan cada /<idioma>/* a la suya.
// Sin canonical, sin hreflang, noindex y fuera del sitemap. El buscador del cuerpo envía a /mods/?q=… (la cabecera ya lleva el suyo).
W(`${OL}/404.html`,page({path:'/404.html',noindex:1,alt:false,title:T('seo_404_t',{name:C.name}),desc:T('nf_p'),
 body:`<div class="wrap prose">${S('nf_h1',null,'h1')}${S('nf_p',null,'p')}<form class="search search-hero" action="/mods/" role="search"><input name="q" type="search" ${AM({placeholder:'search_ph','aria-label':'search_aria'})} autocomplete="off"></form>
${S('nf_links',null,'h2')}<p class="hero-cta"><a class="btn primary" href="/"${I('nav_home')}>${esc(T('nav_home'))}</a><a class="btn" href="/mods/"${I('nav_mods')}>${esc(T('nav_mods'))}</a>${Object.entries(CATS).map(([k,v])=>`<a class="btn" href="/categoria/${k}/"${trAttr(v)}>${esc(v.n)}</a>`).join('')}<a class="btn" href="/como-instalar/"${I('nav_install')}>${esc(T('nav_install'))}</a><a class="btn" href="/novedades/"${I('nav_news')}>${esc(T('nav_news'))}</a></p></div>`}));


const rows=Object.values(CATS).map(c=>`<tr><td${trAttr(c)}>${esc(c.n)}</td><td>${esc(c.d)}</td><td>${c.dir?`<code>${esc(c.dir)}</code>`:'—'}</td></tr>`).join('');
W(`${OL}/como-instalar/index.html`,page({path:'/como-instalar/',title:T('seo_inst_t',{name:C.name}),desc:T('seo_inst_d'),
 body:`<div class="wrap prose">${S('inst_h1',null,'h1')}
${S('inst_intro',null,'p')}
${S('inst_before_h',null,'h2')}<ul>${nl('inst_b',5).map(k=>k==='inst_b4'?SH(k,null,'li'):S(k,null,'li')).join('')}</ul>
<div class="compat warn">${SH('inst_bep',null,'p')}</div>
${S('inst_steps_h',null,'h2')}<ol class="steps">${nl('inst_p',5).map(k=>SH(k,null,'li')).join('')}</ol>
${S('inst_where_h',null,'h2')}<div class="tbl"><table><thead><tr>${S('inst_th1',null,'th')}${S('inst_th2',null,'th')}${S('inst_th3',null,'th')}</tr></thead><tbody>${rows}</tbody></table></div>
${SH('inst_where_p',null,'p')}
${S('inst_paths_h',null,'h2')}<ul>${['inst_win','inst_mac','inst_lin'].map(k=>SH(k,null,'li')).join('')}</ul>${S('inst_year',null,'p')}
${S('inst_reload_h',null,'h2')}<ul>${nl('inst_l',3).map(k=>S(k,null,'li')).join('')}</ul>
${S('inst_prob_h',null,'h2')}<ul>${nl('inst_q',4).map(k=>SH(k,null,'li')).join('')}</ul>
<p><a class="btn primary" href="/"${I('inst_back')}>${esc(T('inst_back'))}</a></p></div>`}));
return {};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=['ANA','C','CATS','DICT','I','S','SH','AM','T','W','esc','page','trAttr'];   // lo que lee de BX al cargarse
module.exports.needsRx=['OL','nl'];   // lo que lee de RX (la página que se genera)
module.exports.late=['CUR'];   // lo que lee de BX más tarde, al ejecutarse sus funciones
module.exports.provides=[];   // lo que devuelve (pasa a BX, o a RX en las páginas)
