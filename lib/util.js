// V3.14 · COD-04 · Utilidades compartidas: UN slugify y UN hash de texto (antes había cinco copias).
// Lo cargan lib/ (require), scripts/ (require) y netlify/functions/envio.mjs (import). Sin dependencias.
const crypto=require('crypto'),fs=require('fs');

const {slugify}=require('./slug.js');

// Clave de un texto libre en content/traducciones.json: sha1 en hexadecimal, 12 primeros caracteres. Recibe el texto ya recortado (trim) si hace falta.
const hashText=x=>crypto.createHash('sha1').update(x,'utf8').digest('hex').slice(0,12);

// V3.14 · COD-10 · Lee y parsea un JSON; si está roto, el error NOMBRA el archivo (antes: «Unexpected token…» sin decir cuál). Sigue fallando: no se publica una ficha rota en silencio.
const readJson=file=>{const t=fs.readFileSync(file,'utf8');
  try{return JSON.parse(t)}catch(e){throw new Error(`${file}: JSON no válido (${e.message})`)}};

module.exports={slugify,hashText,readJson};
