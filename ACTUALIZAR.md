# Cómo subir una versión nueva a GitHub (sin errores)

## Estado actual (enero 2027)
- **Migración del estado de las fichas: hecha.** Las 91 fichas usan ya los valores estables (`status: publicado`), y `.github/estado-migracion.json` conserva el registro. No hay que volver a ejecutar `scripts/migrar-estado.js`.
- **Alojamiento: Cloudflare Pages.** Dirección oficial `https://fmmodscomunidad.com`. `*.netlify.app` y `*.pages.dev` redirigen con 301 a ese dominio.
- **Login del panel: hecho.** Se usa la GitHub App «FM Mods Panel Admin», instalada solo en `fm-mods-comunidad`, con permisos limitados y caducidad de 8 h. `GITHUB_CLIENT_ID` y `GITHUB_CLIENT_SECRET` están actualizados en Cloudflare Pages y en Netlify. Login y guardado en `/admin/` comprobados. La OAuth App antigua («FM Mods Comunidad CMS») está revocada y eliminada.
- **AdSense: no activado.** No hay definidas las variables `ADSENSE`, `SLOT_BAJO_TITULO`, `SLOT_JUNTO_DESCARGA` ni `ADS_CSP`. La web no muestra anuncios y no se ha hecho ningún paso de la sección «Publicidad» del README.

El zip de cada versión trae **solo los archivos que cambian**, con su ruta real (`public/css/style.css`, `locales/es.json`…).

## Dos tipos de cambio, dos caminos (V3.5)
- **Contenido** (fichas, capturas, autores): lo guarda el panel directo en `main`. No cambia nada para ti.
- **Código** (todo lo que trae el zip de una versión): va por una **rama y una pull request**. Así el CI (*Comprobar*) lo revisa **antes** de que llegue a `main` y Netlify no despliega nada roto.

**No protejas `main`** (ni «Branch protection» ni «Rulesets»). El panel, el formulario «Envía tu mod» y las acciones automáticas (*Comprobar enlaces*, *Sincronizar autores y optimizar imágenes*, *Marcar pendientes*, *Traducciones pendientes*) escriben directo en `main`; si la proteges, dejan de funcionar. La seguridad del código la da la pull request, no el bloqueo de la rama.

## Camino A (recomendado, sin instalar nada): desde la web de GitHub
1. Descomprime el zip en tu ordenador. Verás carpetas como `public/`, `locales/`, `tests/`, `scripts/` y archivos sueltos (`build.js`, `package.json`, `CHANGELOG.md`…).
2. En GitHub: **Add file → Upload files**. Arrastra **las carpetas y archivos tal cual** (no sus contenidos por separado). Así `public/css/style.css` se queda en `public/css/` y no se crea un `css/` suelto en la raíz.
3. Abajo, en *Commit changes*, escribe el mensaje (por ejemplo `V3.5`) y marca **«Create a new branch for this commit and start a pull request»**. Ponle un nombre a la rama (por ejemplo `v3-5`). Pulsa **Propose changes** y luego **Create pull request**.
4. **Borra lo obsoleto en esa misma rama** (GitHub no borra lo que ya no está en el zip). La lista está en `scripts/obsoletos.json` y el CI la imprime como aviso amarillo (`BORRA …`). En la pull request, pestaña *Files changed*, o en *Code*: cambia a la rama `v3-5` (desplegable de ramas), abre el archivo → `⋯` → *Delete file* → deja marcado *Commit directly to the v3-5 branch*. Una carpeta se borra archivo a archivo.
5. Espera a que la comprobación **Comprobar** salga **en verde** en la pull request. Si sale en **rojo, no fusiones**: abre el detalle, copia el error y pásalo a Claude.
6. Pulsa **Merge pull request** (y luego *Delete branch*). Cloudflare Pages despliega solo al llegar a `main`.
7. Mira la web real y la pestaña *Actions*: *Comprobar* vuelve a correr sobre `main`.

**Si algo sale mal después:** abre la pull request ya fusionada y pulsa **Revert**. GitHub crea otra pull request que deshace el cambio; fusiónala.

## Camino B: con git o GitHub Desktop
```
git switch main && git pull           # trae lo que haya guardado el panel y las acciones
git switch -c v3-5                    # rama nueva
# copia aquí los archivos del zip (con sus rutas) y borra lo obsoleto con: git rm RUTA
git add -A
git commit -m "V3.5"
git push -u origin v3-5               # luego abre la pull request en GitHub
```
Antes de subir puedes probar en tu ordenador: `npm ci`, `npm test` y `STRICT=1 NO_STATS_FETCH=1 SYNC_AUTHORS=0 node build.js`. Después de fusionar: `git switch main && git pull`. Haz siempre `git pull` en `main` antes de crear una rama: el panel y los bots escriben ahí a diario.

