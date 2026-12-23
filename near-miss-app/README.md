# VØID_LOOM · NEAR MISS · app de escritorio

La pieza `near-miss/` empaquetada para Windows y Mac (Electron).

- **Cruces en órbita, sin claves**: la predicción de CelesTrak SOCRATES Plus. La app lee la copia que publica el repo cada 8 h; si falta, descarga el fichero de CelesTrak una vez y lo guarda. Sin red usa los cruces que ya tiene y después la MEMORIA del 22 dic 2026, y lo dice en pantalla.
- **Ensayar los 196 m**: para probar en sala el momento fuerte. La pantalla dice «REHEARSAL» mientras dura.
- **Consola** en la pantalla principal (vista previa, último cruce, el siguiente, el próximo a menos de 500 m) y **SALIDA** sola, a pantalla completa, en el proyector; ajusta sola la resolución y la consola muestra a cuántos fps va.
- **Modo instalación** (menú Near Miss): arranca sola, abre la salida en el proyector y no se cierra con Escape. También «Abrir al encender el ordenador».
- Hay destellos: hace falta un aviso en la entrada de la sala.
- Es una obra: no sirve para operar satélites.

Se genera sola con GitHub Actions (`.github/workflows/near-miss-app.yml`) al cambiar `near-miss/` o `near-miss-app/` en main; los ejecutables quedan en la release `near-miss-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
