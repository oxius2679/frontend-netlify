"use strict";
(function(root){
  async function bloqueado(){
    if(typeof root.showNotification === "function")root.showNotification("Facturacion temporalmente no disponible en este borrador.","error");
    return false;
  }
  root.ZackyCheckoutV2=Object.freeze({solicitar:bloqueado,abrir:bloqueado,abrirPortal:bloqueado,gestionar:bloqueado,consultarCambio:bloqueado});
})(globalThis);
