/* Presentation only. Existing EVM metrics, Chart.js datasets and interactions remain authoritative. */
(function(){
  'use strict';
  const root=document.documentElement;
  let performanceRecord=null, frame=0;
  const palette=()=> { const css=getComputedStyle(root); return key=>css.getPropertyValue('--zx-'+key).trim(); };
  const translations={Eficiencia:'Efficiency',Progreso:'Progress',Calidad:'Quality',Velocidad:'Velocity'};
  function drawPerformance(id,data){
    const c=document.getElementById(id);
    if(!c||!Array.isArray(data.radarMetrics)||!Array.isArray(data.radarValues)||!data.radarValues.length) return;
    if(typeof c._tooltipCleanup==='function'){c._tooltipCleanup();c._tooltipCleanup=null;}
    performanceRecord={id,data};
    const w=c.clientWidth,h=c.clientHeight;
    if(w<80||h<80)return;
    const dpr=Math.min(window.devicePixelRatio||1,3);
    const nextWidth=Math.round(w*dpr), nextHeight=Math.round(h*dpr);
    if(c.width!==nextWidth)c.width=nextWidth;
    if(c.height!==nextHeight)c.height=nextHeight;
    const ctx=c.getContext('2d'); if(!ctx)return;
    ctx.setTransform(dpr,0,0,dpr,0,0);
    ctx.clearRect(0,0,w,h);
    const english=root.dataset.zackyLang==='en';
    const labels=data.radarMetrics.map(x=>english?(translations[x]||x):x);
    const vals=data.radarValues.map(Number);
    const avg=vals.reduce((a,b)=>a+b,0)/vals.length;
    const color=palette();
    const ink=color('text'), muted=color('muted'), grid=color('grid'), track=color('track'), blue=color('chart-progress'), blueEnd=color('blue');
    const pad=12, left=Math.min(108,Math.max(75,w*.29)), right=49, chartW=Math.max(15,w-left-right-pad);
    ctx.textBaseline='middle';
    ctx.fillStyle=ink;ctx.font='700 31px Inter, Segoe UI, sans-serif';ctx.textAlign='left';
    ctx.fillText(Math.round(avg)+'%',pad,24);
    ctx.fillStyle=muted;ctx.font='600 12px Inter, Segoe UI, sans-serif';
    ctx.fillText(english?'Average score':'Promedio de indicadores',pad,50);
    const top=81, step=(h-top-13)/vals.length, bh=Math.min(17,step*.49);
    for(const tick of [0,25,50,75,100]){
      const x=left+tick/100*chartW;
      ctx.strokeStyle=grid;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,top-5);ctx.lineTo(x,h-12);ctx.stroke();
      ctx.fillStyle=muted;ctx.textAlign='center';ctx.font='10px Inter, Segoe UI, sans-serif';ctx.fillText(tick+'%',x,top-14);
    }
    vals.forEach((v,i)=>{
      const y=top+i*step+(step-bh)/2, width=chartW*Math.max(0,Math.min(100,v))/100;
      ctx.textAlign='left';ctx.fillStyle=ink;ctx.font='600 12px Inter, Segoe UI, sans-serif';ctx.fillText(labels[i],pad,y+bh/2,left-pad-5);
      ctx.fillStyle=track;ctx.fillRect(left,y,chartW,bh);
      if(width>0){
        const grad=ctx.createLinearGradient(0,y,0,y+bh);grad.addColorStop(0,blue);grad.addColorStop(1,blueEnd);
        ctx.fillStyle=grad;ctx.fillRect(left,y,width,bh);
        ctx.fillStyle=blue;ctx.globalAlpha=.78;ctx.beginPath();ctx.moveTo(left,y);ctx.lineTo(left+4,y-4);ctx.lineTo(left+width+4,y-4);ctx.lineTo(left+width,y);ctx.closePath();ctx.fill();ctx.globalAlpha=1;
      }
      ctx.fillStyle=ink;ctx.textAlign='right';ctx.font='700 12px Inter, Segoe UI, sans-serif';ctx.fillText(Math.round(v)+'%',w-pad,y+bh/2);
    });
    const accessible=labels.map((l,i)=>l+': '+Math.round(vals[i])+'%').join(', ');
    c.setAttribute('role','img');c.setAttribute('aria-label',(english?'Average ':'Promedio ')+Math.round(avg)+'%. '+accessible);c.title=accessible;
  }
  function refreshCharts(){
    const color=palette();
    const ink=color('text'),muted=color('muted'),grid=color('grid'),panel=color('panel');
    const four=['pending','progress','completed','overdue'].map(x=>color('chart-'+x));
    for(const key of ['tasksChart','burndownDashboardChartInstance','timeTrackingChartInstance']){
      const ch=window[key];
      if(!ch||!ch.canvas||!ch.canvas.isConnected||!ch.data||!ch.options)continue;
      try{
        const opts=ch.options, ds=ch.data.datasets;
        if(opts.plugins?.legend?.labels)opts.plugins.legend.labels.color=ink;
        if(opts.plugins?.tooltip){Object.assign(opts.plugins.tooltip,{backgroundColor:panel,titleColor:ink,bodyColor:ink,borderColor:grid,borderWidth:1});}
        for(const scale of Object.values(opts.scales||{})){
          if(scale.ticks)scale.ticks.color=muted;
          if(scale.title)scale.title.color=muted;
          if(scale.grid)scale.grid.color=grid;
        }
        if(key==='tasksChart'&&ds[0]){ds[0].backgroundColor=four;ds[0].borderColor=panel;ds[0].borderWidth=2;ds[0].hoverOffset=5;}
        if(key==='burndownDashboardChartInstance'){
          if(ds[0]){ds[0].borderColor=four[2];ds[0].backgroundColor=four[2];}
          if(ds[1]){ds[1].borderColor=four[0];ds[1].backgroundColor=four[0];}
        }
        if(key==='timeTrackingChartInstance'&&ds[0]){
          ds[0].backgroundColor=color('chart-progress');ds[0].borderColor=color('chart-progress');ds[0].borderRadius=5;
        }
        ch.update('none');
      }catch(err){console.warn('ZACKY chart appearance:',err);}
    }
  }
  // Chart.js already resizes its own responsive charts. Only the custom canvas
  // needs work on resize; palette updates are reserved for theme/language changes.
  let paletteDirty=false;
  function redraw(){
    frame=0;
    const refresh=paletteDirty;paletteDirty=false;
    if(performanceRecord)drawPerformance(performanceRecord.id,performanceRecord.data);
    if(refresh)refreshCharts();
  }
  function schedule(){if(!frame)frame=requestAnimationFrame(redraw);}
  function schedulePalette(){paletteDirty=true;schedule();}
  document.addEventListener('zackyThemeChanged',schedulePalette);
  document.addEventListener('languageChanged',schedulePalette);
  window.addEventListener('resize',schedule,{passive:true});
  window.ZackyExecutiveVisuals=Object.freeze({drawPerformance,refreshCharts});
})();

