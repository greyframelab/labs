# VØID_LOOM · WAS · app de escritorio

La pieza `was/` empaquetada para Windows y Mac (Electron).

- **Wikipedia, en directo y sin claves**: el flujo EventStreams llega por una conexión en vivo; la API de MediaWiki pasa por el puente `was://api/w` (solo lectura). Sin red, la pieza sigue en MEMORIA y la línea de sala lo dice.
- **Consola** en la pantalla principal (vista previa, estado del dato, últimas 24 h, qué hay en pantalla) y **SALIDA** sola, a pantalla completa, en el proyector; ajusta sola la resolución para ir fluida también con gráfica integrada, y la consola muestra a cuántos fps va.
- **Probar «is» → «was»** y **probar alguien que llega**: para ensayar en sala sin esperar.
- **Modo instalación** (menú Was): arranca sola, abre la salida en el proyector y no se cierra con Escape. También «Abrir al encender el ordenador».
- Si la GPU falla, la app se reinicia sola con otro modo gráfico y lo recuerda.

Se genera sola con GitHub Actions (`.github/workflows/was-app.yml`) al cambiar `was/` o `was-app/` en main; los ejecutables quedan en la release `was-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
