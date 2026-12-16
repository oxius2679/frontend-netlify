// ═══════════════════════════════════════════════════════════════
// 🏛️ COLABORACIÓN EN TIEMPO REAL v5.2 — PROTECCIÓN DE ELIMINACIONES
// Filtrado por cuenta, sincronización y selección segura.
// ═══════════════════════════════════════════════════════════════
(function ColaboracionTiempoRealV5() {
  'use strict';

  if (window.__COLAB_V5_FINAL) {
    console.log('⚠️ Colab v5 ya está activa.');
    return;
  }
  window.__COLAB_V5_FINAL = true;

  console.log('%c🏛️ Colab v5.2 PROTEGIDA Iniciada', 'color:#10b981;font-weight:bold;background:#000;padding:6px 12px;font-size:14px;');

  // ─────────────────────────────────────────────
  // 1. HELPERS
  // ─────────────────────────────────────────────
  const getClientId   = () => localStorage.getItem('clienteId') || 'default';
  const getUserEmail  = () => localStorage.getItem('userEmail') || 'Usuario';
  const getSocket     = () => window.tiempoRealSocket;

  const getCanonicalProjectId = () => {
    const p = window.projects?.[getSelectedIndex()];
    return p?.id && !isDeleted(p) ? String(p.id) : null;
  };

  const getProject = () => window.projects?.[getSelectedIndex()];
  const cloneDeep  = o => JSON.parse(JSON.stringify(o));

  // ─────────────────────────────────────────────
  // 2. PROTEGER PROYECTOS COLABORATIVOS (v5.1)
  //    ANTES: bloqueaba TODO si el proyecto actual era ajeno.
  //    AHORA: solo filtra lo ajeno del guardado; lo propio SÍ se guarda.
  // ─────────────────────────────────────────────
  const getGlobalProjects = () => {
    try {
      return (typeof projects !== 'undefined' && Array.isArray(projects)) ? projects : null;
    } catch (e) { return null; }
  };

  const getSelectedIndex = () => {
    try { if (typeof currentProjectIndex !== 'undefined') return currentProjectIndex; } catch (e) {}
    return Number(window.currentProjectIndex) || 0;
  };
  const esMio = (p) => {
    if (!p || p.esColaborativo || p.isCollaborative) return false;
    const yo = String(localStorage.getItem('clienteId') || '');
    return String(p.clienteId || p.clienteIdOrigen || yo) === yo;
  };
  const deletedByClient = new Map();
  const deletedIds = () => {
    const key = getClientId();
    if (!deletedByClient.has(key)) deletedByClient.set(key, new Set());
    return deletedByClient.get(key);
  };
  const rememberDeleted = data => {
    for (const id of (Array.isArray(data.deletedProjectIds) ? data.deletedProjectIds : [])) deletedIds().add(String(id));
    for (const id of (Array.isArray(data.blockedProjectIds) ? data.blockedProjectIds : [])) deletedIds().add(String(id));
  };
  const isDeleted = p => !!p && esMio(p) && deletedIds().has(String(p.id));
  const active = arr => (Array.isArray(arr) ? arr : []).filter(p => p && !isDeleted(p));
  const unifyProjects = () => {
    const wp = active(window.projects);
    const gp = active(getGlobalProjects());
    const ids = new Set(wp.filter(p => p.id != null).map(p => String(p.id)));
    return [...wp, ...gp.filter(p => p.id != null ? !ids.has(String(p.id)) : !wp.includes(p))];
  };
  const syncArrays = (arr) => {
    const clean = active(arr);
    const gp = getGlobalProjects();
    if (gp) { gp.length = 0; gp.push(...clean); window.projects = gp; }
    else window.projects = clean;
    if (Array.isArray(window.originalProjects) && window.originalProjects.length) {
      window.originalProjects = clean.slice();
    }
    localStorage.setItem('projects', JSON.stringify(clean));
    return clean;
  };
  const setSelection = (arr, selected) => {
    let idx = selected ? arr.findIndex(p => selected.id != null ? String(p.id) === String(selected.id) : p === selected) : -1;
    if (idx < 0) idx = 0;
    try { if (typeof currentProjectIndex !== 'undefined') currentProjectIndex = idx; } catch (e) {}
    window.currentProjectIndex = idx;
    localStorage.setItem('currentProjectIndex', String(idx));
    localStorage.setItem('selectedProjectIndex', String(idx));
    const p = arr[idx];
    for (const id of ['projectName','projectNameList','projectNameCalendar','projectNameGantt','projectNameReports','projectNameDashboard']) {
      const el = document.getElementById(id);
      if (el) el.textContent = p?.name || 'Sin proyecto';
    }
    const total = document.getElementById('totalProjectTime');
    if (total) total.textContent = `${p?.totalProjectTime || 0} horas`;
  };
  const repaint = (arr, selected, menu) => {
    setSelection(arr, selected);
    if (menu && typeof window.renderProjects === 'function') window.renderProjects();
    if (typeof window.refreshCurrentView === 'function') window.refreshCurrentView();
    else if (typeof window.renderKanbanTasks === 'function') window.renderKanbanTasks();
  };
  const endpoint = 'https://mi-sistema-proyectos-backend-4.onrender.com/api/projects';
  let saving = 0, refreshing = false, lastMenu = null, saveEpoch = 0;
  const menuKey = arr => JSON.stringify(arr.map(p => [p.id, p.name, p.esColaborativo, p.colaboradores]));




  // Un unico coordinador para guardar y refrescar tareas.
  const iguales = (a, b) => JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));
  function ordenar(v) {
    if (Array.isArray(v)) return v.map(ordenar);
    if (!v || typeof v !== 'object') return v;
    return Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenar(v[k])]));
  }
  let contexto = null;
  let refrescoSolicitado = false;
  let temporizadorRefresco = null;

  function identidadActual() {
    const token = localStorage.getItem('authToken');
    const cliente = localStorage.getItem('clienteId');
    if (!token || !cliente) return null;
    const uid = JSON.parse(atob(token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).uid;
    return uid ? { uid: String(uid), cliente: String(cliente), token } : null;
  }

  function obtenerContexto() {
    const identidad = identidadActual();
    if (!identidad) throw new Error('Sesion no disponible');
    if (!contexto || contexto.uid !== identidad.uid || contexto.cliente !== identidad.cliente) {
      contexto = {
        ...identidad, metadata: new Map(), vistas: new Map(), sinBase: new Set(), enviados: new Map(), basesEnCurso: new Map(),
        modulo: window.crearGuardadoVersionado({
          apiUrl: new URL(endpoint).origin,
          usuarioId: identidad.uid,
          obtenerToken: () => localStorage.getItem('authToken')
        })
      };
    }
    return contexto;
  }

  function vigente(ctx) {
    try {
      const actual = identidadActual();
      return contexto === ctx && actual && actual.uid === ctx.uid && actual.cliente === ctx.cliente;
    } catch { return false; }
  }

  function buscar(id) {
    return unifyProjects().find(p => String(p.id) === String(id));
  }

  function advertir(mensaje, error) {
    console.warn('[Zacky]', mensaje, error || '');
  }

  function solicitarRefresco() {
    refrescoSolicitado = true;
    if (temporizadorRefresco !== null) return;
    temporizadorRefresco = setTimeout(() => {
      temporizadorRefresco = null;
      if (saving || refreshing || window.__dragInProgress || window.__dragMode) {
        solicitarRefresco();
        return;
      }
      refrescoSolicitado = false;
      window.forceRefreshFromBackend();
    }, 250);
  }

  function guardarVista(ctx, id, tareas, editable) {
    ctx.vistas.set(id, { tareas: cloneDeep(tareas), editable });
    ctx.sinBase.delete(id);
  }

  function prepararBaseConfirmada(ctx, id, vista) {
    if (!vigente(ctx) || ctx.vistas.get(id) !== vista ||
        !vista?.editable || ctx.modulo.tienePendientes(id)) return Promise.resolve(false);
    const existente = ctx.modulo.obtenerVersion(id);
    if (existente && iguales(existente.base.tasks, vista.tareas)) return Promise.resolve(true);
    const anterior = ctx.basesEnCurso.get(id);
    if (anterior?.vista === vista) return anterior.promesa;
    const solicitud = { vista };
    solicitud.promesa = (async () => {
      try {
        const r = await ctx.modulo.capturarVersion(id, vista.tareas, true);
        if (!vigente(ctx) || ctx.vistas.get(id) !== vista || !r.success ||
            !r.version || ctx.modulo.tienePendientes(id)) return false;
        return ctx.modulo.adoptarVersion(id, r.version);
      } catch (error) {
        advertir('Version posterior al movimiento pendiente', error.message);
        return false;
      } finally {
        if (ctx.basesEnCurso.get(id) === solicitud) ctx.basesEnCurso.delete(id);
      }
    })();
    ctx.basesEnCurso.set(id, solicitud);
    return solicitud.promesa;
  }

  // La vista cambia por el evento persistido, no por una lectura HTTP posterior.
  // Nunca se sobrescriben tareas con ediciones locales sin confirmar.
  function aplicarMovimientoConfirmado(data) {
    let ctx;
    try { ctx = obtenerContexto(); } catch { return false; }
    const id = String(data.projectDbId ?? data.projectId);
    const p = buscar(id);
    const vista = ctx.vistas.get(id);
    const tarea = data.task;
    if (!p || !vista || !Array.isArray(p.tasks) || ctx.sinBase.has(id) ||
        ctx.modulo.tienePendientes(id) || !iguales(p.tasks, vista.tareas) ||
        !tarea || String(tarea.id) !== String(data.taskId) ||
        !['pending','inProgress','completed','overdue'].includes(tarea.status) ||
        (data.newStatus != null && data.newStatus !== tarea.status)) return false;
    const t = p.tasks.findIndex(t => String(t.id) === String(tarea.id));
    if (t < 0) return false;
    p.tasks[t] = cloneDeep(tarea);
    guardarVista(ctx, id, p.tasks, vista.editable);
    syncArrays(unifyProjects());
    if (getCanonicalProjectId() === id) {
      // Renderizar solo la vista activa, sin recorrer todos los proyectos.
      try {
        const activa = typeof window.getActiveView === 'function' ? window.getActiveView() : 'board';
        if (activa && activa !== 'board' && typeof window.refreshCurrentView === 'function') {
          window.refreshCurrentView();
        } else {
          if (typeof window.renderKanbanTasks === 'function') window.renderKanbanTasks();
          if (typeof window.actualizarContadoresColumnas === 'function') window.actualizarContadoresColumnas();
        }
      } catch (error) {
        advertir('Movimiento confirmado; fallo al renderizar', error.message);
        solicitarRefresco();
      }
    }
    console.log('[Zacky] Movimiento aplicado directamente por WebSocket:', id, String(tarea.id), tarea.status);
    if (vista.editable) {
      prepararBaseConfirmada(ctx, id, ctx.vistas.get(id)).then(ok => {
        if (!ok && vigente(ctx)) solicitarRefresco();
      });
    }
    return true;
  }

  function aplicarDelta357C(data, avisar=()=>{}){
 const no=motivo=>{avisar(motivo);return false;};
 try{
  if(saving||window.__dragInProgress||window.__dragMode)return no('edicion_activa');
  const ctx=obtenerContexto(),id=String(data.projectDbId??data.projectId),d=data.movimiento357B;
  if(!d||typeof d.taskId!=='string'||!['pending','inProgress','completed','overdue'].includes(d.newStatus))return no('sin_delta_valido');
  if(Object.hasOwn(d,'progress')&&(!Number.isFinite(d.progress)||d.progress<0||d.progress>100))return no('progreso_invalido');
  const p=buscar(id),vista=ctx.vistas.get(id),v=ctx.modulo.obtenerVersion(id);
  if(!vigente(ctx)||!p||!vista?.editable||ctx.sinBase.has(id)||ctx.modulo.tienePendientes(id))return no('vista_no_editable_o_pendiente');
  if(!v||String(v.projectId)!==id||String(v.usuarioId)!==ctx.uid||v.huella!==d.huellaAnterior)return no('version_distinta');
  if(!iguales(v.base?.tasks,p.tasks)||!iguales(vista.tareas,p.tasks))return no('tareas_locales_distintas');
  const ts=p.tasks.filter(t=>String(t.id)===d.taskId);if(ts.length!==1||ts[0].status===d.newStatus)return no('tarea_ambigua_o_ya_actualizada');
  const tarea={...cloneDeep(ts[0]),status:d.newStatus,...(Object.hasOwn(d,'progress')?{progress:d.progress}:{})};
  const ok=aplicarMovimientoConfirmado({...data,task:tarea,taskId:d.taskId,newStatus:d.newStatus});
  avisar(ok?'directo':'vista_rechazada');return ok;
 }catch(_){return no('error_local');}
}

  // Una notificacion HTTP confirmada necesita leer solo su proyecto,
  // no la lista completa ni las versiones de todos los proyectos.
  async function refrescarTareasConfirmadasZacky(id) {
    if(saving || window.__dragInProgress){solicitarRefresco();return false;}
    let ctx;
    try { ctx = obtenerContexto(); } catch { return false; }
    const p = buscar(id);
    const vista = ctx.vistas.get(id);
    if (!p || !vista?.editable || ctx.sinBase.has(id) ||
        ctx.modulo.tienePendientes(id) || !iguales(p.tasks, vista.tareas)) return false;
    const epoch = saveEpoch;
    try {
      const r = await ctx.modulo.capturarVersion(id, undefined, true);
      const actual = buscar(id);
      if (!r.success || !r.version || !Array.isArray(r.version.base?.tasks) ||
          !vigente(ctx) || epoch !== saveEpoch || ctx.vistas.get(id) !== vista ||
          !actual || !iguales(actual.tasks, vista.tareas) ||
          ctx.modulo.tienePendientes(id) || !ctx.modulo.adoptarVersion(id, r.version)) return false;
      actual.tasks = cloneDeep(r.version.base.tasks);
      actual.deletedTaskIds = cloneDeep(r.version.base.deletedTaskIds || []);
      guardarVista(ctx, id, actual.tasks, true);
      saveEpoch++;
      const seleccion = getProject();
      const lista = syncArrays(unifyProjects());
      if (getCanonicalProjectId() === id) repaint(lista, seleccion, false);
      console.log('[Zacky] Tareas confirmadas recibidas por proyecto:', id);
      return true;
    } catch (e) {
      advertir('Lectura puntual no disponible', e.message);
      return false;
    }
  }

  function progresoPorHoras(anterior, actual) {
    if (!anterior || !actual || String(anterior.id) !== String(actual.id)) return;
    if (anterior.estimatedTime === actual.estimatedTime && anterior.timeLogged === actual.timeLogged) return;
    const estimadas = actual.estimatedTime ?? 0;
    const registradas = actual.timeLogged ?? 0;
    // No convertir valores historicos de tipos desconocidos ni inventar horas.
    if (typeof estimadas !== 'number' || typeof registradas !== 'number' ||
        !Number.isFinite(estimadas) || !Number.isFinite(registradas) || estimadas <= 0 || registradas < 0) return;
    actual.progress = actual.status === 'completed' ? 100 : Math.min(99, Math.max(0, Math.round(100 * registradas / estimadas)));
  }

  function ultimoPendiente(modulo, id) {
    const p = modulo.obtenerPendientes(id);
    return p && (p.adicionales?.[p.adicionales.length - 1] || p).tareasLocales;
  }

  function confirmar(ctx, id, resultado, esperado) {
    if (!vigente(ctx) || !resultado.success || !resultado.version) return;
    const tareas = resultado.version.base?.tasks;
    if (!Array.isArray(tareas)) return;
    const p = buscar(id);
    if (!p) return;
    // Un resultado tardio nunca borra una edicion mas reciente.
    const ultima = ctx.enviados.get(id) || esperado;
    if (iguales(p.tasks || [], ultima) || iguales(p.tasks || [], tareas)) {
      p.tasks = cloneDeep(tareas);
      p.deletedTaskIds = cloneDeep(resultado.version.base.deletedTaskIds || []);
      guardarVista(ctx, id, tareas, true);
    } else {
      // Mantener la edicion posterior. Solo se puede guardar si su base
      // sigue coincidiendo; de otro modo se requiere revision.
      guardarVista(ctx, id, ultima || tareas, true);
      if (!ultima) ctx.sinBase.add(id);
    }
    ctx.enviados.delete(id);
  }

  async function recuperar(ctx) {
    const pendientes = new Map(unifyProjects().map(p => [
      String(p.id), ultimoPendiente(ctx.modulo, String(p.id))
    ]));
    const resultado = await ctx.modulo.recuperarTodosLosPendientes();
    if (!vigente(ctx)) return false;
    for (const r of resultado.resultados) {
      const id = String(r.projectId);
      if (r.success && r.version) confirmar(ctx, id, r, pendientes.get(id));
      else advertir('Guardado pendiente conservado: ' + id, r.code || r.error);
    }
    return resultado.success;
  }

  window.recuperarGuardadosZacky = async function () {
    try { return await recuperar(obtenerContexto()); }
    catch (e) { advertir('Recuperacion pendiente', e.message); return false; }
  };

  // Bases de metadatos separadas de las versiones de tareas.
  const camposMetaOmitidos315 = new Set(['tasks','deletedTaskIds','colaboradores','esColaborativo','isCollaborative','clienteIdOrigen']);
  function metadatos315(ctx,p) {
    const o = Object.fromEntries(Object.entries(p).filter(([k])=>!camposMetaOmitidos315.has(k)));
    if (!o.clienteId) o.clienteId = ctx.cliente;
    return cloneDeep(o);
  }
  function metadataLocalDistinta315(ctx,p) {
    const base=ctx.metadata.get(String(p.id));
    return !base || !iguales(base.meta,metadatos315(ctx,p));
  }
  function leerVersiones315(rows) {
    if(!Array.isArray(rows)) return null;
    const m=new Map();
    for(const x of rows){
      if(!x||typeof x.id!=='string'||!x.id||typeof x.version!=='string'||!/^[a-f0-9]{64}$/.test(x.version)||m.has(x.id))return null;
      m.set(x.id,x.version);
    }
    return m;
  }
  function avisarConflicto315(id) {
    const mensaje='Conflicto de metadatos: cambios locales conservados. No se sobrescribió la versión remota. '+id;
    advertir(mensaje);
    try { if(typeof window.showNotification==='function')window.showNotification(mensaje); } catch (_) {}
  }
  // 359K5A: a rejected project cannot prevent unrelated projects from being created.
  // Retry only an explicit per-project metadata conflict, without changing its base or payload.
  async function guardarGeneralZacky(ctx, all) {
    if (!vigente(ctx)) return false;
    const sesion = identidadActual();
    let propios = all.filter(p=>esMio(p)&&metadataLocalDistinta315(ctx,p));
    if(new Set(propios.map(p=>String(p.id))).size!==propios.length)return false;
    const metadataVersions = propios.flatMap(p=>{
      const id=String(p.id),base=ctx.metadata.get(id);
      return base ? [{id,version:base.version}] : [];
    });
    let parcial=false;
    const limite=propios.length+1;
    for(let intento=0;intento<limite;intento++) {
      if(!vigente(ctx)||identidadActual()?.token!==sesion.token)return false;
      const ids=new Set(propios.map(p=>String(p.id)));
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + sesion.token },
        body: JSON.stringify({
          projects: propios, metadataVersions:metadataVersions.filter(x=>ids.has(x.id)),
          currentProjectIndex: getSelectedIndex(), clienteId: ctx.cliente
        })
      });
      const data = await res.json();
      if (!vigente(ctx)||identidadActual()?.token!==sesion.token) return false;
      if (!res.ok || data.success !== true) {
        if(res.status!==409||data.code!=='PROJECT_METADATA_CONFLICT')return false;
        const id=String(data.projectId??'');
        if(!ids.has(id))return false;
        avisarConflicto315(id);
        parcial=true;
        propios=propios.filter(p=>String(p.id)!==id);
        if(!propios.length)return false;
        continue;
      }
      const versions=leerVersiones315(data.metadataVersions);
      if(!versions) return false;
      const bloqueados=new Set((data.blockedProjectIds||[]).map(String));
      if(propios.some(p=>!bloqueados.has(String(p.id))&&!versions.has(String(p.id))))return false;
      rememberDeleted(data);
      for(const p of propios){
        const id=String(p.id);
        if(!bloqueados.has(id))ctx.metadata.set(id,{meta:metadatos315(ctx,p),version:versions.get(id)});
      }
      return !parcial;
    }
    return false;
  }

  // Only accept a version tied to the same project, account and user, with identical tasks.
  function baseCoincidente359K5A(ctx,id,owner,tareas,r){
    const v=r?.version;
    return !!(r?.success===true&&v&&v.formato===1&&String(v.projectId)===id&&String(v.usuarioId)===ctx.uid&&String(v.clienteIdOrigen)===owner&&String(v.base?.id)===id&&/^[a-f0-9]{64}$/.test(v.firma||'')&&Array.isArray(v.base?.tasks)&&Array.isArray(tareas)&&iguales(v.base.tasks,tareas));
  }

  window.safeSave = async function () {
    let ctx;
    try { ctx = obtenerContexto(); }
    catch (e) { advertir('Guardado no disponible', e.message); return false; }
    // Bloquear refresco desde la solicitud hasta que se procese la cola.
    saving++; saveEpoch++;
    const turno = (ctx.colaGeneral || Promise.resolve()).then(() => vigente(ctx) ? guardarCombinadoZacky(ctx) : false);
    ctx.colaGeneral = turno.catch(() => false);
    try { return await turno; }
    catch(e) { advertir('Guardado no confirmado',e.message); return false; }
    finally { saving--; if (refrescoSolicitado) solicitarRefresco(); }
  };

  async function guardarCombinadoZacky(ctx) {

    const selected = getProject();
    const originales = unifyProjects();
    originales.forEach(p => {
      if (esMio(p) && !p.clienteId) p.clienteId = ctx.cliente;
      const id = String(p.id);
      const vista = ctx.vistas.get(id);
      if (!vista?.editable || !Array.isArray(p.tasks)) return;
      const base = ultimoPendiente(ctx.modulo,id) || vista.tareas;
      if (!Array.isArray(base)) return;
      const anteriores = new Map(base.map(t=>[String(t.id),t]));
      for (const tarea of p.tasks) progresoPorHoras(anteriores.get(String(tarea.id)),tarea);
    });
    syncArrays(originales);
    // Capturar las intenciones ANTES de cualquier espera de red.
    const all = cloneDeep(originales);
    const modulo = ctx.modulo;
    saving++; saveEpoch++;
    let ok = true;
    const sinVersion = [];
    const operaciones = [];
    try {
      for (const p of all) {
        if (p.id == null || !Array.isArray(p.tasks)) continue;
        const id = String(p.id);
        const vista = ctx.vistas.get(id);
        const pendiente = ultimoPendiente(modulo, id);
        if (!vista && !pendiente) {
          ctx.sinBase.add(id);
          sinVersion.push(p);
          continue;
        }
        if (pendiente && !vista) {
          // Una sesion restaurada debe recuperar la cola antes de
          // interpretar una copia local antigua como una nueva edicion.
          ctx.sinBase.add(id);
          ok = false;
          continue;
        }
        if (pendiente && iguales(p.tasks, pendiente)) {
          operaciones.push(modulo.reenviarPendientes(id).then(r => {
            confirmar(ctx, id, r, pendiente);
            return r.success;
          }));
          continue;
        }
        if (!pendiente && iguales(p.tasks, vista.tareas)) continue;
        // A task can be edited before the background version request ends.
        // Confirm only a base that matches the exact view the user edited.
        if (!vista.editable) {
          ctx.sinBase.add(id);
          advertir('Permiso insuficiente para guardar: ' + id);
          ok = false;
          continue;
        }
        operaciones.push((async () => {
          if (!pendiente) {
            let version = modulo.obtenerVersion(id);
            if (!version || !iguales(version.base.tasks, vista.tareas)) {
              await prepararBaseConfirmada(ctx, id, vista);
              version = modulo.obtenerVersion(id);
            }
            if (!vigente(ctx) || ctx.vistas.get(id) !== vista ||
                (!modulo.tienePendientes(id) && (!version || !iguales(version.base.tasks, vista.tareas)))) {
              ctx.sinBase.add(id);
              advertir('Cambios locales conservados sin base de guardado valida: ' + id);
              return false;
            }
          }
          ctx.enviados.set(id, cloneDeep(p.tasks));
          const r = await modulo.guardar(id, p.tasks, []);
          confirmar(ctx, id, r, p.tasks);
          if (!r.success) advertir('Guardado pendiente: ' + id, r.code || r.error);
          return r.success;
        })());
      }
      const resultados = await Promise.all(operaciones);
      ok = resultados.every(Boolean) && ok;
      if (!vigente(ctx)) return false;
      // El POST general conserva tareas existentes; crea proyectos nuevos.
      const general = await guardarGeneralZacky(ctx, all);
      if (!general && operaciones.length && resultados.some(Boolean)) {
        advertir('Guardado parcial: tareas confirmadas; metadatos no confirmados');
        try { if(typeof window.showNotification==='function')window.showNotification('Guardado parcial: tareas confirmadas; metadatos pendientes'); } catch (_) {}
      }
      ok = general && ok;
      if (vigente(ctx)) {
        for (const p of sinVersion) {
          const id = String(p.id);
          // A partial metadata failure may coexist with a successful new-project write.
          // For a failed general save, only attempt a read of an owned, non-deleted project.
          if(!general&&(!esMio(p)||isDeleted(p)))continue;
          const owner=esMio(p)?ctx.cliente:String(p.clienteIdOrigen||'');
          if(!owner||isDeleted(p)||modulo.tienePendientes(id)){ok=false;continue;}
          const vistaInicial=ctx.vistas.get(id),sesionInicial=identidadActual()?.token;
          const r = await modulo.capturarVersion(id, p.tasks, true);
          if (!vigente(ctx)||identidadActual()?.token!==sesionInicial) return false;
          if (baseCoincidente359K5A(ctx,id,owner,p.tasks,r)&&ctx.vistas.get(id)===vistaInicial&&!modulo.tienePendientes(id)&&iguales(buscar(id)?.tasks,p.tasks)&&!isDeleted(buscar(id))&&modulo.adoptarVersion(id,r.version)) {
            guardarVista(ctx, id, p.tasks, true);
          } else {
            ok = false;
            advertir('No se pudo confirmar la base inicial: ' + id, r.code || r.error);
          }
        }
      }
      if (!vigente(ctx)) return false;
      const clean = syncArrays(unifyProjects());
      repaint(clean, getProject() || selected, menuKey(clean) !== lastMenu);
      lastMenu = menuKey(clean);
      if (ok) console.log('[Zacky] GUARDADO COMBINADO CONFIRMADO');
      return ok;
    } catch (e) {
      advertir('Guardado no confirmado; cambios locales conservados', e.message);
      return false;
    } finally {
      saving--;
      if (refrescoSolicitado) solicitarRefresco();
    }
  }

  window.forceRefreshFromBackend = async function () {
    if (refreshing || saving || window.__dragInProgress || window.__dragMode) return false;
    let ctx;
    try { ctx = obtenerContexto(); }
    catch { return false; }
    refreshing = true;
    try {
      await recuperar(ctx);
      if (!vigente(ctx) || saving) return false;
      const epoch = saveEpoch;
      const selected = getProject();
      const local = unifyProjects();
      const before = JSON.stringify(local);
      const sesion = identidadActual();
      const res = await fetch(endpoint + '?clienteId=' + encodeURIComponent(ctx.cliente), {
        cache: 'no-store', headers: { Authorization: 'Bearer ' + sesion.token }
      });
      if (!res.ok) return false;
      const data = await res.json();
      if (!vigente(ctx) || !Array.isArray(data.projects) || !Array.isArray(data.deletedProjectIds)) return false;

      const versions315=leerVersiones315(data.metadataVersions);
      if(!versions315 || data.projects.some(p=>esMio(p)&&!versions315.has(String(p.id))))return false;
      const localMap = new Map(local.map(p => [String(p.id), p]));
      const actualizados = [];
      const nuevasVistas = [];
      // La version firmada y las tareas mostradas deben corresponder
      // a la misma instantanea. No adoptar una base durante una edicion.
      for (const remoto of data.projects) {
        const id = String(remoto.id);
        const previo = localMap.get(id);
        const vista = ctx.vistas.get(id);
        // No adoptar una version remota encima de metadatos locales no guardados.
        const conflictoMeta=previo && esMio(previo) && ctx.metadata.has(id) && metadataLocalDistinta315(ctx,previo);
        const protegido=previo && (conflictoMeta || ctx.modulo.tienePendientes(id) || ctx.sinBase.has(id) ||
            (vista && !iguales(previo.tasks || [], vista.tareas)));
        if (protegido) {
          // Preserve local object and metadata. Reacquire only the missing task base if
          // both copies are identical, no edit is pending, and the server authorizes it.
          if(esMio(previo)&&esMio(remoto)&&!isDeleted(previo)&&!data.deletedProjectIds.map(String).includes(id)&&!ctx.modulo.tienePendientes(id)&&vista?.editable!==false&&(!vista||ctx.sinBase.has(id))&&Array.isArray(previo.tasks)&&Array.isArray(remoto.tasks)&&iguales(previo.tasks,remoto.tasks)) {
            try {
              const r=await ctx.modulo.capturarVersion(id,previo.tasks,true);
              if(!vigente(ctx)||saving||epoch!==saveEpoch)return false;
              if(baseCoincidente359K5A(ctx,id,ctx.cliente,previo.tasks,r)&&!ctx.modulo.tienePendientes(id)&&ctx.vistas.get(id)===vista){
                nuevasVistas.push({id,tareas:previo.tasks,editable:true,version:r.version});
                // If metadata is exactly equal, the existing accepted-metadata path is safe.
                // Otherwise keep the prior local object and its original metadata base.
                actualizados.push(iguales(metadatos315(ctx,previo),metadatos315(ctx,remoto))?remoto:previo);
                continue;
              }
            } catch(e){advertir('Base de tareas no recuperada: '+id,e.message);}
          }
          actualizados.push(previo);
          continue;
        }
        if (!Array.isArray(remoto.tasks)) remoto.tasks = [];
        const base = ctx.modulo.obtenerVersion(id);
        if (base && iguales(remoto.tasks, base.base.tasks)) {
          nuevasVistas.push({ id, tareas: remoto.tasks, editable: true });
          actualizados.push(remoto);
          continue;
        }
        let r;
        try {
          r = await ctx.modulo.capturarVersion(id, remoto.tasks, true);
        } catch (e) {
          advertir('Version no disponible: ' + id, e.message);
          if (previo) actualizados.push(previo);
          continue;
        }
        if (r.success && r.version) {
          nuevasVistas.push({ id, tareas: remoto.tasks, editable: true, version: r.version });
          actualizados.push(remoto);
        } else if (r.estadoHTTP === 403 || r.code === 'PERMISO_DENEGADO') {
          nuevasVistas.push({ id, tareas: remoto.tasks, editable: false });
          actualizados.push(remoto);
        } else {
          // Evitar sustituir una vista por una version no coincidente.
          if (previo) actualizados.push(previo);
        }
      }
      if (!vigente(ctx) || saving || window.__dragInProgress || epoch !== saveEpoch ||
          before !== JSON.stringify(unifyProjects())) {
        solicitarRefresco();
        return false;
      }
      rememberDeleted(data);
      for (const v of nuevasVistas) {
        if (v.version && !ctx.modulo.adoptarVersion(v.id, v.version)) {
          solicitarRefresco();
          return false;
        }
        guardarVista(ctx, v.id, v.tareas, v.editable);
      }
      const aceptados315=new Set(actualizados);
      for(const p of data.projects)if(aceptados315.has(p)&&esMio(p)) {
        const id=String(p.id);
        ctx.metadata.set(id,{meta:metadatos315(ctx,p),version:versions315.get(id)});
      }
      const idsRemotos = new Set(data.projects.map(p => String(p.id)));
      const propiosNuevos = local.filter(p => esMio(p) && p.id != null &&
        !idsRemotos.has(String(p.id)) && !ctx.vistas.has(String(p.id)) && !isDeleted(p));
      const next = syncArrays([...actualizados, ...propiosNuevos]);
      const key = menuKey(next);
      repaint(next, selected, key !== lastMenu);
      lastMenu = key;
      return true;
    } catch (e) {
      advertir('Refresco no confirmado', e.message);
      return false;
    } finally {
      refreshing = false;
      if (refrescoSolicitado) solicitarRefresco();
    }
  };
  window.forceFullRefresh = (...args) => window.forceRefreshFromBackend(...args);
  window.__ZACKY_GUARDADO_COMBINADO = true;


  // ─────────────────────────────────────────────
  // 3. EMISOR SEGURO (Sanitiza y fuerza el ID canónico)
  // ─────────────────────────────────────────────
  const emitSafe = (event, data, projectId) => {
    const s = getSocket();
    if (!s) return;

   const canonicalId = projectId || getCanonicalProjectId();
    if (!canonicalId) {
      console.warn('🚫 [v5] No hay ID canónico del proyecto.');
      return;
    }

    const payload = {
      ...data,
      projectId: canonicalId,
      projectDbId: canonicalId,
      clienteId: getClientId(),
      userName: getUserEmail(),
      timestamp: new Date().toISOString()
    };

    if (s.connected) {
      s.emit(event, payload);
    } else {
      s.once('connect', () => s.emit(event, payload));
    }
  };

  // ─────────────────────────────────────────────
  // 4. GESTIÓN DE SALAS
  // ─────────────────────────────────────────────
  const joinCanonicalRoom = () => {
    const s = getSocket();
    if (!s || !s.connected) return;

    const canonicalId = getCanonicalProjectId();
    if (!canonicalId) return;

    s.emit('join-project', canonicalId);
    console.log(`🚪 [v5] Unido a sala: project-${canonicalId}`);
  };

  const _origSelectProject = window.selectProject;
  if (typeof _origSelectProject === 'function') {
    window.selectProject = function(idx) {
      const r = _origSelectProject.apply(this, arguments);
      setTimeout(joinCanonicalRoom, 400);
      return r;
    };
  }

  // ─────────────────────────────────────────────
  // Solo el servidor confirmado dispara el refresco. La conexion puede
  // llegar despues de cargar este archivo y puede cambiar de socket.
  const socketsConfigurados = new WeakSet();
  function configurarSocket() {
    const socket = getSocket();
    if (!socket || socketsConfigurados.has(socket)) return;
    socketsConfigurados.add(socket);
    const eventos = ['task-created', 'task-updated', 'task-moved', 'task-deleted',
      'project-created', 'project-updated', 'task-changed'];
    for (const evento of eventos) {
      socket.off(evento);
      socket.on(evento, data => {
        if (!data || getSocket() !== socket) return;
        if (evento.startsWith('task-') && data.relayed !== true) return;
        if (evento.startsWith('task-')) {
          const id = data.projectDbId ?? data.projectId;
          if (id == null || !buscar(String(id))) return;
          if (data.projectDbId != null && data.projectId != null &&
              String(data.projectDbId) !== String(data.projectId)) return;
        } else if (data.clienteId && String(data.clienteId) !== getClientId()) return;
        // Invalidar respuestas GET iniciadas antes del evento.
        saveEpoch++;
        if (evento === 'task-moved' && aplicarMovimientoConfirmado(data)) {
          revisarMovimientosZacky();
          return;
        }
        if (evento === 'task-changed') {
          const inicioReceptor357C=performance.now();let motivo357C='sesion_distinta';
          if(socket.auth?.token===localStorage.getItem('authToken')&&aplicarDelta357C(data,m=>{motivo357C=m;})){
            revisarMovimientosZacky();
            console.info('ZACKY 357C | receptor=directo | aplicar_ms='+Math.round(performance.now()-inicioReceptor357C));return;
          }
          const id = String(data.projectDbId ?? data.projectId);
          refrescarTareasConfirmadasZacky(id).then(ok => {
            console.info('ZACKY 357C | receptor='+(ok?'lectura':'refresco_general')+' | motivo='+motivo357C+' | parcial_ms='+Math.round(performance.now()-inicioReceptor357C));
            if (!ok) solicitarRefresco();
          });
          return;
        }
        solicitarRefresco();
      });
    }
    socket.on('connect', () => { joinCanonicalRoom(); solicitarRefresco(); });
    if (socket.connected) joinCanonicalRoom();
  }
  window.ZackyPersistencia317 = Object.freeze({
    guardar: window.safeSave,
    refrescar: window.forceRefreshFromBackend,
    solicitar: solicitarRefresco,
    conectar: configurarSocket
  });
  configurarSocket();
  setInterval(() => { configurarSocket(); joinCanonicalRoom(); }, 5000);
  window.addEventListener('online', solicitarRefresco);
  setInterval(solicitarRefresco, 30000);
  solicitarRefresco();

  // 7. INTERCEPTORES DE ACCIONES LOCALES
  // ─────────────────────────────────────────────

  // 7.1. Respuesta visual inmediata, independiente del modelo persistido.
  const columnasKanbanZacky = {
    pending: 'pendingList', inProgress: 'inProgressList',
    completed: 'completedList', overdue: 'overdueList'
  };
  const vistasMovimientosZacky = new Map();
  let observadorKanbanZacky = null;
  let revisionKanbanZacky = false;

  function claveMovimientoZacky(id, taskId) {
    return JSON.stringify([String(id), String(taskId)]);
  }

  function tareaMovimientoZacky(m) {
    return buscar(m.id)?.tasks?.find(t => String(t.id) === m.taskId);
  }

  function tarjetaMovimientoZacky(m) {
    if (getCanonicalProjectId() !== m.id) return null;
    for (const id of Object.values(columnasKanbanZacky)) {
      const col = document.getElementById(id);
      if (!col) continue;
      for (const card of col.querySelectorAll('.task-card[data-task-id]')) {
        if (String(card.dataset.taskId) === m.taskId) return card;
      }
    }
    return null;
  }

  function pintarMovimientoZacky(m) {
    if (!vigente(m.ctx) || getCanonicalProjectId() !== m.id) return;
    const card = tarjetaMovimientoZacky(m);
    const col = document.getElementById(columnasKanbanZacky[m.destino]);
    if (!card || !col) return;
    const movida = card.parentElement !== col;
    if (movida) col.appendChild(card);
    if (card.dataset.status !== m.destino) card.dataset.status = m.destino;
    const es = localStorage.getItem('preferredLanguage') !== 'en';
    const etiquetas = es
      ? {pending:'Pendiente',inProgress:'En Progreso',completed:'Completado',overdue:'Rezagado'}
      : {pending:'Pending',inProgress:'In Progress',completed:'Completed',overdue:'Overdue'};
    const badge = card.querySelector('.status-badge');
    if (badge) {
      for (const status of Object.keys(columnasKanbanZacky)) {
        if (status !== m.destino) badge.classList.remove('status-' + status);
      }
      badge.classList.add('status-' + m.destino);
      if (badge.textContent !== etiquetas[m.destino]) badge.textContent = etiquetas[m.destino];
    }
    const titulo = card.querySelector('.task-title');
    if (titulo) {
      const iconos = {pending:'⏳',inProgress:'🔄',completed:'✅',overdue:'⚠️'};
      const nombre = titulo.textContent.trim().replace(/^(?:⏳|🔄|✅|⚠️|📝)\s*/u,'');
      const texto = iconos[m.destino] + ' ' + nombre;
      if (titulo.textContent.trim() !== texto) titulo.textContent = texto;
    }
    if (card.dataset.zackyMovimientoPendiente !== '1') {
      card.dataset.zackyMovimientoPendiente = '1';
      card.setAttribute('aria-busy','true');
    }
    if (movida && typeof window.actualizarContadoresColumnas === 'function') {
      try { window.actualizarContadoresColumnas(); } catch {}
    }
  }

  function terminarMovimientoZacky(m, error) {
    if (vistasMovimientosZacky.get(m.clave) !== m) return;
    clearTimeout(m.timer);
    vistasMovimientosZacky.delete(m.clave);
    if (!vistasMovimientosZacky.size && observadorKanbanZacky) {
      observadorKanbanZacky.disconnect();
      observadorKanbanZacky = null;
    }
    if (!vigente(m.ctx)) return;
    if (getCanonicalProjectId() === m.id) {
      const card = tarjetaMovimientoZacky(m);
      if (card) {
        delete card.dataset.zackyMovimientoPendiente;
        card.removeAttribute('aria-busy');
      }
      if (error && typeof window.renderKanbanTasks === 'function') {
        try { window.renderKanbanTasks(); } catch {}
      }
    }
    if (error) {
      console.warn('[Zacky] Movimiento no confirmado:', error);
      if (typeof window.showNotification === 'function') {
        try { window.showNotification('No se pudo confirmar el movimiento. Se actualizara desde el servidor.','error'); } catch {}
      }
      solicitarRefresco();
    }
  }

  function revisarMovimientosZacky() {
    revisionKanbanZacky = false;
    for (const m of vistasMovimientosZacky.values()) {
      if (!vigente(m.ctx) || !tareaMovimientoZacky(m)) {
        terminarMovimientoZacky(m);
        continue;
      }
      if (!m.enCurso && m.ack && tareaMovimientoZacky(m).status === m.destino) {
        terminarMovimientoZacky(m);
        continue;
      }
      pintarMovimientoZacky(m);
    }
  }

  function protegerVistaMovimientoZacky() {
    if (observadorKanbanZacky || typeof MutationObserver !== 'function' || !document.body) return;
    observadorKanbanZacky = new MutationObserver(() => {
      if (revisionKanbanZacky) return;
      revisionKanbanZacky = true;
      queueMicrotask(revisarMovimientosZacky);
    });
    observadorKanbanZacky.observe(document.body, { childList: true, subtree: true });
  }

  // 342: un solo movimiento, autorizado por la API HTTP versionada.
  // El WebSocket sigue distribuyendo cambios confirmados, no es requisito para guardar.
  const destinos342 = Object.freeze({pendingTasks:'pending',pendingList:'pending',inProgressTasks:'inProgress',inProgressList:'inProgress',completedTasks:'completed',completedList:'completed',overdueTasks:'overdue',overdueList:'overdue'});
  const selector342 = Object.keys(destinos342).map(id => '#'+id).join(',');
  let arrastre342 = null;
  function aviso342(es,en,tipo='error') {
    try { window.showNotification?.(localStorage.getItem('preferredLanguage')==='en'?en:es,tipo); } catch (_) {}
  }
  function columna342(target) {
    const board=document.getElementById('boardView');
    const col=target?.closest?.(selector342);
    return board && col && board.contains(col) ? col : null;
  }
  function version342(version,ctx,id) {
    return !!version && String(version.projectId)===id && String(version.usuarioId)===ctx.uid && Array.isArray(version.base?.tasks);
  }
  function prepararTareas342(base,taskId,destino) {
    if (!Object.values(columnasKanbanZacky).length || !Object.hasOwn(columnasKanbanZacky,destino) || !Array.isArray(base)) return null;
    const lista=cloneDeep(base), matches=lista.filter(t=>t && String(t.id)===taskId);
    if(matches.length!==1 || matches[0].status===destino) return null;
    const tarea=matches[0];
    tarea.status=destino;
    if(destino==='completed') tarea.progress=100;
    else if(destino==='pending') tarea.progress=0;
    return lista;
  }
  function limpiarArrastre342() {
    arrastre342=null;
    window.__dragInProgress=false;
    const board=document.getElementById('boardView');
    if(!board)return;
    for(const card of board.querySelectorAll('.task-card.dragging')){
      card.classList.remove('dragging');card.style.opacity='';card.style.transform='';
    }
    for(const col of board.querySelectorAll(selector342)){
      col.classList.remove('drag-over');
      // Los efectos de arrastre solo se aplican a los contenedores de tareas.
      if(col.classList.contains('tasks')) {col.style.background='';col.style.backgroundColor='';col.style.transform='';col.style.border='';}
    }
  }
  window.addEventListener('dragstart',e=>{
    const card=e.target?.closest?.('#boardView .task-card[data-task-id]');
    const p=getProject();
    arrastre342=null;
    if(!card||p?.id==null||!Array.isArray(p.tasks))return;
    const taskId=String(card.dataset.taskId||'');
    if(!taskId||p.tasks.filter(t=>String(t.id)===taskId).length!==1)return;
    try { arrastre342={id:String(p.id),taskId,ctx:obtenerContexto(),card}; } catch (_) {}
  },true);
  window.addEventListener('dragover',e=>{
    if(arrastre342 && columna342(e.target)){
      e.preventDefault();if(e.dataTransfer)e.dataTransfer.dropEffect='move';
    }
  },true);
  window.addEventListener('dragend',()=>{if(arrastre342)limpiarArrastre342();},true);

  // 359K5E: Slack es un efecto secundario independiente, solo tras ACK real.
  // No leer ni enviar URLs de webhook, ni usar el destino global de agentes.
  function slackConfirmado359K5E(ctx,id,token,version,evento) {
    try {
      const sesion=identidadActual();
      if(!vigente(ctx)||!sesion||sesion.token!==token||!evento||
         window.ZackyLicenciasNavegacion?.puede?.('integraciones')!==true)return;
      const p=buscar(id);
      if(!p||!esMio(p)||isDeleted(p)||!version342(version,ctx,id)||
         String(version.clienteIdOrigen)!==ctx.cliente||String(version.base?.id)!==id)return;
      const coincidencias=version.base.tasks.filter(t=>t&&String(t.id)===evento.taskId);
      if(coincidencias.length!==1)return;
      const t=coincidencias[0];
      const seguro=v=>String(v??'').slice(0,200).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/[\r\n\t]/g,' ');
      const en=localStorage.getItem('preferredLanguage')==='en';
      const estados=en?{pending:'Pending',inProgress:'In progress',completed:'Completed',overdue:'Overdue'}:{pending:'Pendiente',inProgress:'En progreso',completed:'Completada',overdue:'Vencida'};
      let mensaje,color;
      if(evento.tipo==='movimiento'){
        if(evento.anterior===evento.destino||t.status!==evento.destino||!Object.hasOwn(estados,evento.destino))return;
        mensaje=(en?'Task moved':'Tarea movida')+'\n'+seguro(t.name)+'\n'+(en?'Project: ':'Proyecto: ')+seguro(p.name)+'\n'+(estados[evento.anterior]||seguro(evento.anterior))+' → '+estados[evento.destino];
        color='#f39c12';
      } else if(evento.tipo==='edicion'){
        const campos=evento.campos;
        if(!Array.isArray(campos)||!campos.length||!evento.esperada||!campos.every(k=>Object.hasOwn(evento.esperada,k)&&iguales(t[k],evento.esperada[k])))return;
        mensaje=(en?'Task updated':'Tarea actualizada')+'\n'+seguro(t.name)+'\n'+(en?'Project: ':'Proyecto: ')+seguro(p.name)+'\n'+(en?'Fields: ':'Campos: ')+campos.map(seguro).join(', ').slice(0,500);
        color='#3498db';
      } else return;
      // Una peticion por confirmacion observada, sin reintentos ni bloqueo de la cola.
      void (async()=>{
        try {
          const respuesta=await fetch(new URL('/api/slack-notify-user',endpoint).href,{
            method:'POST',cache:'no-store',signal:AbortSignal.timeout(15000),
            headers:{'Authorization':'Bearer '+token,'Content-Type':'application/json'},
            body:JSON.stringify({mensaje,color})
          });
          const data=await respuesta.json();
          if(respuesta.ok&&data?.success===true)console.info('ZACKY 359K5E | SLACK CONFIRMADO | '+evento.tipo);
          else console.warn('ZACKY 359K5E | SLACK NO CONFIRMADO | HTTP '+respuesta.status);
        } catch (_) { console.warn('ZACKY 359K5E | SLACK NO CONFIRMADO | RED'); }
      })();
    } catch (_) { /* Slack nunca modifica el resultado del guardado. */ }
  }

  async function guardarMovimiento342(m, inicioCola357C=performance.now()) {
    const inicioEmisor357C=performance.now();
    const {ctx,id,taskId,destino,base}=m;
    let p=buscar(id);
    const vista=ctx.vistas.get(id);
    const limpio=()=>vigente(ctx) && vistasMovimientosZacky.get(m.clave)===m && !ctx.modulo.tienePendientes(id) && iguales(buscar(id)?.tasks,base) && ctx.vistas.get(id)===vista;
    if(!p||!limpio()||vista?.editable===false||(vista && !iguales(vista.tareas,base))) throw Error('EDICION_O_PERMISO_PENDIENTE');
    let version=ctx.modulo.obtenerVersion(id);
    if(!version342(version,ctx,id)||!iguales(version.base.tasks,base)){
      const r=await ctx.modulo.capturarVersion(id,base,true);
      if(!r.success||!version342(r.version,ctx,id)||!iguales(r.version.base.tasks,base))throw Error(r.code||r.error||'VERSION_NO_CONFIRMADA');
      version=r.version;
    }
    if(!limpio())throw Error('VISTA_CAMBIO_DURANTE_MOVIMIENTO');
    const tareasLocales=prepararTareas342(base,taskId,destino);
    if(!tareasLocales)throw Error('TAREA_NO_DISPONIBLE');
    const sesion=identidadActual();
    if(!sesion||!vigente(ctx))throw Error('SESION_NO_DISPONIBLE');
    const inicioHttp357C=performance.now();
    // Se envia una version firmada, no un POST legacy ni un cambio local fingido.
    const controller=new AbortController();
    const timeout=setTimeout(()=>controller.abort(),30000);
    let res,data;
    try {
      res=await fetch(endpoint+'/'+encodeURIComponent(id)+'/tasks/versioned',{
        method:'POST',cache:'no-store',signal:controller.signal,
        headers:{'Authorization':'Bearer '+sesion.token,'Content-Type':'application/json'},
        body:JSON.stringify({version,tareasLocales,eliminacionesConfirmadas:[]})
      });
      data=await res.json();
    } finally {clearTimeout(timeout);}
    const finHttp357C=performance.now();
    if(!res.ok||!data?.success||!version342(data.version,ctx,id))throw Error(data?.code||'HTTP_'+res.status);
    const confirmadas=data.version.base.tasks;
    const confirmada=confirmadas.filter(t=>String(t.id)===taskId);
    if(confirmada.length!==1||confirmada[0].status!==destino)throw Error('MOVIMIENTO_NO_CONFIRMADO');
    if(!vigente(ctx)||vistasMovimientosZacky.get(m.clave)!==m)return;
    try { slackConfirmado359K5E(ctx,id,sesion.token,data.version,{tipo:'movimiento',taskId,anterior:base.find(t=>t&&String(t.id)===taskId)?.status,destino}); } catch (_) {}
    p=buscar(id);
    if(!p||ctx.modulo.tienePendientes(id)) {
      terminarMovimientoZacky(m);solicitarRefresco();return;
    }
    // Nunca pisar una edicion posterior ni sustituir otro proyecto.
    if(iguales(p.tasks,base)&&ctx.vistas.get(id)===vista && ctx.modulo.adoptarVersion(id,data.version)){
      p.tasks=cloneDeep(confirmadas);
      p.deletedTaskIds=cloneDeep(data.version.base.deletedTaskIds||[]);
      guardarVista(ctx,id,p.tasks,true);
      saveEpoch++;
      const selected=getProject(), lista=syncArrays(unifyProjects());
      terminarMovimientoZacky(m);
      if(getCanonicalProjectId()===id)repaint(lista,selected,false);
      console.info('ZACKY 357C | emisor=confirmado | cola_ms='+Math.round(inicioEmisor357C-inicioCola357C)+' | preparacion_ms='+Math.round(inicioHttp357C-inicioEmisor357C)+' | http_ms='+Math.round(finHttp357C-inicioHttp357C)+' | vista_ms='+Math.round(performance.now()-finHttp357C));
      aviso342('Movimiento guardado en el servidor.','Task movement saved on the server.','success');
      return;
    }
    // Se confirmo el servidor, pero la vista local cambio mientras esperaba.
    // Conservar la base anterior para que el guardado versionado reconcilie la edicion local.
    terminarMovimientoZacky(m);
    solicitarRefresco();
    aviso342('Movimiento guardado; sincronizacion de la vista pendiente.','Movement saved; view synchronization pending.','info');
  }

  function enviarMovimientoZacky(m) {
    if(vistasMovimientosZacky.get(m.clave)!==m||m.enCurso||!vigente(m.ctx))return;
    const ctx=m.ctx;
    m.enCurso=true;saving++;saveEpoch++;
    const inicioCola357C=performance.now();
    const turno=(ctx.colaGeneral||Promise.resolve()).then(async()=>{
      try { await guardarMovimiento342(m,inicioCola357C); }
      catch(error){ terminarMovimientoZacky(m,error?.message||'ERROR_MOVIMIENTO'); }
      finally {m.enCurso=false;saving--;if(refrescoSolicitado)solicitarRefresco();}
    });
    ctx.colaGeneral=turno.catch(()=>false);
  }

  const handleDropConfirmadoZacky = function(e) {
    const col=columna342(e.target), drag=arrastre342;
    if(!col&&!drag)return;
    // Ventana/captura: no permitir que los manejadores legacy procesen este drop.
    e.preventDefault();e.stopImmediatePropagation();
    limpiarArrastre342();
    if(drag?.card){drag.card.classList.remove('dragging');drag.card.style.opacity='';drag.card.style.transform='';}
    if(!col||!drag||!vigente(drag.ctx)||getCanonicalProjectId()!==drag.id)return;
    const id=drag.id,taskId=drag.taskId,ctx=drag.ctx,destino=destinos342[col.id];
    const transfer=e.dataTransfer?.getData('text/plain')||e.dataTransfer?.getData('taskId');
    if(transfer && String(transfer)!==taskId)return;
    const p=getProject(), vista=ctx.vistas.get(id);
    if(window.ZackyLicenciasNavegacion?.puede?.('kanban')!==true||vista?.editable===false){
      aviso342('No tienes permiso para mover esta tarea.','You do not have permission to move this task.');return;
    }
    if(!/^[A-Za-z0-9_-]{1,128}$/.test(id)||!p||!Array.isArray(p.tasks))return;
    if(saving||ctx.modulo.tienePendientes(id)||(vista&&!iguales(p.tasks,vista.tareas))){
      aviso342('Hay cambios pendientes de guardar. Intenta mover la tarea cuando termine el guardado.','Changes are pending. Try moving the task after saving.');return;
    }
    const base=cloneDeep(p.tasks);
    if(!prepararTareas342(base,taskId,destino))return;
    const clave=claveMovimientoZacky(id,taskId);
    if(vistasMovimientosZacky.has(clave))return;
    const m={clave,id,taskId,ctx,destino,base,enCurso:false,ack:false,timer:null};
    vistasMovimientosZacky.set(clave,m);
    pintarMovimientoZacky(m);protegerVistaMovimientoZacky();enviarMovimientoZacky(m);
  };

  document.addEventListener('tasksRendered', () => {
    if (vistasMovimientosZacky.size) revisarMovimientosZacky();
  });

