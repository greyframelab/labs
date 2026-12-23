# VØID_LOOM · ALL CLEAR · app de escritorio

La pieza `all-clear/` empaquetada para Windows y Mac (Electron).

- **Alertas aéreas de Ucrania, en directo y sin claves**: se leen cada 15 s por el puente `allclear://api/<fuente>` (solo lectura). Tres fuentes en orden: vadimklimenko.com, siren.pp.ua y ubilling.net.ua. Si todas fallan, la sala aguanta lo último que supo y lo dice; nunca se apaga por falta de dato.
- **Consola** en la pantalla principal (vista previa, regiones en alerta, fuente, hora del dato) y **SALIDA** sola, a pantalla completa, en el proyector; ajusta sola la resolución y la consola muestra a cuántos fps va.
- **Ensayar una alerta** y **ensayar un final**: para probar en sala. La pantalla dice «REHEARSAL» mientras dura.
- **Modo instalación** (menú All Clear): arranca sola, abre la salida en el proyector y no se cierra con Escape. También «Abrir al encender el ordenador».
- Luz roja intensa y destellos: hace falta un aviso en la entrada de la sala.
- Es una obra: no sirve para avisar ni para protegerse.

Se genera sola con GitHub Actions (`.github/workflows/all-clear-app.yml`) al cambiar `all-clear/` o `all-clear-app/` en main; los ejecutables quedan en la release `all-clear-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
