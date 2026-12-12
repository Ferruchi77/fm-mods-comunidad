// V3.8 · COD-05 · Única definición de «borrador / publicado» de una ficha (campo `status`).
// Antes la decisión se tomaba con una regex o con una cadena con emoji en 9 sitios distintos, y eso causó SEG-05/06/07
// (un borrador anónimo se colaba en autores, en el issue de traducciones y en el chequeo de enlaces).
//
// Valores ESTABLES (los que guarda el panel desde V3.8): publicado · borrador · pendiente · incompatible.
// Valores ANTIGUOS (fichas guardadas antes de V3.8: «🟢 Publicado», «🟡 Borrador / En revisión»…): se siguen entendiendo,
// así que durante la migración (scripts/migrar-estado.js) conviven los dos formatos sin que cambie nada de lo que se ve.
//
// Archivo UMD: lo cargan build.js y scripts/ (require), netlify/functions/envio.mjs (import) y el panel (<script src="/admin/estado.js">,
// que build.js copia desde aquí → window.FMEstado). No tiene dependencias.
(function(root,make){
  const E=make();
  if(typeof module==='object'&&module.exports)module.exports=E;else root.FMEstado=E;
})(typeof self!=='undefined'?self:this,function(){
  // value = lo que se guarda en la ficha; label = lo que ve el editor en el panel (config.yml se genera/migra desde aquí)
  const ESTADOS=Object.freeze({
    publicado:Object.freeze({value:'publicado',label:'🟢 Publicado'}),
    borrador:Object.freeze({value:'borrador',label:'🟡 Borrador / En revisión'}),
    pendiente:Object.freeze({value:'pendiente',label:'🔴 Pendiente de actualización'}),
    incompatible:Object.freeze({value:'incompatible',label:'⚪ Incompatible'})
  });
  // Clave estable de un estado (valor nuevo o texto antiguo con emoji) o '' si no se reconoce / está vacío.
  // El orden de las comprobaciones es el que ya usaban fichas.js, preview.js y ui.js: borrador primero.
  const estado=s=>{
    const t=String(s==null?'':s);
    if(/borrador|revisi[oó]n/i.test(t))return 'borrador';
    if(/pendiente/i.test(t))return 'pendiente';
    if(/incompatible/i.test(t))return 'incompatible';
    if(/publicado/i.test(t))return 'publicado';
    return '';
  };
  // Borrador = NO se publica en la web (build.js) ni debe entrar en autores, traducciones, enlaces ni datos públicos.
  const isDraft=s=>estado(s)==='borrador';
  // Publicado = estado «Publicado» propiamente dicho (lo que cambian marcar-pendientes y la marca automática de enlaces).
  // Ojo: una ficha sin estado o con un estado desconocido NO es borrador (build.js la publica, como siempre), pero tampoco isPublished.
  const isPublished=s=>estado(s)==='publicado';
  const OPCIONES=Object.freeze(Object.values(ESTADOS));
  return {ESTADOS,OPCIONES,estado,isDraft,isPublished,BORRADOR:ESTADOS.borrador.value,PUBLICADO:ESTADOS.publicado.value};
});