function asegurarControladorKanban() {
    window.handleDrop = handleDropConfirmadoZacky;
    window.removeEventListener(
        'drop', handleDropConfirmadoZacky, true
    );

    window.addEventListener(
        'drop', handleDropConfirmadoZacky, true
    );
}

asegurarControladorKanban();

window.addEventListener(
    'load', asegurarControladorKanban, { once: true }
);
  // Un unico punto de entrada para el boton Guardar de los detalles.
  // Se conservan las demas operaciones, incluidos el Kanban y las horas.
  function avisarEdicionZacky(texto, tipo) {
    console.log('[Zacky]', texto);
    if (typeof window.showNotification === 'function') {
      try { window.showNotification(texto, tipo); } catch {}
    }
  }

  async function guardarSoloTareasZacky(ctx, id, tareas, vista, eventoSlack359K5E) {
    const modulo = ctx.modulo;
    saving++; saveEpoch++;
    try {
      if (!vigente(ctx) || !vista?.editable) return false;
      const pendiente = modulo.tienePendientes(id);
      if (!pendiente) {
        let version = modulo.obtenerVersion(id);
        if (!version || !iguales(version.base.tasks, vista.tareas)) {
          await prepararBaseConfirmada(ctx, id, vista);
          version = modulo.obtenerVersion(id);
        }
        if (!vigente(ctx) || ctx.vistas.get(id) !== vista ||
            (!modulo.tienePendientes(id) &&
              (!version || !iguales(version.base.tasks, vista.tareas)))) {
          ctx.sinBase.add(id);
          advertir('Edicion local conservada sin base firmada coincidente: ' + id);
          return false;
        }
      }
      ctx.enviados.set(id, cloneDeep(tareas));
      const r = await modulo.guardar(id, tareas, []);
      confirmar(ctx, id, r, tareas);
      if (!vigente(ctx)) return false;
      const lista = syncArrays(unifyProjects());
      if (getCanonicalProjectId() === id) repaint(lista, getProject(), false);
      if (!r.success) advertir('Edicion pendiente: ' + id, r.code || r.error);
      if(r.success&&!pendiente&&eventoSlack359K5E) slackConfirmado359K5E(ctx,id,eventoSlack359K5E.token,r.version,eventoSlack359K5E);
      return r.success;
    } catch (error) {
      advertir('Edicion no confirmada; cambios locales conservados', error.message);
      return false;
    } finally {
      saving--;
      if (refrescoSolicitado) solicitarRefresco();
    }
  }

  function obtenerEdicionModalZacky() {
    const modal = document.getElementById('taskDetailsModal');
    const proyecto = getProject();
    const anterior = window.currentTaskDetailsTask;
    if (!modal || !proyecto?.id || anterior?.id == null) {
      avisarEdicionZacky('No se pudo identificar la tarea. Vuelve a abrir sus detalles.', 'warning');
      return null;
    }
    const id = String(proyecto.id);
    const indice = proyecto.tasks?.findIndex(t => String(t.id) === String(anterior.id));
    if (indice == null || indice < 0) {
      avisarEdicionZacky('La tarea ya no pertenece al proyecto seleccionado.', 'warning');
      return null;
    }
    const actual = proyecto.tasks[indice];
    // El modal abierto debe corresponder a la tarea del proyecto activo.
    if (String(actual.name) !== String(anterior.name)) {
      avisarEdicionZacky('La tarea ha cambiado. Vuelve a abrir sus detalles.', 'warning');
      return null;
    }
    let ctx;
    try { ctx = obtenerContexto(); } catch {
      avisarEdicionZacky('Sesion no disponible. No se ha guardado la edicion.', 'warning');
      return null;
    }
    const vista = ctx.vistas.get(id);
    if (!vista?.editable) {
      avisarEdicionZacky(vista ? 'Este proyecto es de solo lectura.' : 'Espera a que termine de cargar el proyecto.', 'warning');
      if (!vista) solicitarRefresco();
      return null;
    }
    return {modal,proyecto,anterior,id,indice,actual,ctx,vista};
  }

  function leerCamposEdicionZacky(datos) {
    const {modal, anterior, actual} = datos;
    const campos = {
      editTaskAssignee:'assignee', editTaskStartDate:'startDate',
      editTaskDeadline:'deadline', editTaskDescription:'description'
    };
    const cambios = {};
    for (const [input, campo] of Object.entries(campos)) {
      const control = modal.querySelector('#' + input);
      if (!control || control.disabled || control.readOnly) continue;
      const valor = campo === 'assignee' ? control.value.trim() : control.value;
      const visto = String(anterior[campo] ?? '');
      if (valor === visto) continue;
      if (String(actual[campo] ?? '') !== visto && String(actual[campo] ?? '') !== valor) {
        throw new Error('El campo ' + campo + ' cambio en otra sesion. Vuelve a abrir la tarea.');
      }
      cambios[campo] = valor;
    }
    const horas = modal.querySelector('#editTaskEstimatedHours');
    if (horas && !horas.disabled && !horas.readOnly) {
      const valor = Number(horas.value);
      if (horas.value.trim() === '' || !Number.isFinite(valor) || valor < 0) {
        throw new Error('Las horas estimadas deben ser un numero mayor o igual a cero.');
      }
      const visto = Number(anterior.estimatedTime || 0);
      if (valor !== visto) {
        if (Number(actual.estimatedTime || 0) !== visto &&
            Number(actual.estimatedTime || 0) !== valor) {
          throw new Error('Las horas estimadas cambiaron en otra sesion. Vuelve a abrir la tarea.');
        }
        cambios.estimatedTime = valor;
      }
    }
    // 348: este listener de captura es el que recibe Guardar en produccion.
    // Reutilizar la validacion 346 y la misma persistencia versionada existente.
    const grupo348 = modal.querySelector('#zacky346Fields');
    if (grupo348) {
      let patch348;
      try {
        if (typeof zacky346Leer !== 'function' || typeof zacky346Texto !== 'function' ||
            document.getElementById('zacky346Fields') !== grupo348 ||
            datos.proyecto.tasks.filter(t => String(t.id) === String(actual.id)).length !== 1) throw Error('STALE');
        patch348 = zacky346Leer(datos.proyecto, actual);
        // Reparar el caso historico 100% + pendiente al guardar el valor visible.
        const ctx348 = grupo348.__zacky346;
        if (!Object.hasOwn(patch348,'progress') && grupo348.querySelector('#zacky346Progress').value === '100' &&
            ctx348.initial.progress === '100' && actual.status !== 'completed') {
          if (actual.progress !== ctx348.baseline.progress || actual.status !== ctx348.baseline.status) throw Error('STALE');
          patch348.progress = 100;
          patch348.status = 'completed';
        }
        if (Object.hasOwn(patch348,'progress') && Object.hasOwn(cambios,'estimatedTime')) throw Error('HOURS');
      } catch (error) {
        throw Error(typeof zacky346Texto === 'function' ? zacky346Texto(error.message) : 'Vuelve a abrir la tarea y recarga Zacky.');
      }
      Object.assign(cambios, patch348);
    }
    return cambios;
  }

  function editarTareaDesdeModalZacky(e) {
    const boton = e.target?.closest?.('#saveTaskBtn');
    if (!boton || boton.disabled || !boton.closest('#taskDetailsModal')) return;
    // El evento se captura antes de los manejadores antiguos del propio boton.
    e.preventDefault();
    e.stopImmediatePropagation();
    const datos = obtenerEdicionModalZacky();
    if (!datos) return;
    let cambios;
    try { cambios = leerCamposEdicionZacky(datos); }
    catch (error) { avisarEdicionZacky(error.message,'warning'); return; }
    const {modal,proyecto,id,indice,actual,ctx,vista} = datos;
    if (!Object.keys(cambios).length) {
      modal.style.display = 'none';
      return;
    }
    // Solo los campos realmente editados, sin reemplazar estado, prioridad,
    // nombre, dependencias, historial ni otras propiedades de la tarea.
    proyecto.tasks[indice] = {...actual, ...cambios};
    const edited = proyecto.tasks[indice];
    progresoPorHoras(actual, edited);
    const tareas = cloneDeep(proyecto.tasks);
    window.currentTaskDetailsTask = edited;
    syncArrays(unifyProjects());
    let eventoSlack359K5E;
    try { eventoSlack359K5E={tipo:'edicion',taskId:String(edited.id),token:identidadActual()?.token,campos:Object.keys(cambios),esperada:cloneDeep(edited)}; } catch (_) {}
    const guardado = guardarSoloTareasZacky(ctx,id,tareas,vista,eventoSlack359K5E);
    modal.style.display = 'none';
    try { repaint(unifyProjects(),getProject(),false); } catch {}
    console.log('[Zacky] Edicion local aplicada:', id, String(edited.id), Object.keys(cambios));
    guardado.then(ok => {
      if (!vigente(ctx)) return;
      avisarEdicionZacky(ok ? 'Cambios guardados correctamente.' :
          'Cambios locales pendientes de confirmar.',ok ? 'success' : 'warning');
    });
  }

  window.addEventListener('click', editarTareaDesdeModalZacky, true);

  console.log('%c✅ COLABORACIÓN v5.2 PROTEGIDA ACTIVA', 'color:#10b981;font-weight:bold;font-size:14px;background:#000;padding:6px 12px;');
})();