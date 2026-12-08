// V3.4 · Formulario «Envía tu mod» (/envia-tu-mod/): valida en el navegador y lo manda a /api/envio, que crea un BORRADOR (nunca publica).
// Los textos llegan ya traducidos en los atributos data-m-* del formulario. Sin JavaScript el formulario sigue oculto y sale el aviso <noscript>.
(function(){
  var f=document.getElementById('envio');if(!f)return;
  f.hidden=false;
  var t0=Date.now(),st=document.getElementById('envio-st'),btn=f.querySelector('button[type=submit]'),box=f.querySelector('.envio-fields');
  function M(k){return f.getAttribute('data-m-'+k)||''}
  function val(n){var e=f.elements[n];return e&&typeof e.value==='string'?e.value.trim():''}
  function https(u){return /^https:\/\/[^\s\/]+\.[a-z]{2,}/i.test(u)}
  function clear(){
    [].forEach.call(f.querySelectorAll('.err'),function(e){e.hidden=true;e.textContent=''});
    [].forEach.call(f.querySelectorAll('[aria-invalid]'),function(e){e.removeAttribute('aria-invalid')});
    st.textContent='';st.className='envio-st'}
  function bad(id,msg){
    var e=document.getElementById(id+'-e'),i=document.getElementById(id);
    if(e){e.textContent=msg;e.hidden=false}
    if(i)i.setAttribute('aria-invalid','true');
    return i}
  function say(msg,cls){st.textContent=msg;st.className='envio-st'+(cls?' '+cls:'')}
  var FIELD={title:'f-title',url:'f-url',author:'f-author',author_url:'f-author_url',desc:'f-desc',versions:'f-versions',consent:'f-consent'};
  f.addEventListener('submit',function(ev){
    ev.preventDefault();clear();
    var vs=[].map.call(f.querySelectorAll('input[name=versions]:checked'),function(c){return c.value}),first=null;
    function err(id,k){var i=bad(id,M(k));if(!first)first=i}
    if(val('title').length<2)err('f-title','req');
    if(!https(val('url')))err('f-url','https');
    if(val('author').length<2)err('f-author','req');
    if(val('author_url')&&!https(val('author_url')))err('f-author_url','https');
    if(val('desc').length<20)err('f-desc','short');
    if(!vs.length)err('f-versions','vers');
    if(!f.elements.consent.checked)err('f-consent','consent');
    if(first){if(first.focus)first.focus();return}
    btn.disabled=true;say(M('sending'));
    fetch('/api/envio',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({
      title:val('title'),url:val('url'),author:val('author'),author_url:val('author_url'),desc:val('desc'),versions:vs,consent:true,web:val('web'),ms:Date.now()-t0})})
    .then(function(r){return r.json().then(function(j){return{s:r.status,j:j}},function(){return{s:r.status,j:{}}})})
    .then(function(x){
      if(x.s===200&&x.j&&x.j.ok){f.reset();box.hidden=true;say(M('ok'),'ok');st.focus();return}
      btn.disabled=false;
      if(x.s===400&&x.j&&x.j.field&&FIELD[x.j.field]){var i=bad(FIELD[x.j.field],M('invalid'));say(M('invalid'),'bad');if(i&&i.focus)i.focus();return}
      say(M(x.s===429?'rate':'down'),'bad')})
    .catch(function(){btn.disabled=false;say(M('down'),'bad')})});
})();
