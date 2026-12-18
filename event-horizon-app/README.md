# VØID_LOOM · EVENT HORIZON · app de escritorio

La pieza `event-horizon/` empaquetada para Windows y Mac (Electron).

- **Internet, en directo y sin claves**: seis fuentes abiertas. Wikipedia (EventStreams), certificados TLS (CertStream), rutas que desaparecen (RIPE RIS Live) y Bluesky (Jetstream) llegan por conexiones en vivo; Bitcoin (mempool.space) y los terremotos (USGS) pasan por el puente `eventhorizon://api` (solo lectura, solo esas direcciones). Si todas callan, la pieza deja caer la muestra real guardada (MEMORIA) y la línea de sala lo dice.
- **Consola** en la pantalla principal (vista previa en calidad BAJA, estado de cada fuente, eventos por segundo, último chorro) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA necesita gráfica dedicada; MEDIA; BAJA).
- **Probar el chorro**: botón de la consola que dispara el chorro con el bloque guardado (para ensayar el sonido y la placa en sala).
- **Pantalla de carga**: el vacío, las fuentes, el disco (los primeros 22 s los carriles caen deprisa para llenarlo) y la sala.
- **Modo instalación** (menú Event Horizon): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/event-horizon-app.yml`) al cambiar `event-horizon/` o `event-horizon-app/` en main; los ejecutables quedan en la release `event-horizon-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
