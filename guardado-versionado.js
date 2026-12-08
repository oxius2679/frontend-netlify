(function (global) {
    'use strict';

    function crearGuardadoVersionado({
        apiUrl,
        obtenerToken,
        usuarioId,
        transporte = (...args) => global.fetch(...args),
        almacenamiento = global.localStorage
    }) {
        const versiones = new Map();
        const pendientes = new Map();
        const guardando = new Set();

        const baseUrl = apiUrl.replace(/\/+$/, '');
        const clonar = dato => JSON.parse(JSON.stringify(dato));
        const ordenar = v => Array.isArray(v) ? v.map(ordenar) :
            v && typeof v === 'object'
                ? Object.fromEntries(Object.keys(v).sort().map(k => [k, ordenar(v[k])]))
                : v;
        const iguales = (a, b) =>
            JSON.stringify(ordenar(a)) === JSON.stringify(ordenar(b));

        if (!usuarioId) {
            throw new Error('Identidad de usuario requerida');
        }

        const claveStorage =
            'zacky_guardado_pendiente_v1_' + String(usuarioId);

        function persistirPendientes() {
            almacenamiento.setItem(
                claveStorage,
                JSON.stringify([...pendientes.entries()])
            );
        }

        function recuperarPendientes() {
            const datos = almacenamiento.getItem(claveStorage);

            if (!datos) return;

            const registros = JSON.parse(datos);

            if (!Array.isArray(registros)) {
                throw new Error(
                    'Registro pendiente invalido; conservado sin modificar'
                );
            }

            for (const registro of registros) {
                if (
                    !Array.isArray(registro) ||
                    registro.length !== 2 ||
                    !registro[1]?.version ||
                    !Array.isArray(registro[1]?.tareasLocales) ||
                    !Array.isArray(registro[1]?.eliminacionesConfirmadas)
                ) {
                    throw new Error(
                        'Registro pendiente invalido; conservado sin modificar'
                    );
                }

                const contenido = registro[1];

                if (contenido.adicionales === undefined) {
                    contenido.adicionales = [];
                }

                if (!Array.isArray(contenido.adicionales)) {
                    throw new Error('Cola de ediciones invalida');
                }
            }

            for (const [id, contenido] of registros) {
                pendientes.set(String(id), contenido);
            }
        }

        recuperarPendientes();

        async function solicitar(ruta, opciones = {}) {
            const token = obtenerToken();

            if (!token) {
                throw new Error('Sesion no disponible');
            }

            const payload = token.split('.')[1]
                .replace(/-/g, '+')
                .replace(/_/g, '/');

            const identidad = JSON.parse(atob(payload));

            if (String(identidad.uid) !== String(usuarioId)) {
                throw new Error('La sesion de usuario ha cambiado');
            }

            const respuesta = await transporte(baseUrl + ruta, {
                ...opciones,
                cache: 'no-store',
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: 'Bearer ' + token
                }
            });

            const datos = await respuesta.json();

            return {
                ...datos,
                success: respuesta.ok && datos.success === true,
                estadoHTTP: respuesta.status
            };
        }

        async function recuperarTodosLosPendientes() {
            const resultados = [];

            for (const id of [...pendientes.keys()]) {
                const resultado = await reenviarPendientes(id);

                resultados.push({
                    projectId: id,
                    ...resultado
                });
            }

            return {
                success: resultados.every(r => r.success),
                resultados
            };
        }

      async function capturarVersion(projectId, tareasEsperadas, soloLeer = false) {
    const id = String(projectId);

    if (pendientes.has(id) || guardando.has(id)) {
        return {
            success: false,
            error: 'CAMBIOS_PENDIENTES'
        };
    }

    const resultado = await solicitar(
        '/api/projects/' +
        encodeURIComponent(id) + '/version'
    );

    if (!resultado.success || !resultado.version) {
        return resultado;
    }

    if (pendientes.has(id) || guardando.has(id)) {
        return {
            success: false,
            error: 'CAMBIOS_PENDIENTES'
        };
    }

    if (
        tareasEsperadas !== undefined &&
        !iguales(tareasEsperadas, resultado.version.base.tasks)
    ) {
        return {
            success: false,
            error: 'VERSION_BASE_NO_COINCIDENTE'
        };
    }

    if (!soloLeer) versiones.set(id, clonar(resultado.version));

    return resultado;
}

        async function guardar(
            projectId,
            tareasLocales,
            eliminacionesConfirmadas = []
        ) {
            const id = String(projectId);

            if (
                !Array.isArray(tareasLocales) ||
                !Array.isArray(eliminacionesConfirmadas)
            ) {
                return {
                    success: false,
                    error: 'DATOS_DE_TAREAS_INVALIDOS'
                };
            }

            const existente = pendientes.get(id);

            if (existente) {
                const anterior = clonar(existente);

                if (!Array.isArray(existente.adicionales)) {
                    existente.adicionales = [];
                }

                const ultimo =
                    existente.adicionales[
                        existente.adicionales.length - 1
                    ] || existente;

                if (
                    !iguales(ultimo.tareasLocales, tareasLocales) ||
                    !iguales(
                        ultimo.eliminacionesConfirmadas,
                        eliminacionesConfirmadas
                    )
                ) {
                    existente.adicionales.push({
                        anterior: clonar(ultimo.tareasLocales),
                        tareasLocales: clonar(tareasLocales),
                        eliminacionesConfirmadas:
                            clonar(eliminacionesConfirmadas)
                    });
                }

                try {
                    persistirPendientes();
                } catch (error) {
                    pendientes.set(id, anterior);

                    return {
                        success: false,
                        pendiente: true,
                        errorStorage: true,
                        error: 'No se pudo conservar la nueva edicion'
                    };
                }

                if (guardando.has(id)) {
                    return {
                        success: false,
                        pendiente: true,
                        adicionalProtegido: true,
                        error: 'GUARDADO_EN_CURSO'
                    };
                }

                return reenviarPendientes(id);
            }

            if (!versiones.has(id)) {
                return {
                    success: false,
                    error: 'VERSION_BASE_NO_DISPONIBLE'
                };
            }

            const datos = {
                version: clonar(versiones.get(id)),
                tareasLocales: clonar(tareasLocales),
                eliminacionesConfirmadas:
                    clonar(eliminacionesConfirmadas),
                adicionales: []
            };

            pendientes.set(id, datos);

            try {
                persistirPendientes();
            } catch (error) {
                return {
                    success: false,
                    pendiente: true,
                    errorStorage: true,
                    error: 'No se pudieron almacenar los cambios pendientes'
                };
            }

            return reenviarPendientes(id);
        }

        async function reenviarPendientes(projectId) {
            const id = String(projectId);

            if (guardando.has(id)) {
                return {
                    success: false,
                    pendiente: true,
                    error: 'GUARDADO_EN_CURSO'
                };
            }

            if (!pendientes.has(id)) {
                return {
                    success: true,
                    sinPendientes: true
                };
            }

            guardando.add(id);

            try {
                let ultimaRespuesta = null;

                while (pendientes.has(id)) {
                    const datos = pendientes.get(id);

                    if (datos.conflicto) {
                        return {
                            success: false,
                            pendiente: true,
                            error: 'REVISION_NECESARIA'
                        };
                    }

                    persistirPendientes();

                    const envio = {
                        version: clonar(datos.version),
                        tareasLocales: clonar(datos.tareasLocales),
                        eliminacionesConfirmadas:
                            clonar(datos.eliminacionesConfirmadas)
                    };

                    const resultado = await solicitar(
                        '/api/projects/' +
                        encodeURIComponent(id) +
                        '/tasks/versioned',
                        {
                            method: 'POST',
                            body: JSON.stringify(envio)
                        }
                    );

                    if (!resultado.success || !resultado.version) {
                        return {
                            ...resultado,
                            success: false,
                            pendiente: true
                        };
                    }

                    ultimaRespuesta = resultado;

                    const actual = pendientes.get(id);
                    const respaldo = clonar(actual);

                    const cola = Array.isArray(actual.adicionales)
                        ? clonar(actual.adicionales)
                        : [];

                    versiones.set(
                        id,
                        clonar(resultado.version)
                    );

                    if (cola.length === 0) {
                        pendientes.delete(id);
                    } else {
                        const siguiente = cola.shift();

                        const tareasConfirmadas =
                            resultado.version.base?.tasks;

                        if (
                            !Array.isArray(tareasConfirmadas) ||
                            !iguales(
                                siguiente.anterior,
                                tareasConfirmadas
                            )
                        ) {
                            actual.conflicto = true;
                            actual.versionConfirmada =
                                clonar(resultado.version);

                            pendientes.set(id, actual);

                            try {
                                persistirPendientes();
                            } catch (error) {
                                pendientes.set(id, respaldo);

                                return {
                                    success: false,
                                    pendiente: true,
                                    confirmadoServidor: true,
                                    errorStorage: true
                                };
                            }

                            return {
                                success: false,
                                pendiente: true,
                                error: 'REVISION_NECESARIA'
                            };
                        }

                        pendientes.set(id, {
                            version: clonar(resultado.version),
                            tareasLocales:
                                clonar(siguiente.tareasLocales),
                            eliminacionesConfirmadas:
                                clonar(
                                    siguiente.eliminacionesConfirmadas
                                ),
                            adicionales: cola
                        });
                    }

                    try {
                        persistirPendientes();
                    } catch (error) {
                        pendientes.set(id, respaldo);

                        return {
                            ...resultado,
                            success: false,
                            confirmadoServidor: true,
                            pendiente: true,
                            errorStorage: true
                        };
                    }
                }

                return {
                    ...ultimaRespuesta,
                    success: true,
                    pendiente: false
                };

            } catch (error) {
                return {
                    success: false,
                    pendiente: pendientes.has(id),
                    error: error.message
                };

            } finally {
                guardando.delete(id);
            }
        }

        return {
            capturarVersion,
            adoptarVersion: (projectId, version) => {
                const id = String(projectId);
                if (pendientes.has(id) || guardando.has(id) ||
                    String(version?.projectId) !== id ||
                    String(version?.usuarioId) !== String(usuarioId) ||
                    !Array.isArray(version?.base?.tasks)) return false;
                versiones.set(id, clonar(version));
                return true;
            },
            recuperarTodosLosPendientes,
            guardar,
            reenviarPendientes,

            tieneVersion: id =>
                versiones.has(String(id)),

            obtenerVersion: id =>
                versiones.has(String(id))
                    ? clonar(versiones.get(String(id)))
                    : null,

            tienePendientes: id =>
                pendientes.has(String(id)),

            obtenerPendientes: id =>
                pendientes.has(String(id))
                    ? clonar(pendientes.get(String(id)))
                    : null
        };
    }

    global.crearGuardadoVersionado = crearGuardadoVersionado;

})(window);