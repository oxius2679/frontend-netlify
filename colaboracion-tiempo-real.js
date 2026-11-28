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
  const disableConflictingSystems = () => {
    window.safeSave = async function () {
      const yo = localStorage.getItem('clienteId');
      const token = localStorage.getItem('authToken');
      if (!yo || !token) return false;
      const selected = getProject();
      const all = unifyProjects();
      all.forEach(p => { if (esMio(p) && !p.clienteId) p.clienteId = yo; });
      syncArrays(all);
      setSelection(all, selected);
      saving++; saveEpoch++;
      try {
        const res = await fetch(endpoint, {
          method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + token },
          body: JSON.stringify({ projects: all.filter(esMio), currentProjectIndex: getSelectedIndex(), clienteId: yo })
        });
        if (!res.ok) { console.warn('[v5.2] Error guardado HTTP', res.status); return false; }
        const data = await res.json();
        if (data.success !== true || localStorage.getItem('clienteId') !== yo) return false;
        rememberDeleted(data);
        const current = getProject();
        const clean = syncArrays(unifyProjects());
        if (Array.isArray(data.blockedProjectIds) && data.blockedProjectIds.length) {
          repaint(clean, current, true);
          lastMenu = menuKey(clean);
        }
        console.log('[v5.2] Guardado confirmado:', data.projectsCount);
        return true;
      } catch (e) { console.warn('[v5.2] Guardado remoto no confirmado', e); return false; }
      finally { saving--; }
    };
    window.forceRefreshFromBackend = async function () {
      const yo = localStorage.getItem('clienteId');
      const token = localStorage.getItem('authToken');
      if (!yo || !token || refreshing || saving) return;
      refreshing = true;
      const epoch = saveEpoch;
      const before = JSON.stringify(unifyProjects());
      try {
        const res = await fetch(endpoint + '?clienteId=' + encodeURIComponent(yo), {
          cache: 'no-store', headers: { Authorization: 'Bearer ' + token }
        });
        if (!res.ok) return;
        const data = await res.json();
        if (localStorage.getItem('clienteId') !== yo || !Array.isArray(data.projects) || !Array.isArray(data.deletedProjectIds)) return;
        const selected = getProject();
        const local = unifyProjects();
        const changed = saving || epoch !== saveEpoch || JSON.stringify(local) !== before;
        rememberDeleted(data);
        const remote = active(data.projects);
        const ids = new Set(remote.filter(p => p.id != null).map(p => String(p.id)));
        const pending = local.filter(p => esMio(p) && p.id != null && !ids.has(String(p.id)));
        const next = syncArrays(changed ? local : [...remote, ...pending]);
        const key = menuKey(next);
        repaint(next, selected, key !== lastMenu);
        lastMenu = key;
      } catch (e) { console.warn('[v5.2] Error de refresco', e); }
      finally { refreshing = false; }
    };
    console.log('[v5.2] Protección de eliminaciones activa');
  };

  disableConflictingSystems();

  // ─────────────────────────────────────────────
  // 3. EMISOR SEGURO (Sanitiza y fuerza el ID canónico)
  // ─────────────────────────────────────────────
  const emitSafe = (event, data) => {
    const s = getSocket();
    if (!s) return;

    const canonicalId = getCanonicalProjectId();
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

  const s = getSocket();
  if (s) {
    s.on('connect', () => {
      setTimeout(joinCanonicalRoom, 300);
    });

    if (s.connected) joinCanonicalRoom();
    setInterval(joinCanonicalRoom, 5000);
  }

  const _origSelectProject = window.selectProject;
  if (typeof _origSelectProject === 'function') {
    window.selectProject = function(idx) {
      const r = _origSelectProject.apply(this, arguments);
      setTimeout(joinCanonicalRoom, 400);
      return r;
    };
  }

  // ─────────────────────────────────────────────
  // 5. FILTRO DE RECEPCIÓN
  // ─────────────────────────────────────────────
  const isSameProject = (data) => {
    const currentId = getCanonicalProjectId();
    if (!currentId) return false;
    const receivedId = String(data.projectDbId || data.projectId);
    return receivedId === currentId;
  };

  const reloadUI = () => {
    if (typeof window.renderKanbanTasks === 'function') window.renderKanbanTasks();
    if (typeof window.renderProjects === 'function') window.renderProjects();
    if (typeof window.updateStatistics === 'function') window.updateStatistics();
  };

  // ─────────────────────────────────────────────
  // 6. LISTENERS DE EVENTOS
  // ─────────────────────────────────────────────
  if (s) {
    s.off('task-created');
    s.off('task-updated');
    s.off('task-moved');
    s.off('task-deleted');
    s.off('project-created');
    s.off('project-updated');

    s.on('task-created', (data) => {
      if (!isSameProject(data) || !data.task) return;
      const proj = getProject();
      if (!proj) return;
      if (proj.tasks.some(t => String(t.id) === String(data.task.id))) return;

      proj.tasks.push(data.task);
      localStorage.setItem('projects', JSON.stringify(window.projects));
      reloadUI();
      console.log(`✅ [v5] Tarea creada remotamente: ${data.task.name}`);
    });

    s.on('task-updated', (data) => {
      if (!isSameProject(data)) return;
      const proj = getProject();
      if (!proj) return;

      const taskId = String(data.taskId || data.task?.id);
      const idx = proj.tasks.findIndex(t => String(t.id) === taskId);

      if (idx !== -1) {
        if (data.task) proj.tasks[idx] = data.task;
        else if (data.changes) Object.assign(proj.tasks[idx], data.changes);

        localStorage.setItem('projects', JSON.stringify(window.projects));
        reloadUI();
        console.log(`✅ [v5] Tarea actualizada remotamente: ID ${taskId}`);
      }
    });

    s.on('task-moved', (data) => {
      if (!isSameProject(data)) return;
      const proj = getProject();
      if (!proj) return;

      const task = proj.tasks.find(t => String(t.id) === String(data.taskId));
      if (task && task.status !== data.newStatus) {
        task.status = data.newStatus;
        if (data.newStatus === 'completed') task.progress = 100;
        else if (data.newStatus === 'pending') task.progress = 0;

        localStorage.setItem('projects', JSON.stringify(window.projects));
        reloadUI();
        console.log(`✅ [v5] Tarea movida remotamente: ${data.taskId} -> ${data.newStatus}`);
      }
    });

    s.on('task-deleted', (data) => {
      if (!isSameProject(data)) return;
      const proj = getProject();
      if (!proj) return;

      const idx = proj.tasks.findIndex(t => String(t.id) === String(data.taskId));
      if (idx !== -1) {
        proj.tasks.splice(idx, 1);
        localStorage.setItem('projects', JSON.stringify(window.projects));
        reloadUI();
        console.log(`✅ [v5] Tarea eliminada remotamente`);
      }
    });

    s.on('project-created', (data) => {
      if (!data.project || isDeleted(data.project)) return;
      if (data.clienteId && data.clienteId !== getClientId()) return;
      if (window.projects.some(p => String(p.id) === String(data.project.id))) return;

      window.projects.push(data.project);
      localStorage.setItem('projects', JSON.stringify(window.projects));
      if (typeof window.renderProjects === 'function') window.renderProjects();
    });

    s.on('project-updated', (data) => {
      if (!data.project || isDeleted(data.project)) return;
      if (data.clienteId && data.clienteId !== getClientId()) return;

      const idx = window.projects.findIndex(p => String(p.id) === String(data.project.id));
      if (idx !== -1) {
        window.projects[idx] = data.project;
        localStorage.setItem('projects', JSON.stringify(window.projects));
        reloadUI();
      }
    });
  }

  // ─────────────────────────────────────────────
  // 7. INTERCEPTORES DE ACCIONES LOCALES
  // ─────────────────────────────────────────────

  // 7.1. Drag & Drop (Kanban)
  window.handleDrop = function (e) {
    e.preventDefault();
    e.currentTarget.style.backgroundColor = '';

    const taskId = e.dataTransfer.getData('taskId') || e.dataTransfer.getData('text/plain');
    const map = { pendingList: 'pending', inProgressList: 'inProgress', completedList: 'completed', overdueList: 'overdue' };
    const newStatus = map[e.currentTarget.id];
    const proj = getProject();

    if (!proj || !newStatus) return;

    const task = proj.tasks.find(t => String(t.id) === String(taskId));
    if (!task) return;

    const oldStatus = task.status;
    if (oldStatus === newStatus) return;

    task.status = newStatus;
    task.history = task.history || [];
    task.history.push({ from: oldStatus, to: newStatus, date: new Date().toISOString() });
    if (newStatus === 'completed') task.progress = 100;
    else if (newStatus === 'pending') task.progress = 0;

    localStorage.setItem('projects', JSON.stringify(window.projects));
    if (typeof window.renderKanbanTasks === 'function') window.renderKanbanTasks();

    emitSafe('task-moved', {
        taskId: task.id,
        taskName: task.name,
        oldStatus,
        newStatus,
        targetStatus: newStatus
    });

    emitSafe('task-updated', {
        taskId: task.id,
        task: cloneDeep(task),
        taskName: task.name
    });
  };

  const registerDropZones = () => {
    document.querySelectorAll('#pendingList, #inProgressList, #completedList, #overdueList').forEach(col => {
      if (!col.__dropRegistered) {
        col.__dropRegistered = true;
        col.addEventListener('drop', window.handleDrop, true);
      }
    });
  };
  registerDropZones();
  setInterval(registerDropZones, 2000);

  // 7.2. Parcheo de funciones globales
  const patchGlobalFunction = (funcName, emitEvent, payloadBuilder) => {
    const orig = window[funcName];
    if (typeof orig !== 'function' || orig.__patchedV5) return;

    window[funcName] = function (...args) {
      const result = orig.apply(this, args);
      setTimeout(() => {
        const payload = payloadBuilder ? payloadBuilder(args) : {};
        emitSafe(emitEvent, payload);
      }, 300);
      return result;
    };
    window[funcName].__patchedV5 = true;
  };

  patchGlobalFunction('deleteTaskById', 'task-deleted', (args) => {
    const taskId = args[0];
    const proj = getProject();
    const task = proj?.tasks?.find(t => String(t.id) === String(taskId));
    return { taskId, taskName: task?.name || 'Desconocida' };
  });

  patchGlobalFunction('saveTaskChanges', 'task-updated', (args) => {
    const taskId = args[0];
    const proj = getProject();
    const task = proj?.tasks?.find(t => String(t.id) === String(taskId));
    return task ? { taskId: task.id, task: cloneDeep(task), taskName: task.name } : {};
  });

  patchGlobalFunction('createNewTask', 'task-created', () => {
    const proj = getProject();
    const task = proj?.tasks?.[proj.tasks.length - 1];
    return task ? { task: cloneDeep(task), projectName: proj.name } : {};
  });

  patchGlobalFunction('createNewProject', 'project-created', () => {
    const proj = window.projects?.[window.projects.length - 1];
    return proj ? { project: cloneDeep(proj), projectName: proj.name } : {};
  });

  console.log('%c✅ COLABORACIÓN v5.2 PROTEGIDA ACTIVA', 'color:#10b981;font-weight:bold;font-size:14px;background:#000;padding:6px 12px;');
})();