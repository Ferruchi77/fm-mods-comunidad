/* Diseño «revista»: mejora las páginas ya generadas sin sustituir sus funciones (favoritos, votos, descargas e idiomas siguen en app.js). */
(()=>{
const run=(document,preview)=>{
if(preview&&document.querySelector('.rv-cover'))return;
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
const lang=document.documentElement.lang||'es';
// Textos propios de este diseño en los 6 idiomas (se elige por el atributo lang de la página)
const DIC={
 es:{pub:'Publicado',upd:'Actualizado',none:'Sin cambios',ver:'Versión actual',dl:'descargas',favs:'Mis favoritos',pause:'Pausar movimiento',play:'Reanudar movimiento',hist:'actualizaciones',see:'Ver el historial',where:'Indica dónde tienes instalado el juego:',na:'No disponible',fav:'Favorito',copy:'Copiar ruta',copied:'Copiada'},
 en:{pub:'Published',upd:'Updated',none:'No changes',ver:'Current version',dl:'downloads',favs:'My favourites',pause:'Pause motion',play:'Resume motion',hist:'updates',see:'See history',where:'Where is your game installed?',na:'Not available',fav:'Favourite',copy:'Copy path',copied:'Copied'},
 ca:{pub:'Publicat',upd:'Actualitzat',none:'Sense canvis',ver:'Versió actual',dl:'descàrregues',favs:'Els meus preferits',pause:'Pausa el moviment',play:'Reprèn el moviment',hist:'actualitzacions',see:'Mostra l\'historial',where:'Indica on tens instal·lat el joc:',na:'No disponible',fav:'Preferit',copy:'Copia la ruta',copied:'Copiada'},
 fr:{pub:'Publié',upd:'Mis à jour',none:'Aucun changement',ver:'Version actuelle',dl:'téléchargements',favs:'Mes favoris',pause:'Mettre en pause',play:'Reprendre le mouvement',hist:'mises à jour',see:'Voir l’historique',where:'Où le jeu est-il installé ?',na:'Non disponible',fav:'Favori',copy:'Copier le chemin',copied:'Copié'},
 pt:{pub:'Publicado',upd:'Atualizado',none:'Sem alterações',ver:'Versão atual',dl:'downloads',favs:'Meus favoritos',pause:'Pausar movimento',play:'Retomar movimento',hist:'atualizações',see:'Ver o histórico',where:'Onde o jogo está instalado?',na:'Não disponível',fav:'Favorito',copy:'Copiar caminho',copied:'Copiado'},
 it:{pub:'Pubblicato',upd:'Aggiornato',none:'Nessuna modifica',ver:'Versione attuale',dl:'download',favs:'I miei preferiti',pause:'Metti in pausa',play:'Riprendi il movimento',hist:'aggiornamenti',see:'Vedi la cronologia',where:'Dove è installato il gioco?',na:'Non disponibile',fav:'Preferito',copy:'Copia percorso',copied:'Copiato'}};
const T=DIC[lang.slice(0,2)]||DIC.es;
const read=()=>{try{const v=JSON.parse(localStorage.getItem('fm_favs'));return Array.isArray(v)?v:[]}catch{return[]}};
const write=v=>{try{localStorage.setItem('fm_favs',JSON.stringify(v))}catch{}};
const fecha=d=>{const x=new Date(d+'T12:00:00');return isNaN(x)?T.none:x.toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric'})};
const HEART='<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20s-7-4.4-9-8.600C1.500 8 3.500 4.500 7 4.500c2 0 3.500 1 5 3 1.500-2 3-3 5-3 3.500 0 5.500 3.500 4 6.900-2 4.200-9 8.600-9 8.600z"/></svg>';

/* Inclinación fluida: se interpola en cada fotograma, sin transiciones CSS que vayan por detrás del ratón */
function tilt(c){
 const s=el('span','rv-shine');s.setAttribute('aria-hidden','true');c.append(s);
 let r,tx=0,ty=0,tl=0,x=0,y=0,l=0,raf=0;
 const step=()=>{x+=(tx-x)*.18;y+=(ty-y)*.18;l+=(tl-l)*.18;
  const rest=!tl&&Math.abs(x)+Math.abs(y)+Math.abs(l)<.05;
  c.style.transform=rest?'':`perspective(900px) translateY(${l.toFixed(2)}px) rotateX(${x.toFixed(2)}deg) rotateY(${y.toFixed(2)}deg)`;
  raf=rest||Math.abs(tx-x)+Math.abs(ty-y)+Math.abs(tl-l)<.02?0:requestAnimationFrame(step)};
 const go=()=>{if(!raf)raf=requestAnimationFrame(step)};
 c.addEventListener('pointerenter',e=>{if(e.pointerType!=='mouse')return;r=c.getBoundingClientRect();tl=-6;go()});
 c.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse'||!r)return;r=r||c.getBoundingClientRect();
  ty=((e.clientX-r.left)/r.width-.5)*9;tx=(.5-(e.clientY-r.top)/r.height)*9;go()});
 c.addEventListener('pointerleave',()=>{tx=ty=tl=0;r=null;go()})}

/* Tarjetas: fechas, corazón e inclinación */
$$('.card[data-slug]').forEach(c=>{const cb=$('.cb',c),cf=$('.cf',c);if(!cb||!cf||$('.rv-dates',c))return;
 const t=$('time[data-pre]',cf),d=el('div','rv-dates');
 d.append(el('span','',`<small>${T.pub}</small>${fecha(c.dataset.nw)}`),el('span','',`<small>${T.upd}</small>${t?fecha(t.getAttribute('datetime')):'—'}`));
 cb.insertBefore(d,cf);
 const h=el('button','rv-heart',HEART);h.type='button';h.setAttribute('aria-label',T.fav);h.setAttribute('aria-pressed',read().includes(c.dataset.slug));
 h.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const id=c.dataset.slug,f=read(),on=!f.includes(id);write(on?[...f,id]:f.filter(x=>x!==id));
  $$(`.card[data-slug="${id}"]`).forEach(x=>{x.classList.toggle('is-fav',on);$('.rv-heart',x)?.setAttribute('aria-pressed',on)});
  const s=$('#show');if(s&&s.value==='favs')s.dispatchEvent(new Event('change'))});
 c.append(h);tilt(c);
});

