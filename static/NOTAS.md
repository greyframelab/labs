# VØID_LOOM · STATIC — notas de trabajo

**Concepto.** El espectro de radio del planeta (0–30 MHz), en directo, grabado en un tambor de precisión que gira a tempo y tocado por un peine de acero. Acento único: ámbar fósforo (la señal dominante del espectro en este instante).

**Dato.** Receptores públicos KiwiSDR (lista de kiwisdr.com, servida en `rx.linkfanel.net/kiwisdr_com.js`). Protocolo verificado el 12 dic 2026 desde un navegador real:
- `ws://HOST/ws/kiwi/<timestamp>/W/F` (firmware antiguo: `/kiwi/<ts>/W/F`), mensajes `SET auth t=kiwi p=#`, `SET zoom=0 start=0`, `SET maxdb=-10 mindb=-110`, `SET wf_speed=4`, `SET wf_comp=0`, `SET interp=13` y `SET keepalive` cada pocos segundos.
- Cada mensaje `W/F` trae 16 bytes de cabecera y 1024 bins (uint8, dB + 255) de 0 a 30 MHz, unas 23 filas por segundo.
- Algunos receptores cortan la conexión de solo waterfall a los ~11 s: la app reconecta (hasta 4 veces) y, si no, salta a otro receptor. `badp=1` o `too_busy=1` → otro receptor.
- Cortesía con los propietarios: una sola plaza, solo waterfall, `ident_user=VOID_LOOM_STATIC`, se eligen receptores con al menos dos plazas libres y se cambia de receptor cada 8 minutos.

**Partes.**
- `escena.js`: tambor, pines, cabezal, peine, frentes de onda y plano ORIGEN en un solo shader (WebGL2, raymarching). Los pines viven en una textura anillo de 480 × 1800 (RG8: largo, ámbar).
- `datos.js`: convierte cada fila del waterfall en pines (suelo de ruido por percentil 40, umbral +9 dB) y marca en ámbar la señal dominante (> 24 dB sobre el suelo). La web va en SIMULADO, con valores inventados, y lo dice en la línea de testigo.
- `director.js`: planos ESCRITURA, PEINE, RASANTE, CENITAL, MÁQUINA, ONDA y ORIGEN. RAYO (salto de energía de banda ancha) → PEINE con fotograma en negativo y sacudida. CAMBIO DE RECEPTOR → ORIGEN → MÁQUINA. Una ONDA cada ~70 s.
- `motor.js`: "ST-4T 0X60 · C0MB", IDM quirúrgico tipo Autechre con el banco de DAEMON (`daemon/bank`): pulso en 1 y 9, polimetría 11·7·5·13 que el dato rota, re-secuenciado en los finales de frase, bajo FM desde la densidad de voces bajo el peine, ráfagas en las ventanas reales de FT8 (UTC), DTMF para la señal dominante. Receta en la skill `void-loom-idm-quirurgico`.
- El tambor gira una fila por semicorchea (96 BPM → 6,4 filas/s): lo que pasa por el peine es lo que suena. La cara visible tarda ~1 min en llenarse al arrancar.

**Línea de testigo.** Única excepción a "sin rótulos": `LISTENING FROM <LUGAR> · <MHz de la señal dominante> · <hora UTC>`, en inglés, abajo a la izquierda.

**Reel.** Render offline en CPU (`/home/claude/static/drum.c` y `origen.c`, no versionados) a 720×1280 escalado a 1080×1920, 24 fps, más la firma (`tools/firma.html`, ámbar) y el audio de la misma partitura. El Reel no lleva línea de testigo (sin UI en los vídeos).

**Pendiente.** Probar la app en sala con internet; ajustar el umbral de pines con datos reales de varios receptores; plano EJE (descartado de momento por iluminación).