/* V6: palette-only styling for the original Chart.js instances in named module roots.
   No dataset, label text, arithmetic, visibility or authorization changes. */
(function(){
  'use strict';
  const ids={
    progressChart:'#mainAppContainer',statusChart:'#mainAppContainer',criticalChart:'#mainAppContainer',
    nexusEfficiencyChart:'#nexusRealDashboard',nexusAvailabilityChart:'#nexusRealDashboard',
    nexusProductivityChart:'#nexusRealDashboard',nexusDistributionChart:'#nexusRealDashboard',
    nexusBurndownChart:'#nexusRealDashboard',workloadChart:'#nexusRealDashboard',
    evmChartCanvas:'#dashboard-evm-premium'
  };
  const root=document.documentElement;
  const palette=()=>{const css=getComputedStyle(root);return k=>css.getPropertyValue('--zx-'+k).trim();};
  const isTarget=c=>c&&Object.prototype.hasOwnProperty.call(ids,c.id)&&c.closest(ids[c.id]);
  let installed=null;
  function paint(chart){
    if(!isTarget(chart.canvas))return;
    const color=palette();
    const ink=color('text'),muted=color('muted'),grid=color('grid'),panel=color('panel');
    if(!ink||!grid)return;
    const o=chart.options;
    if(o.plugins?.legend?.labels)o.plugins.legend.labels.color=ink;
    if(o.plugins?.title)o.plugins.title.color=ink;
    if(o.plugins?.tooltip){Object.assign(o.plugins.tooltip,{backgroundColor:panel,titleColor:ink,bodyColor:ink,borderColor:grid,borderWidth:1});}
    for(const scale of Object.values(o.scales||{})){
      if(scale.ticks){scale.ticks.color=muted;scale.ticks.backdropColor=panel;}
      if(scale.pointLabels)scale.pointLabels.color=muted;
      if(scale.title)scale.title.color=muted;
      if(scale.grid)scale.grid.color=grid;
      if(scale.angleLines)scale.angleLines.color=grid;
    }
  }
  const plugin={id:'zackyExecutiveModulePaletteV6',beforeUpdate:paint};
  function refresh(){
    const C=window.Chart;
    if(!C||typeof C.register!=='function'||typeof C.getChart!=='function')return;
    if(installed!==C){C.register(plugin);installed=C;}
    for(const id of Object.keys(ids)){
      const el=document.getElementById(id);
      if(!isTarget(el))continue;
      const chart=C.getChart(el);
      if(chart){try{chart.update('none');}catch(e){console.warn('ZACKY module palette:',e);}}
    }
  }
  document.addEventListener('DOMContentLoaded',refresh,{once:true});
  window.addEventListener('load',refresh,{once:true});
  document.addEventListener('zackyThemeChanged',refresh);
})();
