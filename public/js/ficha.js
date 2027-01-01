/* Lógica de la ficha de mod, compartida por build.js (Node) y por la vista previa del panel /admin (navegador).
   Así la previsualización usa exactamente el mismo código que la web publicada. */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FMFicha=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const M=typeof module==='object'&&module.exports?require('./marcado.js'):self.FMMarcado;   // V3.14 · COD-02: tokenizador compartido con el editor del panel (richtext.js)
const esc=M.esc;
const vk=v=>String(v).replace(/\s+/g,'');
const verYear=v=>2000+(parseInt(String(v).replace(/\D/g,''))||26);
const list=x=>x==null||x===''?[]:[].concat(x);
const iso=d=>!d?'':typeof d==='string'?d:d.toISOString?d.toISOString().slice(0,10):String(d);
let LOCALE='es-ES';const setLocale=l=>{LOCALE=l};  // idioma de las fechas (build.js lo cambia en cada idioma)
  const dt=d=>d?new Date(d).toLocaleDateString(LOCALE,{day:'numeric',month:'long',year:'numeric'}):'';
const UI='<svg class="ui" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm0 2c-4.4 0-8 2.2-8 5v1h16v-1c0-2.8-3.6-5-8-5z"/></svg>';
const http=u=>/^https?:\/\//i.test(String(u||''));
const host=u=>{try{return new URL(u).hostname.replace(/^www\./,'')}catch{return ''}};
const ACCT=/(^|\.)(patreon\.com|ko-fi\.com|buymeacoffee\.com|discord\.com|gumroad\.com)$/i;   // webs donde la descarga suele pedir cuenta o pago

