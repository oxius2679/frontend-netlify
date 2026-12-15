'use strict';
// Panel aislado. Solo crea elementos dentro del contenedor que se le entregue.
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.ZackyLicenciasAdminPanel = factory();
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  function montar(contenedor, { licencias, solicitar, obtenerSesion }) {
    if (!contenedor || typeof solicitar !== 'function' || typeof obtenerSesion !== 'function' || !licencias) throw new Error('Adaptadores requeridos');
    const estado = licencias.estado();
    const sesion = obtenerSesion();
    if (!sesion || estado?.isAdmin !== true || estado.modo !== 'nuevo') throw new Error('Panel desactivado o acceso denegado');
    const doc = contenedor.ownerDocument;
    const panel = doc.createElement('section');
    const add = (tag, text, parent = panel) => { const el = doc.createElement(tag); if (text) el.textContent = text; parent.appendChild(el); return el; };
    add('h2','Licencias de cortesía — Zacky');
    const email = add('input','',add('label','Correo de una cuenta registrada: ')); email.type = 'email'; email.required = true;
    function select(label, options) {
      const el = add('select','',add('label',label+' '));
      for (const [value,text] of options) { const opt = add('option',text,el); opt.value = value; }
      return el;
    }
    const plan = select('Plan:', [['premium','Premium VIP — 0 €'],['professional','Professional — 0 €'],['elite','Elite — 0 €']]);
    const duration = select('Duración:', [['permanente','Permanente'],['30','30 días'],['90','90 días'],['365','1 año']]);
    const reason = select('Motivo:', [['socio','Socio estratégico'],['regalo','Regalo empresarial'],['vip','Cliente VIP'],['acuerdo','Acuerdo comercial'],['demo','Demostración'],['otro','Otro']]);
    const grant = add('button','Conceder'); const revoke = add('button','Revocar'); const list = add('button','Consultar cortesías');
    for (const b of [grant,revoke,list]) b.type = 'button';
    const message = add('span',''); message.setAttribute('role','status'); message.setAttribute('aria-live','polite');
    message.style.cssText='display:inline-block;margin:4px 8px;color:inherit;max-width:100%;';
    const win = doc.defaultView;
    if (!win || typeof win.alert !== 'function' || typeof win.confirm !== 'function') throw new Error('Ventanas nativas no disponibles');
    function informar(texto) { message.textContent = texto; win.alert(texto); }
    let busy = false, disposed = false;
    function valido() { const s = licencias.estado(); return !disposed && obtenerSesion() === sesion && s?.isAdmin === true && s.modo === 'nuevo'; }
    async function accion(tipo) {
      if (busy) return;
      if (!valido()) { informar('Verifica de nuevo la sesión administrativa.'); return; }
      if (tipo !== 'listar' && !email.checkValidity()) { informar('Introduce un correo válido.'); return; }
      busy = true; for (const b of [grant,revoke,list]) b.disabled = true;
      try {
        const input = { email: email.value.trim(), plan: plan.value, duration: duration.value === 'permanente' ? 'permanente' : Number(duration.value), reason: reason.value };
        if (tipo !== 'listar') {
          const detalle = tipo === 'conceder' ? 'Conceder cortesía a '+input.email+'\nPlan: '+input.plan+'\nDuración: '+input.duration+'\nMotivo: '+input.reason : 'Revocar la cortesía de '+input.email;
          if (!win.confirm(detalle+'\n\n¿Confirmar operación?')) { message.textContent='Operación cancelada.'; return; }
          if (!valido()) { informar('La sesión ha cambiado. No se envió la operación.'); return; }
        }
        message.textContent = 'Procesando solicitud…';
        const res = await solicitar(tipo, tipo === 'listar' ? {} : tipo === 'revocar' ? {email:input.email} : input, sesion);
        if (!valido()) { win.alert('La sesión o el panel han cambiado. Consulta antes de repetir.'); return; }
        if (res?.success !== true) throw new Error('Operación no confirmada por el servidor.');
        if (tipo === 'listar') {
          if (!res.usuarios || typeof res.usuarios !== 'object' || Array.isArray(res.usuarios)) throw new Error('Respuesta inválida');
          const filas = Object.entries(res.usuarios).map(([mail,item])=>mail+' — '+item.plan+' — '+(item.expiresAt || 'Permanente'));
          message.textContent='Cortesías consultadas: '+filas.length;
          win.alert('CORTESÍAS VIGENTES ('+filas.length+')\n\n'+(filas.join('\n') || 'No hay cortesías vigentes.'));
        } else informar('Operación confirmada por el servidor: '+input.email);
      } catch (_) {
        informar('No se pudo confirmar la operación. Consulta antes de repetir.');
      } finally { busy = false; if (valido()) for (const b of [grant,revoke,list]) b.disabled = false; }
    }
    grant.addEventListener('click', () => accion('conceder'));
    revoke.addEventListener('click', () => accion('revocar'));
    list.addEventListener('click', () => accion('listar'));
    contenedor.appendChild(panel);
    return Object.freeze({ desmontar() { disposed = true; panel.remove(); } });
  }
  return Object.freeze({ montar });
});
