# FM Mods Comunidad

Directorio no oficial de mods de Football Manager. Web estática generada con `node build.js` (sin dependencias de build), panel de edición con Decap CMS en `/admin/` y funciones de Cloudflare Pages (`/api/stats`, `/api/envio`, `/api/auth`) para descargas, «me gusta», valoraciones y «¿te funciona?».

## Estructura
| Ruta | Contenido |
|---|---|
| `content/mods/*.json` | Una ficha por mod (se edita desde el panel) |
| `content/{categorias,versiones,distintivos,autores}` (y `peticiones`, opcional) | Datos auxiliares |
| `content/traducciones.json` | Traducciones de novedades, textos breves y nombres de los mods |
| `locales/*.json` | Textos de la interfaz (es, en, ca, fr, pt, it; deben tener las mismas claves) |
| `public/` | Estáticos (css, js, imágenes, `sw.js`, `manifest.webmanifest`, panel `admin/`) |
| `build.js` | Ajustes del sitio (`C`) y orden de carga del generador (V3.6) |
| `lib/*.js` | El generador dividido por temas: idiomas, fichas, layout, una página por módulo `pag-*.js`, `salida.js` (sitemap, RSS…) |
| `ACTUALIZAR.md` | Guía para subir una versión a GitHub sin errores (rama + pull request; V3.5) |
| `netlify/functions/stats.mjs` | Lógica de la API de estadísticas (compartida; en Cloudflare se guarda en D1 vía `functions/api/stats.js`) |
| `netlify/functions/envio.mjs` | «Envía tu mod» (V3.4): recibe el formulario y crea un borrador en `content/mods/` (GitHub API) |
| `netlify/functions/auth.mjs`, `callback.mjs` | Login del panel con GitHub OAuth (alternativa a Identity) |
| `scripts/` | Utilidades (traducciones, imágenes, enlaces, pendientes) y, desde V3.17, `presupuesto.js` (peso por página; lo usa el CI) y `mutar.js` (mutación manual de los módulos críticos; no va en el CI) |
| `tests/` | Pruebas (`npm test`); desde V3.17 también ejecutan `app.js` y `sw.js` en jsdom/vm |

## Desarrollo
```
node build.js                       # genera dist/
npm test                            # estadísticas, idiomas y compilación
STRICT=1 node build.js              # como CI: falla con claves de idioma o categorías erróneas
```
Variables útiles: `OUT_DIR` (carpeta de salida), `VALIDATE=warn`, `NO_STATS_FETCH=1` (no consulta `/api/stats` al compilar). Los autores nuevos de las fichas los crea `node scripts/sync-autores.js` (V3.14: el build ya no escribe en `content/`).

## Diseño y anchos (V2.8)
- El ancho del contenedor sale de `--wrap` en `public/css/style.css` (`clamp(1180px,88vw,2400px)`): se ajusta solo de portátil a 2K/ultrawide. El mínimo de tarjeta es `--card-min`; ambos se pueden retocar en la sección 1 y en la 17 del CSS.
- La descripción breve de la tarjeta muestra hasta 5 líneas (`.ex`, `-webkit-line-clamp`). Sin `card_text`, `build.js` usa un extracto de ~160 caracteres (`exc()`).

## Despliegue (Cloudflare Pages)
La web está en **Cloudflare Pages** y su dirección oficial es `https://fmmodscomunidad.com`. Netlify ya no sirve la web: `*.netlify.app` y `*.pages.dev` redirigen con 301 a `fmmodscomunidad.com`. Los archivos de Netlify (`netlify.toml`, `netlify/functions/`) se conservan porque `functions/api/*.js` (Pages Functions) reutiliza su código.

