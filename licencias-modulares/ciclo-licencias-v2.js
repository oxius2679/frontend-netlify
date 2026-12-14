'use strict';
// Candidato pasivo: solo instalacion explicita en laboratorio aislado.
(function(root){
  function instalar({modo='original',fetchLocal,alInvalidar=()=>{},reloj=()=>Date.now(),origenFrontend,origenApi}={}){
    if(root.ZackyCicloLicenciasActivoV2)throw Error('Ciclo ya instalado');
    const loc=root.location;
    if(!loc||!origenFrontend||new URL(origenFrontend).protocol!=='https:'||new URL(origenFrontend).origin!==origenFrontend||loc.origin!==origenFrontend || origenFrontend!=="https://thejacksonssolutions.netlify.app"||origenApi!=="https://mi-sistema-proyectos-backend-4.onrender.com")throw Error('Origen no autorizado');
    if(!['original','observacion','nuevo'].includes(modo)||typeof alInvalidar!=='function')throw Error('Configuracion invalida');
    const fetcher=fetchLocal||root.fetch.bind(root);
    function tokenActual(){try{const t=root.localStorage.getItem('authToken');return typeof t==='string'&&t&&!/[\r\n]/.test(t)?t:null;}catch(_){return null;}}
    let token=tokenActual(),suspendido=false,detenido=false,epoch=0,seq=0,pendiente=null,ultimo=null;
    const puente=root.ZackyPuenteLicenciasV2.instalar({modo,obtenerSesion:()=>!detenido&&!suspendido&&token===tokenActual()?token:null,reloj,fetchLocal:fetcher,origenFrontend,origenApi});
    function cerrar(){epoch++;seq++;pendiente=null;ultimo=null;puente.limpiar();if(modo==='nuevo')alInvalidar();}
    function observarSesion(){const t=tokenActual();if(t!==token){token=t;suspendido=false;cerrar();}return !detenido&&!suspendido&&token;}
    function invalidar(){if(detenido)return;suspendido=true;cerrar();}
    function activarSesion(){if(detenido)return;token=tokenActual();suspendido=false;cerrar();return actualizar();}
    function actualizar(){
      if(modo==='original'||!observarSesion())return Promise.resolve(false);
      if(pendiente)return pendiente;
      const e=epoch,t=token;
      const p=puente.refrescar().then(ok=>{if(e!==epoch||t!==tokenActual()||suspendido||detenido)return false;ultimo=ok?reloj():null;return ok;},()=>false).finally(()=>{if(pendiente===p)pendiente=null;});
      pendiente=p;return p;
    }
    function tick(){if(modo==='original'||!observarSesion())return Promise.resolve(false);return ultimo===null||reloj()<ultimo||reloj()-ultimo>=15000?actualizar():Promise.resolve(true);}
    async function cargarProyectos(aplicar){
      if(modo!=='nuevo'||typeof aplicar!=='function'||!observarSesion())return false;
      const e=epoch,t=token,n=++seq;
      const vigente=()=>!detenido&&!suspendido&&e===epoch&&t===tokenActual()&&n===seq;
      try{
        // Estado personal vencido no impide lectura de proyectos compartidos autorizados.
        if(!await actualizar()||!vigente())throw Error('Sesion no verificada');
        const res=await fetcher(origenApi+'/api/user/projects',{method:'GET',headers:{Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',credentials:'same-origin',redirect:'error',referrerPolicy:'same-origin'});
        if(!res.ok)throw Error('Lectura denegada');
        const data=await res.json();
        if(!vigente())return false;
        if(data?.success!==true||!Array.isArray(data.projects))throw Error('Respuesta invalida');
        const ids=new Set();for(const p of data.projects){if(!p||!['string','number'].includes(typeof p.id)||!String(p.id).trim()||ids.has(String(p.id))||typeof p.esColaborativo!=='boolean'||typeof p.clienteIdOrigen!=='string'||!p.clienteIdOrigen)throw Error('Proyecto ambiguo');ids.add(String(p.id));}
        aplicar(data.projects);return true;
      }catch(_){if(vigente())aplicar([]);return false;}
    }
    function storage(e){if(e.key===null||e.key==='authToken'){observarSesion();void tick();}}
    function foco(){void tick();}
    if(modo!=='original'){root.addEventListener('storage',storage);root.addEventListener('focus',foco);}
    const timer=modo==='original'?null:root.setInterval(foco,5000);
    const ciclo=Object.freeze({modo,invalidar,activarSesion,actualizar,tick,cargarProyectos,montarPanel:puente.montarPanel,desmontarPanel:puente.desmontarPanel,detener(){if(detenido)return;detenido=true;cerrar();puente.detener();if(timer!==null){root.clearInterval(timer);root.removeEventListener('storage',storage);root.removeEventListener('focus',foco);}}});
    root.ZackyCicloLicenciasActivoV2=ciclo;
    return ciclo;
  }
  root.ZackyCicloLicenciasV2=Object.freeze({instalar});
})(globalThis);
