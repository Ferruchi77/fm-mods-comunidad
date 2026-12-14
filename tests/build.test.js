// Compila la web en una carpeta temporal y comprueba lo esencial de cada idioma y de las páginas nuevas.
const test=require('node:test'),assert=require('node:assert/strict'),fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const {OUT,r}=require('./_sitio.js').sitio();   // V3.11 · TST-05: compilación base compartida (sin analítica: el valor por defecto se prueba aparte)
const rd=f=>fs.readFileSync(p.join(OUT,f),'utf8');
const slugs=fs.readdirSync('content/mods').filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5));
const PREF={es:'',en:'en/',ca:'ca/',fr:'fr/',pt:'pt-br/',it:'it/'};
const wW=f=>fs.readFileSync(p.join('public',f)).readUInt16LE(26)&0x3fff;   // ancho real del WebP (VP8) para no fijar cifras que cambian al sustituir la imagen
test('la compilación estricta termina sin errores',()=>{assert.equal(r.status,0,r.stderr+r.stdout)});
test('cada idioma genera portada, ficha de cada mod, categorías y versiones',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    assert.ok(fs.existsSync(p.join(OUT,pre,'index.html')),`${l}: portada`);
    assert.ok(fs.existsSync(p.join(OUT,pre,'novedades/index.html')),`${l}: novedades`);
    for(const s of slugs)assert.ok(fs.existsSync(p.join(OUT,pre,'mod',s,'index.html')),`${l}: mod ${s}`);
    assert.ok(fs.existsSync(p.join(OUT,pre,'categoria/skins/index.html')),`${l}: categoría`);
    assert.ok(fs.readdirSync(p.join(OUT,pre,'version')).length>0,`${l}: versiones`)}});
