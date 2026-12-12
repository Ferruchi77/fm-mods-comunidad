// Páginas legales (aviso, privacidad) y «Cómo instalar».
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX (global) y RX (la página que se está generando).
module.exports=function(BX,RX){
const {ANA,C,CATS,I,S,SH,T,W,esc,page,trAttr}=BX;
const {OL,nl}=RX;
// LEGALES (plantillas: revísalas y completa tus datos)
const legal=(s,t,h)=>BX.CUR==='es'&&W(`${OL}/${s}/index.html`,page({alt:false,path:`/${s}/`,title:`${t} | ${C.name}`,desc:t,body:`<div class="wrap prose"><h1>${t}</h1>${h}</div>`}));
legal('aviso-legal','Aviso Legal',`<p>Titular: Ferran — Contacto: ${C.email}.</p><p>${C.name} es un directorio no oficial de mods para Football Manager. No está afiliado a SEGA ni a Sports Interactive; todas las marcas pertenecen a sus propietarios. No alojamos archivos: enlazamos a servicios externos y no somos responsables de su contenido. Si eres autor y quieres retirar o corregir una ficha, escríbenos.</p>`);
legal('privacidad','Política de Privacidad',`<p><b>Responsable:</b> Ferran — ${C.email}.</p><p>Esta web no tiene registro de usuarios y no recoge datos que te identifiquen directamente, salvo lo que escribes en el formulario «Envía tu mod» (ver más abajo). Los enlaces de «Reportar enlace caído» abren tu cliente de correo.</p><p>La web instala un <i>service worker</i> que guarda en tu navegador copias de las páginas y recursos ya visitados para abrir más rápido y funcionar sin conexión; puedes borrarlas desde los ajustes del navegador.</p>
<h2>Datos que se guardan en tu navegador</h2><p>Guardamos en el almacenamiento local de tu navegador (localStorage) las preferencias que eliges y lo que has votado: tema claro/oscuro (<code>fm_theme</code>), idioma (<code>fm_lang</code>) y tus «me gusta», valoraciones, votos de «¿te funciona?» y descargas ya contadas (<code>fm_likes</code>, <code>fm_rate</code>, <code>fm_rate_sync</code>, <code>fm_works</code>, <code>fm_dl</code>), tus favoritos (<code>fm_favs</code>) y la vista y el orden que prefieres (<code>fm_view</code>, <code>fm_sort</code>). No se usan para publicidad ni para seguirte, y puedes borrarlas cuando quieras desde los ajustes del navegador.</p>
<h2>Valoraciones, «me gusta» y descargas</h2><p>Para que cada persona cuente una sola vez y evitar abusos, cuando valoras, das «me gusta» o pulsas «Descargar mod» nuestro servidor guarda un identificador anónimo calculado a partir de tu dirección IP con un hash con clave (no guardamos tu IP en claro), junto con la ficha y el voto. Solo se usa para contar votos y limitar abusos. Estos identificadores se borran automáticamente tras 12 meses sin actividad (hasta entonces hacen falta para no contar dos veces al mismo visitante) y los contadores de límite por hora se borran al mes siguiente; si quieres que se eliminen antes, escríbenos.</p>
<h2>Envío de mods</h2><p>Si usas el formulario de «Envía tu mod», guardamos lo que escribes en él: el nombre del mod, el enlace de descarga, tu nombre de creador, el enlace a tu perfil (opcional), la descripción y las versiones de Football Manager. <b>No pedimos correo ni ningún otro dato de contacto.</b> Con eso se crea un borrador de ficha en el repositorio del proyecto en GitHub (que puede ser público): no se publica en la web hasta que lo revisamos y lo aprobamos, y si no lo publicamos lo borramos. Lo que figura en una ficha publicada (tu nombre y tu enlace) se mantiene mientras la ficha siga publicada; puedes pedir que se corrija o se retire escribiendo a <a href=\"mailto:${C.email}\">${C.email}</a>. Para evitar el spam y los abusos guardamos un identificador anónimo calculado a partir de tu dirección IP con un hash con clave (no guardamos tu IP en claro), solo para contar los envíos de esa hora y del día; no se usa para nada más y, si quieres que se elimine, escríbenos.</p>
<h2>Alojamiento</h2><p>La web se aloja en Netlify, que como cualquier servidor puede registrar tu dirección IP en sus registros técnicos. Más información en la <a href="https://www.netlify.com/privacy/" target="_blank" rel="noopener">política de privacidad de Netlify</a>.</p>
${C.adsense?`<h2>Publicidad</h2><p>Mostramos publicidad de Google AdSense. Google y sus socios publicitarios pueden usar cookies e identificadores para mostrar y medir anuncios. Si visitas la web desde el Espacio Económico Europeo, el Reino Unido o Suiza, te mostramos un mensaje de consentimiento (Google CMP) y solo usamos esas cookies si lo aceptas; puedes cambiar tu decisión cuando quieras. Más información en <a href="https://policies.google.com/technologies/partner-sites" target="_blank" rel="noopener">cómo usa Google los datos de los sitios que usan sus servicios</a>.</p>`:''}
${ANA?`<h2>Estadísticas de visitas</h2><p>Para saber qué páginas se usan y mejorar la web medimos las visitas con ${ANA.name}, un servicio de estadísticas que no usa cookies ni guarda identificadores persistentes en tu dispositivo. Registra de forma agregada las páginas vistas, la web desde la que llegas, el país, el tipo de dispositivo y de navegador, y cuántas veces se pulsa «Descargar mod» y los enlaces de apoyo en Ko-fi. No se usa para publicidad ni se cruza con otros datos.</p>`:''}
<h2>Enlaces a terceros</h2><p>Los enlaces a Ko-fi, X y a las descargas externas (MediaFire, MEGA, Drive…) se rigen por las políticas de cada servicio.</p>
<h2>Tus derechos</h2><p>Puedes ejercer tus derechos de acceso, rectificación y supresión escribiendo a <a href="mailto:${C.email}">${C.email}</a>.</p>`);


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
