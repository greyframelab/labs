# VØID_LOOM · STATIC · app de escritorio

La pieza `static/` empaquetada para Windows y Mac (Electron), con el banco de sonidos de DAEMON dentro.

- **Radio en directo**: al arrancar, la app lee la lista pública de receptores KiwiSDR (kiwisdr.com, vía `rx.linkfanel.net`) y se conecta por WebSocket al waterfall de uno con plazas libres (solo lectura, una plaza). La pieza recoge las filas por el puente `static://api/wf`.
- **Cambio de receptor**: cada 8 minutos salta a otro receptor de otro país. Si un receptor corta, reconecta; si está lleno o pide contraseña, prueba otro. Menú Static → *Saltar a otro receptor ahora* (Ctrl/Cmd+Mayús+N).
- Sin red, la consola lo dice (SIN SEÑAL) y el tambor sigue girando con lo último que grabó.
- **Consola** en la pantalla principal (vista previa en calidad BAJA) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA necesita gráfica dedicada; MEDIA; BAJA).
- **Sonido**: ARRANCAR EL SONIDO carga el banco (20 sonidos) y el peine empieza a tocar.
- **Modo instalación** (menú Static): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/static-app.yml`) al cambiar `static/`, `static-app/` o `daemon/bank/` en main; los ejecutables quedan en la release `static-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
