# VØID_LOOM · STILL SEEN · app de escritorio

La pieza `still-seen/` empaquetada para Windows y Mac (Electron).

- **Sin internet**: las doce placas, los registros y el sonido van dentro. Con red, pregunta a GBIF una vez al día; si aparece un registro nuevo, entra en su año.
- **Consola** en la pantalla principal (vista previa, lista de los doce, volumen, estado) y **SALIDA** sola, a pantalla completa, en el proyector. Ajusta sola la resolución y la consola muestra a cuántos fps va.
- **Los doce, uno tras otro** (unos 8 minutos) o **solo este animal**, en bucle.
- **Modo instalación** (menú Still Seen): arranca sola, abre la salida en el proyector y no se cierra con Escape. También «Abrir al encender el ordenador».
- Hay destellos: hace falta un aviso en la entrada de la sala.
- La app no está firmada: Windows puede avisar («Más información» → «Ejecutar de todas formas») y en Mac hay que autorizarla en Ajustes → Privacidad y seguridad.

Se genera sola con GitHub Actions (`.github/workflows/still-seen-app.yml`) al cambiar `still-seen/` o `still-seen-app/` en main; los ejecutables quedan en la release `still-seen-app-latest`.

A mano: `npm ci && npm start` · `npm run dist:win` / `npm run dist:mac`.
