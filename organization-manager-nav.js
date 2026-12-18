'use strict';
(()=>{
 const n=document.getElementById('zackyOrganizationManagerNav'),b=document.getElementById('zackyOrganizationManagerBtn');
 if(!n||!b)return;
 const ORIGIN='https://thejacksonssolutions.netlify.app';
 let overlay=null,frame=null,session=null,opening=false;
 const token=()=>localStorage.getItem('authToken');
 const allowed=()=>{try{return location.origin===ORIGIN&&Boolean(token())&&window.ZackyLicenciasNavegacion?.modo==='nuevo'&&window.ZackyLicenciasNavegacion?.puede?.('colaboracionTiempoReal')===true;}catch{return false;}};
 function close(){if(!overlay)return;overlay.remove();overlay=null;frame=null;session=null;b.focus();}
 function check(){n.hidden=!allowed();n.style.display=n.hidden?'none':'';if(overlay&&(!allowed()||session!==token()))close();}
 async function open(){if(opening||overlay||!allowed())return;opening=true;b.disabled=true;
 try{const t=token();if(!await window.ZackyCicloLicenciasActivoV2?.actualizar()||!allowed()||t!==token())return;
 session=t;overlay=document.createElement('section');overlay.id='zackyOrganizationOverlay';overlay.setAttribute('role','dialog');overlay.setAttribute('aria-modal','true');overlay.setAttribute('aria-label','Organization Manager');
 Object.assign(overlay.style,{position:'fixed',inset:'0',zIndex:'2147483646',display:'flex',flexDirection:'column',background:'#080e1b',overflow:'hidden'});
 const back=document.createElement('button');back.type='button';back.textContent='← Volver a ZACKY';Object.assign(back.style,{alignSelf:'flex-end',margin:'8px',padding:'8px 16px',cursor:'pointer'});back.addEventListener('click',close);
 frame=document.createElement('iframe');frame.title='Organization Manager';frame.referrerPolicy='same-origin';Object.assign(frame.style,{width:'100%',flex:'1',minHeight:'0',border:'0'});frame.src='/organization-manager.html?zacky-integrado=1';overlay.append(back,frame);document.body.appendChild(overlay);back.focus();
 }catch{close();check();}finally{opening=false;b.disabled=false;}}
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();void open();});
 window.addEventListener('message',e=>{if(overlay&&frame&&e.origin===ORIGIN&&e.source===frame.contentWindow&&e.data?.type==='zacky-organization-close')close();});
 window.addEventListener('storage',check);window.addEventListener('focus',check);document.addEventListener('keydown',e=>{if(overlay&&e.key==='Escape'){e.preventDefault();close();}});setInterval(check,1500);check();
})();
