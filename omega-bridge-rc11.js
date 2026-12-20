'use strict';
(function(root){
 const ORIGIN='https://thejacksonssolutions.netlify.app', API='https://mi-sistema-proyectos-backend-4.onrender.com/api/omega/projects';
 let session=null;
 const token=()=>{try{return localStorage.getItem('authToken')}catch(_){return null}};
 const allowed=()=>{try{const g=root.ZackyLicenciasNavegacion;return g?.modo==='nuevo'&&g.estado?.()?.plan==='premium'&&g.puede('omegaDataIntelligence')===true}catch(_){return false}};
 const lang=()=>{try{return (document.querySelector('#pmVirtualPanel .zacky359k-family')?.textContent.trim()==='Direction'||(!document.querySelector('#pmVirtualPanel .zacky359k-family')&&localStorage.getItem('preferredLanguage')==='en'))?'en':'es'}catch(_){return 'es'}};
 const date=v=>{if(typeof v!=='string'||!/^\d{4}-\d{2}-\d{2}(?:$|T)/.test(v))return null;const x=v.slice(0,10),d=new Date(x+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===x?x:null};
 const number=v=>typeof v==='number'&&Number.isFinite(v)&&v>=0?v:typeof v==='string'&&/^\d+(?:\.\d+)?$/.test(v)&&Number.isFinite(Number(v))?Number(v):null;
 function normalize(projects,now=new Date()){
  if(!Array.isArray(projects)||projects.length>2000)throw Error('PROJECTS');
  const day=now.getFullYear()+'-'+String(now.getMonth()+1).padStart(2,'0')+'-'+String(now.getDate()).padStart(2,'0');
  const seen=new Set(),used=new Set();let total=0;
  return projects.map((p,i)=>{
   if(!p||typeof p.clienteIdOrigen!=='string'||!p.clienteIdOrigen||!['string','number'].includes(typeof p.id)||!String(p.id)||!Array.isArray(p.tasks)||p.tasks.some(t=>!t||typeof t!=='object'||Array.isArray(t)))throw Error('SCHEMA');
   const key=JSON.stringify([p.clienteIdOrigen,String(p.id)]);if(seen.has(key))throw Error('DUPLICATE');seen.add(key);
   let name=typeof p.name==='string'&&p.name.trim()?p.name.trim().slice(0,90):'Project '+(i+1),base=name,n=2;while(used.has(name))name=base+' ('+(n++)+')';used.add(name);
   const tasks=p.tasks;total+=tasks.length;if(total>100000)throw Error('LIMIT');
   const done=tasks.filter(t=>t.status==='completed').length,dated=tasks.filter(t=>date(t.deadline)).length;
   const hours=k=>{const values=tasks.map(t=>number(t[k]));if(values.some(v=>v===null))return null;const sum=values.reduce((a,b)=>a+b,0);return Number.isFinite(sum)?sum:null};
   return {name,month:day.slice(0,7),source:'ZACKY API / authorized saved projects',tasks:tasks.length,done,dated,late:tasks.filter(t=>t.status!=='completed'&&date(t.deadline)&&date(t.deadline)<day).length,hours:hours('estimatedTime'),logged:hours('timeLogged'),budget:null,cost:null,forecast:null,missing:null};
  });
 }
 function close(){const s=session;if(!s)return;session=null;clearInterval(s.timer);s.ctl?.abort();s.port?.close();s.root.remove();if(s.button?.isConnected)s.button.focus()}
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
   if(!current())return;if(response.status===401||response.status===403){close();return}if(!response.ok)throw Error('HTTP');const body=await response.json();if(!current())return;if(body?.success!==true)throw Error('API');const now=new Date();s.data=normalize(body.projects,now);s.stamp=now.toISOString();s.verified=true;demo.disabled=false;send({type:'snapshot',state:'ready',stamp:s.stamp,data:s.data});
  }catch(_){if(!current())return;s.data=null;s.stamp=null;s.verified=false;demo.disabled=true;if(s.mode==='demo'){close();return}send({type:'snapshot',state:'error'})}finally{clearTimeout(timeout);s.busy=false;s.ctl=null}}
  function switchMode(mode){if(!current()||(mode==='demo'&&!s.verified))return;s.port?.close();s.port=null;s.frame?.remove();s.epoch++;const epoch=s.epoch;s.mode=mode;demo.hidden=mode==='demo';live.hidden=mode==='live';status();const frame=document.createElement('iframe');s.frame=frame;frame.title='OMEGA DATA INTELLIGENCE';frame.setAttribute('sandbox','allow-scripts allow-modals allow-downloads');frame.referrerPolicy='no-referrer';frame.style.cssText='flex:1;width:100%;border:0;min-height:0';let loaded=false;
   frame.addEventListener('load',()=>{if(!current()||s.epoch!==epoch)return;if(loaded){close();return}loaded=true;if(mode==='demo')return;const channel=new MessageChannel();s.port=channel.port1;s.port.onmessage=e=>{if(current()&&s.epoch===epoch&&e.data?.type==='refresh')refresh()};s.port.start();frame.contentWindow.postMessage({type:'omega-init',lang:l},'*',[channel.port2]);if(s.verified&&s.data!==null)send({type:'snapshot',state:'ready',stamp:s.stamp,data:s.data});else if(!s.busy)refresh()});
   frame.src=mode==='live'?'/omega-live-rc11.html':'/omega-design-rc08.html';overlay.append(frame);
   if(mode==='demo'){s.data=null;s.stamp=null;}else if(!s.busy)refresh();
  }
  document.body.append(overlay);switchMode('live');exit.focus();s.timer=setInterval(()=>{if(!current()){close();return}if(!s.busy&&Date.now()-s.last>=60000)refresh()},500);
 }
 function mount(container,en){if(!allowed())return false;container.replaceChildren();const card=document.createElement('section');card.style.cssText='border:1px solid #8b80c9;border-radius:14px;padding:24px;background:#121d33;color:#dce7fa';const title=document.createElement('h2');title.textContent='Ω OMEGA DATA INTELLIGENCE';const desc=document.createElement('p');desc.textContent=en?'Executive decision intelligence · authorized project evidence · read only.':'Inteligencia de decisión ejecutiva · evidencia autorizada de proyectos · solo lectura.';const b=document.createElement('button');b.type='button';b.textContent=en?'Open OMEGA':'Abrir OMEGA';b.style.cssText='padding:12px 20px;background:#302d59;color:white;border:1px solid #a798ec;border-radius:8px;cursor:pointer';b.onclick=open;card.append(title,desc,b);container.append(card);return true}
 root.ZackyOmega=Object.freeze({allowed,mount,open,close});
})(window);
