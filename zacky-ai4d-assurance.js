/* ZACKY AI4D R1 — isolated, read-only executive assurance and benefits workspace.
 * No startup requests, writes, Gantt mutations, model calls, credits or external dependencies.
 */
(function () {
'use strict';
const API='https://mi-sistema-proyectos-backend-4.onrender.com', FEATURE='centroComandoIA', SCHEMA=1;
const bounded=(x,n=500)=>typeof x==='string'?x.trim().slice(0,n):'';
const identity=x=>(typeof x==='string'||typeof x==='number'&&Number.isSafeInteger(x))&&String(x).trim()===String(x)&&String(x).length>0&&String(x).length<=180?String(x):null;
const num=x=>((typeof x==='number'||typeof x==='string'&&x.trim()!=='')&&Number.isFinite(Number(x))&&Math.abs(Number(x))<=1e12)?Number(x):null;
const day=x=>{if(typeof x!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(x))return null;const iso=x.slice(0,10),ms=Date.parse(iso+'T00:00:00Z');return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===iso?iso:null;};
const today=()=>new Date().toISOString().slice(0,10);
const dayPlus=(d,n)=>new Date(Date.parse(d+'T00:00:00Z')+n*86400000).toISOString().slice(0,10);
const key=(p)=>identity(p?.id)&&!!bounded(p?.clienteIdOrigen,180)&&bounded(p?.clienteIdOrigen,180)===p.clienteIdOrigen?JSON.stringify([String(p.id),p.clienteIdOrigen]):null;
const GATES=[
 {id:'deliverables',es:'Entregables obligatorios completos',en:'Mandatory deliverables accepted',role:['Responsable de entregables / PM','Delivery owner / PM'],act:['Contrastar el alcance aprobado con el expediente de entregables; resolver faltantes y documentar aceptación de cada versión.','Compare approved scope with the deliverables register; resolve omissions and record acceptance of each version.']},
 {id:'operations',es:'Documentación y transferencia operativa',en:'Operations documentation and handover',role:['Responsable de operación','Operations owner'],act:['Completar manual, accesos, soporte y responsables de operación; obtener aceptación documentada de la transferencia.','Complete the manual, access, support and operational ownership; document handover acceptance.']},
 {id:'acceptance',es:'Pruebas de calidad y aceptación del cliente',en:'Quality and customer acceptance tests',role:['QA / cliente','QA / customer'],act:['Resolver casos fallidos; repetir las pruebas contra criterios acordados y registrar resultados y aceptación.','Resolve failed cases; repeat testing against agreed criteria and record results and acceptance.']},
 {id:'training',es:'Formación y preparación de usuarios',en:'Training and user readiness',role:['Responsable de adopción','Adoption owner'],act:['Confirmar colectivos, sesiones y competencias exigidas; completar brechas y conservar registro.','Confirm affected groups, sessions and required skills; close gaps and retain evidence.']},
 {id:'sponsor',es:'Conformidad formal del sponsor',en:'Formal sponsor acceptance',role:['Sponsor / dirección','Sponsor / leadership'],act:['Solicitar una decisión formal con alcance, reservas y fecha; registrar el acta o referencia autorizada.','Request a formal decision with scope, reservations and date; record the authorized minutes or reference.']}
];
function sanitizeEvidence(x,asOf=today()) {
 if(!x||!['pass','fail','unknown'].includes(x.result))throw Error('EVIDENCE');
 if(x.result==='unknown')return {result:'unknown',reference:'',criterion:'',reviewer:'',date:'',note:''};
 const e={result:x.result,reference:bounded(x.reference,300),criterion:bounded(x.criterion,500),reviewer:bounded(x.reviewer,160),date:day(x.date),note:bounded(x.note,1000)};
 if(!e.reference||!e.criterion||!e.reviewer||!e.date||e.date>asOf)throw Error('EVIDENCE');
 return e;
}
function snapshot(raw,asOf=today()) {
 if(!raw||!key(raw)||!bounded(raw.name,200)||!Array.isArray(raw.tasks)||raw.tasks.length>20000)throw Error('PROJECT_DATA');
 const known=['pending','inProgress','completed','overdue'],ids=new Map();
 for(const x of raw.tasks){const id=identity(x?.id);if(id)ids.set(id,(ids.get(id)||0)+1);}
 const tasks=raw.tasks.map((x,i)=>{
  const id=identity(x?.id),name=bounded(x?.name,200),status=bounded(x?.status,40),progress=num(x?.progress),deadline=day(x?.deadline);
  const invalid=!id||ids.get(id)!==1||!name||!known.includes(status)||(x?.progress!=null&&x.progress!==''&&progress===null)||(progress!==null&&(progress<0||progress>100))||(status==='completed'&&progress!==null&&progress!==100);
  return {id:id||'—',ref:'T'+(i+1),name:name||'—',status,progress,assignee:bounded(x?.assignee,160),deadline,invalid,overdue:status!=='completed'&&!!deadline&&deadline<asOf};
 });
 return {id:String(raw.id),owner:raw.clienteIdOrigen,name:bounded(raw.name,200),owned:raw.esColaborativo===false,asOf,tasks,updatedAt:new Date().toISOString()};
}
function gateResult(p,record,asOf=today()) {
 const tasks=p.tasks, bad=tasks.filter(x=>x.invalid||x.status!=='completed'), unknown=tasks.filter(x=>x.invalid).length;
 const gates=GATES.map(g=>{const e=record.evidence[g.id]||{result:'unknown'};return {g,e};});
 const failed=gates.filter(x=>x.e.result==='fail').length, missing=gates.filter(x=>x.e.result==='unknown').length;
 const taskResult=!tasks.length||unknown>0?'unknown':bad.length?'fail':'pass';
 const passed=gates.filter(x=>x.e.result==='pass').length+(taskResult==='pass'?1:0);
 return {ready:taskResult==='pass'&&failed===0&&missing===0,taskResult,passed,failed:failed+(taskResult==='fail'?1:0),missing:missing+(taskResult==='unknown'?1:0),bad,unknown,gates,total:tasks.length,completed:tasks.filter(x=>x.status==='completed'&&!x.invalid).length,asOf};
}
function metricInput(x,goLive,asOf=today()){
 const v={id:identity(x?.id),name:bounded(x?.name,150),category:x?.category,unit:bounded(x?.unit,45),direction:x?.direction,owner:bounded(x?.owner,150),basis:bounded(x?.basis,350),
  baseline:num(x?.baseline),baselineDate:day(x?.baselineDate),baselineSource:bounded(x?.baselineSource,300),
  target:num(x?.target),targetDate:day(x?.targetDate),targetSource:bounded(x?.targetSource,300),observations:[]};
 if(!v.id||!v.name||!['operational','adoption','financial','quality','strategic'].includes(v.category)||!v.unit||!['higher','lower'].includes(v.direction)||!v.owner||!v.basis||v.baseline===null||v.target===null||v.baseline===v.target||!v.baselineDate||!v.targetDate||!goLive||goLive>asOf||v.baselineDate>goLive||v.targetDate<goLive||!v.baselineSource||!v.targetSource||(v.direction==='higher'?v.target<=v.baseline:v.target>=v.baseline))throw Error('METRIC');
 if(!Array.isArray(x.observations)||x.observations.length>120)throw Error('METRIC');
 const seen=new Set();
 for(const o of x.observations){const z=observationInput(o,goLive,asOf);if(seen.has(z.date))throw Error('OBS_DUP');seen.add(z.date);v.observations.push(z);}
 v.observations.sort((a,b)=>a.date.localeCompare(b.date));return v;
}
function observationInput(x,goLive,asOf=today()) {
 const v={date:day(x?.date),value:num(x?.value),source:bounded(x?.source,300),comparable:x?.comparable===true};
 if(!v.date||!goLive||v.date<goLive||v.date>asOf||v.value===null||!v.source)throw Error('OBS');return v;
}
function metricResult(m,asOf=today()) {
 const comparable=m.observations.filter(o=>o.comparable&&o.date<=asOf),latest=comparable.at(-1),due=asOf>=m.targetDate;
 if(!latest)return {status:'missing',latest:null,attainment:null,improvement:null,gap:null,due};
 const sign=m.direction==='higher'?1:-1,delta=sign*(latest.value-m.baseline),needed=sign*(m.target-m.baseline),attainment=delta/needed*100,improvement=m.baseline===0?null:delta/Math.abs(m.baseline)*100,gap=Math.max(0,sign*(m.target-latest.value));
 const status=due&&latest.date<m.targetDate?'stale':gap===0?'attained':due?'gap':'tracking';
 return {status,latest,attainment:Number.isFinite(attainment)?attainment:null,improvement:Number.isFinite(improvement)?improvement:null,gap,due};
}
function roiInput(x,goLive,asOf=today()){
 if(x==null)return null;
 const v={currency:bounded(x.currency,3).toUpperCase(),benefit:num(x.benefit),cost:num(x.cost),start:day(x.start),end:day(x.end),source:bounded(x.source,400),reviewer:bounded(x.reviewer,150),confirmed:x.confirmed===true};
 if(!/^[A-Z]{3}$/.test(v.currency)||v.benefit===null||v.cost===null||v.cost<=0||!Number.isFinite((v.benefit-v.cost)/v.cost*100)||!v.start||!v.end||!goLive||v.start<goLive||v.end<v.start||v.end>asOf||!v.source||!v.reviewer||!v.confirmed)throw Error('ROI');
 return v;
}
const roiResult=x=>x&&Number.isFinite((x.benefit-x.cost)/x.cost*100)?{net:x.benefit-x.cost,roi:(x.benefit-x.cost)/x.cost*100}:null;
function empty(){return {evidence:{},goLive:'',goLiveSource:'',metrics:[],roi:null,signoff:null};}
function cleanRecord(raw){
 if(!raw||typeof raw!=='object'||!raw.evidence||typeof raw.evidence!=='object'||Array.isArray(raw.evidence)||!Array.isArray(raw.metrics)||raw.metrics.length>40)throw Error('IMPORT');
 let r=empty();for(const g of GATES)if(Object.hasOwn(raw.evidence,g.id))r.evidence[g.id]=sanitizeEvidence(raw.evidence[g.id]);
 if(raw.goLive){r.goLive=day(raw.goLive);r.goLiveSource=bounded(raw.goLiveSource,300);if(!r.goLive||r.goLive>today()||!r.goLiveSource)throw Error('IMPORT');}
 const ids=new Set();for(const m of raw.metrics){const v=metricInput(m,r.goLive);if(ids.has(v.id))throw Error('IMPORT');ids.add(v.id);r.metrics.push(v);}
 r.roi=roiInput(raw.roi,r.goLive);
 if(raw.signoff){const z=raw.signoff;if(!['accepted','rejected'].includes(z.decision)||!bounded(z.reviewer,160)||!day(z.date)||day(z.date)>today()||!bounded(z.reference,300)||typeof z.fingerprint!=='string'||!/^v1:\d+:[a-f0-9]+:[a-f0-9]+$/.test(z.fingerprint))throw Error('IMPORT');r.signoff={decision:z.decision,reviewer:bounded(z.reviewer,160),date:day(z.date),reference:bounded(z.reference,300),fingerprint:z.fingerprint};}
 return r;
}
// Change detector, not a cryptographic signature or proof of authorization.
const fingerprint=(p,r)=>{const src=JSON.stringify([p.id,p.owner,p.tasks.map(t=>[t.id,t.name,t.status,t.progress,t.invalid,t.assignee,t.deadline]),GATES.map(g=>r.evidence[g.id]||null)]);let a=2166136261,b=3335557771;for(let i=0;i<src.length;i++){a=Math.imul(a^src.charCodeAt(i),16777619);b=Math.imul(b^src.charCodeAt(i),2246822519);}return 'v1:'+src.length+':'+(a>>>0).toString(16)+':'+(b>>>0).toString(16);};
const core={key,snapshot,sanitizeEvidence,gateResult,metricInput,observationInput,metricResult,roiInput,roiResult,empty,cleanRecord,fingerprint,day,dayPlus,num,GATES};
if(typeof module==='object'&&module.exports)module.exports=core;
if(typeof window==='undefined'||typeof document==='undefined')return;
const w=window,d=document;
if(w.ZackyAI4DAssurance)return;
const L=(es,en)=>localStorage.getItem('preferredLanguage')==='en'?en:es, isEN=()=>localStorage.getItem('preferredLanguage')==='en';
const fnum=n=>n===null||!Number.isFinite(n)?'—':new Intl.NumberFormat(isEN()?'en':'es',{maximumFractionDigits:2}).format(n);
const pct=x=>x===null?'—':fnum(x)+'%';
const uid=()=>typeof crypto.randomUUID==='function'?crypto.randomUUID():String(Date.now())+'-'+Math.random().toString(36).slice(2);
const safe=()=>{try{return w.ZackyLicenciasNavegacion?.modo==='nuevo'&&w.ZackyLicenciasNavegacion?.puede?.(FEATURE)===true&&!!localStorage.getItem('authToken')&&!!localStorage.getItem('clienteId');}catch(_){return false;}};
let active=null, sessionRecords=new Map(),sessionToken=null,sessionAccount=null;
const el=(tag,cls,txt)=>{const e=d.createElement(tag);if(cls)e.className=cls;if(txt!==undefined)e.textContent=String(txt);return e;};
const add=(parent,...children)=>{parent.append(...children.filter(Boolean));return parent;};
const btn=(label,fn,cls='')=>{const b=el('button','zxa-btn '+cls,label);b.type='button';b.addEventListener('click',fn);return b;};
const text=(txt,cls='zxa-sub')=>el('p',cls,txt);
const row=(...children)=>add(el('div','zxa-row'),...children);
const grid=(...children)=>add(el('div','zxa-grid'),...children);
const panel=(title,...children)=>add(el('section','zxa-panel'),el('h3','',title),...children);
const field=(label,ctrl)=>add(el('label','zxa-field'),el('span','',label),ctrl);
function inp(type='text',value='',max=300){const e=el('input');e.type=type;if(type==='text')e.maxLength=max;if(type==='number'){e.step='any';e.min='-1000000000000';e.max='1000000000000';}if(type==='date')e.max=today();e.value=value==null?'':String(value);return e;}
function ta(value='',max=1000){const e=el('textarea');e.rows=3;e.maxLength=max;e.value=value;return e;}
function sel(choices,selected){const e=el('select');for(const [v,label] of choices){const o=el('option','',label);o.value=v;e.append(o);}e.value=selected??choices[0][0];return e;}
const checkbox=(label,checked=false)=>{const e=inp('checkbox');e.checked=checked;return [e,add(el('label','zxa-check'),e,el('span','',label))];};
const pill=(state,label)=>el('span','zxa-pill '+state,label);
const stat=(label,value,detail,state='')=>add(el('div','zxa-stat '+state),el('small','',label),el('strong','',value),el('small','',detail));
const stateName=s=>({pass:L('Conforme','Pass'),fail:L('Incumplido','Failed'),unknown:L('Sin evidencia','Unverified'),attained:L('Meta alcanzada','Target met'),gap:L('Brecha vencida','Overdue gap'),tracking:L('En seguimiento','Tracking'),stale:L('Revisión pendiente','Review due'),missing:L('Sin medición comparable','No comparable measurement')})[s]||s;
const gateName=g=>isEN()?g.en:g.es;
const categories=()=>[['operational',L('Operativo','Operational')],['adoption',L('Adopción','Adoption')],['financial',L('Financiero','Financial')],['quality',L('Calidad','Quality')],['strategic',L('Estratégico','Strategic')]];
const statusName=x=>({completed:L('Completada','Completed'),pending:L('Pendiente','Pending'),inProgress:L('En progreso','In progress'),overdue:L('Rezagada','Overdue')})[x]||L('Estado no reconocido','Unknown status');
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
function notice(s,msg){if(s.root?.isConnected)s.notice.textContent=msg;}
function valid(s){return active===s&&s.root?.isConnected&&safe()&&s.token===localStorage.getItem('authToken')&&s.account===localStorage.getItem('clienteId');}
function guarded(s,requireProject=true){
 if(!valid(s)){close(s);return false;}
 if(requireProject&&(!s.project||s.busy||s.project.asOf!==today()||Date.now()-s.loadedAt>10*60*1000)){notice(s,L('La lectura ya no está vigente. Actualiza el proyecto antes de operar.','The reading is stale. Refresh the project before proceeding.'));return false;}
 return true;
}
function allowDiscard(s){return !s.dirty||w.confirm(L('Hay campos sin guardar. ¿Descartar esos cambios?','There are unsaved fields. Discard these changes?'));}
function close(s=active){if(!s||active!==s)return;active=null;s.ctl?.abort();w.removeEventListener('storage',s.storage);d.removeEventListener('visibilitychange',s.visibility);s.root.remove();s.sheet?.remove();s.projects=[];s.project=null;if(s.returnFocus?.isConnected)s.returnFocus.focus();}
async function get(s,path,ctl){if(!valid(s))throw Error('SESSION');const r=await fetch(API+path,{method:'GET',headers:{Authorization:'Bearer '+s.token,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'same-origin',signal:ctl.signal});if(!valid(s)||s.ctl!==ctl)throw Error('SESSION');if(!r.ok){const e=Error('HTTP');e.status=r.status;throw e;}const data=await r.json();if(!valid(s)||s.ctl!==ctl)throw Error('SESSION');return data;}
async function licensed(s,ctl){const lic=await get(s,'/api/licencias/estado',ctl);if(lic?.modo!=='nuevo'||lic.plan!=='premium'||!Array.isArray(lic.permissions)||!lic.permissions.includes(FEATURE))throw Error('PERMISSION');}
function requestErr(s,e){if(!valid(s))return;notice(s,e.status===401?L('Sesión no válida. Inicia sesión de nuevo.','Invalid session. Sign in again.'):e.status===403||e.message==='PERMISSION'?L('Acceso Premium no confirmado.','Premium access not confirmed.'):L('No se pudo confirmar la lectura del servidor. No se emitirá ningún dictamen.','The server reading could not be confirmed. No verdict will be issued.'));}
async function load(s,refresh=false){
 if(!guarded(s,false))return;
 const prev=s.selected;s.ctl?.abort();const ctl=new AbortController();s.ctl=ctl;s.busy=true;s.dirty=false;s.project=null;s.loadedAt=0;s.content.replaceChildren();s.select.disabled=true;s.refresh.disabled=true;notice(s,L('Verificando licencia y proyectos autorizados…','Checking license and authorized projects…'));
 const timer=setTimeout(()=>ctl.abort(),25000);
 try{
  await licensed(s,ctl);
  const data=await get(s,'/api/user/projects',ctl);
  if(data?.success!==true||!Array.isArray(data.projects)||data.projects.length>5000)throw Error('PROJECTS');
  const list=data.projects.filter(p=>key(p)&&bounded(p.name,200)&&typeof p.esColaborativo==='boolean').map(p=>({id:String(p.id),owner:p.clienteIdOrigen,name:bounded(p.name,200),owned:p.esColaborativo===false,key:key(p)}));
  const counts=new Map();for(const p of list)counts.set(p.id,(counts.get(p.id)||0)+1);
  s.projects=list.filter(p=>counts.get(p.id)===1);
  s.select.replaceChildren();const opt=el('option','',L('Selecciona un proyecto…','Select a project…'));opt.value='';s.select.append(opt);
  for(const p of s.projects){const o=el('option','',p.name+(p.owned?'':L(' · colaborativo',' · shared')));o.value=p.key;s.select.append(o);}
  const local=localActive();const selection=s.projects.find(p=>p.key===prev)||s.projects.find(p=>local&&p.id===String(local.id)&&p.owned&&p.owner===s.account)||null;
  s.select.value=selection?.key||'';s.selected=s.select.value;
  notice(s,s.projects.length?L('Selecciona un proyecto para consultar su registro guardado.','Select a project to read its persisted records.'):L('No hay proyectos autorizados con identidad inequívoca.','No authorized projects with an unambiguous identity.'));
 }catch(e){if(s.ctl===ctl)requestErr(s,e);s.projects=[];s.select.replaceChildren(el('option','',L('No disponible','Unavailable')));}
 finally{clearTimeout(timer);if(valid(s)&&s.ctl===ctl){s.busy=false;s.select.disabled=false;s.refresh.disabled=false;}}
 if(valid(s)&&s.ctl===ctl&&s.selected&&s.projects.some(p=>p.key===s.selected))await selectProject(s,s.selected,refresh);
}
async function selectProject(s,k,refresh=false){
 if(!guarded(s,false))return;s.ctl?.abort();s.selected=k;s.dirty=false;s.project=null;s.record=null;s.loadedAt=0;s.content.replaceChildren();const item=s.projects.find(p=>p.key===k);if(!item){notice(s,L('Selecciona un proyecto.','Select a project.'));return;}
 const ctl=new AbortController();s.ctl=ctl;s.busy=true;s.select.disabled=true;s.refresh.disabled=true;notice(s,L('Consultando proyecto guardado…','Reading saved project…'));const timer=setTimeout(()=>ctl.abort(),25000);
 try{
  await licensed(s,ctl);
  const data=await get(s,'/api/project/'+encodeURIComponent(item.id),ctl);
  if(data?.success!==true||data.clienteId!==item.owner||key(data.project)!==item.key||bounded(data.project.name,200)!==item.name||data.project.esColaborativo!==!item.owned)throw Error('PROJECT');
  const snap=snapshot(data.project);if(!valid(s)||s.ctl!==ctl||s.selected!==item.key)return;
  s.project=snap;s.loadedAt=Date.now();s.record=sessionRecords.get(item.key)||empty();sessionRecords.set(item.key,s.record);
  notice(s,L('Registro del servidor · corte ','Server record · as of ')+new Date(snap.updatedAt).toLocaleString(isEN()?'en':'es')+L(' · datos de evidencia/beneficios declarados por el usuario.',' · evidence/benefit data declared by the user.'));
  render(s);
 }catch(e){if(s.ctl===ctl){s.project=null;requestErr(s,e);}}
 finally{clearTimeout(timer);if(valid(s)&&s.ctl===ctl){s.busy=false;s.select.disabled=false;s.refresh.disabled=false;}}
}
function localActive(){try{return typeof projects!=='undefined'&&typeof currentProjectIndex!=='undefined'?projects[currentProjectIndex]:null;}catch(_){return null;}}
function open(agent){
 if(agent!==1&&agent!==3)return;
 if(!safe()){w.alert(L('Acceso Premium no confirmado. Inicia sesión y vuelve a abrir el Centro de Comando 4D IA.','Premium access not confirmed. Sign in and reopen the 4D AI Command Center.'));return;}
 if(typeof HTMLDialogElement==='undefined'||!HTMLDialogElement.prototype.showModal){w.alert(L('El navegador no admite este panel. Actualízalo y reintenta.','Your browser does not support this panel. Update it and retry.'));return;}
 const token=localStorage.getItem('authToken'),account=localStorage.getItem('clienteId');if(sessionToken!==token||sessionAccount!==account){sessionRecords.clear();sessionToken=token;sessionAccount=account;}
 if(active){if(!allowDiscard(active))return;close(active);}
 const root=el('dialog');root.id='zxa4d';root.setAttribute('aria-labelledby','zxa-title');
 const sheet=el('style');sheet.textContent=styles;
 const s={root,sheet,agent,token,account,returnFocus:d.activeElement,projects:[],selected:'',project:null,record:null,loadedAt:0,busy:false};
 active=s;d.head.append(sheet);
 const title=el('h2','',agent===1?L('PM IA ÉLITE · Assurance de entrega','PM AI ELITE · Delivery Assurance'):L('ANALISTA IA · Inteligencia de valor','AI ANALYST · Business Value Intelligence'));title.id='zxa-title';
 const sub=agent===1?L('Decisión de entrega, evidencia y recuperación','Delivery decision, evidence and recovery'):L('Beneficios realizados, adopción, brechas y ROI observado','Realized benefits, adoption, gaps and observed ROI');
 const head=add(el('div','zxa-head'),add(el('div'),el('small','','ZACKY  /  4D AI COMMAND CENTER'),title,el('p','',sub)),btn(L('Cerrar ×','Close ×'),()=>{if(allowDiscard(s))close(s);}));
 s.select=sel([['',L('Cargando…','Loading…')]],'');s.select.addEventListener('change',()=>{if(allowDiscard(s))void selectProject(s,s.select.value);else s.select.value=s.selected;});s.refresh=btn(L('Actualizar registros','Refresh records'),()=>{if(allowDiscard(s))void load(s,true);},'zxa-primary');
 s.notice=el('div','zxa-notice');s.notice.setAttribute('role','status');s.notice.setAttribute('aria-live','polite');s.content=el('div');s.content.addEventListener('input',()=>{s.dirty=true;});
 const body=add(el('div','zxa-body'),row(add(el('div','zxa-filter'),field(L('Proyecto autorizado','Authorized project'),s.select)),s.refresh),s.notice,s.content);
 add(root,add(el('div','zxa-shell'),head,body));d.body.append(root);root.addEventListener('cancel',e=>{e.preventDefault();if(allowDiscard(s))close(s);});
 s.storage=e=>{if(e.key===null||e.key==='authToken'||e.key==='clienteId'){if(!valid(s)){sessionRecords.clear();sessionToken=null,sessionAccount=null;close(s);}}};s.visibility=()=>{if(!valid(s)){sessionRecords.clear();sessionToken=null,sessionAccount=null;close(s);}};w.addEventListener('storage',s.storage);d.addEventListener('visibilitychange',s.visibility);
 try{root.showModal();}catch(_){close(s);return;}void load(s);
}
function reportHeader(s,kind){return [L('ZACKY Gantt Executive Pro','ZACKY Gantt Executive Pro'),kind,L('Proyecto: ','Project: ')+s.project.name,L('ID del proyecto: ','Project ID: ')+s.project.id,L('Corte de registros del servidor: ','Server record timestamp: ')+s.project.updatedAt,L('Fecha de emisión UTC: ','Issued UTC: ')+new Date().toISOString(),L('ID de informe: ','Report ID: ')+uid()];}
function pdf(s,title,lines){
 if(!guarded(s))return;const win=w.open('','_blank');if(!win){notice(s,L('Permite ventanas emergentes para abrir el informe.','Allow pop-ups to open the report.'));return;}
 try{win.opener=null;const doc=win.document;doc.title=title;const css=doc.createElement('style');css.textContent='body{margin:0;background:#edf2f7;font:14px/1.55 system-ui;color:#162e46}main{max-width:950px;margin:24px auto;background:#fff;padding:35px;border-top:7px solid #b8944d}h1{font-size:27px;color:#153657}pre{white-space:pre-wrap;overflow-wrap:anywhere;font:inherit}button{padding:10px 15px;background:#1e4d76;color:white;border:0;border-radius:6px;cursor:pointer}@media print{body{background:white}main{margin:0;padding:12px;max-width:none}button{display:none}}';doc.head.append(css);const main=doc.createElement('main'),h=doc.createElement('h1'),b=doc.createElement('button'),pre=doc.createElement('pre');h.textContent=title;b.textContent=L('Imprimir / Guardar PDF','Print / Save PDF');b.addEventListener('click',()=>win.print());pre.textContent=lines.join('\n');main.append(h,b,pre);doc.body.append(main);win.focus();}catch(_){win.close();notice(s,L('No se pudo generar el informe.','Could not generate the report.'));}
}
function download(s,filename,data,type){if(!guarded(s))return;const url=URL.createObjectURL(new Blob([data],{type})),a=el('a');a.href=url;a.download=filename;d.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),2000);}
function exportRecord(s){if(!guarded(s))return;if(!w.confirm(L('El archivo contiene evidencias y mediciones posiblemente confidenciales. Guárdalo de forma segura. No contiene credenciales. ¿Exportar?','The file contains potentially confidential evidence and measurements. Store it securely. It contains no credentials. Export?')))return;download(s,'ZACKY-AI4D-'+s.project.id.replace(/[^\w-]/g,'_')+'.json',JSON.stringify({schema:SCHEMA,scope:{account:s.account,project:s.project.id,owner:s.project.owner},exportedAt:new Date().toISOString(),record:s.record},null,2),'application/json');}
function importRecord(s){if(!guarded(s))return;const file=inp('file');file.accept='.json,application/json';file.style.position='fixed';file.style.left='-9999px';s.root.append(file);file.addEventListener('change',async()=>{try{const f=file.files?.[0];if(!f||f.size>3000000)throw Error('IMPORT');const original=s.selected;const raw=JSON.parse(await f.text());if(!guarded(s)||s.selected!==original||raw.schema!==SCHEMA||raw.scope?.account!==s.account||raw.scope?.project!==s.project.id||raw.scope?.owner!==s.project.owner)throw Error('IMPORT');const clean=cleanRecord(raw.record);if(!w.confirm(L('¿Sustituir el expediente de esta sesión por el archivo del mismo proyecto?','Replace this session’s dossier with the file for the same project?')))return;s.record=clean;sessionRecords.set(s.selected,clean);render(s);notice(s,L('Expediente importado. Las declaraciones siguen siendo manuales.','Dossier imported. Declarations remain manual.'));}catch(_){notice(s,L('Archivo inválido, demasiado grande o de otra cuenta/proyecto. No se cambió nada.','Invalid, oversized or different account/project file. Nothing changed.'));}finally{file.remove();}},{once:true});file.click();}
function copy(s,content){if(!guarded(s))return;if(navigator.clipboard?.writeText){navigator.clipboard.writeText(content).then(()=>notice(s,L('Copiado.','Copied.'))).catch(()=>showCopy(s,content));}else showCopy(s,content);}
function showCopy(s,content){if(!guarded(s))return;const t=ta(content,10000);t.readOnly=true;s.content.prepend(panel(L('Copiar texto','Copy text'),t,btn(L('Quitar','Dismiss'),()=>t.parentNode.remove())));t.focus();t.select();}
function formSave(s,fn){return btn(L('Guardar en expediente','Save to dossier'),()=>{if(!guarded(s))return;try{fn();render(s);notice(s,L('Guardado en memoria de esta sesión. Exporta el expediente para conservarlo.','Saved in this session’s memory. Export the dossier to retain it.'));}catch(_){notice(s,L('Revisa los campos obligatorios, fechas y valores. No se guardó ningún cambio.','Check required fields, dates and values. No change was saved.'));}},'zxa-primary');}
function signoffStatus(s,g){const sig=s.record.signoff;if(!sig)return L('Sin decisión formal registrada','No formal decision recorded');if(sig.fingerprint!==fingerprint(s.project,s.record))return L('Decisión anterior desactualizada: hay cambios en tareas o evidencias','Earlier decision is stale: tasks or evidence have changed');return (sig.decision==='accepted'&&g.ready?L('Aprobación declarada por ','Acceptance declared by '):L('No autorización declarada por ','Non-authorization declared by '))+sig.reviewer+' · '+sig.date+' · '+sig.reference;}
function evidenceEditor(s,g,e){const rs=sel([['unknown',L('Sin evidencia / no comprobado','Unverified')],['pass',L('Conforme según responsable','Pass as declared')],['fail',L('Incumplido según responsable','Failed as declared')]],e.result),ref=inp('text',e.reference),crit=ta(e.criterion||'',500),who=inp('text',e.reviewer,160),dt=inp('date',e.date),note=ta(e.note||'');
 return add(el('div','zxa-panel'),grid(field(L('Resultado declarado','Declared outcome'),rs),field(L('Fuente / documento / versión','Source / document / version'),ref),field(L('Responsable que lo confirma','Confirming person'),who),field(L('Fecha de evidencia (UTC)','Evidence date (UTC)'),dt)),field(L('Criterio y alcance aceptado','Acceptance criterion and scope'),crit),field(L('Observaciones / reservas','Notes / reservations'),note),formSave(s,()=>{s.record.evidence[g.id]=sanitizeEvidence({result:rs.value,reference:ref.value,criterion:crit.value,reviewer:who.value,date:dt.value,note:note.value});s.record.signoff=null;}));
}
function action(s,g){const title=L('Intervención de entrega: ','Delivery intervention: ')+gateName(g),body=(isEN()?g.act[1]:g.act[0])+L('\nRol sugerido: ','\nSuggested role: ')+(isEN()?g.role[1]:g.role[0])+L('\nProyecto: ','\nProject: ')+s.project.name,match=s.project.tasks.filter(t=>t.name.toLowerCase()===title.toLowerCase());
 const who=inp('text','',160),date=inp('date');date.removeAttribute('max');date.min=today();
 const x=add(el('div','zxa-item'),el('h4','',title),text(body),match.length?text(L('Ya existe una tarea con ese título: ','A task already has that title: ')+match.map(t=>t.id+' ('+statusName(t.status)+')').join(', '),'zxa-sub'):text(L('Propuesta, no se ha creado ninguna tarea.','Proposal only; no task has been created.')),row(btn(L('Copiar plan','Copy plan'),()=>copy(s,title+'\n'+body))));
 if(!match.length&&s.project.owned&&s.project.owner===s.account){add(x,grid(field(L('Asignado confirmado','Confirmed assignee'),who),field(L('Fecha límite propuesta','Proposed deadline'),date)),btn(L('Preparar tarea en Zacky','Prepare Zacky task'),()=>handoff(s,title,body,who.value,date.value),'zxa-primary'));}
 return x;
}
function handoff(s,title,detail,who,deadline){
 if(!guarded(s))return;who=bounded(who,160);deadline=day(deadline);
 if(!who||!deadline||deadline<today()){notice(s,L('Indica responsable y fecha límite válida.','Enter an assignee and valid deadline.'));return;}
 const local=localActive(),p=s.project,gate=w.ZackyLicenciasNavegacion;
 if(!p.owned||p.owner!==s.account||gate.puede?.('kanban')!==true||gate.puedeVista?.('board')!==true||!local||String(local.id)!==p.id||(local.clienteIdOrigen&&local.clienteIdOrigen!==p.owner)||local.esColaborativo===true){notice(s,L('Para preparar una tarea, selecciona este proyecto propio en el tablero y vuelve a abrir el agente. Puedes copiar el plan ahora.','To prepare a task, select this owned project on the board and reopen the agent. You can copy the plan now.'));return;}
 if(!Array.isArray(local.tasks)||[...local.tasks,...p.tasks].some(t=>bounded(t?.name,200).toLowerCase()===title.toLowerCase())){notice(s,L('Ya hay una tarea con ese título o los datos no están disponibles.','A task already has that title or data is unavailable.'));return;}
 const form=d.getElementById('createTaskForm'),modal=d.getElementById('createTaskModal'),name=d.getElementById('taskName'),desc=d.getElementById('taskDescription'),assignee=d.getElementById('taskAssignee'),due=d.getElementById('taskDeadline'),button=d.getElementById('newTaskBtn');
 if(!form||!modal||!name||!desc||!assignee||!due||!button||getComputedStyle(modal).display!=='none'||name.value.trim()||desc.value.trim()||assignee.value.trim()||[...form.querySelectorAll('input,textarea,select')].some(e=>e.type==='file'?e.files?.length:e.type==='checkbox'||e.type==='radio'?e.checked!==e.defaultChecked:e.tagName==='SELECT'?e.selectedIndex!==0:e.value!==e.defaultValue)){notice(s,L('El formulario de tarea está ocupado o no disponible. Copia el plan para utilizarlo manualmente.','The task form is occupied or unavailable. Copy the plan to use manually.'));return;}
 if(!w.confirm(L('¿Abrir Nueva tarea en '+p.name+'? No se guardará nada hasta que tú pulses Guardar.','Open New task in '+p.name+'? Nothing will be saved until you press Save.')))return;
 close(s);
 if(!safe()||localStorage.getItem('authToken')!==s.token||localActive()!==local)return;
 try{w.showView?.('board');if(localActive()!==local||!button.isConnected||button.disabled)throw Error('FORM');button.click();if(localActive()!==local||getComputedStyle(modal).display==='none')throw Error('FORM');name.value=title;desc.value=detail;assignee.value=who;due.value=deadline;name.focus();}catch(_){w.alert(L('No se abrió el formulario con seguridad. Utiliza Nueva tarea directamente.','Could not safely open the form. Use New task directly.'));}
}
function taskRows(tasks,max=60){
 const box=el('div','zxa-data'),table=el('table'),head=el('thead'),tr=el('tr');
 for(const col of [L('ID / tarea','ID / task'),L('Estado','Status'),L('Responsable','Assignee'),L('Fecha límite','Deadline'),L('Observación','Finding')])tr.append(el('th','',col));head.append(tr);table.append(head);const tbody=el('tbody');
 for(const t of tasks.slice(0,max)){const r=el('tr');for(const x of [t.id+' · '+t.name,statusName(t.status),t.assignee||'—',t.deadline||'—',t.invalid?L('Registro inconsistente','Inconsistent record'):t.overdue?L('Vencida','Past due'):'—'])r.append(el('td','',x));tbody.append(r);}table.append(tbody);box.append(table);if(tasks.length>max)box.append(text(L('Mostradas '+max+' de '+tasks.length+'. Exporta las evidencias para el detalle completo.','Showing '+max+' of '+tasks.length+'. Export evidence for full detail.')));return box;
}
function delivery(s){
 const p=s.project,r=s.record,g=gateResult(p,r),root=el('div'),ready=g.ready;const status=ready?L('LISTO PARA APROBACIÓN FORMAL','READY FOR FORMAL APPROVAL'):L('NO LISTO PARA ENTREGA','NOT READY FOR DELIVERY');
 add(root,add(el('div','zxa-hero'),pill(ready?'pass':g.failed?'fail':'unknown',status),el('h3','',p.name),text(ready?L('Todas las condiciones configuradas figuran conformes; requiere decisión humana.','All configured conditions are recorded as passing; human decision required.'):L('Corrige los incumplimientos y reúne evidencia faltante antes de autorizar.','Resolve failures and obtain missing evidence before authorization.')),text(signoffStatus(s,g))),grid(stat(L('Condiciones conformes','Passing conditions'),g.passed+' / 6',L('1 control de registro + 5 declaraciones','1 record check + 5 declarations'),'pass'),stat(L('Incumplidas','Failed'),g.failed,L('Requieren intervención','Require intervention'),'fail'),stat(L('Sin verificar','Unverified'),g.missing,L('No equivalen a aprobación','Do not count as approval'),'unknown'),stat(L('Tareas completas','Completed tasks'),g.completed+' / '+g.total,L('Datos guardados en Zacky','Saved Zacky records'))));
 const cond=panel(L('1. Condiciones de entrega y evidencias','1. Delivery conditions and evidence'));
 const td=add(el('div','zxa-item '+g.taskResult),row(el('h4','',''+L('Registro operativo de tareas','Operational task register')),pill(g.taskResult,stateName(g.taskResult))),text(L('Fuente: proyecto autorizado devuelto por el servidor. Todas las tareas registradas se consideran necesarias en esta evaluación conservadora. La finalización de tareas no acredita calidad ni aceptación.','Source: authorized project returned by the server. All recorded tasks are treated as required in this conservative check. Task completion does not prove quality or acceptance.')),text(L('Registros inconsistentes: ','Inconsistent records: ')+g.unknown));
 if(g.bad.length){const det=el('details');det.append(el('summary','',L('Ver tareas que bloquean ('+g.bad.length+')','View blocking tasks ('+g.bad.length+')')),taskRows(g.bad));td.append(det);}
 cond.append(td);
 for(const {g:criterion,e} of g.gates){const box=add(el('div','zxa-item '+e.result),row(el('h4','',gateName(criterion)),pill(e.result,stateName(e.result))),text(e.result==='unknown'?L('No consta evidencia válida.','No valid evidence on record.'):L('Declaración: ','Declaration: ')+e.reviewer+' · '+e.date+' · '+e.reference),e.result==='unknown'?null:text(e.criterion+(e.note?' / '+e.note:'')));const ed=el('details');ed.append(el('summary','',L('Registrar / revisar evidencia','Record / review evidence')),evidenceEditor(s,criterion,e));box.append(ed);cond.append(box);}
 root.append(cond);
 const plan=panel(L('2. Plan de intervención priorizado','2. Prioritized intervention plan'));
 if(ready)plan.append(text(L('Sin bloqueos en los controles configurados. Conserva el expediente y emite una decisión formal.','No blocking findings in the configured checks. Retain the dossier and issue a formal decision.')));
 else{
  if(g.taskResult!=='pass')plan.append(add(el('div','zxa-item fail'),el('h4','',L('Cerrar o corregir tareas registradas','Close or correct registered tasks')),text(L('Revisar las tareas bloqueantes con su responsable y fecha existentes. No duplicarlas; corregir su registro desde el tablero y volver a consultar.','Review blocking tasks with existing owners and dates. Do not duplicate them; correct their records in the board and refresh.')),btn(L('Copiar lista de bloqueos','Copy blockers'),()=>copy(s,g.bad.slice(0,150).map(t=>t.id+' · '+t.name+' · '+(t.assignee||'—')+' · '+(t.deadline||'—')).join('\n')+(g.bad.length>150?L('\nLista parcial; descarga el registro completo.','\nPartial list; download complete register.'):'')||L('Sin tareas registradas; validar alcance.','No tasks recorded; validate scope.')))));
  for(const {g:criterion,e} of [...g.gates].sort((a,b)=>Number(b.e.result==='fail')-Number(a.e.result==='fail')))if(e.result!=='pass')plan.append(action(s,criterion));
 }
 root.append(plan);
 const who=inp('text','',160),date=inp('date',today()),ref=inp('text','',300),decision=sel([['rejected',L('No autorizar / retener','Do not authorize / hold')],...(ready?[['accepted',L('Registrar aprobación humana','Record human approval')]]:[])]);
 root.append(panel(L('3. Decisión humana y expediente','3. Human decision and dossier'),text(L('La decisión es una declaración documental de la persona responsable; Zacky no emite certificación independiente. Si cambian las evidencias o tareas, la decisión anterior pierde vigencia.','The decision is a documentary declaration by the responsible person; Zacky does not issue independent certification. Changed evidence or tasks invalidate the earlier decision.')),grid(field(L('Decisión','Decision'),decision),field(L('Responsable autorizado','Authorized reviewer'),who),field(L('Fecha','Date'),date),field(L('Referencia de acta / autorización','Minutes / authorization reference'),ref)),formSave(s,()=>{if(!bounded(who.value,160)||!day(date.value)||date.value>today()||!bounded(ref.value,300)||decision.value==='accepted'&&!gateResult(p,r).ready)throw Error('SIGNOFF');r.signoff={decision:decision.value,reviewer:bounded(who.value,160),date:date.value,reference:bounded(ref.value,300),fingerprint:fingerprint(p,r)};}),row(btn(L('Emitir informe ejecutivo PDF','Issue executive PDF report'),()=>deliveryReport(s),'zxa-primary'),btn(L('Descargar registro completo de tareas','Download complete task register'),()=>taskExport(s)))));
 return root;
}
function taskExport(s){const p=s.project;const esc=x=>{let v=String(x??'');if(/^[\s]*[=+\-@]|^[\t\r\n]/.test(v))v="'"+v;return '"'+v.replace(/"/g,'""')+'"';};const rows=[['id','name','status','assignee','deadline','progress','invalid','overdue'],...p.tasks.map(t=>[t.id,t.name,t.status,t.assignee,t.deadline,t.progress,t.invalid,t.overdue])];download(s,'ZACKY-evidencias-tareas.csv','\ufeff'+rows.map(r=>r.map(esc).join(';')).join('\r\n'),'text/csv;charset=utf-8');}
function deliveryReport(s){if(!guarded(s))return;const g=gateResult(s.project,s.record),lines=reportHeader(s,L('Dictamen de preparación de entrega','Delivery readiness report'));
 lines.push('',g.ready?L('DICTAMEN: LISTO PARA APROBACIÓN FORMAL','VERDICT: READY FOR FORMAL APPROVAL'):L('DICTAMEN: NO LISTO PARA ENTREGA','VERDICT: NOT READY FOR DELIVERY'),L('Condiciones conformes: ','Passing conditions: ')+g.passed+'/6 · '+L('incumplidas: ','failed: ')+g.failed+' · '+L('sin verificar: ','unverified: ')+g.missing,signoffStatus(s,g),'',L('CONTROL DE REGISTRO OPERATIVO','OPERATIONAL RECORD CHECK'),stateName(g.taskResult)+' · '+g.completed+'/'+g.total+' · '+L('inconsistencias: ','inconsistencies: ')+g.unknown,L('Fuente: registro del servidor, no prueba de entrega física.','Source: server record, not proof of physical delivery.'),'');
 for(const {g:c,e} of g.gates)lines.push(gateName(c)+' — '+stateName(e.result),e.result==='unknown'?L('Sin evidencia documentada.','No documented evidence.'):L('Declaración humana: ','Human declaration: ')+e.reviewer+' | '+e.date+' | '+e.reference,e.criterion||'',e.note||'',e.result!=='pass'?(isEN()?c.act[1]:c.act[0])+' · '+L('Rol sugerido: ','Suggested role: ')+(isEN()?c.role[1]:c.role[0]):'','');
 lines.push(L('TAREAS BLOQUEANTES / INTERVENCIÓN','BLOCKING TASKS / INTERVENTION'),...g.bad.map(t=>t.id+' | '+t.name+' | '+statusName(t.status)+' | '+(t.assignee||'—')+' | '+(t.deadline||'—')+(t.invalid?L(' | Registro inconsistente',' | Inconsistent record'):'')));
 
 lines.push('',L('Próximos pasos: resolver incumplimientos, registrar fuentes y responsables, actualizar el registro y emitir nuevamente. No sustituye aceptación contractual ni auditoría independiente.','Next steps: resolve failures, record sources and reviewers, refresh the register and reissue. Does not replace contractual acceptance or independent audit.'));
 pdf(s,L('Informe ejecutivo de preparación de entrega','Executive delivery readiness report'),lines);
}
function metricForm(s,m=null){const r=s.record,existing=m||{},name=inp('text',existing.name,150),cat=sel(categories(),existing.category),unit=inp('text',existing.unit,45),dir=sel([['higher',L('Mayor es mejor','Higher is better')],['lower',L('Menor es mejor','Lower is better')]],existing.direction),owner=inp('text',existing.owner,150),basis=ta(existing.basis||'',350),base=inp('number',existing.baseline),baseDate=inp('date',existing.baselineDate),baseSource=inp('text',existing.baselineSource,300),target=inp('number',existing.target),targetDate=inp('date',existing.targetDate),targetSource=inp('text',existing.targetSource,300);targetDate.removeAttribute('max');
 return add(el('div','zxa-panel'),grid(field(L('Indicador de negocio','Business metric'),name),field(L('Categoría','Category'),cat),field(L('Unidad','Unit'),unit),field(L('Sentido de mejora','Improvement direction'),dir),field(L('Responsable de valor','Value owner'),owner)),field(L('Definición comparable: fórmula, población, período','Comparable definition: formula, population, period'),basis),grid(field(L('Línea base','Baseline'),base),field(L('Fecha base','Baseline date'),baseDate),field(L('Fuente base','Baseline source'),baseSource),field(L('Meta aprobada','Approved target'),target),field(L('Fecha objetivo','Target date'),targetDate),field(L('Fuente / aprobación de meta','Target approval source'),targetSource)),formSave(s,()=>{if(!m&&r.metrics.length>=40)throw Error('LIMIT');if(m&&m.observations.length&&!w.confirm(L('Cambiar la definición, base o meta puede invalidar la comparabilidad de las mediciones previas. Se conservarán como no comparables hasta revisarlas.','Changing definition, baseline or target may invalidate earlier observations. They will be retained as non-comparable until reviewed.')))throw Error('CANCEL');const v=metricInput({id:m?.id||uid(),name:name.value,category:cat.value,unit:unit.value,direction:dir.value,owner:owner.value,basis:basis.value,baseline:base.value,baselineDate:baseDate.value,baselineSource:baseSource.value,target:target.value,targetDate:targetDate.value,targetSource:targetSource.value,observations:m?.observations.map(o=>({...o,comparable:false}))||[]},r.goLive);if(m)r.metrics=r.metrics.map(x=>x.id===m.id?v:x);else r.metrics.push(v);}));
}
function obsForm(s,m){const date=inp('date',today()),val=inp('number'),source=inp('text','',300),[comparable,check]=checkbox(L('Confirmo misma definición, población, período y unidad de medición','I confirm the same definition, population, period and measurement unit'));
 return add(el('div','zxa-panel'),grid(field(L('Fecha de medición','Measurement date'),date),field(L('Valor real observado','Observed actual value'),val),field(L('Fuente: reporte / registro / versión','Source: report / register / version'),source)),check,formSave(s,()=>{if(m.observations.length>=120||m.observations.some(o=>o.date===date.value))throw Error('DUP');m.observations.push(observationInput({date:date.value,value:val.value,source:source.value,comparable:comparable.checked},s.record.goLive));m.observations.sort((a,b)=>a.date.localeCompare(b.date));}));
}
function metricCard(s,m){
 const z=metricResult(m),card=add(el('div','zxa-item'),row(el('h4','',m.name),pill(z.status,stateName(z.status))),text((categories().find(c=>c[0]===m.category)?.[1]||m.category)+' · '+m.unit+' · '+m.owner+' · '+(m.direction==='higher'?L('Mayor es mejor','Higher is better'):L('Menor es mejor','Lower is better'))),grid(stat(L('Línea base','Baseline'),fnum(m.baseline)+' '+m.unit,m.baselineDate),stat(L('Último real comparable','Latest comparable actual'),z.latest?fnum(z.latest.value)+' '+m.unit:'—',z.latest?.date||L('No disponible','Unavailable')),stat(L('Meta','Target'),fnum(m.target)+' '+m.unit,m.targetDate),stat(L('Meta alcanzada','Target progress'),pct(z.attainment),L('Mejora observada: ','Observed improvement: ')+pct(z.improvement))));
 const track=el('div','zxa-track');const fill=el('div','zxa-fill');fill.style.width=Math.max(0,Math.min(100,z.attainment??0))+'%';track.append(fill);if(z.attainment!==null)card.append(track);card.append(text(L('Brecha restante: ','Remaining gap: ')+(z.gap===null?'—':fnum(z.gap)+' '+m.unit)+' · '+L('Definición: ','Definition: ')+m.basis));
 if(z.status!=='attained'){const next=z.status==='missing'||z.status==='stale'?L('Solicitar al responsable una medición comparable y su fuente.','Request a comparable measurement and source from the owner.'):L('Contrastar la brecha con el responsable, identificar causa operativa y aprobar acción de recuperación con fecha de revisión.','Review the gap with the owner, identify operational cause and approve a recovery action with a review date.');const title=L('Recuperación de valor: ','Value recovery: ')+m.name,body=next+'\n'+L('Responsable: ','Owner: ')+m.owner+'\n'+L('Meta: ','Target: ')+fnum(m.target)+' '+m.unit+' · '+m.targetDate+'\n'+L('Brecha: ','Gap: ')+(z.gap===null?'—':fnum(z.gap)+' '+m.unit);card.append(text(L('Intervención sugerida: ','Suggested intervention: ')+next),btn(L('Copiar intervención de valor','Copy value intervention'),()=>copy(s,title+'\n'+body)));if(s.project.owned&&s.project.owner===s.account&&!s.project.tasks.some(t=>t.name.toLowerCase()===title.toLowerCase())){const who=inp('text',m.owner,160),due=inp('date');due.removeAttribute('max');due.min=today();card.append(grid(field(L('Asignado confirmado','Confirmed assignee'),who),field(L('Fecha límite propuesta','Proposed deadline'),due)),btn(L('Preparar tarea de recuperación','Prepare recovery task'),()=>handoff(s,title,body,who.value,due.value),'zxa-primary'));}}
 const det=el('details');det.append(el('summary','',L('Historial de mediciones y referencias ('+m.observations.length+')','Measurement history and references ('+m.observations.length+')')),text(L('Base: ','Baseline: ')+m.baselineSource+' · '+L('Meta: ','Target: ')+m.targetSource));
 for(const o of m.observations){const op=add(el('div','zxa-item'),row(el('strong','',o.date+' · '+fnum(o.value)+' '+m.unit),pill(o.comparable?'pass':'unknown',o.comparable?L('Comparable','Comparable'):L('No comparable','Not comparable'))),text(o.source),row(btn(o.comparable?L('Marcar no comparable','Mark non-comparable'):L('Confirmar comparabilidad','Confirm comparability'),()=>{if(!guarded(s))return;if(!o.comparable&&!w.confirm(L('¿Confirmas que esta medición corresponde a la definición vigente?','Confirm that this measurement matches the current definition?')))return;o.comparable=!o.comparable;render(s);}),btn(L('Eliminar medición','Remove measurement'),()=>{if(guarded(s)&&w.confirm(L('¿Eliminar esta medición del expediente de sesión?','Remove this measurement from the session dossier?'))){m.observations=m.observations.filter(x=>x!==o);render(s);}})));det.append(op);}
 card.append(det);const obs=el('details');obs.append(el('summary','',L('Registrar medición real','Record actual measurement')),obsForm(s,m));card.append(obs);const edit=el('details');edit.append(el('summary','',L('Editar definición o meta','Edit definition or target')),metricForm(s,m));card.append(edit,btn(L('Eliminar indicador','Remove metric'),()=>{if(guarded(s)&&w.confirm(L('¿Eliminar este indicador y sus mediciones del expediente?','Remove this metric and its measurements from the dossier?'))){s.record.metrics=s.record.metrics.filter(x=>x.id!==m.id);render(s);}}));return card;
}
function analyst(s){
 const r=s.record,root=el('div'),results=r.metrics.map(m=>metricResult(m)),met=results.filter(z=>z.status==='attained').length,missing=results.filter(z=>['missing','stale'].includes(z.status)).length,gaps=results.filter(z=>z.status==='gap').length;
 root.append(add(el('div','zxa-hero'),el('h3','',L('¿La entrega produjo el beneficio esperado?','Did delivery produce the expected value?')),text(s.project.name+' · '+L('Resultados operativos posteriores a entrega, no avance del Gantt ni EVM.','Post-delivery business outcomes, not Gantt progress or EVM.')),text(L('Las mediciones son declaraciones con referencias; no se presume causalidad ni se inventan euros.','Measurements are declarations with references; causality and monetary values are not assumed.'))),grid(stat(L('Indicadores registrados','Registered metrics'),r.metrics.length,L('Plan de beneficios','Benefits plan')),stat(L('Metas alcanzadas','Targets attained'),met,L('Última medición comparable','Latest comparable measurement'),'pass'),stat(L('Brechas vencidas','Overdue gaps'),gaps,L('Requieren recuperación','Require recovery'),'fail'),stat(L('Sin medición vigente','No current measurement'),missing,L('No evaluables o pendientes','Unavailable or due'),'unknown')));
 const launch=inp('date',r.goLive),source=inp('text',r.goLiveSource,300);
 root.append(panel(L('1. Puesta en operación confirmada','1. Confirmed go-live'),grid(field(L('Fecha real de puesta en operación','Actual go-live date'),launch),field(L('Fuente / acta de entrega','Source / handover record'),source)),formSave(s,()=>{const v=day(launch.value);if(!v||v>today()||!bounded(source.value,300))throw Error('DATE');if((r.metrics.length||r.roi)&&v!==r.goLive)throw Error('PLAN');r.goLive=v;r.goLiveSource=bounded(source.value,300);}),text(r.metrics.length||r.roi?L('La fecha queda protegida al registrar indicadores o ROI para conservar la comparabilidad.','The date is protected once metrics or ROI are recorded to preserve comparability.'):L('La fecha se declara explícitamente: completar tareas no demuestra puesta en operación.','The date is explicitly declared: task completion does not prove go-live.'))));
 if(r.goLive){const checks=panel(L('2. Agenda de revisiones 30 · 60 · 90 · 365 días','2. 30 · 60 · 90 · 365-day reviews'));const due=grid();for(const n of [30,60,90,365]){const date=dayPlus(r.goLive,n),covered=r.metrics.filter(m=>m.observations.some(o=>o.comparable&&o.date>=date&&o.date<dayPlus(date,15))).length;due.append(stat(L('Día ','Day ')+n,date,date>today()?L('Programada','Scheduled'):covered===r.metrics.length&&r.metrics.length?L('Todos con medición en ventana de 15 días','All measured in 15-day window'):L('Revisión pendiente: ','Review due: ')+covered+'/'+r.metrics.length,date>today()?'':covered===r.metrics.length&&r.metrics.length?'pass':'unknown'));}checks.append(due,text(L('Ventana de control: desde el día objetivo hasta 14 días posteriores. Agenda informativa, sin notificaciones ni cambios automáticos.','Review window: milestone date through 14 following days. Informational schedule; no automatic notifications or changes.')));root.append(checks);}
 const metrics=panel(L('3. Indicadores, fuentes y recuperación de valor','3. Metrics, sources and value recovery'));
 if(!r.goLive)metrics.append(text(L('Registra primero la fecha real de puesta en operación.','First record the actual go-live date.')));else{const addM=el('details');addM.append(el('summary','',L('Añadir indicador de negocio','Add business metric')),metricForm(s));metrics.append(addM);for(const m of r.metrics)metrics.append(metricCard(s,m));}
 root.append(metrics);
 if(r.goLive){const roi=r.roi||{},cur=inp('text',roi.currency,3),benefit=inp('number',roi.benefit),cost=inp('number',roi.cost),start=inp('date',roi.start),end=inp('date',roi.end),src=inp('text',roi.source,400),who=inp('text',roi.reviewer,150),[conf,check]=checkbox(L('Confirmo beneficios brutos realizados y costes reales comparables, misma moneda y período. No he duplicado componentes.','I confirm comparable realized gross benefits and actual costs, same currency and period. No double-counting.'),roi.confirmed===true);cost.min='0.000000001';const result=roiResult(r.roi);
 const rp=panel(L('4. ROI realizado documentado (opcional)','4. Documented realized ROI (optional)'),result?grid(stat(L('Beneficio neto declarado','Declared net benefit'),fnum(result.net)+' '+roi.currency,roi.start+' → '+roi.end),stat(L('ROI observado','Observed ROI'),pct(result.roi),L('No implica causalidad','Does not imply causality'),result.roi>=0?'pass':'fail')):text(L('No disponible: sin datos monetarios confirmados.','Unavailable: no confirmed monetary inputs.')),grid(field(L('Moneda ISO (ej. EUR)','ISO currency (e.g. EUR)'),cur),field(L('Beneficios brutos realizados','Realized gross benefits'),benefit),field(L('Coste real relevante (>0)','Relevant actual cost (>0)'),cost),field(L('Inicio del período','Period start'),start),field(L('Fin del período','Period end'),end),field(L('Fuente financiera','Financial source'),src),field(L('Responsable de validación','Validating person'),who)),check,formSave(s,()=>{r.roi=roiInput({currency:cur.value,benefit:benefit.value,cost:cost.value,start:start.value,end:end.value,source:src.value,reviewer:who.value,confirmed:conf.checked},r.goLive);}),text(L('ROI = (beneficios brutos realizados − costes reales relevantes) / costes × 100. No convierte horas en dinero ni evalúa rentabilidad prevista.','ROI = (realized gross benefits − relevant actual costs) / costs × 100. Does not convert hours into money or assess forecast profitability.')));
 if(r.roi)rp.append(btn(L('Quitar ROI declarado','Remove declared ROI'),()=>{if(guarded(s)&&w.confirm(L('¿Quitar datos monetarios de este expediente?','Remove monetary data from this dossier?'))){r.roi=null;render(s);}}));root.append(rp);}
 root.append(panel(L('5. Entregable para comité de dirección','5. Leadership deliverable'),text(L('Informe consolidado de valor, fuentes, evolución, brechas, próximos controles y ROI solo si se puede calcular.','Consolidated value, sources, trend, gaps, next reviews and ROI only if calculable.')),btn(L('Emitir informe de valor PDF','Issue value PDF report'),()=>valueReport(s),'zxa-primary')));
 return root;
}
function valueReport(s){if(!guarded(s))return;const r=s.record,lines=reportHeader(s,L('Informe de realización de beneficios','Benefits realization report'));lines.push('',L('Puesta en operación declarada: ','Declared go-live: ')+(r.goLive||L('No consta','Not recorded'))+' · '+r.goLiveSource,L('Indicadores: ','Metrics: ')+r.metrics.length,L('Fuente: declaraciones humanas con referencias. No atribuye causalidad a la implantación.','Source: human declarations with references. Does not attribute causality to implementation.'),'');
 if(!r.metrics.length)lines.push(L('No hay indicadores definidos; no puede comprobarse valor realizado.','No metrics defined; realized value cannot be verified.'));
 for(const m of r.metrics){const z=metricResult(m);lines.push(m.name+' · '+m.category+' · '+m.unit+' · '+stateName(z.status),L('Responsable: ','Owner: ')+m.owner,L('Definición: ','Definition: ')+m.basis,L('Base: ','Baseline: ')+fnum(m.baseline)+' '+m.unit+' · '+m.baselineDate+' · '+m.baselineSource,L('Meta: ','Target: ')+fnum(m.target)+' '+m.unit+' · '+m.targetDate+' · '+m.targetSource,L('Real comparable: ','Comparable actual: ')+(z.latest?fnum(z.latest.value)+' '+m.unit+' · '+z.latest.date+' · '+z.latest.source:'—'),L('Cumplimiento de meta: ','Target attainment: ')+pct(z.attainment)+' · '+L('mejora: ','improvement: ')+pct(z.improvement)+' · '+L('brecha: ','gap: ')+(z.gap===null?'—':fnum(z.gap)+' '+m.unit),L('Historial declarado:','Declared history:'),...m.observations.map(o=>o.date+' | '+fnum(o.value)+' '+m.unit+' | '+(o.comparable?L('Comparable','Comparable'):L('No comparable','Not comparable'))+' | '+o.source),z.status==='attained'?L('Acción: mantener y volver a medir.','Action: sustain and remeasure.'):L('Acción: responsable revisa fuente y brecha, propone medida y fecha de control.','Action: owner reviews source and gap, proposes intervention and review date.'),'');}
 if(r.goLive)for(const n of [30,60,90,365])lines.push(L('Revisión día ','Day review ')+n+': '+dayPlus(r.goLive,n));
 const x=roiResult(r.roi);lines.push('',L('ROI OBSERVADO','OBSERVED ROI'),x?L('Beneficio bruto: ','Gross benefit: ')+fnum(r.roi.benefit)+' '+r.roi.currency+' | '+L('Costes: ','Costs: ')+fnum(r.roi.cost)+' '+r.roi.currency+' | '+L('Beneficio neto: ','Net benefit: ')+fnum(x.net)+' | ROI: '+pct(x.roi):L('No disponible: faltan importes confirmados.','Unavailable: confirmed amounts missing.'),r.roi?r.roi.start+' → '+r.roi.end+' · '+r.roi.reviewer+' · '+r.roi.source:'',L('No se promedian unidades heterogéneas; no se proyectan ahorros ni se atribuye causalidad.','Heterogeneous units are not averaged; savings are not projected and causality is not inferred.'));
 pdf(s,L('Informe ejecutivo de realización de valor','Executive value realization report'),lines);
}
function render(s){if(!valid(s)||!s.project||!s.record)return;s.dirty=false;s.content.replaceChildren(s.agent===1?delivery(s):analyst(s),panel(L('Expediente y trazabilidad','Dossier and traceability'),text(L('Los registros del proyecto se consultan en el servidor. Las nuevas evidencias, decisiones y mediciones se conservan solo durante esta sesión; exporta el JSON para retomarlas después. Importación restringida a la misma cuenta y proyecto.','Project records are read from the server. New evidence, decisions and measurements are retained only during this session; export JSON to resume later. Import is restricted to the same account and project.')),row(btn(L('Exportar expediente JSON','Export dossier JSON'),()=>exportRecord(s)),btn(L('Importar expediente JSON','Import dossier JSON'),()=>importRecord(s)))));}
w.ZackyAI4DAssurance=Object.freeze({open});
// Both existing 4D renderers use these two entry points; leave their event wiring/style untouched.
w.abrirPMAgent=()=>open(1);
w.abrirAnalistaAgent=()=>open(3);
})();
