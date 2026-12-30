/* Diseño «revista»: mejora las páginas ya generadas sin sustituir sus funciones (favoritos, votos, descargas e idiomas siguen en app.js). */
(()=>{
const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const el=(tag,cls,html)=>{const e=document.createElement(tag);if(cls)e.className=cls;if(html!==undefined)e.innerHTML=html;return e};
const lang=document.documentElement.lang||'es',es=lang.startsWith('es');
const T=es?{pub:'Publicado',upd:'Actualizado',none:'Sin cambios',ver:'Versión actual',dl:'descargas',favs:'Mis favoritos',pause:'Pausar movimiento',play:'Reanudar movimiento',hist:'actualizaciones',see:'Ver el historial',where:'Indica dónde tienes instalado el juego:',na:'No disponible',fav:'Favorito'}
 :{pub:'Published',upd:'Updated',none:'No changes',ver:'Current version',dl:'downloads',favs:'My favourites',pause:'Pause motion',play:'Resume motion',hist:'updates',see:'See history',where:'Where is your game installed?',na:'Not available',fav:'Favourite'};
const read=()=>{try{const v=JSON.parse(localStorage.getItem('fm_favs'));return Array.isArray(v)?v:[]}catch{return[]}};
const write=v=>{try{localStorage.setItem('fm_favs',JSON.stringify(v))}catch{}};
const fecha=d=>{const x=new Date(d+'T12:00:00');return isNaN(x)?T.none:x.toLocaleDateString(lang,{day:'numeric',month:'short',year:'numeric'})};
const HEART='<svg viewBox="0 0 24 24" width="18" height="18" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M12 20s-7-4.4-9-8.600C1.500 8 3.500 4.500 7 4.500c2 0 3.500 1 5 3 1.500-2 3-3 5-3 3.500 0 5.500 3.500 4 6.900-2 4.200-9 8.600-9 8.600z"/></svg>';

/* Tarjetas: fechas, corazón e inclinación */
$$('.card[data-slug]').forEach(c=>{const cb=$('.cb',c),cf=$('.cf',c);if(!cb||!cf||$('.rv-dates',c))return;
 const t=$('time[data-pre]',cf),d=el('div','rv-dates');
 d.append(el('span','',`<small>${T.pub}</small>${fecha(c.dataset.nw)}`),el('span','',`<small>${T.upd}</small>${t?fecha(t.getAttribute('datetime')):T.none}`));
 cb.insertBefore(d,cf);
 const h=el('button','rv-heart',HEART);h.type='button';h.setAttribute('aria-label',T.fav);h.setAttribute('aria-pressed',read().includes(c.dataset.slug));
 h.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();const id=c.dataset.slug,f=read(),on=!f.includes(id);write(on?[...f,id]:f.filter(x=>x!==id));
  $$(`.card[data-slug="${id}"]`).forEach(x=>{x.classList.toggle('is-fav',on);$('.rv-heart',x)?.setAttribute('aria-pressed',on)});
  const s=$('#show');if(s&&s.value==='favs')s.dispatchEvent(new Event('change'))});
 c.append(h);
 c.addEventListener('pointermove',e=>{if(e.pointerType!=='mouse')return;const r=c.getBoundingClientRect();c.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*10+'deg');c.style.setProperty('--rx',(.5-(e.clientY-r.top)/r.height)*10+'deg')});
 c.addEventListener('pointerleave',()=>{c.style.removeProperty('--rx');c.style.removeProperty('--ry')})});

/* Catálogo: botón directo de favoritos */
const show=$('#show');
if(show){const b=el('button','rv-favtab',HEART+' '+T.favs);b.type='button';
 const paint=()=>b.setAttribute('aria-pressed',show.value==='favs');
 b.addEventListener('click',()=>{show.value=show.value==='favs'?'':'favs';show.dispatchEvent(new Event('change'));paint()});
 show.addEventListener('change',paint);paint();const box=show.closest('label')||show;box.classList.add('rv-hide');box.after(b)}

/* Portada: total real de descargas */
const facts=$('.pt-copy .facts');
if(facts&&window.fetch)fetch('/api/stats').then(r=>r.ok?r.json():null).then(j=>{if(!j)return;const n=Object.values(j).reduce((a,x)=>a+(x.downloads||0),0);if(n)facts.append(el('span','',`<b>${n.toLocaleString(lang)}</b> ${T.dl}`))}).catch(()=>{});