1. Proyecto de Pages: rama de producción `main`, build command `node build.js && node cloudflare/ajustes.js`, directorio de salida `dist`, compatibilidad `nodejs_compat`. Los pasos de la migración están en `cloudflare/MIGRAR.md` (ya ejecutados; quedan como referencia).
2. Variables de entorno (las claves, como *Secret*): `NODE_VERSION`=`22`; `STATS_SALT`: **obligatoria**, texto largo y aleatorio (clave del HMAC que anonimiza los votos; sin ella `/api/stats` responde 503 a los votos); `ENVIOS_GITHUB_TOKEN` (ver 3b); y las del login del panel (ver 3a).
3. Dirección: **no definas `URL` apuntando a `*.pages.dev`**. `build.js` usa esa variable para las canónicas, `hreflang`, `sitemap.xml` y `og:url`. Si la tienes, debe ser `https://fmmodscomunidad.com`; si no la tienes, el valor por defecto de `build.js` ya es ese dominio.
4. Base de datos: binding D1 `DB` → `fm-mods` (esquema en `cloudflare/esquema.sql`). Las estadísticas y los cupos de envío se guardan ahí.
5. Panel: login con GitHub mediante la GitHub App del punto 3a. El panel usa `backend: github` en `public/admin/config.yml`; Identity y Git Gateway ya no se usan.

3a. **Token del panel (recomendado: GitHub App en vez de OAuth App). ✅ Hecho:** GitHub App «FM Mods Panel Admin», instalada solo en `fm-mods-comunidad`, con permisos limitados y caducidad de 8 h; variables actualizadas en Cloudflare Pages y Netlify; login y guardado en `/admin/` comprobados; OAuth App antigua («FM Mods Comunidad CMS») revocada y eliminada. Los pasos de abajo quedan como referencia para rehacerlo. Una OAuth App entrega un token `public_repo`, que escribe en **todos** los repos públicos de la cuenta y no caduca; Decap lo guarda en `localStorage`. Con un GitHub App no hay que tocar código:
   1. GitHub → Settings → Developer settings → **GitHub Apps** → New. Callback URL `https://fmmodscomunidad.com/api/callback`; desactiva *Webhook*; deja activado *Expire user authorization tokens*; permisos de repositorio: solo **Contents: Read and write**.
   2. *Install App* en tu cuenta → **Only select repositories** → solo este repo.
   3. En Cloudflare Pages, pon en `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET` los del GitHub App, usa `GITHUB_ALLOWED_IDS` y vuelve a desplegar.
   4. Entra al panel y guarda una ficha de prueba. Si va bien, **revoca la OAuth App antigua** (GitHub → Settings → Applications → *Authorized OAuth Apps* → Revoke) y bórrala. El token caduca a las 8 h: sal y vuelve a entrar.

   *Cerrar sesión en el panel* borra el token del navegador, pero **no lo anula** en GitHub: si sospechas un robo, revoca la autorización.
3b. **Envíos de mods (V3.4):** variable de entorno `ENVIOS_GITHUB_TOKEN` = token «fine-grained» de GitHub (Settings → Developer settings → Personal access tokens → Fine-grained) **solo de este repositorio** y con el único permiso *Contents: Read and write*; ponle caducidad de un año y apúntate renovarlo. Sin él, `/api/envio` responde 503 y el formulario avisa de que falla (queda el formulario externo de respaldo, si lo dejas en `submit`). Opcionales: `ENVIOS_REPO` (`usuario/repositorio`) y `ENVIOS_BRANCH` (por defecto `main`). También necesita `STATS_SALT`.
4. GitHub → Settings → Actions → General → Workflow permissions → **Read and write**.
5. El panel guarda directo en `main` (`publish_mode: simple`): con el estado «Publicado», **Guardar** publica la ficha; los «Borrador / En revisión» se guardan pero no salen en la web. **Por eso `main` no se puede proteger** (ver «Flujo de trabajo (V3.5)»).

