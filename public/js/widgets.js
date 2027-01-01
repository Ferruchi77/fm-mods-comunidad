/* Campos propios del panel (V1.2)
   · fmdate  → fecha con el selector nativo del navegador. Sustituye al «datetime» de Decap, que al escribir un «0» reiniciaba el campo y no dejaba teclear años como 2026.
              Guarda el mismo formato de siempre: YYYY-MM-DD.
   · fmpaths → una ruta de instalación por cada «Versión de FM» elegida en el mod. Guarda una lista [{version, path}].
   · fmrich  → (V1.9) editor de texto enriquecido para la descripción y los cambios de cada versión: negrita, lista con guiones, lista numerada (V2.6), color de texto, enlaces y emojis/banderas (V3.0).
               Guarda texto con un marcado sencillo ([texto](https://…), **negrita**, [color=#rrggbb]…[/color], líneas «- »); la conversión vive en /js/richtext.js. */
(function(){
  const CMSx=window.CMS,h=window.h||(CMSx&&CMSx.h),mk=window.createClass||(CMSx&&CMSx.createClass);
  if(!CMSx||!h||!mk){console.warn('widgets.js: panel no disponible');return}
  const plain=v=>v&&typeof v.toJS==='function'?v.toJS():v;

  const DateControl=mk({
    render(){
      const raw=this.props.value,v=raw?String(raw).slice(0,10):'';
      return h('input',{type:'date',id:this.props.forID,className:this.props.classNameWrapper,value:v,min:'1990-01-01',max:'2100-12-31',
        onChange:e=>this.props.onChange(e.target.value),style:{maxWidth:'220px'}});
    }
  });
  const DatePreview=mk({render(){return h('span',null,String(this.props.value||''))}});
  CMSx.registerWidget('fmdate',DateControl,DatePreview);

  // V3.14 · COD-13 · fmpaths y fmlinks eran casi idénticos (incluido el vigilante de 500 ms): una fábrica con lo que cambia en cada uno.
  //   o.field: campo que se guarda en cada {version, <field>} · o.trim: si se recorta el valor al guardarlo · o.empty / o.placeholder / o.help: textos
  const perVersionControl=o=>mk({
    // Decap no vuelve a pintar este campo cuando cambias «Versiones de FM» en otro, así que se lee el borrador al día (getEntry) y se vigila cada medio segundo.
    versions(){
      const e=this.props.getEntry?this.props.getEntry():this.props.entry,d=e&&e.get&&e.get('data'),v=plain(d&&d.get&&d.get('fm_versions'));
      return Array.isArray(v)?v.filter(Boolean):[];
    },
    componentDidMount(){this._k=this.versions().join('|');this._t=setInterval(()=>{const k=this.versions().join('|');if(k!==this._k){this._k=k;this.forceUpdate()}},500)},
    componentWillUnmount(){clearInterval(this._t)},
    current(){const v=plain(this.props.value);return Array.isArray(v)?v:[]},
    isValid(){return o.field!=='url'||this.current().every(x=>!x||!x.url||/^https?:\/\/\S+$/i.test(x.url))||{error:{message:'Cada enlace por versión debe empezar por http:// o https://'}}},
    set(ver,val,all,key=o.field){
      const cur=this.current(),row=Object.assign({version:ver},cur.find(x=>x&&x.version===ver));
      if(val.trim())row[key]=o.trim?val.trim():val;else delete row[key];
      const keep=cur.filter(x=>x&&x.version!==ver);
      if(Object.keys(row).length>1)keep.push(row);
      keep.sort((a,b)=>all.indexOf(a.version)-all.indexOf(b.version));
      this.props.onChange(keep);
    },
    render(){
      const vs=this.versions(),cur=this.current(),box={border:'1px solid #d5d9e2',borderRadius:'8px',padding:'12px',background:'#f8f9fb'};
      if(vs.length<(o.min||2))return h('div',{style:box,id:this.props.forID},
        h('p',{style:{margin:0,color:'#475066'}},o.empty));
      const input=(ver,x,key,placeholder)=>h('input',{type:'text',value:(x&&x[key])||'',placeholder,
        onChange:e=>this.set(ver,e.target.value,vs,key),style:{flex:1,padding:'8px 10px',border:'1px solid #c9ced8',borderRadius:'6px',font:'inherit'}});
      if(o.fields)return h('div',{style:box,id:this.props.forID},
        vs.map(ver=>{const x=cur.find(c=>c&&c.version===ver);
          return h('fieldset',{key:ver,style:{border:'1px solid #c9ced8',borderRadius:'8px',margin:'0 0 10px',padding:'10px'}},h('legend',{style:{fontWeight:700}},ver),
            o.fields.map(([key,name,ph])=>h('label',{key,style:{display:'flex',alignItems:'center',gap:'10px',margin:'0 0 8px'}},h('span',{style:{minWidth:'92px'}},name),input(ver,x,key,ph))));
        }),
        h('p',{style:{margin:'6px 0 0',fontSize:'12px',color:'#6b7280'}},o.help));
      return h('div',{style:box,id:this.props.forID},
        vs.map(ver=>{const x=cur.find(c=>c&&c.version===ver);
          return h('label',{key:ver,style:{display:'flex',alignItems:'center',gap:'10px',margin:'0 0 8px'}},
            h('b',{style:{minWidth:'62px'}},ver),
            h('input',{type:'text',value:x?x[o.field]:'',placeholder:o.placeholder,
              onChange:e=>this.set(ver,e.target.value,vs),style:{flex:1,padding:'8px 10px',border:'1px solid #c9ced8',borderRadius:'6px',font:'inherit'}}));
        }),
        h('p',{style:{margin:'6px 0 0',fontSize:'12px',color:'#6b7280'}},o.help));
    }
  });
  // Rutas por versión de FM y tienda: {version, path (Steam), epic, xbox}
  const PathsControl=perVersionControl({field:'path',trim:false,min:1,
    fields:[['path','Steam','Vacío = se calcula sola'],['epic','Epic Games','Program Files (x86)\\Epic Games\\…'],['xbox','Game Pass','XboxGames\\…\\Content\\…']],
    empty:'Elige primero las «Versiones de FM» en la pestaña 1.',
    help:'Cada versión puede tener una ruta distinta. Lo que dejes vacío en Steam se calcula solo. En Epic Games y Game Pass, si no hay ruta, la web pone «No disponible».'});
  const PathsPreview=mk({render(){return h('span',null,'')}});
  CMSx.registerWidget('fmpaths',PathsControl,PathsPreview);
  const LinksControl=perVersionControl({field:'url',trim:true,
    empty:'Elige 2 o más «Versiones de FM» en la pestaña 1 para poder poner un enlace de descarga distinto a cada una. Con una sola versión basta el campo «Enlace de descarga» de arriba.',
    placeholder:'https://…  (vacío = se usa el enlace de descarga general)',
    help:'Es opcional. Si dejas una versión vacía, esa versión usa el enlace de descarga general. Si no rellenas ninguna, la ficha muestra un solo botón «Descargar mod»; si rellenas alguna, la web muestra un botón «Descargar para FMxx» por cada versión.'});
  const LinksPreview=mk({render(){return h('span',null,'')}});
  CMSx.registerWidget('fmlinks',LinksControl,LinksPreview);

  // ───── fmshots (V3.18) · capturas: varias a la vez. Guarda la misma lista de rutas/URL de siempre ─────
  const ShotsControl=mk({
    shouldComponentUpdate(){return true},   // sin esto Decap no avisa de la imagen elegida en la biblioteca
    getInitialState(){return{busy:''}},
    // admite también el formato de una lista de Decap antigua ({shot}) en copias locales del navegador
    current(){const v=plain(this.props.value);return Array.isArray(v)?v.map(x=>x&&typeof x==='object'?x.shot:x).filter(Boolean):[]},
    add(list){this.props.onChange(this.current().concat(list))},
    componentDidUpdate(){   // imagen elegida en la biblioteca
      const id=this.props.forID,m=this.props.mediaPaths,p=m&&m.get&&m.get(id);
      if(p){this.props.onRemoveInsertedMedia(id);this.add([].concat(plain(p)))}
    },
    async upload(e){
      const input=e.target,files=Array.from(input.files||[]),done=[],bad=[],seen=new Set();input.value='';
      const stamp=Date.now().toString(36);
      for(let i=0;i<files.length;i++){
        const f=files[i],dot=f.name.lastIndexOf('.'),ext=f.name.slice(dot+1).toLowerCase();
        const base=f.name.slice(0,dot).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60)||'captura';
        const name=base+'-'+stamp+'-'+(i+1)+'.'+ext;   // nombre único: no pisa otra imagen ni pregunta si reemplazar
        this.setState({busy:'Añadiendo '+(i+1)+' de '+files.length+'…'});
        try{
          // dos archivos idénticos comparten identificador en Decap y solo se subiría uno: el repetido se ignora
          const key=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',await f.arrayBuffer()))).join();
          if(seen.has(key))continue;seen.add(key);
          await this.props.onPersistMedia(new File([f],name,{type:f.type}),{field:this.props.field});done.push('/img/uploads/'+name)}
        catch(err){console.warn(err);bad.push(f.name)}
      }
      this.setState({busy:''});
      if(done.length)this.add(done);
      if(bad.length)window.alert('No se han podido añadir: '+bad.join(', '));
    },
    addUrl(){
      const u=(window.prompt('Dirección de la imagen (https://…):','https://')||'').trim();
      if(/^https?:\/\/[^\s/]+\.[^\s]+$/i.test(u))this.add([u]);else if(u&&u!=='https://')window.alert('La dirección debe empezar por http:// o https://');
    },
    library(){this.props.onOpenMediaLibrary({controlID:this.props.forID,forImage:true,allowMultiple:false,field:this.props.field})},
    move(i,d){const l=this.current(),j=i+d;if(j<0||j>=l.length)return;const x=l[i];l[i]=l[j];l[j]=x;this.props.onChange(l)},
    remove(i){if(!window.confirm('¿Quitar la captura '+(i+1)+'? Se aplica al guardar la ficha.'))return;const l=this.current();l.splice(i,1);this.props.onChange(l)},
    src(v){   // imagen recién subida (aún sin publicar): se usa la copia en memoria (blob:)
      try{const a=this.props.getAsset(v,this.props.field),s=a?String(a):'';return /^blob:/.test(s)?s:v}catch(e){return v}
    },
    render(){
      const l=this.current(),busy=this.state.busy;
      const btn=(label,title,onClick,off)=>h('button',{type:'button',className:'fms-b',title,'aria-label':label.length>1?undefined:title,onClick,disabled:!!off||!!busy},label);
      return h('div',{id:this.props.forID,className:'fms'},
        h('div',{className:'fms-bar'},
          h('label',{className:'fms-b fms-main'},busy||'Elige imágenes',
            h('input',{type:'file',accept:'image/*',multiple:true,disabled:!!busy,onChange:e=>this.upload(e),className:'fms-file'})),
          btn('Biblioteca','Elegir una imagen ya subida',()=>this.library()),
          btn('Desde URL','Añadir una imagen con su dirección',()=>this.addUrl())),
        l.length?h('div',{className:'fms-grid'},l.map((v,i)=>h('figure',{key:v+i},
          h('img',{src:this.src(v),alt:'Captura '+(i+1)}),
          h('figcaption',null,
            btn('←','Mover antes',()=>this.move(i,-1),i===0),
            h('span',null,i+1),
            btn('→','Mover después',()=>this.move(i,1),i===l.length-1),
            btn('✕','Quitar la captura '+(i+1),()=>this.remove(i))))))
          :h('p',{className:'fms-help'},'Puedes seleccionar varias imágenes a la vez (Ctrl o Mayús + clic).'));
    }
  });
  const ShotsPreview=mk({render(){return h('span',null,'')}});
  CMSx.registerWidget('fmshots',ShotsControl,ShotsPreview);

  // ───── fmrich · editor de texto enriquecido (justificado) ─────
  const RT=window.FMRich;
  if(RT){
    const escH=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    // Banderas por código de país (se construyen con los indicadores regionales, así no dependen de cómo se teclee)
    const flag=cc=>String.fromCodePoint(...cc.toLowerCase().split('').map(c=>0x1F1E6+c.charCodeAt(0)-97));
    const sub=code=>String.fromCodePoint(0x1F3F4,...code.split('').map(c=>0xE0000+c.charCodeAt(0)),0xE007F);   // Inglaterra, Escocia, Gales
    const EMOJIS=[...['es','gb','fr','it','de','pt','br','ar','mx','co','cl','uy','us','nl','be','tr','pl','ru','se','no','dk','at','ch','gr','jp','cn','kr','au','ca','eu','un'].map(flag),
      sub('gbeng'),sub('gbsct'),sub('gbwls'),'🏁','⚽','🏆','🥇','⭐','✅','❌','⚠️','🔥','🆕','🔧','📥','🎮','📺','👕','🏟️','🧤','🥅','📸','🔗','👍','❤️','🎉'];
    const COLORS=['#dc2626','#ea580c','#ca8a04','#16a34a','#2563eb','#7c3aed','#db2777','#475569'];
    const RichControl=mk({
      getInitialState(){return{src:false,color:'#2563eb',emo:false}},
      value(){const v=this.props.value;return v==null?'':String(v)},
      paint(){const ed=this.ed;if(ed)ed.innerHTML=RT.toHtml(this._last)},
      componentDidMount(){this._last=this.value();this.paint();
        this._sel=()=>{const s=window.getSelection&&window.getSelection();if(s&&s.rangeCount&&this.ed&&this.ed.contains(s.anchorNode))this._rng=s.getRangeAt(0).cloneRange()};
        document.addEventListener('selectionchange',this._sel)},
      componentDidUpdate(){   // un cambio que no viene de este editor (otra entrada, deshacer…): se vuelve a pintar
        const v=this.value();if(v!==this._last&&!this.state.src){this._last=v;if(this.ed&&document.activeElement!==this.ed)this.paint()}},
      componentWillUnmount(){document.removeEventListener('selectionchange',this._sel)},
      push(md){if(md===this._last)return;this._last=md;this.props.onChange(md)},
      fromEditor(){if(this.ed)this.push(RT.toMarkup(this.ed))},
      focusEd(){const ed=this.ed;if(!ed)return;ed.focus();
        if(this._rng){const s=window.getSelection();s.removeAllRanges();s.addRange(this._rng)}},
      cmd(name,val){this.focusEd();try{document.execCommand(name,false,val)}catch(e){}this.fromEditor()},
      color(c){this.focusEd();
        try{document.execCommand('styleWithCSS',false,true);document.execCommand('foreColor',false,c);document.execCommand('styleWithCSS',false,false)}catch(e){}
        this.fromEditor()},
      // V3.0 · enlace: convierte el texto seleccionado en [texto](https://…) (o inserta la propia URL si no hay selección)
      link(){
        this.focusEd();const s=window.getSelection(),txt=s?String(s.toString()):'';
        let u=window.prompt('Dirección del enlace (debe empezar por https://):','https://');
        if(!u)return;u=u.trim();
        if(!/^https?:\/\/[^\s()]+$/i.test(u)){window.alert('El enlace debe empezar por http:// o https://, sin espacios ni paréntesis.');return}
        this.focusEd();
        try{if(txt)document.execCommand('createLink',false,u);else document.execCommand('insertHTML',false,'<a href="'+escH(u)+'">'+escH(u)+'</a>')}catch(e){}
        this.fromEditor()},
      // V3.0 · emoji / bandera: se inserta como texto normal en el punto del cursor
      emoji(ch){this.focusEd();try{document.execCommand('insertText',false,ch)}catch(e){}this.fromEditor()},
      toggleSrc(){
        if(this.state.src){this.setState({src:false},()=>this.paint())}   // del marcado al editor
        else{this.fromEditor();this.setState({src:true})}},
      render(){
        const T=this,st=this.state,field=this.props.field,mh=+((field&&field.get&&field.get('min_height'))||180);
        const btn=(label,title,onClick,extra)=>h('button',{type:'button',title,'aria-label':title,className:'fmr-b',onMouseDown:e=>e.preventDefault(),onClick,...extra},label);
        return h('div',{id:this.props.forID,className:'fmr'},
          h('div',{className:'fmr-bar',role:'toolbar'},
            btn(h('b',null,'N'),'Negrita',()=>T.cmd('bold'),{disabled:st.src}),
            btn('• Lista','Lista con guiones (cada línea empieza por «- »)',()=>T.cmd('insertUnorderedList'),{disabled:st.src}),
            btn('1. Lista','Lista numerada (cada línea empieza por «1. », «2. »…)',()=>T.cmd('insertOrderedList'),{disabled:st.src}),
            btn('🔗 Enlace','Convierte el texto seleccionado en un enlace (https://…)',()=>T.link(),{disabled:st.src}),
            btn('Quitar enlace','Quita el enlace del texto seleccionado',()=>T.cmd('unlink'),{disabled:st.src}),
            btn('😀 Emoji','Insertar emoji o bandera (también puedes pegarlos o escribirlos directamente)',()=>T.setState({emo:!st.emo}),{disabled:st.src}),
            h('span',{className:'fmr-sep'}),
            h('span',{className:'fmr-lbl'},'Color:'),
            COLORS.map(c=>h('button',{key:c,type:'button',className:'fmr-sw',title:'Color '+c,'aria-label':'Color '+c,disabled:st.src,style:{background:c},onMouseDown:e=>e.preventDefault(),onClick:()=>T.color(c)})),
            h('input',{type:'color',className:'fmr-col',title:'Elegir otro color',value:st.color,disabled:st.src,
              onMouseDown:()=>T._sel&&T._sel(),
              onChange:e=>{T.setState({color:e.target.value});T.color(e.target.value)}}),
            btn('Quitar formato','Quita negrita y color del texto seleccionado',()=>T.cmd('removeFormat'),{disabled:st.src}),
            h('span',{className:'fmr-grow'}),
            btn(st.src?'✎ Editor':'</> Código',st.src?'Volver al editor visual':'Ver y editar el marcado en bruto',()=>T.toggleSrc(),{className:'fmr-b fmr-code'})),
          st.emo&&!st.src?h('div',{className:'fmr-emo',role:'group','aria-label':'Emojis y banderas'},EMOJIS.map(e=>h('button',{key:e,type:'button',className:'fmr-em',title:e,onMouseDown:ev=>ev.preventDefault(),onClick:()=>T.emoji(e)},e))):null,
          st.src
            ?h('textarea',{className:'fmr-ed fmr-ta',style:{minHeight:mh+'px'},value:this.value(),spellCheck:true,onChange:e=>T.push(e.target.value)})
            :h('div',{className:'fmr-ed',contentEditable:true,suppressContentEditableWarning:true,spellCheck:true,style:{minHeight:mh+'px'},
                ref:el=>{T.ed=el},role:'textbox','aria-multiline':'true',
                onInput:()=>T.fromEditor(),
                onBlur:()=>T.fromEditor(),
                onPaste:e=>{e.preventDefault();const t=(e.clipboardData||window.clipboardData).getData('text/plain');document.execCommand('insertText',false,t)}}),
          h('p',{className:'fmr-help'},'Selecciona un texto y usa los botones (también enlaces, emojis y banderas). Se ve justificado, como en la ficha. Elige colores que se lean bien tanto en el tema claro como en el oscuro.'));
      }
    });
    const RichPreview=mk({render(){return h('div',{dangerouslySetInnerHTML:{__html:window.FMFicha?FMFicha.rich(this.props.value):''}})}});
    CMSx.registerWidget('fmrich',RichControl,RichPreview);
  }else console.warn('widgets.js: richtext.js no cargado; se usa el campo de texto normal');
})();
