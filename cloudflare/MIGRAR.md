# Pasar de Netlify a Cloudflare Pages

> **Estado: migración completada.** La web está en Cloudflare Pages con el dominio `https://fmmodscomunidad.com`, y `*.netlify.app` y `*.pages.dev` redirigen con 301 a él. Esta guía se conserva como referencia. **No definas `URL` apuntando a `*.pages.dev`** (ver README, «Despliegue»).

Sustituye `NOMBRE` por el nombre de tu proyecto en Cloudflare.

## 0. Antes de subir nada
1. Netlify → Project configuration → Build & deploy → **Stop builds** (así subir estos cambios no gasta créditos).
2. Abre `https://fm-mods-comunidad.netlify.app/api/stats` y guarda la página como `stats.json`.

## 1. Subir los archivos
Sube a GitHub `functions/`, `cloudflare/` y el `netlify/functions/stats.mjs` modificado (rama + pull request, como en ACTUALIZAR.md).

## 2. Base de datos
Cloudflare → Storage & Databases → D1 → crear `fm-mods`. En su **Console**, pega `cloudflare/esquema.sql`.

## 3. Proyecto
Workers & Pages → Create → **Pages** → conectar el repositorio (rama `main`).
- Build command: `node build.js && node cloudflare/ajustes.js`
- Output directory: `dist`
- Variables: `NODE_VERSION`=`22`, `STATS_SALT` (la misma que en Netlify), `ENVIOS_GITHUB_TOKEN`, `GITHUB_CLIENT_ID`, `GITHUB_CLIENT_SECRET`, `GITHUB_ALLOWED_IDS` (o `GITHUB_ALLOWED_USERS`). Las claves, como **Secret**.

Si no puedes ver un valor secreto en Netlify, genera uno nuevo (token o client secret en GitHub). Con un `STATS_SALT` nuevo no pasa nada grave.

Después, en Settings del proyecto:
- Bindings → Add → D1 database: nombre de variable `DB`, base `fm-mods`.
- Runtime → Compatibility date: la de hoy. Compatibility flags: `nodejs_compat` (en Production).
- Vuelve a desplegar (**Retry deployment**) para que se apliquen.

## 4. Contadores
En tu ordenador, dentro del proyecto: `node cloudflare/importar-contadores.js stats.json`.
Pega el contenido de `cloudflare/importar.sql` en la Console de D1. Hazlo **una sola vez y antes de anunciar la web nueva**: repetirlo pisa los votos nuevos.
No se copia quién votó qué, así que alguien podría volver a votar una vez.

## 5. Cambiar la dirección
- `public/admin/config.yml`: `base_url` y `site_url` → `https://NOMBRE.pages.dev`
- `build.js`: la dirección por defecto de `url` → la misma (hay una prueba que exige que coincidan).
- GitHub → OAuth App → callback: `https://NOMBRE.pages.dev/api/callback`
- Cambia el enlace en Ko-fi y en X.

## 6. Comprobar
Portada, una ficha, "me gusta", formulario de envío, login en `/admin/` y guardar una ficha.

## 7. Redirigir la dirección antigua (solo cuando todo funcione)
Crea una carpeta vacía con un archivo `_redirects` que contenga:

    /*  https://NOMBRE.pages.dev/:splat  301!

y súbela a mano en Netlify → Deploys (arrastrar y soltar). Cuesta 15 créditos.

## Volver atrás
Mientras no hagas el paso 7, Netlify sigue igual: reactiva los builds y deshaz el paso 5.

## Anuncios (opcional, después de la migración)
Ver la sección «Publicidad (AdSense)» del README. En Cloudflare: Settings → Variables → `ADSENSE`, `SLOT_BAJO_TITULO`, `SLOT_JUNTO_DESCARGA` y, cuando hayas comprobado la consola, `ADS_CSP`=`enforce`. Haz un nuevo deploy tras cambiar variables.
Antes, el sitio tiene que estar aprobado en AdSense y con el mensaje de consentimiento europeo publicado.
