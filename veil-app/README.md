# VØID_LOOM · VEIL · app de escritorio

La pieza `veil/` empaquetada para Windows y Mac (Electron).

- **El viento solar, en directo**: la app pregunta cada 2 minutos a NOAA SWPC (abierto y gratuito) por el viento solar que mide el satélite activo en L1: velocidad, densidad y campo magnético. La pieza los recoge por el puente `veil://api` (solo lectura, solo esas dos direcciones). Sin red, sigue con la última lectura real y lo dice.
- **Consola** en la pantalla principal (vista previa en calidad BAJA) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA, MEDIA o BAJA: ALTA lleva tres láminas en el velo; MEDIA y BAJA, dos y una malla más ligera). La salida ajusta sola la resolución a lo que dé la gráfica y, si no llega, retira la tercera lámina; en una gráfica integrada, si aún le cuesta, usa MEDIA.
- **Pantalla de carga**: el velo, el viento, el campo y la máquina, con su estado.
- **Modo instalación** (menú Veil): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/veil-app.yml`) al cambiar `veil/` o `veil-app/` en main; los ejecutables quedan en la release `veil-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
