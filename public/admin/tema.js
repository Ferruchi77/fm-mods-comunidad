/* Claro / oscuro común a todo el panel. Sin elección guardada sigue al sistema. */
(function(){
  const K='fm-tema',h=document.documentElement,sys=matchMedia('(prefers-color-scheme: dark)');
  const leer=()=>{try{return localStorage.getItem(K)}catch{return null}};
  let btn;
  const pintar=t=>{h.dataset.theme=t||(sys.matches?'dark':'light');if(btn)btn.setAttribute('aria-pressed',h.dataset.theme==='dark')};
  pintar(leer());
  sys.addEventListener('change',()=>pintar(leer()));
  addEventListener('storage',e=>{if(e.key===K)pintar(leer())});
  addEventListener('DOMContentLoaded',()=>{
    btn=document.createElement('button');btn.type='button';btn.className='fm-tema';btn.textContent='Modo oscuro';
    btn.onclick=()=>{const t=h.dataset.theme==='dark'?'light':'dark';try{localStorage.setItem(K,t)}catch{}pintar(t)};
    (document.querySelector('header,.top')||document.body).append(btn);pintar(leer());
  });
})();