// ===== Texto enriquecido (V1.9) =====
// El panel guarda la descripción y las notas de cada versión con un marcado muy simple y seguro (sin HTML):
//   **negrita**   ·   [color=#rrggbb]texto con color[/color]   ·   líneas que empiezan por «- » = lista con guiones
// rich() lo convierte en HTML (escapando SIEMPRE primero, así que nada del texto puede inyectar código); plain() lo deja en texto limpio
// para extractos, SEO y RSS. Un texto antiguo sin marcado se ve igual que antes (párrafos y saltos de línea).
// V3.0 · Enlaces: [texto](https://…) → <a>. Solo http(s); la URL se aparta antes de aplicar el resto del formato (para que un «_» o «*» de la URL no lo rompa).
const inline=s=>M.inline(s,r=>r.replace(/\[color=(#[0-9a-fA-F]{6})\]([\s\S]*?)\[\/color\]/g,(_,c,t)=>`<span style="color:${c}">${t}</span>`).replace(/\*\*([^*\n]+?)\*\*/g,'<strong>$1</strong>').replace(/`([^`\n]+?)`/g,'<code>$1</code>').replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\*)/g,'$1<em>$2</em>'),
  u=>`<a href="${u}" target="_blank" rel="noopener nofollow ugc">`);
const rich=t=>{
  const out=[];let p=[],ul=null,ol=null;
  const fp=()=>{if(p.length){out.push('<p>'+p.map(inline).join('<br>')+'</p>');p=[]}},fu=()=>{if(ul){out.push('<ul>'+ul.map(x=>'<li>'+inline(x)+'</li>').join('')+'</ul>');ul=null}},
    fo=()=>{if(ol){out.push('<ol'+(ol.n>1?' start="'+ol.n+'"':'')+'>'+ol.items.map(x=>'<li>'+inline(x)+'</li>').join('')+'</ol>');ol=null}};
  for(const raw of String(t==null?'':t).replace(/\r\n?/g,'\n').split('\n')){
    const L=M.line(raw);   // «- » = lista con guiones · «1. », «2. »… = lista numerada (V2.6); si no empieza en 1 se respeta el número
    if(L.k==='ul'){fp();fo();(ul=ul||[]).push(L.t.trim());continue}
    if(L.k==='ol'){fp();fu();(ol=ol||{n:L.n,items:[]}).items.push(L.t.trim());continue}
    if(L.k==='blank'){fp();fu();fo();continue}
    fu();fo();p.push(raw.trim())}
  fp();fu();fo();return out.join('')};
const plain=t=>String(t==null?'':t).replace(/\[([^\[\]\n]+?)\]\(https?:\/\/[^\s()]+\)/g,'$1').replace(/\[\/?color(=#[0-9a-fA-F]{6})?\]/g,'').replace(/\*\*([^*\n]+?)\*\*/g,'$1').replace(/`([^`\n]+?)`/g,'$1').replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\*)/g,'$1$2').replace(/^\s*[-•]\s+/gm,'').replace(/\s+/g,' ').trim();

// Datos crudos de la ficha (JSON del CMS) -> estructura lista para pintar. Acepta fichas antiguas (author/category/fm_version).
const normalize=(raw,slug,warn,db)=>{
  const m={...raw,slug};
  m.date=iso(m.date);m.tags=list(m.tags);m.badges=list(m.badges);if((m.featured===true||m.featured==='true')&&!m.badges.includes('Imprescindible'))m.badges.push('Imprescindible');m.screenshots=list(m.screenshots).filter(Boolean);
  m.cats=list(m.categories||m.category);m.vers=list(m.fm_versions||m.fm_version).filter(v=>String(v).replace(/\s+/g,'').toUpperCase()!=='FM25').sort();
  // Cada autor puede venir de la lista global (campo ref) y/o escrito a mano; lo escrito a mano manda. Resultado: siempre {name,url}.
  const A=list(m.authors).map(a=>{if(typeof a==='string')return{name:a};if(!a)return null;const d=a.ref&&db&&db[a.ref];if(a.ref&&!d&&warn&&!String(a.name||'').trim())warn(`⚠ ${slug}: el autor "${a.ref}" ya no existe en Autores`);const name=String(a.name||'').trim()||(d&&d.name)||'',url=String(a.url||'').trim()||(d&&d.url)||'';return{name,url}}).filter(a=>a&&a.name);
  m.auth=A.length?A:[m.author?{name:m.author,url:m.author_url}:{name:'Autor desconocido'}];
  m.upd=list(m.updates).map(u=>u&&{...u,date:iso(u.date)}).filter(u=>{const ok=u&&u.date&&!isNaN(new Date(u.date));if(!ok&&warn)warn(`⚠ ${slug}: hay una actualización sin fecha válida y se ha ignorado`);return ok}).sort((a,b)=>new Date(b.date)-new Date(a.date));
  return m;
};

const make=ctx=>{
  const {C,CATS,BADGE}=ctx;
  // i18n: ctx.T(clave,vars) devuelve el texto en español (lo pone build.js o la vista previa). El navegador lo traduce con /js/i18n.js
  const T=ctx.T||(k=>k);
  const tx=ctx.tx||(t=>t);  // texto libre del editor en el idioma de la página (lo pone build.js; en el panel, el original)
  const mt=m=>String(tx(m.title)||'').trim()||String(m.title||'');   // nombre del mod en el idioma de la página (V1.9)
  const pj=v=>v?` data-p="${esc(JSON.stringify(v))}"`:'';
  const I=(k,v)=>` data-i18n="${k}"${pj(v)}`;
  const S=(k,v,tag='span',cls='')=>`<${tag}${cls?` class="${cls}"`:''}${I(k,v)}>${esc(T(k,v))}</${tag}>`;
  const AM=(a,v)=>Object.entries(a).map(([n,k])=>`${n}="${esc(T(k,v))}"`).join(' ')+` data-i18n-attr="${Object.entries(a).map(([n,k])=>n+':'+k).join(';')}"${pj(v)}`;
  // Miniaturas -320/-640 (las crea scripts/imagenes.js). ctx.variant / ctx.imgW los pone build.js; en la vista previa del panel no existen y se usa la imagen original.
  const vr=(u,w)=>ctx.variant?ctx.variant(u,w):'';
  const rs=(u,sizes)=>{const L=[320,640].filter(w=>vr(u,w)).map(w=>`${esc(vr(u,w))} ${w}w`);if(!L.length)return '';const W=ctx.imgW?ctx.imgW(u):0;if(W>640)L.push(`${esc(u)} ${W}w`);return `srcset="${L.join(', ')}" sizes="${sizes}"`};
  // Botones de descarga: uno solo (enlace general) o, si el editor ha añadido enlaces por versión de FM (download_urls), uno por versión.
  // Una versión sin enlace propio usa el general. Si no hay enlaces por versión, la ficha es la de siempre.
  const dlPer=m=>list(m.download_urls).map(x=>x&&{v:String(x.version||'').trim(),u:String(x.url||'').trim()}).filter(x=>x&&/^https?:\/\/\S+$/i.test(x.u)&&m.vers.includes(x.v));
  const dlBtns=m=>{
    const per=dlPer(m);
    const mkb=(u,k,v,i)=>`<a class="btn ${i?'':'primary '}big" data-dlc="${m.slug}" href="${esc(u)}" target="_blank" rel="nofollow noopener noreferrer"${I(k,v)}>${esc(T(k,v))}</a>`;
    const hostsP=us=>{const hs=[...new Set(us.map(host).filter(Boolean))];return hs.length?`<p class="dlhost">${S('dl_host',{h:hs.join(', ')},'span')}${hs.some(h=>ACCT.test(h))?' '+S('dl_acct'):''}</p>`:''};
    if(!per.length)return mkb(m.download_url,'dl_btn',null,0)+hostsP([m.download_url]);
    const rows=[...m.vers].reverse().map(v=>{const x=per.find(p=>p.v===v);return {v,u:x?x.u:m.download_url}});
    return rows.map((r,i)=>mkb(r.u,'dl_btn_ver',{v:r.v},i)).join('')+hostsP(rows.map(r=>r.u));
  };
  // V3.1 · barra fija inferior en móvil (el CSS la oculta desde 920 px). Con un solo enlace descarga directo y cuenta como la caja (data-dlc);
  // con enlaces por versión lleva a la caja de descarga (#descargar) para elegir. opt.paid = ficha de pago. La pone build.js; la vista previa del panel no la usa.
  const dlBar=(m,opt={})=>{
    const multi=dlPer(m).length>0,acct=!!opt.paid||ACCT.test(host(m.download_url));
    const btn=multi?`<a class="btn primary big" href="#descargar"${I('dl_btn')}>${esc(T('dl_btn'))}</a>`
      :`<a class="btn primary big" data-dlc="${m.slug}" href="${esc(m.download_url)}" target="_blank" rel="nofollow noopener noreferrer"${I('dl_btn')}>${esc(T('dl_btn'))}</a>`;
    return `<div class="dlbar" data-dlbar role="region" ${AM({'aria-label':'dlbar_aria'})}><div class="dlbar-in">${btn}${acct?S('dl_acct',null,'span','dlbar-n'):''}</div></div>`};
  const catOf=s=>CATS[s]||{n:s,d:'',dir:'graphics/'};
  const trAttr=()=>''; // (antes marcaba el nombre traducido; ahora build.js escribe cada página ya en su idioma)
  const lum=h=>{const n=parseInt(h.slice(1),16);return(0.299*(n>>16)+0.587*((n>>8)&255)+0.114*(n&255))/255};
  const badge=b=>{const i=typeof BADGE[b]==='string'?{color:BADGE[b]}:(BADGE[b]||{}),hex=/^#[0-9a-f]{6}$/i.test(i.hex||'')?i.hex:'';
    return `<span class="b b-${i.color||'gris'}"${hex?` style="background:${hex};border-color:${hex};color:${lum(hex)>.55?'#111':'#fff'}"`:''}>${i.icon?esc(i.icon)+' ':''}${esc(b)}</span>`};
  const badges=m=>m.badges.map(badge).join('');
  const join=a=>a.length<2?(a[0]||''):a.slice(0,-1).join(', ')+' '+T('and')+' '+a[a.length-1];
  const authText=m=>join(m.auth.map(a=>a.name));
  const authHtml=m=>join(m.auth.map(a=>http(a.url)?`<a href="${esc(a.url)}" target="_blank" rel="noopener nofollow">${esc(a.name)}</a>`:esc(a.name)));
  const vchips=m=>m.vers.map(v=>`<span class="vchip${v===ctx.LATEST?' new':''}">${esc(v)}</span>`).join('');
  const compat=m=>{const L=ctx.LATEST,ok=!L||m.vers.includes(L),
    t=[ok?(L?S('compat_latest',{v:L}):S('compat_noinfo')):S('compat_warn',{v:L})];
    if(m.compat_patch)t.push(S('compat_patch',{p:m.compat_patch}));if(m.compat_note)t.push(esc(tx(m.compat_note)));
    return `<div class="compat${ok?'':' warn'}"><div class="vc">${S('compat_h',null,'strong')}${vchips(m)}</div><p>${t.join(' ')}</p></div>`};
  const reload=C.reload||['FM24'];
  const needsReload=m=>m.vers.some(v=>reload.includes(vk(v).toUpperCase()));
  // Rutas de instalación. Prioridad: 1) una ruta por versión de FM (campo install_paths) · 2) texto libre (install_path, una por línea) · 3) automática según la categoría.
  // La ruta de la categoría es libre: si parece completa (Steam…, Documents…, C:\…, «Football Manager NN») se usa tal cual, cambiando el año por el de cada versión; si no, se cuelga de la carpeta de documentos de FM.
  const isFull=d=>/^([a-z]:|\\|\/|~|%)|football manager|steamapps|documents|documentos/i.test(d);
  const forVer=(d,v)=>{const y=String(verYear(v));return d.replace(/Football Manager (\d{4}|\d{2})/gi,(_,n)=>'Football Manager '+(n.length===4?y:y.slice(-2)))};
  const autoPaths=(m,vs)=>{const dirs=[...new Set((m.cats.length?m.cats:['graficos']).map(c=>String(catOf(c).dir||'').trim()).filter(Boolean))];
    return vs.flatMap(v=>dirs.map(d=>({label:m.vers.length>1?v:'',path:isFull(d)?forVer(d,v):`Documentos/Sports Interactive/Football Manager ${verYear(v)}/${d}`})))};
  // V3.23 · plugins (BepInEx): las tres tiendas salen por defecto. Lo escrito en la ficha para Epic o Game Pass manda.
  const stores=x=>{const p=x.path.replace(/^\\+(?=Steam\\)/i,''),hit=p.match(/BepInEx[\\/]plugins.*$/i);if(!hit)return x;
    const n=(p.match(/Football ?Manager (\d+)/i)||[])[1]||String(verYear(x.label||ctx.LATEST||'FM27')).slice(-2);
    return {...x,path:p,epic:x.epic||`Epic Games\\FootballManager${n}\\${hit[0]}`,xbox:x.xbox||`XboxGames\\Football Manager ${n}\\Content\\${hit[0]}`}};
  const installPaths=m=>rawPaths(m).map(stores);
  const rawPaths=m=>{
    const vs=m.vers.length?m.vers:['FM26'];
    const cp=list(m.install_paths).map(x=>{if(!x)return x;const label=String(x.version||'').trim(),o={label,path:String(x.path||'').trim()};for(const k of ['epic','xbox'])if(String(x[k]||'').trim())o[k]=String(x[k]).trim();if(!o.path&&(o.epic||o.xbox))o.path=String(m.install_path||'').split(/\r?\n/)[0].trim()||(autoPaths(m,label?[label]:vs)[0]||{}).path||'';return o}).filter(x=>x&&x.path&&(!x.label||m.vers.includes(x.label))).sort((a,b)=>m.vers.indexOf(a.label)-m.vers.indexOf(b.label));
    if(cp.length){const have=new Set(cp.map(x=>x.label));return [...cp,...autoPaths(m,vs.filter(v=>!have.has(v)))]}
    if(m.install_path&&String(m.install_path).trim())return String(m.install_path).split(/\r?\n/).map(x=>x.trim()).filter(Boolean).map(path=>({label:'',path}));
    return autoPaths(m,vs)};
  const hist=m=>m.upd.length?`<div class="desc">${S('hist_h',null,'h2')}<ul class="tl">${m.upd.map(u=>`<li><time class="ud" datetime="${esc(u.date)}" data-d="long">${dt(u.date)}</time>${u.version?`<h3>${esc(u.version)}</h3>`:S('hist_upd',null,'h3')}${u.note?`<div class="rt">${rich(tx(u.note))}</div>`:''}</li>`).join('')}${m.date?`<li class="new"><time class="ud ud-new" datetime="${esc(m.date)}" data-d="long">${dt(m.date)}</time>${S('hist_init',null,'h3')}</li>`:''}</ul></div>`:'';
  // V3.12 · UI-11 · Reportar enlace caído: UN solo flujo. Enlace mailto con asunto y cuerpo + botón «Copiar dirección» (por si no hay cliente de correo). Sin correo configurado: solo X.
  const report=m=>{const url=`${C.url}/mod/${m.slug}/`,q=encodeURIComponent,subj=`Enlace caído: ${m.title}`,
    body=`Hola,\r\n\r\nEl enlace de descarga de «${m.title}» no funciona.\r\n\r\nFicha: ${url}\r\nEnlace roto: ${m.download_url}\r\n\r\nGracias.`,
    mail=C.email&&!/tudominio/.test(C.email)?C.email:'',
    x=`https://x.com/intent/post?text=${q(`@${C.x} El enlace de «${m.title}» parece caído: ${url}`)}`,
    // el asunto y el cuerpo del correo van siempre en español: es el idioma de quien los recibe
    A=(h,t,ext,k)=>`<a${k?I(k):''} href="${esc(h)}"${ext?' target="_blank" rel="noopener"':''}>${k?esc(T(k)):t}</a>`;
    if(!mail)return `<p class="rep-w">${A(x,'',1,'rep_x')}</p>`;
    return `<p class="rep-w">${A(`mailto:${mail}?subject=${q(subj)}&body=${q(body)}`,'',0,'rep')} <button class="btn small" type="button" data-copy="${esc(mail)}"${I('rep_copy')}>${esc(T('rep_copy'))}</button></p>`};

  // Cuerpo completo de la ficha (sin cabecera ni pie de la web)
  const detail=(m,opt={})=>{
    const ad=opt.ad||ctx.ad||(()=>''),cn=m.cats.map(catOf),ips=installPaths(m),shots=[m.cover,...m.screenshots].filter(Boolean);
    const isApp=m.cats.includes('app-externa'),appNote=isApp?String(catOf('app-externa').note||'').trim()||T('app_note'):'';
    const paras=`<div class="rt">${rich(tx(m.description))}</div>`;
    const steps=m.instructions?String(tx(m.instructions)).split('\n').filter(Boolean).map(s=>`<li>${esc(s)}</li>`).join(''):'';
    return `<div class="wrap"><p class="crumb"><a href="/"${I('crumb_home')}>${esc(T('crumb_home'))}</a> / ${m.cats[0]?`<a href="/categoria/${cn[0].s||m.cats[0]}/"${trAttr(cn[0])}>${esc(cn[0].n)}</a>`:S('crumb_mods')}</p>
<div class="bd">${badges(m)}</div><h1>${esc(mt(m))}</h1>
<p class="catlinks">${m.cats.map((c,i)=>`<a href="/categoria/${cn[i].s||c}/"${trAttr(cn[i])}>${esc(cn[i].n)}</a>`).join('')}</p>
<p class="byline">${UI}${S('byline',null,'span','lbl')} <strong>${authHtml(m)}</strong>${m.date?`<time datetime="${esc(m.date)}" data-d="long">${dt(m.date)}</time>`:''}${m.upd[0]?`<span class="upd">${S('upd_on')} <time datetime="${esc(m.upd[0].date)}" data-d="long">${dt(m.upd[0].date)}</time>${m.upd[0].version?' ('+esc(m.upd[0].version)+')':''}</span>`:''}</p>
${compat(m)}
${ad('bajo-titulo')}
<div class="det"><div>
${shots.length?`<img class="shot" id="shot" data-zoom tabindex="0" ${AM({title:'shot_title',alt:'shot_alt'},{t:mt(m)})} src="${esc(shots[0])}" ${rs(shots[0],'(max-width:919px) 100vw, (max-width:1919px) 58vw, 1200px')} decoding="async" fetchpriority="high" width="960" height="540">${shots.length>1?`<div class="thumbs">${shots.map((s,i)=>`<button type="button" data-src="${esc(s)}" data-srcset="${esc(rs(s,'(max-width:919px) 100vw, (max-width:1919px) 58vw, 1200px').replace(/^srcset=\"|\" sizes=.*$/g,''))}" class="${i?'':'on'}" ${AM({'aria-label':'shot_n'},{n:i+1})}><img src="${esc(vr(s,320)||s)}" alt="" loading="lazy" decoding="async" width="96" height="54"></button>`).join('')}</div>`:''}`:''}
<div class="desc">${S('desc_h',null,'h2')}${paras}${m.tags.length?`<p class="tags">${m.tags.map(t=>`<span>#${esc(t)}</span>`).join('')}</p>`:''}</div>${hist(m)}</div>
<aside><div class="box"${isApp?'':` data-vers="${esc(m.vers.join(','))}"`}>${S('inst_h',null,'h2')}${isApp?`<p class="app-note">${esc(appNote)}</p>`:!ips.length?'':`${S('inst_path',null,'p','meta')}${ips.map((x,i)=>{const k=x.label?'copy_btn_ver':ips.length>1?'copy_btn_n':'copy_btn',v=x.label?{v:x.label}:ips.length>1?{n:i+1}:null;return `<div class="pr"${x.epic?` data-epic="${esc(x.epic)}"`:''}${x.xbox?` data-xbox="${esc(x.xbox)}"`:''}><code class="path">${esc(x.path)}</code><button class="btn" type="button"${I(k,v)} data-copy="${esc(x.path)}">${esc(T(k,v))}</button></div>`}).join('')}`}${steps?`<ol class="steps">${steps}</ol>`:''}<p class="meta inst-guide" style="margin:12px 0 0"><a href="/como-instalar/"${I('inst_guide')} style="text-decoration:underline">${esc(T('inst_guide'))}</a></p></div><div class="box dlbox" id="descargar">${dlBtns(m)}<div class="fst"><span class="dlc" data-dl="${m.slug}"></span><span class="fr" data-fr><span class="ic ic-star" aria-hidden="true"></span> ${esc(T('fr_none'))}</span><span class="flk" data-fl><span class="ic ic-up" aria-hidden="true"></span> 0</span></div><div class="rate" data-rate="${m.slug}"><div class="stars" role="group" ${AM({'aria-label':'rate_aria'})}>${[1,2,3,4,5].map(n=>`<button type="button" data-star="${n}" ${AM({'aria-label':'star_aria'},{n})} aria-pressed="false"><span class="ic ic-star" aria-hidden="true"></span></button>`).join('')}</div><span class="rtxt">${esc(T('rate_none'))}</span></div><div class="fb"><button class="btn like" type="button" data-like="${m.slug}" aria-pressed="false"><span class="ic ic-up" aria-hidden="true"></span> ${S('like_btn')} <b></b></button><button class="btn fav" type="button" data-fav="${m.slug}" aria-pressed="false"><span class="fav-ic ic ic-heart" aria-hidden="true"></span> ${S('fav_btn')}</button></div>${ad('junto-descarga')}
${report(m)}</div>
${opt.extras||''}</aside></div>${opt.below||''}</div>`;
  };
  return {trAttr,catOf,badges,authText,authHtml,vchips,compat,needsReload,installPaths,hist,report,detail,dlBar,mt};
};
return {esc,vk,verYear,dt,setLocale,UI,normalize,make,rich,plain};
});
