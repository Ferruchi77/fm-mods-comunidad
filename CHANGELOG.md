# Cambios

*Formato de versión: **V2.3** (mayor.menor). La siguiente será V2.4, y así sucesivamente.*

## V3.23 (rutas por tienda y fechas en las tarjetas)
- En los plugins de BepInEx, Steam, Epic Games y Game Pass muestran su ruta por defecto.
- Las tarjetas vuelven a enseñar la fecha de creación y la de última actualización, también en la portada y en móvil.

## V3.22 (vuelta atrás de la V3.21)
- La cabecera de la ficha y su botón de pausa vuelven a como estaban en la V3.20.
- «Mis favoritos» y el corazón de las tarjetas en los 6 idiomas.

## V3.21 (ficha y favoritos)
- La captura de la cabecera de la ficha se ve entera, más pequeña y con el título debajo.
- «Mis favoritos» y el resto de textos de `revista.js` en los 6 idiomas.

## V3.20 (portada, categorías y ficha)
- Botón de pausa con texto, encima de la captura de la portada (clave `pt_play`).
- Métricas en orden descargas, valoración, me gusta (tarjetas y ficha).
- Las tarjetas entran de izquierda a derecha al cambiar de categoría (no con «reducir movimiento»).
- URL de categoría según el nombre en cada idioma (`plugins`, `graficos`, `graphics`…), con 301 desde las antiguas.
- Apps externas: sin selector de ruta; texto configurable en Categorías → App externa.
- Se quitan los pasos de instalación genéricos; se conservan las «instrucciones» propias de cada ficha.

## V3.19 (interfaz: auditoría visual y de usabilidad)
- **Tarjetas válidas y accesibles:** la tarjeta pasa de `<a class="card">` a `<article class="card">` con **un solo enlace** (el título), estirado por toda la tarjeta con `.card-link::after`. El botón de favoritos ya no queda dentro de un enlace (HTML inválido) y el lector de pantalla lee solo el título, no toda la tarjeta. Cambia `lib/tarjeta.js` y `public/css/style.css`; `revista.js` no cambia su lógica. El anillo de foco se dibuja sobre toda la tarjeta.
- **Portada con buscador y categorías:** el buscador (el mismo de las demás páginas, con sugerencias) y las categorías vuelven a la portada, encima de «Mods imprescindibles». Ojo: **revierte** la decisión anterior de «la portada no lleva buscador» (la prueba de `build.test.js` ahora exige exactamente un `id="q"`).
- **Hero:** flechas «anterior/siguiente» (`#pt-prev`, `#pt-next`) y pausa dentro del marco de la captura, 44×44 px, con nombre traducido (claves `pt_pause`, `pt_prev`, `pt_next` en los 6 idiomas). Solo la captura visible lleva `alt`; el resto va con `alt=""`. Captura más baja (900 px de ancho máximo). Se elimina la franja amarilla (`.pt-tape`), que repetía los mismos mods que el hero y la rejilla, y la fila de portadas se oculta en móvil.
- **Movimiento reducido:** con «reducir movimiento» la portada arranca en pausa; el brillo del bloque «café» (`.donate`) hace 3 pulsos y para, y se apaga con `prefers-reduced-motion`.
- **Móvil:** la cabecera deja fija solo la fila superior; la navegación se desvanece por el borde derecho; los mods destacados usan tarjeta compacta (≈200 px en vez de ≈500 px); los bloques «café» y «X» apilan el icono; zonas táctiles de 44 px; texto mínimo de 12 px; logo con `aria-label`.
- **Tarjetas:** sin la etiqueta «Imprescindible» dentro de la propia sección «Mods imprescindibles»; «—» en vez de «Sin cambios» cuando no hay actualización.
- **`portada.css` consolidado:** una sola declaración por regla (`.pt-stage` estaba 3 veces), sin `::after` oculto, sin animaciones CSS ya sin uso y casi sin `!important`.
- **Pruebas:** `tests/interfaz.test.js` (nuevo); `tests/build.test.js` y `tests/seo-i18n.test.js` adaptados a `<article class="card">` y a la portada sin franja y con buscador. No toca `content/` ni `public/img/`. Versión **V3.19** (3.19.0).

## V3.18 (subir imágenes desde el panel)
- **Arreglado «TypeError: Failed to fetch» al guardar una ficha con una imagen nueva:** la CSP del panel no permitía `blob:` en `connect-src`, y Decap lee con `fetch()` la imagen elegida antes de subirla a GitHub. Cambia `lib/salida.js` y se añade la comprobación en `tests/csp.test.js`.
- **La imagen subida ya se ve en la vista previa:** Decap 3.17.1 buscaba la imagen en la web antes de estar publicada. Actualizado a **Decap 3.20.0**.
- **Capturas de varias en varias:** campo propio `fmshots` («Elige imágenes», biblioteca, URL, ordenar y quitar). Los datos guardados no cambian de formato.
- Versión **V3.18** en el pie de la web (`build.js`) y en `package.json` (3.18.0).

## V3.17 (tests y calidad continua)
- **TST-02 · `app.js` y `sw.js` se ejecutan en las pruebas:** `tests/app.test.js` carga `public/js/app.js` en jsdom sobre el HTML real compilado (portada, catálogo, ficha) con `fetch` simulado: filtros, búsqueda y sugerencias, «Cargar más» (50 mods de golpe), píldoras de versión y votos. `tests/sw.test.js` ejecuta el `sw.js` compilado (con `__BUILD__` ya sustituido) en un contexto `vm` con caché y red simuladas. Se quitan de `tests/build.test.js` las aserciones por expresión regular sobre el texto de `app.js`, que se rompían al reformatear sin probar comportamiento. **`app.js` no se reescribe:** solo el arnés y las pruebas.
- **TST-03 · `syncAuthors` y la validación de fichas con carpeta temporal:** `tests/sync-autores-ramas.test.js` ejecuta `scripts/sync-autores.js` sobre una copia mínima (solo `content/mods` y `content/autores`) y `tests/fichas-validacion.test.js` cubre `lib/fichas.js` (carga y las rutas de error: una ficha rota no se publica en silencio).
- **TST-06 · cobertura de ramas y mutación en los módulos críticos:** nuevo `scripts/mutar.js`, un mutador manual **sin dependencias** (cambia `===` por `!==`, `&&` por `||`, `true` por `false`, quita un `!`…, ejecuta las pruebas que cubren ese módulo sobre una **copia** del proyecto y anota los mutantes que «sobreviven»). Cubre `lib/fichas.js`, `lib/estado.js`, `lib/salida.js`, `netlify/functions/_lib/guard.mjs` y `lib/datos.js`. **No se ejecuta en `npm test` ni en el CI.** Uso: `node scripts/mutar.js [--modulo lib/fichas.js] [--max 30] [--semilla 1] [--lista] [--min 70]`.
- **TST-07 · calidad de `dist/` en el CI (solo avisa):** `scripts/presupuesto.js` mide cada página (HTML + css/js/fuentes que carga, en gzip) y avisa con un `::warning` si pasa de 100 KB de HTML o 300 KB en total (`tests/presupuesto.test.js` lo prueba con un `dist/` artificial; que el sitio crezca no rompe `npm test`). `ci.yml` añade tres pasos tras la compilación estricta: presupuesto (activo), validador HTML Nu y axe con `pa11y-ci`. **Los dos últimos no instalan nada** (SEG-17): se activan solos cuando `vnu-jar` / `pa11y-ci` estén en `devDependencies` y `npm ci` los traiga. Ninguno hace fallar el CI.
- **Pruebas:** 374 en verde. Ninguna exige «0 traducciones pendientes».
- No toca `content/`, `public/img/` ni `locales/`. Versión **V3.17** en el pie de la web (`build.js`) y en `package.json` (3.17.0).

## V3.16 (SEO e i18n menor)
- **I18N-05 · ids únicos en la bandera inglesa:** el `clipPath` `fmuj` se pintaba dos veces en `/en/` (botón y menú) con el mismo id (HTML inválido). `flag(l,k)` en `lib/componentes.js` da a cada uso el suyo (`fmuj-<k>`). Comprobado en las 972 páginas: ningún id repetido.
- **I18N-04 · textos sueltos a `locales/`:** «mods» de la portada, el `aria-label` de la publicidad (`ad_label`) y las meta descriptions de categorías y versiones salen de claves y se cortan con `cut()` (≤ 155 caracteres, nunca a media palabra).
- **I18N-07 · una sola clave de búsqueda:** `searchKey(m)` (en `lib/datos.js`) alimenta `data-t` de la parrilla y `n` de `search.json`; antes las sugerencias no incluían el texto breve (`card_text`) y los mismos términos daban resultados distintos.
- **I18N-02 · un feed RSS por idioma:** `/rss.xml` (es) y `/en/`, `/ca/`, `/fr/`, `/pt-br/`, `/it/rss.xml`, con canal, «Nuevo:»/«Actualizado:» y categorías desde `locales/*.json`; cada página anuncia y enlaza el feed de su idioma.
- **I18N-08 · `theme-color` y manifiesto:** `theme-color` alineado con el fondo real (`#0f172a`) y `manifest.webmanifest` con `lang` e `id`.
- **I18N-03 (opcional) · NO hecho a propósito:** el índice de sitemaps por idioma queda pendiente (`sitemap.xml` sigue siendo un solo archivo válido, pero grande).
- **Pruebas:** `tests/seo-i18n.test.js`. No toca `content/` ni `public/img/`. Versión **V3.16** (3.16.0).

