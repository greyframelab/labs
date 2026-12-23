# VØID_LOOM · EVENT HORIZON — notas y estado (18 dic 2026)

## Concepto
Pieza clave de VØID_LOOM para museo. Un agujero negro se traga en directo lo que internet hace ahora mismo. El dato no se dibuja en un gráfico: es la materia del disco de acreción. Fuera se lee; al caer se degrada a hexadecimal, binario y hilo (espaguetización). El rojo es siempre dato: los eventos de más peso (calor ≥ ~0,9) caen en rojo, el chorro (bloque de Bitcoin o sismo M ≥ 6) y el horizonte. El tráfico (eventos escritos por segundo, `trafico.js`) decide cuánto se corrompe la imagen al borde de la sombra (pase final: franjas desplazadas, solo el rojo se separa) y el chorro la rasga con un desgarro vertical. Probada y descartada (19 dic): una máquina de monolitos-servidor y cables alrededor del vacío; no se entendía y era poco VØID_LOOM.

## Decisiones tomadas (con Toni)
- Elegida tras descartar UNSAID, DARK WATER, SYNCHRONOUS, LOITER, BLOCKADE/VERDICT/MARGIN, BABEL, THE LOOM… Toni pidió: pieza clave, apabullante, VØID_LOOM, cyberpunk, coding, de museo, que se entienda, datos reales y fuentes que no pidan claves.
- Frames de validación v1→v3 (render C con geodésicas reales, 4K) y audio de validación v1→v2 con la ficha "ref - Access to Arasaka": aprobados el 18 dic 2026 ("Aprobado, sigue hasta el final, reel, web y caption").
- Para que se entienda en sala: el texto que cae es real y se lee; capa de sala con la frase "EVERYTHING FALLING INTO THE VOID HAPPENED ONLINE SECONDS AGO", las seis fuentes (encendidas si llegan), LIVE con hora UTC y eventos/s, y placa del chorro ("RED JET · NEW BITCOIN BLOCK · ITS HASH TRAVELS UP THE JET AS PULSES"). El Reel va sin texto.
- Acento único: rojo sangre (#FF1A1A). Blanco quemado; sombras algo frías.
- Bluesky: nunca el texto ni la cuenta, solo idioma e identificador del post.

## Cómo funciona
- `escena.js`: WebGL2 sin librerías. Por píxel, geodésica nula de Schwarzschild (x'' = −1,5 h² x / r⁵, rs = 1), Verlet con paso adaptable, hasta 6 cruces con el disco (r 2,35–16). Disco: carriles de texto en una textura RGBA8UI (96 carriles × 1024 caracteres; R carácter, G calor, B hexadecimal, A fuente) y atlas de glifos JetBrains Mono con mipmaps. Etapas por radio: texto > 8,6 · hexadecimal > 5,4 · binario > 3,45 · hilo. Rotación kepleriana analítica, Doppler (g^3,8), bruma de datos sobre y bajo el disco, anillo de fotones, estrellas lensadas, chorro con el hash del bloque en pulsos y tinte rojo del gas interior. Post: bloom en dos escalas, anamórfico, ACES, aberración cromática, viñeta, grano fino, capa de sala.
- `carriles.js`: cada PER = 2 s nace un carril en el borde (los primeros 22 s caen cada 0,26 s para llenar el disco). Las fuentes escriben por turnos; lo que no cabe en una vuelta se cuenta (RECORTADOS) pero no se escribe.
- `datos.js`: Wikipedia (SSE), mempool.space (HTTP cada 2 s / 8 s), CertStream, RIS Live (retiradas, rrc00), Bluesky Jetstream, USGS (cada minuto). MEMORIA si todas callan 25 s: cae la muestra real guardada (`muestra.js`) y la sala lo dice.
- `director.js`: GENERAL · CAÍDA · RASANTE · ÓRBITA · CÉNIT. Chorro → RASANTE 10 s → GENERAL 16 s.
- `motor.js`: receta EH-0 0X5C · H0R1Z0N (92 BPM, pedal en Sol), derivada del motor de PATHOGEN (misma ficha). Eventos = 808 que caen de tono (máx. ~2/s); chorro = reverb invertida, impacto, 808 largo y los bits del hash a 1/32; salta al bloque B.
- `pelicula.html` + `tools/rueda.js`: Reel 9:16 determinista con la muestra real (disco a 2,5×). `tools/foto.html` + `tools/foto.js`: fotogramas sueltos.
- App `event-horizon-app/` (puente `eventhorizon://api` para mempool.space y USGS) y workflow `event-horizon-app.yml` → release `event-horizon-app-latest`.

## Pendiente
- Probar en sala con internet: las seis fuentes en vivo (desde el entorno de trabajo no se llega a ellas), ritmo real de eventos y recortes.
- Probar ALTA con la GPU del PC de sala (340 pasos por píxel); si no llega a 60 fps, MEDIA.
- El Reel se rodó en CPU (864×1536, reescalado a 1080×1920); se puede volver a rodar con GPU a 1080×1920.

## Fluidez y nitidez (23 dic 2026)
La escena va en dos pases. **GEO** sigue las geodésicas a media resolución (ALTA 0,5 · MEDIA 0,4 · BAJA 0,33 de la pantalla) y guarda dónde cae cada rayo en el disco; **TEXTO** dibuja las letras siempre a resolución completa, con filtro anisótropo. Si la GPU no llega, el ajuste automático solo baja GEO: la letra no pierde definición. El anillo de fotones y las estrellas son analíticos. El giro usa el reloj del refresco de pantalla, la vista previa de la consola baja a 4 fps con la salida abierta y el reloj de sala sube solo una franja a la GPU.
