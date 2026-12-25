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

## Composición (v6 del motor, IDM)
- La v5 (frases, motivo y redobles) se descartó: Toni dijo que no era muy IDM.
- Polimetría libre: los anillos de 13, 11, 7 y 5 corren sin realinearse contra el de 16. El acento del cuerpo cambia de sitio en cada compás.
- Carriles de edición por golpe (repeticiones, pasos, rampa de tono, forma), de longitudes que no encajan con los anillos. Todo está escrito en `IDM`, una tabla por mundo; el azar solo toca dinámica y alturas del bajo.
- Microtiming escrito por paso y mundo (`mt`, en ms).
- Cortes cada cuatro compases: grupos de 5, 7, 9 u 11, pelota que rebota o hueco. Sin redobles de caja en crescendo.
- Pliegues (FOLD) escritos por compás, incluido el que acelera de 1/16 a 1/128. Se alternan para dejar aire.
- Juego A: golpes de STATIC v3 (k_tight, k_fm, s_gate, s_fmlo, h_fmlo, mic1), recortados.
- Batería seca. La sala se cierra con la energía y se abre cuando la máquina calla.

## Un mundo, una lógica (v7 del motor)
Referencias de Toni (24 dic 2026): Autechre, Access to Arasaka, Squarepusher y Aphex Twin. Se toma el lenguaje, nunca melodías ni samples. Los nombres no aparecen en la obra ni en la app.
- HALT, 96 (Autechre): seco, polimetría que muta, edición por golpe, bajo FM cortado.
- SINK, 86 (Access to Arasaka): medio tiempo, armonía en pedal, grave largo afinado que resbala, golpe seco en el 3, tresillos de bombo, clics finos, pad que tiembla y sala oscura.
- FRACTURE, 160 (Squarepusher): batería con golpes sueltos de orquesta y 909, trozos del propio bus reordenados, y bajo de dedo protagonista con carreras.
- LATTICE, 124 (Aphex Twin): percusión muy detallada contra una melodía frágil con cinta. Cada 16 compases la batería desaparece dos y queda la melodía.
- Al entrar en un mundo, bombo, cuerpo, ticks y bajo vuelven a su juego propio; los sonidos B, C y D siguen a mano.
- Medido en LIVE con energía 0,85: los cuatro entre -12,7 y -13,5 LUFS. SINK pierde 8,7 dB en altavoz de móvil (es grave a propósito).

## Arsenal y organismo (v8 y v9 del motor)
- Módulo nuevo SYNTH (escucha un anillo; va a OUT, RESO o FOLD). Tecla 9. DDJ: SHIFT + pad derecho 6 suena o calla, SHIFT + pad derecho 7 cambia de sonido.
- Ocho sonidos (A-H) en KICK, BODY, TICK, BASS, SYNTH, PAD y DRONE; cuatro en RESO y FOLD. Síntesis propia y capas del banco de DAEMON (Surge XT, VSCO 2 CE, Freesound CC0).
- Toni pidió que no estuviera todo en Sol, que cambiara sin parar y que no fuera tan cuadriculado. Los mundos son puntos de partida: cada voz lleva su ADN (`D`) y se contagia de otros mundos.
- `muta()` elige cada 1-3 compases entre tono, modo, bombo escrito al vuelo, giro de anillos, tempo, arrastre, frase, pliegues, melodía y momento frágil. El tono cambia como mucho cada 3-7 compases.
- El cambio automático de sonidos solo ocurre en SOLO. En LIVE los sonidos los elige quien toca.
- Medido en SOLO, 230 s: 43 mutaciones, -13,9 LUFS, pico -2,5 dB.

