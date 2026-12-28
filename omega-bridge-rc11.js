'use strict';
(function(root){
 const ORIGIN='https://thejacksonssolutions.netlify.app', API='https://mi-sistema-proyectos-backend-4.onrender.com/api/omega/projects';
 let session=null;
 const token=()=>{try{return localStorage.getItem('authToken')}catch(_){return null}};
 const allowed=()=>{try{const g=root.ZackyLicenciasNavegacion;return g?.modo==='nuevo'&&g.estado?.()?.plan==='premium'&&g.puede('omegaDataIntelligence')===true}catch(_){return false}};
 const lang=()=>{try{return (document.querySelector('#pmVirtualPanel .zacky359k-family')?.textContent.trim()==='Direction'||(!document.querySelector('#pmVirtualPanel .zacky359k-family')&&localStorage.getItem('preferredLanguage')==='en'))?'en':'es'}catch(_){return 'es'}};
 const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v))return null;const x=v.slice(0,10),d=new Date(x+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x?x:null};
 const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):null;
// RC43: independent earned-effort readout from the full authorized saved task list.
// This is not a frozen baseline or accounting EVM. No fabricated zero progress or costs.
 function earnedEffort43(tasks,now){
  const cutoff=now.toISOString().slice(0,10),day=86400000,today=Date.parse(cutoff+'T00:00:00Z');
  const safe=v=>Number.isFinite(v)&&Math.abs(v)<=Number.MAX_SAFE_INTEGER?v:null;
  const hours=v=>{const n=number(v);return n!==null&&n<=1e9?n:null;};
  let bac=0,pv=0,ev=0,ac=0,estimated=0,logged=0,scheduled=0,progressed=0;
  for(const t of tasks){
   const e=hours(t.estimatedTime),a=hours(t.timeLogged),s=date(t.startDate),d=date(t.deadline),p=number(t.progress);
   const progress=t.status==='completed'?100:['pending','inProgress','overdue'].includes(t.status)&&p!==null&&p<=100?p:null;
   if(e!==null){estimated++;bac+=e;}
   if(a!==null){logged++;ac+=a;}
   if(e!==null&&s&&d&&s<=d){const start=Date.parse(s+'T00:00:00Z'),end=Date.parse(d+'T00:00:00Z');scheduled++;pv+=e*Math.max(0,Math.min(1,(today-start+day)/(end-start+day)));}
   if(e!==null&&progress!==null){progressed++;ev+=e*progress/100;}
  }
  const n=tasks.length,full=(v,c)=>n>0&&c===n?safe(v):null;
  const b=full(bac,estimated),v=full(pv,scheduled),g=full(ev,progressed),a=full(ac,logged);
  return {cutoff,n,estimated,logged,scheduled,progressed,bac:b,pv:v,ev:g,ac:a};
 }

 function normalize(projects,now=new Date()){
  if(!Array.isArray(projects)||projects.length>2000)throw Error('PROJECTS');
  const day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const seen=new Set(),used=new Set();let total=0,detailRemaining=2000;
  return projects.map((p,i)=>{
   if(!p||typeof p.clienteIdOrigen!=='string'||!p.clienteIdOrigen||!['string','number'].includes(typeof p.id)||!String(p.id)||!Array.isArray(p.tasks)||p.tasks.some(t=>!t||typeof t!=='object'||Array.isArray(t)))throw Error('SCHEMA');
   const key=JSON.stringify([p.clienteIdOrigen,String(p.id)]);if(seen.has(key))throw Error('DUPLICATE');seen.add(key);
   let name=typeof p.name==='string'&&p.name.trim()?p.name.trim().slice(0,90):'Project '+(i+1),base=name,n=2;while(used.has(name))name=base+' ('+(n++)+')';used.add(name);
   const tasks=p.tasks;total+=tasks.length;if(total>100000)throw Error('LIMIT');
   const done=tasks.filter(t=>t.status==='completed').length,dated=tasks.filter(t=>date(t.deadline)).length;
   const hours=k=>{const values=tasks.map(t=>number(t[k]));if(values.some(v=>v===null))return null;const sum=values.reduce((a,b)=>a+b,0);return Number.isFinite(sum)?sum:null};

   // RC25: bounded, authorized task detail; no account IDs, assignees, notes or tokens.
   const count=Math.min(tasks.length,100,detailRemaining),refs=new Map(),duplicateIds=new Set();
   const taskKey=v=>typeof v==='string'&&v.length>0&&v.length<=128||typeof v==='number'&&Number.isSafeInteger(v)?String(v):null;
   for(let j=0;j<tasks.length;j++){const k=taskKey(tasks[j].id);if(k===null)continue;if(refs.has(k))duplicateIds.add(k);else refs.set(k,j+1);}
   const detail=tasks.slice(0,count).map((t,j)=>{
    const deps=Array.isArray(t.dependencies)?[]:null;let depUnresolved=0;
    if(deps){const unique=new Set();for(const value of t.dependencies.slice(0,500)){const k=taskKey(value);if(k===null){depUnresolved++;continue;}if(unique.has(k))continue;unique.add(k);const ref=refs.get(k);if(!ref||duplicateIds.has(k)||ref>count||ref===j+1||deps.length>=100){depUnresolved++;continue;}deps.push(ref);}depUnresolved+=Math.max(0,t.dependencies.length-500);}

    const est=number(t.estimatedTime),logged=number(t.timeLogged),progress=number(t.progress),due=date(t.deadline);
    const status=t.status==='completed'?'done':due&&due<day?'late':'open';
    const days=due?(Date.parse(due+'T00:00:00Z')-Date.parse(day+'T00:00:00Z'))/86400000:null;
    return {ref:j+1,deps,depUnresolved,name:typeof t.name==='string'?t.name.slice(0,100):'',est:est!==null&&est<=1e9?est:null,logged:logged!==null&&logged<=1e9?logged:null,progress:status==='done'?100:progress!==null&&progress<=100?progress:null,days,status};
   });detailRemaining-=detail.length;
   return {evm43:earnedEffort43(tasks,now),taskDetail:detail,name,month:day.slice(0,7),source:'ZACKY API / authorized saved projects',tasks:tasks.length,done,dated,late:tasks.filter(t=>t.status!=='completed'&&date(t.deadline)&&date(t.deadline)<day).length,hours:hours('estimatedTime'),logged:hours('timeLogged'),budget:null,cost:null,forecast:null,missing:null};
  });
 }
 // RC-OMEGA-21: owner-only financial configuration; never real accounting costs.
 function financialConfig(body,id,row){
  if(body?.success!==true||body.projectId!==id||typeof body.configured!=='boolean')return {state:'unavailable'};
  if(!body.configured)return {state:'unconfigured'};
  const c=body.costConfig,valid=(v,min=0,max=1e12)=>typeof v==='number'&&Number.isFinite(v)&&v>=min&&v<=max;
  if(!c||!valid(c.costPerHour,.01)||!valid(c.overheadPercentage,0,100)||typeof c.currency!=='string'||!(/^[A-Z]{3}$/).test(c.currency)||!Array.isArray(c.roles)||c.roles.length>200||!c.roles.every(r=>r&&valid(r.costPerHour))||!Array.isArray(c.fixedCosts)||c.fixedCosts.length>200||!c.fixedCosts.every(r=>r&&valid(r.amount)))return {state:'unavailable'};
  const fixed=c.fixedCosts.reduce((s,r)=>s+r.amount,0),rate=c.costPerHour,overhead=c.overheadPercentage,roles=c.roles.length;
  const safe=v=>Number.isFinite(v)&&v>=0&&v<=Number.MAX_SAFE_INTEGER?v:null;
  const plannedLabor=!roles&&row.tasks>0&&row.hours!==null?safe(row.hours*rate):null;
  const loggedLabor=!roles&&row.tasks>0&&row.logged!==null?safe(row.logged*rate):null;
  const plannedModel=plannedLabor!==null?safe((plannedLabor+fixed)*(1+overhead/100)):null;
  return {state:'configured',currency:c.currency,rate,overhead,fixed,roles,plannedLabor,loggedLabor,plannedModel};
 }
 async function enrichFinancial(projects,rows,t,active,signal,request=fetch){
  // Only projects explicitly identified by the authorized reader as owned. No local defaults or collaborator config.
  const candidates=[];
  for(let i=0;i<rows.length;i++){
   const p=projects[i],id=String(p.id);
   rows[i].finance={state:p.esColaborativo===false?'unavailable':'not_owned'};
   if(p.esColaborativo===false&&/^[A-Za-z0-9_-]{1,128}$/.test(id))candidates.push({i,id});
  }
  // Bound requests and parallelism. A missing financial source never invalidates the operational snapshot.
  const duplicates=new Set(),ids=new Set();for(const p of candidates){if(ids.has(p.id))duplicates.add(p.id);ids.add(p.id);}
  const eligible=candidates.filter(p=>!duplicates.has(p.id));
  for(const p of eligible.slice(20))rows[p.i].finance={state:'limit'};
  const queue=eligible.slice(0,20);let cursor=0;
  async function worker(){while(active()&&!signal.aborted&&cursor<queue.length){
   const {i,id}=queue[cursor++];
   try{
    const response=await request('https://mi-sistema-proyectos-backend-4.onrender.com/api/configs/evm-financial/'+encodeURIComponent(id),{method:'GET',headers:{Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
    if(!active()||signal.aborted)return;
    if(response.status===401){rows[i].finance={state:'unavailable'};continue;}
    if(response.status===403||response.status===404){rows[i].finance={state:'denied'};continue;}
    if(!response.ok)continue;
    const body=await response.json();if(!active()||signal.aborted)return;
    rows[i].finance=financialConfig(body,id,rows[i]);
   }catch(_){/* keep unavailable; never replace with zero */}
  }}
  await Promise.all(Array.from({length:Math.min(4,queue.length)},worker));
 }
 // RC31: historical series of own, authorized projects; no tokens/IDs in the iframe.
 function historyData(body,id){
  const day=v=>typeof v==='string'&&date(v)===v?Date.parse(v+'T00:00:00Z'):NaN;
  const count=(v,max)=>Number.isSafeInteger(v)&&v>=0&&v<=max;
  if(body?.success!==true||body.projectId!==id||body.source!=='projectSnapshots_operational'||body.timezone!=='UTC'||!Number.isFinite(day(body.from))||!Number.isFinite(day(body.to))||day(body.to)-day(body.from)!==89*86400000||!Array.isArray(body.rows)||body.rows.length>90||!count(body.received,180)||!count(body.invalid,180)||!count(body.ambiguous,180)||body.rows.length+body.invalid+body.ambiguous!==body.received)return {state:'unavailable'};
  let last='';const rows=[];
  for(const r of body.rows){
   if(!r||!Number.isFinite(day(r.date))||r.date<body.from||r.date>body.to||r.date<=last||!count(r.tasks,10000)||!count(r.knownStatus,r.tasks)||!count(r.openDated,r.knownStatus)||!count(r.lateObserved,r.openDated))return {state:'unavailable'};
   if(r.knownStatus===r.tasks){if(!count(r.done,r.tasks)||r.open!==r.tasks-r.done||r.openDated>r.open||(r.openDated===r.open?r.late!==r.lateObserved:r.late!==null))return {state:'unavailable'};}
   else if(r.done!==null||r.open!==null||r.late!==null)return {state:'unavailable'};
   last=r.date;rows.push({date:r.date,tasks:r.tasks,done:r.done,open:r.open,knownStatus:r.knownStatus,openDated:r.openDated,late:r.late,lateObserved:r.lateObserved});
  }
  return {state:'ready',from:body.from,to:body.to,received:body.received,invalid:body.invalid,ambiguous:body.ambiguous,rows};
 }
 async function enrichHistory(projects,rows,t,active,signal,request=fetch){
  const candidates=[],counts=new Map();
  for(let i=0;i<rows.length;i++){
   const p=projects[i],id=String(p.id);rows[i].history={state:p.esColaborativo===false?'unavailable':'not_owned'};
   if(p.esColaborativo===false&&/^[A-Za-z0-9_-]{1,128}$/.test(id)){candidates.push({i,id});counts.set(id,(counts.get(id)||0)+1);}
  }
  const eligible=candidates.filter(p=>counts.get(p.id)===1),queue=eligible.slice(0,8);for(const p of eligible.slice(8))rows[p.i].history={state:'limit'};
  let cursor=0;
  async function worker(){while(active()&&!signal.aborted&&cursor<queue.length){
   const {i,id}=queue[cursor++];
   try{
    const response=await request('https://mi-sistema-proyectos-backend-4.onrender.com/api/omega/history?projectId='+encodeURIComponent(id),{method:'GET',headers:{Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal});
    if(!active()||signal.aborted)return;
    if(response.status===401||response.status===403||response.status===404){rows[i].history={state:'denied'};continue;}
    if(response.status===409){rows[i].history={state:'limit'};continue;}
    if(!response.ok)continue;
    const body=await response.json();if(!active()||signal.aborted)return;rows[i].history=historyData(body,id);
   }catch(_){/* never replace unavailable history with zero */}
  }}
  await Promise.all(Array.from({length:Math.min(2,queue.length)},worker));
 }

 function close(){const s=session;if(!s)return;session=null;clearInterval(s.timer);s.ctl?.abort();s.scienceCtl?.abort();s.coverageCtl?.abort();s.port?.close();s.root.remove();if(s.button?.isConnected)s.button.focus()}
 function open(){
  if(session)return;if(!allowed()||root.location.origin!==ORIGIN||!token()){alert(lang()==='en'?'Verified Premium on the official ZACKY domain is required.':'Se requiere PREMIUM verificado en el dominio oficial de ZACKY.');return}
  const t=token(),l=lang(),en=l==='en';
  const overlay=document.createElement('section');overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','OMEGA DATA INTELLIGENCE');overlay.style.cssText='position:fixed;inset:0;z-index:2147482000;background:#081321;display:flex;flex-direction:column';
  const top=document.createElement('div');top.style.cssText='display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding:8px 14px;background:#102033;color:#e5c27b;font:13px Segoe UI,Arial;border-bottom:1px solid #856e49';
  const label=document.createElement('span');label.style.flex='1';
  const make=(text,handler)=>{const b=document.createElement('button');b.type='button';b.textContent=text;b.style.cssText='padding:8px 14px;border:1px solid #8a82bc;border-radius:7px;background:#27294d;color:white;cursor:pointer';b.onclick=handler;return b};
  const demo=make(en?'Open synthetic laboratory':'Abrir laboratorio sintético',()=>switchMode('demo')),live=make(en?'Return to real projects':'Volver a proyectos reales',()=>switchMode('live')),exit=make(en?'Return to ZACKY':'Volver a ZACKY',close);demo.disabled=true;live.hidden=true;top.append(label,demo,live,exit);overlay.append(top);
  const s={root:overlay,token:t,button:document.activeElement,frame:null,port:null,ctl:null,busy:false,last:0,mode:'live',data:null,stamp:null,lang:l,verified:false,epoch:0};session=s;
  function current(){return session===s&&overlay.isConnected&&token()===t&&allowed()&&root.location.origin===ORIGIN}
  function send(m){if(current()&&s.mode==='live')s.port?.postMessage(m)}
  function status(){label.textContent='Ω OMEGA · '+(s.mode==='demo'?(en?'SYNTHETIC DEMO — no company data':'DEMO SINTÉTICA — sin datos empresariales'):(en?'Authorized saved projects · read only':'Proyectos guardados autorizados · solo lectura'))}
  async function refresh(){if(!current()||s.busy)return;s.busy=true;s.last=Date.now();const ctl=new AbortController();s.ctl=ctl;const timeout=setTimeout(()=>ctl.abort(),20000);try{
   const response=await fetch(API,{method:'GET',headers:{Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
   if(!current())return;if(response.status===401||response.status===403){close();return}if(!response.ok)throw Error('HTTP');const body=await response.json();if(!current())return;if(body?.success!==true)throw Error('API');const now=new Date(), rows=normalize(body.projects,now), epoch=s.epoch;
   if(s.mode==='live'){
    const fctl=new AbortController(),abortFinance=()=>fctl.abort();ctl.signal.addEventListener('abort',abortFinance,{once:true});if(ctl.signal.aborted)fctl.abort();
    const ftimeout=setTimeout(abortFinance,8000);
    try{const active=()=>current()&&s.mode==='live'&&s.epoch===epoch;await Promise.all([enrichFinancial(body.projects,rows,t,active,fctl.signal),enrichHistory(body.projects,rows,t,active,fctl.signal)])}finally{clearTimeout(ftimeout);ctl.signal.removeEventListener('abort',abortFinance)}
   }
   if(!current())return;if(s.mode==='demo'){s.data=null;s.stamp=null;s.verified=true;demo.disabled=false;return;}
   if(s.epoch!==epoch){s.data=null;s.stamp=null;s.verified=false;demo.disabled=true;s.last=0;return;}
   s.data=rows;s.stamp=now.toISOString();s.verified=true;demo.disabled=false;send({type:'snapshot',state:'ready',stamp:s.stamp,data:s.data});
  }catch(_){if(!current())return;s.data=null;s.stamp=null;s.verified=false;demo.disabled=true;if(s.mode==='demo'){close();return}send({type:'snapshot',state:'error'})}finally{clearTimeout(timeout);s.busy=false;s.ctl=null}}
  // RC51: explicit synthetic pilot only. User JWT never enters the sandbox.
  async function scientific51(m,epoch,port){
   if(!current()||!s.verified||s.mode!=='live'||s.epoch!==epoch||s.port!==port||!Number.isSafeInteger(m.id)||m.id<1||m.consent!==true)return;
   const active=()=>current()&&s.verified&&s.mode==='live'&&s.epoch===epoch&&s.port===port;
   const reply=(status,data)=>{if(active())port.postMessage({type:'scientific51-result',id:m.id,status,data});};
   if(s.scienceCtl){reply(429,null);return;}
   const ctl=new AbortController();s.scienceCtl=ctl;const timeout=setTimeout(()=>ctl.abort(),175000);
   try{
    const response=await fetch('https://mi-sistema-proyectos-backend-4.onrender.com/api/omega/scientific/benchmark',{method:'POST',headers:{Authorization:'Bearer '+t,Accept:'application/json','Content-Type':'application/json'},body:JSON.stringify({fixture:'omega-approved-synthetic',consent:true}),cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
    if(!active()||ctl.signal.aborted)return;
    if(response.status!==200){reply(response.status,null);return;}
    if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('type');
    const raw=await response.text();if(raw.length>524288)throw Error('size');
    const data=JSON.parse(raw);if(!ctl.signal.aborted)reply(200,data);
   }catch(_){reply(503,null);}finally{clearTimeout(timeout);if(s.scienceCtl===ctl)s.scienceCtl=null;}
  }
  // RC52: read-only coverage; no service secret, no project payload, no writes.
  async function coverage52(m,epoch,port){
   if(!current()||!s.verified||s.mode!=='live'||s.epoch!==epoch||s.port!==port||!Number.isSafeInteger(m.id)||m.id<1)return;
   const active=()=>current()&&s.verified&&s.mode==='live'&&s.epoch===epoch&&s.port===port;
   s.coverageCtl?.abort();const ctl=new AbortController();s.coverageCtl=ctl;const timeout=setTimeout(()=>ctl.abort(),45000);
   const reply=(status,data)=>{if(active()&&s.coverageCtl===ctl)port.postMessage({type:'coverage52-result',id:m.id,status,data});};
   try{
    const response=await fetch('https://mi-sistema-proyectos-backend-4.onrender.com/api/omega/operational/coverage',{method:'GET',headers:{Authorization:'Bearer '+t,Accept:'application/json'},cache:'no-store',credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',signal:ctl.signal});
    if(!active()||ctl.signal.aborted)return;if(response.status!==200){reply(response.status,null);return;}
    if(!/^application\/json(?:;|$)/i.test(response.headers.get('content-type')||''))throw Error('type');
    const raw=await response.text();if(raw.length>32768)throw Error('size');if(!ctl.signal.aborted)reply(200,JSON.parse(raw));
   }catch(_){reply(503,null);}finally{clearTimeout(timeout);if(s.coverageCtl===ctl)s.coverageCtl=null;}
  }
  function switchMode(mode){if(!current()||(mode==='demo'&&!s.verified))return;s.scienceCtl?.abort();s.coverageCtl?.abort();s.port?.close();s.port=null;s.frame?.remove();s.epoch++;const epoch=s.epoch;s.mode=mode;demo.hidden=mode==='demo';live.hidden=mode==='live';status();const frame=document.createElement('iframe');s.frame=frame;frame.title='OMEGA DATA INTELLIGENCE';frame.setAttribute('sandbox','allow-scripts allow-modals allow-downloads');frame.referrerPolicy='no-referrer';frame.style.cssText='flex:1;width:100%;border:0;min-height:0';let loaded=false;
   frame.addEventListener('load',()=>{if(!current()||s.epoch!==epoch)return;if(loaded){close();return}loaded=true;if(mode==='demo')return;const channel=new MessageChannel();s.port=channel.port1;s.port.onmessage=e=>{if(!current()||s.epoch!==epoch)return;if(e.data?.type==='refresh')refresh();else if(e.data?.type==='scientific51-run')scientific51(e.data,epoch,channel.port1);else if(e.data?.type==='coverage52-read')coverage52(e.data,epoch,channel.port1)};s.port.start();frame.contentWindow.postMessage({type:'omega-init',lang:l},'*',[channel.port2]);if(s.verified&&s.data!==null)send({type:'snapshot',state:'ready',stamp:s.stamp,data:s.data});else if(!s.busy)refresh()});
   frame.src=mode==='live'?'/omega-live-rc11.html?v=rc-omega-52-v7':'/omega-design-rc08.html';overlay.append(frame);
   if(mode==='demo'){s.data=null;s.stamp=null;}else if(!s.busy)refresh();
  }
  document.body.append(overlay);switchMode('live');exit.focus();s.timer=setInterval(()=>{if(!current()){close();return}if(!s.busy&&Date.now()-s.last>=60000)refresh()},500);
 }
 function mount(container,en){if(!allowed())return false;container.replaceChildren();const card=document.createElement('section');card.style.cssText='border:1px solid #8b80c9;border-radius:14px;padding:24px;background:#121d33;color:#dce7fa';const title=document.createElement('h2');title.textContent='Ω OMEGA DATA INTELLIGENCE';const desc=document.createElement('p');desc.textContent=en?'Executive decision intelligence · authorized project evidence · read only.':'Inteligencia de decisión ejecutiva · evidencia autorizada de proyectos · solo lectura.';const b=document.createElement('button');b.type='button';b.textContent=en?'Open OMEGA':'Abrir OMEGA';b.style.cssText='padding:12px 20px;background:#302d59;color:white;border:1px solid #a798ec;border-radius:8px;cursor:pointer';b.onclick=open;card.append(title,desc,b);container.append(card);return true}
 root.ZackyOmega=Object.freeze({allowed,mount,open,close});
})(window);
