// Utilidades de autores del build. V3.14 · COD-09: el build ya no escribe en content/; la sincronización de autores vive en scripts/sync-autores.js.
// Parte de build.js (V3.6, sin cambios de funcionamiento). El contexto compartido va en BX.
module.exports=function(BX){
// ========================================
const norm=s=>String(s).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const D='content/mods',OUT=process.env.OUT_DIR||'dist';
return {norm,D,OUT};
};

// V3.14 · COD-06 · Grafo de módulos explícito (lo comprueba build.js al cargar y tests/modulos.test.js):
module.exports.needs=[];   // lo que lee de BX al cargarse
module.exports.provides=['norm','D','OUT'];   // lo que devuelve (pasa a BX, o a RX en las páginas)
