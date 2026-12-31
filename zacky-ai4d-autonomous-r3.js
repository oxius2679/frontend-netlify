/* ZACKY AI4D R3  | automatic executive workspaces; server-persisted daily dossiers.
 * Isolated: no startup fetch, no model charges, no project mutations.
 */
(function(){
'use strict';
if(typeof window==='undefined'||window.ZackyAI4DR3)return;
const w=window,d=document,API='https://mi-sistema-proyectos-backend-4.onrender.com',V='AI4D-R3';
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
const route=s=>'/api/ai4d/dossier/'+encodeURIComponent(s.selected.id)+'?agentVersion=3';
function busy(s,value){s.busy=value;s.select.disabled=value;s.refresh.disabled=value}
function failure(s,e){if(!safe(s))return;note(s,e.status===401||e.status===403?L('No se pudo confirmar el acceso. No se emitió ni guardó ningún informe nuevo.','Access could not be confirmed. No new report issued or saved.'):e.status===409?L('El registro cambió. Vuelve a analizar el proyecto antes de continuar.','The record changed. Analyze the project again before continuing.'):L('No se pudo confirmar el expediente del servidor. No se muestran resultados inventados. Reintenta.','The server dossier could not be confirmed. No fabricated results are shown. Retry.'))}
function checkReport(r,p){return r&&r.version===V&&r.projectId===p.id&&typeof r.generatedAt==='string'&&typeof r.digest==='string'&&r.pm&&r.analysis&&Array.isArray(r.pm.waves)&&Array.isArray(r.warnings)}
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
  s.result=result;s.current=result.report;s.display=s.selected.owned?result.stored.report:result.report;s.comparison=result.stored?.comparison||null;
  note(s,s.selected.owned?L('Expediente guardado en el servidor · ','Dossier saved on server · ')+new Date(result.stored.savedAt).toLocaleString(locale()):L('Proyecto colaborativo: análisis de consulta, sin escritura en el expediente del titular.','Shared project: read-only analysis, no modification of the owner’s dossier.'));
  render(s)
 }catch(e){if(s.ctl===ctl)failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
}
async function history(s,date,page){
 if(!guard(s)||!s.selected?.owned||(!date&&page===undefined)||s.busy)return;s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;busy(s,true);s.result=null;s.content.replaceChildren();note(s,L('Recuperando informe guardado…','Retrieving stored report…'));const timer=setTimeout(()=>ctl.abort(),25000);
 try{
  let result=await req(s,route(s)+(date?'&digest='+encodeURIComponent(date):'')+(page!==undefined?'&page='+encodeURIComponent(page):''),ctl);
  if(!checkReport(result.report,s.selected)||result.owned!==true)throw Error('REPORT');
  s.result=result;s.current=result.report;
  if(!result.stored||!checkReport(result.stored.report,s.selected)){note(s,L('No existe un corte guardado en esa fecha.','No saved report for that date.'));s.display=null;s.historical=true;render(s);return}
  s.historical=true;s.display=result.stored.report;s.comparison=result.stored.comparison;
  note(s,L('Expediente histórico · corte ','Historical dossier · as of ')+s.display.asOf+L(' · guardado ',' · saved ')+new Date(result.stored.savedAt).toLocaleString(locale()));render(s)
 }catch(e){if(s.ctl===ctl)failure(s,e)}finally{clearTimeout(timer);if(safe(s)&&s.ctl===ctl)busy(s,false)}
}

function historyPanel(s){
 if(!s.selected.owned)return null;
 const choices=Array.isArray(s.result?.history)?s.result.history:[];
 const select=el('select');select.append(opt('',L('Selecciona el corte…','Select snapshot…')),...choices.filter(x=>typeof x.digest==='string'&&/^[a-f0-9]{64}$/.test(x.digest)).map(x=>opt(x.digest,new Date(x.savedAt).toLocaleString(locale()))));
 if(s.historical&&s.display)select.value=s.display.digest;
 return panel(L('Expediente R3 · cortes guardados','R3 dossier · saved snapshots'),text(L('Cada cambio crea una versión retenida. Navega por todos los cortes guardados.','Each change creates a retained version. Browse all retained snapshots.')),select,row(btn(L('Consultar corte','Retrieve cut'),()=>history(s,select.value,s.result?.historyPage||0)),s.result?.historyPage>0?btn(L('Más recientes','Newer cuts'),()=>history(s,s.display?.digest,s.result.historyPage-1)):null,s.result?.hasMore?btn(L('Más antiguos','Older cuts'),()=>history(s,s.display?.digest,(s.result.historyPage||0)+1)):null,btn(L('Volver a análisis actual','Back to current analysis'),()=>analyze(s)),btn(L('Expedientes R2 originales','Original R2 dossiers'),()=>{const agent=s.agent;close(s);w.ZackyAI4DR2?.open?.(agent)})));
}
function render(s){
 if(!guard(s)||!s.result)return;s.content.replaceChildren();
 if(s.display){const root=el('div');s.content.append(row(pill(s.historical?'unknown':s.selected.owned?'pass':'unknown',s.historical?L('Corte histórico · solo lectura','Historical cut · read only'):s.selected.owned?L('Guardado en servidor','Saved on server'):L('Consulta · colaborativo','Read only · shared'))),root);w.ZackyAI4DDecisionUIR3.render(root,s.display,s.agent,s.comparison,L('es','en'))}
 const p=historyPanel(s);if(p)s.content.append(p);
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
 if(agent!==1&&agent!==3)return;if(!w.ZackyAI4DDecisionUIR3){w.ZackyAI4DR2?.open?.(agent);return}if(!eligible()){w.alert(L('Acceso Premium no confirmado.','Premium access not confirmed.'));return}
 if(typeof HTMLDialogElement==='undefined'||typeof HTMLDialogElement.prototype.showModal!=='function'){w.alert(L('Actualiza el navegador para abrir el agente.','Update your browser to open the agent.'));return}
 if(active)close(active);
 let root=el('dialog'),sheet=el('style');root.id='zxa4d';root.setAttribute('aria-labelledby','zxa-title');sheet.textContent=styles;
 let s={root,sheet,agent,token:localStorage.getItem('authToken'),account:localStorage.getItem('clienteId'),focus:d.activeElement,items:[],selected:null,result:null,busy:false};active=s;d.head.append(sheet);
 let h=el('h2','',agent===1?L('PM IA ÉLITE · Mandato de ejecución','PM AI ELITE · Execution mandate'):L('ANALISTA IA · Decisiones de recursos','AI ANALYST · Resource decisions'));h.id='zxa-title';
 let header=add(el('div','zxa-head'),add(el('div'),el('small','','ZACKY / 4D AI COMMAND CENTER'),h,el('p','',L('Análisis automático · expediente permanente · acciones ejecutivas','Automatic analysis · persistent dossier · executive actions'))),btn(L('Cerrar ×','Close ×'),()=>close(s)));
 s.select=el('select');s.select.append(opt('',L('Consultando…','Loading…')));s.select.addEventListener('change',()=>{if(!guard(s)||s.busy)return;s.selected=s.items.find(p=>p.id===s.select.value)||null;if(s.selected)void analyze(s);else{s.content.replaceChildren();s.result=null;note(s,L('Selecciona un proyecto.','Select a project.'))}});
 s.refresh=btn(L('Analizar ahora','Analyze now'),()=>{if(s.selected)void analyze(s);else void load(s)},'zxa-primary');s.notice=el('p','zxa-notice');s.notice.setAttribute('role','status');s.notice.setAttribute('aria-live','polite');s.content=el('div');
 root.append(add(el('div','zxa-shell'),header,add(el('div','zxa-body'),row(add(el('div','zxa-filter'),field(L('Proyecto autorizado','Authorized project'),s.select)),s.refresh),s.notice,s.content)));
 d.body.append(root);root.addEventListener('cancel',e=>{e.preventDefault();close(s)});s.storeFn=e=>{if((e.key===null||e.key==='authToken'||e.key==='clienteId')&&!safe(s))close(s)};s.visFn=()=>{if(!safe(s))close(s)};w.addEventListener('storage',s.storeFn);d.addEventListener('visibilitychange',s.visFn);
 try{root.showModal()}catch{close(s);return}void load(s)
}
w.ZackyAI4DR3=Object.freeze({open});w.abrirPMAgent=()=>open(1);w.abrirAnalistaAgent=()=>open(3);
})();
