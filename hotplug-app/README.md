# VØID_LOOM · HOTPLUG · app de escritorio

La pieza `hotplug/` empaquetada para Windows y Mac (Electron). Instrumento IDM: el cableado es la partitura y el sonido gasta cada cable hasta que se parte.

- **SOLO**: la máquina se cablea sola, se agota, se queda con un único cable y resucita en otro mundo.
- **LIVE**: cableas tú. Arrastra un módulo al suelo para que suene, a otro para transformarlo, o un anillo a KICK, BODY, TICK o BASS para cambiar su ritmo. Repetir el gesto lo desenchufa.
- **Cuatro mundos**: HALT (88), SINK (70), FRACTURE (146, a medio tiempo) y LATTICE (112). Toca el centro del tambor para cambiar.
- **Energía y brillo**: arrastra desde el centro (arriba y abajo, energía; a los lados, brillo).
- **Teclado**: `1`–`8` módulos · `Q W E R T` anillos · `0` suelo · `N` mundo · espacio repetir · `X` cortar · `C` reconectar · flechas energía · `M` SOLO / LIVE.
- **DDJ-200** (permiso MIDI ya concedido):
  - Pads izquierdos: módulos. Uno solo suena o se calla; mantén uno y pulsa otro para enchufarlos. SHIFT + pad cambia su sonido (A, B, C, D).
  - Pads derechos: anillos 16, 13, 11, 7 y 5 · mundo · reconectar · cortar. Mantén un anillo y pulsa un módulo para que lo escuche.
  - Fader izquierdo: brillo. Fader derecho: energía. PLAY: SOLO / LIVE. CUE: repetir. SYNC: mundo.
- **Modo sala** (menú Hotplug), para exposición:
  - Arranca sola, a pantalla completa y sin textos ni botones. No tiene final.
  - **El suelo recuerda.** Cada cable que se rompe se guarda en el ordenador y sigue ahí al día siguiente. Se ven enteros los 440 más recientes; los anteriores se hunden y forman sedimento, y el suelo crece poco a poco.
  - **El desgaste no se acelera.** Cada cable nuevo gasta fuerza de la máquina. Cuando se queda sin fuerza deja de repararse, todo cae a su ritmo y resucita en otro mundo.
  - **Vaciar el suelo** (menú Hotplug) empieza una exposición nueva. Pide confirmación y no se puede deshacer.
  - "Abrir al encender el ordenador" la deja lista para encender y apagar la sala con el interruptor.

Se genera sola con GitHub Actions (`.github/workflows/hotplug-app.yml`) al cambiar `hotplug/` o `hotplug-app/` en main. Los ejecutables quedan en la release `hotplug-app-latest`.

A mano: `npm ci && npm start` (prueba) · `npm run dist:win` / `npm run dist:mac`.
