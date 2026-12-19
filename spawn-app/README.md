# VØID_LOOM · SPAWN · app de escritorio

La pieza `spawn/` empaquetada para Windows y Mac (Electron).

- **Hugging Face, en directo y sin claves**: los modelos nuevos llegan por el puente `spawn://api/models` (solo lectura, solo esa dirección), así no dependen de las reglas del navegador. Si la red falla, la pieza reproduce la grabación real del 19 dic 2026 y la línea de sala lo dice.
- **A pantalla completa** en el proyector cenital (si hay segunda pantalla) o en esta pantalla. Sonido automático, sin clic.
- **Tecla D** (personal de sala): DIRECTO o GRABACIÓN, último sondeo, último modelo, mitosis de la sesión.
- **El tumor se guarda**: al cerrar y volver a abrir, sigue donde lo dejó. Para una exposición nueva, abrir una vez `spawn://app/index.html?reset=1` (o borrar los datos de la app).
- **Modo instalación** (menú Spawn): arranca sola, va al proyector a pantalla completa y no se cierra con Escape. También "Abrir al encender el ordenador".
- Si la GPU falla, la app se reinicia sola con otro modo gráfico (Windows: OpenGL, D3D11on12, Vulkan) y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/spawn-app.yml`) al cambiar `spawn/` o `spawn-app/` en main; los ejecutables quedan en la release `spawn-app-latest`. En sala, usar el instalador.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
