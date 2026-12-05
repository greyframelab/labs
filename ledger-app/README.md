# VØID_LOOM · LEDGER · app de escritorio

La pieza `ledger/` empaquetada para Windows y Mac (Electron).

- **Bitcoin, en directo**: la app pregunta a mempool.space (abierto y gratuito) por las transacciones que entran en la red y por cada bloque nuevo. La pieza las recoge por el puente `ledger://api` (solo lectura, solo esa dirección). Sin red no se enciende nada: no se inventa nada.
- **Consola** en la pantalla principal (vista previa en calidad BAJA) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA necesita gráfica dedicada; MEDIA; BAJA).
- **Pantalla de carga**: la ciudad, la red, el último bloque y la luz, con su estado.
- **Modo instalación** (menú Ledger): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/ledger-app.yml`) al cambiar `ledger/` o `ledger-app/` en main; los ejecutables quedan en la release `ledger-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