## Flujos habituales
- **Traducir novedades nuevas:** la acción *Traducciones pendientes* abre un issue con el JSON. Pásalo a Claude (en, ca, fr, pt-BR, it) y ejecuta `node scripts/translate.js --import nuevas.json`.
- **Traducciones pendientes (regla fija):** nunca hacen fallar `npm test` ni el CI. Se avisan con una advertencia amarilla en *Actions* y con el issue «Traducciones pendientes». Quien prepare una versión (persona o Claude) no debe añadir comprobaciones que exijan «0 pendientes»; está protegido por una prueba en `tests/auditoria.test.js`. Lo mismo vale si una traducción está vacía, rota o no coincide (también en `locales/*.json`): se ve el español y se avisa, sin error; `node scripts/translate.js` siempre termina con código 0.
- **Añadir un idioma:** crea `locales/xx.json` con todas las claves de `es.json` y registra el idioma en `lib/idiomas.js` (lista `LANGS` y tabla `LM`).
- **Imágenes:** la acción *Optimizar imágenes* (o `npm run imagenes`) descarga las portadas externas a `public/img/covers/` y convierte a WebP. Las tarjetas usan la miniatura `-640.webp` si existe.
- **Salió un parche del juego:** Actions → *Marcar pendientes* → versión (p. ej. FM27). Para liberar los ya revisados, acción «liberar».
- **Enlaces caídos:** *Comprobar enlaces* (lunes) abre un issue y, tras 3 semanas rotos, marca la ficha como pendiente.
- **Estadísticas y calidad:** `/admin/estadisticas.html` (pestaña *Fichas incompletas*: las Imprescindible van primero; solo avisa, nunca hace fallar el CI).
- **Alta rápida de un mod (V3.3):** `npm run nuevo -- <url-del-mod>` (o `node scripts/nuevo-mod.js <url>`; con `--dry` solo simula). Lee título, descripción e imagen de la página y crea un **borrador** en `content/mods/` con la portada en `public/img/covers/`. Nunca pisa una ficha existente (si el nombre ya existe añade `-2`) y no crea nada si otra ficha ya usa ese enlace. Sortitoutsi, Patreon o MediaFire pueden bloquear a los robots: entonces avisa y crea la ficha solo con la URL. Después abre la ficha en el panel, elige categoría, versiones de FM y autor, y pásala a «🟢 Publicado». Sube a GitHub el `.json` y la imagen (es contenido: no viaja en los zips de versión).

## Flujo de trabajo (V3.5)
- **Contenido** (fichas, capturas, autores): directo a `main`. Lo hacen el panel, `/api/envio` y las acciones de GitHub.
- **Código** (el zip de cada versión): rama + pull request. El CI *Comprobar* (`.github/workflows/ci.yml`, también en `pull_request`) corre las pruebas y la compilación estricta; se fusiona solo en verde. Pasos exactos en `ACTUALIZAR.md` (camino A: web de GitHub; camino B: git).
- **No protejas `main`** (ni reglas de rama ni *rulesets*): rompería el panel (`publish_mode: simple`), los borradores de envío y los workflows que hacen push (*Comprobar enlaces*, *Sincronizar autores y optimizar imágenes*, *Marcar pendientes*, *Traducciones pendientes*). Si algún día se quiere proteger, habría que mover todo eso a ramas con pull request automática: es otra versión.
- **Vistas previas y builds:** el alojamiento es Cloudflare Pages, que no lee `netlify.toml`. Conviene desactivar en el proyecto de Cloudflare las vistas previas de ramas y pull requests, y revisar si los commits de borrador de envío deben lanzar build (por ejemplo con *watch paths*). La comprobación de una pull request sigue siendo el CI (pruebas + compilación estricta).
- **Deshacer:** botón *Revert* de la pull request fusionada.
- **`build.js` dividido (V3.6):** los ajustes siguen en `build.js`; el generador vive en `lib/`. Cada módulo recibe el contexto compartido `BX` (las páginas, además `RX`) y devuelve lo que usan los siguientes; el orden de carga está al final de `build.js`. Para añadir una página nueva: crea `lib/pag-xxx.js` (copia uno parecido) y añádelo a la lista `PAGINAS` de `build.js`. `lib/` viaja siempre entera con `build.js`.

## Publicidad (AdSense)
**Estado:** sin activar. No hay variables de AdSense definidas y la web no muestra anuncios.

