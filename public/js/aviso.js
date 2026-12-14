/* Aviso tras abrir una descarga (V3.1) · V3.14 · COD-07: antes vivía dentro de app.js (marcado con «// V3.1·thx:start/end» para poder probarlo).
   Discreto, no roba el foco (role=status), se puede cerrar, una vez por sesión y, tras cerrarlo, no vuelve en 24 h.
   make({dlLinks,document,win,ls,tr}) → null si no hay enlaces de descarga; si no, {show()} (true si lo muestra). */
(function(root,factory){if(typeof module==='object'&&module.exports)module.exports=factory();else root.FMAviso=factory()})(typeof self!=='undefined'?self:this,function(){
'use strict';
const DAY=864e5;
const make=({dlLinks,document,win,ls,tr})=>{if(!dlLinks.length)return null;
  const box=document.createElement('div');box.className='thx';box.setAttribute('role','status');document.body.appendChild(box);
  let seen=false;try{seen=win.sessionStorage.getItem('fm_thx_s')==='1'}catch{}
  const off=()=>{const t=+ls.get('fm_thx_off',0);return t>0&&Date.now()-t<1*DAY};
  const done=()=>{ls.set('fm_thx_off',Date.now());box.textContent='';box.classList.remove('on')};
  return{show(){if(seen||off())return false;seen=true;try{win.sessionStorage.setItem('fm_thx_s','1')}catch{}
    box.textContent='';const p=document.createElement('p');p.textContent=tr('thx_msg');
    const row=document.createElement('div');row.className='thx-b';
    const k=document.querySelector('.x.kofi');
    if(k){const a=document.createElement('a');a.className='btn small primary';a.href=k.href;a.target='_blank';a.rel='noopener';a.dataset.ev='kofi/aviso';a.textContent=tr('kofi_label');a.addEventListener('click',done);row.appendChild(a)}
    const c=document.createElement('button');c.type='button';c.className='btn small';c.textContent=tr('thx_close');c.addEventListener('click',done);row.appendChild(c);
    box.append(p,row);box.classList.add('on');return true}}};
return{make}});
