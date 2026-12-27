'use strict';
// RC-OMEGA-17: navigation layout only. Existing nodes and their listeners are retained.
(function(root){
  const doc=root.document;
  const names={executive:['Inteligencia empresarial','Enterprise intelligence'],people:['Organización y personas','Organization & people'],ecosystem:['Automatización y ecosistema','Automation & ecosystem'],support:['Soporte y utilidades','Support & utilities']};
  function boot(){
    const aside=doc.querySelector('.container > aside');
    const board=doc.getElementById('showBoardView'), projects=doc.getElementById('projectList'), mode=aside?.querySelector('.methodology-section');
    const daily=board?.parentElement, projectHeading=projects?.previousElementSibling;
    const operationHeading=aside?.querySelector('h3[data-i18n="projectViews"]');
    const backup=doc.getElementById('backupToLocal')?.parentElement;
    if(!aside||daily?.parentElement!==aside||daily.tagName!=='UL'||projects?.parentElement!==aside||projectHeading?.tagName!=='H3'||projectHeading.getAttribute('data-i18n')!=='projects'||mode?.parentElement!==aside||backup?.parentElement!==aside)return;
    const lang=()=>{try{return root.localStorage.getItem('preferredLanguage')==='en'?1:0}catch(_){return 0}};
    if(operationHeading?.parentElement!==aside)return;
    operationHeading.removeAttribute('data-i18n');
    const toggle=doc.createElement('button');
    toggle.type='button';toggle.id='zacky-project-toggle-rc19';
    toggle.setAttribute('aria-controls','projectList');
    const currentLabel=doc.createElement('span'),countLabel=doc.createElement('span');
    currentLabel.className='zacky-project-current-rc19';countLabel.className='zacky-project-count-rc19';
    toggle.append(currentLabel,countLabel);
    let expanded=false;
    function setExpanded(value){
      expanded=value;toggle.setAttribute('aria-expanded',String(value));
      projects.setAttribute('data-zacky-project-collapsed',value?'0':'1');
    }
    function updateProjectToggle(){
      const entries=[...projects.querySelectorAll(':scope > .project-item')];
      const selected=entries.find(e=>e.dataset.projectIndex===String(root.currentProjectIndex));
      const title=selected?.querySelector(':scope > span')?.textContent?.trim()||'';
      const label=title||(lang()?'Choose project':'Elegir proyecto');
      if(currentLabel.textContent!==label)currentLabel.textContent=label;
      if(countLabel.textContent!==String(entries.length))countLabel.textContent=String(entries.length);
      toggle.title=label;
      const hint=(expanded?(lang()?'Hide projects':'Ocultar proyectos'):(lang()?'Show projects':'Mostrar proyectos'))+' · '+label+' · '+entries.length;
      if(toggle.getAttribute('aria-label')!==hint)toggle.setAttribute('aria-label',hint);
    }
    toggle.addEventListener('click',()=>{setExpanded(!expanded);updateProjectToggle()});
    projects.addEventListener('click',e=>{
      if(e.target?.closest?.('.project-menu,.project-context-menu'))return;
      if(e.target?.closest?.('.project-item')){setExpanded(false);updateProjectToggle();toggle.focus();}
    });
    setExpanded(false);
    const sections={};
    function heading(key){
      if(!sections[key]){const h=doc.createElement('h3');h.className='zacky-nav-family-rc17';h.dataset.zackyNavFamily=key;sections[key]=h;}
      const h=sections[key],t=names[key][lang()];if(h.textContent!==t)h.textContent=t;return h;
    }
    const lists={};
    function list(key){if(!lists[key]){const ul=doc.createElement('ul');ul.className='zacky-nav-list-rc17';ul.dataset.zackyNavList=key;lists[key]=ul;}return lists[key]}
    function node(id){const e=doc.getElementById(id);if(!e||!aside.contains(e)||projects.contains(e)||mode.contains(e))return null;
      if(e.parentElement===aside||e.parentElement===daily||e.parentElement===backup||Object.values(lists).includes(e.parentElement))return e;
      return null;
    }
    // Move only when necessary. Keep existing nodes, attributes, handlers, and hidden state.
    function before(parent,seq,anchor){let next=anchor;for(let i=seq.length-1;i>=0;i--){const el=seq[i];if(!el)continue;if(el.parentNode!==parent||el.nextSibling!==next)parent.insertBefore(el,next);next=el;}}
    function liGroup(key,ids){const ul=list(key),items=ids.map(node).filter(x=>x&&x.tagName==='LI');
      if(!items.length){if(ul.parentNode&&!ul.children.length)ul.remove();return null}
      before(ul,items,null);return ul;}
    function direct(id){const n=node(id);return n&&n.tagName!=='LI'?n:null;}
    function refresh(){
      if(!aside.isConnected||!daily.isConnected||!projects.isConnected||projectHeading.parentNode!==aside||mode.parentNode!==aside)return;
      const operationTitle=lang()?'Operational management':'Gestión operativa';
      if(operationHeading.textContent!==operationTitle)operationHeading.textContent=operationTitle;
      const templates=direct('btnPlantillasSidebar');
      before(aside,[operationHeading,templates],daily);
      if(toggle.parentElement!==aside||toggle.nextSibling!==projects)aside.insertBefore(toggle,projects);
      updateProjectToggle();
      // Preserve the original project views UL as the first navigation list. Unknown nodes remain in place.
      const operationIds=['showBoardView','showGanttProView','showGanttView','showListView','showCalendarView','showTimeAllocationView','showDashboardView','showDashboard4DView','sCurveSidebarBtn','showProfitabilityView'];
      const operation=operationIds.map(node).filter(n=>n&&n.parentElement===daily);
      // Some Gantt builds use an anonymous LI with a data-texto-original link.
      const anonymousGantt=[...daily.children].filter(e=>e.tagName==='LI'&&!e.id&&[...e.querySelectorAll(':scope > a[data-texto-original]')].some(a=>/gantt/i.test(a.getAttribute('data-texto-original')||'')));
      if(anonymousGantt.length===1){const boardIndex=operation.indexOf(board);if(boardIndex>=0)operation.splice(boardIndex+1,0,anonymousGantt[0]);}
      if(operation.length)before(daily,operation,null);
      const aurum=liGroup('aurum',['zackyAurumPilotNav']);
      const direction=liGroup('direction',['zackySalaEjecutivaNav','showInicioView','btnReportesSidebarContainer']);
      // The QUANTUM injector explicitly maintains adjacency after quantumV10Btn (OMEGA in Premium).
      // Keep that order and the same sidebar parent to avoid competing observers.
      const executive=[direct('executiveViewsBtn'),aurum,direct('quantumV10Btn'),direct('exec-sidebar-btn'),direction,direct('btnReportesSidebarContainer')].filter(Boolean);
      if(executive.length)before(aside,[heading('executive'),...executive],projectHeading);
      const org=liGroup('people',['zackyOrganizationManagerNav']);
      const people=[org,direct('nexusRealSidebarBtn')].filter(Boolean);
      const ecosystem=['autoBlueSidebar','storytellingSidebarBtn','btn100Final'].map(direct).filter(Boolean);
      const help=direct('helpSidebarButton');
      const tail=[...(people.length?[heading('people'),...people]:[]),...(ecosystem.length?[heading('ecosystem'),...ecosystem]:[]),heading('support'),backup];
      // Help's original module keeps it last. No competing attempt to move it.
      before(aside,tail,help&&help.parentNode===aside?help:null);
    }
    let pending=false;
    function schedule(){if(pending)return;pending=true;root.requestAnimationFrame(()=>{pending=false;refresh()})}
    // Child-list only: avoid reacting to routine style/permission refreshes, or project/task rendering.
    const watch=new MutationObserver(records=>{if(records.some(r=>r.target===aside||r.target===daily||r.target===backup||r.target===projects||Object.values(lists).includes(r.target)))schedule()});
    watch.observe(aside,{childList:true,subtree:true});
    doc.addEventListener('languageChanged',schedule);root.addEventListener('storage',e=>{if(e.key===null||e.key==='preferredLanguage')schedule()});
    root.addEventListener('focus',schedule);root.setInterval(schedule,2000);schedule();
  }
  if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',boot,{once:true});else boot();
})(window);
