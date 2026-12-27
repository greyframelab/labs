# VØID_LOOM · NO ARCHITECT · app de escritorio

FALLING APART 01: la pieza `no-architect/` empaquetada para Windows y Mac (Electron).

- **Una sola ventana, el cuadro**, a pantalla completa. `F` entra y sale, `Escape` sale, y `Ctrl+Mayús+M` la mueve a la siguiente pantalla.
- **Azar en directo y sin claves**: drand llega por el puente `noarchitect://api/` (solo lectura). Sin red sigue con un número de archivo y la tira de LED lo dice.
- **Modo instalación** (menú No Architect): arranca sola en la pantalla externa y no se cierra con Escape. También «Abrir al encender el ordenador».
- **Obra física** (menú No Architect): solo el cuadro en un monitor 4:5 de pie y el código al panel LED por USB. Montaje en `no-architect/README.md`.
- `D` enseña los fps, la resolución y la gráfica. La pieza ajusta sola la resolución.
- Si la GPU falla, la app se reinicia sola con otro modo gráfico y lo recuerda.
- Aviso: destellos de luz.

Se genera sola con GitHub Actions (`.github/workflows/no-architect-app.yml`) al cambiar `no-architect/` o `no-architect-app/` en main; los ejecutables quedan en la release `no-architect-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
