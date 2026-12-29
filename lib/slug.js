// slugify sin módulos de Node, para que las funciones de Cloudflare puedan cargarlo. lib/util.js lo reexporta.
// Texto → slug ASCII (sin tildes, minúsculas, guiones). Por defecto: «&» → « y » y sin guion final tras recortar a 60.
// {plain:true} conserva el comportamiento histórico de los autores automáticos (lib/autores.js): sin «&» → «y» y sin repasar el guion final.
const slugify=(s,o)=>{
  let t=String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
  const plain=!!(o&&o.plain);
  if(!plain)t=t.replace(/&/g,' y ');
  t=t.replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'').slice(0,60);
  return plain?t:t.replace(/-+$/,'')};

module.exports={slugify};
