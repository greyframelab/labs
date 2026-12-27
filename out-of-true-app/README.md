# VØID_LOOM · OUT OF TRUE · app de escritorio

La pieza `out-of-true/` empaquetada para Windows y Mac (Electron). Dos láminas de líneas, una doblada: donde coinciden hay luz y un golpe. Funciona sin internet.

- **AUTO** (por defecto): compone sola, sin final, y corta de escena con la música.
- **LIVE**: la tocas tú. la banda te sigue en frases de ocho compases y empuja más cuanto más tocas. NEXT pasa de sección en el compás siguiente.
  - Arrastra una forma: mueve su ritmo. Tócala: esa voz calla o vuelve.
  - NEW BEAT escribe un ritmo nuevo. HALL, PLANE, WHEEL, AIR y ARRAY son las escenas; otra pulsación cambia el ángulo. CHAOS: cuánto se aleja del ritmo.
  - Voces (en móvil se abren al pulsar LIVE o VOICES + SOUNDS): nombre (encender o apagar; mantenido, la conservas), número de golpes (tócalo y la reescribe), `−` y `+` (menos o más golpes).
  - Sonido: toca el nombre del sonido de una voz y se abre su lista. Eliges uno, creas uno nuevo (MAKE NEW) o dejas que elija la máquina (SURPRISE ME), y lo ajustas: LEVEL, TONE, PITCH, LENGTH, SPACE. Lo elegido se queda hasta que lo cambies.
  - Teclas rojas, mantenidas: FILTER, CRUSH, SPACE, REPEAT, BREAK.
  - Teclado: `1`-`0` voces · `Q` `W` `E` `R` y espacio (mantener): FILTER, CRUSH, SPACE, REPEAT, BREAK · `N` siguiente · `D` ritmo nuevo · `V` escena · `M` voces · `A` AUTO / LIVE · `H` esconder la interfaz.
- **DDJ-200** (permiso MIDI ya concedido):
  - Pads izquierdos 1-8: KICK, SNARE, HAT, CUT, METAL, BASS, SYNTH, PAD. SHIFT + pad: reescribe esa voz.
  - Pads derechos 1-5 (mantener): FILTER, CRUSH, SPACE, REPEAT, BREAK. 6: NEXT. 7: NEW BEAT. 8: otra escena.
  - Jog izquierdo: desliza la última voz tocada. Fader izquierdo: CHAOS. PLAY: AUTO / LIVE. CUE (mantener): BREAK. SYNC: otro ángulo.
- **Modo sala** (menú Out of True): arranca sola, a pantalla completa y sin botones.

Se genera sola con GitHub Actions (`.github/workflows/out-of-true-app.yml`) al cambiar `out-of-true/` o `out-of-true-app/` en main. Los ejecutables quedan en la release `out-of-true-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
