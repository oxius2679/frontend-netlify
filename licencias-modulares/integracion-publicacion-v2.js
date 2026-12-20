'use strict';
(function(root){
  // Configuracion de publicacion: solo se activa en el origen oficial, nunca desde localStorage.
  const config=Object.freeze({modo:'nuevo',origenFrontend:'https://thejacksonssolutions.netlify.app',origenApi:"https://mi-sistema-proyectos-backend-4.onrender.com"});
  if(config.modo!=='nuevo')return;
  if(root.location?.origin!==config.origenFrontend)return;
  if(root.ZackyCicloLicenciasActivoV2||root.ZackyLicenciasNavegacion)return;
  const deny=()=>Object.freeze({modo:'nuevo',puede:()=>false,puedeVista:()=>false,estado:()=>null});
  try {
    const ciclo=root.ZackyCicloLicenciasV2.instalar(config);
    function start(){
      const doc=root.document, box=doc.createElement('details'), summary=doc.createElement('summary'), host=doc.createElement('div');
      box.id='zacky-admin-cortesias-v2';box.hidden=true;summary.textContent='Administración de licencias de cortesía';box.appendChild(summary);box.appendChild(host);doc.body.appendChild(box);
      let mounted=false,session=null;
      function token(){try{return root.localStorage.getItem('authToken');}catch(_){return null;}}
      function clear(){ciclo.desmontarPanel();host.replaceChildren();mounted=false;session=null;box.open=false;box.hidden=true;}
      function render(){const t=token(),s=root.ZackyLicenciasNavegacion.estado(); pintar(t,s);if(!t||s?.isAdmin!==true||s.modo!=='nuevo'){clear();return;}if(mounted&&session===t&&host.childElementCount>0)return;clear();try{ciclo.montarPanel(host);mounted=true;session=t;box.hidden=false;}catch(_){clear();}}
      const reglas = Object.freeze({showBoardView:['kanban','Free'],showListView:['lista','Free'],showCalendarView:['calendario','Free'],showDashboardView:['dashboardBasico','Professional'],showTimeAllocationView:['asignacionHoras','Free'],showReportsView:['reports','Elite'],showGanttView:['ganttBasico','Elite'],showGanttProView:['ganttEjecutivo','Professional'],showProfitabilityView:['rentabilidad','Professional'],showDashboard4DView:['dashboard4D','Professional'],showInicioView:['centroComandoIA','Premium'],btn100Final:['integraciones','Professional'],quantumV10Btn:['centroControlPM','Professional'],btnReportesSidebarContainer:['centroInformesEjecutivos','Professional'],btnPlantillasSidebar:["plantillas","Elite"],sCurveSidebarBtn:["curvaS","Elite"],nexusRealSidebarBtn:["recursosHumanos","Professional"],autoBlueSidebar:["automatizacion","Professional"],storytellingSidebarBtn:["storytelling","Professional"],pmVirtualBtn:["pmVirtual","Professional"],boardUltimateBtn:["pmVirtual","Professional"],oxiExecutiveButton:["oxiExecutiveAI","Premium"]});
      const selector=Object.keys(reglas).map(id=>'#'+id).join(',');

      const planesAviso=Object.freeze({"kanban":"Free","lista":"Free","calendario":"Free","dashboardBasico":"Professional","asignacionHoras":"Free","reports":"Elite","plantillas":"Elite","ganttBasico":"Elite","curvaS":"Elite","rentabilidad":"Professional","ganttEjecutivo":"Professional","dashboard4D":"Professional","pmVirtual":"Professional","centroInformesEjecutivos":"Professional","recursosHumanos":"Professional","automatizacion":"Professional","storytelling":"Professional","integraciones":"Professional","centroControlPM":"Professional","executiveDashboard3D":"Professional","executiveSuite":"Premium","oxiExecutiveAI":"Premium","centroComandoIA":"Premium","iaAnalytics":"Premium","informesPDF":"Premium","evolucionKPIs":"Premium","agentesProactivos":"Premium","agentesEspecializados":"Premium","colaboracionTiempoReal":"Premium","appMovil":"Premium","soporteVIP":"Premium","asesoriaMensual":"Premium","onboarding":"Premium","gestionCambios":"Professional","panelEjecutivo":"Premium"});
      root.ZackyMensajeLicenciaV2=function(valor,esVista=false){
        const gate=root.ZackyLicenciasNavegacion;
        const s=gate?.estado?.();
        if(!s||s.modo!=='nuevo')return 'No se ha podido verificar tu licencia. Vuelve a intentarlo.';
        const feature=esVista?root.ZackyLicenciasFrontend?.VISTAS?.[valor]:valor;
        const min=Object.hasOwn(planesAviso,feature)?planesAviso[feature]:null;
        if(!min)return 'Esta funcion no esta autorizada por tu licencia.';
        if(min==='Free')return 'No se ha podido verificar el acceso gratuito. Vuelve a intentarlo.';
        return 'Esta funcion requiere el plan '+min+' o superior.';
      };
      // RC-OMEGA-13: preserve the legacy sidebar entry for non-OMEGA plans.
      const omegaSidebarAria=new WeakMap();
      function omegaSidebarAllowed(){return root.ZackyLicenciasNavegacion?.puede?.('centroControlPM')===true && root.ZackyOmega?.allowed?.()===true && typeof root.ZackyOmega.open==='function';}
      function syncOmegaSidebar(){
        const el=doc.getElementById('quantumV10Btn');if(!el)return;
        let label=el.querySelector('[data-omega-sidebar-label]');
        if(omegaSidebarAllowed()){
          if(!omegaSidebarAria.has(el))omegaSidebarAria.set(el,el.getAttribute('aria-label'));
          if(!label){label=doc.createElement('span');label.setAttribute('data-omega-sidebar-label','1');label.textContent='Ω OMEGA DATA INTELLIGENCE';el.appendChild(label);}
          if(el.getAttribute('data-omega-sidebar')!=='1')el.setAttribute('data-omega-sidebar','1');
          if(el.getAttribute('aria-label')!=='OMEGA DATA INTELLIGENCE')el.setAttribute('aria-label','OMEGA DATA INTELLIGENCE');
        }else{
          label?.remove();el.removeAttribute('data-omega-sidebar');
          if(omegaSidebarAria.has(el)){const old=omegaSidebarAria.get(el);if(el.getAttribute('aria-label')==='OMEGA DATA INTELLIGENCE'){if(old===null)el.removeAttribute('aria-label');else el.setAttribute('aria-label',old);}omegaSidebarAria.delete(el);}
        }
      }
      function pintar(t,s){
        const gate=root.ZackyLicenciasNavegacion;
        if(t&&s?.modo==='nuevo'){
          // Compatibilidad visual temporal. Los permisos se consultan siempre en gate.
          try { for(const k of ['userPlan','userLicense'])if(root.localStorage.getItem(k)!==s.plan)root.localStorage.setItem(k,s.plan); }catch(_){}
        }
        const licensesModal=doc.getElementById('licensesModal');
        if(t&&s?.modo==='nuevo'&&licensesModal?.dataset?.zackyCurrentPlan&&licensesModal.dataset.zackyCurrentPlan!==s.plan)root.showLicensesView?.();
        // El indicador existente refleja exclusivamente el estado confirmado del servidor.
        root.mostrarBadgePrueba?.(t ? s : null);
        // Cerrar Curva S ya abierta cuando la prueba o la licencia dejan de autorizarla.
        if(!gate.puede('curvaS') && doc.getElementById('sCurveContainer')) root.SCurve?.close?.();
        // Revocacion de overlays independientes: no borrar datos del proyecto.
        if(!gate.puede('dashboard4D') && doc.getElementById('executiveDashboard4D')?.style.display==='block') root.ZackyCerrarDashboard4DV2?.();
        if(!gate.puede('dashboardBasico')) {
          if(doc.getElementById('dashboard-evm-premium')) root.closeEVMModal?.();
          for(const id of ['dashboard-evm-premium','evmPreviewOverlay','costConfigOverlay','evmDashboardOverlay']) doc.getElementById(id)?.remove();
        }
        // Revocación visual del Dashboard; no se modifican los datos del proyecto.
        const dashboard=doc.getElementById('dashboardView');
        if(!gate.puede('dashboardBasico') && dashboard?.classList.contains('active')) {
          dashboard.classList.remove('active');
          if(gate.puede('kanban')) root.showView?.('board');
        }
        if(t && s?.modo==='nuevo' && s.plan==='free' && gate.puede('kanban')) {
          if(!gate.puede('plantillas')) doc.getElementById('modalPlantillasProfesional')?.remove();
          const ganttCerrado=!gate.puede('ganttBasico') && doc.getElementById('basicGanttContainer');
          const statusCerrado=!gate.puede('reports') && doc.getElementById('reportsView')?.classList.contains('active');
          if(ganttCerrado || statusCerrado) root.showView?.('board');
        }
        syncOmegaSidebar();
        // No se agregan etiquetas ni se altera el diseno de los botones.
        for(const el of doc.querySelectorAll('[data-zacky-v2-lock]')) el.removeAttribute('data-zacky-v2-lock');
      }
      root.addEventListener('click',e=>{
        const el=e.target?.closest?.(selector);if(!el)return;
        const [feature,min]=reglas[el.id];
        if(root.ZackyLicenciasNavegacion?.puede?.(feature)===true){
          if(el.id==='quantumV10Btn'&&omegaSidebarAllowed()){
            e.preventDefault();e.stopImmediatePropagation();root.ZackyOmega.open();
          }
          return;
        }
        e.preventDefault();e.stopImmediatePropagation();
        const aviso=root.ZackyMensajeLicenciaV2(feature);if(typeof root.showNotification==='function')root.showNotification(aviso,'error');else root.alert?.(aviso);
      },true);
      async function refresh(){try{await ciclo.actualizar();render();}catch(_){clear();}}
      root.addEventListener('focus',()=>{void refresh();});root.addEventListener('storage',e=>{if(e.key===null||e.key==='authToken'){clear();void refresh();}});
      root.setInterval(()=>{try{render();}catch(_){clear();}},1000);void refresh();
    }
    if(root.document.readyState==='loading')root.document.addEventListener('DOMContentLoaded',start,{once:true});else start();
  }catch(_){if(!root.ZackyLicenciasNavegacion)root.ZackyLicenciasNavegacion=deny();}
})(globalThis);
