// ============================================
// 📊 FIX COMPLETO PARA DASHBOARD EVM (VERSIÓN DEFINITIVA)
// ============================================

(function() {
    console.log('🔧 Aplicando fix para Dashboard EVM...');
    
    let graficoInicializado = false;
    const autorizado = () => window.ZackyLicenciasNavegacion?.puede?.('dashboardBasico') === true;
    const hoursDashboard = () => window.__EVM_MODE__ === 'costs' ? null : document.getElementById('dashboard-evm-premium');
    let chartTimer = null;
    
    // ========== 1. FUNCIÓN PARA CREAR/ACTUALIZAR GRÁFICO ==========
    function actualizarGraficoEVMDashboard() {
        if (!autorizado()) return;
        const dashboard = hoursDashboard();
        if (!dashboard) return;
        const canvas = dashboard.querySelector('#evmChartCanvas');
        if (!canvas) return;
        
        // Obtener valores actuales
        const pvEl = dashboard.querySelector('#pvValue');
        const evEl = dashboard.querySelector('#evValue');
        const acEl = dashboard.querySelector('#acValue');
        
        const PV = parseFloat(pvEl?.textContent), EV = parseFloat(evEl?.textContent), AC = parseFloat(acEl?.textContent);
        if (![PV, EV, AC].every(Number.isFinite)) return;
        
        const maxVal = Math.max(PV, EV, AC, 100);
        
        // Si el gráfico ya existe, solo actualizar datos
        if (window.evmChartInstance && graficoInicializado) {
            if (window.evmChartInstance.canvas !== canvas) {
                graficoInicializado = false;
            } else if (window.evmChartInstance.data.datasets[0].data.length === 3 &&
                window.evmChartInstance.data.datasets[0].data.every((v,i)=>v === [PV,EV,AC][i]) &&
                window.evmChartInstance.options.scales.y.max === maxVal) {
                return;
            }
        }
        if (window.evmChartInstance && graficoInicializado) {
            window.evmChartInstance.data.datasets[0].data = [PV, EV, AC];
            window.evmChartInstance.options.scales.y.max = maxVal;
            window.evmChartInstance.update();
            return;
        }
        
        // Configurar canvas SOLO UNA VEZ
        if (!graficoInicializado) {
            const container = canvas.parentElement;
            if (container) {
                container.style.cssText = `width:100%; min-height:280px; max-height:320px; overflow:visible; text-align:center; padding:10px 0;`;
            }
            canvas.style.cssText = `width:90% !important; max-width:500px !important; height:240px !important; display:block !important; margin:0 auto !important;`;
            canvas.width = 480;
            canvas.height = 240;
        }
        
        // Destruir anterior si existe
        if (window.evmChartInstance) {
            try { window.evmChartInstance.destroy(); } catch(e) {}
        }
        
        // Crear nuevo gráfico
        const ctx = canvas.getContext('2d');
        window.evmChartInstance = new Chart(ctx, {
            type: 'bar',
            data: {
                labels: ['PV', 'EV', 'AC'],
                datasets: [{
                    label: 'Horas',
                    data: [PV, EV, AC],
                    backgroundColor: ['rgba(59,130,246,0.8)', 'rgba(16,185,129,0.8)', AC > EV ? 'rgba(239,68,68,0.8)' : 'rgba(245,158,11,0.8)'],
                    borderRadius: 6,
                    barPercentage: 0.65
                }]
            },
            options: {
                responsive: false,
                maintainAspectRatio: true,
                plugins: { legend: { position: 'top', labels: { font: { size: 11 } } } },
                scales: {
                    y: { beginAtZero: true, max: maxVal, ticks: { stepSize: Math.ceil(maxVal/5), callback: v => v + 'h' } }
                }
            }
        });
        
        graficoInicializado = true;
        console.log('✅ Gráfico EVM creado');
    }
    
    // ========== 2. FUNCIÓN PRINCIPAL DE ACTUALIZACIÓN ==========
    window.actualizarDashboardEVMCompleto = function() {
        if (!autorizado()) return;
        const dashboard = hoursDashboard();
        if (!dashboard) return;
        const project = projects[currentProjectIndex];
        if (!project) return;
        
        const tasks = project.tasks || [];
        if (tasks.length === 0) return;
        
        // Calcular métricas
        let BAC = 0, AC = 0, EV = 0, PV = 0;
        
        tasks.forEach(task => {
            const estimado = Number(task.estimatedTime) || 0;
            const registrado = Number(task.timeLogged) || 0;
            const progress = Number(task.progress) || 0;
            const status = task.status || 'pending';
            
            BAC += estimado;
            AC += registrado;
            PV += estimado;
            
            let evProgreso = 0;
            if (progress > 0) evProgreso = progress / 100;
            else if (status === 'completed') evProgreso = 1;
            else if (status === 'inProgress') evProgreso = 0.5;
            EV += estimado * evProgreso;
        });
        
        const CPI = AC > 0 ? EV / AC : 1;
        const SPI = PV > 0 ? EV / PV : 1;
        const CV = EV - AC;
        const SV = EV - PV;
        const EAC = CPI > 0 ? BAC / CPI : BAC;
        const ETC = Math.max(0, EAC - AC);
        const VAC = BAC - EAC;
        
        // Actualizar elementos del DOM
        const elementos = {
            pv: dashboard.querySelector('#pvValue'),
            ev: dashboard.querySelector('#evValue'),
            ac: dashboard.querySelector('#acValue'),
            bac: dashboard.querySelector('#bacValue'),
            cpi: dashboard.querySelector('#cpiValue'),
            spi: dashboard.querySelector('#spiValue'),
            cv: dashboard.querySelector('#cvValue'),
            sv: dashboard.querySelector('#svValue'),
            eac: dashboard.querySelector('#eacValue') || dashboard.querySelector('#eacForecastValue'),
            etc: dashboard.querySelector('#etcValue') || dashboard.querySelector('#etcForecastValue'),
            vac: dashboard.querySelector('#vacValue') || dashboard.querySelector('#vacForecastValue'),
            narrative: dashboard.querySelector('#forecastNarrative')
        };
        
        if (elementos.pv) elementos.pv.textContent = `${PV.toFixed(2)} h`;
        if (elementos.ev) elementos.ev.textContent = `${EV.toFixed(2)} h`;
        if (elementos.ac) elementos.ac.textContent = `${AC.toFixed(2)} h`;
        if (elementos.bac) elementos.bac.textContent = `${BAC.toFixed(2)} h`;
        if (elementos.cpi) elementos.cpi.textContent = CPI.toFixed(2);
        if (elementos.spi) elementos.spi.textContent = SPI.toFixed(2);
        if (elementos.cv) elementos.cv.textContent = `${CV >= 0 ? '+' : ''}${CV.toFixed(2)} h`;
        if (elementos.sv) elementos.sv.textContent = `${SV >= 0 ? '+' : ''}${SV.toFixed(2)} h`;
        if (elementos.eac) elementos.eac.textContent = `${EAC.toFixed(2)} h`;
        if (elementos.etc) elementos.etc.textContent = `${ETC.toFixed(2)} h`;
        if (elementos.vac) elementos.vac.textContent = `${VAC >= 0 ? '+' : ''}${VAC.toFixed(2)} h`;
        if (elementos.narrative) {
            elementos.narrative.textContent = VAC < 0 ? '⚠️ El proyecto presenta riesgo de sobreconsumo de horas.' : '✅ El proyecto se mantiene dentro del plan de horas.';
        }
        
        // Actualizar elementos con "—"
        dashboard.querySelectorAll('*').forEach(el => {
            if (!el.firstElementChild && el.textContent === '—') {
                const parent = el.parentElement;
                const txt = parent ? parent.textContent : '';
                if (txt.includes('EAC')) el.textContent = `${EAC.toFixed(2)} h`;
                else if (txt.includes('ETC')) el.textContent = `${ETC.toFixed(2)} h`;
                else if (txt.includes('VAC')) el.textContent = `${VAC >= 0 ? '+' : ''}${VAC.toFixed(2)} h`;
                else if (txt.includes('PV')) el.textContent = `${PV.toFixed(2)} h`;
                else if (txt.includes('EV')) el.textContent = `${EV.toFixed(2)} h`;
                else if (txt.includes('AC')) el.textContent = `${AC.toFixed(2)} h`;
            }
        });
        
        // Semáforo
        const banner = dashboard.querySelector('#evmStatusBanner');
        if (banner) {
            const color = SPI < 1 ? '#ef4444' : (CPI < 1 ? '#f59e0b' : '#10b981');
            banner.style.border = `2px solid ${color}`;
            banner.style.background = `${color}20`;
            banner.textContent = SPI < 1 ? '🔴 PROYECTO EN RIESGO · Requiere acción inmediata' : (CPI < 1 ? '🟡 PROYECTO CON OBSERVACIONES' : '🟢 PROYECTO SALUDABLE');
        }
        
        // Recomendaciones
        const recommendationsDiv = dashboard.querySelector('#evmRecommendations');
        if (recommendationsDiv) {
            recommendationsDiv.innerHTML = `<ul style="margin:0; padding-left:20px;"><li>📊 CPI: ${CPI.toFixed(2)} ${CPI >= 1 ? '✅ Eficiente' : '⚠️ Sobre costo'}</li><li>📈 SPI: ${SPI.toFixed(2)} ${SPI >= 1 ? '✅ Adelantado' : '⚠️ Retrasado'}</li><li>💡 Recomendación: ${SPI >= 1 && CPI >= 1 ? 'Mantener ritmo' : 'Priorizar tareas críticas'}</li></ul>`;
        }
        
        // Actualizar gráfico
        clearTimeout(chartTimer);
        chartTimer = setTimeout(() => {
            if (hoursDashboard() === dashboard && dashboard.isConnected) actualizarGraficoEVMDashboard();
        }, 50);
    };
    
    // ========== 3. CONECTAR CON EL BOTÓN ==========
    const originalOpenEVM = window.openEVMDashboard;
    if (originalOpenEVM) {
        window.openEVMDashboard = function() {
            if (!autorizado()) return;
            const result = originalOpenEVM.apply(this, arguments);
            setTimeout(() => window.actualizarDashboardEVMCompleto(), 500);
            setTimeout(() => window.actualizarDashboardEVMCompleto(), 1000);
            return result;
        };
    }
    
    // ========== 4. OBSERVADOR ==========
    const observer = new MutationObserver(mutations => {
        if (!autorizado() || !hoursDashboard()) return;
        // Ignorar las mutaciones de texto producidas por la propia actualizacion.
        if (mutations.some(m => Array.from(m.addedNodes).some(n => n.nodeType === 1 && (n.matches?.('#eacValue, [class*="EAC"]') || n.querySelector?.('#eacValue, [class*="EAC"]')))) &&
            hoursDashboard()?.querySelector('#eacValue, [class*="EAC"]')) {
            setTimeout(() => window.actualizarDashboardEVMCompleto(), 300);
        }
    });
    const observar = () => observer.observe(document.body, { childList: true, subtree: true });
    if (document.body) observar();
    else document.addEventListener('DOMContentLoaded', observar, {once:true});
    
    console.log('✅ Fix para Dashboard EVM aplicado');
})();