## V3.15 (interfaz y accesibilidad)
- **UI-04 · contraste de no texto ≥ 3:1 (WCAG 1.4.11):** `--bd2` y `--star-off` suben a `#6b7c9c` (tema oscuro) y `#738298` (claro). Medido: 4,24:1 sobre el fondo oscuro (3,85:1 sobre las tarjetas) y 3,91:1 / 3,57:1 en claro; antes 2,0:1 y 2,56:1 (bordes) y 1,8:1 y 1,5:1 (estrella).
- **UI-02 · jerarquía de títulos:** h2 oculto «Resultados» (`results_h2`) antes de la parrilla. **Ninguna de las 972 páginas salta de h1 a h3** (antes, 378).
- **UI-03 · visor de imágenes:** trampa de foco con Tab dentro del diálogo (`aria-modal`), y el foco vuelve a la miniatura al cerrar.
- **UI-01:** `alt=""` en la portada de la tarjeta (repetía el h3).
- **UI-09 · violeta real:** `.b-violeta` pasa a `#7c3aed` con texto blanco (5,7:1); `.b-verde` y `.b-nuevo` siguen en verde, así que la opción «Violeta» del panel ya se distingue.
- **UI-05:** `aria-live="polite"` en `#count`.
- **UI-06:** sin `fm_theme` guardado, el tema sale de `prefers-color-scheme` (script de cabecera en `lib/layout.js`).
- **UI-07:** botones de cabecera móvil de 44 px.
- **UI-08:** el enlace y el div que no eran `option` salen del `role="listbox"` de las sugerencias.
- **UI-10:** iconos SVG (máscara CSS `.ic`) en lugar de emojis para 👍 👎 ♡ ★ en la ficha, en las valoraciones y en la línea de estadísticas de las tarjetas (`app.js`).
- **UI-12:** `<button>` dentro de cada `<th>` y `aria-sort` en `admin/estadisticas.html` (ordenable con teclado).
- No toca `content/` ni `public/img/`. Versión **V3.15** (3.15.0).

## V3.14 (deuda de código, sin cambios de comportamiento)
- **COD-01:** una sola copia de `richtext.js` y `widgets.js` (en `public/js/`, versionadas con `?v=` como `ficha.js`); se borran las de `public/admin/`.
- **COD-04:** `lib/util.js` con un solo `slugify` y un solo hash de texto (+ `readJson`), y `tests/util.test.js` de paridad con las cinco copias anteriores.
- **COD-02:** `public/js/marcado.js`, tokenizador UMD compartido por `rich()` (web) y el editor del panel.
- **COD-06 (parcial):** `needs`/`provides` explícitos en cada módulo de `lib/` (orden en `lib/orden.js`, comprobado al cargar en `build.js` y en `tests/modulos.test.js`). **Pendiente:** el commit solo de formato (Prettier, 120 columnas); no había Prettier ni red. Ejecutarlo en un commit exclusivo, sin otros cambios, y comprobar que `dist/` no cambia.
- **COD-09:** el build ya no escribe en `content/`; los autores nuevos los crea `node scripts/sync-autores.js` (el workflow lo llama así). `SYNC_AUTHORS` deja de hacer algo.
- **COD-07:** `track()` y el aviso de descarga salen de `app.js` a `public/js/eventos.js` y `aviso.js` (UMD, probados directamente).
- **COD-08:** fuera los oyentes de `fm:lang` (nadie lo emite), el `prev` del voto (el servidor lo ignora), `XU2` (usa `XU`) y `SZ_REL`. **Sin tocar a propósito:** `cut`/`exc` (umbrales distintos), `scripts/migrar-cms.js` (sigue en el README) y la escritura de `fm_rate_sync`.
- **COD-10:** un JSON roto aborta el build nombrando el archivo.
- **COD-12:** la petición a `/api/stats` del build espera como máximo 3 s.
- **COD-13:** fábrica `perVersionControl()` para `fmpaths` y `fmlinks`.
- **COD-14:** `decap-cms` fijado a `3.17.1` (sin `^`) y `tests/decap-ui.test.js` (versión + test de humo de `ui.js` en jsdom; se salta si jsdom no está instalado).
- Las páginas generadas salen byte a byte iguales; cambian solo los `.js` tocados, `sw.js`, `admin/index.html` y los `?v=`. No toca `content/`. La versión visible sigue en V3.13 (subirla cambiaría el pie de todas las páginas).

## V3.13 (CSP por cabecera)
- **SEG-08 · CSP real (alta):** la CSP de `<meta>` con `'unsafe-inline'` pasa a cabecera. `lib/salida.js` recorre los `.html` generados, calcula el sha256 de cada `<script>` inline (el JSON-LD no cuenta: no ejecuta código) y escribe la CSP al final de `dist/_headers`, una regla por carpeta de primer nivel con páginas (nunca `/*`, para que no se sume a la del panel). Públicas: sin `unsafe-inline` en `script-src` ni en `style-src`; `style-src-attr 'unsafe-inline'` se conserva solo para atributos `style=""` con colores variables (`ficha.js`, `richtext.js`). `/admin/*` lleva CSP propia (hashes de sus scripts y de los `onload`/`onerror` de la vista previa, `'wasm-unsafe-eval'`, `style-src 'unsafe-inline'`, `connect-src https:`). `X-Frame-Options` se conserva y se añade `frame-ancestors 'self'`. Con AdSense la CSP pública se omite, como antes.
- **SEG-22 · un único origen de cabeceras (baja):** `X-Content-Type-Options` y `Referrer-Policy` pasan de `netlify.toml` a `public/_headers`; se quita el bloque `[[headers]]` y se elimina `vercel.json` (Vercel no lee `_headers`). El `ignore` de `netlify.toml` no cambia: ya cubre `public/`, `lib/`, `build.js` y `netlify.toml`.
- **SEG-21 · `meta.json` bajo `/admin/` (baja):** se emite en `/admin/meta.json` (noindex y CSP del panel); `ui.js` y `preview.js` lo piden ahí.
- **Pruebas:** `tests/csp.test.js` (8 nuevas: recalcula cada hash sobre todo el HTML, comprueba que no hay manejadores `on*=` y que las CSP no se solapan); se ajustan `build.test.js`, `borradores.test.js` y `legal-404.test.js`.
- No toca `content/` ni `public/img/`. Versión **V3.13** en el pie de la web (`build.js`) y en `package.json` (3.13.0).

## V3.12 (confianza y aportaciones: legales, 404 y donaciones)
- **I18N-01 · Aviso legal y Privacidad en los 6 idiomas:** el texto pasa de `lib/pag-estaticas.js` a 13 claves `legal_*` de `locales/*.json` (un bloque por clave; marcadores `{email}`, `{name}` y `{ana}`). Se generan en es, en, ca, fr, pt-br e it con hreflang y entran en el sitemap; el pie de cada idioma y el consentimiento de «Envía tu mod» enlazan a su versión. **El texto jurídico en español no se ha cambiado** (el cuerpo sale idéntico al de V3.11) y esto no es asesoramiento jurídico: la revisión legal es tuya. En en/ca/fr/pt/it las claves están **pendientes de traducir**: se ve el español marcado `lang="es"` y el build avisa, sin fallar (ni `npm test` ni el CI). Las claves `legal_*` no viajan al navegador (`i18n.<idioma>.js` y `meta.json`).
- **SEG-12 · retención en Privacidad:** el texto ya recogía la política de V3.9 (identificadores de voto: 12 meses sin actividad; contador por hora: se borra al mes siguiente). Se comprobó contra `netlify/functions/stats.mjs` y se fijó con una prueba; sin cambios de texto. Pendiente: no se ha comprobado si `envio.mjs` borra sus contadores de envíos.
- **I18N-06 · 404 propia:** `404.html` en cada idioma (`/404.html`, `/en/404.html`…) con buscador, enlaces útiles y categorías; `noindex`, sin canonical ni hreflang y fuera del sitemap. `_redirects` lleva `/<idioma>/*` a su 404 con estado 404 (detrás de las redirecciones 301 de fichas renombradas). Cuatro textos nuevos (`seo_404_t`, `nf_h1`, `nf_p`, `nf_links`) traducidos a los 6 idiomas. **Sin verificar en Netlify real** (solo en local).
- **UI-11 · un solo componente de donación:** `donation(lugar, tipo)` en `lib/componentes.js` genera cabecera, portada, ficha y pie (mismo icono, texto, enlace y evento `kofi/<lugar>`); el aviso tras la descarga de `app.js` copia el enlace de la cabecera. Opción A: **el aspecto no cambia** (portada, cabecera y pie, byte a byte iguales).
- **UI-11 · un solo flujo de «reportar enlace»:** enlace `mailto` con asunto y cuerpo + botón «Copiar dirección» (`rep_copy`). Se quitan Gmail, Outlook y el aviso por X (X solo si no hay correo en los ajustes) y las claves `rep_alt` y `rep_xalt`. La frase de Privacidad («abren tu cliente de correo») sigue siendo cierta. El botón reutiliza el texto «¡Ruta copiada!» del copiado de rutas.
- **Pruebas:** `tests/legal-404.test.js` y `tests/ui11.test.js` (10 nuevas; ninguna exige «0 pendientes»). Total 236, compilación estricta y `imagenes --check` en verde.
- No toca `content/` ni `public/img/`. Versión **V3.12** en el pie de la web (`build.js`) y en `package.json` (3.12.0).

