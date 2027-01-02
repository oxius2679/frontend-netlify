/* Zacky Nexus · mission workspace. Isolated, no startup fetch or writes to project/task data. */
(function(w,d){
'use strict';
if(w.ZackyNexusR5)return;
const API='https://mi-sistema-proyectos-backend-4.onrender.com',V='AI4D-NEXUS-R5',MAX_FILE=4*1024*1024,MAX_DOC=6000;
const L=(es,en)=>localStorage.getItem('preferredLanguage')==='en'?en:es,lang=()=>L('es','en');
const id=v=>typeof v==='number'&&Number.isSafeInteger(v)&&v>0?String(v):typeof v==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v)&&!['undefined','null','nan'].includes(v.toLowerCase())?v:null;
const validUuid=v=>typeof v==='string'&&/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(v);
const eligible=()=>{try{return w.ZackyLicenciasNavegacion?.modo==='nuevo'&&w.ZackyLicenciasNavegacion?.puede?.('centroComandoIA')===true&&!!localStorage.getItem('authToken')&&!!localStorage.getItem('clienteId')}catch{return false}};
const canAI=()=>w.ZackyLicenciasNavegacion?.puede?.('iaAnalytics')===true;
const current=()=>{try{return typeof projects!=='undefined'&&typeof currentProjectIndex!=='undefined'?projects[currentProjectIndex]:null}catch{return null}};
const legacy=w.ZackyAI4DWorkR4;
let active=null;
const el=(tag,cls,t)=>{const a=d.createElement(tag);if(cls)a.className=cls;if(t!==undefined)a.textContent=String(t);return a};
const add=(a,...items)=>{a.append(...items.filter(Boolean));return a},row=(...items)=>add(el('div','nx-row'),...items),panel=(title,...items)=>add(el('section','nx-panel'),el('h3','',title),...items),p=t=>el('p','nx-muted',t),field=(t,a)=>add(el('label','nx-field'),el('span','',t),a),opt=(v,t)=>{let a=el('option','',t);a.value=v;return a},btn=(t,fn,cls='')=>{let b=el('button','nx-btn '+cls,t);b.type='button';b.addEventListener('click',fn);return b},badge=(s,t)=>el('span','nx-badge '+s,t);
const names=()=>({task:L('Entregable de tarea','Task deliverable'),committee:L('Comité de dirección','Steering committee'),handover:L('Paquete de entrega','Handover pack'),communication:L('Comunicación ejecutiva','Executive communication'),test:L('Protocolo de pruebas','Test protocol')});
const states=()=>({running:L('En ejecución','Running'),review:L('Listo para revisar','Ready for review'),blocked:L('Evidencia pendiente','Evidence needed'),accepted:L('Revisado y aceptado','Reviewed & accepted'),failed:L('Resultado no confirmado','Unconfirmed result'),interrupted:L('Interrumpido · sin reintento','Interrupted · no retry')});
const fmt=t=>({running:'blue',review:'gold',blocked:'gold',accepted:'green',failed:'red',interrupted:'red'}[t]||'blue');
const stage=t=>({assigned:L('Misión asignada','Mission assigned'),context_verified:L('Contexto verificado','Context verified'),product_prepared:L('Documento preparado','Document prepared'),review:L('Entregado para revisión','Delivered for review'),blocked:L('Evidencia pendiente','Evidence needed'),accepted:L('Revisión registrada','Review recorded'),failed:L('No confirmado','Unconfirmed')})[t]||t;
const templates=()=>({task:L('@ZackyNexus, produce el entregable de esta actividad utilizando los requisitos disponibles. Si falta evidencia, prepara el material útil que sí puedas entregar y solicita únicamente lo imprescindible.','@ZackyNexus, produce this activity’s deliverable using the available requirements. If evidence is missing, prepare useful material you can deliver and request only what is essential.'),committee:L('@ZackyNexus, prepara el expediente para el comité de dirección: corte verificado, agenda de decisiones y borrador de acta con asuntos concretos del proyecto.','@ZackyNexus, prepare the steering committee pack: verified snapshot, decision agenda and draft minutes with concrete project matters.'),handover:L('@ZackyNexus, prepara el expediente de recepción con los entregables registrados, evidencias pendientes y acta de entrega para revisión.','@ZackyNexus, prepare the acceptance pack using recorded deliverables, outstanding evidence and an acceptance record for review.'),communication:L('@ZackyNexus, redacta una comunicación profesional para el equipo sobre el trabajo seleccionado, con hechos comprobables y próximos pasos. No la envíes.','@ZackyNexus, draft a professional team communication about the selected work, with verifiable facts and next steps. Do not send it.'),test:L('@ZackyNexus, prepara un protocolo de pruebas verificable con criterios, casos y registro de resultados esperados, sin afirmar que se ejecutaron pruebas.','@ZackyNexus, prepare a verifiable test protocol with criteria, cases and expected result records, without claiming tests were executed.')});
const safe=s=>active===s&&s.root?.isConnected&&eligible()&&s.token===localStorage.getItem('authToken')&&s.account===localStorage.getItem('clienteId');
function close(s=active){if(!s||active!==s)return;active=null;clearTimeout(s.poll);s.ctl?.abort();w.removeEventListener('storage',s.storeFn);d.removeEventListener('visibilitychange',s.visFn);s.root.remove();s.sheet.remove();if(s.focus?.isConnected)s.focus.focus()}
function guard(s){if(!safe(s)){close(s);return false}return true}
const note=(s,t)=>{if(s.root?.isConnected)s.notice.textContent=t};
function unlock(s){s.busy=false;for(const b of s.root.querySelectorAll('[data-nx-lock]'))b.disabled=b.dataset.nxDisabled==='true'}
function lockable(b,disabled=false){b.dataset.nxLock='1';b.dataset.nxDisabled=String(disabled);b.disabled=disabled;return b}
function lock(s){s.busy=true;for(const b of s.root.querySelectorAll('[data-nx-lock]'))b.disabled=true}
async function request(s,path,ctl,body){
 if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 const h={Authorization:'Bearer '+s.token,Accept:'application/json'},options={method:body?'POST':'GET',headers:h,cache:'no-store',credentials:'omit',redirect:'error',signal:ctl.signal};
 if(body instanceof FormData){options.body=body}else if(body){h['Content-Type']='application/json';options.body=JSON.stringify(body)}
 const r=await fetch(API+path,options);if(!guard(s)||s.ctl!==ctl)throw Error('SESSION');
 let x;try{x=await r.json()}catch{throw Error('DATA')}if(!r.ok||x?.success!==true){const e=Error('HTTP');e.status=r.status;throw e}return x;
}
function route(s,q=''){return '/api/ai4d/nexus/'+encodeURIComponent(s.selected.id)+q}
function error(s,e){if(!safe(s))return;note(s,e.status===401||e.status===403?L('Acceso no confirmado. El propietario debe habilitar Nexus para el equipo; los espectadores no tienen acceso.','Access not confirmed. The owner must enable Nexus for the team; viewers cannot access it.'):e.status===409?L('El registro cambió o la misión ya existe. Actualiza el expediente antes de actuar.','The record changed or mission already exists. Refresh before acting.'):e.status===429?L('Nexus está ocupado. No se ha iniciado otra generación; revisa el expediente antes de repetir.','Nexus is busy. No other generation was started; review the dossier before retrying.'):L('No se pudo confirmar la operación. Actualiza el registro antes de volver a asignar. No se reintenta IA automáticamente.','Operation not confirmed. Refresh before assigning again. AI is never retried automatically.'))}
async function op(s,fn,{poll=false}={}){
 if(!guard(s)||s.busy)return;clearTimeout(s.poll);s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;lock(s);
 const timer=setTimeout(()=>ctl.abort(),25000);try{await fn(ctl)}catch(e){if(s.ctl===ctl)error(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl){unlock(s);if(s.item?.state==='running')schedule(s)}}
}
function validResponse(x,s){return x.version===V&&x.projectId===s.selected.id&&typeof x.own==='boolean'&&typeof x.enabled==='boolean'&&typeof x.team==='boolean'&&typeof x.reportDigest==='string'&&Array.isArray(x.tasks)&&Array.isArray(x.items)}
function checkItem(x){return x&&validUuid(x.id)&&typeof x.mission==='string'&&typeof x.state==='string'&&Array.isArray(x.events)&&Array.isArray(x.sources)}
function schedule(s){clearTimeout(s.poll);if(!guard(s)||!s.item||s.item.state!=='running'||s.polls>=25)return;s.poll=setTimeout(()=>{if(!guard(s)||s.item?.state!=='running')return;s.polls++;void op(s,ctl=>read(s,ctl,s.page,s.item.id),{poll:true})},12000)}
async function load(s){await op(s,async ctl=>{
 note(s,L('Consultando proyectos autorizados…','Loading authorized projects…'));const x=await request(s,'/api/user/projects',ctl);if(!Array.isArray(x.projects))throw Error('PROJECT');
 const count=new Map();for(const t of x.projects){let k=id(t?.id);if(k)count.set(k,(count.get(k)||0)+1)}
 s.projects=x.projects.filter(z=>id(z?.id)&&count.get(String(z.id))===1&&typeof z.name==='string'&&typeof z.clienteIdOrigen==='string'&&typeof z.esColaborativo==='boolean').map(z=>({id:String(z.id),name:z.name,owned:!z.esColaborativo&&z.clienteIdOrigen===s.account}));
 s.select.replaceChildren(opt('',L('Elegir proyecto…','Select a project…')),...s.projects.map(z=>opt(z.id,z.name+(z.owned?'':L(' · compartido',' · shared')))));
 const cur=current();s.selected=s.projects.find(x=>s.initial?.pid===x.id)||s.projects.find(x=>cur&&String(cur.id)===x.id)||(s.projects.length===1?s.projects[0]:null);s.select.value=s.selected?.id||'';
 if(!s.selected){note(s,L('Selecciona el proyecto de la misión.','Select the project for the mission.'));return}await read(s,ctl,0,null,true);
})}
async function read(s,ctl,page=0,itemId=null,reset=false){
 if(!s.selected)return;const x=await request(s,route(s,'?page='+page+(itemId?'&id='+encodeURIComponent(itemId):'')),ctl);if(!validResponse(x,s))throw Error('DATA');
 s.data=x;s.page=x.page||0;
 if(reset){s.item=null;s.taskId=s.initial?.pid===s.selected.id&&x.tasks.some(t=>t.id===s.initial.taskId)?s.initial.taskId:null;s.kind=s.taskId?'task':'committee';s.mission=templates()[s.kind];s.visibility=x.own?'private':'team';s.memory=false;s.document=null;s.file=null;s.initial=null;s.polls=0}
 if(x.item){if(!checkItem(x.item))throw Error('ITEM');s.item=x.item}
 if(s.taskId&&!x.tasks.some(t=>t.id===s.taskId)){s.taskId=null;s.document=null;s.file=null}
 if(!x.team)s.visibility='private';else if(!x.own)s.visibility='team';
 note(s,x.enabled?L('Registro del servidor verificado · acciones de proyecto protegidas.','Server record verified · project actions protected.'):L('Nexus está pausado para este proyecto. Los expedientes permanecen disponibles para el titular.','Nexus is paused for this project. Dossiers remain available to the owner.'));
 render(s);
}
function download(s,item){
 if(!guard(s)||!item.artifact||!w.ZackyAI4DDocxR4)return;
 const a=item.artifact,m={title:a.title,lines:['ZACKY NEXUS · '+item.projectName,new Date(item.createdAt).toLocaleString(),states()[item.state]||item.state,L('Documento supervisado; no implica cierre, firma o envío.','Supervised document; no closure, signature or dispatch.')],sections:[...a.sections,{heading:L('Fuentes','Sources'),body:item.sources.map(x=>x.id+' · '+x.title).join('\n')},{heading:L('Evidencias pendientes','Outstanding evidence'),body:(a.missing||[]).join('\n')},{heading:L('Verificación','Verification'),body:(a.verification||[]).join('\n')}]};
 const blob=new Blob([w.ZackyAI4DDocxR4.make(m)],{type:'application/vnd.openxmlformats-officedocument.wordprocessingml.document'}),url=URL.createObjectURL(blob),link=el('a');link.href=url;link.download='ZACKY_NEXUS_'+a.title.replace(/[^\p{L}\p{N}_ -]/gu,'').slice(0,70)+'.docx';d.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),2000)
}
function localFile(s,t){
 try{const f=t?.file;if(!f?.key||!/^task_file_\d+_[A-Za-z0-9_.-]{1,240}$/.test(f.key))throw Error();const raw=localStorage.getItem(f.key);if(!raw||raw.length>MAX_FILE*1.5+2048)throw Error();const x=JSON.parse(raw);
 if(x.info?.key!==f.key||x.info?.name!==f.name||x.info?.uploadDate!==f.uploadDate||x.info?.size!==f.size||x.info?.type!==f.type||f.size>MAX_FILE||typeof x.data!=='string')throw Error();
 const match=x.data.match(/^data:([A-Za-z0-9./+_-]+);base64,([A-Za-z0-9+/=\r\n]+)$/);if(!match||match[1]!==f.type)throw Error();const bytes=atob(match[2]);if(bytes.length!==f.size)throw Error();return new File([Uint8Array.from(bytes,c=>c.charCodeAt(0))],f.name,{type:f.type});
 }catch{return null}
}
async function extract(s,file,origin){
 if(!guard(s)||s.busy||!canAI()||!file||file.size<1||file.size>MAX_FILE){note(s,L('Archivo admitido de hasta 4 MB y permisos IA requeridos.','Supported file up to 4 MB and AI licence required.'));return}
 if(!w.confirm(L('¿Autorizar la extracción de texto de «','Authorize text extraction from “')+file.name+L('» en el servidor de Zacky? No se consulta IA en este paso.','” on the Zacky server? This step does not query AI.')))return;
 await op(s,async ctl=>{const fd=new FormData();fd.append('document',file,file.name);const result=await request(s,'/api/upload-doc',ctl,fd);if(typeof result.text!=='string'||!result.text.trim())throw Error('DOC');
 let text=result.text.trim().slice(0,MAX_DOC);const enc=new TextEncoder();while(enc.encode(text).length>18000)text=text.slice(0,-100);
 s.document={name:file.name.slice(0,160),text,origin,truncated:!!result.truncado||text.length<result.text.trim().length};s.file=null;render(s);note(s,L('Extracto preparado; se utilizará únicamente en una misión IA autorizada.','Extract prepared; it will be used only in an authorized AI mission.'))})
}
const assignmentData=(s,method)=>({action:'assign',method,kind:s.kind,taskId:s.taskId||null,mission:s.mission.trim(),lang:lang(),visibility:s.visibility,useMemory:method==='ai'&&s.memory,consent:method==='ai',reportDigest:s.data.reportDigest,...(method==='ai'&&s.document?{document:s.document}:{})});
function cancelAI(s){s.approval=null;s.consentBox?.replaceChildren()}
function creditMessage(c){
 const states={ready:L('IA y saldo verificados','AI and balance verified'),blocked:L('IA bloqueada por protección del presupuesto o conciliación pendiente. No se realizará otra generación.','AI blocked by budget protection or pending reconciliation. No new generation will be submitted.'),exhausted:L('No hay créditos disponibles.','No credits available.'),license:L('La licencia actual no autoriza este servicio de IA.','The current licence does not authorize this AI service.'),unavailable:L('No se pudo verificar el servicio de IA. No se realizará otra generación.','AI service could not be verified. No new generation will be submitted.')};
 let msg=states[c?.state]||states.unavailable;
 if(c?.state==='blocked'){const reasons={prior_period:L('Motivo: existe consumo de un periodo anterior pendiente de conciliación.','Reason: prior-period usage pending reconciliation.'),budget_limit:L('Motivo: bloqueo de protección del límite global.','Reason: global limit protection is blocked.'),both:L('Motivo: conciliación anterior y protección del límite global activadas.','Reason: prior-period reconciliation and global limit protection both active.')};if(reasons[c.reason])msg+=' · '+reasons[c.reason]}
 if(Number.isSafeInteger(c?.available)&&Number.isSafeInteger(c?.reserved))msg+=' · '+L('Disponible: ','Available: ')+c.available+' · '+L('Reservado: ','Reserved: ')+c.reserved;
 if(c?.attempt){const descriptions={not_reserved:L('Misión consultada: sin reserva registrada.','Selected mission: no reservation recorded.'),reserved:L('Misión consultada: reserva pendiente de conciliación. No repetir sin verificar el consumo.','Selected mission: reservation pending reconciliation. Do not retry without checking usage.'),settled:L('Misión consultada: consumo liquidado.','Selected mission: usage settled.'),unknown:L('Misión consultada: reserva no verificable.','Selected mission: reservation unconfirmed.')};msg+=' · '+(descriptions[c.attempt.state]||descriptions.unknown)}
 return msg;
}
async function verifyCredits(s,draft=null){
 cancelAI(s);await op(s,async ctl=>{
  note(s,L('Verificando IA y saldo sin consumo…','Checking AI and balance without spending…'));
  const item=s.item?.method==='ai'?s.item.id:null;
  const x=await request(s,route(s,'?credits=1&page='+s.page+(item?'&id='+encodeURIComponent(item):'')),ctl);
  if(!validResponse(x,s)||!x.creditStatus)throw Error('DATA');
  note(s,creditMessage(x.creditStatus));
  if(draft&&x.creditStatus.state==='ready'&&x.reportDigest===s.data.reportDigest&&JSON.stringify(draft)===JSON.stringify(assignmentData(s,'ai')))showAIConsent(s,draft);
 });
}
function showAIConsent(s,body){
 cancelAI(s);const box=s.consentBox;if(!box?.isConnected)return;
 const approval={project:s.selected.id,signature:JSON.stringify(body)};s.approval=approval;
 const confirmButton=lockable(btn(L('Confirmar y delegar con IA','Confirm and delegate with AI'),()=>assign(s,'ai',approval),'nx-primary'));
 const cancelButton=btn(L('Cancelar autorización','Cancel authorization'),()=>{cancelAI(s);s.aiButton?.focus()});
 box.append(add(el('div','nx-section nx-missing'),el('strong','',L('Autorizar uso de IA y créditos','Authorize AI and credits')),p(L('¿Delegar esta misión con IA? Se enviarán al proveedor de IA existente de Zacky la instrucción y los datos del proyecto/actividad (hasta 60 actividades para alcance de proyecto), y hasta 3 entregables revisados si activaste memoria. Si aportaste un extracto documental, se incluye su texto limitado como fuente. No se incluyen archivos originales. Se utiliza el saldo de créditos de tu licencia, sin reintento automático.','Delegate this mission using AI? The instruction and project/activity data (up to 60 activities for project scope), plus up to 3 reviewed work products if memory is enabled, will be sent to Zacky’s existing AI provider. If you provided a document extract, its limited text is included as a source. Original files are not included. Your licence credit balance will be used; no automatic retry.')),row(confirmButton,cancelButton)));
 confirmButton.focus();
}
async function assign(s,method,approval=null){
 if(!guard(s)||s.busy||!s.data?.enabled||!s.mission.trim()||s.mission.trim().length<5||['task','test'].includes(s.kind)&&!s.taskId)return;
 const draft=assignmentData(s,method);
 if(method==='ai'){
  if(!s.data.aiReady||!canAI()){cancelAI(s);return}
  if(!approval){await verifyCredits(s,draft);return}
  if(approval!==s.approval||!s.consentBox?.isConnected||approval.project!==s.selected.id||approval.signature!==JSON.stringify(draft)){cancelAI(s);note(s,L('La misión cambió. Revisa y autoriza de nuevo antes de usar IA.','The mission changed. Review and authorize again before using AI.'));return}
 }
 cancelAI(s);
 if(typeof w.crypto?.randomUUID!=='function'){note(s,L('El navegador no admite asignación segura.','Browser does not support secure assignment.'));return}
 const body={...draft,requestId:w.crypto.randomUUID()};
 await op(s,async ctl=>{s.polls=0;note(s,L('Registrando la misión…','Registering mission…'));const x=await request(s,route(s),ctl,body);if(!checkItem(x.item))throw Error('ITEM');s.item=x.item;await read(s,ctl,0,s.item.id);note(s,s.item.state==='running'?L('Misión guardada. Nexus ejecuta en segundo plano; puedes cerrar esta ventana.','Mission saved. Nexus runs in the background; you can close this window.'):L('Resultado guardado en el expediente del proyecto.','Result saved in the project dossier.'))})
}
async function accept(s,item){
 if(!guard(s)||s.busy||!w.confirm(L('¿Registrar la aceptación de este documento para uso supervisado? No implica cerrar tareas, certificar entrega, firmar o enviar.','Record acceptance of this document for supervised use? This does not close tasks, certify delivery, sign or send.')))return;
 await op(s,async ctl=>{const x=await request(s,route(s),ctl,{action:'accept',requestId:item.id,sourceDigest:item.sourceDigest,reportDigest:s.data.reportDigest,confirm:true});if(!checkItem(x.item))throw Error('ITEM');s.item=x.item;await read(s,ctl,s.page,item.id)})
}
async function settings(s,enabled,team){
 if(!guard(s)||s.busy||!s.data?.own)return;
 if(!w.confirm(team&&!s.data.team?L('¿Habilitar colaboración? Solo editores y administradores del proyecto con licencia podrán utilizar Nexus y ver las misiones marcadas como compartidas. Los expedientes privados siguen siendo privados.','Enable collaboration? Only licensed project editors and administrators may use Nexus and see missions marked shared. Private dossiers stay private.'):L('¿Guardar la configuración de Nexus para este proyecto? No se cambian permisos de Zacky.','Save Nexus settings for this project? Zacky permissions are not changed.')))return;
 await op(s,async ctl=>{await request(s,route(s),ctl,{action:'settings',enabled,team,confirm:true});await read(s,ctl,s.page,s.item?.id||null)})
}
function renderItem(s){
 const item=s.item;if(!item)return null;
 const a=item.artifact,stale=item.reportDigest!==s.data.reportDigest;
 const panel1=panel(L('Entrega de la misión','Mission delivery'),row(badge(fmt(item.state),states()[item.state]||item.state),badge('blue',item.method==='ai'?L('IA · créditos de licencia','AI · licence credits'):L('Sin IA','Without AI')),badge('blue',item.visibility==='team'?L('Compartido','Shared'):L('Privado','Private'))),el('h4','',a?.title||names()[item.kind]||item.kind),p(item.mission),row(...item.events.map(e=>badge('blue',stage(e.stage)))),item.usage?.totalTokens!=null?p(L('Tokens registrados: ','Recorded tokens: ')+item.usage.totalTokens):null,stale?p(L('Corte histórico: los datos actuales han cambiado. Se conserva el documento original, sin alterar el proyecto.','Historical snapshot: current data changed. Original document retained; project unchanged.')):null);
 if(!a){const errors={CREDITS_EXHAUSTED:L('Créditos agotados.','Credits exhausted.'),GLOBAL_LIMIT:L('Protección del presupuesto IA activada.','AI budget protection active.'),PENDING_PREVIOUS_PERIOD:L('Consumo anterior pendiente de conciliación.','Prior usage pending reconciliation.'),FEATURE_NOT_ALLOWED:L('Prestación IA no incluida en la licencia.','AI feature not included in licence.'),PLAN_NOT_ALLOWED:L('Licencia no disponible.','Licence unavailable.'),ACCESS_CHANGED:L('El acceso o los datos cambiaron antes de ejecutar.','Access or data changed before execution.')};if(errors[item.error])panel1.append(p(errors[item.error]));panel1.append(p(item.state==='running'?L('Trabajo en segundo plano. Puedes volver más tarde.','Working in background. You can return later.'):L('Resultado no confirmado. No repetir automáticamente ni asumir que no se consumieron créditos.','Result unconfirmed. Do not automatically retry or presume no credits were used.')));return panel1}
 for(const sec of a.sections||[])panel1.append(add(el('div','nx-section'),el('strong','',sec.heading),el('div','nx-text',sec.body),p((sec.sources||[]).map(x=>'['+x+']').join(' '))));
 if(a.missing?.length)panel1.append(add(el('div','nx-section nx-missing'),el('strong','',L('Evidencia pendiente','Outstanding evidence')),...a.missing.map(t=>p(t))));
 if(a.verification?.length)panel1.append(add(el('div','nx-section'),el('strong','',L('Verificación antes de utilizar','Verification before use')),...a.verification.map(t=>p(t))));
 panel1.append(add(el('div','nx-section'),el('strong','',L('Fuentes del expediente','Dossier sources')),...item.sources.map(t=>p('['+t.id+'] '+t.title))));
 panel1.append(row(lockable(btn(L('Descargar Word','Download Word'),()=>download(s,item),'nx-primary'),!w.ZackyAI4DDocxR4||a.format!=='structured'),lockable(btn(L('Aceptar documento para uso','Accept document for use'),()=>accept(s,item)),stale||item.state!=='review'||(!s.data.own&&item.actor!==s.data.actor)||!s.data.enabled)));
 return panel1;
}
function render(s){
 if(!guard(s)||!s.data)return;cancelAI(s);s.content.replaceChildren();const x=s.data,task=x.tasks.find(t=>t.id===s.taskId);
 const hero=add(el('div','nx-hero'),add(el('div'),el('span','nx-kicker','AUTONOMOUS DIGITAL WORKFORCE'),el('h3','','ZACKY NEXUS AGENT'),p(L('Delega un trabajo. Nexus recupera el contexto, produce el entregable y conserva la misión.','Delegate a job. Nexus retrieves context, produces the work product and retains the mission.'))),badge(x.enabled?'green':'red',x.enabled?L('Disponible','Available'):L('Pausado','Paused')));
 s.content.append(hero);
 const list=x.items||[],stats=add(el('div','nx-stats'),...[[L('Misiones en esta página','Missions on this page'),list.length],[L('En ejecución','Running'),list.filter(t=>t.state==='running').length],[L('Para revisión','For review'),list.filter(t=>t.state==='review').length],[L('Aceptadas','Accepted'),list.filter(t=>t.state==='accepted').length]].map(([t,n])=>add(el('div','nx-stat'),p(t),el('strong','',n))));
 s.content.append(stats);
 const taskSelect=lockable(el('select'),!x.enabled);taskSelect.append(opt('',L('Proyecto completo','Entire project')),...x.tasks.map(t=>opt(t.id,t.name+(t.overdue?L(' · Rezagada',' · Overdue'):''))));taskSelect.value=s.taskId||'';taskSelect.addEventListener('change',()=>{s.taskId=taskSelect.value||null;s.document=null;s.file=null;if(!s.taskId&&['task','test'].includes(s.kind)){s.kind='committee';s.mission=templates().committee}render(s)});
 const kind=lockable(el('select'),!x.enabled);kind.append(...Object.entries(names()).map(([k,t])=>opt(k,t)));kind.value=s.kind;kind.addEventListener('change',()=>{s.kind=kind.value;s.mission=templates()[s.kind];render(s)});
 const mission=lockable(el('textarea'),!x.enabled);mission.rows=4;mission.maxLength=2500;mission.value=s.mission;mission.placeholder='@ZackyNexus…';mission.addEventListener('input',()=>{s.mission=mission.value;cancelAI(s);const invalid=s.mission.trim().length<5||['task','test'].includes(s.kind)&&!s.taskId;s.localButton.disabled=invalid||!x.enabled;s.aiButton.disabled=invalid||!x.enabled||!x.aiReady||!canAI();s.localButton.dataset.nxDisabled=String(s.localButton.disabled);s.aiButton.dataset.nxDisabled=String(s.aiButton.disabled)});
 const visibility=lockable(el('select'),!x.enabled||!x.team||!x.own);visibility.append(...(x.own?[opt('private',L('Privada · solo titular','Private · owner only'))]:[]),...(x.team?[opt('team',L('Compartida · equipo autorizado','Shared · authorized team'))]:[]));visibility.value=s.visibility;visibility.addEventListener('change',()=>{s.visibility=visibility.value;cancelAI(s)});
 const memory=lockable(el('input'),!x.enabled);memory.type='checkbox';memory.checked=s.memory;memory.addEventListener('change',()=>{s.memory=memory.checked;cancelAI(s)});
 const invalid=!x.enabled||s.mission.trim().length<5||['task','test'].includes(s.kind)&&!s.taskId;
 s.localButton=lockable(btn(L('Preparar y guardar sin IA','Prepare and save without AI'),()=>assign(s,'local')),invalid);
 s.aiButton=lockable(btn(L('Delegar a @ZackyNexus con IA','Delegate to @ZackyNexus with AI'),()=>assign(s,'ai'),'nx-primary'),invalid||!x.aiReady||!canAI());
 s.consentBox=el('div');s.consentBox.setAttribute('aria-live','polite');
 s.content.append(panel(L('Asignar una misión','Assign a mission'),row(field(L('Tipo de trabajo','Work type'),kind),field(L('Actividad vinculada','Linked activity'),taskSelect)),task?p(L('Responsable humano: ','Human owner: ')+(task.owner||'—')+' · '+L('Fecha límite: ','Due: ')+(task.due||'—')+' · '+(task.progress==null?'—':task.progress+'%')):null,field(L('Instrucción de trabajo','Work instruction'),mission),field(L('Visibilidad','Visibility'),visibility),add(el('label','nx-check'),memory,el('span','',L('IA: utilizar hasta 3 documentos aceptados del mismo proyecto como memoria.','AI: use up to 3 accepted products in this project as memory.'))),row(s.aiButton,s.localButton,lockable(btn(L('Comprobar IA y créditos','Check AI and credits'),()=>verifyCredits(s)),!canAI())),s.consentBox,p(L('Sin IA se prepara un expediente de plantilla con datos del servidor; la instrucción libre requiere IA. No se modifican tareas, fechas, presupuesto ni destinatarios.','Without AI a template-based dossier uses server data; free-form instructions require AI. Tasks, dates, budgets and recipients are not modified.'))));
 // Existing upload endpoint; no document is extracted or transmitted without confirmation.
 const file=lockable(el('input'),!x.enabled||!canAI());file.type='file';file.accept='.pdf,.docx,.xlsx,.xls,.csv';
 const extractButton=lockable(btn(L('Extraer texto','Extract text'),()=>{if(s.file)void extract(s,s.file,'uploaded')}),!s.file||!x.enabled||!canAI());
 file.addEventListener('change',()=>{s.file=file.files?.[0]||null;extractButton.disabled=!s.file;extractButton.dataset.nxDisabled=String(!s.file)});
 s.content.append(panel(L('Fuente documental opcional','Optional documentary source'),p(L('Nexus usa los datos ya registrados. Si la actividad tiene un archivo en este navegador, puedes incorporar su texto sin rellenar requisitos; se enviará al modelo solo al autorizar la misión IA.','Nexus uses existing records. If the activity has a file in this browser, you can include its text without entering requirements; it is sent to the model only when authorizing the AI mission.')),task?.file?row(p(L('Adjunto registrado: ','Recorded attachment: ')+task.file.name),task.file.key?lockable(btn(L('Usar adjunto de la tarea','Use task attachment'),()=>{const f=localFile(s,task);if(!f){note(s,L('El archivo original no está disponible en este navegador. Selecciónalo si lo conservas.','Original file unavailable in this browser. Select it if you have it.'));return}void extract(s,f,'task-local')}),!x.enabled||!canAI()):null):null,row(file,extractButton),s.document?row(badge('green',s.document.name),p(s.document.truncated?L('Extracto parcial','Partial extract'):L('Texto preparado','Text prepared')),lockable(btn(L('Retirar fuente','Remove source'),()=>{s.document=null;render(s)}))):null));
 const output=renderItem(s);if(output)s.content.append(output);
 const history=panel(L('Expediente permanente · misiones','Persistent dossier · missions'),p(L('Selecciona una misión para recuperar el mismo resultado del servidor.','Select a mission to retrieve the same result from the server.')));
 if(!list.length)history.append(p(L('Todavía no hay misiones visibles.','No visible missions yet.')));
 for(const t of list)history.append(add(el('div','nx-history'),add(el('div','nx-history-desc'),el('strong','',t.title||t.taskName||names()[t.kind]||t.kind),p(new Date(t.createdAt).toLocaleString()+' · '+(t.actor===x.actor?L('Tú','You'):L('Equipo autorizado','Authorized team'))+' · '+(t.visibility==='team'?L('Compartido','Shared'):L('Privado','Private')))),badge(fmt(t.state),states()[t.state]||t.state),lockable(btn(L('Abrir','Open'),()=>{s.polls=0;void op(s,ctl=>read(s,ctl,s.page,t.id))}))));
 history.append(row(s.page>0?lockable(btn(L('Más recientes','Newer'),()=>op(s,ctl=>read(s,ctl,s.page-1)))):null,x.hasMore?lockable(btn(L('Más antiguos','Older'),()=>op(s,ctl=>read(s,ctl,s.page+1)))):null,legacy?btn(L('Expedientes anteriores del agente 1','Previous agent 1 dossiers'),()=>{close(s);legacy.open(1)}):null));
 s.content.append(history);
 if(x.own)s.content.append(panel(L('Gobierno del agente','Agent governance'),p(L('La colaboración requiere activación del titular. Un editor o administrador aceptado necesita también la licencia correspondiente; los espectadores no pueden utilizar Nexus. Las misiones privadas no se comparten.','Collaboration requires owner activation. Accepted editors/admins also need the applicable licence; viewers cannot use Nexus. Private missions are not shared.')),row(lockable(btn(x.team?L('Desactivar colaboración','Disable collaboration'):L('Habilitar colaboración','Enable collaboration'),()=>settings(s,x.enabled,!x.team))),lockable(btn(x.enabled?L('Pausar Nexus en este proyecto','Pause Nexus for this project'):L('Reactivar Nexus','Reactivate Nexus'),()=>settings(s,!x.enabled,x.team))))));
}
const css=`
#zacky-nexus-r5{--bg:#101e31;--panel:#17293e;--soft:#203b54;--text:#eef5fb;--muted:#bbcddd;--line:#3a5369;--gold:#e5c688;--blue:#8dc5f2;--green:#73dab4;--red:#ffa3a8;color:var(--text)!important;background:var(--bg)!important;width:min(1180px,96vw);max-width:96vw;height:min(890px,93dvh);max-height:93dvh;padding:0!important;border:1px solid var(--line)!important;border-radius:16px;box-shadow:0 24px 80px #0007;font:14px/1.5 Inter,"Segoe UI",system-ui,sans-serif;overflow:hidden}
html[data-zacky-theme="light"] #zacky-nexus-r5{--bg:#eaf1f7;--panel:#fff;--soft:#e6eff8;--text:#142e48;--muted:#465f77;--line:#bfccdb;--gold:#886016;--blue:#2166a1;--green:#177255;--red:#a62939;color-scheme:light}
#zacky-nexus-r5::backdrop{background:#071423aa}#zacky-nexus-r5 *{box-sizing:border-box;min-width:0}#zacky-nexus-r5 .nx-shell{display:flex;flex-direction:column;height:100%}#zacky-nexus-r5 .nx-head{display:flex;justify-content:space-between;align-items:center;padding:16px 21px;background:linear-gradient(112deg,#122841,#23557a);color:white;gap:12px;border-bottom:1px solid #e5c68880}
#zacky-nexus-r5 .nx-head h2{color:#fff!important;font-size:23px;margin:2px 0}#zacky-nexus-r5 .nx-kicker{color:#ead09a!important;letter-spacing:1px;font-size:11px;font-weight:700}#zacky-nexus-r5 .nx-body{flex:1;overflow:auto;padding:17px 22px 24px}#zacky-nexus-r5 .nx-row{display:flex;gap:10px;align-items:center;flex-wrap:wrap}
#zacky-nexus-r5 .nx-muted{font-size:12px;color:var(--muted)!important;margin:5px 0;overflow-wrap:anywhere}#zacky-nexus-r5 .nx-panel{border:1px solid var(--line);border-radius:11px;background:var(--panel)!important;padding:16px;margin:12px 0;overflow-wrap:anywhere}#zacky-nexus-r5 h3,#zacky-nexus-r5 h4{color:var(--text)!important;margin:0 0 9px;font-size:17px}#zacky-nexus-r5 h4{margin-top:12px}
#zacky-nexus-r5 .nx-hero{display:flex;align-items:center;justify-content:space-between;gap:16px;flex-wrap:wrap;border:1px solid #56718c;border-radius:11px;background:linear-gradient(120deg,#102944,#235779);padding:19px;margin:12px 0}#zacky-nexus-r5 .nx-hero h3{color:white!important;font-size:24px;margin:3px 0}#zacky-nexus-r5 .nx-hero .nx-muted{color:#e2edf8!important}#zacky-nexus-r5 .nx-hero .nx-badge.green{color:#93e5c6!important}
#zacky-nexus-r5 .nx-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(150px,100%),1fr));gap:10px}#zacky-nexus-r5 .nx-stat{background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:12px}#zacky-nexus-r5 .nx-stat strong{font-size:25px;color:var(--text)}
#zacky-nexus-r5 .nx-btn{appearance:none;cursor:pointer;font:650 12px/1.4 system-ui,sans-serif;text-transform:none!important;color:var(--text)!important;background:var(--soft)!important;border:1px solid var(--line)!important;border-radius:7px!important;padding:9px 13px!important;white-space:normal;box-shadow:none!important}#zacky-nexus-r5 .nx-btn.nx-primary{background:linear-gradient(115deg,#dbb878,#efdaa4)!important;color:#132942!important;border-color:#e5c688!important}#zacky-nexus-r5 .nx-btn:disabled{opacity:.52;cursor:not-allowed}#zacky-nexus-r5 .nx-head .nx-btn{color:white!important;background:#ffffff12!important;border-color:#a1bbce77!important}
#zacky-nexus-r5 .nx-field{display:flex;flex-direction:column;gap:5px;flex:1;font-size:12px;color:var(--muted)!important;margin:7px 0}#zacky-nexus-r5 .nx-field :is(select,textarea){font:inherit;color:var(--text)!important;background:var(--bg)!important;border:1px solid var(--line)!important;border-radius:7px!important;padding:10px!important;width:100%;min-height:39px;box-shadow:none!important}#zacky-nexus-r5 .nx-check{display:flex;gap:9px;align-items:center;color:var(--muted)!important;font-size:12px;margin:10px 0}
#zacky-nexus-r5 .nx-badge{display:inline-block;font-size:11px;padding:4px 8px;border:1px solid currentColor;border-radius:6px;max-width:100%;overflow-wrap:anywhere;font-weight:700;color:var(--blue)}#zacky-nexus-r5 .nx-badge.green{color:var(--green)}#zacky-nexus-r5 .nx-badge.red{color:var(--red)}#zacky-nexus-r5 .nx-badge.gold{color:var(--gold)}
#zacky-nexus-r5 .nx-section{background:var(--soft);border:1px solid var(--line);border-left:3px solid var(--blue);border-radius:7px;padding:12px;margin:9px 0}#zacky-nexus-r5 .nx-section.nx-missing{border-left-color:var(--gold)}#zacky-nexus-r5 .nx-text{white-space:pre-wrap;overflow-wrap:anywhere;margin:8px 0;color:var(--text)!important}
#zacky-nexus-r5 .nx-history{display:flex;align-items:center;gap:12px;flex-wrap:wrap;padding:9px 0;border-bottom:1px solid var(--line)}#zacky-nexus-r5 .nx-history-desc{flex:1;min-width:min(220px,100%)}#zacky-nexus-r5 :is(button,input,select,textarea):focus-visible{outline:2px solid var(--blue)!important;outline-offset:2px}
@media(max-width:600px){#zacky-nexus-r5{width:100vw;max-width:100vw;height:100dvh;max-height:100dvh;border-radius:0}#zacky-nexus-r5 .nx-body{padding:10px}#zacky-nexus-r5 .nx-head{padding:12px}#zacky-nexus-r5 .nx-head h2{font-size:20px}}
`;
function open(initial=null){
 if(!eligible()){w.alert(L('Acceso Premium no confirmado.','Premium access not confirmed.'));return}
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){w.alert(L('Actualiza el navegador.','Update your browser.'));return}
 if(active)close(active);
 const root=el('dialog'),sheet=el('style');root.id='zacky-nexus-r5';sheet.textContent=css;d.head.append(sheet);
 const s={root,sheet,token:localStorage.getItem('authToken'),account:localStorage.getItem('clienteId'),focus:d.activeElement,initial,selected:null,projects:[],taskId:null,kind:'committee',mission:templates().committee,visibility:'private',memory:false,data:null,item:null,busy:false,polls:0,page:0};active=s;
 const h=el('h2','','ZACKY NEXUS AGENT');h.id='nx-title';root.setAttribute('aria-labelledby',h.id);
 const header=add(el('div','nx-head'),add(el('div'),el('span','nx-kicker','ZACKY / 4D AI COMMAND CENTER'),h),btn(L('Cerrar ×','Close ×'),()=>close(s)));
 s.select=lockable(el('select'));s.select.append(opt('',L('Consultando…','Loading…')));s.select.addEventListener('change',()=>{if(!guard(s)||s.busy)return;clearTimeout(s.poll);s.selected=s.projects.find(x=>x.id===s.select.value)||null;s.data=null;s.item=null;s.content.replaceChildren();if(s.selected)void op(s,ctl=>read(s,ctl,0,null,true))});
 s.refresh=lockable(btn(L('Actualizar registro','Refresh record'),()=>s.selected?op(s,ctl=>read(s,ctl,s.page,s.item?.id||null)):load(s)));
 s.notice=p('');s.notice.setAttribute('role','status');s.notice.setAttribute('aria-live','polite');s.content=el('div');
 root.append(add(el('div','nx-shell'),header,add(el('div','nx-body'),row(field(L('Proyecto autorizado','Authorized project'),s.select),s.refresh),s.notice,s.content)));
 d.body.append(root);root.addEventListener('cancel',e=>{e.preventDefault();close(s)});s.storeFn=e=>{if((e.key===null||e.key==='authToken'||e.key==='clienteId')&&!safe(s))close(s)};s.visFn=()=>{if(!safe(s))close(s)};w.addEventListener('storage',s.storeFn);d.addEventListener('visibilitychange',s.visFn);
 try{root.showModal()}catch{close(s);return}void load(s)
}
// No global task renderer wrapping, observers or background queries. Add one item only when its existing menu opens.
function taskMenu(e){
 try{
  const trigger=e.target.closest?.('.task-menu');if(!trigger||!eligible())return;const card=trigger.closest('.task-card[data-task-id]');const pid=id(current()?.id),tid=id(card?.dataset.taskId),menu=card?.querySelector('.task-context-menu');if(!pid||!tid||!menu)return;
  let b=menu.querySelector('[data-nexus-menu]');if(!b){b=el('button','task-menu-item');b.type='button';b.dataset.nexusMenu='1';b.style.cssText='display:block;width:100%;text-align:left;font:inherit;cursor:pointer;';menu.append(b)}
  b.textContent=L('Asignar a @ZackyNexus','Assign to @ZackyNexus');
  b.onclick=ev=>{ev.stopPropagation();ev.preventDefault();menu.classList.remove('show');open({pid,taskId:tid})};
 }catch{/* Never interrupt the original menu. */}
}
d.addEventListener('click',taskMenu,true);
w.ZackyNexusR5=Object.freeze({open});w.abrirPMAgent=()=>open();
})(window,document);
