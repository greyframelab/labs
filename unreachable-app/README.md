# VØID_LOOM · UNREACHABLE · app de escritorio

La pieza `unreachable/` empaquetada para Windows y Mac (Electron).

- **El rumor en directo**: anuncios y retiradas de rutas de internet de RIS Live (RIPE NCC) y apagones por país de IODA (Georgia Tech, por el puente `unreachable://ioda`). Sin red, el cuadro se queda quieto y las heridas se cierran despacio: no se inventa nada.
- **Dentro va todo**: el código y la memoria del espacio de direcciones (el cuadro: 428.002 prefijos de 79.946 redes).
- **Consola** en la pantalla principal y **SALIDA** sola, a pantalla completa, en el proyector.
- **Modo instalación** (menú Unreachable): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/unreachable-app.yml`) al cambiar `unreachable/` o `unreachable-app/` en main; los ejecutables quedan en la release `unreachable-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