## V3.8 (contenido sin revisar: XSS y borradores)
- **SEG-03 · XSS por JSON-LD (alta):** un título, descripción o autor con `</script>` cerraba el bloque `<script type="application/ld+json">` y ejecutaba código (reproducido en la auditoría). Nuevo helper **`ldJson()`** en `lib/layout.js`: escribe `<` como `\u003c` (y U+2028/U+2029 escapados); el JSON se interpreta igual. `layout.js` es el único punto que escribe JSON-LD en el HTML: las otras cuatro plantillas (`pag-ficha`, `pag-inicio`, `pag-autores`, `pag-categorias`) solo le pasan el objeto, así que las cinco quedan cubiertas (la prueba lo comprueba página a página).
- **COD-05 · una sola definición de «borrador» (`lib/estado.js`):** `isDraft`, `isPublished` y `estado`. Sustituye la regex/emoji de `lib/fichas.js`, `scripts/check-links.js`, `scripts/marcar-pendientes.js`, `public/admin/preview.js`, `public/admin/ui.js` y `netlify/functions/envio.mjs`. Es un archivo UMD: lo cargan Node, la función de Netlify y el panel (`build.js` lo copia a `/admin/estado.js`, `window.FMEstado`). Entiende los dos formatos (valor estable y texto antiguo con emoji), así que **la web sale idéntica** (`dist/` comparado archivo por archivo con V3.7: solo cambian los archivos del panel).
- **Valores estables en `config.yml`:** el campo «Estado» pasa a `{label, value}` (`publicado`, `borrador`, `pendiente`, `incompatible`); el panel sigue mostrando las etiquetas con emoji. Los filtros de la lista usan los valores nuevos. `envio.mjs`, `marcar-pendientes.js` y la marca automática de enlaces escriben ya el valor estable.
- **Migración reversible (`scripts/migrar-estado.js`):** sin opciones solo informa. `--config --apply` migra `config.yml`; `--fichas --apply` migra `content/mods/*.json` (**toca contenido: no se ha ejecutado**; hazlo directo a `main` cuando lo confirmes); `--rollback` deshace cada una (con `--fichas` guarda los textos originales en `.github/estado-migracion.json` y los devuelve idénticos). Idempotente, nunca borra ni reordena nada, solo cambia `status`. Con `config.yml` migrado y fichas sin migrar, esas fichas muestran «Estado» en blanco en el panel (se guardan igual); migra las dos cosas juntas.
- **Defecto corregido en `marcar-pendientes.js`:** el filtro por estado cortaba el emoji por la mitad y dejaba pasar **cualquier** estado (también borradores). Ahora solo cambia las fichas «publicado» (al marcar) o «pendiente» (al liberar).
- **SEG-05:** `syncAuthors` ignora las fichas en borrador: un envío anónimo ya no crea `content/autores/<slug>.json` en `main` ni acaba en `/data/meta.json`. `sync-autores.yml` no cambia (ejecuta `build.js --authors-only`).
- **SEG-06:** `scripts/translate.js` ignora el texto de los borradores: no sale en el issue público «Traducciones pendientes» ni cuenta como pendiente. Si una ficha con traducciones pasa a borrador, sus traducciones no se borran al guardar. `traducciones.yml` no cambia.
- **SEG-07:** `scripts/check-links.js` no comprueba descargas, portadas ni capturas de borradores (antes filtraba `m.draft`/`m.borrador`, campos que no existen). Las redirecciones se siguen a mano: **máximo 5 saltos** y solo a **https** y a un **host público** (nunca IP, `localhost`, `*.local`/`*.internal`, nombres sin punto ni URL con usuario:contraseña). Una redirección no permitida o una cadena larga da «dudoso» (no «roto») y no hace la petición.
- **TST-04 · pruebas de regresión (escritas antes del arreglo):** `tests/jsonld.test.js` (SEG-03), `tests/borradores.test.js` (SEG-05, 06, 07) y `tests/estado.test.js` (COD-05 y migración). Ninguna exige «0 pendientes»; las traducciones pendientes siguen sin hacer fallar `npm test` ni el CI. `tests/_proyecto.js` es solo una ayuda (copia el proyecto a una carpeta temporal).
- **Pendiente (fuera de esta versión):** `scripts/nuevo-mod.js` sigue escribiendo el texto antiguo «🟡 Borrador / En revisión» (se entiende igual; su prueba exige ese texto). El resto de la CSP (SEG-08) va en otra versión.
- No toca `content/` ni `public/img/`. No hay archivos que borrar. Versión **V3.8** en el pie de la web (`build.js`) y en `package.json` (3.8.0).

## V3.6 (build.js dividido en módulos)
- **`build.js` ya no es un archivo de 74 KB.** Se queda con los **ajustes** (`C`: nombre, URL, dominio, analítica, AdSense, Ko-fi, versión…) y con el orden de ejecución (≈40 líneas); el resto vive en **`lib/`** (18 módulos, uno por tema): `analitica`, `catalogo`, `idiomas`, `traducciones`, `autores`, `fichas`, `componentes`, `datos`, `tarjeta`, `layout`, las páginas `pag-inicio`, `pag-ficha`, `pag-autores`, `pag-categorias`, `pag-comunidad`, `pag-novedades`, `pag-estaticas` y `salida` (sitemap, RSS, robots, redirecciones, informe de calidad, `sw.js`). Cada módulo lleva en su primera línea qué hace.
- **Sin cambios funcionales, comprobado:** se compiló el sitio con el `build.js` de V3.5 y con el nuevo y se compararon las dos carpetas `dist/` archivo por archivo (**1.480 archivos, idénticos byte a byte**, en los 6 idiomas). Las 165 pruebas y la compilación estricta siguen en verde.
- **Cómo funciona:** cada módulo recibe un contexto compartido (`BX`; las páginas reciben además `RX` con el idioma y la carpeta de salida) y devuelve lo que necesitan los siguientes. El orden de carga es el mismo que tenía el código. Los dos valores que cambian por idioma (`CUR` y `BASE`) viven ahora en `BX.CUR` y `BX.BASE`.
- **Regla de subida nueva:** la carpeta **`lib/` viaja entera** con `build.js` (si falta un módulo, el build falla y el CI sale en rojo antes de fusionar). `netlify.toml` incluye `lib/` en la lista de cambios que provocan despliegue (si no, un cambio solo en `lib/` no se desplegaría).
- **Pruebas:** las que copian `build.js` a una carpeta temporal (`tests/build.test.js`, `tests/traducciones.test.js`) copian también `lib/`; la comprobación del extracto de 160 caracteres lee ahora `lib/datos.js`. Nada más cambia en las pruebas.
- **Ajustes y dominio:** siguen en `build.js` (las pruebas de dominio, analítica y versión leen ahí). `public/admin/config.yml` no cambia.
- No toca `content/`, `public/` ni `locales/`. No hay archivos que borrar.
- Versión **V3.6** en el pie de la web (`build.js`) y en `package.json` (3.6.0).

## V3.5 (mantenimiento y proceso)
- **Flujo de trabajo nuevo en `ACTUALIZAR.md`:** el **código** (todo lo que viaja en el zip de una versión) pasa por una **rama y una pull request** en lugar de subirse directo a `main`; el **contenido** (fichas, capturas) sigue yendo directo a `main` desde el panel. Dos caminos: *A* (recomendado, sin instalar nada) subir el zip desde la web de GitHub marcando «Create a new branch… and start a pull request», y *B* con `git` o GitHub Desktop. En los dos: esperar a que *Comprobar* salga en verde en la pull request, borrar lo obsoleto en la misma rama, fusionar y, si algo falla, usar el botón *Revert* de la pull request.
- **`main` NO se protege** (ni reglas de rama ni *rulesets*): el panel guarda las fichas directo en `main` (`publish_mode: simple`) y también escriben ahí `netlify/functions/envio.mjs` (borradores de envío) y las acciones *Comprobar enlaces*, *Sincronizar autores y optimizar imágenes*, *Marcar pendientes* y *Traducciones pendientes*. Protegerla los rompería a todos. Queda explicado en `ACTUALIZAR.md` y en el README.
- **Sin vistas previas:** `netlify.toml` ya desactiva los despliegues de ramas y pull requests (ahorro de créditos), así que la red de seguridad de una pull request es el CI (*Comprobar*: pruebas + compilación estricta). Se anota en la guía.
- **`build.js` NO se divide en módulos en esta versión.** Es opcional, cambia la regla «sube todos los archivos juntos» y el plan pide que vaya en una versión aparte y solo si se aprueba. `build.js` solo cambia en la cifra de versión.
- **Publicidad: AdSense sigue sin activarse** (`adsense:''`). README, nueva sección «Publicidad (AdSense)»: con `adsense` informado el build elimina toda la CSP; antes de activarlo hay que tener dominio propio y datos de GoatCounter, y escribir una CSP que admita los dominios de Google. Sin cambios de código.
- **README:** tabla de estructura (`ACTUALIZAR.md`), nota de que `main` no se protege y secciones «Flujo de trabajo (V3.5)» y «Publicidad (AdSense)».
- No toca `content/`, `public/img/`, textos de interfaz ni pruebas: no hay claves nuevas en `locales/`. No hay archivos que borrar.
- Versión **V3.5** en el pie de la web (`build.js`) y en `package.json` (3.5.0).

