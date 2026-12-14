// V3.14 · COD-06 · Orden de carga de los módulos de lib/ y lo que ya existe antes de cargar el primero. Lo usan build.js y tests/modulos.test.js.
// Cada módulo declara lo que necesita (needs, needsRx, late) y lo que aporta (provides): un módulo solo puede leer lo que han creado los anteriores.
module.exports={
  INICIAL:['fs','p','C'],            // BX al empezar (build.js)
  EN_EJECUCION:['CUR','BASE'],       // los fija renderSite() en build.js antes de cada idioma (los módulos los leen como BX.CUR / BX.BASE)
  BASE:["analitica", "catalogo", "idiomas", "traducciones", "autores", "fichas", "componentes", "datos", "tarjeta", "layout"],
  PAGINAS:["pag-inicio", "pag-ficha", "pag-autores", "pag-categorias", "pag-comunidad", "pag-novedades", "pag-estaticas"],   // se cargan una vez por idioma; reciben además RX (L, OL y lo que aporten las páginas anteriores)
  RX_INICIAL:['L','OL'],
  FINAL:['salida']
};
