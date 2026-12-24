# VØID_LOOM · PANOPTICON · app de escritorio

FALLING APART 02: la pieza `panopticon/` empaquetada para Windows y Mac (Electron).

- **Una sola ventana, el cuadro**, a pantalla completa. `F` entra y sale, `Escape` sale, y `Ctrl+Mayús+M` la mueve a la siguiente pantalla.
- **Azar en directo y sin claves**: drand llega por el puente `panopticon://api/` (solo lectura). Sin red sigue con un número de archivo y la tira de LED lo dice.
- **Modo instalación** (menú Panopticon): arranca sola en la pantalla externa y no se cierra con Escape. También «Abrir al encender el ordenador».
- `D` enseña los fps, la resolución y la gráfica. La pieza ajusta sola la resolución.
- Si la GPU falla, la app se reinicia sola con otro modo gráfico y lo recuerda.
- Aviso: destellos de luz.

Se genera sola con GitHub Actions (`.github/workflows/panopticon-app.yml`) al cambiar `panopticon/` o `panopticon-app/` en main; los ejecutables quedan en la release `panopticon-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