## V3.4 (comunidad: envíos de mods)
- **Formulario propio en `/envia-tu-mod/`** (6 idiomas) en lugar del enlace al Google Form: nombre del mod, enlace de descarga, nombre y perfil del creador (opcional), descripción, versiones de FM y casilla de consentimiento. Validación en el navegador (`public/js/envio.js`, con mensajes por campo, `role="alert"` y foco en el primer error) y de nuevo en el servidor. Sin JavaScript el formulario no se muestra y sale un aviso con el correo.
- **`netlify/functions/envio.mjs` (`/api/envio`):** crea `content/mods/<slug>.json` con el estado «🟡 Borrador / En revisión» mediante la API de contenidos de GitHub. **Nunca publica:** build.js no muestra los borradores. Nunca pisa una ficha (si el nombre existe prueba `-2`… hasta `-5`). Mensaje de commit «Borrador de envío: …».
- **Seguridad:** solo desde esta misma web (`Origin` / `Sec-Fetch-Site`), cuerpo máximo 20 KB, solo `application/json`, campo trampa y tiempo mínimo de 2,5 s (los bots reciben un «correcto» sin que se cree nada), validación estricta (solo `https`, sin usuario/contraseña ni IP en las direcciones, longitudes máximas, sin caracteres de control, versiones `FMnn`), límite de 3 envíos por persona y hora y 40 al día (IP con hash con clave `STATS_SALT`, nunca en claro) y token de GitHub con el permiso mínimo en la variable de entorno `ENVIOS_GITHUB_TOKEN` (nunca en el código). Sin token o sin `STATS_SALT` responde 503 y el formulario lo dice.
- **Privacidad:** **no se pide ni se guarda ningún correo** (el repositorio puede ser público). La página de Privacidad tiene la sección «Envío de mods»: qué se guarda, para qué, que no se publica sin revisar, que se borra si no se publica y el hash de la IP para contar los envíos.
- **Respaldo:** debajo del formulario sigue el enlace al Google Form (ajuste `submit` de `build.js`; vacío = sin respaldo). **Decisión tuya:** mantenerlo o vaciar `submit`.
- **Despliegues:** `netlify.toml` salta el despliegue de los commits «Borrador de envío: …» (no cambian la web), para no gastar créditos de Netlify con cada envío.
- **Opción de GitHub Issues descartada:** exige cuenta de GitHub al remitente. Tampoco se usa Netlify Forms: la función propia hace lo mismo sin los límites del plan gratuito (100 envíos al mes) ni un segundo paso; por eso no hay `.github/ISSUE_TEMPLATE/`.
- **Peticiones (opcional del plan):** no incluido; `content/peticiones/` sigue vacío y la página sigue enlazando a X. Se puede reutilizar el formulario en una versión posterior si lo apruebas.
- **Textos (6 idiomas):** 22 claves nuevas `env_*`; `sub_cta_p` cambia y `sub_cta_btn` desaparece (ya no hay botón al formulario externo).
- **Pruebas:** `tests/envio.test.mjs` (función: validación, trampa, origen, tamaño, límites, 503, GitHub simulado, slugs) y `tests/envio-form.test.js` (formulario compilado en 6 idiomas, claves, respaldo, Privacidad, `netlify.toml` y `envio.js` con jsdom).
- Versión **V3.4** en el pie de la web (`build.js`) y en `package.json` (3.4.0).

## V3.3 (alta de mods más rápida y datos limpios)
- **Importador por URL:** `node scripts/nuevo-mod.js <url>` (atajo `npm run nuevo -- <url>`; `--dry` solo simula). Lee título, descripción e imagen (Open Graph) de la página del mod y crea un **borrador** en `content/mods/<slug>.json` con el estado «🟡 Borrador / En revisión» (no sale en la web) y la portada descargada a `public/img/covers/` (WebP + miniaturas `-320`/`-640` si `sharp` está instalado; si no, el archivo tal cual). **Nunca sobrescribe:** el archivo se crea con `wx`, si el nombre existe añade `-2`, `-3`…, y si otra ficha ya usa ese enlace de descarga no crea nada. Si la página bloquea a los robots (Sortitoutsi, Patreon, MediaFire…), falla la red o no es una página web, avisa y crea la ficha solo con la URL (título sacado de la dirección) para rellenar a mano. Solo acepta `http(s)://`.
- **Informe de fichas incompletas** (`/admin/estadisticas.html`, pestaña «Fichas incompletas»): `build.js` marca en `calidad.json` qué fichas son Imprescindible (`feat`) y el informe las **pone primero**, con filtros «Solo imprescindibles» y «Ocultar las completas», resumen por campo (p. ej. «capturas · 36») que filtra al pulsarlo, enlace «Abrir en el panel» y una tarjeta «Imprescindibles incompletas». El build resume cuántas imprescindibles faltan. **Solo avisa:** nunca hace fallar el build ni el CI.
- **Miniaturas vacías en «Últimas novedades» (revisado):** las 6 de la portada existen en disco y salen con su `-320.webp`; solo una usa una **portada externa** (`sistema-regional-espana`, enlazada a fmsite.net), y esa depende del otro sitio. El resto «vacías» de la revisión eran carga diferida (`loading="lazy"`) de imágenes aún no desplazadas a la vista. **No hay fallo del build que corregir:** la portada externa se resuelve con `npm run imagenes` (o la acción *Optimizar imágenes*), que la trae a `public/img/covers/`; el informe la lista como «portada externa».
- **Analítica (cierre de V3.2):** proveedor elegido, **GoatCounter** (`fmmods.goatcounter.com`). El ajuste `analytics` de `build.js` pasa de vacío a `goatcounter:fmmods`; la variable de entorno `ANALYTICS` sigue mandando (**vacía = ningún script**). La CSP admite solo `gc.zgo.at` y `fmmods.goatcounter.com`, y Privacidad incluye «Estadísticas de visitas». Confirma con GoatCounter que no usa cookies ni identificadores persistentes (así lo documenta, pero es decisión tuya darlo por bueno).
- **Punto 4 del plan (fuente única de «Imprescindible» y retirada de campos heredados) NO incluido:** es opcional y obliga a migrar fichas; espera tu aprobación. Esta versión no toca `content/`.
- **Pruebas:** `tests/nuevo-mod.test.js` (11 pruebas con `fetch` simulado: Open Graph, slugs, borrador, WebP, no sobrescribir, 403, fallos de red, `--dry`, informe del panel con jsdom) y 2 en `tests/build.test.js` (GoatCounter por defecto y `ANALYTICS` vacía; `feat` en `calidad.json`). La compilación base de los tests va con `ANALYTICS=''`; la prueba V3.2 del valor por defecto ahora exige `goatcounter:fmmods`.
- Versión **V3.3** en el pie de la web (`build.js`) y en `package.json` (3.3.0).

## V3.2 (visibilidad: dominio, analítica y SEO)
- **Meta descripciones útiles:** `description`, `og:description` y `twitter:description` de cada ficha usan ahora el **`card_text`** (el texto breve de la tarjeta) en el idioma de la página; si la ficha no lo tiene, el extracto de la descripción. Máximo 160 caracteres, cortado por palabra. Antes salían textos como «Qué está incluido Marcador de la liga…».
- **Analítica sin cookies (opcional):** nuevo ajuste `analytics` en `build.js` (o variable de entorno `ANALYTICS`), **vacío por defecto en V3.2** (desde V3.3: `goatcounter:fmmods`): sin valor no se añade ningún script y la CSP no cambia. Con valor (`goatcounter:`, `plausible:`, `umami:` o `cloudflare:`) se añade el script y la CSP admite **solo el host de ese proveedor**; un valor mal escrito se ignora con aviso. La página de **Privacidad** incluye entonces la sección «Estadísticas de visitas».
- **Eventos:** clic en Ko-fi, distinguiendo `cabecera`, `portada`, `ficha`, `aviso` (el de tras la descarga) y `pie`, y clic en «Descargar» (`descarga`, con el mod). `app.js` los manda a GoatCounter, Plausible o Umami y no hace nada si no hay script (Cloudflare solo cuenta visitas).
- **Dominio propio:** nuevo ajuste `domain` (vacío) y guía en el README (compra, Netlify, OAuth App de GitHub, Ko-fi, X, Search Console, redirección 301). **Pendiente del propietario:** el nombre del dominio; hasta entonces `build.js` y `public/admin/config.yml` siguen con el de Netlify, y una prueba exige que se cambien a la vez.
- **V3.1 retocada en esta entrega:** el mensaje de la donación ya no cita cuántos mods hay, y el aviso tras la descarga vuelve a salir pasadas 24 h de cerrarlo (antes 30 días).
- **Pruebas:** `tests/build.test.js` (8 pruebas nuevas: meta descripciones en 6 idiomas, sin analítica ni script ni cambio de CSP, los 4 proveedores, valores inválidos, eventos, `track()` y coherencia del dominio). La prueba V2.5 de traducciones espera ahora el `card_text` como meta descripción.
- Versión **V3.2** en el pie de la web (`build.js`) y en `package.json` (3.2.0).