## Sin vista previa
Conviene tener desactivadas en Cloudflare Pages las vistas previas de ramas y pull requests (ahorran builds); `netlify.toml` ya no aplica al alojamiento. La comprobación de una pull request es el CI (pruebas + compilación estricta), no una web de prueba. Comprueba el resultado en la web real tras fusionar.

## Reglas de oro
- **No subas nunca** `content/` ni `public/img/` desde un zip salvo que se te indique expresamente (por ejemplo, para traducciones o para renombrar fichas): ahí está lo que el panel y las acciones van guardando (fichas, capturas…) y lo pisarías. Si hay que subir fichas, hazlo **justo después de descargar el zip**, antes de editar nada en el panel, y **directo a `main`** (*Commit directly to the main branch*), no por pull request: el contenido no pasa por ramas.
- **Renombrar una ficha:** se sube el archivo nuevo, se borra el antiguo y se añade el par a `scripts/renombrados.json` (así se conservan enlaces, estadísticas y favoritos).
- Sube **todos** los archivos del zip, aunque algunos parezcan no tener que ver: los tests comprueban que van juntos (por ejemplo `build.js` + `public/js/ficha.js` + `tests/`). Todos van en la misma pull request. Desde V3.6 esto incluye la carpeta **`lib/`**: `build.js` la necesita entera, así que arrástrala completa (la carpeta, no su contenido suelto).
- Si solo cambian los textos (`locales/*.json`), sube solo esa carpeta.
- Los avisos amarillos del CI (`::warning`) no bloquean nada; los rojos sí.
- **Traducciones pendientes: avisar, nunca fallar.** Que falten traducciones (novedades, textos breves, descripciones) **no puede poner el CI en rojo ni romper una prueba**: se avisa con la advertencia amarilla del CI («Traducciones pendientes») y con el issue del mismo nombre, y se traducen después (`node scripts/translate.js --import`). Al preparar una versión nueva **no añadas pruebas que exijan «0 pendientes»**: la prueba de `tests/auditoria.test.js` lo comprueba y fallaría. Esto incluye traducciones vacías, mal formadas o con un `traducciones.json` ilegible: el build cae al español, avisa y termina bien.
- La versión actual es **V3.23**: se ve en el pie de la web (`V3.23`, desde `build.js`) y en `package.json` (`3.23.0`, y las dos primeras en `package-lock.json`), y debe coincidir con la primera entrada de `CHANGELOG.md` (lo comprueba `tests/auditoria.test.js`).
- **V3.15 sube estos archivos (rama `v3.15-accesibilidad`):** `public/css/style.css`, `public/js/app.js`, `public/js/ficha.js`, `public/admin/estadisticas.html`, `lib/layout.js`, `lib/tarjeta.js`, `lib/pag-inicio.js`, `lib/pag-ficha.js`, `locales/*.json` (clave `results_h2`) y sus pruebas. **No toca `content/` ni `public/img/`.**
- **V3.16 sube estos archivos (rama `v3.16-seo-i18n`):** `lib/componentes.js`, `lib/datos.js`, `lib/salida.js`, `lib/layout.js`, `lib/pag-inicio.js`, `lib/pag-categorias.js`, `public/manifest.webmanifest`, `locales/*.json` (claves nuevas en los 6 idiomas) y `tests/seo-i18n.test.js`. **No toca `content/` ni `public/img/`.**
- **V3.19 sube estos archivos:** `lib/tarjeta.js`, `lib/pag-inicio.js`, `lib/layout.js`, `public/css/style.css`, `public/css/portada.css`, `public/js/portada.js`, `public/js/revista.js`, `locales/*.json` (claves nuevas `pt_pause`, `pt_prev`, `pt_next` en los 6 idiomas), `build.js`, `package.json`, `package-lock.json`, `CHANGELOG.md`, `ACTUALIZAR.md` y `tests/` (`interfaz.test.js` nuevo; `build.test.js` y `seo-i18n.test.js` modificados). No hay archivos que borrar. **No toca `content/` ni `public/img/`.**
- **V3.18 sube estos archivos:** `lib/salida.js`, `build.js`, `package.json`, `package-lock.json`, `CHANGELOG.md`, `ACTUALIZAR.md`, `public/js/widgets.js`, `public/admin/config.yml`, `public/admin/admin.css` y `tests/csp.test.js`.
- **V3.17 sube estos archivos (rama `v3.17-tests`):** `.github/workflows/ci.yml`, `scripts/presupuesto.js` y `scripts/mutar.js` (nuevos) y `tests/` (`app.test.js`, `sw.test.js`, `fichas-validacion.test.js`, `sync-autores-ramas.test.js`, `presupuesto.test.js` nuevos; `build.test.js` modificado). No hay archivos que borrar. Los pasos de validador HTML y axe del CI **no instalan nada**: solo se activan si añades `vnu-jar` / `pa11y-ci` a `devDependencies` (y actualizas `package-lock.json` con `npm install`). `node scripts/mutar.js` es manual: no se ejecuta en el CI.
- **V3.8 sube estos archivos (todos en la misma pull request, rama `v3.8-borradores-y-jsonld`):** `build.js`, `package.json`, `CHANGELOG.md`, `ACTUALIZAR.md`, `public/admin/config.yml`, `public/admin/index.html`, `public/admin/preview.js`, `public/admin/ui.js`, `lib/estado.js` (nuevo), `lib/autores.js`, `lib/fichas.js`, `lib/layout.js`, `lib/salida.js`, `netlify/functions/envio.mjs`, `scripts/check-links.js`, `scripts/marcar-pendientes.js`, `scripts/translate.js`, `scripts/migrar-estado.js` (nuevo) y `tests/` (`_proyecto.js`, `borradores.test.js`, `estado.test.js`, `jsonld.test.js` nuevos; `envio.test.mjs` modificado). No hay archivos que borrar. **No toca `content/` ni `public/img/`.**
- **V3.8 · migración del estado de las fichas (hecha; se conserva como referencia):** tras fusionar la pull request, `config.yml` ya usa valores estables y las fichas siguen con el texto antiguo (la web no cambia). Para migrarlas: `node scripts/migrar-estado.js` (informe), `node scripts/migrar-estado.js --fichas` (simulación), `node scripts/migrar-estado.js --fichas --apply` y subir `content/mods/` + `.github/estado-migracion.json` **directo a `main`**. Vuelta atrás: `--fichas --rollback --apply` (y `--config --rollback --apply` para `config.yml`).
- **V3.6 subía estos archivos:** `build.js` (ahora solo ajustes y orden de carga), `package.json`, `CHANGELOG.md`, `ACTUALIZAR.md`, `README.md`, `netlify.toml`, la carpeta nueva **`lib/`** entera (18 archivos: `lib/analitica.js`, `lib/autores.js`, `lib/catalogo.js`, `lib/componentes.js`, `lib/datos.js`, `lib/fichas.js`, `lib/idiomas.js`, `lib/layout.js`, `lib/pag-autores.js`, `lib/pag-categorias.js`, `lib/pag-comunidad.js`, `lib/pag-estaticas.js`, `lib/pag-ficha.js`, `lib/pag-inicio.js`, `lib/pag-novedades.js`, `lib/salida.js`, `lib/tarjeta.js`, `lib/traducciones.js`), `tests/build.test.js` y `tests/traducciones.test.js`. No hay archivos que borrar. **No toca `content/` ni `public/img/`.**
- **Antes de que funcione el formulario «Envía tu mod» (V3.4, una sola vez):** crea el token de GitHub (README, punto 3b) y guárdalo en Cloudflare Pages como `ENVIOS_GITHUB_TOKEN`; sin él el formulario avisa de que falla. Luego prueba un envío tú mismo y borra el borrador desde el panel.
- **Usar el importador (V3.3):** en tu ordenador, `npm run nuevo -- https://…` crea el borrador en `content/mods/` y la portada en `public/img/covers/`; sube ambos **directo a `main`** (es contenido) y termina la ficha en el panel.

## Banderas en Windows (V3.0, una sola vez)
Windows no incluye dibujos de banderas: sin ayuda se ven como dos letras (🇪🇸 → «ES»). Para verlas en la web y en el panel:
1. Descarga la fuente **Twemoji Country Flags** (proyecto «country-flag-emoji-polyfill», licencia libre): `TwemojiCountryFlags.woff2`.
2. Cópiala a `public/fonts/TwemojiCountryFlags.woff2` y haz commit.
No hace falta tocar nada más: el CSS ya está preparado y solo la descarga el navegador cuando una página tiene banderas. En Mac, Android, iOS y Linux las banderas ya se ven sin este paso.
