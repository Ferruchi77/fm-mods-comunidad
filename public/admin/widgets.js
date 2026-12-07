/* Campos propios del panel (V1.2)
   · fmdate  → fecha con el selector nativo del navegador. Sustituye al «datetime» de Decap, que al escribir un «0» reiniciaba el campo y no dejaba teclear años como 2026.
              Guarda el mismo formato de siempre: YYYY-MM-DD.
   · fmpaths → una ruta de instalación por cada «Versión de FM» elegida en el mod. Guarda una lista [{version, path}].
   · fmrich  → (V1.9) editor de texto enriquecido para la descripción y los cambios de cada versión: negrita, lista con guiones, lista numerada (V2.6), color de texto, enlaces y emojis/banderas (V3.0).
               Guarda texto con un marcado sencillo ([texto](https://…), **negrita**, [color=#rrggbb]…[/color], líneas «- »); la conversión vive en /admin/richtext.js. */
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

  const PathsControl=mk({
    // Decap no vuelve a pintar este campo cuando cambias «Versiones de FM» en otro, así que se lee el borrador al día (getEntry) y se vigila cada medio segundo.
    versions(){
      const e=this.props.getEntry?this.props.getEntry():this.props.entry,d=e&&e.get&&e.get('data'),v=plain(d&&d.get&&d.get('fm_versions'));
      return Array.isArray(v)?v.filter(Boolean):[];
    },
    componentDidMount(){this._k=this.versions().join('|');this._t=setInterval(()=>{const k=this.versions().join('|');if(k!==this._k){this._k=k;this.forceUpdate()}},500)},
    componentWillUnmount(){clearInterval(this._t)},
    current(){const v=plain(this.props.value);return Array.isArray(v)?v:[]},
    set(ver,path,all){
      const keep=this.current().filter(x=>x&&x.version!==ver);
      if(path.trim())keep.push({version:ver,path});
      keep.sort((a,b)=>all.indexOf(a.version)-all.indexOf(b.version));
      this.props.onChange(keep);
    },
    render(){
      const vs=this.versions(),cur=this.current(),box={border:'1px solid #d5d9e2',borderRadius:'8px',padding:'12px',background:'#f8f9fb'};
      if(vs.length<2)return h('div',{style:box,id:this.props.forID},
        h('p',{style:{margin:0,color:'#475066'}},'Elige 2 o más «Versiones de FM» en la pestaña 1 para poder poner una ruta distinta a cada una. Con una sola versión basta el campo «Ruta de instalación» de arriba.'));
      return h('div',{style:box,id:this.props.forID},
        vs.map(ver=>{const x=cur.find(c=>c&&c.version===ver);
          return h('label',{key:ver,style:{display:'flex',alignItems:'center',gap:'10px',margin:'0 0 8px'}},
            h('b',{style:{minWidth:'62px'}},ver),
            h('input',{type:'text',value:x?x.path:'',placeholder:'Vacío = se calcula sola según la categoría',
              onChange:e=>this.set(ver,e.target.value,vs),style:{flex:1,padding:'8px 10px',border:'1px solid #c9ced8',borderRadius:'6px',font:'inherit'}}));
        }),
        h('p',{style:{margin:'6px 0 0',fontSize:'12px',color:'#6b7280'}},'Si dejas una versión vacía, esa usa la ruta automática. En la web cada ruta sale con su botón «Copiar ruta · FMxx».'));
    }
  });
  const PathsPreview=mk({render(){return h('span',null,'')}});
  CMSx.registerWidget('fmpaths',PathsControl,PathsPreview);
  const LinksControl=mk({
    // Decap no vuelve a pintar este campo cuando cambias «Versiones de FM» en otro, así que se lee el borrador al día (getEntry) y se vigila cada medio segundo.
    versions(){
      const e=this.props.getEntry?this.props.getEntry():this.props.entry,d=e&&e.get&&e.get('data'),v=plain(d&&d.get&&d.get('fm_versions'));
      return Array.isArray(v)?v.filter(Boolean):[];
    },
    componentDidMount(){this._k=this.versions().join('|');this._t=setInterval(()=>{const k=this.versions().join('|');if(k!==this._k){this._k=k;this.forceUpdate()}},500)},
    componentWillUnmount(){clearInterval(this._t)},
    current(){const v=plain(this.props.value);return Array.isArray(v)?v:[]},
    set(ver,url,all){
      const keep=this.current().filter(x=>x&&x.version!==ver);
      if(url.trim())keep.push({version:ver,url:url.trim()});
      keep.sort((a,b)=>all.indexOf(a.version)-all.indexOf(b.version));
      this.props.onChange(keep);
    },
    render(){
      const vs=this.versions(),cur=this.current(),box={border:'1px solid #d5d9e2',borderRadius:'8px',padding:'12px',background:'#f8f9fb'};
      if(vs.length<2)return h('div',{style:box,id:this.props.forID},
        h('p',{style:{margin:0,color:'#475066'}},'Elige 2 o más «Versiones de FM» en la pestaña 1 para poder poner un enlace de descarga distinto a cada una. Con una sola versión basta el campo «Enlace de descarga» de arriba.'));
      return h('div',{style:box,id:this.props.forID},
        vs.map(ver=>{const x=cur.find(c=>c&&c.version===ver);
          return h('label',{key:ver,style:{display:'flex',alignItems:'center',gap:'10px',margin:'0 0 8px'}},
            h('b',{style:{minWidth:'62px'}},ver),
            h('input',{type:'text',value:x?x.url:'',placeholder:'https://…  (vacío = se usa el enlace de descarga general)',
              onChange:e=>this.set(ver,e.target.value,vs),style:{flex:1,padding:'8px 10px',border:'1px solid #c9ced8',borderRadius:'6px',font:'inherit'}}));
        }),
        h('p',{style:{margin:'6px 0 0',fontSize:'12px',color:'#6b7280'}},'Es opcional. Si dejas una versión vacía, esa versión usa el enlace de descarga general. Si no rellenas ninguna, la ficha muestra un solo botón «Descargar mod»; si rellenas alguna, la web muestra un botón «Descargar para FMxx» por cada versión.'));
    }
  });
  const LinksPreview=mk({render(){return h('span',null,'')}});
  CMSx.registerWidget('fmlinks',LinksControl,LinksPreview);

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