Se activa **sin tocar código**, con variables de entorno en Cloudflare Pages: `ADSENSE` (`ca-pub-` + 16 cifras), `SLOT_BAJO_TITULO` y `SLOT_JUNTO_DESCARGA` (los números de cada bloque). Si `ADSENSE` está vacía o mal escrita, no hay anuncios y todo queda como antes. Al activarla el build añade `ads.txt`, el script de Google, los bloques y la sección «Publicidad» de Privacidad, y **mantiene la CSP**, ampliada con los dominios de Google.

Pasos recomendados:
1. Da de alta el sitio en AdSense y espera la aprobación (`ads.txt` ya se publica solo).
2. En AdSense → Privacidad y mensajes, crea y publica el mensaje de **consentimiento europeo (RGPD)** y actívalo para tu sitio: es obligatorio para visitantes del EEE, Reino Unido y Suiza.
3. Primero con `ADS_CSP` sin definir: la CSP viaja como `Content-Security-Policy-Report-Only` (no bloquea nada). Abre la web en Chrome, F12 → Consola, y mira si hay avisos «Refused to…» de dominios de Google que falten.
4. Cuando no salgan avisos, define `ADS_CSP=enforce` para aplicarla. La lista de dominios está en `GADS` de `lib/layout.js`.
5. El panel `/admin/` no se ve afectado.

## Dominio propio (V3.2)
Estado actual: dominio principal `fmmodscomunidad.com`, alojado en Cloudflare Pages.
1. Dominio principal: en Cloudflare Pages, `fmmodscomunidad.com` está asignado al proyecto. Netlify (`*.netlify.app`) y `*.pages.dev` redirigen a él con 301 (configurado en ambos).
2. Coherencia en el repositorio: el valor por defecto de `url` en `build.js` y `base_url`/`site_url` en `public/admin/config.yml` apuntan a `https://fmmodscomunidad.com`. Si cambias de dominio, cámbialos **a la vez** (una prueba falla si `build.js` y `config.yml` no coinciden). El ajuste `domain:` de `build.js` sirve para un dominio nuevo sin tocar la URL por defecto.
3. Fuera del repositorio: el callback de la GitHub App del panel debe ser `https://fmmodscomunidad.com/api/callback` (el login toma el origen de la petición, así que el callback tiene que coincidir con el dominio por el que entras). Cambia el enlace en Ko-fi y en la biografía de X, y comprueba que el sitio y `sitemap.xml` están dados de alta en Google Search Console.

## Estadísticas sin cookies (V3.2)
Desde V3.3 viene activado **GoatCounter** (`goatcounter:fmmods` → `fmmods.goatcounter.com`). Para cambiarlo rellena el ajuste `analytics` de `build.js` (o la variable de entorno `ANALYTICS` en Netlify, que manda sobre el ajuste; **`ANALYTICS` vacía = ningún script**) con **uno** de estos formatos:
- `goatcounter:CODIGO` (tu subdominio `CODIGO.goatcounter.com`)
- `plausible:tudominio.com`
- `umami:ID_DEL_SITIO@cloud.umami.is` (o el host de tu Umami)
- `cloudflare:TOKEN` (solo cuenta visitas; no admite eventos)

El build añade el script en cada página, amplía la CSP **solo con el host de ese proveedor** y añade una sección «Estadísticas de visitas» a la página de Privacidad. Un valor mal escrito se ignora con un aviso. Eventos: `kofi` (con el lugar: `cabecera`, `portada`, `ficha`, `aviso` o `pie`) y `descarga` (con el mod). Antes de activarlo, confirma con el proveedor que no usa cookies ni identificadores persistentes; si cambias de proveedor, revisa el texto de Privacidad.

