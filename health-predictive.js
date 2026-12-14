// =========================================================================
// 🧠 ZACKY GANTT EXECUTIVE PRO: Salud Predictiva (selector preciso)
// Revision aislada: panel propio, sin tocar badges del proyecto o tareas.
// =========================================================================
(function() {
    'use strict';
    console.log('%c🚀 [Zacky Health] Cargado (selector preciso)', 'color: #10b981; font-weight: bold;');

    function calcularEstadoPredictivo() {
        try {
            // No usar la copia compartida de localStorage como fuente de proyectos.
            if (!localStorage.getItem('authToken') || !window.ZackyLicenciasNavegacion?.puedeVista('dashboard')) return null;
            if (typeof projects === 'undefined' || typeof currentProjectIndex === 'undefined' || !Array.isArray(projects) || !Number.isInteger(currentProjectIndex)) return null;
            const proyecto = projects[currentProjectIndex];
            if (!proyecto || !Array.isArray(proyecto.tasks) || !proyecto.tasks.length || proyecto.tasks.some(t => !t || typeof t !== 'object')) return null;
            const tareas = proyecto.tasks;
            const totalTareas = tareas.length;
            const parseFecha = v => typeof v === 'string' && v.trim() ? Date.parse(v) : NaN;
            const fechasInicio = tareas.map(t => parseFecha(t.startDate));
            const fechasFin = tareas.map(t => parseFecha(t.deadline));
            if (fechasInicio.some((v,i) => !Number.isFinite(v) || !Number.isFinite(fechasFin[i]) || fechasFin[i] < v)) return null;
            const fechaInicio = fechasInicio.reduce((a,b) => Math.min(a,b));
            const fechaFin = fechasFin.reduce((a,b) => Math.max(a,b));
            if (fechaFin <= fechaInicio) return null;

            const tareasCompletadas = tareas.filter(t => t.status === 'Completada' || t.status === 'completed' || t.progress === 100).length;
            const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
            const porcentajeTiempo = Math.max(0, Math.min(100, ((hoy - fechaInicio) / (fechaFin - fechaInicio)) * 100));
            const eficiencia = totalTareas > 0 ? (tareasCompletadas / totalTareas) * 100 : 0;
            const desviacion = porcentajeTiempo - eficiencia;

            let estado, colorBadge, colorTexto, colorFondo, colorBorde, icono, titulo, mensaje;
            if (desviacion > 15) {
                estado = 'EN RIESGO'; colorBadge = '#dc2626'; colorTexto = '#fca5a5'; colorFondo = 'rgba(220, 38, 38, 0.08)'; colorBorde = 'rgba(220, 38, 38, 0.4)';
                icono = '🚨'; titulo = 'ALERTA PREDICTIVA';
                mensaje = `La eficiencia del proyecto está <strong>${desviacion.toFixed(1)} puntos porcentuales</strong> por debajo del tiempo transcurrido. Se recomienda revisar las tareas pendientes y su planificación.`;
            } else if (desviacion > 5) {
                estado = 'PRECAUCIÓN'; colorBadge = '#f59e0b'; colorTexto = '#fcd34d'; colorFondo = 'rgba(245, 158, 11, 0.08)'; colorBorde = 'rgba(245, 158, 11, 0.4)';
                icono = '⚠️'; titulo = 'PREVISIÓN DE RIESGO';
                mensaje = `La eficiencia va <strong>${desviacion.toFixed(1)} puntos</strong> por debajo del tiempo transcurrido. Monitorear de cerca.`;
            } else {
                estado = 'EN TIEMPO'; colorBadge = '#10b981'; colorTexto = '#6ee7b7'; colorFondo = 'rgba(16, 185, 129, 0.08)'; colorBorde = 'rgba(16, 185, 129, 0.4)';
                icono = '✅'; titulo = 'SALUD ÓPTIMA';
                mensaje = `El indicador de avance no muestra un retraso significativo respecto al plazo transcurrido.`;
            }
            return { estado, colorBadge, colorTexto, colorFondo, colorBorde, icono, titulo, mensaje, porcentajeTiempo, eficiencia, desviacion };
        } catch(e) { console.error('[Zacky] Error:', e); return null; }
    }

    function renderizarPanel() {
        const notaAnterior = document.getElementById('zacky-health-note');
        if (notaAnterior) notaAnterior.remove();
        const vista = document.getElementById('dashboardView');
        if (!vista || vista.hidden || vista.classList.contains('hidden') || !vista.getClientRects().length) return;
        const header = vista.querySelector('.dashboard-header');
        if (!header) return;
        const datos = calcularEstadoPredictivo();
        if (!datos) return;
        // El indicador original de estado se conserva; este panel tiene su propio estado.

        const panel = document.createElement('div');
        panel.id = 'zacky-health-note';
        panel.style.cssText = 'margin: 20px 0; width: 100%;';
        panel.innerHTML = `
            <div style="background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%); border: 1px solid ${datos.colorBorde}; border-radius: 12px; padding: 20px 24px; box-shadow: 0 4px 12px rgba(0,0,0,0.3); font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;">
                <div style="display: flex; align-items: center; gap: 12px; margin-bottom: 16px; padding-bottom: 12px; border-bottom: 1px solid rgba(255,255,255,0.1);">
                    <div style="width: 40px; height: 40px; background: linear-gradient(135deg, ${datos.colorBadge} 0%, ${datos.colorBadge}99 100%); border-radius: 8px; display: flex; align-items: center; justify-content: center; font-size: 20px; box-shadow: 0 2px 8px ${datos.colorBadge}66;">${datos.icono}</div>
                    <div>
                        <div style="font-size: 14px; font-weight: 700; color: #f8fafc; letter-spacing: 0.5px;">${datos.titulo} · ${datos.estado}</div>
                        <div style="font-size: 11px; color: #94a3b8; margin-top: 2px;">Indicador orientativo de avance y plazo</div>
                    </div>
                </div>
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 16px;">
                    <div style="background: rgba(15, 23, 42, 0.6); padding: 12px 16px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Tiempo Transcurrido</div>
                        <div style="font-size: 20px; font-weight: 700; color: #60a5fa;">${datos.porcentajeTiempo.toFixed(1)}%</div>
                    </div>
                    <div style="background: rgba(15, 23, 42, 0.6); padding: 12px 16px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Eficiencia Real</div>
                        <div style="font-size: 20px; font-weight: 700; color: ${datos.colorTexto};">${datos.eficiencia.toFixed(1)}%</div>
                    </div>
                    <div style="background: rgba(15, 23, 42, 0.6); padding: 12px 16px; border-radius: 8px; border: 1px solid rgba(255,255,255,0.05);">
                        <div style="font-size: 11px; color: #94a3b8; margin-bottom: 4px;">Desviación</div>
                        <div style="font-size: 20px; font-weight: 700; color: ${datos.colorTexto};">${datos.desviacion.toFixed(1)}%</div>
                    </div>
                </div>
                <div style="background: ${datos.colorFondo}; border-left: 3px solid ${datos.colorBadge}; padding: 12px 16px; border-radius: 6px; font-size: 13px; color: #e2e8f0; line-height: 1.6;">
                    <strong style="color: ${datos.colorTexto};">${datos.icono} ${datos.titulo}:</strong> ${datos.mensaje}
                </div>
            </div>
        `;

        header.insertAdjacentElement('afterend', panel);
    }

    // 🔄 Reintentos + verificación periódica (resiste el re-render del Kanban)
    let intentos = 0;
    function iniciar() {
        intentos++;
        renderizarPanel();
        if (intentos < 10) setTimeout(iniciar, 1500);
    }
    if (document.readyState === 'complete') setTimeout(iniciar, 1500);
    else window.addEventListener('load', () => setTimeout(iniciar, 1500));
    setInterval(renderizarPanel, 4000); // Se re-aplica tras cada re-render del sistema
})();