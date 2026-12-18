'use strict';
// ORG-ESEN-FULL-1. Top-layer dialog prevents other ZACKY panels from covering the iframe.
(()=>{
 const n=document.getElementById('zackyOrganizationManagerNav'),b=document.getElementById('zackyOrganizationManagerBtn');
 if(!n||!b)return;
 const ORIGIN='https://thejacksonssolutions.netlify.app';
 let overlay=null,frame=null,session=null,opening=false;
 const token=()=>localStorage.getItem('authToken');
 const language=()=>{try{return (localStorage.getItem('preferredLanguage')||localStorage.getItem('language')||'es')==='en'?'en':'es';}catch{return 'es';}};
 const label=()=>language()==='en'?'Organization Manager':'Gestor de organizaciones';
 const allowed=()=>{try{return location.origin===ORIGIN&&Boolean(token())&&window.ZackyLicenciasNavegacion?.modo==='nuevo'&&window.ZackyLicenciasNavegacion?.puede?.('colaboracionTiempoReal')===true;}catch{return false;}};
 function close(){if(!overlay)return;const d=overlay;overlay=null;frame=null;session=null;if(d.open)d.close();d.remove();b.focus();}
 function check(){const title=label();const s=b.querySelector('span');if(s&&s.textContent!==title)s.textContent=title;if(b.dataset.textoOriginal!==title)b.dataset.textoOriginal=title;if(b.getAttribute('aria-label')!==title)b.setAttribute('aria-label',title);n.hidden=!allowed();n.style.display=n.hidden?'none':'';if(overlay&&(!allowed()||session!==token()))close();}
 async function open(){if(opening||overlay||!allowed())return;opening=true;b.disabled=true;
 try{const t=token();if(!await window.ZackyCicloLicenciasActivoV2?.actualizar()||!allowed()||t!==token())return;
 session=t;overlay=document.createElement('dialog');overlay.id='zackyOrganizationOverlay';overlay.setAttribute('aria-label',label());overlay.setAttribute('aria-modal','true');
 // Inline !important only on this dialog, independent of global ZACKY dialog rules.
 const styles={position:'fixed',inset:'0',width:'100%',height:'100%',maxWidth:'none',maxHeight:'none',minWidth:'0',minHeight:'0',margin:'0',padding:'0',border:'0',borderRadius:'0',boxSizing:'border-box',background:'#f4f6f9',overflow:'hidden',zIndex:'2147483647',transform:'none'};
 for(const [k,v] of Object.entries(styles))overlay.style.setProperty(k.replace(/[A-Z]/g,c=>'-'+c.toLowerCase()),v,'important');
 frame=document.createElement('iframe');frame.title=label();frame.referrerPolicy='same-origin';for(const [k,v] of Object.entries({display:'block',position:'absolute',inset:'0',width:'100%',height:'100%','max-width':'none','max-height':'none',border:'0',margin:'0',padding:'0','box-sizing':'border-box'}))frame.style.setProperty(k,v,'important');frame.src='/organization-manager.html?zacky-integrado=1&v=ORG-ESEN-FULL-1';overlay.append(frame);document.body.appendChild(overlay);
 overlay.addEventListener('cancel',e=>{e.preventDefault();close();});
 overlay.addEventListener('close',()=>{if(overlay===null)return;if(!overlay.open)close();});
 overlay.showModal();overlay.style.setProperty('display','block','important');
 }catch{close();check();}finally{opening=false;b.disabled=false;}}
 b.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();void open();});
 window.addEventListener('message',e=>{if(overlay&&frame&&e.origin===ORIGIN&&e.source===frame.contentWindow&&e.data?.type==='zacky-organization-close')close();});
 window.addEventListener('storage',check);window.addEventListener('focus',check);document.addEventListener('keydown',e=>{if(overlay&&e.key==='Escape'){e.preventDefault();close();}});setInterval(check,500);check();
})();
