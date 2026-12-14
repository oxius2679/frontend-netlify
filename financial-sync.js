(function () {
    'use strict';

    const API =
        'https://mi-sistema-proyectos-backend-4.onrender.com';

    function getToken() {
        return localStorage.getItem('authToken') ||
            localStorage.getItem('token') ||
            localStorage.getItem('jwtToken');
    }

    async function request(projectId, method, config) {
        const id = String(projectId ?? '');

        if (!/^[a-zA-Z0-9_-]{1,128}$/.test(id)) {
            throw new Error('Identificador de proyecto inválido');
        }

        const token = getToken();

        if (!token) {
            throw new Error('Sesión no disponible');
        }

        const controller = new AbortController();

        const timer = setTimeout(
            () => controller.abort(),
            method === 'GET' ? 30000 : 90000
        );

        try {
            const options = {
                method,
                cache: 'no-store',
                credentials: 'omit',
                signal: controller.signal,
                headers: {
                    'Accept': 'application/json',
                    'Authorization': `Bearer ${token}`
                }
            };

            if (method === 'POST') {
                options.headers['Content-Type'] =
                    'application/json';

                options.body = JSON.stringify({
                    costConfig: config
                });
            }

            const response = await fetch(
                `${API}/api/configs/evm-financial/${encodeURIComponent(id)}`,
                options
            );

            if (getToken() !== token) {
                throw new Error('La sesión ha cambiado');
            }

            const data = await response.json();

            if (getToken() !== token) {
                throw new Error('La sesión ha cambiado');
            }

            if (!response.ok || data.success !== true) {
                const error = new Error(
                    data.error || 'Error de sincronización'
                );

                error.status = response.status;
                throw error;
            }

            if (String(data.projectId) !== id) {
                throw new Error('Respuesta de proyecto incorrecta');
            }

            return data;

        } finally {
            clearTimeout(timer);
        }
    }

    window.ZackyFinancialSync = Object.freeze({
        async load(projectId) {
            return request(projectId, 'GET');
        },

        async save(projectId, config) {
            return request(projectId, 'POST', config);
        }
    });

})();