## V3.1 (descarga en móvil y donaciones)
- **Botón de descarga visible en móvil:** en pantallas de menos de 920 px la ficha muestra una **barra fija inferior** con «Descargar mod» (`public/js/ficha.js`: `dlBar`; la coloca `build.js`). Con un solo enlace descarga directo y **sigue contando la descarga** (`data-dlc`); si la ficha tiene enlaces por versión de FM, el botón lleva a la caja de descarga (`#descargar`) para elegir versión. Si la ficha es de pago o el enlace es de Patreon, Ko-fi, Buy Me a Coffee, Discord o Gumroad, la barra añade «Puede requerir cuenta o pago». Se oculta sola mientras se ve el botón de la caja de descarga, deja hueco al final de la página (no tapa el pie), respeta la zona segura de iPhone, el modo claro y el oscuro, y no se imprime.
- **Aviso tras la descarga:** al pulsar «Descargar» sale un mensaje discreto («Descarga abierta. Si te ha ahorrado tiempo, invítanos a un café.») con botón de Ko-fi y «Cerrar». No bloquea ni roba el foco (`role="status"`), sale **una vez por sesión** y, tras cerrarlo (o pulsar Ko-fi), **no vuelve hasta pasadas 24 h** (`localStorage` `fm_thx_off`, dentro de `try/catch`; `sessionStorage` `fm_thx_s`).
- **Colocación de la donación:** la ficha lleva ahora una **caja compacta justo bajo la caja de descarga** (antes había una grande al final, tras el historial). La portada conserva la caja grande. Nuevo enlace **«Apoya la web»** en el pie de todas las páginas; el botón de la taza del encabezado ya tenía etiqueta accesible y se comprueba con una prueba.
- **Mensaje genérico:** «Revisamos los enlaces de los mods cada semana…» (no cita cuántos mods hay, para no tener que actualizarlo). Si `/api/stats` responde durante la compilación se añade «Ya se han hecho X descargas» con el formato numérico de cada idioma; si no responde, o la suma es 0, **no se muestra ninguna cifra**. Aclara que la donación mantiene la web y no va a los autores, e invita a apoyar a los autores con los enlaces de Patreon o Ko-fi de las fichas.
- **Buscador del encabezado en móvil:** `search_ph` más corto en los 6 idiomas («Buscar mod…», «Search mods…»…) para que no se corte.
- **Textos nuevos (6 idiomas):** `donate_dl`, `donate_auth`, `thx_msg`, `thx_close`, `dlbar_aria`, `nav_support`; cambian `donate_p` y `search_ph`.
- **Verificador de enlaces (`scripts/check-links.js`, sin cambios en esta versión):** ya recoge los arreglos de falsos positivos — Steam (403/404 a los runners de GitHub), 403 anti-bot en los dominios protegidos de FM (Sortitoutsi, Patreon, FMSite, FMScout, FMInside, MediaFire) y un reintento con otro User-Agent ante errores de socket/TLS.
- **Pruebas:** `tests/build.test.js` (10 pruebas nuevas: claves en 6 idiomas, barra y donación en cada ficha, aviso de pago, cifras reales con un `/api/stats` simulado, ninguna cifra vacía, lógica del aviso de 30 días y estilos). La prueba V2.5 de «un solo botón» cuenta ahora solo dentro de la caja de descarga, porque la barra móvil es un segundo enlace.
- **ACTUALIZAR.md:** corregido (decía V2.8).
- Versión **V3.1** en el pie de la web (`build.js`) y en `package.json` (3.1.0).

## V3.0 (enlaces en las descripciones, emojis y banderas en todo el panel)
- **Enlaces en la descripción y en las notas de versión:** el editor tiene el botón **🔗 Enlace** (selecciona el texto, pulsa el botón y pega la dirección `https://…`) y **Quitar enlace**. Se guarda como `[texto](https://…)` y en la web se abre en pestaña nueva con `rel="noopener nofollow ugc"`. Solo se aceptan `http://` y `https://`; cualquier otra cosa se queda como texto. En extractos, SEO y RSS solo cuenta el texto del enlace.
- **Emojis y banderas:** el panel acepta emojis en cualquier campo (título, texto de tarjeta, descripción, notas, instrucciones…). El editor trae el botón **😀 Emoji** con banderas (España, Reino Unido, Inglaterra, Escocia, Gales, Francia, Italia, Alemania, Portugal, Brasil, Argentina, México…) y símbolos habituales. Los extractos (`exc()`) y el RSS ya no cortan un emoji por la mitad.
- **Banderas en Windows:** Windows no dibuja las banderas (salen como letras «ES», «GB»). Se ha añadido la fuente `Twemoji Country Flags` en la web y en el panel: ver ACTUALIZAR.md para copiar el archivo `TwemojiCountryFlags.woff2` a `public/fonts/`. Sin ese archivo todo funciona igual (solo se ven letras en Windows).
- Pruebas nuevas en `tests/enlaces.test.js`.

## V2.8 (tarjetas con más texto y diseño fluido en pantallas grandes)
- **Tarjetas de mods más altas:** la descripción breve (`card_text` o extracto de la descripción) pasa de 3 a **5 líneas visibles** (`-webkit-line-clamp:5`; 4 en móvil de 2 columnas, 5 en una columna y 3 en la vista en lista). Las tarjetas de una misma fila siguen teniendo la misma altura y el autor, la categoría y la fecha se quedan alineados abajo. Portada, `/mods/`, categorías, versiones, autores y «Más como este» usan la misma tarjeta.
- **Extracto automático más largo:** cuando una ficha no tiene `card_text`, `build.js` (`exc()`) corta ahora a ~**160 caracteres** (antes 140) en el último espacio. El campo «Texto breve» del panel admite hasta 160 caracteres (antes 140).
- **Contenedor fluido para 2K / ultrawide:** `--wrap` pasa de 1180 px fijos a `clamp(1180px, 88vw, 2400px)`. Se aplica a **todas** las páginas (cabecera, menú, parrillas, ficha y pie), no solo a portada y listados. Las páginas de lectura (`.prose`, Novedades) mantienen su ancho cómodo.
- **Parrillas:** el ancho mínimo de tarjeta es la variable `--card-min` (260 px; 270 px desde 1440 px, 290 px desde 1920 px y 320 px desde 2560 px), de modo que en pantallas grandes las tarjetas ganan anchura en lugar de multiplicarse en columnas estrechas.
- **Ficha del mod:** la rejilla de dos columnas reparte el ancho de forma proporcional: 1,5fr/1fr desde 920 px, 1,25fr/1fr desde 1280 px, 1,3fr/1fr desde 1920 px y 1,25fr/1fr desde 2560 px, con más separación. La columna derecha (instalación, descarga, valoración) gana anchura y la **ruta de instalación ya no se parte en cualquier letra** (antes `word-break:break-all`, ahora `overflow-wrap:anywhere`). La captura principal puede ocupar más alto (`min(78vh,1100px)`) y su `sizes` pide una imagen acorde al nuevo ancho.
- **Descripción de la ficha adaptable y justificada:** el texto bajo «Descripción» escala con la pantalla (`clamp(1rem, .9rem + .25vw, 1.3rem)`: 16 px en móvil, ~18 px en portátil, ~19 px en 1920 px y 20,8 px como máximo en 2K/ultrawide) y sus párrafos y listas van con `text-align:justify` y partición de palabras automática (`hyphens:auto`). Párrafos y listas comparten ancho máximo (90 ch) para que el borde derecho quede alineado. Las notas de «Historial de versiones» no cambian.
- **Extracto de las tarjetas justificado** (portada, `/mods/`, categorías, versiones, autores y «Más como este»).
- **Traducciones que faltan o fallan = pendientes, nunca un fallo:** `build.js` y `scripts/translate.js` hacen fallback limpio al español y avisan (también con `STRICT=1`) cuando falta, está vacía, está en un tipo incorrecto o no coincide una traducción en cualquier idioma: nombres de mod, descripciones, instrucciones, avisos de compatibilidad, SEO (meta description), novedades, textos breves y textos de la interfaz (`locales/*.json`: clave que falta, vacía o con marcadores `{x}` distintos). Un `traducciones.json` que falta o está roto, o un archivo de idioma ilegible, tampoco tumban nada.
  - `build.js`: el aviso final detalla cuántos textos faltan **por idioma** y ahora cuenta también los nombres de mod pendientes; `TR_FILE` permite probar con otro archivo de traducciones. Lo que sigue siendo estricto con `STRICT=1`: claves que sobran en un idioma y el resto de validaciones del proyecto.
  - `scripts/translate.js`: siempre sale con código 0. Importaciones inválidas (archivo ausente, JSON roto, `null`, array…) solo avisan y no reescriben nada; una entrada con idiomas incompletos guarda los idiomas válidos y el texto sigue pendiente; si `traducciones.json` está ilegible se guarda una copia `.bak` antes de reescribirlo. `--check` muestra los pendientes por idioma y las traducciones obsoletas.
  - Pruebas: `tests/_trad.js` (ayuda común), `tests/traducciones.test.js` (10 pruebas nuevas de robustez) y `tests/i18n.test.js` y `tests/build.test.js` reescritos para comprobar la traducción **o el texto base** (fallback) en vez de frases fijas: lo pendiente solo da AVISO. La prueba de listas numeradas ya no depende del texto de una ficha concreta. Comprobado con `traducciones.json` vacío, roto, ausente y parcial: `npm test` sigue en verde.
- **Sin cambios de lógica:** filtros, idiomas, contadores de descargas, Decap CMS y pruebas de auditoría siguen igual. Prueba nueva en `tests/build.test.js` y prueba de tarjetas actualizada (3 → 5 líneas).
- Versión **V2.8** en el pie de la web (`build.js`) y en `package.json` (2.8.0).

## V2.7 (panel con login de GitHub y traducciones que avisan sin fallar)
- **Panel:** el login pasa de Netlify Identity / Git Gateway (obsoletos) a **GitHub OAuth** (`public/admin/config.yml` e `index.html`; funciones `auth.mjs` y `callback.mjs`, variables `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET` y `GITHUB_ALLOWED_USERS`).
- **Traducciones pendientes: ya no hacen fallar nada.** Antes la prueba exigía «pendientes: 0» y cada entrega con textos sin traducir ponía el CI en rojo y mandaba un correo. Ahora las pruebas solo comprueban que `translate.js --check` funciona, el CI deja una **advertencia amarilla** (`::warning`) con el número de pendientes y el issue «Traducciones pendientes» sigue abriéndose con el JSON para traducir. Una prueba nueva (`tests/auditoria.test.js`) impide volver a exigir «cero pendientes». La regla está escrita en `ACTUALIZAR.md` y en el `README.md`.