/* Ficha del mod */
const det=$('.det'),shot=$('#shot');
if(det&&shot){
 document.body.classList.add('rv-mod');
 const wrap=det.parentElement,thumbs=$('.thumbs',det),btns=thumbs?$$('button',thumbs):[];
 const srcs=btns.length?btns.map(b=>b.dataset.src):[shot.getAttribute('src')];
 const hero=el('header','rv-cover'),inner=el('div','rv-in');
 const slides=srcs.map((s,i)=>{const im=new Image();im.alt='';im.className=i?'':'on';if(i)im.dataset.src=s;else im.src=s;hero.append(im);return im});
 [$('.crumb',wrap),$('.bd',wrap),$('h1',wrap),$('.byline',wrap)].forEach(n=>n&&inner.append(n));
 const ver=($('.upd',inner)?.textContent.match(/\(([^()]+)\)\s*$/)||[])[1];
 if(ver)inner.append(el('p','rv-ver',`${T.ver} <b></b>`)),$('.rv-ver b',inner).textContent=ver;
 const dl=$('.dlbox [data-dlc]'),host=$('.dlbox .dlhost')?.textContent.trim()||'';
 const bigBtn=()=>{const b=el('button','btn primary big');b.type='button';b.textContent=dl.textContent+(ver?' '+ver:'');b.addEventListener('click',()=>dl.click());return b};
 if(dl){inner.append(bigBtn(),el('small','rv-host'));$('.rv-host',inner).textContent=host}
 hero.append(inner);wrap.before(hero);

 let k=0,off=false;
 const load=i=>{const x=slides[i];if(x.dataset.src&&!x.getAttribute('src'))x.src=x.dataset.src};
 if(slides.length>1){load(1);setInterval(()=>{if(off)return;slides[k].classList.remove('on');k=(k+1)%slides.length;load(k);load((k+1)%slides.length);slides[k].classList.add('on')},5000)}

 /* capturas fijas: se amplían con el visor de siempre */
 if(btns.length){det.before(thumbs);thumbs.classList.add('rv-grid');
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

 /* instalación: elegir plataforma */
 const code=$('code.path'),copy=code&&code.parentElement.querySelector('[data-copy]');
 if(code&&copy){const text=$$('.desc li,.desc p',document).map(n=>n.textContent).join('\n'),base=copy.dataset.copy,label=copy.textContent;
  const ruta=(re,start)=>{const m=text.match(new RegExp('Windows '+re+':\\s*([^\\n]+)','i'));return m?m[1].trim():base.toLowerCase().startsWith(start)?base:''};
  const tabs=el('div','rv-stores');
  [['Steam','Steam','steam'],['Epic Games','Epic','epic'],['Game Pass','Game ?Pass','xbox']].forEach(([n,re,s],i)=>{const p=ruta(re,s),b=el('button','',n);b.type='button';
   const pick=()=>{$$('button',tabs).forEach(x=>x.setAttribute('aria-pressed',x===b));code.textContent=p||T.na;copy.dataset.copy=p;copy.disabled=!p;copy.textContent=p?label:T.na};
   b.addEventListener('click',pick);tabs.append(b);if(!i)setTimeout(pick,0)});
  code.parentElement.before(el('p','meta',T.where),tabs)}

 /* barra de descarga siempre visible */
 if(dl){const bar=el('div','rv-bar',`<span><b></b><small></small></span>`);$('b',bar).textContent=$('h1')?.textContent||'';$('small',bar).textContent=host;bar.append(bigBtn());document.body.append(bar)}

 /* pausa */
 const p=el('button','btn small','❚❚');p.type='button';p.id='pt-pause';p.setAttribute('aria-label',T.pause);p.setAttribute('aria-pressed','false');
 p.addEventListener('click',()=>{off=!off;document.body.classList.toggle('pt-off',off);p.textContent=off?'▶':'❚❚';p.setAttribute('aria-pressed',off);p.setAttribute('aria-label',off?T.play:T.pause)});
 document.body.append(p)
}
})();
