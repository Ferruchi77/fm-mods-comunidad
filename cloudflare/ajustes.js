// Se ejecuta en Cloudflare después de build.js. No afecta a Netlify.
const fs = require('fs');
if (!fs.existsSync('dist/admin/decap-cms.js')) { console.error('Falta Decap en dist/admin: no se publica.'); process.exit(1); }
// Cloudflare junta las cabeceras repetidas; hay que quitar la de /img/* antes de poner la de /img/covers/*
const f = 'dist/_headers';
fs.writeFileSync(f, fs.readFileSync(f, 'utf8').replace(/^\/img\/covers\/\*\r?\n/m, m => m + '  ! Cache-Control\n'));
// Cloudflare no admite reglas 404 en _redirects (ya usa el 404.html de cada carpeta)
const r = 'dist/_redirects';
fs.writeFileSync(r, fs.readFileSync(r, 'utf8').split('\n').filter(l => !/\s404$/.test(l)).join('\n'));