## V2.6 (panel: autor ya preparado y listas numeradas)
- **Autores:** al crear un mod nuevo, el panel ya trae **una casilla de autor lista** (elegir uno existente o escribir su nombre y enlace). Solo pulsas «Añadir» si hay más de un creador; si dejas la casilla vacía no se guarda nada. En los mods que ya existen no cambia nada.
- **Descripción y «Qué ha cambiado»:** nuevo botón **«1. Lista»** en el editor para hacer listas numeradas (además de «• Lista» con guiones). En el texto guardado son líneas que empiezan por «1. », «2. »… y la web las muestra como lista numerada de verdad (`<ol>`). Si una lista se interrumpe con otro texto y sigue después (por ejemplo, un paso con subpuntos), la numeración continúa donde toca. *Kojuro Skin* ya sale con sus pasos como lista numerada.

## V2.5 (descripciones traducidas, enlaces por versión y descargas en verde)
- **Descripciones traducidas en los 6 idiomas.** El texto completo de cada mod (`description`), sus pasos de instalación (`instructions`) y el aviso de compatibilidad (`compat_note`) pasan por `content/traducciones.json` igual que el nombre y el texto breve: se ven en la ficha, en la meta descripción (SEO) y en el JSON-LD de cada idioma. 60 textos nuevos traducidos (nombres propios, rutas y nombres de archivo se mantienen). `scripts/translate.js --check` ya los incluye como pendientes cuando añadas o cambies una descripción.
- **Limpieza de formato en español** (entrada `es`, sin tocar las fichas): se quitan las marcas `[cite:]` sueltas de *Dressing Room Kit Fix*, *wfm18 3D Sleeves Megapack* y *MVP Graphics JGT*; se arreglan los saltos de línea de *Kojuro Skin* y *FM Kit Switcher*, y los pasos de instalación de *Kit Converter*.
- **Enlaces de descarga por versión de FM (opcional).** Nuevo campo del panel *Enlaces de descarga por versión de FM*, pestaña «2 · Autores y enlaces»: sale una casilla por cada versión marcada en «Versiones de FM» (solo si el mod tiene 2 o más). Lo que dejes vacío usa el enlace de descarga general; si no rellenas ninguna, la ficha es la de siempre (un solo botón). Si rellenas alguna, la web muestra **un botón «Descargar para FMxx» por versión**, la más reciente primero y destacada. Se guarda como `download_urls: [{version, url}]`; el build avisa (sin fallar) de enlaces mal escritos o de versiones no marcadas. Una descarga cuenta una vez por persona y mod, sea cual sea el botón.
- **Número de descargas en el verde de acento** de la web (tarjetas y ficha).
- Textos del botón en los 6 idiomas (`dl_btn_ver`: «Descargar para {v}»).

## V2.4 (correcciones de texto)
- Corregidos tres textos en la web en español sin tocar las fichas (entrada `es` de `content/traducciones.json`): «Megapack Chándales» (faltaba el acento), «Medios de Comunicación Reales» (faltaba el *de*) y «Megapack de realismo» en la descripción breve de *Increase Realism Megapack* (decía «realism»). En el resto de idiomas no cambia nada.