## Causa e IDM quirúrgico (v10 a v13 del motor, app 1.2)
Esto sustituye a la v7, la v8 y la v9 en lo musical. Toni (24 dic 2026): "se ha ido de estilo, IDM quirúrgico", "IDM random muy bien hecho", "me importa el nivel de audio".
- **Causa:** la música solo cambia cuando le pasa algo a un cable (`causa()`): entra, se gasta (la mitad de su vida) o se rompe. Ya no hay reloj de azar.
  - Se rompe BASS: cae la tonalidad. DRONE: baja el tempo. KICK: se reescribe el bombo. PAD: cambia el tono. TICK, BODY, SYNTH, RESO y FOLD cambian lo suyo.
  - Un cable nuevo hereda la manera de tocar del último que se rompió, o contagia al módulo en el que entra.
- **Se ve:** descarga violeta desde el cable roto hasta los módulos que cambian. La altura de la máquina es su tonalidad. Un módulo con el cable gastado tiembla.
- **Azar con oficio:** cada cable escribe su patrón al azar con reglas (`EDK`, `pista()`), lo repite, y `corrompe()` cambia golpes según el desgaste.
- **SOLO y sala:** si no pasa nada, la máquina tira de un cable (`tira()`): primero cruje en violeta y un compás después salta.
- **Lenguaje:** STATIC v3. Bombo clavado en 1 y 9 más un ciclo de 11, ráfagas de datos, bajo FM corto con glide, silencios escritos. Sin batería tocada, melodía ni acordes en SOLO; ese arsenal sigue disponible a mano en LIVE.
- **Medido:** contraste entre golpe y fondo de 17,2 dB (STATIC: 17,7). SOLO a -13,7 LUFS y pico -2 dB.

## Ningún arranque ni sonido se repite (v14 y v15 del motor, app 1.3)
- Toni (25 dic 2026): "¿siempre suena igual al principio?", "¿siempre son los mismos sonidos?", "tiene que ser variado y random", y recuperar la groovebox 909.
- `apertura()`: mundo, tono, sonidos, orden de los módulos y forma de entrar (goteo, golpe o bloques), al azar en cada arranque.
- `NACE`: el 72 % de los cables que nacen en SOLO sintetizan su propio sonido (FM, modal, sincronía) en menos de 20 ms. El resto usa el banco.
- Modelos por síntesis de 909, 808 y 606 (bombo, caja, aro, tom y platillo) con afinación, caída y saturación al azar.
- DRONE y PAD se calculan fuera del hilo principal; mientras tanto sigue sonando el anterior.
- En LIVE es el sonido I de KICK, BODY, TICK, BASS, SYNTH, PAD y DRONE: cada vez que se llega a él, nace uno nuevo.
- Medido: contraste de 17,0 dB (STATIC: 17,7).

## Sin campanas, fondo oscuro (v16 del motor, app 1.4)
- Toni (25 dic 2026): "quita las campanas, dark synths y drones Access to Arasaka", "pero que siga siendo IDM".
- La mayoría de las campanas venían de los cables: enchufar y romper sonaban a metal. Ahora son golpe sordo y descarga seca.
- SYNTH: reese, sierras filtradas, coro y FM grave, una octava más abajo; notas largas y pocas. PAD: acordes menores de sierras. DRONE: aditivo con formante que barre, sombra de segunda menor y tritono, coro lejano. Todo el fondo por debajo de unos 700 Hz y apartado por el bombo.
- RESO pasa de cuerpo metálico a cámara oscura. Fuera metales, yunques y pitidos de SOLO.
- La batería no cambia de lenguaje. Medido por encima de 900 Hz: 27,2 dB entre golpe y fondo (STATIC: 26,2). Tonos puros por minuto: de 76 a 26.

## Groove y la caída (v17 y v18 del motor, app 1.5)
- Toni (25 dic 2026): "menos caótica y más rítmica, siguiendo con el IDM, que se pueda escuchar mejor", "que la gente entre en la sala y sea espectacular".
- Bucle de dos compases: los anillos se realinean cada 32 pasos (también en la imagen), bombo con grooves escritos, contratiempo fijo, pulso de corcheas y bajo con la misma frase. Las ediciones van sobre todo en los compases 4 y 8.
- Tempo firme, bloques de 24 a 40 compases, y los cables se arrancan al final de la frase. Lo nuevo entra en el compás siguiente.
- La caída (`caida()`): cada 14 a 30 compases cruje el cable del bombo, se arranca en el uno, la sala se apaga uno o dos compases con el drone y todo vuelve con golpe, fogonazo y onda.
- Esquirlas del pad más graves: eran las que cantaban.
- Medido: repetición a dos compases de 0,14 a entre 0,33 y 0,41 según la toma (STATIC: 0,54). Batería por encima de 900 Hz: 27,8 dB entre golpe y fondo.