## Envíos de mods (V3.4)
El formulario de `/envia-tu-mod/` (`public/js/envio.js`) manda los datos a `/api/envio` (`functions/api/envio.js` → `netlify/functions/envio.mjs`), que crea `content/mods/<slug>.json` con el estado «🟡 Borrador / En revisión» y el mensaje de commit «Borrador de envío: …». **Nunca publica:** build.js no muestra los borradores; revísalo en el panel (filtro «Borradores / en revisión»), completa categoría, capturas y portada, y pasa el estado a «🟢 Publicado». Si no lo quieres, bórralo desde el panel. Defensas: cuerpo máximo 20 KB, campo trampa y tiempo mínimo, solo enlaces https, 3 envíos por persona y hora y 40 al día en total (V3.9: cada intento reserva su cupo con una clave propia y lo devuelve si GitHub falla; si el almacén de Netlify no responde, `/api/envio` contesta 503 y no crea nada) y el token mínimo en una variable de entorno. Las peticiones desde otras webs se rechazan por `Origin`/`Sec-Fetch-Site`, pero **eso no es un control antiabuso**: `curl` no manda esas cabeceras; el control real son los cupos. **No se pide ni se guarda ningún correo** (el repositorio puede ser público): si hay que contactar con el autor, se hace por el perfil que dejó. Los commits «Borrador de envío: …» no lanzan despliegue en Netlify (`netlify.toml`), porque no cambian la web.

## Limitaciones conocidas
- Si no aparece el borrador de un envío, mira los registros de la función `functions/api/envio.js` en Cloudflare Pages y comprueba que `ENVIOS_GITHUB_TOKEN` no ha caducado.
- Los contadores de `/api/stats` usan «última escritura gana»: con votos simultáneos puede perderse alguno (se corrige al reconstruir el índice). Desde V3.9 los registros de «ya votó» se borran tras 12 meses sin actividad (la limpieza corre una vez al día, 200 registros por pasada) y los contadores horarios llevan el mes en la clave (`rl:AAAA-MM:<hash>`) y se borran al mes siguiente; pasados esos 12 meses, la misma persona podría volver a votar una ficha. El GET de `/api/stats` se cachea 60 s en el CDN de Netlify (+300 s «stale-while-revalidate»): un voto tarda hasta ese tiempo en verse en otras visitas.
- `/api/stats` rechaza votos sin IP o sin `STATS_SALT`; las IPv6 cuentan por /64. También rechaza los de otras webs (`Origin`/`Sec-Fetch-Site`), pero esa comprobación **no es un control antiabuso** (una petición sin esas cabeceras, p. ej. `curl`, pasa): el control real es el límite de 40 acciones por hora y persona.
- Los cupos de `/api/envio` se guardan como una clave por intento en el almacén `mod-envios` (`ip-<hash>-<hora>/…` y `day-<fecha>/…`); no se limpian solas (unas decenas al día). Si un día hace falta, se pueden borrar desde el panel de Netlify (Blobs).
- Las capturas externas (fmsite.net…) pasan a `public/img/covers/` cuando corre la acción *Sincronizar autores y optimizar imágenes*; hasta entonces se enlazan.
- Una IP compartida (campus, datos móviles) cuenta como una sola persona.
- **Cabeceras (V3.13):** un único origen, `public/_headers`, al que `build.js` añade al final de `dist/_headers` la CSP (ya no va en `<meta>`). Las páginas públicas llevan `script-src 'self'` + el sha256 de cada script inline (calculado en cada build; el JSON-LD no ejecuta código) y `style-src 'self'`; `style-src-attr 'unsafe-inline'` queda solo para los `style=""` que generan `ficha.js` y `richtext.js`. `/admin/*` tiene su propia CSP (Decap necesita `style-src 'unsafe-inline'`, `connect-src https:`, `'wasm-unsafe-eval'` y `'unsafe-eval'`, porque valida `config.yml` compilando código en el navegador; las páginas públicas no lo llevan). `X-Frame-Options` se conserva y la CSP añade `frame-ancestors 'self'`. Con AdSense activo la CSP pública se omite (con `analytics` y sin AdSense, solo admite el host de la analítica). Si añades un `<script>` inline o un `onclick=` a una plantilla, el build recalcula el hash del script, pero un manejador `on*=` no se admite: usa `addEventListener`. `vercel.json` se eliminó: Vercel no lee `_headers`.
- `meta.json` (correo y autores, solo para el panel) sale ahora en `/admin/meta.json`, no en `/data/`.