test('las páginas ya traducidas no dejan atributos data-i18n sueltos ni textos {x} sin sustituir',()=>{
  for(const pre of Object.values(PREF)){const h=rd(p.join(pre,'mod',slugs[0],'index.html'));
    assert.ok(!/data-i18n="/.test(h.replace(/<[^>]*data-copy[^>]*>/g,'')),'data-i18n sobrante');
    assert.ok(!/\{(h|n|v|t|x|ok|ko)\}/.test(h),'marcador sin sustituir')}});
test('hay enlace «saltar al contenido», manifest, CSP y rating de accesibilidad básico',()=>{
  const h=rd('index.html');
  assert.match(h,/class="skip"/);assert.match(h,/rel="manifest"/);assert.ok(!/Content-Security-Policy/.test(h),'V3.13: la CSP ya no va en <meta> sino en _headers (tests/csp.test.js)');assert.match(h,/<main id="main"/)});
test('la ficha incluye ¿te funciona?, compartir, favorito y migas con JSON-LD',()=>{
  const h=rd(`mod/${slugs[0]}/index.html`);
  assert.match(h,/data-works=/);assert.match(h,/class="box share"/);assert.match(h,/data-fav=/);assert.match(h,/BreadcrumbList/)});
test('en inglés el listado de autores usa «and», no «y»',()=>{
  const multi=slugs.find(s=>JSON.parse(fs.readFileSync(`content/mods/${s}.json`,'utf8')).authors?.length>1);
  if(!multi)return;const h=rd(`en/mod/${multi}/index.html`);assert.ok(!/<strong>[^<]*<\/a> y /.test(h))});
test('sitemap con hreflang, calidad.json y service worker versionado',()=>{
  assert.match(rd('sitemap.xml'),/hreflang="pt-BR"/);assert.match(rd('sitemap.xml'),/\/categoria\/skins\//);
  assert.ok(JSON.parse(rd('admin/calidad.json')).mods.length===slugs.length);
  assert.ok(!/__BUILD__/.test(rd('sw.js')))});
test('las portadas locales de las fichas existen en disco',()=>{
  for(const s of slugs){const c=JSON.parse(fs.readFileSync(`content/mods/${s}.json`,'utf8')).cover;if(c&&c.startsWith('/img/'))assert.ok(fs.existsSync(p.join('public',c)),`${s}: falta ${c}`)}});
test('las tarjetas con portada local usan srcset 320/640',()=>{
  const h=rd('index.html');assert.match(h,/srcset="\/img\/uploads\/df11-faces-320\.webp 320w, \/img\/uploads\/df11-faces-640\.webp 640w, \/img\/uploads\/df11-faces\.webp 740w"/)});
test('netlify.toml: salta builds sin cambios publicables y no despliega previews',()=>{
  const t=fs.readFileSync('netlify.toml','utf8');
  assert.match(t,/ignore = "git diff --quiet \$CACHED_COMMIT_REF \$COMMIT_REF -- content/);
  assert.match(t,/\[context\.deploy-preview\]\s+ignore = "exit 0"/);assert.match(t,/\[context\.branch-deploy\]\s+ignore = "exit 0"/)});
test('los workflows que hacen commits automáticos que no cambian la web llevan [skip netlify]',()=>{
  assert.match(fs.readFileSync('.github/workflows/sync-autores.yml','utf8'),/autores nuevos detectados en los mods \[skip ci\] \[skip netlify\]/);
  assert.match(fs.readFileSync('.github/workflows/comprobar-enlaces.yml','utf8'),/\[skip netlify\]/)});
test('ficha: la valoración con estrellas va dentro de la caja de descarga, tras las métricas y antes de «Me gusta»',()=>{
  const h=rd(`mod/${slugs[0]}/index.html`),box=h.slice(h.indexOf('class="box dlbox"'));
  assert.equal((h.match(/data-rate=/g)||[]).length,1,'solo debe haber un selector de valoración');
  const iBtn=box.indexOf('data-dlc='),iFst=box.indexOf('class="fst"'),iRate=box.indexOf('data-rate='),iLike=box.indexOf('data-like=');
  assert.ok(iBtn>=0&&iBtn<iFst&&iFst<iRate&&iRate<iLike,`orden incorrecto ${iBtn},${iFst},${iRate},${iLike}`);
  assert.equal((box.match(/data-star="/g)||[]).length,5)});
test('ficha: el contador de «me gusta» ya no usa la clase .fl de las banderas de idioma',()=>{
  const h=rd(`mod/${slugs[0]}/index.html`);assert.match(h,/class="flk" data-fl/);assert.ok(!/class="fl" data-fl/.test(h))});
test('tarjetas: descripción limitada a 5 líneas (V2.8; antes 3) y título a 2, con la fecha y el autor abajo',()=>{
  const css=fs.readFileSync('public/css/style.css','utf8');
  assert.match(css,/\.ex\{[^}]*-webkit-line-clamp:5/);assert.match(css,/\.card h3\{[^}]*-webkit-line-clamp:2/);
  assert.match(css,/\.card \.by\{[^}]*margin-top:auto/)});
test('srcset: tarjetas con 320/640 y ancho real del original',()=>{
  const h=rd('index.html');
  assert.ok(h.includes(`srcset="/img/uploads/realnamefix27_1-320.webp 320w, /img/uploads/realnamefix27_1-640.webp 640w, /img/uploads/realnamefix27_1.webp ${wW('img/uploads/realnamefix27_1.webp')}w" sizes="(max-width:600px) 46vw, 260px"`));
});

// ===== V1.9 =====
const FM=require('../public/js/ficha.js'),read=f=>fs.readFileSync(f,'utf8'),TR=require('./_trad.js');
test('V1.9 · «Más como este» usa las mismas tarjetas y parrilla que «Imprescindibles», fuera de la barra lateral',()=>{
  const all=slugs.map(s=>rd(`mod/${s}/index.html`)).join('\n');
  assert.ok(/<section class="rel-sec"><h2[^>]*>[^<]+<\/h2><div class="grid feat-grid"><a class="card"/.test(all));
  assert.ok(!/class="box rel"/.test(all));
  const h=rd('mod/regenesis-27/index.html'),aside=h.slice(h.indexOf('<aside>'),h.indexOf('</aside>'));
  assert.ok(!aside.includes('rel-sec'),'los relacionados no van dentro de la barra lateral')});
test('V1.9 · la fecha del historial de versiones está destacada (clase ud) y el CSS la define',()=>{
  const h=rd('mod/regenesis-27/index.html');
  assert.ok(/<time class="ud" datetime="2026-11-10"/.test(h)&&/<time class="ud ud-new"/.test(h));
  assert.ok(/time\.ud[^{]*\{[^}]*background:var\(--s2\)/.test(read('public/css/style.css')))});
test('V1.9 · la portada muestra 50 mods de golpe',()=>{assert.ok(/const PAGE=50,/.test(read('public/js/app.js')))});
test('V1.9 · Novedades: filtros, salto por meses y tarjetas con fecha, tipo y portada (y la portada usa las mismas tarjetas)',()=>{
  for(const l of Object.keys(PREF)){
    const h=rd(PREF[l]+'novedades/index.html');
    for(const id of ['nv-list','nv-per','nv-ver','nv-count','nv-reset','nv-empty'])assert.ok(h.includes(`id="${id}"`),`${l}: falta #${id}`);
    assert.ok(/class="nv-seg"/.test(h)&&/class="nv-jump"/.test(h)&&/<section class="nv-m" id="m-\d{4}-\d{2}">/.test(h));
    assert.ok(/<li class="nv nv-(new|upd)"[^>]*data-nt="(new|update)"[^>]*data-dt="\d{4}-\d{2}-\d{2}"/.test(h));
    assert.ok(/<time class="ud/.test(h),l)}
  assert.ok(/<ul class="nvl nv-home"><li class="nv/.test(rd('index.html')))});
test('V1.9 · el nombre del mod se traduce en cada idioma (tarjeta, ficha, SEO y buscador)',(t)=>{
  // V2.8 · basado en los datos: traducción si existe; si está pendiente, el nombre original (fallback). Lo pendiente solo avisa.
  const sl=slugs.includes('megapack-de-caras-3d')?'megapack-de-caras-3d':slugs[0],m=JSON.parse(read(`content/mods/${sl}.json`)),base=String(m.title).trim(),pend=new Set();
  const nm=x=>String(x).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,''),sj=JSON.parse(rd('data/search.json')).find(x=>x.s===sl);
  for(const l of Object.keys(PREF)){const e=TR.expected(base,l),h=rd(PREF[l]+`mod/${sl}/index.html`);
    assert.ok(h.includes(`<h1>${FM.esc(e.text)}</h1>`),`${l}: h1`);assert.ok(h.includes(`<title>${FM.esc(e.text)} (`),`${l}: title`);
    assert.ok(rd(PREF[l]+'mods/index.html').includes(`<h3>${FM.esc(e.text)}</h3>`),`${l}: tarjeta`);
    if(e.pending)pend.add(`${sl} (${l})`);
    else if(l!=='es')assert.equal(sj.tt[l],e.text,`${l}: buscador`);
    if(!e.pending||l==='es')assert.ok(sj.n.includes(nm(e.text)),`${l}: el buscador encuentra «${e.text}»`)}
  assert.ok(sj.n.includes(nm(base)),'el buscador encuentra el nombre original');
  assert.ok(/ttl=m=>\(m\.tt&&m\.tt\[i18n\.lang\]\)/.test(read('public/js/app.js')));
  TR.warn(t,pend)});
test('V1.9 · texto enriquecido: negrita, color y listas con guiones; escapa HTML y se limpia en extractos',()=>{
  assert.equal(FM.rich('Hola **mundo** [color=#ff0000]rojo[/color]\nlinea2\n\n- uno\n- dos <b>x</b>\n\nFin <script>'),
    '<p>Hola <strong>mundo</strong> <span style="color:#ff0000">rojo</span><br>linea2</p><ul><li>uno</li><li>dos &lt;b&gt;x&lt;/b&gt;</li></ul><p>Fin &lt;script&gt;</p>');
  assert.ok(!FM.rich('[color=red;x:y]a[/color]').includes('<span'),'solo colores #rrggbb');
  assert.equal(FM.rich('Texto antiguo\nsin marcado'),'<p>Texto antiguo<br>sin marcado</p>');
  assert.equal(FM.plain('**a** [color=#00ff00]b[/color]\n- c'),'a b c')});
test('V1.9 · panel: guardar publica directo (sin flujo editorial) y descripción/cambios usan el editor enriquecido',()=>{
  const c=read('public/admin/config.yml'),ix=read('public/admin/index.html');
  assert.ok(/^publish_mode: simple$/m.test(c)&&!/^publish_mode: editorial_workflow/m.test(c));
  assert.ok(/name: description, widget: fmrich/.test(c)&&/name: note, widget: fmrich/.test(c));
  assert.ok(/registerWidget\('fmrich'/.test(read('public/js/widgets.js')));
  assert.ok(ix.indexOf('richtext.js')>-1&&ix.indexOf('richtext.js')<ix.indexOf('widgets.js'));
  assert.ok(/text-align:justify/.test(read('public/admin/admin.css'))&&/text-align:justify/.test(read('public/admin/preview.css')))});
test('V1.9 · GitHub Actions: sin acciones de Node 20 y con Node moderno',()=>{
  for(const f of fs.readdirSync('.github/workflows')){const y=read('.github/workflows/'+f);
    assert.ok(!/actions\/(checkout|setup-node)@v[1-5]\b/.test(y),`${f}: acción antigua`);
    for(const m of y.matchAll(/node-version:\s*(\d+)/g))assert.ok(+m[1]>=22,`${f}: node ${m[1]}`)}
  assert.ok(/NODE_VERSION = "(2[2-9]|[3-9]\d)"/.test(read('netlify.toml')))});

test('V2.2 · el CSS define el acento y los tokens en :root y la portada tiene buscador central, píldoras con icono y guía colapsable',()=>{
  const css=read('public/css/style.css'),h=rd('index.html');
  assert.match(css,/:root\{[^}]*--ac:#10b981/);assert.match(css,/:root\[data-theme="light"\]\{[^}]*--ac:#047857/);
  assert.ok(/<section class="wrap hero">[\s\S]*<form class="search search-hero"/.test(h),'el buscador está en el hero');
  assert.equal((h.match(/id="q"/g)||[]).length,1,'un solo #q');
  assert.ok(/<a href="\/mods\/\?cat=[a-z-]+" data-cat="[a-z-]+" title="[^"]*"><svg/.test(h),'píldoras de categoría con icono');
  assert.ok(/<details class="howto"><summary>/.test(h));
  assert.ok(/<span class="ph-b">/.test(h),'app.js añade ahí la insignia Nuevo');
});
test('V2.2 · app.js crea las píldoras de versión a partir del select y las sincroniza',()=>{
  const a=read('public/js/app.js');assert.ok(/className='vpills'/.test(a)&&/\.vp'\)\.forEach/.test(a.replace(/\$\$\(/,'$$(')))});

test('V2.3 · Inicio (/) y catálogo (/mods/): el catálogo con filtros vive en /mods/ y la portada trae categorías, imprescindibles y novedades',()=>{
  const h=rd('index.html'),m=rd('mods/index.html');
  assert.ok(!/id="grid"/.test(h),'la portada ya no lleva el catálogo completo');
  assert.ok(/id="cats"[\s\S]*class="cat-tile" href="\/categoria\//.test(h),'teselas de categoría');
  assert.ok(/class="hero-cta"[\s\S]*href="\/mods\/"/.test(h),'botón a todos los mods');
  assert.ok(/id="feat"/.test(h)&&/id="latest"/.test(h)&&/nv-home/.test(h));
  assert.ok(/<form class="search search-hero" action="\/mods\/"/.test(h),'el buscador del hero envía al catálogo');
  assert.ok(/location\.replace\('\/mods\/'\+location\.search/.test(h),'redirige los enlaces antiguos /?cat=…');
  assert.ok(/id="grid"/.test(m)&&/id="ver"/.test(m)&&/<h1[^>]*>[^<]+<\/h1>/.test(m),'catálogo con filtros y su h1');
  assert.ok(/<a class="nl" href="\/" aria-current="page"/.test(h)&&/<a class="nl" href="\/mods\/" aria-current="page"/.test(m),'menú: página actual marcada');
  const sm=read(p.join(OUT,'sitemap.xml'));assert.ok(sm.includes('/mods/')&&sm.includes('/en/mods/'),'sitemap con /mods/ en cada idioma');
});
test('V2.3 · cada idioma tiene su Inicio y su catálogo con el texto de portada nuevo',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    assert.ok(fs.existsSync(p.join(OUT,pre,'mods','index.html')),`${l}: /mods/`);
    const h=rd(p.join(pre,'index.html')),d=JSON.parse(read('locales/'+l+'.json'));
    assert.ok(h.includes(FM.esc(d.hero_h1)),`${l}: titular nuevo`)}
});

test('V2.3 · fichas renombradas: archivo nuevo, antiguo fuera, redirecciones 301 en cada idioma y estadísticas con alias',()=>{
  const R=JSON.parse(read('scripts/renombrados.json')).slugs,red=rd('_redirects');
  assert.ok(Object.keys(R).length>0);
  for(const [o,n] of Object.entries(R)){
    assert.ok(fs.existsSync(`content/mods/${n}.json`)&&!fs.existsSync(`content/mods/${o}.json`),`${o} → ${n}`);
    for(const pre of ['','/en','/ca','/fr','/pt-br','/it'])assert.ok(red.includes(`${pre}/mod/${o}/ ${pre}/mod/${n}/ 301`),`redirección ${pre}/mod/${o}/`);
    assert.ok(fs.existsSync(p.join(OUT,'mod',n,'index.html'))&&!fs.existsSync(p.join(OUT,'mod',o)),'solo existe la página nueva');
  }
  const ob=JSON.parse(read('scripts/obsoletos.json')).borrar.map(x=>x.ruta);
  for(const o of Object.keys(R))assert.ok(ob.includes(`content/mods/${o}.json`),'el CI avisa de borrar la ficha antigua');
});
test('V2.3 · el nombre del mod sale traducido en cada idioma (también en español si el original está en inglés) y el buscador encuentra el original',(t)=>{
  // V2.8 · basado en los datos: se espera la traducción si existe y, si está pendiente, el nombre original (fallback); lo pendiente solo avisa
  const pend=new Set(),titleOf=l=>s=>rd(p.join(PREF[l],'mod',s,'index.html')).match(/<title>([^<]*)<\/title>/)[1];
  for(const s of slugs){const m=JSON.parse(fs.readFileSync(`content/mods/${s}.json`,'utf8'));if(!String(m.title||'').trim())continue;
    for(const l of Object.keys(PREF)){const e=TR.expected(m.title,l);
      assert.ok(TR.decode(titleOf(l)(s)).startsWith(e.text),`${l}/${s}: el título debe empezar por «${e.text}»`);
      if(e.pending)pend.add(`${s} (${l})`)}}
  const sj=JSON.parse(rd('data/search.json'));
  for(const x of sj){const m=JSON.parse(fs.readFileSync(`content/mods/${x.s}.json`,'utf8')),base=String(m.title).trim();
    assert.equal(x.t,m.title,`buscador: ${x.s} conserva el nombre original`);
    const want=Object.fromEntries(['es',...TR.LANGS].map(l=>[l,TR.get(base,l)]).filter(([l,v])=>v&&v!==base));
    assert.deepEqual(x.tt||{},want,`buscador: ${x.s} lleva todos los nombres traducidos que existan`)}
  TR.warn(t,pend);
});

test('V2.3 · las páginas llevan window.FM_REN y app.js migra favoritos, me gusta y valoraciones al slug nuevo',()=>{
  const R=JSON.parse(read('scripts/renombrados.json')).slugs;
  assert.ok(rd('index.html').includes('window.FM_REN='+JSON.stringify(R)));
  const a=read('public/js/app.js');assert.ok(/window\.FM_REN/.test(a)&&/'fm_favs','fm_likes'/.test(a)&&/'fm_rate','fm_rate_sync'/.test(a));
});

test('V2.3 · search.json lleva el nombre en español (si difiere del original) para que las sugerencias salgan en el idioma de la página',(t)=>{
  let n=0;for(const x of JSON.parse(rd('data/search.json'))){const es=TR.get(x.t,'es');
    if(es&&es!==String(x.t).trim()){n++;assert.equal(x.tt.es,es,`${x.s}: nombre en español`)}else assert.ok(!(x.tt&&x.tt.es),`${x.s}: sin entrada «es» no hay nombre en español`)}
  if(!n)t.diagnostic('AVISO: ninguna ficha tiene nombre en español distinto del original en traducciones.json (nada que comprobar)')});

test('V2.4 · textos corregidos en español mediante la entrada es de traducciones.json',(t)=>{
  // V2.8 · basado en los datos: cada nombre con entrada «es» sale corregido en español (y el original ya no se ve en las tarjetas); los demás idiomas no cambian
  const m=rd('mods/index.html');let n=0;
  for(const s of slugs){const mod=JSON.parse(read(`content/mods/${s}.json`)),base=String(mod.title||'').trim(),es=TR.get(base,'es');
    if(!es||es===base)continue;n++;
    assert.ok(m.includes(`<h3>${FM.esc(es)}</h3>`)&&!m.includes(`<h3>${FM.esc(base)}</h3>`),`${s}: «${es}» en vez de «${base}»`);
    for(const l of TR.LANGS)assert.ok(rd(PREF[l]+'mods/index.html').includes(`<h3>${FM.esc(TR.expected(base,l).text)}</h3>`),`${s}: ${l} no cambia`)}
  if(!n)t.diagnostic('AVISO: no hay entradas «es» en traducciones.json (nada que comprobar)')});
test('V2.5 · las descripciones, instrucciones y avisos de compatibilidad se traducen en cada idioma (ficha y SEO)',(t)=>{
  // V2.8 · basado en los datos: la ficha y su meta description llevan la traducción si existe o, si está pendiente, el texto base (fallback sin error)
  const g=(l,s)=>rd(p.join(PREF[l],'mod',s,'index.html')),meta=h=>TR.decode((h.match(/<meta name="description" content="([^"]*)"/)||[])[1]||'');
  const pre=x=>TR.flat(FM.plain(x)).slice(0,30),pend=new Set();
  for(const s of slugs){const m=JSON.parse(fs.readFileSync(`content/mods/${s}.json`,'utf8'));
    for(const l of Object.keys(PREF)){const h=g(l,s),txt=TR.flat(h);
      for(const campo of ['description','instructions','compat_note']){const v=String(m[campo]||'').trim();if(!v)continue;
        const e=TR.expected(v,l),first=pre(e.text.split('\n').find(x=>x.trim())||e.text);
        if(first)assert.ok(txt.includes(first),`${l}/${s}: «${campo}» debe mostrar «${first}»`);
        if(campo==='description'){const ct=String(m.card_text||'').trim(),ec=ct?TR.expected(ct,l):e;   // V3.2: la meta descripción es el card_text (o, si falta, el extracto de la descripción)
          if(pre(ec.text))assert.ok(meta(h).startsWith(pre(ec.text)),`${l}/${s}: la meta description debe empezar por «${pre(ec.text)}»`)}
        if(!e.pending&&l!=='es'){const bl=TR.flat(FM.plain(v.split('\n').find(x=>x.trim())||v)).slice(0,60);   // la frase en español no puede seguir en la página salvo que forme parte de la propia traducción
          if(bl&&txt.includes(bl))assert.ok(TR.flat(FM.plain(e.text)).includes(bl),`${l}/${s}: «${campo}» traducido no debe seguir en español`)}
        if(e.pending)pend.add(`${s}.${campo} (${l})`)}}}
  assert.ok(g('pt',slugs[0]).includes(JSON.parse(read('locales/pt.json')).install_h||'Instalação'),'los textos de la interfaz se traducen');
  for(const l of Object.keys(PREF))for(const s of slugs)assert.ok(!/\[cite/.test(g(l,s)),`${l}/${s}: sin marcas [cite:]`);
  TR.warn(t,pend);
});
test('V2.5 · translate.js incluye descripción, instrucciones y aviso de compatibilidad (los textos pendientes se avisan, no fallan)',(t)=>{
  assert.match(read('scripts/translate.js'),/add\(m\.description\);add\(m\.instructions\);add\(m\.compat_note\)/);
  const r=cp.spawnSync(process.execPath,['scripts/translate.js','--check'],{encoding:'utf8'});assert.match(r.stdout,/pendientes: \d+/,'translate.js --check debe informar del número de pendientes');const pend=+(r.stdout.match(/pendientes: (\d+)/)||[])[1];if(pend>0)t.diagnostic('AVISO: '+pend+' textos pendientes de traducir (no es un error; ver el issue «Traducciones pendientes»)');
});
test('V2.5 · enlaces de descarga por versión: un botón por versión (la más reciente primero), el general como respaldo y avisos sin fallar',()=>{
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fmdl-'));
  for(const d of ['content','locales','public','scripts'])fs.cpSync(d,p.join(T,d),{recursive:true});
  for(const f of ['build.js','package.json'])fs.copyFileSync(f,p.join(T,f));fs.cpSync('lib',p.join(T,'lib'),{recursive:true});   // V3.6: build.js usa lib/
  const fp=p.join(T,'content/mods/tcm-logos.json'),m=JSON.parse(fs.readFileSync(fp,'utf8'));
  m.download_urls=[{version:'FM27',url:'https://www.mediafire.com/file/aaa/fm27.zip'},{version:'FM26',url:'https://mega.nz/file/bbb'},{version:'FM99',url:'https://x.example/zz'},{version:'FM24',url:'ftp://malo'}];
  fs.writeFileSync(fp,JSON.stringify(m,null,2));
  const O=p.join(T,'out'),r=cp.spawnSync(process.execPath,['build.js'],{cwd:T,env:{...process.env,OUT_DIR:O,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1'},encoding:'utf8'});
  assert.equal(r.status,0,'un enlace mal escrito no tumba el build');
  assert.ok(/FM99/.test(r.stdout+r.stderr)&&/ftp|http/.test(r.stdout+r.stderr),'avisa de los enlaces no válidos');
  const h=fs.readFileSync(p.join(O,'mod/tcm-logos/index.html'),'utf8'),btn=[...h.matchAll(/data-dlc="[^"]*" href="([^"]*)"[^>]*>([^<]*)</g)].map(x=>[x[1],x[2]]);
  assert.deepEqual(btn,[['https://www.mediafire.com/file/aaa/fm27.zip','Descargar para FM27'],['https://mega.nz/file/bbb','Descargar para FM26'],[m.download_url,'Descargar para FM24']]);
  assert.ok(/Download for FM27/.test(fs.readFileSync(p.join(O,'en/mod/tcm-logos/index.html'),'utf8')));
  const fd=fs.readFileSync(p.join(O,'mod/facedrop/index.html'),'utf8'),solo=[...fd.slice(fd.indexOf('class="box dlbox"'),fd.indexOf('class="fst"')).matchAll(/data-dlc=/g)].length;assert.equal(solo,1,'sin enlaces por versión: un solo botón en la caja de descarga (la barra móvil de V3.1 es aparte)');
  fs.rmSync(T,{recursive:true,force:true});
});
test('V2.5 · el panel ofrece el campo de enlaces por versión y el número de descargas va en verde de acento',()=>{
  const cfg=read('public/admin/config.yml'),w=read('public/js/widgets.js'),css=read('public/css/style.css');
  assert.match(cfg,/name: download_urls, widget: fmlinks, required: false/);assert.match(w,/registerWidget\('fmlinks'/);assert.match(read('public/admin/ui.js'),/'download_url','download_urls'/);
  assert.match(css,/\.st \.dl\{[^}]*color:var\(--act\)/);assert.match(css,/\.fst>\.dlc,\.fst>\.dlc b\{color:var\(--act\)\}/);
  for(const l of ['es','en','ca','fr','pt','it'])assert.match(JSON.parse(read('locales/'+l+'.json')).dl_btn_ver,/\{v\}/);
});

test('V2.6 · la ficha muestra las listas numeradas (<ol>) y respeta la numeración tras un texto intermedio',()=>{
  assert.equal(FM.rich('1. a\n2. b'),'<ol><li>a</li><li>b</li></ol>');
  assert.equal(FM.rich('Pasos:\n1. a\nnota\n3. c'),'<p>Pasos:</p><ol><li>a</li></ol><p>nota</p><ol start="3"><li>c</li></ol>');
  assert.equal(FM.rich('- a\n- b'),'<ul><li>a</li><li>b</li></ul>');
  assert.ok(!FM.rich('1. <script>x</script>').includes('<script'));
  // V2.8 · ficha de prueba propia (antes dependía del texto de «Kojuro», que el editor puede cambiar)
  const T=fs.mkdtempSync(p.join(os.tmpdir(),'fmol-'));
  for(const d of ['content','locales','public','scripts'])fs.cpSync(d,p.join(T,d),{recursive:true});
  for(const f of ['build.js','package.json'])fs.copyFileSync(f,p.join(T,f));fs.cpSync('lib',p.join(T,'lib'),{recursive:true});   // V3.6: build.js usa lib/
  const fp=p.join(T,'content/mods/tcm-logos.json'),m=JSON.parse(fs.readFileSync(fp,'utf8'));
  m.description='Pasos de prueba:\n1. Cierra completamente el juego\n2. Copia los archivos\nUna nota intermedia\n3. Realiza una copia de seguridad\n4. Abre el juego';
  fs.writeFileSync(fp,JSON.stringify(m,null,2));
  const O=p.join(T,'out'),b=cp.spawnSync(process.execPath,['build.js'],{cwd:T,env:{...process.env,OUT_DIR:O,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1'},encoding:'utf8'});
  assert.equal(b.status,0,b.stderr);
  const k=fs.readFileSync(p.join(O,'mod/tcm-logos/index.html'),'utf8');
  assert.ok(/<ol><li>Cierra completamente[\s\S]*<ol start="3"><li>Realiza una copia/.test(k),'pasos numerados con continuidad');
  assert.ok(/<ol start="3"><li>Realiza una copia/.test(k.replace(/<\/?strong>/g,'')));
  fs.rmSync(T,{recursive:true,force:true});
});
test('V2.6 · el panel trae un autor preparado en los mods nuevos y el botón de lista numerada',()=>{
  const cfg=read('public/admin/config.yml'),i=cfg.indexOf('name: authors'),blk=cfg.slice(i,i+400);
  assert.match(blk,/widget: list\s+default: \[\{\}\]/);
  assert.match(read('public/js/widgets.js'),/insertOrderedList/);
  assert.match(read('public/css/style.css'),/\.rt ol\{/);
});

test('V2.8 · contenedor fluido en pantallas 2K/ultrawide, ficha con columnas proporcionales y extracto de tarjeta de ~160 caracteres',()=>{
  const css=read('public/css/style.css'),b=read('build.js');
  assert.match(css,/--wrap:clamp\(1180px,88vw,2400px\)/,'el contenedor escala con la pantalla');
  assert.ok(!/body\[data-(home|wide)\] \.wrap\{max-width/.test(css),'sin anchos fijos solo para portada/listados');
  assert.match(css,/@media\(min-width:1920px\)\{\.det\{grid-template-columns:minmax\(0,1\.3fr\) minmax\(0,1fr\)/,'ficha: columnas en 1920px');
  assert.match(css,/@media\(min-width:2560px\)\{[^}]*\.det\{grid-template-columns/,'ficha: columnas en 2560px');
  assert.ok(!/\.path\{[^}]*word-break:break-all/.test(css),'la ruta de instalación ya no se parte en cualquier letra');
  assert.match(css,/\.grid\{[^}]*minmax\(min\(100%,var\(--card-min\)\),1fr\)/);
  assert.match(read('lib/datos.js'),/const exc=t=>\{t=plain\(t\);if\(t\.length<=160\)/,'extracto automático de ~160 caracteres');
  // el extracto largo se corta cerca de 160 y termina en «…»
  const h=rd('index.html'),ex=[...h.matchAll(/<p class="ex">([^<]*)<\/p>/g)].map(x=>x[1].replace(/&[a-z#0-9]+;/g,'x'));
  assert.ok(ex.every(x=>x.length<=162),'ningún extracto automático pasa de ~160');
});

test('V2.8 · descripción de la ficha con tamaño fluido y justificada; extracto de las tarjetas justificado',()=>{
  const css=read('public/css/style.css');
  assert.match(css,/\.desc>\.rt\{font-size:clamp\(1rem,[^}]*1\.3rem\)/,'la descripción escala con la pantalla');
  assert.match(css,/\.desc>\.rt p,\.desc>\.rt ul,\.desc>\.rt ol\{[^}]*text-align:justify/,'párrafos y listas justificados');
  assert.match(css,/\.ex\{[^}]*text-align:justify/,'extracto de las tarjetas justificado');
  assert.ok(!/\.tl \.rt[^{]*\{[^}]*text-align:justify/.test(css),'las notas de versiones no cambian');
});

// ===== V3.1 · descarga en móvil y donaciones =====
const esc1=x=>x.replace(/&/g,'&amp;').replace(/'/g,'&#39;'),V31=['search_ph','donate_p','donate_dl','donate_auth','thx_msg','thx_close','dlbar_aria','nav_support'];
test('V3.1 · las claves nuevas existen en los 6 idiomas con los mismos marcadores {x}',()=>{
  const L=Object.fromEntries(['es','en','ca','fr','pt','it'].map(l=>[l,JSON.parse(read(`locales/${l}.json`))])),ph=s=>(String(s).match(/\{\w+\}/g)||[]).sort().join();
  for(const [l,d] of Object.entries(L))for(const k of V31){assert.ok(typeof d[k]==='string'&&d[k].trim(),`${l}: falta ${k}`);assert.equal(ph(d[k]),ph(L.es[k]),`${l}: marcadores de ${k}`)}
  for(const l of Object.keys(L))assert.ok(L[l].search_ph.length<=18,`${l}: search_ph corto para que no se corte en móvil`)});
test('V3.1 · la ficha lleva barra de descarga móvil, caja con ancla y donación compacta justo debajo de la descarga',()=>{
  for(const [l,pre] of Object.entries(PREF)){
    const h=rd(`${pre}mod/atmosfera-360/index.html`),a=h.slice(h.indexOf('<aside>'),h.indexOf('</aside>'));
    assert.ok(h.includes('<body data-dlbar>'),`${l}: body con data-dlbar`);
    assert.equal((h.match(/class="dlbar"/g)||[]).length,1,`${l}: una barra`);
    assert.match(h,/<div class="dlbar" data-dlbar role="region" aria-label="[^"]+">/,`${l}: barra accesible`);
    assert.match(h,/class="btn primary big" data-dlc="atmosfera-360"/,`${l}: el clic de la barra cuenta la descarga`);
    assert.ok(a.includes('id="descargar"'),`${l}: caja de descarga con ancla`);
    assert.ok(a.indexOf('box donate donate-c')>a.indexOf('dlbox'),`${l}: donación tras la descarga`);
    assert.ok(a.indexOf('box donate donate-c')<a.indexOf('class="box works"'),`${l}: donación antes de «¿te funciona?»`);
    assert.ok(!/class="box donate"/.test(h),`${l}: ya no hay caja grande al final de la ficha`)}});
test('V3.1 · la barra avisa del pago solo cuando procede y con enlaces por versión lleva a la caja',()=>{
  const paid=rd('mod/atmosfera-360/index.html'),bar=h=>h.slice(h.indexOf('class="dlbar"'),h.indexOf('</div></div>',h.indexOf('class="dlbar"')));
  assert.ok(bar(paid).includes('dlbar-n'),'enlace de Patreon: aviso de cuenta o pago');
  const R=FM.make({C:{},CATS:{},BADGE:{},LATEST:'',ad:null,T:(k)=>k,tx:x=>x}),m={slug:'x',vers:['FM26','FM27'],download_url:'https://a.example/c',download_urls:[{version:'FM27',url:'https://d.example/f'}]};
  const multi=R.dlBar(m);assert.ok(multi.includes('href="#descargar"')&&!multi.includes('data-dlc'),'varias versiones: va a la caja de descarga');
  const one=R.dlBar({...m,download_urls:[]});assert.ok(one.includes('data-dlc="x"')&&one.includes('href="https://a.example/c"')&&!one.includes('dlbar-n'),'un enlace: descarga directa y sin aviso de pago');
  assert.ok(R.dlBar({...m,download_urls:[]},{paid:true}).includes('dlbar-n'),'ficha de pago: aviso');
  assert.ok(R.dlBar({...m,download_urls:[],download_url:'https://ko-fi.com/s/abc'}).includes('dlbar-n'),'Ko-fi: aviso de cuenta o pago');
  const free=slugs.map(s=>rd(`mod/${s}/index.html`)).find(h=>!/class="dlbar-n"/.test(h)&&/class="dlbar"/.test(h));
  assert.ok(free,'alguna ficha sin aviso de pago')});
test('V3.1 · portada con donación grande y pie con «Apoya la web» en todos los idiomas; sin marcadores sueltos',()=>{
  const D=JSON.parse(read('locales/es.json'));
  for(const [l,pre] of Object.entries(PREF)){
    const d=JSON.parse(read(`locales/${l}.json`)),h=rd(`${pre}index.html`),f=h.slice(h.indexOf('<footer'));
    assert.ok(/class="box donate"/.test(h),`${l}: portada con la caja de donación`);
    assert.ok(f.includes(`>${d.nav_support}</a>`)&&f.includes('ko-fi.com'),`${l}: pie con enlace de apoyo`);
    assert.ok(!/\{[nd]\}/.test(h),`${l}: marcador sin sustituir`);
    assert.ok(h.includes(esc1(d.donate_p)),`${l}: mensaje genérico en la portada`)}
  assert.ok(!D.donate_p.includes('{n}'),'el mensaje ya no cita cuántos mods hay')});
test('V3.1 · sin /api/stats no se muestra ninguna cifra de descargas (nunca un 0)',()=>{
  for(const [l,pre] of Object.entries(PREF)){const d=JSON.parse(read(`locales/${l}.json`)),h=rd(`${pre}index.html`);
    const [hd,tl]=d.donate_dl.split('{d}'),rx=new RegExp(hd.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\d[\\d.,\\s\\u202f\\u00a0]*'+tl.replace(/[.*+?^${}()|[\]\\]/g,'\\$&'));
    assert.ok(!rx.test(h),`${l}: sin frase de descargas`)}});
test('V3.1 · con /api/stats al compilar, el mensaje suma las descargas con el formato del idioma',async()=>{
  const http=require('http'),srv=http.createServer((q,s)=>{s.setHeader('content-type','application/json');s.end(JSON.stringify({a:{downloads:12000},b:{downloads:345},c:{downloads:0},d:{likes:3},e:null}))});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const out=fs.mkdtempSync(p.join(os.tmpdir(),'fm31-')),code=await new Promise(ok=>cp.spawn(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:out,SYNC_AUTHORS:'0',URL:`http://127.0.0.1:${srv.address().port}`},stdio:'ignore'}).on('close',ok));
  srv.close();assert.equal(code,0);
  const es=fs.readFileSync(p.join(out,'mod/atmosfera-360/index.html'),'utf8'),en=fs.readFileSync(p.join(out,'en/index.html'),'utf8');
  assert.ok(es.includes('Ya se han hecho 12.345 descargas'),'es: 12.345');
  assert.ok(en.includes('12,345 downloads through this site so far'),'en: 12,345')});
test('V3.1 · aviso tras la descarga: una vez por sesión, no vuelve en 24 h tras cerrarlo y no roba el foco',()=>{
  const AV=require('../public/js/aviso.js');   // V3.14 · COD-07: módulo UMD (antes se recortaba el texto de app.js)
  const DAY=864e5,mkEl=()=>{const e={children:[],cls:new Set(),attrs:{},ls:{},dataset:{}};e.classList={add:c=>e.cls.add(c),remove:c=>e.cls.delete(c)};e.setAttribute=(k,v)=>{e.attrs[k]=v};e.addEventListener=(t,f)=>{e.ls[t]=f};e.appendChild=c=>{e.children.push(c);return c};e.append=(...c)=>e.children.push(...c);e.focus=()=>{throw new Error('el aviso no debe robar el foco')};let t='';Object.defineProperty(e,'textContent',{get:()=>t,set:v=>{t=v;e.children=[]}});return e};
  const make=(store,sess,links=[1])=>{const box={},ss={getItem:k=>sess[k]??null,setItem:(k,v)=>{sess[k]=v}},
    ls={get:(k,d)=>store[k]==null?d:JSON.parse(store[k]),set:(k,v)=>{store[k]=JSON.stringify(v)}},
    doc={createElement:mkEl,body:{appendChild:e=>{box.el=e}},querySelector:()=>({href:'https://ko-fi.com/x'})};
    const thx=AV.make({dlLinks:links,document:doc,win:{sessionStorage:ss},ls,tr:k=>k});return{thx,box}};
  assert.equal(make({},{},[]).thx,null,'sin enlaces de descarga no hay aviso');
  const store={},sess={},A=make(store,sess);
  assert.equal(A.thx.show(),true,'primera descarga: se muestra');
  assert.equal(A.box.el.attrs.role,'status');assert.ok(A.box.el.cls.has('on'));
  assert.equal(A.box.el.children[0].textContent,'thx_msg');
  assert.equal(A.thx.show(),false,'segunda descarga de la misma sesión: no se repite');
  assert.equal(make(store,sess).thx.show(),false,'misma sesión, otra página: no se repite');
  const close=A.box.el.children[1].children.at(-1);close.ls.click();
  assert.ok(!A.box.el.cls.has('on')&&!A.box.el.children.length,'cerrar lo quita');
  assert.ok(+JSON.parse(store.fm_thx_off)>0,'se guarda cuándo se cerró');
  assert.equal(make(store,{}).thx.show(),false,'sesión nueva pero cerrado hace menos de 24 h');
  store.fm_thx_off=JSON.stringify(Date.now()-.5*DAY);assert.equal(make(store,{}).thx.show(),false,'12 h: aún no');
  store.fm_thx_off=JSON.stringify(Date.now()-1.1*DAY);assert.equal(make(store,{}).thx.show(),true,'26 h: vuelve a poder salir')});
test('V3.1 · el CSS define la barra móvil (solo <920 px, sin imprimir, con zona segura) y el JS la oculta junto a la caja',()=>{
  const css=read('public/css/style.css'),js=read('public/js/app.js');
  assert.match(css,/\.dlbar\{display:none\}/,'oculta en escritorio por defecto');
  assert.match(css,/@media\(max-width:919px\)\{[^@]*body\[data-dlbar\]\{padding-bottom:calc\([^)]*env\(safe-area-inset-bottom/,'hueco para no tapar el pie');
  assert.match(css,/@media print\{\.dlbar,\.thx,/,'no se imprime');
  assert.match(css,/\.dlbar\{[^}]*background:var\(--hdbg\)/,'usa variables de tema (claro y oscuro)');
  assert.match(js,/IntersectionObserver\(es=>es\.forEach\(e=>bar\.classList\.toggle\('off'/,'JS que oculta la barra');
  assert.ok(read('public/js/aviso.js').includes("'fm_thx_off'")&&read('public/js/aviso.js').includes('1*DAY'))});
test('V3.1 · el botón de la taza del encabezado tiene etiqueta accesible en cada idioma',()=>{
  for(const [l,pre] of Object.entries(PREF)){const d=JSON.parse(read(`locales/${l}.json`)),h=rd(`${pre}mod/atmosfera-360/index.html`);
    assert.ok(h.includes(`class="x kofi"`)&&h.includes(`aria-label="${d.kofi_label.replace(/'/g,'&#39;')}"`),`${l}: etiqueta de la taza`)}});

// ===== V3.2 · visibilidad: dominio, analítica sin cookies y meta descripciones =====
const unesc=x=>x.replace(/&#39;/g,"'").replace(/&quot;/g,'"').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&');
const metaOf=(h,k)=>unesc((h.match(new RegExp(`${k}" content="([^"]*)"`))||[])[1]||'');
test('V3.2 · la meta descripción de cada ficha usa card_text (o el extracto), ≤160 caracteres, y og/twitter coinciden',()=>{
  const AM=JSON.parse(read('locales/es.json'));assert.ok(AM);let conTexto=0;
  for(const [l,pre] of Object.entries(PREF))for(const s of slugs){
    const h=rd(`${pre}mod/${s}/index.html`),d=metaOf(h,'name="description'),m=JSON.parse(read(`content/mods/${s}.json`));
    assert.ok(d.length>20&&d.length<=160,`${l}/${s}: descripción de ${d.length} caracteres`);
    assert.equal(metaOf(h,'og:description'),d,`${l}/${s}: og:description`);assert.equal(metaOf(h,'twitter:description'),d,`${l}/${s}: twitter:description`);
    if(l==='es'&&String(m.card_text||'').trim()){conTexto++;const ct=String(m.card_text).trim().replace(/\s+/g,' ');
      assert.ok(d.startsWith(ct.slice(0,15)),`${s}: la descripción es su card_text`)}
    if(l==='es')assert.ok(!/^Qué está incluido/i.test(d),`${s}: sin el texto de la cabecera de la ficha`)}
  assert.ok(conTexto>=50,'la mayoría de fichas usa card_text')});
test('V3.2 · el idioma de la meta descripción es el de la página (misma que el texto de la tarjeta)',()=>{
  for(const [l,pre] of Object.entries(PREF)){const h=rd(`${pre}mod/atmosfera-360/index.html`),d=metaOf(h,'name="description'),card=unesc((rd(`${pre}mods/index.html`).match(/data-slug="atmosfera-360"[\s\S]*?<p class="ex hook">([^<]*)<\/p>/)||[])[1]||'');
    if(card)assert.ok(d===card||card.startsWith(d.replace(/…$/,'')),`${l}: descripción = texto de la tarjeta`)}});
test('V3.2 · sin analytics no hay ningún script de estadísticas y la CSP no se toca',()=>{
  const src=read('build.js');assert.match(src,/analytics:process\.env\.ANALYTICS!==undefined\?process\.env\.ANALYTICS:'goatcounter:fmmods'/,'V3.3: por defecto GoatCounter «fmmods»; la variable ANALYTICS (también vacía) manda');
  for(const [l,pre] of Object.entries(PREF)){const h=rd(`${pre}index.html`);
    assert.ok(!/goatcounter|plausible|umami|cloudflareinsights|data-cf-beacon/i.test(h),`${l}: sin script de analítica`);
    }
  const csp=rd('_headers').match(/^\/mod\/\*\n  Content-Security-Policy: (.*)$/m)[1];assert.ok(/script-src 'self'( 'sha256-[^']+')+; style-src/.test(csp)&&csp.includes(`connect-src 'self'; frame-src`),'V3.13: CSP en _headers sin hosts de analítica');
  assert.ok(!/Estadísticas de visitas/.test(rd('privacidad/index.html')),'Privacidad sin sección de estadísticas')});
const buildAna=(v)=>{const out=fs.mkdtempSync(p.join(os.tmpdir(),'fm32-')),r2=cp.spawnSync(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:out,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',ANALYTICS:v},encoding:'utf8'});return{out,r2,h:f=>fs.readFileSync(p.join(out,f),'utf8')}};
test('V3.2 · con analytics se añade solo ese script, la CSP admite solo ese host y Privacidad lo explica',()=>{
  const CASOS=[['goatcounter:fmmods','GoatCounter','gc.zgo.at','fmmods.goatcounter.com'],['plausible:fmmods.com','Plausible','plausible.io','plausible.io'],['umami:123e4567-e89b-12d3-a456-426614174000@cloud.umami.is','Umami','cloud.umami.is','cloud.umami.is'],['cloudflare:0123456789abcdef0123456789abcdef','Cloudflare Web Analytics','static.cloudflareinsights.com','cloudflareinsights.com']];
  for(const [v,name,sh,ch] of CASOS){const {r2,h}=buildAna(v);assert.equal(r2.status,0,v+r2.stderr);
    const csp=h('_headers').match(/^\/mod\/\*\n  Content-Security-Policy: (.*)$/m)[1];
    for(const f of ['index.html','en/index.html','mod/atmosfera-360/index.html']){const x=h(f);
      assert.equal((x.match(/<script[^>]*(goatcounter|plausible|umami|cloudflareinsights)[^>]*><\/script>/g)||[]).length,1,`${v} ${f}: un solo script`);
      assert.ok(new RegExp(`script-src 'self'( 'sha256-[^']+')+ https://${sh.replace(/\./g,'\\.')};`).test(csp),`${v}: script-src`);assert.ok(csp.includes(`connect-src 'self' https://${ch};`),`${v}: connect-src`);
      assert.ok(/default-src 'self'/.test(csp)&&/object-src 'none'/.test(csp)&&/form-action 'self'/.test(csp),`${v}: resto de la CSP igual`)}
    const pv=h('privacidad/index.html');assert.ok(pv.includes('Estadísticas de visitas')&&pv.includes(name)&&/no usa cookies/.test(pv),`${v}: Privacidad`)}});
test('V3.2 · un valor de analytics mal escrito se ignora con aviso y no inyecta nada',()=>{
  for(const v of ['basura','goatcounter:','goatcounter:a"><script>x</script>','plausible:no es un dominio','umami:123@x.com','cloudflare:zzz']){const {r2,h}=buildAna(v);
    assert.equal(r2.status,0,v);assert.ok(/analytics «.*» no es válido/.test(r2.stderr+r2.stdout),`${v}: aviso`);
    const x=h('index.html');assert.ok(!/goatcounter|plausible|umami|cloudflareinsights/i.test(x)&&!/<script>x<\/script>/.test(x),`${v}: sin script`);assert.ok(h('_headers').match(/^\/mod\/\*\n  Content-Security-Policy: (.*)$/m)[1].includes(`connect-src 'self'; frame-src`),`${v}: CSP intacta`)}});
test('V3.2 · los clics de Ko-fi (cabecera, ficha, aviso, pie) y «Descargar» llevan evento',()=>{
  for(const [l,pre] of Object.entries(PREF)){const h=rd(`${pre}mod/atmosfera-360/index.html`);
    for(const lugar of ['cabecera','ficha','pie'])assert.equal((h.match(new RegExp(`data-ev="kofi/${lugar}"`,'g'))||[]).length,1,`${l}: kofi/${lugar}`);
    assert.ok(rd(`${pre}index.html`).includes('data-ev="kofi/portada"'),`${l}: kofi/portada`)}
  const js=read('public/js/app.js');assert.ok(read('public/js/aviso.js').includes("a.dataset.ev='kofi/aviso'"),'aviso tras la descarga');assert.ok(js.includes("track('descarga',slug)"),'descarga')});
test('V3.2 · track() habla con GoatCounter, Plausible o Umami, no hace nada sin ellos y nunca lanza error',()=>{
  const run=win=>require('../public/js/eventos.js').make(win);   // V3.14 · COD-07: módulo UMD
  const gc=[];run({goatcounter:{count:o=>gc.push(o)}})('kofi','ficha');assert.deepEqual(gc,[{path:'ev/kofi/ficha',title:'kofi · ficha',event:true}]);
  const pl=[];run({plausible:(...x)=>pl.push(x)})('descarga','mod-x');assert.deepEqual(pl,[['descarga',{props:{lugar:'mod-x'}}]]);
  const um=[];run({umami:{track:(...x)=>um.push(x)}})('kofi');assert.deepEqual(um,[['kofi',undefined]]);
  assert.doesNotThrow(()=>run({})('kofi','pie'));assert.doesNotThrow(()=>run({goatcounter:{count(){throw new Error('x')}}})('kofi'))});
test('V3.2 · el dominio está en un solo sitio por archivo y coincide entre build.js y el panel (config.yml)',()=>{
  const cfg=read('public/admin/config.yml'),base=cfg.match(/^\s+base_url:\s*(\S+)/m)[1],site=cfg.match(/^site_url:\s*(\S+)/m)[1],bj=read('build.js').match(/\|\|'(https:\/\/[^']+)',\s*\n\s*x:/)[1];
  assert.equal(base,site,'base_url y site_url iguales');assert.equal(bj,site,'el dominio por defecto de build.js es el mismo que el del panel: se cambian juntos');
  assert.match(read('build.js'),/domain:''/,'ajuste domain vacío por defecto');
  const src=read('build.js');assert.ok(src.includes("if(C.domain&&!process.env.URL)C.url="),'domain solo se usa si Netlify no pone URL')});

// ===== V3.3 · analítica por defecto e informe de fichas incompletas =====
test('V3.3 · por defecto la web usa GoatCounter (fmmods) con la CSP mínima, y ANALYTICS vacía la desactiva',()=>{
  const out=fs.mkdtempSync(p.join(os.tmpdir(),'fm33-')),env={...process.env,OUT_DIR:out,SYNC_AUTHORS:'0',NO_STATS_FETCH:'1',STRICT:'1'};delete env.ANALYTICS;
  const r3=cp.spawnSync(process.execPath,['build.js'],{env,encoding:'utf8'});assert.equal(r3.status,0,r3.stderr+r3.stdout);
  const csp=fs.readFileSync(p.join(out,'_headers'),'utf8').match(/^\/mod\/\*\n  Content-Security-Policy: (.*)$/m)[1];
  for(const f of ['index.html','en/index.html','mod/atmosfera-360/index.html']){const x=fs.readFileSync(p.join(out,f),'utf8');
    assert.equal((x.match(/<script data-goatcounter="https:\/\/fmmods\.goatcounter\.com\/count" async src="https:\/\/gc\.zgo\.at\/count\.js"><\/script>/g)||[]).length,1,`${f}: un solo script de GoatCounter`);
    assert.ok(/script-src 'self'( 'sha256-[^']+')+ https:\/\/gc\.zgo\.at;/.test(csp)&&csp.includes("connect-src 'self' https://fmmods.goatcounter.com;"),`${f}: la CSP admite solo GoatCounter`)}
  const pv=fs.readFileSync(p.join(out,'privacidad/index.html'),'utf8');assert.ok(pv.includes('Estadísticas de visitas')&&pv.includes('GoatCounter')&&/no usa cookies/.test(pv),'Privacidad lo explica');
  assert.ok(!/goatcounter/i.test(rd('index.html')),'con ANALYTICS vacía (compilación base) no hay script')});
test('V3.3 · calidad.json marca las fichas Imprescindible (feat) y el informe solo avisa',()=>{
  const q=JSON.parse(rd('admin/calidad.json')).mods;assert.equal(q.length,slugs.length);
  for(const m of q){assert.equal(typeof m.feat,'boolean',m.slug);assert.ok(Array.isArray(m.missing),m.slug)}
  const imp=slugs.filter(s=>{const m=JSON.parse(read(`content/mods/${s}.json`));return m.featured===true||(m.badges||[]).includes('Imprescindible')});
  assert.ok(imp.every(s=>q.find(m=>m.slug===s).feat),'las Imprescindible salen con feat:true');
  assert.equal(r.status,0,'fichas incompletas no hacen fallar la compilación estricta');assert.ok(/imprescindibles; detalle/.test(r.stdout),'el build resume cuántas imprescindibles están incompletas')});

// V3.14 · COD-12 · la petición de estadísticas del build espera poco: un /api/stats que no contesta no alarga la compilación ni la tumba.
test('COD-12 · /api/stats sin respuesta: el build termina en pocos segundos, sin descargas totales',async()=>{
  const http=require('http'),srv=http.createServer(()=>{/* nunca contesta */});
  await new Promise(ok=>srv.listen(0,'127.0.0.1',ok));
  const out=fs.mkdtempSync(p.join(os.tmpdir(),'fm312-')),t0=Date.now(),code=await new Promise(ok=>cp.spawn(process.execPath,['build.js'],{env:{...process.env,OUT_DIR:out,SYNC_AUTHORS:'0',URL:`http://127.0.0.1:${srv.address().port}`},stdio:'ignore'}).on('close',ok)),ms=Date.now()-t0;
  srv.closeAllConnections&&srv.closeAllConnections();srv.close();
  const es=fs.readFileSync(p.join(out,'mod/atmosfera-360/index.html'),'utf8');fs.rmSync(out,{recursive:true,force:true});
  assert.equal(code,0);assert.ok(ms<7000,`el build tardó ${ms} ms esperando a /api/stats`);assert.ok(!/Ya se han hecho \d/.test(es),'sin datos: no muestra descargas totales')});
