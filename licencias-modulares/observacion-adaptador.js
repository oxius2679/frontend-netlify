'use strict';
// Adaptador pasivo. No consulta, no instala eventos ni modifica vistas al cargarse.
(function (root) {
  function crear({ obtenerSesion, reloj, fetchLocal = root.fetch.bind(root) }) {
    const origin = root.location.origin;
    if (root.location.protocol !== 'http:' || root.location.hostname !== '127.0.0.1' || !root.location.port) {
      throw new Error('Solo laboratorio HTTP en 127.0.0.1 con puerto explicito');
    }
    if (typeof obtenerSesion !== 'function') throw new Error('Sesion requerida');
    const mod = root.ZackyLicenciasFrontend.crear({modo:'observacion', obtenerSesion, reloj,
      consultarEstado: async token => {
        if (typeof token !== 'string' || !token || /[\r\n]/.test(token)) throw new Error('Sesion invalida');
        const r = await fetchLocal(origin+'/api/licencias/observacion', {
          method:'GET', headers:{Authorization:'Bearer '+token, Accept:'application/json'},
          cache:'no-store', credentials:'omit', redirect:'error', referrerPolicy:'no-referrer'
        });
        if (!r.ok) throw new Error('Consulta no disponible');
        return r.json();
      }
    });
    return Object.freeze({refrescar:mod.refrescar, limpiar:mod.limpiar, estado:mod.estado,
      comparar:mod.decidir, puedeVista:mod.puedeVista});
  }
  root.ZackyObservacion = Object.freeze({crear});
})(globalThis);