/* Catálogo: botón directo de favoritos */
const show=$('#show');
if(show){const b=el('button','rv-favtab',HEART+' '+T.favs);b.type='button';
 const paint=()=>b.setAttribute('aria-pressed',show.value==='favs');
 b.addEventListener('click',()=>{show.value=show.value==='favs'?'':'favs';show.dispatchEvent(new Event('change'));paint()});
 show.addEventListener('change',paint);paint();const box=show.closest('label')||show;box.classList.add('rv-hide');box.after(b)}

/* Portada: total real de descargas */
const facts=$('.pt-copy .facts');
if(!preview&&facts&&window.fetch)fetch('/api/stats').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const n=Object.values(j).reduce((a,x)=>a+(x.downloads||0),0);if(n)facts.append(el('span','',`<b>${n.toLocaleString(lang)}</b> ${T.dl}`))}).catch(()=>{});

/* Ficha del mod */
const det=$('.det'),shot=$('#shot');
if(det){
 document.body.classList.add('rv-mod');
 const wrap=det.parentElement,thumbs=$('.thumbs',det),btns=thumbs?$$('button',thumbs):[];
 const srcs=btns.length?btns.map(b=>b.dataset.src):shot?[shot.getAttribute('src')]:[];
 const hero=el('header','rv-cover'),inner=el('div','rv-in');
 const slides=srcs.map((s,i)=>{const im=new Image();im.alt='';im.className=i?'':'on';if(i)im.dataset.src=s;else im.src=s;hero.append(im);return im});
 [$('.crumb',wrap),$('.bd',wrap),$('h1',wrap),$('.byline',wrap)].forEach(n=>n&&inner.append(n));
 const ver=($('.upd',inner)?.textContent.match(/\(([^()]+)\)\s*$/)||[])[1];
 if(ver)inner.append(el('p','rv-ver',`${T.ver} <b></b>`)),$('.rv-ver b',inner).textContent=ver;
 const dl=$('.dlbox [data-dlc]'),host=$('.dlbox .dlhost')?.textContent.trim()||'';
 const bigBtn=()=>{const b=el('button','btn primary big');b.type='button';b.textContent=dl.textContent;b.addEventListener('click',()=>dl.click());return b};
 if(dl){inner.append(bigBtn(),el('small','rv-host'));$('.rv-host',inner).textContent=host}
 hero.append(inner);const alerts=preview&&wrap.querySelector('.fmx');alerts?alerts.after(hero):wrap.before(hero);

 let k=0,off=false;
 const load=i=>{const x=slides[i];if(x.dataset.src&&!x.getAttribute('src'))x.src=x.dataset.src};
 if(!preview&&slides.length>1){load(1);setInterval(()=>{if(off)return;slides[k].classList.remove('on');k=(k+1)%slides.length;load(k);load((k+1)%slides.length);slides[k].classList.add('on')},5000)}

 /* capturas fijas: se amplían con el visor de siempre */
 if(btns.length&&shot){det.before(thumbs);thumbs.classList.add('rv-grid');
  btns.forEach(b=>{const im=$('img',b);if(im){if(b.dataset.srcset){im.sizes='280px';im.srcset=b.dataset.srcset}else im.src=b.dataset.src}b.addEventListener('click',()=>setTimeout(()=>shot.click(),0))});
  shot.classList.add('rv-hide')}

 /* descripción en bloques: cada título queda arriba de su bloque */
 const rt=$('.desc .rt',det);
 if(rt){const isH=n=>n.matches('h2,h3,h4')||(n.matches('p')&&n.children.length===1&&n.firstElementChild.matches('strong,b')&&n.textContent.trim()===n.firstElementChild.textContent.trim());
  /* «**Título**» seguido de salto de línea: el título pasa a ser su propio párrafo */
  $$(':scope>p',rt).forEach(p=>{const f=p.firstChild,br=f&&f.nextSibling;if(f&&/^(STRONG|B)$/.test(f.nodeName)&&br&&br.nodeName==='BR'&&!/:\s*$/.test(f.textContent)){const h=el('p');h.append(f);br.remove();p.before(h)}});
  const nodes=[...rt.children];
  if(nodes.filter(isH).length>1){const intro=el('div','rv-intro'),cols=el('div','rv-cols');let cur=intro;
   nodes.forEach(n=>{if(isH(n)){n.classList.add('rv-h');if(!(cur!==intro&&(cur.children.length===1||(/^Instalaci|^Installation/i.test(n.textContent.trim())&&/^Requi|^Require/i.test(cur.firstElementChild.textContent.trim()))))){cur=el('section');cols.append(cur)}}cur.append(n)});rt.append(intro,cols)}
  $$('li,p',rt).forEach(n=>{if(n.textContent.includes('\\'))n.classList.add('rv-path')})}

 /* historial de actualizaciones dentro de la franja verde */
 const first=$('time.ud',det),list=first&&first.closest('ul,ol');
 if(list){const items=[...list.children],box=list.parentElement,band=el('div','rv-band'),d=el('details','rv-hist');
  d.append(el('summary','',`<span class="rv-num">${items.length}</span><span><strong>${T.hist}</strong><small>${T.see}</small></span>`),list);
  items.forEach((li,i)=>li.style.setProperty('--i',Math.min(i,8)));
  band.append(d);det.after(band);
  if(box!==det&&!box.textContent.trim().replace(/^\S+$/,''))box.remove();else if(box!==det&&box.children.length===1&&box.firstElementChild.matches('h2'))box.remove()}

 /* instalación: en todos los mods, tienda + versiones compatibles */
 const box=$('aside .box[data-vers]',det);
 if(box){
  const vers=box.dataset.vers.split(',').filter(Boolean);
  const rows=$$('.pr',box).map(r=>{const c=$('code.path',r),b=$('[data-copy]',r);let v='';try{v=JSON.parse(b.dataset.p).v||''}catch{}return c?{el:r,v,path:c.textContent,epic:r.dataset.epic||'',xbox:r.dataset.xbox||''}:null}).filter(Boolean);
  const text=$$('.desc li,.desc p',det).map(n=>n.textContent).join('\n');
  const num=v=>(v.match(/\d+/)||[''])[0];
  /* ¿la ruta nombra esta versión, otra o ninguna? */
  const names=(p,v)=>new RegExp('(Manager ?|FM)(20)?'+num(v)+'(?!\\d)','i').test(p);
  const forVer=v=>{const own=rows.filter(r=>r.v===v);if(own.length)return own;const free=rows.filter(r=>!r.v);
   const exact=free.filter(r=>names(r.path,v));return exact.length?exact:free.filter(r=>!vers.some(o=>o!==v&&names(r.path,o)))};
  let store='',ver=vers[vers.length-1]||'';
  const out=el('div','rv-paths');
  const paint=()=>{const list=forVer(ver);let paths;
   if(!store)paths=list.map(r=>r.path);
   else{const line=(text.match(new RegExp('Windows '+(store==='epic'?'Epic':'Game ?Pass')+':\\s*([^\\n]+)','i'))||[])[1];
    paths=list.map(r=>r[store]).filter(Boolean);
    if(!paths.length&&line&&!vers.some(o=>o!==ver&&names(line,o)))paths=[line.trim()];
    /* una ruta de Documentos no depende de la tienda */
    if(!paths.length)paths=list.map(r=>r.path).filter(p=>!/steam/i.test(p))}
   out.textContent='';
   (paths.length?[...new Set(paths)]:['']).forEach(p=>{const pr=el('div','pr'),code=el('code','path'),btn=el('button','btn');btn.type='button';code.textContent=p||T.na;btn.disabled=!p;
    btn.textContent=p?T.copy+(ver?' · '+ver:''):T.na;
    btn.addEventListener('click',()=>navigator.clipboard?.writeText(p).then(()=>{btn.textContent='✓ '+T.copied},()=>{}));
    pr.append(code,btn);out.append(pr)})};
  const group=(items,on,pick)=>{const g=el('div','rv-stores');items.forEach(([label,val])=>{const b=el('button','');b.type='button';b.textContent=label;b.setAttribute('aria-pressed',val===on);
   b.addEventListener('click',()=>{$$('button',g).forEach(x=>x.setAttribute('aria-pressed',x===b));pick(val);paint()});g.append(b)});return g};
  const sel=el('div','rv-sel');sel.append(group([['Steam',''],['Epic Games','epic'],['Game Pass','xbox']],store,v=>store=v));
  if(vers.length)sel.append(group(vers.map(v=>[v,v]),ver,v=>ver=v));
  rows.forEach(r=>r.el.hidden=true);
  const anchor=$('.steps',box)||$('.inst-guide',box);
  [el('p','meta',T.where),sel,out].forEach(n=>anchor?anchor.before(n):box.append(n));
  paint()}

 /* barra de descarga siempre visible */
 if(!preview&&dl){const bar=el('div','rv-bar',`<span><b></b><small></small></span>`);$('b',bar).textContent=$('h1')?.textContent||'';$('small',bar).textContent=host;bar.append(bigBtn());document.body.append(bar)}

 /* pausa */
 if(!preview){
 const p=el('button','btn small','❚❚');p.type='button';p.id='pt-pause';p.setAttribute('aria-label',T.pause);p.setAttribute('aria-pressed','false');
 p.addEventListener('click',()=>{off=!off;document.body.classList.toggle('pt-off',off);p.textContent=off?'▶':'❚❚';p.setAttribute('aria-pressed',off);p.setAttribute('aria-label',off?T.play:T.pause)});
 document.body.append(p)}
}
};
if(/^\/admin/.test(location.pathname))window.FMRevista=run;else run(document);
})();
