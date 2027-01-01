# VØID_LOOM · UNHANDLED · app de escritorio

La pieza `unhandled/` empaquetada para Windows y Mac (Electron). Instrumento de errorcore: compone canciones enteras, las rompe y las exporta. Funciona sin internet.

- **AUTO** (por defecto): la canción avanza, comete sus errores y, al acabar, empieza otra.
- **LIVE**: la parte que suena se repite y los errores los tocas tú.
- **Errores** (mantener): SKIP, FREEZE, REVERSE, TAPE, RATE, CRUSH, DROP, SCATTER. Arrastra a los lados para cortar más fino o más grueso. Arrastra la imagen para hacer scratch.
- **KEEP** guarda la canción. **NEW SONG** escribe otra. Toca una parte de la barra para saltar a ella.
- **EXPORT**: MP3, RELEASE (WAV 24 bits, MP3, portada, MIDI y ficha), STEMS (ocho pistas) y TAKE (lo que has grabado con REC).
- **MORE**: editar la parte, voces y golpes sueltos.
- **Teclado**: `Q`-`I` errores · `A`-`K` golpes · `1`-`8` silenciar voces · `Z` `X` tamaño del corte · `N` canción nueva · espacio, pausa.
- **DDJ-200** (permiso MIDI ya concedido): pads izquierdos, errores; con SHIFT, silenciar voz; pads derechos, golpes; jog izquierdo, scratch; fader izquierdo, tamaño del corte; PLAY izquierdo, pausa; PLAY derecho, AUTO / LIVE; CUE, parte anterior y siguiente; SYNC, canción nueva.
- **VIDEO OUT** (en MORE): abre la imagen sola, sin botones. Con segunda pantalla o proyector, va allí a pantalla completa.
- **Modo sala** (menú Unhandled): arranca sola, a pantalla completa y sin botones.

Se genera sola con GitHub Actions (`.github/workflows/unhandled-app.yml`) al cambiar `unhandled/` o `unhandled-app/` en main. Los ejecutables quedan en la release `unhandled-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
