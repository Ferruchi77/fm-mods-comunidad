(()=>{const $=q=>document.querySelector(q),s=[...document.querySelectorAll('.pt-slides img')],b=$('#pt-pause');let k=0,off=false;
const load=i=>{const x=s[i];if(x&&x.dataset.src&&!x.getAttribute('src'))x.src=x.dataset.src};
// En cada vuelta: dos fotos al azar de cada mod, en el orden de los mods
const groups=Object.values(s.reduce((g,x,i)=>{(g[x.dataset.u]=g[x.dataset.u]||[]).push(i);return g},{}));
const round=()=>groups.flatMap(g=>{const a=[...g];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a.slice(0,2)});
let queue=round();
const hist=[];   // capturas ya mostradas, para el botón «anterior»
// Solo la captura visible lleva texto alternativo (el resto va con alt="")
function show(n){s[k].classList.remove('on');s[k].alt='';k=n;load(k);const x=s[k];x.alt=x.dataset.n;x.classList.add('on');$('.pt-bg').src=x.src;
 $('.pt-now').textContent=x.dataset.n;$('.pt-now').href=$('.pt-screen').href=x.dataset.u}
function next(){hist.push(k);if(hist.length>30)hist.shift();show(queue.shift());if(!queue.length)queue=round();load(queue[0])}
function prev(){if(hist.length)show(hist.pop())}
if(s.length>1){next();setInterval(()=>{if(!off)next()},3500);const pb=$('#pt-prev'),nb=$('#pt-next');if(pb)pb.onclick=prev;if(nb)nb.onclick=next}
const setOff=v=>{off=v;document.body.classList.toggle('pt-off',v);if(!b)return;const t=v?b.dataset.play:b.dataset.pause;b.setAttribute('aria-label',t);b.querySelector('.pt-ic').textContent=v?'▶':'❚❚';b.querySelector('.pt-tx').textContent=t};
if(b)b.onclick=()=>setOff(!off);
// La portada arranca en movimiento; solo si el sistema pide menos movimiento arranca en pausa (el botón la reanuda)
if(window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches)setOff(true);
// Fila en movimiento: todos los mods en orden aleatorio, una foto de cada uno por vuelta, sin repetir foto hasta gastar las del mod
const wall=$('.pt-wall');if(wall&&(!window.matchMedia||matchMedia('(min-width:701px)').matches)){const track=wall.firstElementChild,all=JSON.parse(wall.dataset.mods);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
let list=[];const bags=new Map();
function add(){if(!list.length)list=mix(all);const m=list.shift();let bag=bags.get(m);if(!bag||!bag.length){bag=mix(m[2]);bags.set(m,bag)}
 const a=document.createElement('a'),i=new Image();a.href=m[1];a.title=m[0];i.alt=m[0];i.src=bag.pop();a.append(i);track.append(a)}
const fill=()=>{while(all.length&&track.children.length<Math.ceil(innerWidth/300)+3)add()};fill();addEventListener('resize',fill);
let x=0,last=0,hold=false;
wall.onpointerenter=e=>{if(e.pointerType==='mouse')hold=true};wall.onpointerleave=()=>hold=false;wall.onfocusin=()=>hold=true;wall.onfocusout=()=>hold=false;
requestAnimationFrame(function step(t){const dt=last?Math.min(t-last,50):0;last=t;
 if(!off&&!hold&&track.firstElementChild){x+=dt*.07;const f=track.firstElementChild,w=f.offsetWidth;if(w&&x>=w){x-=w;f.remove();add()}track.style.transform=`translateX(${-x}px)`}
 requestAnimationFrame(step)})}
})();
