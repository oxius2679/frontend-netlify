/* AI4D R4 - work products, commitment guard. No startup fetch, no auto credits, no project mutations. */
(function(w,d){
'use strict';
if(w.ZackyAI4DWorkR4)return;
const API='https://mi-sistema-proyectos-backend-4.onrender.com',V='AI4D-R4',MAX_DOC=14000,MAX_FILE=4*1024*1024;
const L=(es,en)=>localStorage.getItem('preferredLanguage')==='en'?en:es,lang=()=>L('es','en'),fmt=v=>typeof v==='number'&&Number.isFinite(v)?new Intl.NumberFormat(L('es-ES','en-GB'),{maximumFractionDigits:2}).format(v)+' h':'—';
const identity=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0?String(v):typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v)&&!['undefined','null','nan'].includes(v.toLowerCase())?v:null;
const eligible=()=>{try{return w.ZackyLicenciasNavegacion?.modo==='nuevo'&&w.ZackyLicenciasNavegacion?.puede?.('centroComandoIA')===true&&!!localStorage.getItem('authToken')&&!!localStorage.getItem('clienteId')}catch{return false}};
const canAI=()=>w.ZackyLicenciasNavegacion?.puede?.('iaAnalytics')===true;
let active=null;
const el=(tag,cls,txt)=>{const a=d.createElement(tag);if(cls)a.className=cls;if(txt!==undefined)a.textContent=String(txt);return a};
const add=(a,...items)=>{a.append(...items.filter(Boolean));return a},row=(...items)=>add(el('div','zxa-row'),...items),grid=(...items)=>add(el('div','zxa-grid'),...items),p=(t,cls='zxa-sub')=>el('p',cls,t),panel=(title,...items)=>add(el('section','zxa-panel'),el('h3','',title),...items),field=(title,a)=>add(el('label','zxa-field'),el('span','',title),a),pill=(s,t)=>el('span','zxa-pill '+s,t),opt=(v,t)=>{const a=el('option','',t);a.value=v;return a},btn=(t,fn,c='')=>{let b=el('button','zxa-btn '+c,t);b.type='button';b.addEventListener('click',fn);return b};
const stat=(title,value,note)=>add(el('div','zxa-stat'),el('small','',title),el('strong','',value),el('small','',note));
const safe=s=>active===s&&s.root?.isConnected&&eligible()&&s.token===localStorage.getItem('authToken')&&s.account===localStorage.getItem('clienteId');
function close(s=active){if(!s||active!==s)return;active=null;s.ctl?.abort();w.removeEventListener('storage',s.storeFn);d.removeEventListener('visibilitychange',s.visFn);s.root.remove();s.sheet.remove();if(s.focus?.isConnected)s.focus.focus()}
function guard(s){if(!safe(s)){close(s);return false}return true}
const localActive=()=>{try{return typeof projects!=='undefined'&&typeof currentProjectIndex!=='undefined'?projects[currentProjectIndex]:null}catch{return null}};
function note(s,t){if(s.root?.isConnected)s.notice.textContent=t}
function route(s,query=''){return '/api/ai4d/dossier/'+encodeURIComponent(s.selected.id)+'?agentVersion=4&agent='+s.agent+query}
async function request(s,path,ctl,{body,form}={}){
 if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 const h={Authorization:'Bearer '+s.token,Accept:'application/json'},options={method:body||form?'POST':'GET',headers:h,cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal};
 if(body){h['Content-Type']='application/json';options.body=JSON.stringify(body)}else if(form)options.body=form;
 const r=await fetch(API+path,options);if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 let x;try{x=await r.json()}catch{throw Error('DATA')}if(!r.ok||x?.success!==true){const e=Error('HTTP');e.status=r.status;e.code=x?.code;throw e}
 if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');return x;
}
function busy(s,value){s.busy=value;s.select.disabled=value;s.refresh.disabled=value;for(const e of s.content.querySelectorAll('button,input,textarea,select'))e.disabled=value||e.dataset.disabled==='true'}
function fail(s,e){if(!safe(s))return;note(s,e.status===401||e.status===403?L('No se pudo confirmar acceso o licencia. No se realizaron cambios.','Access or licence could not be confirmed. No changes were made.'):e.code==='AI_NOT_READY'?L('Servicio de créditos IA no confirmado. Puedes preparar un borrador local sin IA.','AI credit service not confirmed. You can prepare a non-AI draft.'):e.status===409?L('El registro cambió. Actualiza antes de continuar.','The record changed. Refresh before continuing.'):L('No se pudo confirmar el resultado. Si solicitaste IA, revisa el expediente y el saldo antes de repetir: no hay reintento automático.','Result not confirmed. If you requested AI, check the dossier and balance before retrying: no automatic retry.'))}
async function operation(s,fn,{timeout=30000}={}){if(!guard(s)||s.busy)return;s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;busy(s,true);const timer=setTimeout(()=>ctl.abort(),timeout);try{await fn(ctl)}catch(e){if(s.ctl===ctl)fail(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}}
function validResponse(x,s){return x.version===V&&x.projectId===s.selected.id&&x.owned===s.selected.owned&&(!x.owned||x.report?.version===V&&x.report.projectId===s.selected.id&&typeof x.report.digest==='string'&&Array.isArray(x.report.tasks))&&Array.isArray(x.items)}
async function load(s){await operation(s,async ctl=>{
 note(s,L('Localizando proyectos autorizados…','Locating authorized projects…'));const x=await request(s,'/api/user/projects',ctl);if(!Array.isArray(x.projects))throw Error('PROJECT');
 const count=new Map();for(let x1 of x.projects){let id=identity(x1?.id);if(id)count.set(id,(count.get(id)||0)+1)}
 s.projects=x.projects.filter(z=>identity(z?.id)&&count.get(String(z.id))===1&&typeof z.name==='string'&&z.name&&typeof z.clienteIdOrigen==='string'&&typeof z.esColaborativo==='boolean').map(z=>({id:String(z.id),name:z.name,owner:z.clienteIdOrigen,owned:z.esColaborativo===false&&z.clienteIdOrigen===s.account}));
 s.select.replaceChildren(opt('',L('Elegir proyecto…','Select a project…')),...s.projects.map(z=>opt(z.id,z.name+(z.owned?'':L(' · compartido',' · shared')))));
 let cur=localActive();s.selected=s.projects.find(x1=>cur&&String(cur.id)===x1.id)||(s.projects.length===1?s.projects[0]:null);s.select.value=s.selected?.id||'';
 if(!s.selected){note(s,L('Selecciona un proyecto.','Select a project.'));return}await read(s,ctl,true);
})}
async function read(s,ctl,reset=false,page=0,workId=null){
 if(!s.selected)return;
 const x=await request(s,route(s,'&page='+page+(workId?'&workId='+encodeURIComponent(workId):'')),ctl);if(!validResponse(x,s))throw Error('DATA');s.response=x;
 if(reset){s.taskId=x.report?.selected||null;s.document=null;s.file=null;s.request='';s.extra='';s.item=null}
 if(x.item){if(!validItem(x.item,s))throw Error('ITEM');s.item=x.item;}
 if(s.taskId&&!x.report?.tasks.some(t=>t.id===s.taskId)){s.taskId=s.agent===1?x.report?.selected||null:null;s.document=null;s.file=null}
 note(s,x.owned?L('Registro del servidor verificado. Ningún gasto ni acción externa se realiza automáticamente.','Server record verified. No expense or external action takes place automatically.'):L('Expedientes y fuentes privadas reservados al titular del proyecto.','Private work products and sources are reserved for the project owner.'));render(s);
}
function getTask(s){return s.response?.report?.tasks.find(t=>t.id===s.taskId)||null}
function enabledBtn(t,fn,enabled,c=''){const b=btn(t,fn,c);if(!enabled){b.dataset.disabled='true';b.disabled=true}return b}
function taskKind(t){const k={procurement:L('Requisición de compra','Purchase requisition'),comparison:L('Comparativa de proveedores','Supplier comparison'),specification:L('Especificación técnica','Technical specification'),test:L('Protocolo de pruebas','Test protocol'),communication:L('Comunicación ejecutiva','Executive communication'),proposal:L('Propuesta','Proposal'),support:L('Documento de apoyo · ejecución física no automatizable','Support document · physical work not automated'),document:L('Entregable documental','Documentary deliverable'),unknown:L('Solicitud de evidencia necesaria','Evidence request')};return k[t?.kind]||'—'}
async function extract(s,file,origin){
 if(!guard(s)||s.busy||!canAI()||!file||file.size<1||file.size>MAX_FILE){note(s,L('Se requieren permisos IA y un archivo admitido de hasta 4 MB.','AI access and a supported file up to 4 MB are required.'));return}
 if(!w.confirm(L('¿Autorizar la extracción de texto de «','Authorize text extraction from “')+file.name+L('» en el servidor de Zacky? No se consulta IA en este paso.','” on the Zacky server? This step does not query AI.')))return;
 await operation(s,async ctl=>{note(s,L('Extrayendo texto de la fuente…','Extracting source text…'));const fd=new FormData();fd.append('document',file,file.name);
 const result=await request(s,'/api/upload-doc',ctl,{form:fd});if(typeof result.text!=='string'||!result.text.trim())throw Error('DOC');
 if(origin==='task-local'&&file.name!==getTask(s)?.file?.name)throw Error('LINK');
 s.document={name:file.name.slice(0,160),text:result.text.trim().slice(0,MAX_DOC),origin,truncated:!!result.truncado||result.text.length>MAX_DOC};
 s.file=null;note(s,L('Texto extraído. Solo se enviará al modelo si autorizas Generar con IA.','Text extracted. Only sent to the model if you authorize Generate with AI.'));render(s)}, {timeout:45000})
}
function localFile(s){
 try{const t=getTask(s),f=t?.file;if(!s.selected?.owned||!f?.key||!/^task_file_\d+_[A-Za-z0-9_.-]{1,240}$/.test(f.key))throw Error();const raw=localStorage.getItem(f.key);if(!raw||raw.length>MAX_FILE*1.5+2048)throw Error();let x=JSON.parse(raw);
 if(x.info?.key!==f.key||x.info?.name!==f.name||x.info?.uploadDate!==f.uploadDate||x.info?.size!==f.size||x.info?.type!==f.type||f.size>MAX_FILE||typeof x.data!=='string')throw Error();
 const match=x.data.match(/^data:([A-Za-z0-9./+_-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);if(!match||match[1]!==f.type)throw Error();const data=atob(match[2]);if(data.length!==f.size)throw Error();const a=Uint8Array.from(data,c=>c.charCodeAt(0));
 return new File([a],f.name,{type:f.type});
 }catch{return null}
}
function validItem(x,s){return x&&typeof x.id==='string'&&x.agent===s.agent&&typeof x.projectName==='string'&&x.projectId===s.selected?.id&&['draft','reviewed','generating','failed'].includes(x.state)}
function stateLabel(a){return ({draft:L('Borrador para revisar','Draft for review'),reviewed:L('Revisado para uso','Reviewed for use'),generating:L('Preparación registrada','Generation recorded'),failed:L('Resultado no confirmado','Unconfirmed result')})[a]||a}
function metricText(m){return [[L('Presupuesto de horas','Hour budget'),m.budget],[L('Horas registradas','Logged hours'),m.logged],[L('Esfuerzo pendiente base (hipótesis)','Base remaining allowance (assumption)'),m.remaining],[L('Horas adicionales declaradas','Declared extra hours'),m.additionalHours],[L('Proyección condicional','Conditional projection'),m.projected],[L('Margen condicional','Conditional headroom'),m.headroom]].map(([k,v])=>k+': '+fmt(v)).join('\n')}
function exportModel(item){
 const a=item.artifact,lines=[L('ZACKY · Producto de trabajo','ZACKY · Work product'),item.projectName+(item.taskName?' · '+item.taskName:''),new Date(item.generatedAt).toLocaleString(L('es-ES','en-GB')),stateLabel(item.state),L('Documento para uso supervisado; no constituye aceptación contractual, cierre de tarea, orden de compra ni comunicación enviada.','Document for supervised use; not contractual acceptance, task completion, a purchase order or a sent communication.')];
 if(item.method==='ai')lines.push(L('Borrador generado con IA; las referencias requieren verificación humana.','AI-generated draft; references require human verification.'));
 const sections=a.sections.map(x=>({heading:x.heading,body:x.body,sources:x.sources}));
 if(item.metrics)sections.push({heading:L('Datos calculados por Zacky · no son afirmaciones de IA','Zacky calculated evidence · not AI claims'),body:metricText(item.metrics),sources:['H']});
 sections.push({heading:L('Fuentes','Sources'),body:(item.sources||[]).map(x=>x.id+' · '+x.title+(x.truncated?L(' [extracto truncado]',' [truncated extract]'):'')).join('\n')});
 if(a.missing?.length)sections.push({heading:L('Información pendiente','Outstanding information'),body:a.missing.join('\n')});if(a.verification?.length)sections.push({heading:L('Revisión requerida','Review required'),body:a.verification.join('\n')});
 return {title:a.title,lines,sections}
}
function plain(m){return [m.title,...m.lines,...m.sections.flatMap(x=>[x.heading,x.body,(x.sources||[]).length?'['+x.sources.join(', ')+']':''])].filter(Boolean).join('\n\n')}
function copy(s,txt){if(!guard(s))return;const fall=()=>{let a=el('textarea');a.readOnly=true;a.value=txt;a.rows=8;s.content.prepend(a);a.focus();a.select()};if(w.navigator.clipboard?.writeText)w.navigator.clipboard.writeText(txt).catch(fall);else fall()}
function download(s,m){if(!guard(s)||!w.ZackyAI4DDocxR4)return;const data=w.ZackyAI4DDocxR4.make(m),blob=new Blob([data],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='ZACKY_'+m.title.replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,75)+'.docx';d.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function print(s,m){if(!guard(s))return;const popup=w.open('','_blank');if(!popup){copy(s,plain(m));return}try{popup.opener=null;const doc=popup.document;doc.title=m.title;const pre=doc.createElement('pre');pre.style.cssText='white-space:pre-wrap;overflow-wrap:anywhere;font:14px/1.6 system-ui;color:#17283c;margin:28px';pre.textContent=plain(m);doc.body.append(pre);popup.focus();popup.print()}catch{popup.close();copy(s,plain(m))}}
async function produce(s,method,e){
 if(!guard(s)||s.busy||!s.response?.owned)return;
 if(method==='generate'){
  if(e?.isTrusted!==true||!canAI()||!s.response.aiReady)return;
  if(!w.confirm(L('Se enviarán al servicio IA autorizado de Zacky (OpenAI) el nombre y descripción del proyecto, datos de la tarea, la solicitud y el texto documental seleccionado, si existe. Puede consumir los créditos IA de tu licencia. No se enviará ninguna comunicación externa ni se cambiarán las tareas. ¿Generar y guardar un borrador?','Project name and description, task data, request and selected document text, if any, will be sent to Zacky’s authorized AI service (OpenAI). This may consume your licence AI credits. No external message will be sent and tasks will not change. Generate and save a draft?')))return;
 }
 if(typeof crypto?.randomUUID!=='function'){note(s,L('Navegador no compatible.','Browser not compatible.'));return}
 let additional=null;if(s.agent===3&&s.extra!==''){additional=Number(s.extra);if(!Number.isFinite(additional)||additional<0||additional>1000000){note(s,L('Indica horas adicionales válidas o deja el campo sin completar.','Enter valid additional hours or leave the field blank.'));return}}
 const requestId=crypto.randomUUID(),body={action:method,requestId,agent:s.agent,taskId:s.taskId,lang:lang(),reportDigest:s.response.report.digest,...(s.agent===3?{request:s.request||'',additionalHours:additional}:{}),...(s.document?{document:s.document}:{}),...(method==='generate'?{consent:true,creditRequestId:requestId}:{})};
 await operation(s,async ctl=>{note(s,method==='generate'?L('Produciendo el documento con IA. No cierres el agente si puedes evitarlo…','Producing the AI work product. Keep the agent open if possible…'):L('Preparando y guardando el borrador…','Preparing and saving the draft…'));const x=await request(s,route(s),ctl,{body});if(!validItem(x.item,s))throw Error('ITEM');s.item=x.item;await read(s,ctl,false,0,x.item.id);
 note(s,s.item.state==='failed'?L('No se confirmó la respuesta IA. El intento permanece registrado. Comprueba el saldo antes de repetir.','AI response not confirmed. The attempt remains recorded. Check balance before retrying.'):s.item.state==='generating'?L('La generación quedó registrada; consulta el expediente después.','Generation was recorded; check the dossier later.'):L('Producto de trabajo guardado por el servidor, vinculado al proyecto y a la tarea seleccionada.','Work product saved by the server, linked to the project and selected task.'));
 },{timeout:100000})
}
async function review(s,item){if(!guard(s)||s.busy||!w.confirm(L('¿Registrar tu revisión del documento para uso supervisado? No se cerrará la tarea ni se enviará el documento.','Record your review for supervised use? The task will not close and the document will not be sent.')))return;await operation(s,async ctl=>{const x=await request(s,route(s),ctl,{body:{action:'review',requestId:item.id,reportDigest:s.response.report.digest,confirm:true}});if(!validItem(x.item,s))throw Error('ITEM');s.item=x.item;await read(s,ctl,false,0,item.id);note(s,L('Revisión registrada en el expediente.','Review recorded in the dossier.'))})}
function renderItem(s){
 const item=s.item;if(!item)return null;
 const a=item.artifact;if(!a)return panel(L('Expediente de trabajo','Work dossier'),row(pill(item.state==='failed'?'fail':'unknown',stateLabel(item.state)),p(item.taskName||item.projectName)),p(L('No se dispone todavía de un documento confirmado. No reintentar automáticamente.','No confirmed document is available yet. Do not retry automatically.')));
 const model=exportModel(item),stale=item.reportDigest!==s.response.report.digest;
 const content=[row(pill(item.state==='reviewed'?'pass':'unknown',stateLabel(item.state)),pill('unknown',item.method==='ai'?L('Generado con IA','AI generated'):L('Preparado sin IA','Prepared without AI'))),p(item.taskName||item.projectName),stale?p(L('El registro del proyecto cambió desde que se generó este documento. El histórico se conserva; genera otro corte para revisar.','Project records changed after this document was generated. History is preserved; generate a new version for review.'),'zxa-notice'):null,el('h3','',a.title),item.metrics?add(el('div','zxa-item'),el('strong','',L('Evidencia calculada por Zacky','Zacky calculated evidence')),el('div','zxa-r4-text',metricText(item.metrics))):null,...a.sections.map(sec=>add(el('div','zxa-item'),el('strong','',sec.heading),el('div','zxa-r4-text',sec.body),p((sec.sources||[]).map(id=>'['+id+']').join(' ')))),a.missing?.length?add(el('div','zxa-item unknown'),el('strong','',L('Evidencias pendientes','Outstanding evidence')),...a.missing.map(t=>p(t))):null,a.verification?.length?add(el('div','zxa-item'),el('strong','',L('Revisión requerida','Review required')),...a.verification.map(t=>p(t))):null,add(el('div','zxa-item'),el('strong','',L('Fuentes vinculadas','Linked sources')),...(item.sources||[]).map(x=>p('['+x.id+'] '+x.title+(x.truncated?L(' · extracto truncado',' · truncated extract'):'')))),row(enabledBtn(L('Descargar Word','Download Word'),()=>download(s,model),!!w.ZackyAI4DDocxR4,'zxa-primary'),btn(L('Imprimir / PDF','Print / PDF'),()=>print(s,model)),btn(L('Copiar contenido','Copy content'),()=>copy(s,plain(model))),enabledBtn(L('Registrar revisión','Record review'),()=>review(s,item),!stale&&item.state==='draft'&&a.format==='structured'))];
 return panel(L('Producto entregado por el agente','Agent work product'),...content)
}
function render(s){
 if(!guard(s)||!s.response)return;s.content.replaceChildren();
 if(!s.response.owned){s.content.append(panel(L('Acceso al expediente','Dossier access'),p(L('Solo el titular puede producir y recuperar estos documentos.','Only the owner can produce and retrieve these documents.'))));return}
 const r=s.response.report,t=getTask(s),tasks=r.tasks.filter(t=>s.agent===3||t.status!=='completed'),select=el('select');select.append(opt('',s.agent===1?L('Selecciona actividad…','Select activity…'):L('Proyecto completo','Entire project')),...tasks.map(z=>opt(z.id,z.name+(z.overdue?L(' · Rezagada',' · Overdue'):''))));select.value=s.taskId||'';select.addEventListener('change',()=>{s.taskId=select.value||null;s.document=null;s.file=null;render(s)});
 const hero=add(el('div','zxa-hero'),el('h3','',s.agent===1?L('El agente produce el documento, no otra recomendación','The agent produces a work document, not another recommendation'):L('Antes de comprometer alcance, protege las condiciones','Protect terms before committing scope')),p(s.agent===1?L('Selecciona una actividad existente. Se utilizan sus requisitos y fuentes disponibles para preparar un entregable real, guardado en el expediente.','Select an existing activity. Its requirements and available sources are used to prepare a real work product, retained in the dossier.'):L('Revisa una solicitud existente o aporta la propuesta del cliente. El agente prepara condiciones y una contrapropuesta; no compromete a la empresa.','Review an existing request or provide the customer proposal. The agent prepares conditions and a counterproposal; it does not bind the company.')));
 s.content.append(hero,field(s.agent===1?L('Actividad a producir','Activity to produce'):L('Actividad de referencia (opcional)','Reference activity (optional)'),select));
 if(t)s.content.append(panel(s.agent===1?taskKind(t):L('Alcance de referencia','Reference scope'),row(pill(t.overdue?'fail':'unknown',t.overdue?L('Rezagada','Overdue'):t.status),p((t.owner||L('Sin responsable','No owner'))+' · '+(t.due||L('Sin fecha','No date')))),p(t.description||L('No hay requisitos detallados en la descripción de esta actividad. El agente no inventará especificaciones.','No detailed requirements in this activity description. The agent will not invent specifications.'))));
 if(s.agent===3){
  const f=r.financial;const requestField=el('textarea');requestField.rows=3;requestField.maxLength=4000;requestField.placeholder=L('Opcional: pegar la solicitud recibida o condiciones nuevas…','Optional: paste the received request or new conditions…');requestField.value=s.request||'';requestField.addEventListener('input',()=>{s.request=requestField.value});
  const hours=el('input');hours.type='number';hours.min='0';hours.max='1000000';hours.step='0.1';hours.placeholder=L('Solo si están confirmadas','Only if confirmed');hours.value=s.extra||'';hours.addEventListener('input',()=>{s.extra=hours.value});
  s.content.append(panel(L('Contexto de la decisión','Decision context'),grid(stat(L('Presupuesto registrado','Recorded budget'),fmt(f.budget),L('No implica precio de venta','Not a sales price')),stat(L('Horas registradas','Logged hours'),fmt(f.logged),L('Registro del proyecto','Project record')),stat(L('Trabajo pendiente base','Base remaining work'),fmt(f.remaining),L('Hipótesis de planificación','Planning assumption'))),field(L('Solicitud a examinar (si no consta en el proyecto)','Request to review (if not already in project records)'),requestField),field(L('Horas adicionales explícitamente estimadas (opcional)','Explicitly estimated additional hours (optional)'),hours)));
 }
 if(t||s.agent===3){
  const file=el('input');file.type='file';file.accept='.pdf,.docx,.xlsx,.xls,.csv';file.addEventListener('change',()=>{s.file=file.files?.[0]||null;readFile.dataset.disabled=String(!s.file);readFile.disabled=!s.file});const readFile=btn(L('Extraer texto','Extract text'),()=>{if(s.file)void extract(s,s.file,'uploaded')});readFile.disabled=true;readFile.dataset.disabled='true';
  const sourceBox=panel(L('Fuentes documentales · opcional','Documentary sources · optional'),p(L('Utiliza los requisitos guardados. Si hay un archivo relevante, se puede extraer su texto sin gastar créditos IA; después podrás autorizar su uso por el modelo.','Use saved requirements. If a relevant file exists, its text can be extracted without using AI credits; you can then authorize its use by the model.')),t?.file?p(L('Adjunto registrado: ','Recorded attachment: ')+t.file.name):null,t?.file?.key?btn(L('Usar adjunto de esta tarea','Use this task attachment'),()=>{const f=localFile(s);if(!f){note(s,L('El archivo original no está disponible en este navegador o no coincide. Selecciónalo directamente si lo conservas.','Original attachment unavailable on this browser or does not match. Select it directly if available.'));return}void extract(s,f,'task-local')}):null,row(file,readFile),s.document?row(pill('pass',s.document.name),p(s.document.truncated?L('Extracción parcial','Partial extraction'):L('Texto preparado','Text prepared')),btn(L('Retirar fuente','Remove source'),()=>{s.document=null;render(s)})):null);
  s.content.append(sourceBox);
  const allow=!!t||s.agent===3;
  s.content.append(row(enabledBtn(L('Preparar y guardar sin IA','Prepare and save without AI'),e=>produce(s,'draft',e),allow),enabledBtn(L('Generar entregable con IA · créditos de licencia','Generate work product with AI · licence credits'),e=>produce(s,'generate',e),allow&&canAI()&&s.response.aiReady,'zxa-primary')));
  if(!s.response.aiReady||!canAI())s.content.append(p(L('La generación IA no está disponible para esta sesión. El borrador sin IA funciona sin consumir créditos.','AI generation is unavailable for this session. Non-AI draft preparation does not consume credits.')));
 }
 const output=renderItem(s);if(output)s.content.append(output);
 const history=panel(L('Expediente permanente del proyecto','Persistent project work dossier'),p(L('Cada documento conserva su vínculo y revisión en el servidor. No se modifica la tarea original.','Each document retains its link and review in the server. The original task is not modified.')));
 for(const x of s.response.items||[]){const caption=x.artifact?.title||x.taskName||L('Documento','Document');history.append(row(btn(caption,()=>operation(s,ctl=>read(s,ctl,false,s.response.page||0,x.requestId))),pill(x.state==='reviewed'?'pass':x.state==='failed'?'fail':'unknown',stateLabel(x.state)),p(new Date(x.generatedAt).toLocaleString(L('es-ES','en-GB')))))}
 history.append(row(s.response.page>0?btn(L('Más recientes','Newer'),()=>operation(s,ctl=>read(s,ctl,false,s.response.page-1))):null,s.response.hasMore?btn(L('Más antiguos','Older'),()=>operation(s,ctl=>read(s,ctl,false,s.response.page+1))):null,btn(L('Expedientes anteriores R2','Previous R2 dossiers'),()=>{const a=s.agent;close(s);w.ZackyAI4DR2?.open?.(a)})));
 s.content.append(history)
}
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
 if(![1,3].includes(agent)||!eligible()){w.alert(L('Acceso Premium no confirmado.','Premium access not confirmed.'));return}
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){w.alert(L('Actualiza el navegador.','Update your browser.'));return}
 if(active)close(active);
 const root=el('dialog'),sheet=el('style');root.id='zxa4d';sheet.textContent=styles+'\n#zxa4d .zxa-r4-text{white-space:pre-wrap;overflow-wrap:anywhere;line-height:1.55;padding:8px 0;color:var(--ink)}';d.head.append(sheet);
 const s={root,sheet,agent,token:localStorage.getItem('authToken'),account:localStorage.getItem('clienteId'),focus:d.activeElement,selected:null,projects:[],response:null,taskId:null,document:null,item:null,busy:false,request:'',extra:''};active=s;
 const h=el('h2','',agent===1?L('PM IA ÉLITE · Autonomous Project Executor','PM AI ELITE · Autonomous Project Executor'):L('ANALISTA IA · Executive Business Guardian','AI ANALYST · Executive Business Guardian'));h.id='zxa-title';root.setAttribute('aria-labelledby',h.id);
 const header=add(el('div','zxa-head'),add(el('div'),el('small','','ZACKY / 4D AI COMMAND CENTER'),h,p(L('Trabajo documental · fuentes verificables · revisión supervisada','Document work · verifiable sources · supervised review'))),btn(L('Cerrar ×','Close ×'),()=>close(s)));
 s.select=el('select');s.select.append(opt('',L('Consultando…','Loading…')));s.select.addEventListener('change',()=>{if(!guard(s)||s.busy)return;s.selected=s.projects.find(x=>x.id===s.select.value)||null;s.response=null;s.content.replaceChildren();if(s.selected)void operation(s,ctl=>read(s,ctl,true))});
 s.refresh=btn(L('Actualizar registro','Refresh record'),()=>s.selected?operation(s,ctl=>read(s,ctl,false)):load(s),'zxa-primary');s.notice=p('','zxa-notice');s.notice.setAttribute('role','status');s.notice.setAttribute('aria-live','polite');s.content=el('div');
 root.append(add(el('div','zxa-shell'),header,add(el('div','zxa-body'),row(add(el('div','zxa-filter'),field(L('Proyecto autorizado','Authorized project'),s.select)),s.refresh),s.notice,s.content)));
 d.body.append(root);root.addEventListener('cancel',e=>{e.preventDefault();close(s)});s.storeFn=e=>{if((e.key===null||e.key==='authToken'||e.key==='clienteId')&&!safe(s))close(s)};s.visFn=()=>{if(!safe(s))close(s)};w.addEventListener('storage',s.storeFn);d.addEventListener('visibilitychange',s.visFn);
 try{root.showModal()}catch{close(s);return}void load(s)
}
w.ZackyAI4DWorkR4=Object.freeze({open});w.abrirPMAgent=()=>open(1);w.abrirAnalistaAgent=()=>open(3);
})(window,document);
