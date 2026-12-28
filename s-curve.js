// ============================================
// 📈 CURVA S - MÓDULO DEFINITIVO CON SELECTOR MANUAL
// ============================================
// ✅ Incluye un desplegable para seleccionar el proyecto manualmente
// ✅ También detecta automáticamente el proyecto activo (por si la interfaz lo actualiza)
// ✅ Sin valores hardcodeados
// ✅ Botón amarillo después de Dashboard 4D
// ============================================

(function(global) {
    'use strict';

    // ============================================
    // 1. CONFIGURACIÓN E IDIOMA
    // ============================================
    function getLang() {
        return localStorage.getItem('preferredLanguage') || 'es';
    }

    const translations = {
        es: {
            
            title: '📈 Curva S del Proyecto',
            subtitle: 'Análisis de Avance Planificado vs Real',
            planned: 'Planificado',
            actual: 'Real',
            progressLabel: 'Avance Acumulado (%)',
            weekLabel: 'Semanas',
            exportBtn: '📥 Exportar Gráfico',
            closeBtn: '✕ Cerrar',
            totalHoursPlanned: 'Horas Planificadas',
            totalHoursActual: 'Horas Reales',
            deviation: 'Desviación',
            ahead: 'Adelantado',
            behind: 'Retrasado',
            onTrack: 'En línea',
            noData: 'No hay datos suficientes para generar la curva S.',
            noTasks: 'El proyecto no tiene tareas con fechas y horas estimadas.',
            selectProject: 'Seleccionar proyecto:',
            menuButton: '📈 Curva S'
        },
        en: {
 
            title: '📈 Project S-Curve',
            subtitle: 'Planned vs Actual Progress Analysis',
            planned: 'Planned',
            actual: 'Actual',
            progressLabel: 'Cumulative Progress (%)',
            weekLabel: 'Weeks',
            exportBtn: '📥 Export Chart',
            closeBtn: '✕ Close',
            totalHoursPlanned: 'Planned Hours',
            totalHoursActual: 'Actual Hours',
            deviation: 'Deviation',
            ahead: 'Ahead',
            behind: 'Behind',
            onTrack: 'On Track',
            noData: 'Not enough data to generate S-Curve.',
            noTasks: 'Project has no tasks with dates and estimated hours.',
            selectProject: 'Select project:',
            menuButton: '📈 S-Curve'
        }
    };

    function t(key) {
        const lang = getLang();
        return translations[lang]?.[key] || translations.es[key] || key;
    }

    // ============================================
    // 2. OBTENER PROYECTOS Y PROYECTO ACTIVO
    // ============================================
    function getProjects() {
        return global.projects || [];
    }

    function getCurrentProject() {
        // Primero intentar detectar por DOM (elemento activo)
        const activeEl = document.querySelector('.project-item.active, .menu-item.active, li.active, .nav-link.active');
        if (activeEl) {
            let name = activeEl.dataset?.name || activeEl.dataset?.projectName || activeEl.textContent.trim();
            name = name.replace(/[📁📂🗂️📊]/g, '').trim();
            const projects = getProjects();
            for (let p of projects) {
                if (p.name === name) {
                    return p;
                }
            }
        }

        // Fallback: usar índice global
        const idx = global.currentProjectIndex;
        const projects = getProjects();
        if (typeof idx === 'number' && idx >= 0 && idx < projects.length) {
            return projects[idx];
        }

        // Último recurso: primer proyecto
        if (projects.length > 0) {
            return projects[0];
        }
        return null;
    }

    // ============================================
    // 3. CÁLCULO DE CURVA S
    // ============================================
    function calculateSCurve(tasks) {
        if (!tasks || tasks.length === 0) return null;

        const dates = [];
        tasks.forEach(task => {
            if (task.startDate) dates.push(new Date(task.startDate));
            if (task.deadline) dates.push(new Date(task.deadline));
        });
        if (dates.length === 0) return null;

        const minDate = new Date(Math.min(...dates));
        const maxDate = new Date(Math.max(...dates));
        minDate.setHours(0, 0, 0, 0);
        maxDate.setHours(0, 0, 0, 0);

        const totalDays = Math.ceil((maxDate - minDate) / (1000 * 60 * 60 * 24));
        const numPoints = Math.min(Math.max(totalDays, 4), 52);
        const step = Math.max(1, Math.floor(totalDays / (numPoints - 1)));

        const timePoints = [];
        let current = new Date(minDate);
        while (current <= maxDate) {
            timePoints.push(new Date(current));
            current.setDate(current.getDate() + step);
        }
        if (timePoints[timePoints.length - 1] < maxDate) {
            timePoints.push(new Date(maxDate));
        }

        const totalPlanned = tasks.reduce((sum, t) => sum + (Number(t.estimatedTime) || 0), 0);
        const totalActual = tasks.reduce((sum, t) => sum + (Number(t.timeLogged) || 0), 0);

        const plannedCurve = timePoints.map(date => {
            let planned = 0;
            tasks.forEach(task => {
                if (!task.startDate || !task.deadline) return;
                const start = new Date(task.startDate);
                const end = new Date(task.deadline);
                const estimated = Number(task.estimatedTime) || 0;
                if (estimated === 0) return;
                if (date >= start && date <= end) {
                    const totalDuration = (end - start) / (1000 * 60 * 60 * 24);
                    const elapsed = (date - start) / (1000 * 60 * 60 * 24);
                    const progress = totalDuration > 0 ? Math.min(1, elapsed / totalDuration) : 1;
                    planned += estimated * progress;
                } else if (date > end) {
                    planned += estimated;
                }
            });
            return planned;
        });

        const actualCurve = timePoints.map(date => {
            let actual = 0;
            tasks.forEach(task => {
                const estimated = Number(task.estimatedTime) || 0;
                if (estimated === 0) return;
                if (task.status === 'completed') {
                    actual += estimated;
                    return;
                }
                if (task.deadline) {
                    const end = new Date(task.deadline);
                    if (date > end && task.status !== 'pending') {
                        actual += estimated;
                        return;
                    }
                }
                let progress = 0;
                if (task.progress !== undefined && task.progress !== null) {
                    progress = Math.min(1, Number(task.progress) / 100);
                } else if (task.timeLogged && task.estimatedTime) {
                    progress = Math.min(1, Number(task.timeLogged) / estimated);
                } else if (task.status === 'inProgress') {
                    progress = 0.5;
                }
                actual += estimated * progress;
            });
            return actual;
        });

        const maxTotal = Math.max(...plannedCurve, ...actualCurve, 1);
        const plannedPercent = plannedCurve.map(v => (v / maxTotal) * 100);
        const actualPercent = actualCurve.map(v => (v / maxTotal) * 100);

        const lang = getLang();
        const labels = timePoints.map(date => {
            return date.toLocaleDateString(lang === 'es' ? 'es-ES' : 'en-US', {
                month: 'short',
                day: 'numeric'
            });
        });

        return {
            labels,
            planned: plannedPercent,
            actual: actualPercent,
            totalPlanned,
            totalActual,
            maxTotal,
            deviation: plannedPercent[plannedPercent.length - 1] - actualPercent[actualPercent.length - 1],
            finalPlanned: plannedPercent[plannedPercent.length - 1],
            finalActual: actualPercent[actualPercent.length - 1]
        };
    }

    // ============================================
    // 4. VARIABLES GLOBALES DEL MÓDULO
    // ============================================
    let sCurveChartInstance = null;
    let sCurveContainer = null;
    let sCurveData = null;
    let currentProject = null;

    // ============================================
    // 5. RENDERIZADO (con selector de proyecto)
    // ============================================
    function accesoCurvaS() {
        const gate = global.ZackyLicenciasNavegacion;
        if (gate?.estado?.()?.modo === 'nuevo' && gate?.puede?.('curvaS') === true) return true;
        const msg = global.ZackyMensajeLicenciaV2?.('curvaS') || 'Curva S requiere Elite o superior.';
        if (typeof global.showNotification === 'function') global.showNotification(msg, 'error');
        else global.alert(msg);
        return false;
    }

    // Canvas uses real color values (CSS variables are not resolved by Chart.js).
    // Keep these aligned with the two ZACKY appearance palettes.
    function chartPalette() {
        return document.documentElement.dataset.zackyTheme === 'light'
            ? { text:'#1c2b40', muted:'#50647a', grid:'#dce4ec', border:'#c9d5e1',
                tooltip:'#ffffff', planned:'#215a96', actual:'#136546',
                plannedFill:'rgba(33,90,150,0.10)', actualFill:'rgba(19,101,70,0.10)' }
            : { text:'#e9eff7', muted:'#a8b8cb', grid:'rgba(255,255,255,0.07)', border:'#34475d',
                tooltip:'#162435', planned:'#60a5fa', actual:'#34d399',
                plannedFill:'rgba(59,130,246,0.10)', actualFill:'rgba(16,185,129,0.10)' };
    }

    function updateChartTheme() {
        if (sCurveContainer) sCurveContainer.style.colorScheme = document.documentElement.dataset.zackyTheme === 'light' ? 'light' : 'dark';
        if (!sCurveChartInstance) return;
        const p = chartPalette();
        const chart = sCurveChartInstance;
        const [planned, actual] = chart.data.datasets;
        Object.assign(planned, { borderColor:p.planned, pointBackgroundColor:p.planned, backgroundColor:p.plannedFill });
        Object.assign(actual, { borderColor:p.actual, pointBackgroundColor:p.actual, backgroundColor:p.actualFill });
        chart.options.plugins.legend.labels.color = p.text;
        Object.assign(chart.options.plugins.tooltip, {
            backgroundColor:p.tooltip, titleColor:p.text, bodyColor:p.text, borderColor:p.border
        });
        for (const axis of ['x','y']) {
            const scale = chart.options.scales[axis];
            scale.title.color = p.muted;
            scale.ticks.color = p.muted;
            scale.grid.color = p.grid;
            scale.border.color = p.border;
        }
        chart.update('none');
    }

    function prepararContenedor() {
        if (sCurveContainer?._cleanup) { sCurveContainer._cleanup(); sCurveContainer._cleanup = null; }
        if (sCurveChartInstance) { sCurveChartInstance.destroy(); sCurveChartInstance = null; }
        // Crear o limpiar contenedor
        if (sCurveContainer && sCurveContainer.parentNode) {
            sCurveContainer.innerHTML = '';
        } else {
            sCurveContainer = document.createElement('div');
            sCurveContainer.id = 'sCurveContainer';
            sCurveContainer.style.cssText = `
                position: fixed;
                inset: 0;
                box-sizing: border-box;
                background: var(--zx-bg, #0d1622) !important;
                color: var(--zx-text, #e9eff7) !important;
                backdrop-filter: none !important;
                -webkit-backdrop-filter: none !important;
                z-index: 1000000;
                display: flex;
                align-items: center;
                justify-content: center;
                padding: 20px;
                overflow: auto;
                font-family: 'Inter', 'Segoe UI', system-ui, sans-serif;
            `;
            document.body.appendChild(sCurveContainer);
        }
        sCurveContainer.style.colorScheme = document.documentElement.dataset.zackyTheme === 'light' ? 'light' : 'dark';
    }

    // Conserva abierto el mismo panel cuando aun no existen datos para graficar.
    function mostrarSinDatos(mensaje, proyectos, proyecto) {
        prepararContenedor();
        sCurveData = null;
        currentProject = proyecto || null;
        const panel = document.createElement('div');
        panel.style.cssText = 'background:var(--zx-panel,#162435)!important;border-radius:32px;width:100%;max-width:1200px;max-height:90vh;padding:30px;border:1px solid var(--zx-border,#34475d)!important;color:var(--zx-text,#e9eff7)!important;box-sizing:border-box;overflow:auto;';
        const titulo = document.createElement('h2'); titulo.textContent = t('title'); titulo.style.cssText = 'color:var(--zx-text,#e9eff7)!important;text-shadow:none!important;-webkit-text-fill-color:currentColor!important;';
        const nota = document.createElement('p'); nota.textContent = mensaje; nota.style.cssText = 'color:var(--zx-muted,#a8b8cb)!important;';
        const cerrar = document.createElement('button'); cerrar.textContent = t('closeBtn');
        cerrar.id = 'sCurveCloseBtn'; cerrar.style.cssText = 'background:var(--zx-panel,#162435)!important;border:1px solid var(--zx-red,#ff9e9e)!important;color:var(--zx-red,#ff9e9e)!important;padding:10px 20px;border-radius:40px;cursor:pointer;box-shadow:none!important;text-shadow:none!important;';
        cerrar.addEventListener('click', closeSCurve);
        panel.appendChild(titulo);
        if (proyectos.length) {
            const label = document.createElement('label'); label.textContent = t('selectProject') + ' ';
            const selector = document.createElement('select'); selector.id = 'sCurveProjectSelector'; selector.style.cssText = 'background:var(--zx-panel,#162435)!important;color:var(--zx-text,#e9eff7)!important;border:1px solid var(--zx-border,#34475d)!important;padding:8px 16px;border-radius:20px;';
            proyectos.forEach((p,i) => {const op=document.createElement('option');op.value=String(i);op.style.cssText='background:var(--zx-panel,#162435)!important;color:var(--zx-text,#e9eff7)!important;';op.textContent=p.name+' ('+(p.tasks?.length||0)+')';op.selected=p===proyecto;selector.appendChild(op);});
            selector.addEventListener('change',()=>{const p=proyectos[Number(selector.value)];if(p)render(sCurveContainer,p);});
            label.appendChild(selector);panel.appendChild(label);
        }
        panel.appendChild(nota);panel.appendChild(cerrar);sCurveContainer.appendChild(panel);
        const esc=e=>{if(e.key==='Escape')closeSCurve();};
        document.addEventListener('keydown',esc);
        sCurveContainer._cleanup=()=>document.removeEventListener('keydown',esc);
    }

    function render(container, project) {
        if (!accesoCurvaS()) { closeSCurve(); return; }
        const projects = getProjects();
        if (projects.length === 0) {
            mostrarSinDatos(t('noData'), projects, project);
            return;
        }

        // Si no se pasa proyecto, intentar obtener el activo
        if (!project) {
            project = getCurrentProject();
        }
        // Si aún no hay proyecto, usar el primero
        if (!project && projects.length > 0) {
            project = projects[0];
        }
        if (!project) {
            mostrarSinDatos(t('noData'), projects, project);
            return;
        }

        currentProject = project;

        const tasks = project.tasks || [];
        if (tasks.length === 0) {
            mostrarSinDatos(t('noTasks') + ' — ' + project.name, projects, project);
            return;
        }

        const data = calculateSCurve(tasks);
        if (!data) {
            mostrarSinDatos(t('noData'), projects, project);
            return;
        }
        sCurveData = data;

        // --- Mostrar resultados en consola ---
        console.log(`📈 Curva S para "${project.name}":`);
        console.log(`  Planificado: ${data.totalPlanned.toFixed(2)}h, Real: ${data.totalActual.toFixed(2)}h, Desviación: ${data.deviation.toFixed(2)}%`);

        const diff = data.deviation;
        let statusText = t('onTrack');
        let statusColor = 'var(--zx-green,#63d5ac)';
        if (diff > 3) {
            statusText = t('ahead');
            statusColor = 'var(--zx-blue,#a8cef9)';
        } else if (diff < -3) {
            statusText = t('behind');
            statusColor = 'var(--zx-red,#ff9e9e)';
        }

        prepararContenedor();

        // Generar opciones del selector
        let optionsHtml = projects.map(p =>
            `<option style="background:var(--zx-panel,#162435)!important;color:var(--zx-text,#e9eff7)!important;" value="${p.name}" ${p.name === project.name ? 'selected' : ''}>${p.name} (${p.tasks?.length || 0} tareas)</option>`
        ).join('');

        // HTML con selector
        sCurveContainer.innerHTML = `
            <div style="
                background: var(--zx-panel,#162435) !important;
                color: var(--zx-text,#e9eff7) !important;
                box-sizing: border-box;
                border-radius: 32px;
                width: 100%;
                max-width: 1200px;
                max-height: 90vh;
                padding: 30px;
                border: 1px solid var(--zx-border,#34475d) !important;
                box-shadow: none !important;
                display: flex;
                flex-direction: column;
                overflow: auto;
            ">
                <!-- HEADER con selector -->
                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 20px; flex-wrap: wrap; gap: 15px;">
                    <div style="display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
                        <h2 style="margin: 0; font-size: 28px; font-weight: 700; color: var(--zx-text,#e9eff7) !important; text-shadow:none!important; -webkit-text-fill-color:currentColor!important;">
                            ${t('title')}
                        </h2>
                        <div style="display: flex; align-items: center; gap: 8px; background: var(--zx-shell,#101c2a) !important; border: 1px solid var(--zx-border,#34475d); padding: 5px 15px; border-radius: 40px;">
                            <span style="color: var(--zx-muted,#a8b8cb) !important; font-size: 13px;">${t('selectProject')}</span>
                            <select id="sCurveProjectSelector" style="
                                background: var(--zx-panel,#162435) !important;
                                color: var(--zx-text,#e9eff7) !important;
                                border: 1px solid var(--zx-border,#34475d) !important;
                                border-radius: 20px;
                                padding: 8px 16px;
                                font-size: 14px;
                                cursor: pointer;
                                font-weight: 500;
                            ">
                                ${optionsHtml}
                            </select>
                        </div>
                    </div>
                    <div style="display: flex; align-items: center; gap: 15px; flex-wrap: wrap;">
                        <div style="background: var(--zx-shell,#101c2a); border: 1px solid ${statusColor}; border-radius: 40px; padding: 8px 20px;">
                            <span style="color: ${statusColor} !important; font-weight: 600;">${statusText}</span>
                        </div>
                        <button id="sCurveExportBtn" style="
                            background: var(--zx-primary,#dbc08e) !important;
                            border: 1px solid var(--zx-primary,#dbc08e) !important;
                            color: var(--zx-primary-ink,#172438) !important;
                            box-shadow: none !important;
                            text-shadow: none !important;
                            padding: 10px 20px;
                            border-radius: 40px;
                            cursor: pointer;
                            font-weight: 600;
                            transition: none;
                            display: flex;
                            align-items: center;
                            gap: 8px;
                        ">
                            📥 ${t('exportBtn')}
                        </button>
                        <button id="sCurveCloseBtn" style="
                            background: var(--zx-panel,#162435) !important;
                            border: 1px solid var(--zx-red,#ff9e9e) !important;
                            color: var(--zx-red,#ff9e9e) !important;
                            box-shadow: none !important;
                            text-shadow: none !important;
                            padding: 10px 20px;
                            border-radius: 40px;
                            cursor: pointer;
                            font-weight: 600;
                            transition: none;
                        ">
                            ${t('closeBtn')}
                        </button>
                    </div>
                </div>

                <!-- MÉTRICAS -->
                <div style="display: grid; grid-template-columns: repeat(3, 1fr); gap: 20px; margin-bottom: 25px;">
                    <div style="background: var(--zx-shell,#101c2a) !important; border: 1px solid var(--zx-border,#34475d); border-radius: 16px; padding: 18px; text-align: center;">
                        <div style="color: var(--zx-muted,#a8b8cb) !important; font-size: 12px; text-transform: uppercase;">${t('totalHoursPlanned')}</div>
                        <div style="font-size: 28px; font-weight: 700; color: var(--zx-blue,#a8cef9) !important;">${data.totalPlanned.toFixed(1)}h</div>
                    </div>
                    <div style="background: var(--zx-shell,#101c2a) !important; border: 1px solid var(--zx-border,#34475d); border-radius: 16px; padding: 18px; text-align: center;">
                        <div style="color: var(--zx-muted,#a8b8cb) !important; font-size: 12px; text-transform: uppercase;">${t('totalHoursActual')}</div>
                        <div style="font-size: 28px; font-weight: 700; color: var(--zx-green,#63d5ac) !important;">${data.totalActual.toFixed(1)}h</div>
                    </div>
                    <div style="background: var(--zx-shell,#101c2a) !important; border: 1px solid var(--zx-border,#34475d); border-radius: 16px; padding: 18px; text-align: center;">
                        <div style="color: var(--zx-muted,#a8b8cb) !important; font-size: 12px; text-transform: uppercase;">${t('deviation')}</div>
                        <div style="font-size: 28px; font-weight: 700; color: ${diff > 0 ? 'var(--zx-blue,#a8cef9)' : diff < 0 ? 'var(--zx-red,#ff9e9e)' : 'var(--zx-green,#63d5ac)'} !important;">
                            ${diff > 0 ? '+' : ''}${diff.toFixed(1)}%
                        </div>
                    </div>
                </div>

                <!-- GRÁFICO -->
                <div style="flex: 1; min-height: 400px; position: relative; background: var(--zx-shell,#101c2a) !important; border:1px solid var(--zx-border,#34475d); border-radius: 16px; padding: 20px;">
                    <canvas id="sCurveChart" style="width: 100%; height: 100%;"></canvas>
                </div>

                <!-- FOOTER -->
                <div style="margin-top: 20px; display: flex; justify-content: space-between; color: var(--zx-muted,#a8b8cb) !important; font-size: 12px;">
                    <span>📊 ${t('weekLabel')}</span>
                    <span>${new Date().toLocaleString()}</span>
                </div>
            </div>
        `;

        // Inicializar gráfico
        const canvas = document.getElementById('sCurveChart');
        if (canvas) {
            const palette = chartPalette();
            const ctx = canvas.getContext('2d');
            canvas.width = canvas.parentElement.clientWidth - 40;
            canvas.height = canvas.parentElement.clientHeight - 40;

            if (sCurveChartInstance) {
                sCurveChartInstance.destroy();
                sCurveChartInstance = null;
            }

            sCurveChartInstance = new Chart(ctx, {
                type: 'line',
                data: {
                    labels: data.labels,
                    datasets: [
                        {
                            label: t('planned'),
                            data: data.planned,
                            borderColor: palette.planned,
                            backgroundColor: palette.plannedFill,
                            borderWidth: 3,
                            fill: true,
                            tension: 0.3,
                            pointRadius: 3,
                            pointBackgroundColor: palette.planned
                        },
                        {
                            label: t('actual'),
                            data: data.actual,
                            borderColor: palette.actual,
                            backgroundColor: palette.actualFill,
                            borderWidth: 3,
                            fill: true,
                            tension: 0.3,
                            pointRadius: 3,
                            pointBackgroundColor: palette.actual
                        }
                    ]
                },
                options: {
                    responsive: true,
                    maintainAspectRatio: false,
                    animation: false,
                    plugins: {
                        legend: {
                            position: 'top',
                            labels: {
                                color: palette.text,
                                font: { size: 14, weight: '600' },
                                padding: 20
                            }
                        },
                        tooltip: {
                            backgroundColor: palette.tooltip,
                            titleColor: palette.text,
                            bodyColor: palette.text,
                            borderColor: palette.border,
                            borderWidth: 1,
                            callbacks: {
                                label: function(context) {
                                    return context.dataset.label + ': ' + context.parsed.y.toFixed(1) + '%';
                                }
                            }
                        }
                    },
                    scales: {
                        y: {
                            beginAtZero: true,
                            max: 100,
                            title: {
                                display: true,
                                text: t('progressLabel'),
                                color: palette.muted
                            },
                            ticks: {
                                color: palette.muted,
                                callback: function(value) { return value + '%'; }
                            },
                            grid: { color: palette.grid },
                            border: { color: palette.border }
                        },
                        x: {
                            title: {
                                display: true,
                                text: t('weekLabel'),
                                color: palette.muted
                            },
                            ticks: {
                                color: palette.muted,
                                maxRotation: 45,
                                autoSkip: true,
                                maxTicksLimit: 20
                            },
                            grid: { color: palette.grid },
                            border: { color: palette.border }
                        }
                    }
                }
            });
        }

        // Eventos
        document.getElementById('sCurveCloseBtn')?.addEventListener('click', closeSCurve);

        document.getElementById('sCurveExportBtn')?.addEventListener('click', function() {
            if (!accesoCurvaS()) { closeSCurve(); return; }
            const canvas = document.getElementById('sCurveChart');
            if (canvas) {
                const link = document.createElement('a');
                link.download = `s-curve_${project.name.replace(/\s+/g, '_')}.png`;
                link.href = canvas.toDataURL('image/png');
                link.click();
            }
        });

        // Selector de proyecto
        document.getElementById('sCurveProjectSelector')?.addEventListener('change', function(e) {
            const selectedName = e.target.value;
            const selectedProject = projects.find(p => p.name === selectedName);
            if (selectedProject) {
                // Actualizar el índice global para sincronizar con la interfaz
                const idx = projects.indexOf(selectedProject);
                if (idx !== -1) {
                    global.currentProjectIndex = idx;
                }
                // Re-renderizar con el nuevo proyecto
                render(sCurveContainer, selectedProject);
            }
        });

        // Cerrar con Escape
        const escHandler = function(e) {
            if (e.key === 'Escape') {
                closeSCurve();
                document.removeEventListener('keydown', escHandler);
            }
        };
        document.addEventListener('keydown', escHandler);

        // Redimensionar
        const resizeHandler = function() {
            if (sCurveChartInstance) {
                sCurveChartInstance.resize();
            }
        };
        window.addEventListener('resize', resizeHandler);

        // Guardar limpieza
        sCurveContainer._cleanup = function() {
            window.removeEventListener('resize', resizeHandler);
            document.removeEventListener('keydown', escHandler);
        };
    }

    function closeSCurve() {
        if (sCurveContainer) {
            if (sCurveContainer._cleanup) sCurveContainer._cleanup();
            sCurveContainer.remove();
            sCurveContainer = null;
        }
        if (sCurveChartInstance) {
            sCurveChartInstance.destroy();
            sCurveChartInstance = null;
        }
        sCurveData = null;
        currentProject = null;
    }

    // ============================================
    // 6. REFRESCAR IDIOMA
    // ============================================
    function refreshLanguage() {
        if (sCurveContainer && currentProject) {
            render(sCurveContainer, currentProject);
        }
    }

    // ============================================
    // 7. LANZAR CURVA S
    // ============================================
    function launch() {
        if (sCurveContainer?.parentNode) {
            closeSCurve();
            return;
        }
        if (sCurveContainer) closeSCurve();
        if (!accesoCurvaS()) return;
        const project = getCurrentProject();
        const projects = getProjects();
        if (projects.length === 0) {
            alert('❌ No hay proyectos disponibles.');
            return;
        }
        render(null, project || projects[0]);
    }

    // ============================================
    // 8. BOTÓN CURVA S (AMARILLO, DESPUÉS DE DASHBOARD 4D)
    // ============================================
    function addSCurveButton() {
        const sidebar = document.querySelector('aside, #sidebar, .sidebar, .side-menu, .menu-lateral');
        if (!sidebar) {
            setTimeout(addSCurveButton, 500);
            return;
        }

        const existingBtn = document.getElementById('sCurveSidebarBtn');
        if (existingBtn) existingBtn.remove();

        // Buscar Dashboard 4D
        let dashboard4D = document.getElementById('showDashboard4DView');
        if (!dashboard4D) {
            const allItems = sidebar.querySelectorAll('li, .menu-item, .nav-item');
            for (const item of allItems) {
                if (item.textContent.includes('Dashboard 4D') || item.textContent.includes('Dashboard4D')) {
                    dashboard4D = item;
                    break;
                }
            }
        }

        const btn = document.createElement('button');
        btn.id = 'sCurveSidebarBtn';
        btn.textContent = localStorage.getItem('preferredLanguage') === 'en' ? 'S-Curve' : 'Curva S';

        // Appearance is controlled by the shared stylesheet.

        btn.addEventListener('click', (e) => {
            e.preventDefault();
            e.stopPropagation();
            launch();
        });

        if (dashboard4D) {
            const targetLi = dashboard4D.closest('li');
            if (targetLi) {
                targetLi.parentNode.insertBefore(btn, targetLi.nextSibling);
            } else {
                dashboard4D.parentNode.insertBefore(btn, dashboard4D.nextSibling);
            }
        } else {
            sidebar.appendChild(btn);
        }

        console.log('✅ Botón Curva S insertado.');

        // No style-protection timer.
    }

    // ============================================
    // 9. EXPOSICIÓN GLOBAL
    // ============================================
    global.SCurve = {
        launch: launch,
        render: render,
        refreshLanguage: refreshLanguage,
        close: closeSCurve,
        addButton: addSCurveButton,
        getCurrentProject: getCurrentProject,
        debug: {
            projects: getProjects,
            currentIndex: () => global.currentProjectIndex
        }
    };

    document.addEventListener('languageChanged', refreshLanguage);
    document.addEventListener('zackyThemeChanged', updateChartTheme);

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addSCurveButton);
    } else {
        addSCurveButton();
    }

    console.log('📈 Módulo Curva S cargado con selector manual de proyectos.');
    console.log('💡 Ahora puedes elegir el proyecto desde el desplegable dentro de la Curva S.');

})(window);