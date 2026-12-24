# VØID_LOOM · HOTPLUG · estado (24 dic 2026, v1.1)

**Concepto**: una máquina que solo sigue viva si se desconecta de sí misma. El sonido desgasta cada cable que atraviesa; cuando se parte, tiene que encontrar otro camino. Los cables muertos se quedan en el suelo.

## Archivos
- `index.html`: imagen (WebGL2 propio) e interacción. `engine.js`: sonido, secuenciador, desgaste, mundos y modo SOLO. `worklets.js`: FOLD (re-secuenciado) y la señal real que dibuja la imagen. `midi.js`: DDJ-200. `snd/`: banco propio renderizado (78 sonidos).
- `?concierto`: modo sala (exposición). Sola, sin textos, sin final, desgaste sin acelerar y suelo guardado en IndexedDB (`hotplug-suelo`). `?concierto&vaciar` borra el suelo.

## Decisiones
- Instrumento IDM en la línea de la referencia que pasó Toni, con huella propia: tambor de cinco anillos (16, 13, 11, 7 y 5), desgaste real y suelo de cables muertos.
- La vida de cada cable baja con la energía de la señal que pasa por él, medida en directo.
- Violeta = desgaste. El resto, blanco y negro.
- Los textos mínimos de los módulos son una excepción a la norma de "sin HUD": aquí la interfaz es la obra.
- Sin breaks de terceros ni golpes de tráiler: el banco usa golpes sueltos de DAEMON y síntesis propia.

## Modo sala (v1.1)
- Sin final: decisión de Toni (24 dic 2026).
- `E.force`: cada cable nuevo gasta uno. A cero, la máquina no se repara y cae sola. Al resucitar recibe entre 9 y 70. Un cable en silencio se seca poco a poco, para que la máquina no se quede atascada.
- Suelo: 440 cables enteros (200 en vertical) y el resto, sedimento en una rejilla de 96 × 40. La altura crece con lo acumulado.
- En el navegador normal (SOLO y LIVE) el suelo inicial sigue siendo decorado; solo la sala tiene memoria.

## Pendiente de la prueba de Toni
- Sonido: nivel musical de cada mundo y de los sonidos A, B, C y D.
- Duración de los cables: ¿tensión o estorbo?
- Fluidez en su gráfica integrada y en el móvil.
- DDJ-200 real: solo se ha probado con mensajes simulados.
- FRACTURE: los anillos giran y cuesta acertarles con el dedo.
- Después: Reel 9:16 con cierre propio y segunda ventana para el proyector.
