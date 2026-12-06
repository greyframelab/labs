# VØID_LOOM · DAEMON · app de escritorio

La pieza `daemon/` empaquetada para Windows y Mac (Electron). Instrumento de música generativa infinita para conciertos.

- **Compone sola, sin fin**, en tiempo real. Alterna tres mundos (NOISE, GLITCH, MONOLITH), y cada sección estrena su kit de batería y su paleta de instrumentos.
- **Dentro va todo**: el código y el banco de 189 sonidos (synths de Surge XT; orquesta y percusión de VSCO 2 CE, Versilian Studios). Funciona sin internet.
- **Se toca en directo** por encima de lo que compone:
  - Teclado del ordenador: `1 2 3` mundo · `N` saltar · `Q` stutter · `W` puerta · `E` tape-stop · `T` impacto · `J K L U I O P` golpes con el kit que suena · `A Z` filtro · espacio pausa.
  - **DDJ-200**: pads A = mundos, saltar, stutter, tape-stop, impacto, puerta. Pads B = bombo, caja, hats, percusión, metal, gong, timbal, caja al revés. Fader A = filtro. PLAY = pausa. CUE = impacto. SYNC = saltar.
  - Cualquier **teclado MIDI**: cada nota dispara un golpe.
- **Modo concierto** (menú Daemon): arranca a pantalla completa y no se cierra con Escape. También "Abrir al encender el ordenador".

Se genera sola con GitHub Actions (`.github/workflows/daemon-app.yml`) al cambiar `daemon/` o `daemon-app/` en main. Los ejecutables quedan en la release `daemon-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
