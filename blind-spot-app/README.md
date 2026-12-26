# VØID_LOOM · BLIND SPOT · app de escritorio

La pieza `blind-spot/` empaquetada para Windows y Mac (Electron). Instrumento audiovisual IDM que se cablea: siete voces, tres efectos y una onda hecha de vídeo.

- **SOLO** (por defecto): se cablea sola, sin final.
- **LIVE**: la tocas tú.
  - Toca un gráfico: lo enchufas o lo cortas. Mantenlo pulsado: redoble a tempo. Arrástralo a otro gráfico, a un círculo (FOLD, RESO, VOID) o a la onda: tiras un cable.
  - A-F: cambia el sonido de esa voz.
  - Teclado: `1`-`7` enchufan · `Q`-`U` cambian el sonido · `A`-`J` golpean a mano · `P` esconde los botones.
- **DDJ-200** (permiso MIDI ya concedido):
  - Pads izquierdos 1-7: enchufan o cortan una voz. SHIFT + pad cambia su sonido. Mantén uno y pulsa otro: cable entre los dos. Pad 8: todo a la vez.
  - Pads derechos 1-7: golpe a mano. Pad 8: cortar todo. Con una voz mantenida, SHIFT + pad derecho 1-3: cable a FOLD, RESO o VOID.
  - Fader izquierdo: brillo. PLAY: SOLO / LIVE. CUE: cortar. SYNC: mutar.
- **EARTH** escucha en directo siete estaciones sísmicas (EarthScope, sin clave). Sin internet usa registros reales, y la pantalla lo dice: `LIVE` o `REC`.
- **Vídeo**: carga un clip propio. No sale del ordenador.
- **Modo sala** (menú Blind Spot): arranca sola, a pantalla completa y sin botones.

Se genera sola con GitHub Actions (`.github/workflows/blind-spot-app.yml`) al cambiar `blind-spot/` o `blind-spot-app/` en main. Los ejecutables quedan en la release `blind-spot-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
