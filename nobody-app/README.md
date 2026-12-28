# VØID_LOOM · NOBODY · app de escritorio

La pieza `nobody/` empaquetada para Windows y Mac (Electron).

- **Sin internet**: los 856.988 disparos, la luz y el sonido van dentro.
- **Consola** en la pantalla principal (vista previa, qué organoide responde, su último disparo, cuánto falta para la pregunta) y **SALIDA** sola, a pantalla completa, en el proyector. Ajusta sola la resolución y la consola muestra a cuántos fps va.
- **Pasar al siguiente**: salta al siguiente organoide, para ensayar.
- **Memoria**: recuerda por qué segundo va cada organoide. Si se apaga la sala, al día siguiente sigue ahí.
- **Modo instalación** (menú Nobody): arranca sola, abre la salida en el proyector y no se cierra con Escape. También «Abrir al encender el ordenador».
- Hay destellos: hace falta un aviso en la entrada de la sala.
- La luz entra a 1920 px y en la gráfica solo están los planos que tocan (unos 350 MB). Con `?calidad=alta`, a 2560 px (unos 600 MB).

Se genera sola con GitHub Actions (`.github/workflows/nobody-app.yml`) al cambiar `nobody/` o `nobody-app/` en main; los ejecutables quedan en la release `nobody-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