## V2.3 (página de Inicio, textos nuevos y CI que no se rompe al actualizar)
- **Página de Inicio (`/`) nueva** y **catálogo en `/mods/`**. Inicio: hero con el buscador al centro y dos botones (*Ver todos los mods* / *Cómo instalar*), guía de instalación plegable, **categorías como teselas** (con icono, descripción y nº de mods; enlazan a las páginas de categoría), imprescindibles, últimos 8 mods, novedades y los bloques de café y X. Catálogo: el listado completo con todos los filtros, píldoras de versión, orden y vista en lista (sin cambios de comportamiento).
- **Menú:** nuevos enlaces *Inicio* y *Mods* (la página actual queda subrayada) y las categorías ahora apuntan a `/mods/?cat=…`. También en el pie.
- **Enlaces antiguos:** `/?cat=skins`, `/?q=…`, `/?ver=FM27`… redirigen solos a `/mods/…` (en cada idioma). El buscador de cualquier página envía a `/mods/?q=…`. El `sitemap.xml`, los `hreflang` y el JSON-LD de búsqueda incluyen `/mods/`.
- **Texto de la portada más atractivo** en los 6 idiomas: *«Dale otra cara a tu Football Manager»* + *«Skins, caras, estadios, bases de datos y plugins elegidos por la comunidad. Cada mod con su versión compatible y la ruta de instalación lista para copiar.»*
- **Claves nuevas** en `locales/*.json` (los 6 idiomas): `nav_home`, `nav_mods`, `mods_h1`, `mods_p`, `seo_mods_t`, `seo_mods_d`, `cats_h2`, `mods_all`; `hero_h1` y `hero_p` reescritas.
- **Versiones con el formato V2.3** (antes `v.23`): también en el pie de la web, en `package.json` (2.3.0) y en todo el historial de este archivo (V1.9, V2.0, V2.1, V2.2…).
- **CI (GitHub Actions) que no se rompe al actualizar:** los tests de *contenido* (fichas con `install_path` sin ruta, `utm_`, campo `author` antiguo) pasan a **avisar sin fallar**, porque lo que guarda el panel no debe tumbar el despliegue. Desaparece el test que exigía borrar `imagenes.yml`; en su lugar, `scripts/obsoletos.json` lista los archivos que ya no hacen falta y el CI los **avisa** (`::warning`) sin fallar. En cada entrega nueva se añaden ahí los archivos que haya que borrar.
- **Nombres de mod traducidos en cada idioma** (`content/traducciones.json`): los nombres descriptivos se traducen (p. ej. *Stadium Megapack* → «Megapack de Estadios», «Megapack d'Estadis», «Mégapack de Stades»…) y los nombres propios o de marca se mantienen (*FaceDrop*, *TCM Logos*, *Regenesis 27*…). Además, un mod con el título escrito en inglés **ahora también sale con su nombre en español en la web en español** (entrada opcional `es` en `traducciones.json`; `translate.js --import` la acepta). El buscador propone el nombre en el idioma de la página y sigue encontrando el original.
- **Fichas renombradas** para que el archivo coincida con el título: `marcador-pro-fm26` → `tcm-logos`, `megapack-caras-fm26` → `megapack-de-caras-df11`, `panda-individual` → `fmdestiny-con-modo-propietario`, `skin-darkflow-fm26` → `balones-3d-temporada-26-27`, `bd-nombres-reales-fm27` → `nombres-reales`, `nombre-jugadores` → `nombre-jugadores-en-partido`, `actionlink-kits-3d` → `fm-actionlink-kits-3d`, `fm27-bootpack` → `fm-bootpack`, `stadium-megapack-1` → `stadium-megapack`. `scripts/renombrados.json` es la lista oficial: de ahí salen las **redirecciones 301** (`/mod/antiguo/` → `/mod/nuevo/` en los 6 idiomas), el **alias de estadísticas** (votos, valoraciones y descargas se conservan) y la migración de favoritos, «me gusta» y valoraciones guardados en el navegador. El CI avisa de las fichas antiguas que haya que borrar y de cualquier archivo que no coincida con su título (sin fallar).
- 22 traducciones de novedades y textos breves que estaban pendientes.
- Nueva guía `ACTUALIZAR.md` con los pasos para subir una versión a GitHub sin dejar archivos viejos ni carpetas fuera de sitio.

## V2.2 (interfaz: paleta, buscador, píldoras y tarjetas)
- **Paleta con variables `:root`:** fondo `#0f172a`, tarjetas `#162036`/`#1e2b45` y acento esmeralda `#10b981` reservado a botones de acción, filtros activos e insignias destacadas (Imprescindible, Nuevo). Tema claro de alto contraste (fondo `#f1f5f9`, tarjetas blancas con borde, acento `#047857`). Texto principal, secundario y texto sobre el acento cumplen WCAG AA (mínimo 5,0:1) en ambos temas.
- **CSS reescrito y ordenado** en 17 secciones con índice (fuentes, variables, base, cabecera, hero, filtros, tarjetas, ficha, novedades, bloques finales, móvil…). Sin cambios en los nombres de clase que usa el JS.
- **Hero:** titular de hasta 5,6 rem con más aire; el buscador pasa al centro de la portada (campo grande con borde que se ilumina al enfocar). En la cabecera queda una lupa que lleva a él. En el resto de páginas el buscador sigue en la cabecera.
- **Filtros:** categorías y versiones (FM27 · FM26 · FM24) como píldoras con icono SVG; el activo va relleno de acento y en negrita. Las píldoras de versión se generan desde el `<select>` (que sigue siendo la fuente de verdad: URL, reinicio y recuento) y en móvil las filas se desplazan en horizontal.
- **Tarjetas:** portada 16:9, estado e insignias arriba a la izquierda y versiones abajo a la izquierda; título de hasta 2 líneas, descripción de hasta 3 y, abajo, autor + categoría + fecha en discreto. Elevación `translateY(-4px)` con borde y brillo de acento al pasar el ratón (desactivada con `prefers-reduced-motion`).
- **Guía de instalación:** barra compacta con los cuatro pasos numerados que se despliega (`<details>`).
- **Bloques finales:** «Invitar a un café» y «Síguenos en X» como tarjetas con icono en una cuadrícula de dos columnas.
- **Corregido:** la insignia dinámica «Nuevo» había dejado de pintarse en la V2.1 (se había quitado el contenedor `.ph-b` que usa `app.js`); vuelve a aparecer.
- Tests actualizados (descripción limitada por CSS, fecha de versión neutra) y 2 nuevos.

## V2.1 (rediseño visual)
- **Tipografía propia:** Archivo (variable, licencia OFL) alojada en `/fonts/`, sin servicios externos (la CSP sigue en `font-src 'self'`). Titulares condensados tipo marcador y texto en anchura normal. Precarga de las dos fuentes principales.
- **Paleta:** azul noche sin brillos ni rejilla de fondo ni degradados; el violeta desaparece. El ámbar queda para la acción principal (descargar, botón de apoyo) y los estados activos van en gris azulado. Tema claro a juego.
- **Formas:** se acabaron las píldoras y los círculos: radios de 3–6 px, filetes finos en lugar de cajas.
- **Tarjetas:** la portada manda (3:2), sin caja, sombra ni elevación; versiones e insignias pasan debajo de la imagen como texto (✓ FM26 · FM27) y desaparece la insignia «Actualizado» (la fecha ya sale abajo). En pantallas anchas, el primer imprescindible ocupa 2×2.
- **Portada:** titular más grande, línea de datos reales (nº de mods, versiones, última actualización) y guía de instalación en una fila con números grandes, sin tarjetas.
- **Móvil:** guía compacta, cabecera sin el icono de X y datos sin separadores sueltos.
- Fichas, novedades, categorías y paneles heredan el nuevo estilo (novedades como lista con filetes, compatibilidad con barra lateral).

## V2.0 (auditoría técnica)
**Seguridad**
- `/api/stats`: `STATS_SALT` obligatoria (sin clave por defecto, 503 si falta), identificador con HMAC-SHA256, IPv6 agrupada por /64, rechazo de peticiones entre sitios (`Origin` / `Sec-Fetch-Site`) y de peticiones sin IP (antes compartían el cubo «anon»). +1 prueba.
- Panel: nuevas `netlify/functions/auth.mjs` y `callback.mjs` (login con GitHub, anti-CSRF con `state`, lista `GITHUB_ALLOWED_USERS`) y `scripts/migrar-cms.js` (con `--atras`). `local_backend` ya no está activo por defecto. *Corrección:* el CHANGELOG V1.7 las daba por existentes pero no estaban en el repositorio.
- Cabeceras: HSTS, COOP y `X-Robots-Tag: noindex` en `/admin/*`.
- Workflows: `parche.yml` recibe sus entradas por variables de entorno y las valida; `concurrency` común en los que escriben en `main`; eliminado `imagenes.yml` (duplicaba a `sync-autores.yml`).

**Rendimiento**
- Ficha: imagen principal con `srcset` y miniaturas con la variante `-320`; creadas 135 variantes `-320/-640` que faltaban en portadas y capturas.
- Logo en WebP de 80 px; iconos PNG cuantizados (512 px: 377 KB → 53 KB).
- `sw.js` limita las páginas guardadas a 40.

**SEO y contenido**
- Títulos de ficha más cortos (sin lista de categorías); metadescripción y JSON-LD recortados por palabra; `lastmod` en todo el sitemap.
- JSON-LD de ficha como `SoftwareApplication` (con `offers` si es gratuito) para que `aggregateRating` sea válido.
- `*cursiva*` y `` `código` `` se interpretan en las descripciones (antes se veían los símbolos).
- Manifiesto con iconos 192 y 512 y un icono `maskable` aparte.
- Fichas: `install_path` que eran instrucciones, parámetros `utm_*` en enlaces de Patreon y 18 fichas con el campo antiguo `author` (ahora `authors`).
- Privacidad: se indica el plazo de conservación de los identificadores de voto.

## V1.9
**Panel de administración**
- **Publicación automática:** el panel pasa a `publish_mode: simple`. Con el estado «🟢 Publicado», **Guardar** publica la ficha directamente (commit a `main`, sin ramas ni los pasos «Listo» → «Publicar»). Los «🟡 Borrador / En revisión» se guardan igual pero `build.js` no los publica en la web.
- **Editor de texto enriquecido** (`fmrich`, `public/admin/richtext.js` + `widgets.js`) en la **descripción** y en **«Qué ha cambiado»** de cada versión: **negrita**, lista con guiones, **selector de color** (paleta + color libre), «Quitar formato» y modo «</> Código». El texto se ve **justificado** en el editor y en la vista previa del panel.
  - Se guarda con un marcado simple y seguro: `**negrita**`, `[color=#rrggbb]…[/color]` y líneas `- `. `rich()` (en `ficha.js`) lo convierte en HTML escapando siempre antes; solo admite colores `#rrggbb`. Los textos antiguos sin marcado se ven igual que antes.
  - Extractos de tarjeta, SEO, JSON-LD y RSS usan `plain()` (texto limpio, sin marcas).

**Web**
- **«Últimos mods»:** las tarjetas de la parrilla pasan a **layout vertical**, idéntico al de «Mods imprescindibles»: imagen arriba a todo el ancho (16:9) → nombre → autor (con icono) → descripción (~140 caracteres, completa y también en móvil). La vista en lista (botón opcional) conserva su disposición horizontal.
- **Historial de versiones:** la fecha de actualización es ahora una «pastilla» de color con icono de calendario (`time.ud`; verde para la publicación inicial), distinta del texto de las mejoras.
- **«Más como este»:** pasa de la barra lateral a una sección a todo el ancho bajo la ficha, con **la misma tarjeta y parrilla (`.feat-grid`) que «Mods imprescindibles»** (4 mods; con valoraciones, favoritos, insignias y portada responsive).
- **50 mods de golpe** en la portada (`PAGE=50`, antes 12); «Cargar más» sigue disponible si hay más.
- **Novedades rediseñado** (`/novedades/` y bloque de la portada): tarjetas con portada, tipo (Nuevo / Actualizado + versión), **fecha destacada**, «hace N días», autor, versiones de FM y nota recortada con «Leer más»; **filtros** por tipo (con contadores), periodo (7/30 días) y versión de FM (se guardan en la URL), **salto por meses**, resumen de los últimos 30 días y aviso cuando no hay resultados.
- **Nombre del mod traducido** en cada idioma (tarjetas, ficha, título SEO, JSON-LD, buscador y sugerencias). Usa el mismo sistema que las novedades (`content/traducciones.json`, `scripts/translate.js`); si falta la traducción se ve el original. El buscador encuentra el mod con el nombre de cualquier idioma.

**Traducciones**
- 17 textos nuevos de la interfaz (Novedades) en es, en, ca, fr, pt-BR e it; `news_lead` actualizado.
- Traducidas al completo las 45 novedades/textos breves que estaban pendientes y los nombres de los 44 mods (en, ca, fr, pt-BR, it): **0 pendientes**.

**Mantenimiento**
- GitHub Actions: `actions/checkout@v7` y `actions/setup-node@v7` (runtime Node 24) en todos los workflows, y Node **22** para ejecutar los scripts (antes 20, ya sin soporte). Netlify: `NODE_VERSION = "22"`; `engines.node >= 22`.
- **Comprobar** instala también `jsdom` (solo en CI, sin tocar `package.json`) para la prueba del editor del panel.
- Pruebas: +10 (editor ⇄ marcado, texto enriquecido, tarjetas relacionadas, fecha destacada, Novedades, nombres traducidos, publicación directa, workflows).

## V1.8
**Pendientes de la V1.7**
- `srcset` completo: las tarjetas de la parrilla llevan 320 w + 640 w + la imagen original con su **ancho real** (leído de la cabecera del WebP) y `sizes="(max-width:600px) 46vw, 260px"`; «Más como este» usa 320 w/640 w con `sizes="96px"` (sin cargar nunca el original).
- Portadas externas → WebP en CI sin romper enlaces (`scripts/imagenes.js`):
  - la imagen descargada se valida (debe decodificarse, tamaño máx. 25 MB, un reintento si hay fallo de red/5xx) y se escribe en un `.tmp` que se renombra al terminar;
  - si una descarga falla, la ficha conserva el enlace original (probado con 404, HTML e imagen corrupta);
  - una subida PNG/JPG compartida por varias fichas pasa a WebP en todas y el original solo se borra si ningún JSON de `content/` lo sigue usando;
  - nuevo `--check`: falla si alguna ficha apunta a una imagen local que no existe. Se ejecuta en **Comprobar** (CI) y antes del commit de **Sincronizar autores y optimizar imágenes**.
- CI: **Comprobar** instala `sharp` para ejecutar la prueba de descarga real con un servidor local.

**Mejoras**
- Tarjetas: el texto breve (hasta 140 caracteres) se lee **completo**, sin «…»; la tarjeta crece lo necesario y toda la fila de la parrilla mantiene la misma altura. También en la vista en lista, en «Imprescindibles» y en móvil (antes se ocultaba en pantallas ≤ 420 px). Sin texto breve se mantiene el extracto automático de la descripción.
- Ficha: el selector de **valoración con estrellas** (con medias estrellas, ratón y teclado) pasa a la caja de descarga, justo debajo del botón «Descargar mod» y de las métricas, encima de «Me gusta» / «Favorito». Se elimina el duplicado que había bajo el título.
- Ficha, **icono roto corregido**: el contador «👍 N me gusta» usaba la clase `.fl`, que también es la de las banderas de idioma (caja de 22×15 px con `overflow:hidden`), por eso aparecía como un interruptor truncado entre «★ Sin valoraciones» y «↓ descargas». Ahora usa `.flk` y la barra de métricas queda alineada.
- 40 pruebas automáticas (+9): descarga a WebP, fallos de descarga, imágenes compartidas, `--check`, orden de la caja de descarga, clase `.flk`, texto sin recortar y `srcset`.

## V1.7 — menos créditos de Netlify y pendientes cerrados
**Créditos de Netlify** (en la factura de ejemplo, 495 de 524 créditos eran despliegues de producción: 33 × 15)
- `netlify.toml`: `ignore` cancela el build si el commit no toca nada que llegue a la web (workflows, pruebas, README, scripts, estado de enlaces…).
- Vistas previas de PR y de ramas desactivadas (cada una gastaba un despliegue). Flujo editorial del panel desactivado por lo mismo.
- Los commits automáticos que no cambian nada visible (autores nuevos, estado del comprobador de enlaces) llevan `[skip ci] [skip netlify]`.
- `sync-autores` y la optimización de imágenes son ahora UN solo trabajo y UN solo commit (antes eran dos pushes y dos despliegues por guardado).
- Nueva acción opcional **Desplegar (diario)**: despliega como mucho una vez al día y solo si hubo cambios (ver README, «Modo ahorro máximo»).
- `/api/stats`: el GET se cachea en el CDN (`s-maxage=60`), se evita un HEAD por voto y no se reescribe la ficha si el voto no cambia nada.
- Ancho de banda: portadas con `srcset` 320/640 (cada visitante baja solo la que necesita), WebP calidad 72, portadas descargadas con hash en el nombre y caché `immutable` de un año.

**Pendientes cerrados**
- `scripts/imagenes.js`: portadas/capturas externas → `public/img/covers/` en WebP (320, 640 y 1200/1600 px), sin hotlinking y sin tokens de Patreon que caducan. La acción lo ejecuta sola al guardar una ficha.
- Imágenes responsive: `srcset` en las tarjetas y en «Más como este».
- Login alternativo a Netlify Identity/Git Gateway (obsoletos): `netlify/functions/auth.mjs` + `callback.mjs` (OAuth de GitHub) y `node scripts/migrar-cms.js` que reconfigura el panel (con `--atras` para volver). `GITHUB_ALLOWED_USERS` limita quién entra.
- Votos simultáneos: escritura condicional con etag y reintentos (requiere `@netlify/blobs` ≥ 8.2; con versiones anteriores se comporta como antes). Si hay demasiada cola responde 503 «reintenta» en vez de pisar un voto.
- Tarjetas: al pasar el ratón (o enfocar con teclado) muestran «Actualizado hace…», votos «funciona» y el sitio de descarga.
- 30 pruebas automáticas (+11): concurrencia de votos, OAuth (CSRF, usuarios permitidos), srcset y reglas de ahorro de Netlify.

## V1.6
**Contenido y datos**
- Traducidas las 38 novedades/tarjetas que faltaban (en, ca, fr, pt-br, it): ya no queda nada pendiente.
- `skin-darkflow-fm26` apuntaba a la categoría inexistente `graficos`: ahora solo está en «Gráficos» (`dia-de-partido`). Se quita el campo antiguo `category` de 3 fichas.
- Portadas: la AVIF (`df11-faces`) y el PNG de 1,4 MB (`realnamefix27_1`) pasan a WebP; se generan miniaturas `-640.webp` que usan las tarjetas.

**Usuario**
- Favoritos (botón «Favorito» en la ficha, ♥ en la tarjeta, filtro «Mis favoritos», exportar/importar en un `.json`).
- Filtros nuevos en la portada: autor, precio (gratis/de pago) y «Mostrar» (favoritos, actualizados en 30 días, con capturas). Orden «Actualizados recientemente» y el orden elegido se recuerda.
- Vista en lista o en cuadrícula (se recuerda).
- Insignias «Nuevo» y «Actualizado» en las tarjetas (14 días).
- Ficha: aviso del sitio de descarga (y si suele pedir cuenta o pago), «¿Te funciona?» por versión de FM (Funciona / No funciona), compartir (copiar enlace, X, WhatsApp) y «Más como este».
- Páginas indexables por categoría (`/categoria/skins/`) y por versión (`/version/fm27/`), con enlaces en la ficha y en el pie.
- PWA básica: `manifest.webmanifest` y `sw.js` (abre rápido y funciona sin conexión; no toca `/api` ni `/admin`).
- Aviso cuando las estadísticas no están disponibles.

**Visual y accesibilidad**
- Esqueleto animado mientras cargan las portadas. Enlace «Saltar al contenido». Cambios de la ficha como tarjetas con la versión resaltada y respetando los saltos de línea de las notas.
- Contraste AA: texto blanco sobre botones violeta (dark) y estrellas del tema claro corregidos (`--acb`, `--act`).
- Estilos de impresión de la ficha.
- Corregido: la unión de autores decía «y» en todos los idiomas; ahora usa «and», «i», «et», «e»…

**Admin**
- Nueva página `/admin/estadisticas.html` (botón «📊» en el panel): descargas, me gusta, valoración y «No funciona» por mod, posibles problemas y calidad de las fichas (`/admin/calidad.json`).
- Flujo editorial activado (`publish_mode: editorial_workflow`): cada cambio del panel crea una rama y una vista previa de Netlify antes de publicar.
- Acciones de GitHub nuevas: **Comprobar** (pruebas + build estricto), **Traducciones pendientes** (abre/cierra un issue con el JSON listo para Claude), **Optimizar imágenes** (descarga portadas externas y convierte a WebP), **Marcar pendientes** (pasa a «Pendiente» todos los mods de una versión tras un parche).
- Comprobador de enlaces: revisa también portadas/capturas externas, cuenta semanas seguidas rotas y, tras 3, marca la ficha como «Pendiente de actualización».
- `STRICT=1 node build.js` falla si faltan claves de idioma o hay categorías inexistentes (no por traducciones pendientes).

**Técnico**
- `/api/stats`: lectura con un índice único (`_index`, se reconstruye cada 5 min) en vez de leer un blob por ficha; nueva acción `works`.
- Seguridad: CSP en las páginas públicas (omitida si hay AdSense), `X-Frame-Options`, `Permissions-Policy`.
- JSON-LD: `BreadcrumbList`, `aggregateRating` (con ≥3 valoraciones, leído de `/api/stats` al compilar) y corregida la URL de imagen para portadas externas.
- 19 pruebas automáticas (`npm test`): estadísticas, idiomas y compilación.
- `package.json` sincronizado (1.16.0) y README nuevo.

## V1.5 (incluye V1.3 y V1.4)
- Una URL por idioma: español en la raíz (`/`) y el resto en `/en/`, `/ca/`, `/fr/`, `/pt-br/`, `/it/`. Cada página se genera ya traducida (título, descripción, `<html lang>`, `canonical`, `hreflang`, `x-default`) y el `sitemap.xml` lista todas con sus alternativas.
- El selector de idioma son enlaces a la misma página en cada idioma. Al elegir uno se recuerda y, si abres la portada en español (`/`), se salta al idioma guardado. Elegir «Español» lo desactiva.
- Aviso Legal y Privacidad siguen solo en español (`/aviso-legal/`, `/privacidad/`); el RSS también.
- Portugués: pasa a ser portugués de Brasil de forma explícita: nombre «Português (Brasil)», bandera de Brasil, URL `/pt-br/`, `lang="pt-BR"`.
- Las traducciones de las novedades (y del texto breve de las tarjetas) las hace Claude: `node scripts/translate.js --check` lista lo que falta; Claude devuelve el JSON y se añade con `--import`. Se retiran las claves de API.
- Italiano (`locales/it.json`).

## V1.3
- Nuevo idioma: italiano (`locales/it.json`, bandera, nombre de categoría opcional en el panel).
- Novedades: el texto de cada novedad (y el texto breve de las tarjetas) se muestra en el idioma del visitante.
  - Las 8 novedades actuales ya están traducidas (`content/traducciones.json`).
  - Los textos nuevos o editados los traduce solos `scripts/translate.js` desde la acción de GitHub (secreto con la clave de la API).
  - Sin el secreto no falla: esos textos se ven en español. `node scripts/translate.js --check` lista lo pendiente.
  - Una traducción se puede corregir a mano en `content/traducciones.json`; no se toca mientras el texto original no cambie.

## V1.2
- Tarjetas: campo opcional «Texto breve en la tarjeta» (`card_text`) que se ve en la lista antes de entrar al mod.
- Pantallas grandes: la parrilla pasa a 4 columnas (≥1500 px) y 5 columnas (≥1900 px) y la web se ensancha.
- Imprescindibles: todos a la vista en una rejilla compacta y botón para ocultar/mostrar (se recuerda).
- Panel: la fecha usa el selector nativo (`fmdate`), ya se pueden escribir años con ceros.
- Panel: la ruta de instalación de las categorías empieza en blanco y es libre; si parece completa se usa tal cual y el año «Football Manager NN» se adapta a cada versión.
- Panel + web: ruta de instalación distinta por cada versión de FM (`install_paths`); en la ficha cada ruta lleva «Copiar ruta · FMxx».
- Panel y comprobador de enlaces: x.com / twitter.com / t.co ya no dan falso «enlace caído».
- Panel: el aviso de error al guardar lista los campos que faltan y su pestaña.
- Selector de idioma con banderas.
- Versión visible en el pie de la web, en el panel y en `<meta name="generator">` (constante `version` en `build.js`: sube +1 en cada entrega).
