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




const edicionesLocalesZacky = new Map();

function registrarEdicionLocalZacky(projectId, anterior, posterior) {
    const id = String(projectId);

    if (JSON.stringify(anterior) === JSON.stringify(posterior)) {
        return;
    }

    const registro = edicionesLocalesZacky.get(id) || [];

    registro.push({
        anterior: cloneDeep(anterior),
        posterior: cloneDeep(posterior)
    });

    edicionesLocalesZacky.set(id, registro);
}




  const disableConflictingSystems = () => {
   const guardarGeneralZacky = async function () {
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

window.safeSave = guardarGeneralZacky;






let moduloVersionadoZacky = null;
let identidadVersionadoZacky = null;

function obtenerModuloVersionadoZacky() {
    const token = localStorage.getItem('authToken');

    if (!token) {
        throw new Error('Sesion no disponible');
    }

    const payload = token.split('.')[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

    const usuario = JSON.parse(atob(payload));
    const yo = usuario.uid;

    if (!yo) {
        throw new Error('Usuario no disponible');
    }

    if (!moduloVersionadoZacky ||
        identidadVersionadoZacky !== yo) {

        moduloVersionadoZacky =
            window.crearGuardadoVersionado({
                apiUrl: new URL(endpoint).origin,
                obtenerToken: () =>
                    localStorage.getItem('authToken'),
                usuarioId: yo
            });

        identidadVersionadoZacky = yo;
    }

    return moduloVersionadoZacky;
}

async function prepararVersionZacky(proyecto) {
    if (!proyecto || proyecto.id == null || !esMio(proyecto)) {
        return false;
    }

    const modulo = obtenerModuloVersionadoZacky();
    const id = String(proyecto.id);

    if (modulo.tienePendientes(id)) {
        return false;
    }

    const tareasIniciales = JSON.stringify(proyecto.tasks || []);
    const version = modulo.obtenerVersion(id);

    if (
        version &&
        tareasIniciales === JSON.stringify(version.base.tasks)
    ) {
        return true;
    }

    const resultado = await modulo.capturarVersion(
        id,
        JSON.parse(tareasIniciales)
    );

    if (!resultado.success || !resultado.version) {
        return false;
    }

    return tareasIniciales ===
        JSON.stringify(resultado.version.base.tasks) &&
        tareasIniciales ===
        JSON.stringify(proyecto.tasks || []);
}

window.recuperarGuardadosZacky = async function () {
    try {
        const modulo = obtenerModuloVersionadoZacky();
        const resultado =
            await modulo.recuperarTodosLosPendientes();

        if (!resultado.success) {
            console.warn(
                '[Zacky] Existen guardados pendientes',
                resultado.resultados
            );
        }

        return resultado.success;

    } catch (error) {
        console.error(
            '[Zacky] Recuperacion de guardados:',
            error.message
        );

        return false;
    }
};



   window.forceRefreshFromBackend = async function () {
      const yo = localStorage.getItem('clienteId');
      const token = localStorage.getItem('authToken');
      if (!yo || !token || refreshing || saving) return;
      refreshing = true;
      const epoch = saveEpoch;
      const before = JSON.stringify(unifyProjects());
      try {
        const recuperado = await window.recuperarGuardadosZacky();

        if (!recuperado) return;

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
        const modulo = obtenerModuloVersionadoZacky();

const proyectosProtegidos = new Map();

for (const proyecto of local.filter(esMio)) {
    if (proyecto.id == null || isDeleted(proyecto)) continue;

    const id = String(proyecto.id);


    if (
    modulo.tienePendientes(id) ||
    edicionesLocalesZacky.has(id)
) {
    proyectosProtegidos.set(id, proyecto);
}
}

const proyectosActualizados = remote.map(proyecto =>
    proyectosProtegidos.get(String(proyecto.id)) || proyecto
);

const next = syncArrays(
    changed
        ? local
        : [...proyectosActualizados, ...pending]
);

const key = menuKey(next);

repaint(next, selected, key !== lastMenu);
lastMenu = key;

if (!changed) {
    for (const proyecto of next.filter(esMio)) {
        if (saving || epoch !== saveEpoch) break;

        try {
            await prepararVersionZacky(proyecto);
        } catch (error) {
            console.warn(
                '[Zacky] Version inicial no disponible:',
                proyecto.id,
                error.message
            );
        }
    }
}
      } catch (e) { console.warn('[v5.2] Error de refresco', e); }
      finally { refreshing = false; }
    };
    console.log('[v5.2] Protección de eliminaciones activa');
  };

  disableConflictingSystems();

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
    const columna = e.target.closest(
        '#pendingList, #inProgressList, #completedList, #overdueList'
    );

    if (!columna) return;

    const map = {
        pendingList: 'pending',
        inProgressList: 'inProgress',
        completedList: 'completed',
        overdueList: 'overdue'
    };

    const taskId = e.dataTransfer.getData('taskId') ||
                   e.dataTransfer.getData('text/plain');

    const proj = getProject();
    const newStatus = map[columna.id];
    const socket = window.tiempoRealSocket;

    if (!proj || !proj.id || !newStatus) return;

    const task = proj.tasks.find(
        t => String(t.id) === String(taskId)
    );

    if (!task) return;

    e.preventDefault();
    e.stopImmediatePropagation();

    columna.style.backgroundColor = '';

    if (task.status === newStatus) return;

    if (!socket?.connected) {
        console.error('Movimiento no guardado: sin conexion');
        return;
    }

    socket.timeout(5000).emit('task-moved', {
        projectId: String(proj.id),
        projectDbId: String(proj.id),
        taskId: task.id,
        taskName: task.name,
        oldStatus: task.status,
        newStatus: newStatus,
        targetStatus: newStatus
    }, (error, respuesta) => {
        if (error || !respuesta?.success) {
            console.error('Movimiento no confirmado:',
                error || respuesta);
            return;
        }

        console.log('Movimiento confirmado:', respuesta);
    });
};

function asegurarControladorKanban() {
    window.removeEventListener(
        'drop', window.handleDrop, true
    );

    window.addEventListener(
        'drop', window.handleDrop, true
    );
}

asegurarControladorKanban();

window.addEventListener(
    'load', asegurarControladorKanban, { once: true }
);
  // 7.2. Parcheo de funciones globales
  const patchGlobalFunction = (funcName, emitEvent, payloadBuilder) => {
    const orig = window[funcName];
    if (typeof orig !== 'function' || orig.__patchedV5) return;

   window[funcName] = function (...args) {
    const proyectoOriginal = getCanonicalProjectId();
const proyectoAntes = getProject();

const tareasAntes = proyectoAntes
    ? cloneDeep(proyectoAntes.tasks || [])
    : [];

const result = orig.apply(this, args);

function registrarCambios() {
    if (!proyectoOriginal) return;

    const proyectoDespues = unifyProjects().find(
        p => String(p.id) === proyectoOriginal
    );

    if (!proyectoDespues || !esMio(proyectoDespues)) return;

    registrarEdicionLocalZacky(
        proyectoOriginal,
        tareasAntes,
        proyectoDespues.tasks || []
    );
}

if (result && typeof result.then === 'function') {
    result.then(registrarCambios, () => {});
} else {
    registrarCambios();
}

    setTimeout(() => {
        if (getCanonicalProjectId() !== proyectoOriginal) {
            console.warn('[Zacky] Seleccion modificada');
            return;
        }

        const payload = payloadBuilder
            ? payloadBuilder(args)
            : {};

        emitSafe(emitEvent, payload, proyectoOriginal);
    }, 300);

    return result;
};
window[funcName].__patchedV5 = true;
};

  

  patchGlobalFunction('createNewProject', 'project-created', () => {
    const proj = window.projects?.[window.projects.length - 1];
    return proj ? { project: cloneDeep(proj), projectName: proj.name } : {};
  });

  console.log('%c✅ COLABORACIÓN v5.2 PROTEGIDA ACTIVA', 'color:#10b981;font-weight:bold;font-size:14px;background:#000;padding:6px 12px;');
})();