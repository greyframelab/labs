# VØID_LOOM · UNVISITED · app de escritorio

La pieza `unvisited/` empaquetada para Windows y Mac (Electron).

- **Los certificados, en directo**: CertStream y, si no responde, la propia app lee los registros públicos de Certificate Transparency que Chrome da por válidos (lista oficial de Google), toma los últimos certificados de cada uno y los lee (dominios, emisor, huella). La pieza los recoge por el puente `unvisited://ct`. Sin red no nace ninguna sala: no se inventa nada.
- **Consola** en la pantalla principal (vista previa en calidad BAJA) y **SALIDA** sola, a pantalla completa, en el proyector, en la calidad elegida (ALTA: 7,5 M de puntos, necesita gráfica dedicada; MEDIA; BAJA).
- **Modo instalación** (menú Unvisited): arranca sola, abre la salida en el proyector y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/unvisited-app.yml`) al cambiar `unvisited/` o `unvisited-app/` en main; los ejecutables quedan en la release `unvisited-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
