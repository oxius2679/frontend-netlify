/* ZACKY AI4D R2  | automatic executive workspaces; server-persisted daily dossiers.
 * Isolated: no startup fetch, no model charges, no project mutations.
 */
(function(){
'use strict';
if(typeof window==='undefined'||window.ZackyAI4DR2)return;
const w=window,d=document,API='https://mi-sistema-proyectos-backend-4.onrender.com',V='AI4D-R2';
const L=(es,en)=>localStorage.getItem('preferredLanguage')==='en'?en:es,locale=()=>L('es-ES','en-GB');
const n=v=>typeof v==='number'&&Number.isFinite(v)?new Intl.NumberFormat(locale(),{maximumFractionDigits:2}).format(v):'—';
const pct=v=>v==null?'—':n(v)+'%';
const today=()=>new Date().toISOString().slice(0,10);
const plus=(date,delta)=>new Date(Date.parse(date+'T00:00:00Z')+delta*86400000).toISOString().slice(0,10);
const str=(v,max=200)=>typeof v==='string'?v.trim().slice(0,max):'';
const identity=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0?String(v):typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v)&&!['undefined','null','nan'].includes(v.toLowerCase())?v:null;
const eligible=()=>{try{return w.ZackyLicenciasNavegacion?.modo==='nuevo'&&w.ZackyLicenciasNavegacion?.puede?.('centroComandoIA')===true&&!!localStorage.getItem('authToken')&&!!localStorage.getItem('clienteId')}catch{return false}};
let active=null;
const el=(tag,cls,txt)=>{const a=d.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=String(txt);return a};
const add=(a,...items)=>{a.append(...items.filter(Boolean));return a};
const row=(...items)=>add(el('div','zxa-row'),...items);
const grid=(...items)=>add(el('div','zxa-grid'),...items);
const text=(txt,cls='zxa-sub')=>el('p',cls,txt);
const panel=(title,...items)=>add(el('section','zxa-panel'),el('h3','',title),...items);
const btn=(label,fn,cls='')=>{let b=el('button','zxa-btn '+cls,label);b.type='button';b.addEventListener('click',fn);return b};
const stat=(label,value,detail,cls='')=>add(el('div','zxa-stat '+cls),el('small','',label),el('strong','',value),el('small','',detail));
const pill=(state,label)=>el('span','zxa-pill '+state,label);
const field=(label,ctrl)=>add(el('label','zxa-field'),el('span','',label),ctrl);
function inp(type,value='',max=300){let a=el('input');a.type=type;a.value=value;if(type==='text')a.maxLength=max;return a}
function opt(value,label){let a=el('option','',label);a.value=value;return a}
const safe=(s)=>active===s&&s.root?.isConnected&&eligible()&&s.token===localStorage.getItem('authToken')&&s.account===localStorage.getItem('clienteId');
function close(s=active){if(!s||active!==s)return;active=null;s.ctl?.abort();w.removeEventListener('storage',s.storeFn);d.removeEventListener('visibilitychange',s.visFn);s.root.remove();s.sheet.remove();if(s.focus?.isConnected)s.focus.focus()}
function guard(s){if(!safe(s)){close(s);return false}return true}
function note(s,msg){if(s.root?.isConnected)s.notice.textContent=msg}
function localActive(){try{return typeof projects!=='undefined'&&typeof currentProjectIndex!=='undefined'?projects[currentProjectIndex]:null}catch{return null}}
async function req(s,path,ctl,body){
 if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 const h={Authorization:'Bearer '+s.token,Accept:'application/json'},options={method:body?'POST':'GET',headers:h,cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal};
 if(body){h['Content-Type']='application/json';options.body=JSON.stringify(body)}
 const r=await fetch(API+path,options);
 if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 if(!r.ok){const e=Error('HTTP');e.status=r.status;throw e}
 const x=await r.json();if(!guard(s)||s.ctl!==ctl||x?.success!==true)throw Error('DATA');return x
}
const route=s=>'/api/ai4d/dossier/'+encodeURIComponent(s.selected.id);
function busy(s,value){s.busy=value;s.select.disabled=value;s.refresh.disabled=value}
function failure(s,e){if(!safe(s))return;note(s,e.status===401||e.status===403?L('No se pudo confirmar el acceso. No se emitió ni guardó ningún informe nuevo.','Access could not be confirmed. No new report issued or saved.'):e.status===409?L('El registro cambió. Vuelve a analizar el proyecto antes de continuar.','The record changed. Analyze the project again before continuing.'):L('No se pudo confirmar el expediente del servidor. No se muestran resultados inventados. Reintenta.','The server dossier could not be confirmed. No fabricated results are shown. Retry.'))}
function checkReport(r,p){return r&&r.version===V&&r.projectId===p.id&&typeof r.generatedAt==='string'&&typeof r.digest==='string'&&r.delivery&&r.value&&Array.isArray(r.delivery.findings)&&Array.isArray(r.value.findings)&&Array.isArray(r.sources)}
async function load(s){
 if(!guard(s))return;s.ctl?.abort();let ctl=new AbortController();s.ctl=ctl;busy(s,true);s.content.replaceChildren();s.result=null;s.selected=null;
 note(s,L('Localizando proyectos autorizados…','Locating authorized projects…'));let timer=setTimeout(()=>ctl.abort(),25000);
 try{
  let data=await req(s,'/api/user/projects',ctl);if(!Array.isArray(data.projects))throw Error('PROJECTS');
  let counts=new Map();for(let x of data.projects){let id=identity(x?.id);if(id)counts.set(id,(counts.get(id)||0)+1)}
  s.items=data.projects.filter(p=>identity(p?.id)&&counts.get(String(p.id))===1&&str(p.name)&&typeof p.esColaborativo==='boolean'&&str(p.clienteIdOrigen,180)).map(p=>({id:String(p.id),name:str(p.name),owner:p.clienteIdOrigen,owned:p.esColaborativo===false&&p.clienteIdOrigen===s.account}));
  s.select.replaceChildren(opt('',L('Elegir proyecto…','Select a project…')),...s.items.map(p=>opt(p.id,p.name+(p.owned?'':L(' · colaborativo',' · shared')))));
  const p=localActive();let chosen=s.items.find(x=>p&&String(p.id)===x.id);if(!chosen&&s.items.length===1)chosen=s.items[0];
  if(chosen){s.select.value=chosen.id;s.selected=chosen}
  note(s,s.items.length?L('Selecciona el proyecto. El agente realizará el análisis automáticamente.','Select the project. The agent will automatically analyze it.'):L('No hay proyectos autorizados.','No authorized projects.'));
 }catch(e){if(s.ctl===ctl)failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
 if(safe(s)&&s.ctl===ctl&&s.selected)await analyze(s)
}
async function analyze(s){
 if(!guard(s)||!s.selected)return;s.ctl?.abort();let ctl=new AbortController();s.ctl=ctl;busy(s,true);s.result=null;s.content.replaceChildren();s.historical=false;
 note(s,L('El agente está revisando las tareas, trazabilidad, esfuerzo y evidencias guardadas…','The agent is reviewing tasks, traceability, effort and recorded evidence…'));let timer=setTimeout(()=>ctl.abort(),30000);
 try{
  let result=await req(s,route(s),ctl,s.selected.owned?{action:'analyze'}:null);
  if(!checkReport(result.report,s.selected)||result.owned!==s.selected.owned||s.selected.owned&&(!result.stored||!checkReport(result.stored.report,s.selected)||result.stored.report.digest!==result.report.digest))throw Error('REPORT');
  s.result=result;s.current=result.report;s.display=s.selected.owned?result.stored.report:result.report;s.decision=result.stored?.decision||null;
  note(s,s.selected.owned?L('Expediente guardado en el servidor · ','Dossier saved on server · ')+new Date(result.stored.savedAt).toLocaleString(locale()):L('Proyecto colaborativo: análisis de consulta, sin escritura en el expediente del titular.','Shared project: read-only analysis, no modification of the owner’s dossier.'));
  render(s)
 }catch(e){if(s.ctl===ctl)failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
}
async function history(s,date){
 if(!guard(s)||!s.selected?.owned||!date||s.busy)return;s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;busy(s,true);s.result=null;s.content.replaceChildren();note(s,L('Recuperando informe guardado…','Retrieving stored report…'));const timer=setTimeout(()=>ctl.abort(),25000);
 try{
  let result=await req(s,route(s)+'?date='+encodeURIComponent(date),ctl);
  if(!checkReport(result.report,s.selected)||result.owned!==true)throw Error('REPORT');
  s.result=result;s.current=result.report;
  if(!result.stored||!checkReport(result.stored.report,s.selected)){note(s,L('No existe un corte guardado en esa fecha.','No saved report for that date.'));s.display=null;s.historical=true;render(s);return}
  s.historical=true;s.display=result.stored.report;s.decision=result.stored.decision;
  note(s,L('Expediente histórico · corte ','Historical dossier · as of ')+s.display.asOf+L(' · guardado ',' · saved ')+new Date(result.stored.savedAt).toLocaleString(locale()));render(s)
 }catch(e){if(s.ctl===ctl)failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
}
const labels={
 EMPTY:['Definir alcance operativo','Define operational scope','No hay tareas guardadas. Crear el conjunto mínimo de entregables en el tablero y volver a analizar.','No saved tasks. Define the minimum deliverables in the board and analyze again.'],
 INCONSISTENT:['Resolver inconsistencias del registro','Resolve record inconsistencies','Contrastar los estados y porcentajes señalados con el responsable; corregir únicamente el dato confirmado.','Review flagged status and progress with each owner; correct only confirmed data.'],
 OVERDUE:['Recuperar entregables vencidos','Recover overdue deliverables','Acordar con los responsables una fecha y acción de cierre; eliminar obstáculos, no duplicar las tareas existentes.','Agree a closure action and date with each owner; resolve blockers, do not duplicate existing tasks.'],
 OPEN:['Cerrar entregables pendientes','Close outstanding deliverables','Ejecutar los trabajos pendientes según sus responsables y prioridades; verificar el resultado antes de autorizar entrega.','Complete outstanding work by owner and priority; verify the result before delivery authorization.'],
 OWNER:['Asignar responsabilidad de cierre','Assign closure accountability','Corregir los trabajos sin responsable en el tablero. Confirmar una persona que responda por cada entrega.','Correct unassigned work in the board. Confirm an accountable person for each delivery.'],
 DATE:['Acordar fechas de cierre','Agree closure dates','Validar los compromisos de fecha pendientes con el responsable. No modificar fechas de forma automática.','Validate missing date commitments with owners. Do not change dates automatically.'],
 CLOSURE_TRACE:['Recuperar trazabilidad de cierre','Recover closure traceability','Revisar el historial o documento de aceptación de las tareas completadas sin transición registrada; no fabricar fechas.','Review history or acceptance records for completed tasks without a recorded transition; never invent dates.'],
 PROGRESS_PROOF:['Validar finalización registrada','Validate recorded completion','Contrastar las tareas marcadas completas sin avance verificable; confirmar la evidencia de finalización.','Review completed tasks without verifiable progress; confirm closure evidence.'],
 OVERRUN:['Reducir desviaciones de esfuerzo repetibles','Address repeatable effort overruns','Revisar los trabajos cerrados con horas superiores a su estimación. Identificar causa de proceso, acordar contramedida y medir el siguiente trabajo comparable.','Review completed work above its hour estimate. Identify process cause, agree a countermeasure and measure the next comparable work.'],
 LATE_DELIVERY:['Eliminar causas de entrega tardía','Remove late-delivery causes','Revisar causas de las entregas cerradas después de la fecha registrada. Acordar un cambio de proceso y medir el siguiente ciclo comparable.','Review causes of deliveries closed after their recorded deadline. Agree a process change and measure the next comparable cycle.'],
 EXPOSURE:['Proteger valor comprometido','Protect committed value','Atender primero las entregas vencidas; confirmar qué resultado de negocio depende de cada una y acordar una intervención.','Address overdue deliveries first; confirm which business outcome depends on each and agree an intervention.'],
 VALUE_TRACE:['Recuperar evidencia de resultados','Recover outcome evidence','Identificar resultados que figuran cerrados sin fecha de cierre trazable y contrastarlos con la fuente real.','Identify closed outputs without a traceable closure date and check their actual source.'],
 EFFORT_COVERAGE:['Completar evidencia de esfuerzo','Complete effort evidence','Revisar trabajos cerrados sin estimación positiva y horas reales positivas comparables. No registrar cero como ahorro.','Review completed work without comparable positive planned and actual hours. Do not register zero as savings.'],
 REPEATABLE_PRACTICE:['Examinar prácticas replicables','Examine repeatable practices','Contrastar los trabajos cerrados por debajo de su estimación. Validar alcance y calidad antes de replicar una práctica; no atribuir un ahorro causal.','Review work closed below estimate. Validate scope and quality before replicating a practice; do not infer causal savings.'],
 NO_OUTPUT:['Acelerar obtención de resultados','Accelerate output delivery','Aún no consta ningún entregable cerrado. Elegir un primer resultado de valor demostrable y realizarlo en el tablero.','No completed deliverable is recorded. Select an initial demonstrable value outcome and deliver it in the board.'],
 OBJECTIVE:['Clarificar el objetivo empresarial','Clarify business objective','La descripción del proyecto no contiene un objetivo registrado. Contrastar el mandato de proyecto con el sponsor.','No project objective is recorded in its description. Check the project mandate with the sponsor.'],
 BENEFIT_VERIFICATION:['Preparar verificación de valor real','Prepare actual value verification','Vincular el resultado entregado con una medición empresarial de la operación (calidad, productividad, adopción o resultado financiero). El agente no imputará euros ni ROI sin esa fuente.','Link delivered outputs to an actual operating business measure (quality, productivity, adoption or financial result). The agent will not infer euros or ROI without that source.']
};
const findTitle=f=>{let a=labels[f.code];return a?L(a[0],a[1]):f.code};
const findText=f=>{let a=labels[f.code];return a?L(a[2],a[3]):''};
const state=x=>({completed:L('Completada','Completed'),pending:L('Pendiente','Pending'),inProgress:L('En progreso','In progress'),overdue:L('Rezagada','Overdue'),unknown:L('Desconocido','Unknown')})[x]||'—';
const verdict=x=>({BLOCKED:L('NO LISTO PARA ENTREGA','NOT READY FOR DELIVERY'),TRACE_GAP:L('CIERRE REGISTRADO · EVIDENCIA INCOMPLETA','CLOSED IN REGISTER · INCOMPLETE EVIDENCE'),REVIEW_READY:L('LISTO PARA REVISIÓN FORMAL','READY FOR FORMAL REVIEW')})[x]||'—';
function taskList(items){
 let box=el('div','zxa-data'),table=el('table'),h=el('tr');
 for(let s of [L('Tarea / ID','Task / ID'),L('Responsable','Owner'),L('Fecha límite','Due date'),L('Cierre registrado','Recorded closure'),L('Horas est. / real','Est. / actual hours')])h.append(el('th','',s));table.append(h);
 for(const t of items){let tr=el('tr');for(let s of [t.name+' · '+t.id,t.owner||'—',t.deadline||'—',t.closure?.slice(0,10)||'—',n(t.estimate)+' / '+n(t.logged)])tr.append(el('td','',s));table.append(tr)}
 box.append(table);return box
}
function actionBody(s,f){return findText(f)+'\n'+L('Proyecto: ','Project: ')+s.display.projectName+'\n'+L('Hallazgo: ','Finding: ')+f.code+' · '+f.count+'\n'+f.items.map(t=>t.name+' ['+t.id+'] · '+(t.owner||'—')+' · '+(t.deadline||'—')).join('\n')+'\n'+L('Corte de expediente: ','Dossier cut: ')+s.display.asOf}
function copy(s,content){if(!guard(s))return;if(navigator.clipboard?.writeText)navigator.clipboard.writeText(content).then(()=>note(s,L('Copiado.','Copied.'))).catch(()=>copyBox(s,content));else copyBox(s,content)}
function copyBox(s,content){if(!guard(s))return;let a=el('textarea');a.readOnly=true;a.value=content;a.rows=8;s.content.prepend(panel(L('Copiar contenido','Copy content'),a,btn(L('Cerrar copia','Close copy'),()=>a.parentNode.remove())));a.select()}
function handoff(s,f){
 if(!guard(s)||s.busy||s.historical||!s.selected.owned||!s.display||s.display.digest!==s.current.digest)return;
 // Existing task form only; no auto-save, no synthetic task injection.
 const local=localActive(),p=s.selected,g=w.ZackyLicenciasNavegacion;
 if(!local||String(local.id)!==p.id||local.esColaborativo===true||local.clienteIdOrigen&&local.clienteIdOrigen!==p.owner||g.puede?.('kanban')!==true||g.puedeVista?.('board')!==true){note(s,L('Selecciona primero este proyecto propio en el tablero. Puedes copiar el plan ahora.','First select this owned project on the board. You can copy the plan now.'));return}
 const prefix='AI4D · '+f.code+' · ',title=prefix+findTitle(f),detail=actionBody(s,f),form=d.getElementById('createTaskForm'),modal=d.getElementById('createTaskModal'),name=d.getElementById('taskName'),desc=d.getElementById('taskDescription'),assignee=d.getElementById('taskAssignee'),due=d.getElementById('taskDeadline'),button=d.getElementById('newTaskBtn');
 if(!Array.isArray(local.tasks)||local.tasks.some(t=>str(t?.name,250).startsWith(prefix))){note(s,L('Ya hay una intervención con este código; revisa la tarea existente en el tablero.','An intervention with this code already exists; review the existing task on the board.'));return}
 if(!form||!modal||!name||!desc||!assignee||!due||!button||getComputedStyle(modal).display!=='none'||[...form.querySelectorAll('input,textarea,select')].some(e=>e.type==='file'?e.files?.length:e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.tagName==='SELECT'?e.selectedIndex!==0:e.value!==e.defaultValue)){note(s,L('El formulario existente está ocupado. Copia el plan para utilizarlo manualmente.','The existing form is occupied. Copy the plan to use manually.'));return}
 if(!w.confirm(L('¿Preparar una tarea en '+p.name+'? El agente rellenará la descripción. Confirma asignado, fecha y Guardar en el formulario normal.','Prepare a task in '+p.name+'? The agent will fill the description. Confirm owner, due date and Save in the normal form.')))return;
 close(s);
 try{if(!eligible()||localStorage.getItem('authToken')!==s.token||localActive()!==local)return;w.showView?.('board');if(localActive()!==local||!button.isConnected||button.disabled)throw Error('FORM');button.click();if(localActive()!==local||getComputedStyle(modal).display==='none')throw Error('FORM');name.value=title;desc.value=detail;assignee.value=f.singleOwner||'';due.value=plus(today(),f.level==='high'?2:7);name.focus()}catch{w.alert(L('No se pudo abrir el formulario con seguridad. Usa Nueva tarea directamente.','Could not safely open the form. Use New task directly.'))}
}
function finding(s,f){
 const a=add(el('div','zxa-item '+(f.level==='high'?'fail':f.level==='medium'?'unknown':'pass')),row(pill(f.level==='high'?'fail':f.level==='medium'?'unknown':'pass',f.level==='high'?L('Prioritario','Priority'):f.level==='medium'?L('Atención','Review'):L('Oportunidad','Opportunity')),el('h4','',findTitle(f)+(f.count?' · '+f.count:''))),text(findText(f)));
 if(f.items.length){let det=el('details');det.append(el('summary','',L('Ver registros de origen','View source records')+' ('+f.items.length+'/'+f.count+')'),taskList(f.items));a.append(det)}
 const r=row(btn(L('Copiar acción','Copy action'),()=>copy(s,actionBody(s,f))));
 // Existing pending tasks should be corrected rather than recreated.
 if(!s.historical&&s.selected.owned&&!['OPEN','OVERDUE','OWNER','DATE','INCONSISTENT'].includes(f.code))r.append(btn(L('Preparar intervención','Prepare intervention'),()=>handoff(s,f),'zxa-primary'));
 a.append(r);return a
}
function decisionText(s){
 const x=s.decision;if(!x)return L('Sin acta de aprobación registrada.','No recorded acceptance decision.');
 if(x.digest!==s.display.digest)return L('Decisión anterior desactualizada: cambiaron los registros de origen.','Earlier decision is stale: source records changed.');
 return (x.decision==='accepted'?L('Aceptación declarada por ','Acceptance declared by '):L('Entrega retenida por ','Delivery held by '))+x.reviewer+' · '+x.reviewedAt.slice(0,10)+' · '+x.reference
}
async function decide(s,decision,reference){
 if(!guard(s)||s.busy||s.historical||!s.selected.owned||!s.display||s.display.digest!==s.current.digest)return;
 reference=str(reference,300);if(!reference){note(s,L('Indica la referencia del acta o evidencia que tú confirmas.','Enter the reference to the record or evidence you confirm.'));return}
 if(!w.confirm(L('Registrar una declaración humana de decisión, no una certificación independiente. ¿Continuar?','Record a human decision declaration, not independent certification. Continue?')))return;
 s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;busy(s,true);const timer=setTimeout(()=>ctl.abort(),25000);
 try{const x=await req(s,route(s),ctl,{action:'decision',decision,reference,digest:s.display.digest});s.decision=x.decision;note(s,L('Decisión guardada en el expediente del servidor.','Decision saved to server dossier.'));render(s)}catch(e){failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
}
function delivery(s){
 let r=s.display,x=r.delivery,root=el('div'),approved=s.decision?.digest===r.digest&&s.decision.decision==='accepted'&&x.traceReady;
 root.append(add(el('div','zxa-hero'),pill(approved?'pass':x.operationalReady?'unknown':'fail',approved?L('ENTREGA ACEPTADA · ACTA REGISTRADA','DELIVERY ACCEPTED · RECORD SAVED'):verdict(x.verdict)),el('h3','',r.projectName),text(x.operationalReady?x.traceReady?L('Los registros de cierre son coherentes y trazables. El agente ha preparado el informe; la aceptación contractual corresponde a la persona autorizada.','Closure records are consistent and traceable. The agent prepared the report; contractual acceptance belongs to the authorized person.'):L('Las tareas figuran completadas, pero faltan pruebas de trazabilidad. El agente ha preparado el plan para resolverlas.','Tasks are marked complete, but traceability is missing. The agent prepared a plan to resolve it.'):L('El agente encontró impedimentos concretos. Atender las intervenciones antes de autorizar el cierre.','The agent found concrete impediments. Address the interventions before authorizing closure.')),text(decisionText(s))));
 root.append(grid(stat(L('Entrega registrada','Recorded delivery'),x.total?n(x.completed)+' / '+n(x.total):'—',L('Tareas cerradas / total','Closed / total tasks')),stat(L('Bloqueos abiertos','Open impediments'),x.total?n(x.open):'—',L('Tareas no cerradas','Unclosed tasks'),x.open?'fail':'pass'),stat(L('Cierre trazable','Traceable closure'),x.completed?n(x.closureTraced)+' / '+n(x.completed):'—',L('Transiciones de cierre guardadas','Saved closure transitions'),x.closureTraced===x.completed&&x.completed?'pass':'unknown'),stat(L('Referencias de archivos','File references'),x.total?n(x.closedAttachmentRefs):'—',L('En tareas cerradas; contenido no verificado','On closed tasks; content not verified'))));
 let findings=panel(L('Intervenciones que el agente preparó','Interventions prepared by the agent'));if(!x.findings.length)findings.append(text(L('No hay bloqueos operativos en las condiciones consultadas. Revisa el informe y la aceptación.','No operational blocking findings in the queried conditions. Review the report and acceptance.')));else for(let f of x.findings)findings.append(finding(s,f));root.append(findings);
 const checks=panel(L('Verificación automática de la entrega','Automated delivery verification'),
  row(pill(x.operationalReady?'pass':'fail',x.operationalReady?L('Conforme','Pass'):L('Bloqueado','Blocked')),text(L('Estado de todas las tareas y consistencia del avance','All task statuses and progress consistency'))),
  row(pill(x.traceReady?'pass':'unknown',x.traceReady?L('Trazable','Traceable'):L('No verificado','Unverified')),text(L('Historial explícito de cierre y avance','Explicit closure history and progress'))),
  row(pill('unknown',L('Referencia','Reference')),text(L('Los archivos y descripciones existentes se localizan automáticamente. Su nombre no demuestra aceptación ni calidad.','Existing files and descriptions are located automatically. Their names do not prove acceptance or quality.'))),
  row(pill('unknown',L('Decisión humana','Human decision')),text(L('Calidad física, formación, transferencia y aceptación contractual no se acreditan con estados de tareas.','Physical quality, training, handover and contractual acceptance cannot be established from task status.'))));
 if(x.attachmentExamples.length){let det=el('details');det.append(el('summary','',L('Referencias de archivos encontradas','File references found')),...x.attachmentExamples.map(t=>text(t.name+' · '+t.file)));checks.append(det)}root.append(checks);
 if(s.selected.owned&&!s.historical){let ref=inp('text','',300);let review=el('details');review.append(el('summary','',L('Solo si procede: registrar decisión formal de entrega','Only if applicable: record formal delivery decision')),text(L('El análisis ya está hecho. Este paso es opcional; la decisión final requiere una referencia real confirmada por ti.','The analysis is already complete. This optional final decision requires a real reference you confirm.')),field(L('Acta / referencia de aceptación','Minutes / acceptance reference'),ref),row(x.traceReady?btn(L('Registrar aceptación','Record acceptance'),()=>decide(s,'accepted',ref.value),'zxa-primary'):null,btn(L('Registrar retención','Record hold'),()=>decide(s,'held',ref.value))));root.append(panel(L('Decisión de dirección','Leadership decision'),review))}
 return root
}
function analyst(s){
 const r=s.display,x=r.value,root=el('div');
 let summary=x.total===0?L('No hay trabajos registrados: no es posible medir resultados.','No recorded work: outcomes cannot be measured.'):x.completed===0?L('El proyecto todavía no presenta entregables cerrados. El agente ha priorizado el trabajo que protege el valor esperado.','The project has no completed deliverables yet. The agent prioritized work that protects expected value.'):L('Se han examinado resultados operativos reales del registro. Las variaciones de esfuerzo y puntualidad identifican oportunidades concretas; no equivalen a beneficios financieros realizados.','Actual operational records have been examined. Effort and timeliness variances identify concrete opportunities; they are not realized financial benefits.');
 root.append(add(el('div','zxa-hero'),el('h3','',L('Decisiones para proteger y demostrar el valor','Decisions to protect and demonstrate value')),text(r.projectName+' · '+summary),text(r.objective?L('Objetivo/alcance registrado: ','Recorded objective/scope: ')+r.objective:L('Objetivo empresarial no documentado en la descripción del proyecto.','Business objective not documented in project description.'))));
 root.append(grid(stat(L('Resultados cerrados','Closed outputs'),x.total?n(x.completed)+' / '+n(x.total):'—',L('Registro de tareas, no beneficio monetario','Task register, not monetary benefit')),stat(L('Puntualidad observada','Observed timeliness'),pct(x.onTimePct),x.timed?n(x.onTime)+' / '+n(x.timed)+L(' cierres con fechas comparables',' closures with comparable dates'):L('Sin cierre y fecha límite comparables','No comparable closure and due dates'),x.onTimePct==null?'unknown':x.late?'fail':'pass'),stat(L('Variación de esfuerzo real','Recorded effort variance'),x.variance==null?'—':(x.variance>0?'+':'')+n(x.variance)+' h',x.matched?n(x.matched)+L(' tareas cerradas comparables',' matched closed tasks'):L('Sin horas estimadas y reales positivas','No positive planned and actual hours'),x.variance==null?'unknown':x.variance>0?'fail':'pass'),stat(L('Beneficio económico / ROI','Economic benefit / ROI'),L('No medido','Not measured'),L('No existe una medición empresarial acreditada en estas fuentes','No evidenced business outcome in these sources'),'unknown')));
 if(s.result?.previous&&!s.historical){const p=s.result.previous;root.append(panel(L('Evolución desde el expediente anterior','Evolution since previous dossier'),text(p.asOf+' → '+r.asOf+' · '+L('Tareas cerradas registradas: ','Recorded closed tasks: ')+p.completed+' / '+p.total+' → '+x.completed+' / '+x.total+' · '+L('Vencidas: ','Overdue: ')+p.overdue+' → '+r.delivery.overdue),text(L('Comparación descriptiva de cortes: el alcance puede haber cambiado; no se atribuye causalidad.','Descriptive comparison of cuts: scope may have changed; no causal attribution.'))))}
 if(x.matched)root.append(panel(L('Rendimiento del trabajo entregado','Delivered-work performance'),grid(stat(L('Estimación comparable','Comparable estimate'),n(x.estimated)+' h',L('Solo trabajos ya cerrados','Closed work only')),stat(L('Horas reales comparables','Comparable actual hours'),n(x.logged)+' h',L('Mismo conjunto de tareas','Same task cohort')),stat(L('Sobre-esfuerzo observado','Observed overrun'),x.overrunHours==null?'—':n(x.overrunHours)+' h',n(x.overrunCount)+L(' tareas por encima de estimación',' tasks above estimate')),stat(L('Por debajo de estimación','Below estimate'),x.underEstimateHours==null?'—':n(x.underEstimateHours)+' h',n(x.underEstimateCount)+L(' tareas; no implica ahorro causal',' tasks; does not imply causal savings')))));
 const acts=panel(L('Plan de valor e intervención del agente','Agent value and intervention plan'));for(let f of x.findings)acts.append(finding(s,f));root.append(acts);
 if(x.reviews.length)root.append(panel(L('Agenda de seguimiento de resultados','Outcome follow-up schedule'),text(L('Fechas orientativas desde el último cierre registrado, no desde una puesta en operación acreditada.','Indicative dates from last recorded closure, not verified go-live.')),grid(...x.reviews.map(a=>stat(L('Día ','Day ')+a.day,a.date,a.date<=today()?L('Revisión pendiente de medición','Measurement review due'):L('Seguimiento previsto','Planned review'))))));
 else root.append(panel(L('Seguimiento de resultados','Outcome follow-up'),text(L('El agente programará las fechas orientativas de revisión cuando exista cierre completo y trazable.','The agent derives indicative review dates when complete traceable closure exists.'))));
 return root
}
function reportLines(s){
 const r=s.display,x=s.agent===1?r.delivery:r.value,lines=[L('ZACKY Gantt Executive Pro','ZACKY Gantt Executive Pro'),s.agent===1?L('Informe ejecutivo de preparación de entrega','Executive delivery readiness report'):L('Informe ejecutivo de valor e intervención','Executive value and intervention report'),r.projectName+' · '+r.projectId,L('Corte: ','As of: ')+r.asOf+' · '+r.generatedAt,L('Identificador de registros: ','Record identifier: ')+r.digest,''];
 if(s.agent===1)lines.push(verdict(x.verdict),decisionText(s),L('Tareas cerradas: ','Closed tasks: ')+x.completed+'/'+x.total,L('Bloqueos no cerrados: ','Open impediments: ')+x.open,L('Inconsistencias: ','Inconsistencies: ')+x.invalid,L('Vencidas: ','Overdue: ')+x.overdue,L('Cierres trazables: ','Traceable closures: ')+x.closureTraced+'/'+x.completed,L('Referencias de archivos en cerradas: ','File references on closed work: ')+x.closedAttachmentRefs,...x.attachmentExamples.map(t=>t.name+' ['+t.id+'] · '+t.file));
 else lines.push(L('Objetivo/alcance registrado: ','Recorded objective/scope: ')+(r.objective||'—'),L('Resultados cerrados: ','Closed outputs: ')+x.completed+'/'+x.total,L('Puntualidad observada: ','Observed timeliness: ')+pct(x.onTimePct)+' ('+x.onTime+'/'+x.timed+')',L('Tareas con esfuerzo comparable: ','Matched effort tasks: ')+x.matched,L('Estimado / real / variación: ','Estimate / actual / variance: ')+n(x.estimated)+' / '+n(x.logged)+' / '+n(x.variance)+' h',L('Beneficios empresariales / ROI: no medidos.','Business benefits / ROI: not measured.'),...x.reviews.map(v=>L('Revisión orientativa día ','Indicative review day ')+v.day+': '+v.date));
 lines.push('',L('INTERVENCIONES PRIORITARIAS','PRIORITIZED INTERVENTIONS'));for(let f of x.findings)lines.push(findTitle(f)+' · '+f.count+' · '+f.level,actionBody(s,f),'');
 const sources=L(['Registro de tareas: estado, avance, fecha límite y responsable.','Historial de tareas: última transición registrada a completado.','Horas estimadas y registradas: solo trabajos cerrados comparables.','Nombre del archivo adjunto: referencia, no se inspecciona el contenido.','Descripción del proyecto: alcance declarado, no beneficios medidos.'],r.sources);
 const limits=L(['Los registros operativos no demuestran aceptación física, calidad ni adopción real.','La puntualidad compara con la fecha límite registrada actualmente, no con una línea base inmutable.','La desviación de esfuerzo compara horas registradas y estimadas: no es ahorro, coste final ni ROI causal.','Cada hallazgo muestra hasta 12 tareas; los totales incluyen todas las tareas válidas.','Los beneficios posteriores a la entrega y el ROI no están medidos sin evidencia empresarial real.'],r.limits);
 lines.push('',L('FUENTES DEL SERVIDOR','SERVER SOURCES'),...sources,'',L('LÍMITES DE LA EVIDENCIA','EVIDENCE LIMITS'),...limits);return lines
}
function pdf(s){
 if(!guard(s)||!s.display)return;let win=w.open('','_blank');if(!win){note(s,L('Permite ventanas emergentes para abrir el informe.','Allow pop-ups to open the report.'));return}
 try{win.opener=null;let doc=win.document;doc.title=L('ZACKY · Informe ejecutivo','ZACKY · Executive report');let css=doc.createElement('style');css.textContent='body{margin:0;background:#eaf1f7;font:14px/1.5 system-ui;color:#162e46}main{max-width:950px;margin:24px auto;padding:32px;background:#fff;border-top:8px solid #b8944d}h1{font-size:25px}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}button{padding:10px 15px;background:#1e4d76;color:white;border:0;border-radius:6px;cursor:pointer}@media print{body{background:white}main{margin:0;padding:12px;max-width:none}button{display:none}}';doc.head.append(css);let main=doc.createElement('main'),h=doc.createElement('h1'),b=doc.createElement('button'),pre=doc.createElement('pre');h.textContent=L('Informe ejecutivo · ZACKY','Executive report · ZACKY');b.textContent=L('Imprimir / Guardar PDF','Print / Save PDF');b.addEventListener('click',()=>win.print());pre.textContent=reportLines(s).join('\n');main.append(h,b,pre);doc.body.append(main);win.focus()}catch{win.close();note(s,L('No se pudo generar el informe.','Could not generate the report.'))}
}
function historyPanel(s){
 if(!s.selected.owned)return null;
 let select=el('select');select.append(opt('',L('Seleccionar un corte guardado…','Select a saved cut…')),...(s.result?.days||[]).map(d=>opt(d,d)));if(s.historical&&s.display)select.value=s.display.asOf;
 const date=inp('date','');date.max=today();
 return panel(L('Expediente permanente del proyecto','Persistent project dossier'),text(L('Se guarda el último análisis de cada día UTC. Puedes volver a consultar cualquier fecha guardada, sin depender de esta sesión.','The last analysis of each UTC day is saved. You can retrieve any saved date, independent of this session.')),grid(field(L('Últimos 30 cortes','Latest 30 cuts'),select),field(L('Consultar otra fecha','Retrieve another date'),date)),row(btn(L('Consultar expediente','Retrieve dossier'),()=>history(s,date.value||select.value)),btn(L('Volver a análisis actual','Back to current analysis'),()=>analyze(s))));
}
function render(s){if(!guard(s)||!s.result)return;s.content.replaceChildren();if(s.display){s.content.append(row(btn(L('Ver informe ejecutivo · PDF','View executive report · PDF'),()=>pdf(s),'zxa-primary'),pill(s.historical?'unknown':s.selected.owned?'pass':'unknown',s.historical?L('Corte histórico · solo lectura','Historical cut · read only'):s.selected.owned?L('Guardado en servidor','Saved on server'):L('Consulta · colaborativo','Read only · shared'))),s.agent===1?delivery(s):analyst(s))}let p=historyPanel(s);if(p)s.content.append(p)}
const styles=`
#zxa4d{--bg:#101c2d;--panel:#17283c;--soft:#1d334c;--ink:#edf4fc;--sub:#adc0d3;--line:#354d64;--gold:#e5c688;--blue:#85bce9;--green:#73dab4;--red:#ffa3a8;--amber:#f3ce7b;color:var(--ink)!important;background:var(--bg)!important;width:min(1240px,96vw);max-width:96vw;height:min(890px,93dvh);max-height:93dvh;padding:0!important;border:1px solid var(--line)!important;border-radius:16px;box-shadow:0 24px 80px #0007;font:14px/1.48 Inter,"Segoe UI",system-ui,sans-serif;overflow:hidden}
html[data-zacky-theme="light"] #zxa4d{--bg:#eaf1f7;--panel:#fff;--soft:#e6eff8;--ink:#142e48;--sub:#4c657d;--line:#cbd9e6;--gold:#9c742b;--blue:#2166a1;--green:#177255;--red:#a62939;--amber:#85570c;color-scheme:light}
html[data-zacky-theme="dark"] #zxa4d{color-scheme:dark}
#zxa4d::backdrop{background:#071423aa}
#zxa4d *{box-sizing:border-box;min-width:0}
#zxa4d .zxa-shell{display:flex;flex-direction:column;height:100%}
#zxa4d .zxa-head{display:flex;align-items:center;gap:14px;justify-content:space-between;padding:18px 22px;background:linear-gradient(110deg,#102841,#1d4e79);color:#fff;border-bottom:1px solid #e5c68880;flex-wrap:wrap}
#zxa4d .zxa-head h2{color:#fff!important;margin:3px 0;font-size:23px;line-height:1.2}
#zxa4d .zxa-head small{color:#ebd5a5;font-size:11px;letter-spacing:1.3px;font-weight:700}
#zxa4d .zxa-head p{margin:4px 0;color:#d4e3f2}
#zxa4d .zxa-head button{color:white!important;background:#ffffff13!important;border-color:#94a9bb77!important}
#zxa4d .zxa-body{flex:1;overflow:auto;padding:16px 21px 24px}
#zxa4d h3{margin:0 0 11px;color:var(--ink)!important;font-size:16px;font-weight:750}
#zxa4d h4{margin:0 0 5px;color:var(--ink)!important;font-size:14px}
#zxa4d .zxa-sub{color:var(--sub)!important;font-size:12px;margin:6px 0;overflow-wrap:anywhere}
#zxa4d .zxa-row{display:flex;align-items:center;flex-wrap:wrap;gap:9px}
#zxa4d .zxa-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(220px,100%),1fr));gap:10px;align-items:start}
#zxa4d .zxa-panel{padding:16px;background:var(--panel)!important;border:1px solid var(--line);border-radius:11px;margin:12px 0;overflow-wrap:anywhere}
#zxa4d .zxa-btn{line-height:1.4;font-family:inherit;font-weight:650;font-size:12px;color:var(--ink)!important;background:var(--soft)!important;border:1px solid var(--line)!important;border-radius:7px!important;padding:9px 13px!important;cursor:pointer;box-shadow:none!important;text-transform:none!important;letter-spacing:0!important;white-space:normal}
#zxa4d .zxa-btn.zxa-primary{background:linear-gradient(115deg,#dbb878,#efdaa4)!important;color:#162c42!important;border-color:#e5c688!important}
#zxa4d .zxa-btn:hover{filter:brightness(1.09)} #zxa4d .zxa-btn:disabled{opacity:.5;cursor:not-allowed}
#zxa4d :is(button,input,select,textarea):focus-visible{outline:2px solid var(--blue)!important;outline-offset:2px}
#zxa4d .zxa-field{display:flex;flex-direction:column;gap:5px;color:var(--sub)!important;font-size:12px;margin:5px 0;flex:1}
#zxa4d .zxa-field input,#zxa4d .zxa-field select,#zxa4d .zxa-field textarea{width:100%;padding:9px!important;border:1px solid var(--line)!important;border-radius:6px;background:var(--bg)!important;color:var(--ink)!important;font:inherit;min-height:37px;box-shadow:none!important}
#zxa4d .zxa-check{display:flex;align-items:center;gap:7px;font-size:12px;color:var(--sub)!important;margin:8px 0}
#zxa4d .zxa-stat{border:1px solid var(--line);border-radius:9px;padding:12px;background:var(--panel);border-top:3px solid var(--blue)}
#zxa4d .zxa-stat strong{font-size:25px;line-height:1.25;color:var(--ink);display:block;margin:4px 0}
#zxa4d .zxa-stat small{color:var(--sub);font-size:11px;display:block}
#zxa4d .zxa-stat.pass{border-top-color:var(--green)}#zxa4d .zxa-stat.fail{border-top-color:var(--red)}#zxa4d .zxa-stat.unknown{border-top-color:var(--amber)}
#zxa4d .zxa-hero{background:linear-gradient(112deg,#12304d,#225982);color:#fff;padding:19px;border-radius:11px;margin:12px 0;border:1px solid #718fa6}
#zxa4d .zxa-hero h3{color:#fff!important;font-size:23px;margin:4px 0}
#zxa4d .zxa-hero p{color:#e1edf6!important;margin:5px 0}
#zxa4d .zxa-pill{display:inline-block;border:1px solid currentColor;border-radius:6px;font-size:11px;font-weight:750;padding:4px 8px;white-space:normal}
#zxa4d .zxa-pill.pass,#zxa4d .zxa-pill.attained{color:var(--green)}#zxa4d .zxa-pill.fail,#zxa4d .zxa-pill.gap{color:var(--red)}
#zxa4d .zxa-pill.unknown,#zxa4d .zxa-pill.missing,#zxa4d .zxa-pill.stale,#zxa4d .zxa-pill.tracking{color:var(--amber)}
#zxa4d .zxa-hero .zxa-pill.pass{color:#88efc6}#zxa4d .zxa-hero .zxa-pill.fail{color:#ffb6bd}#zxa4d .zxa-hero .zxa-pill.unknown{color:#f7d58d}
#zxa4d .zxa-item{border:1px solid var(--line);border-left:3px solid var(--blue);border-radius:8px;padding:12px;margin:8px 0;background:var(--soft);overflow-wrap:anywhere}
#zxa4d .zxa-item.pass{border-left-color:var(--green)}#zxa4d .zxa-item.fail{border-left-color:var(--red)}#zxa4d .zxa-item.unknown{border-left-color:var(--amber)}
#zxa4d .zxa-between{justify-content:space-between}
#zxa4d .zxa-track{height:9px;background:var(--line);border-radius:6px;overflow:hidden;margin:6px 0}#zxa4d .zxa-fill{height:100%;background:var(--blue);border-radius:6px}
#zxa4d .zxa-notice{margin:9px 0;color:var(--sub)!important;font-size:12px;min-height:19px;overflow-wrap:anywhere}
#zxa4d .zxa-filter{min-width:min(300px,100%);flex:1}
#zxa4d details summary{cursor:pointer;font-size:13px;font-weight:700;color:var(--ink)}
#zxa4d .zxa-data{display:block;width:100%;overflow:auto}
#zxa4d .zxa-data table{border-collapse:collapse;width:100%;font-size:12px;color:var(--ink);background:var(--panel)}
#zxa4d .zxa-data td,#zxa4d .zxa-data th{text-align:left;padding:7px;border-bottom:1px solid var(--line);white-space:normal}
#zxa4d [hidden]{display:none!important}
@media(max-width:600px){#zxa4d{max-width:100vw;width:100vw;max-height:100dvh;height:100dvh;border-radius:0}#zxa4d .zxa-head{padding:12px}#zxa4d .zxa-head h2{font-size:20px}#zxa4d .zxa-body{padding:10px}}
`;
function open(agent){
 if(agent!==1&&agent!==3)return;if(!eligible()){w.alert(L('Acceso Premium no confirmado.','Premium access not confirmed.'));return}
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){w.alert(L('Actualiza el navegador para abrir el agente.','Update your browser to open the agent.'));return}
 if(active)close(active);
 let root=el('dialog'),sheet=el('style');root.id='zxa4d';root.setAttribute('aria-labelledby','zxa-title');sheet.textContent=styles;
 let s={root,sheet,agent,token:localStorage.getItem('authToken'),account:localStorage.getItem('clienteId'),focus:d.activeElement,items:[],selected:null,result:null,busy:false};active=s;d.head.append(sheet);
 let h=el('h2','',agent===1?L('PM IA ÉLITE · Assurance de entrega','PM AI ELITE · Delivery Assurance'):L('ANALISTA IA · Inteligencia de valor','AI ANALYST · Business Value Intelligence'));h.id='zxa-title';
 let header=add(el('div','zxa-head'),add(el('div'),el('small','','ZACKY / 4D AI COMMAND CENTER'),h,el('p','',L('Análisis automático · expediente permanente · acciones ejecutivas','Automatic analysis · persistent dossier · executive actions'))),btn(L('Cerrar ×','Close ×'),()=>close(s)));
 s.select=el('select');s.select.append(opt('',L('Consultando…','Loading…')));s.select.addEventListener('change',()=>{if(!guard(s)||s.busy)return;s.selected=s.items.find(p=>p.id===s.select.value)||null;if(s.selected)void analyze(s);else{s.content.replaceChildren();s.result=null;note(s,L('Selecciona un proyecto.','Select a project.'))}});
 s.refresh=btn(L('Analizar ahora','Analyze now'),()=>{if(s.selected)void analyze(s);else void load(s)},'zxa-primary');s.notice=el('p','zxa-notice');s.notice.setAttribute('role','status');s.notice.setAttribute('aria-live','polite');s.content=el('div');
 root.append(add(el('div','zxa-shell'),header,add(el('div','zxa-body'),row(add(el('div','zxa-filter'),field(L('Proyecto autorizado','Authorized project'),s.select)),s.refresh),s.notice,s.content)));
 d.body.append(root);root.addEventListener('cancel',e=>{e.preventDefault();close(s)});s.storeFn=e=>{if((e.key===null||e.key==='authToken'||e.key==='clienteId')&&!safe(s))close(s)};s.visFn=()=>{if(!safe(s))close(s)};w.addEventListener('storage',s.storeFn);d.addEventListener('visibilitychange',s.visFn);
 try{root.showModal()}catch{close(s);return}void load(s)
}
w.ZackyAI4DR2=Object.freeze({open});w.abrirPMAgent=()=>open(1);w.abrirAnalistaAgent=()=>open(3);
})();
