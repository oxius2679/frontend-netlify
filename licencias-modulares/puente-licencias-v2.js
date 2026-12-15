'use strict';
// Puente pasivo: no se instala, no consulta ni activa controles al cargar.
(function(root){
  function instalar({modo='original', obtenerSesion, reloj=()=>Date.now(), fetchLocal, origenFrontend, origenApi}={}){
    if (!['original','observacion','nuevo'].includes(modo) || typeof obtenerSesion!=='function') throw new Error('Configuracion de frontend invalida');
    if (root.ZackyLicenciasNavegacion) throw new Error('Ya existe un controlador');
    const loc=root.location;
    if (!loc || !origenFrontend || new URL(origenFrontend).protocol!=='https:' || new URL(origenFrontend).origin!==origenFrontend || loc.origin!==origenFrontend || origenFrontend!=="https://thejacksonssolutions.netlify.app" || origenApi!=="https://mi-sistema-proyectos-backend-4.onrender.com") throw new Error('Origen no autorizado');
    const fetcher=fetchLocal || root.fetch.bind(root);
    let cerrado=false, panel=null, panelSesion=null;
    async function peticion(ruta,metodo,token,body){
      if(cerrado || modo==='original' || typeof token!=='string' || !token || /[\r\n]/.test(token) || token!==obtenerSesion()) throw new Error('Sesion invalida');
      const opts={method:metodo,headers:{Authorization:'Bearer '+token,Accept:'application/json'},cache:'no-store',credentials:'same-origin',redirect:'error',referrerPolicy:'same-origin'};
      if(body!==undefined){opts.headers['Content-Type']='application/json';opts.body=JSON.stringify(body);}
      const response=await fetcher(origenApi+ruta,opts);
      if(!response.ok || cerrado || token!==obtenerSesion()) throw new Error('Operacion no disponible');
      return response.json();
    }
    const mod=root.ZackyLicenciasFrontend.crear({modo,obtenerSesion,reloj,consultarEstado:token=>peticion(modo==='observacion'?'/api/licencias/observacion':'/api/licencias/estado','GET',token)});
    function desmontarPanel(){if(panel)panel.desmontar();panel=null;panelSesion=null;}
    function estado(){return cerrado?null:mod.estado();}
    async function refrescar(){
      if(cerrado || modo==='original')return false;
      const ok=await mod.refrescar();
      if(!ok || estado()?.isAdmin!==true || panelSesion!==obtenerSesion())desmontarPanel();
      return ok;
    }
    function limpiar(){mod.limpiar();desmontarPanel();}
    async function solicitar(tipo,input,token){
      if(modo!=='nuevo' || estado()?.isAdmin!==true || token!==obtenerSesion())throw new Error('Acceso denegado');
      if(!['listar','conceder','revocar'].includes(tipo))throw new Error('Operacion invalida');
      // Verificacion administrativa aislada: no competir con el refresco global.
      const panelActual=panel;
      if(!panelActual || panelSesion!==token)throw new Error('Panel no vigente');
      const verificado=await peticion('/api/licencias/estado','GET',token);
      if(verificado?.modo!=='nuevo' || verificado.isAdmin!==true || verificado.plan!=='premium' ||
        !Array.isArray(verificado.permissions) || !verificado.permissions.every(x=>typeof x==='string') ||
        typeof verificado.trialActive!=='boolean' || cerrado || panel!==panelActual ||
        panelSesion!==token || estado()?.isAdmin!==true || token!==obtenerSesion())throw new Error('Acceso denegado');
      const res=await peticion('/api/licencias/cortesias/'+tipo,tipo==='listar'?'GET':'POST',token,tipo==='listar'?undefined:input);
      if(cerrado || panel!==panelActual || panelSesion!==token || token!==obtenerSesion())throw new Error('Sesion cambiada');
      return res;
    }
    function montarPanel(contenedor){
      if(modo!=='nuevo' || estado()?.isAdmin!==true || cerrado)throw new Error('Acceso denegado');
      desmontarPanel();
      panel=root.ZackyLicenciasAdminPanel.montar(contenedor,{licencias:{estado},solicitar,obtenerSesion});
      panelSesion=obtenerSesion();
    }
    // El control permanece cerrado si la sesion cambia, caduca o se detiene.
    // En modo nuevo no quitar el objeto global: los puntos existentes volverian al modo antiguo.
    const gate=Object.freeze({modo,puede:f=>!cerrado&&mod.puede(f),puedeVista:v=>!cerrado&&mod.puedeVista(v),estado});
    root.ZackyLicenciasNavegacion=gate;
    return Object.freeze({refrescar,limpiar,estado,montarPanel,desmontarPanel,detener(){cerrado=true;limpiar();}});
  }
  root.ZackyPuenteLicenciasV2=Object.freeze({instalar});
})(globalThis);
