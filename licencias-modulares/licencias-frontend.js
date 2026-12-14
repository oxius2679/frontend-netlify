'use strict';
// No se instala ningún listener, no se abre ninguna conexión al cargar.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ZackyLicenciasFrontend = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  const VISTAS = Object.freeze({
    board: 'kanban', list: 'lista', calendar: 'calendario', dashboard: 'dashboardBasico',
    timeAllocation: 'asignacionHoras', reports: 'reports', gantt: 'ganttBasico',
    ganttPro: 'ganttEjecutivo', dashboard4d: 'dashboard4D', pmVirtual: 'pmVirtual',
    profitability: 'rentabilidad', inicio: 'centroComandoIA', cambios: 'gestionCambios',
    hitos: 'centroControlPM', recursos: 'recursosHumanos', costos: 'centroControlPM',
    control: 'centroControlPM', reuniones: 'centroControlPM', storytelling: 'storytelling',
    automatizacion: 'automatizacion', archivo: 'panelEjecutivo', transferencia: 'panelEjecutivo',
    checklist: 'panelEjecutivo', portal: 'panelEjecutivo', encuestas: 'panelEjecutivo',
    calidad: 'panelEjecutivo', acciones: 'panelEjecutivo', riesgosMatriz: 'panelEjecutivo',
    desempeno: 'panelEjecutivo', habilidades: 'panelEjecutivo', reconocimientos: 'panelEjecutivo', scrum: 'panelEjecutivo'
  });
  const FREE = Object.freeze(['kanban','lista','calendario','asignacionHoras']);
  const TRIAL = Object.freeze(['reports','plantillas','ganttBasico','curvaS']);
  function crear({ obtenerSesion, consultarEstado, reloj = () => Date.now(), maxCacheMs = 30000, modo = 'original' }) {
    if (!['original','observacion','nuevo'].includes(modo) || typeof obtenerSesion !== 'function' || typeof consultarEstado !== 'function' || !Number.isFinite(maxCacheMs) || maxCacheMs <= 0) throw new Error('Adaptadores requeridos');
    let state = null, session = null, seq = 0, refreshedAt = 0;
    function limpiar() { seq++; state = null; session = null; refreshedAt = 0; }
    function actual() { return state && session && session === obtenerSesion() && reloj() >= refreshedAt && reloj() - refreshedAt < maxCacheMs ? state : null; }
    // 4D-PARPADEO-01: conservar solo cache vigente de la misma sesion durante renovacion.
    async function refrescar() {
      const s = obtenerSesion(), n = ++seq;
      function descartar() { if (n === seq) { state = null; session = null; refreshedAt = 0; } return false; }
      if (modo !== 'nuevo' || !s || !actual()) descartar();
      if (!s) return false;
      try {
        const data = await consultarEstado(s); // adaptador HTTP autenticado, sin URLs incorporadas
        if (n !== seq) return false;
        if (s !== obtenerSesion()) return descartar();
        if (!data || !['free','elite','professional','premium'].includes(data.plan) ||
            data.modo !== modo || !Array.isArray(data.permissions) ||
            !data.permissions.every(x => typeof x === 'string') || typeof data.trialActive !== 'boolean') return descartar();
        state = Object.freeze({ ...data, permissions: Object.freeze([...data.permissions]) });
        session = s; refreshedAt = reloj(); return true;
      } catch (_) { return descartar(); }
    }
    function puede(feature) {
      const data = actual();
      if (!data) return false;
      if (feature === 'dashboard') feature = 'dashboardBasico';
      if (feature === 'dashboardBasico' && !['professional','premium'].includes(data.plan)) return false;
      if (data.plan === 'free' && !FREE.includes(feature)) {
        if (!TRIAL.includes(feature) || data.trialActive !== true ||
            !(new Date(data.trialStartDate).getTime() <= reloj()) || !data.trialStartDate ||
            !(new Date(data.trialEndDate).getTime() > reloj())) return false;
      }
      return data.permissions.includes(feature);
    }
    function puedeVista(view) { return Object.hasOwn(VISTAS, view) && puede(VISTAS[view]); }
    // Solo se llama desde un punto de integración revisado. No reemplaza showView ni un modal.
    // En observación/original, preservar exactamente la decisión del sistema anterior.
    function decidir(feature, permisoAnterior) {
      const data = actual();
      if (!data) return { permitido: modo !== 'nuevo' && permisoAnterior === true, disponible: false };
      const candidato = puede(feature);
      return { permitido: modo === 'nuevo' ? candidato : permisoAnterior === true, candidato };
    }
    // Decorar únicamente un indicador dedicado; no modifica el botón original ni su evento.
    function pintarCandado(indicador, feature) {
      indicador.textContent = puede(feature) ? '' : '🔒';
      indicador.setAttribute('aria-label', puede(feature) ? 'Permitido' : 'Requiere licencia');
    }
    return Object.freeze({ refrescar, limpiar, puede, puedeVista, decidir, pintarCandado, estado: actual });
  }
  return Object.freeze({ crear, VISTAS });
});
