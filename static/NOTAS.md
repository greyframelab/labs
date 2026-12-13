# VØID_LOOM · STATIC FLOOR — notas de trabajo (NOISE FLOOR)

**Concepto.** El aire está lleno de voces que no oímos. A la altura de los ojos, una línea de pared a pared es el espectro entero de radio (0–30 MHz, 1024 frecuencias) que escucha un receptor real; su último minuto cae por el muro y cruza el suelo (estado LÍNEA). De vez en cuando la pieza extrae una sola voz, la más fuerte, y la amplía hasta llenar el muro con su forma de onda real y su sonido real en AM (estado EXTRACCIÓN); luego se hunde otra vez. Idea de Ikeda: frente a la totalidad del dato, solo percibimos un fragmento. Acento único: ámbar fósforo (la voz extraída). Sustituye a la versión del tambor (PR #202).

**Dato.** Receptores públicos KiwiSDR (lista en `rx.linkfanel.net/kiwisdr_com.js`).
- Waterfall: `ws://HOST/ws/kiwi/<ts>/W/F` (firmware antiguo `/kiwi/…`), `SET auth t=kiwi p=#`, `zoom=0 start=0`, `maxdb=-10 mindb=-110`, `wf_speed=4`, `wf_comp=0`, `interp=13`, `keepalive`. Cada `W/F`: 16 bytes de cabecera + 1024 bins (uint8, dB + 255).
- Audio: `…/SND`, `SET compression=0` (PCM 16 bits big-endian tras 10 bytes: "SND", flags, seq, S-meter), `SET mod=am low_cut=-4900 high_cut=4900 freq=<kHz>`, `SET agc=1 …`, `SET AR OK in=12000 out=44100` (también al recibir `audio_init`/`sample_rate`). Verificado el 12 dic 2026 desde GitHub Actions (TWR Kenya, Nairobi, 11,616 MHz).
- Cortesía: `ident_user`, receptores con ≥ 2 plazas libres, una plaza de waterfall y una de audio, cambio de receptor cada 8 min.
- **App**: en directo (main.js de static-app → `static://api/wf`, `/au`, `/sintoniza`). La pieza pide sintonizar la voz dominante 7 s antes de cada extracción.
- **Web**: la última captura real. `.github/workflows/static-captura.yml` (cada hora, minuto 17) ejecuta `static-captura/captura.mjs`: 60 s de waterfall a 8 filas/s + 30 s de audio AM de la señal más fuerte (2–30 MHz), y lo publica forzado en la rama `static-datos` (`latest.json`, `wf.bin`, `audio.wav`). La web lo lee de raw.githubusercontent.com; si falla, usa `static/muestra/` (Nairobi, 12 dic 2026 21:54 UTC). La línea de testigo dice RECORDED + hora + lugar.

**Partes.**
- `escena.js`: un solo shader (WebGL2) con la sala analítica: muro (x = −3 m, 30 × 6 m), suelo pulido con reflejo, línea a 1,6 m, cascada (anillo WF de 1024 × 512, dB sobre el suelo × 4), onda (WV de 2048 × 1, RG8: parte positiva y negativa, con mipmaps), corte ámbar, silueta de una persona para la escala (solo en SALA, SUELO y CENIT; `?sin-persona` la quita), bloom y tono que conserva el tono del color.
- `datos.js`: filas → dB sobre el suelo (percentil 40), voz dominante (media de 64 filas, 2–30 MHz), anillo de audio de 8 s y ventana de 1 s para el muro.
- `director.js`: LÍNEA 40–80 s con planos SALA, MURO, SUELO, RASANTE, CENIT; EXTRACCIÓN de 4 compases (10 s) en FRENTE o SALA, atada al compás del motor. Cambio de receptor → extracción pronto. `?extraer` fuerza una; `?plano=MURO` fija un plano.
- `motor.js`: "NF-L0 0X60 · N41R0B1", skill `void-loom-idm-quirurgico` (pulso 1/9, polimetría 11·7·5·13, re-secuenciado, bajo FM, drone Digital Domain, seco) con dos registros: LÍNEA (bajo, nunca se para, raíz larga) y EXTRACCIÓN (impacto, batería completa, FT8, bajo protagonista). La textura de datos son granos de 25 ms de la radio real.

**v2 (13 dic 2026).** Shader al nivel de los frames (LED en puntos, trazo incandescente, glifos del dato, aire, destello anamórfico, desenfoque de cercanía, suelo que se apaga cerca). Coreografía: LÍNEA 25–40 s que empieza en SALA, ANTICIPACIÓN de 6 s (el trazo ámbar late a tempo y la cámara va a su frecuencia; dial FM en el sonido), la onda nace en el corte y se abre en 1,6 s, y se pliega en 1,2 s. La voz real suena entera en la extracción (puerta espectral en JS, banda 280–3200 Hz) y el muro dibuja exactamente lo que suena. En la web, la voz es la de la captura (su frecuencia manda el corte).

**Línea de testigo.** Única excepción a "sin rótulos": `THE WHOLE AIR · 0–30 MHz · <LUGAR> · LIVE/RECORDED <hora> UTC`, en la anticipación `TUNING IN · <MHz> · <LUGAR>` y, en la extracción, `ONE VOICE · <MHz> · +<dB> · <LUGAR> · <coordenadas> · <hora>`.

**Pendiente.** Probar la app en sala con internet (audio SND en directo); Reel de NOISE FLOOR; afinar la silueta.
