# BLIND SPOT · estado (28 dic 2026)

Instrumento audiovisual IDM de VØID_LOOM que se cablea: convierte vídeo en ondas y ondas en imagen. La Tierra, con registros sísmicos reales, es una de sus siete voces. Vive en `blind-spot/` (web), `blind-spot-app/` (app) y en la web de VØID_LOOM. Versión actual: **1.4.0**.

- Instrumento: https://greyframelab.github.io/labs/blind-spot/
- App: release `blind-spot-app-latest`, con 4 archivos (Windows instalador y portable, Mac Intel y Apple Silicon)

## PRs
Todas mergeadas con tu OK. No queda ninguna de BLIND SPOT abierta.

| PR | Qué |
|---|---|
| #283 | Pieza, app y web |
| #284 | Cables de fibras (1.1) y portada viva en la web |
| #285 | Imagen propia al compartir la web |
| #286 | El texto de los botones ya no desaparece al mutar (1.1.1) |
| #287 | Los sonidos E y F de cada voz ya suenan (1.1.2) |
| #288 | Portada de la web, más limpia y sutil |
| #289 | Obras nuevas en la portada, con BLIND SPOT primera en ese momento |
| #290 | Tres frases por sonido y cables con fibras continuas (1.2) |
| #291 | Arranque ordenado, una voz por compás (1.2.1) |
| #292 | Windows y Mac se publican por separado |
| #293 | Letras del SYNTH junto a su nombre en el móvil (1.2.2) |
| #294 | Textos legibles en escritorio (1.2.3) |
| #307 | Herramientas del Reel y este estado |
| #310 | Synths nuevos con Surge XT (1.3) |
| #311 | Cuatro colores tonales (1.4) |

## Decisiones
- **Instrumento:** 7 voces (KICK, SYNTH, DRUMS, BASS, PAD, EARTH, FX), 6 sonidos por voz (A–F) y 3 frases por sonido: 126 loops. Tres efectos: FOLD, RESO y VOID.
- **Modos:** SOLO (toca sola) y LIVE (la tocas tú).
- **Colores:** cuatro tonos con escala y textura propias (Re eólico, Fa frigio, Si dórico, Sol# frigio). SOLO cambia en el golpe de cada 72 s; LIVE se queda donde está.
- **Tempo:** 106,67 BPM, loops de 4 compases (9 s).
- **Arranque:** 13 s, ordenado pero no demasiado progresivo.
- **Tierra:** datos sísmicos en directo. Sin conexión usa registros guardados del Servicio Sismológico Suizo, BayernNetz y GeoNet.
- **Interfaz:** manda la imagen. La ayuda, discreta.
- **Reel:** base ordenada, con un tramo deconstruido escrito a mano. Nada al azar.

## Descartado
- Modo automático con temas y estructura: el de antes ya estaba bien.
- Synths de la 1.2: sustituidos en la 1.3 por los de Surge XT.
- Cámaras de tráfico y el tema de la autopista.
- 42 botones de sonido y ayuda grande en el móvil: demasiado intrusiva, tapaba el visual del synth.
- Portada de la web con demasiado efecto.
- Primer audio del Reel: caótico, por el troceado al azar y los muchos cambios de sonido.

## Entregado
- **`BLIND_SPOT_reel.mp4`** (con los sonidos de la 1.4)**:** 1080×1920, 60 fps, 30,25 s, 66 MB, H.264 + AAC. Audio a −14 LUFS y pico de −1,3 dB.
- **`BLIND_SPOT_reel_audio.mp3`:** el audio aprobado.
- **Estructura del Reel:** 0 arranque · 4,5 batería · 9 synth · 13,5 empieza la rotura · 15,75 rotura total · 17,6 silencio · 18 la Tierra · 20,25 vuelve todo en Fa frigio, con otra textura en la onda · 24,75 firma.
- **Portada recomendada:** el golpe del segundo 20,3.

### Caption
BLIND SPOT. Un instrumento que convierte vídeo en ondas y ondas en imagen.

Siete voces, tres efectos y un cable para cada decisión. Una de las voces es la Tierra: lo que oyes ahí son registros sísmicos reales.

Se toca solo o lo tocas tú, desde el navegador.
greyframelab.github.io/labs/blind-spot

Datos sísmicos: Servicio Sismológico Suizo, BayernNetz y GeoNet.

#voidloom #audiovisualart #generativeart #idm #creativecoding

## Pendiente
- [ ] **Toni:** ver el Reel final en movimiento, sobre todo de 15,75 a 17,6 s, y dar el OK para publicarlo.
- [ ] **Toni:** probar la app en un ordenador con gráfica real y con la DDJ-200. Ninguna de las dos cosas está comprobada.
- [ ] Candidatura a FILE 2027 (São Paulo): diste el sí a prepararla. No se envía nada sin tu OK. Estado actual por confirmar, porque se lleva fuera de esta conversación.
- [ ] Confirmar cómo pide citarse cada institución sísmica.
- [ ] Decidir si se publica por separado Windows y Mac también en el resto de apps.

## Para retomar
- **Próximo paso:** tu OK al Reel. Si la rotura marea, se calma la cámara sin tocar el audio.
- **Rehacer el Reel:** `perf.js` es la actuación y los cortes escritos (`SCORE`); `reel.py`, la cámara (`KF`), los tartamudeos (`ST`) y el fundido a negro (`DM`). Los pasos están en `blind-spot/tools/reel/README.md`, junto al audio aprobado.
- **Notas técnicas:** `blind-spot/NOTAS.md`.
- **Repo:** cada merge necesita tu sí. Si cambia `data.js`, `site.js`, `obra.js` o `site.css`, hay que subir `?v=` y regenerar las páginas de las obras.