## Continuo (v19 del motor, app 1.6)
- Toni (25 dic 2026): "¿y si no hay caída? Añade un modo by default continuo, que vaya cambiando infinitamente", "que sea muy variado".
- CONTINUO es el modo por defecto, también en la sala: sin caídas ni silencios. Los cables se siguen rompiendo, pero la máquina repone hasta tres por compás.
- Cada 5 a 8 cables rotos pasa a otro mundo sin golpe (`deriva()`): el tempo se desliza y las voces cambian de una en una.
- Carácter de cada tramo (`D.car`): roto, recto, medio tiempo, denso, mínimo y tres contra cuatro. No se repite ninguno hasta haber pasado por los seis; entre mundos vecinos, va al que hace más que no visita.
- CAÍDA es la versión 1.5: botón, tecla D, `?caida` (vale con `?concierto`) o el menú de la app.
- Medido en 270 s: seis caracteres, cuatro mundos, 56 sonidos nuevos, ningún hueco de más de un segundo en el total. Repetición, tolerando el cambio de tempo: 0,41 y 0,51 según la toma (v18, 0,41).

## LIVE se explica solo (app 1.7)
- Toni (25 dic 2026): "no acabo de entender cómo funciona en modo live", "intento enchufar el anillo al suelo y no puedo" y pregunta por la duración de cada conexión.
- Fallo corregido: KICK, TICK, BODY, BASS y SYNTH no sonaban en el suelo si no tenían anillo. Ahora entran con el de 16 (`link()` en `ui.js`).
- Anillo al suelo: se enchufa al primer módulo libre, que suena. Módulo a RESO o FOLD: ese módulo va también al suelo.
- Guía de cuatro gestos (`PASOS`) con cable fantasma, nombres legibles en HTML y destinos encendidos. Mientras dura, los cables no se gastan. No sale en la sala.
- Desgaste en LIVE a la mitad (`wearK` .4): medido, de uno a cuatro minutos según la voz.

## Vuelve la imagen de antes y sube el nivel (app 1.8)
- Toni (25 dic 2026), sobre los rótulos de la 1.7: "hemos perdido estética, me gustaba más antes", "vuelve a los visuales", "mejora los visuales".
- Fuera los rótulos en HTML, las etiquetas violetas y la caja de la guía. No volver a poner texto de interfaz sobre la pieza.
- La ayuda aparece solo al arrastrar o en la guía, y con la letra y la luz de la pieza: nombre y esquinas de los destinos, ondas en el suelo.
- La 1.8 llevaba un director de cámara con cortes en el compás. Retirado en la 1.9.
- Cables más densos, más brillo y tambor en reposo más visible.

## Un solo plano (app 1.9)
- Toni (25 dic 2026): "¿pero cambiarías de plano?", "o igual nunca". Decidido: nunca.
- CONTINUO, CAÍDA y sala: un único plano general, sin cortes ni acercamientos, con una deriva de más de un minuto por ciclo (`cam()`). También en escritorio, que cambiaba de plano desde el principio.
- Todo lo que se mueve lo mueve el sonido. Los planos cercanos quedan para el Reel.

## Pendiente de la prueba de Toni
- Sonido: nivel musical de cada mundo y de los sonidos A, B, C y D.
- Duración de los cables: ¿tensión o estorbo?
- Fluidez en su gráfica integrada y en el móvil.
- DDJ-200 real: solo se ha probado con mensajes simulados.
- FRACTURE: los anillos giran y cuesta acertarles con el dedo.
- Después: Reel 9:16 con cierre propio y segunda ventana para el proyector.
