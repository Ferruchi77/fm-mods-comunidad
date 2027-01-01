/* Resumen del panel: SOLO LECTURA. Lee el contenido en vivo (GitHub con la sesión de Decap, o decap-server en local); editar se hace en Decap. */
(function(root){
  const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const E=()=>root.FMEstado||require('../../lib/estado.js');
  const filtrar=(l,f)=>l.filter(m=>(!f.q||norm(m.title||m.name).includes(norm(f.q)))&&(!f.estado||E().estado(m.status)===f.estado)&&(!f.cat||(m.categories||[]).includes(f.cat))&&(!f.version||(m.fm_versions||[]).includes(f.version)));
  // categorías se referencian por slug; versiones y distintivos por nombre
  const usos=(mods,items,campo)=>{const key=x=>campo==='categories'?x.slug:x.name,ref=m=>campo==='authors'?(m.authors||[]).map(a=>a.ref).filter(Boolean):m[campo]||[];
    const filas=items.map(x=>({...x,n:mods.filter(m=>ref(m).includes(campo==='authors'?x.slug:key(x))).length})),ok=new Set(items.map(x=>campo==='authors'?x.slug:key(x)));
    return{filas,rotas:[...new Set(mods.flatMap(ref))].filter(k=>!ok.has(k))}};
  if(typeof module==='object'&&module.exports){module.exports={filtrar,usos};return}

  const $=s=>document.querySelector(s),el=(t,txt)=>{const e=document.createElement(t);if(txt!=null)e.textContent=txt;return e};
  const TIPOS={mods:['Mods'],categorias:['Categorías','categories'],versiones:['Versiones','fm_versions'],distintivos:['Distintivos','badges'],autores:['Autores','authors']};
  const ESTADOS={'':'Todos',publicado:'Publicados',borrador:'Borradores',pendiente:'Pendientes',incompatible:'Incompatibles'};
  const D={},F={};let tipo='mods';
  const parse=(file,text)=>{try{return{...JSON.parse(text),slug:file.replace(/\.json$/,'')}}catch{console.warn('JSON no válido:',file);return null}};
  async function cargar(){
    const cfg=await (await fetch('/admin/config.yml')).text(),val=k=>(cfg.match(new RegExp('^\\s*'+k+':\\s*([^\\s#]+)','m'))||[])[1],repo=val('repo'),branch=val('branch')||'main',names=Object.keys(TIPOS);
    const post=async(url,body,headers)=>{const r=await fetch(url,{method:'POST',headers:{'content-type':'application/json',...headers},body:JSON.stringify(body)});if(!r.ok)throw new Error(r.status===401?'SESION':'HTTP '+r.status);return r.json()};
    if(val('local_backend')==='true'&&['localhost','127.0.0.1'].includes(location.hostname)){
      for(const n of names){const l=await post('http://localhost:8081/api/v1',{action:'entriesByFolder',params:{branch,folder:'content/'+n,extension:'json',depth:1}});D[n]=l.map(x=>parse(x.file.path.split('/').pop(),x.data)).filter(Boolean)}
      return}
    let token;try{token=JSON.parse(localStorage.getItem('decap-cms-user')).token}catch{}
    if(!token)throw new Error('SESION');
    const [owner,name]=repo.split('/'),q=`query($owner:String!,$name:String!){repository(owner:$owner,name:$name){${names.map(n=>`${n}:object(expression:${JSON.stringify(branch+':content/'+n)}){... on Tree{entries{name object{... on Blob{text}}}}}`).join(' ')}}}`;
    const j=await post('https://api.github.com/graphql',{query:q,variables:{owner,name}},{authorization:'Bearer '+token});
    if(!j.data||!j.data.repository)throw new Error('GitHub no devolvió el repositorio');
    for(const n of names)D[n]=((j.data.repository[n]||{}).entries||[]).filter(e=>e.name.endsWith('.json')).map(e=>parse(e.name,e.object.text)).filter(Boolean);
  }
  const boton=(txt,on,fn,n)=>{const b=el('button',txt+' ');b.type='button';b.setAttribute('aria-pressed',on);if(n!=null)b.append(el('b',n));b.onclick=fn;return b};
  const guardarURL=()=>history.replaceState(null,'','#'+new URLSearchParams(Object.entries({t:tipo,...F}).filter(x=>x[1])));
  function pintar(){
    guardarURL();const mods=tipo==='mods';
    $('#estados').hidden=!mods;document.querySelectorAll('.m').forEach(x=>x.hidden=!mods);
    $('#estados').replaceChildren(...Object.entries(ESTADOS).map(([k,t])=>boton(t,(F.estado||'')===k,()=>{F.estado=k;pintar();$('#estados [aria-pressed=true]').focus()},filtrar(D.mods,{estado:k}).length)));
    $('#tipos').replaceChildren(...Object.entries(TIPOS).map(([k,[t]])=>boton(t,tipo===k,()=>{tipo=k;pintar();$('#tipos [aria-pressed=true]').focus()},D[k].length)));
    const u=mods?null:usos(D.mods,D[tipo],TIPOS[tipo][1]),l=(mods?filtrar(D.mods,F):filtrar(u.filas,{q:F.q})).sort((a,b)=>String(a.title||a.name).trim().localeCompare(String(b.title||b.name).trim(),'es'));
    const head=mods?['Título','Estado','Categorías','Versiones']:['Nombre','Mods que lo usan'],tr=el('tr');head.forEach(h=>{const th=el('th',h);th.scope='col';tr.append(th)});$('thead').replaceChildren(tr);
    $('tbody').replaceChildren(...l.map(m=>{const r=el('tr'),a=el('a',m.title||m.name||m.slug);a.href=`/admin/#/collections/${tipo}/entries/${encodeURIComponent(m.slug)}`;
      const st=E().estado(m.status),cells=mods?[a,el('span',ESTADOS[st]?ESTADOS[st].replace(/s$/,''):'Sin estado'),(m.categories||[]).map(c=>(D.categorias.find(x=>x.slug===c)||{name:c+' (no existe)'}).name).join(', '),(m.fm_versions||[]).join(', ')]:[a,m.n];
      if(mods)cells[1].className='st '+st;cells.forEach((c,i)=>{const td=el('td');td.dataset.l=head[i];td.append(c);r.append(td)});return r}));
    $('#total').textContent=(l.length?`${l.length} de ${D[tipo].length}`:'Nada coincide. Quita algún filtro.')+(u&&u.rotas.length?` · Referencias rotas en mods: ${u.rotas.join(', ')}`:'');
  }
  cargar().then(()=>{
    const h=new URLSearchParams(location.hash.slice(1));tipo=TIPOS[h.get('t')]?h.get('t'):'mods';
    const opts=(id,t,l)=>{const s=$('#'+id);s.replaceChildren(new Option(t,''),...l.map(x=>new Option(x.name,id==='cat'?x.slug:x.name)));s.value=F[id]=h.get(id)||'';s.onchange=()=>{F[id]=s.value;pintar()}};
    opts('cat','Todas',D.categorias);opts('version','Todas',D.versiones);F.estado=h.get('estado')||'';
    $('#q').value=F.q=h.get('q')||'';$('#q').oninput=e=>{F.q=e.target.value;pintar()};
    $('#limpiar').onclick=()=>{for(const k in F)F[k]='';$('#q').value=$('#cat').value=$('#version').value='';pintar()};
    $('#msg').hidden=true;$('#app').hidden=false;pintar();
  }).catch(e=>{const m=$('#msg');m.textContent=e.message==='SESION'?'Inicia sesión en el editor y vuelve aquí. ':'No se pudo cargar el contenido ('+e.message+'). Recarga la página. ';const a=el('a','Abrir el editor');a.href='/admin/';m.append(a)});
})(typeof self!=='undefined'?self:this);
