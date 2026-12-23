# VØID_LOOM · PATHOGEN — notas y estado (11 dic 2026)

## Concepto
Internet es un cuerpo. Cada URL de malware que se registra en URLhaus (abuse.ch) lo muerde: se abre una herida y la infección crece en pistas de circuito sobre la carne. Cada URL viva levanta un haz; cuando alguien la tumba, el haz se apaga y queda una cicatriz. Lo que se piensa: la infección y la cura pasan a la vez, a cada minuto, y casi nadie las ve.

## Decisiones tomadas
- Elegida frente a OUTNUMBERED (bots frente a humanos: el dato de Cloudflare se actualiza demasiado despacio para sala) y BURN.
- Toni pidió que fuera espectacular, con dato y visual top, y cyberpunk.
- Frame y audio de validación v1 aprobados; pidió mejorar el visual al pasarlo a tiempo real.
- Render en GPU (WebGL2, sin librerías): campo de alturas con marcha de rayos (cables negros y húmedos), torres por intersección exacta, haces analíticos, esporas como puntos, profundidad de campo, bloom, antialias por acumulación con desfase subpíxel.
- Acento único **verde terminal** (infección digital). Blanco frío para la luz y las cicatrices.
- La URL se graba **desactivada** (`hxxp://…`), recortada a 52 caracteres. Es una dirección pública de una lista de bloqueo, pero nunca se puede copiar y abrir tal cual.
- La clave de abuse.ch **nunca** va en la pieza ni en el repo: la app la guarda cifrada (`safeStorage`) en el ordenador de sala. La web lee la copia real de la rama `pathogen-datos` (`.github/workflows/pathogen-datos.yml`, cada 5 min, con el secreto `URLHAUS_AUTH_KEY` del repo; sin ese secreto no hay copia). Si falta o tiene más de 30 min, va en SIMULADO con valores inventados (rangos de documentación 192.0.2.0/24, 198.51.100.0/24, 203.0.113.0/24 y dominios .invalid) y lo dice en la línea de dato.
- Audio: receta **P4TH0G3N v1** con la ficha `ref - Access to Arasaka` (98 BPM medio tiempo, pedal en La#, todo por debajo de ~2 kHz, sin ruido). Validación: `PX-G 0X62 · P4TH0G3N`.

## v2 (11 dic 2026, tarde)
- Toni: la v1 de la app no llegaba al nivel, ni en imagen ni en música; pidió algo apabullante y de museo.
- Imagen: el color es un evento. Solo la herida más reciente es verde; el resto de infecciones y las cicatrices, blanco frío; los haces, líneas blancas finas con paquetes de datos que suben. Fogonazo blanco que ilumina el campo en la mordida, aura volumétrica de la herida, pulsos que recorren las pistas y frente brillante de la infección, oclusión en los surcos, brillos filtrados con la distancia, torres negras con canto frío y luz que sube, destello anamórfico.
- Música: estructura en bloques de 24 compases (ATMÓSFERA 4 · BLOQUE A 8 · PASAJE 4 · BLOQUE B 8), siempre con pulso; 808 afinado que se desvía, hats tipo 909 muy bajos, coro de formantes y tape-stop en el pasaje, Reese troceado, ráfagas y stutters en el bloque B. La mordida salta al bloque con batería; la caída, un compás bajo el agua. Audio de validación `PX-G 0X62 · P4TH0G3N` v2 aprobado.
- Reel 9:16 nuevo con la v2.

## v3 (12 dic 2026): comprensión
- Toni: no se acababa de entender qué es; pidió mejorar planos, visual y comprensión del público.
- Las torres son pantallas dentro de la escena (como el neón de LEDGER): direcciones vivas, tumbadas desde el arranque, lista de las últimas mordidas (la más nueva en verde) y la frase "EVERY LIGHT IS AN ADDRESS THAT SPREADS MALWARE · GREEN IS THE NEWEST".
- Cada infección lleva su dirección grabada junto a la herida (ONLINE y hora; TAKEN DOWN al caer).
- Placa en tres líneas: NEW MALWARE ADDRESS · REPORTED hh:mm:ss UTC / la dirección / ONLINE NOW · etiquetas · SOURCE URLHAUS · ABUSE.CH.
- Línea de sala más grande con frases que explican (cuerpo, luz blanca, verde, caída), según lo que acaba de pasar. El Reel sigue sin línea de texto.
- Planos nuevos: SEGUIR (vuela tras el frente de la infección) y GRÚA (de la herida al cielo, revela las torres). Tras una mordida: HERIDA → PLACA → SEGUIR → GRÚA.

## Nombres de cuenta (23 dic 2026)
- Con dato real, muchas direcciones son de GitHub y llevan el usuario de una persona, a veces con la cuenta robada. `tapa.js` tapa la cuenta y el proyecto (`██████`) en la pieza, en la app y en la copia pública. El servicio, el archivo, la hora y el estado siguen siendo reales.

## v5 (23 dic 2026): más oscura, más viva, más rápida
- Toni: audio más dark drones (Access to Arasaka); en la web solo salía SIMULATED y quiere dato real; mejorar mucho la imagen y el flujo, iba lenta.
- **Audio:** masa grave de sierras y quinta, dron alto lejano, textura de chapa granulada, sin hats, paso bajo a 2,6 kHz. Ciclo de 32 compases con atmósfera y pasaje de 8.
- **Imagen:** cada haz ilumina la carne donde se clava, niebla baja que se enciende, ciudad al fondo, y la mordida recorre el bosque de haces como una onda. Plano nuevo VUELO.
- **Ritmo:** planos de 5 a 9 s (antes 12–18). Las 12 URLs más recientes de la primera lectura entran como mordidas con su hora real de registro.
- **Rendimiento:** relieve horneado en textura, luz de los haces en un mapa pequeño, antialias temporal con reproyección. Medido por software (sin GPU): de 1,7 a 3,4 veces menos tiempo por fotograma que la v4.
- **Móvil:** la salida tapaba la consola y el navegador la congelaba. Ahora, si la consola calla 6 s, la salida lee el dato y dirige los planos sola (sin sonido: el sonido vive en la consola).

## v4 (22 dic 2026): código y legibilidad
- Toni: subir de nivel; el texto de abajo no se leía; visualmente le faltaba algo; pidió un visualizador de código.
- Visualizador de código (`codigo.js`): columna lateral con el dato en bruto de URLhaus que se escribe a máquina (cada lectura de la API, el JSON de cada mordida en verde, cada caída `url_status: online → offline`, entradas del cuerpo en los ratos libres). La consola lo manda a la salida.
- Línea de sala en la capa 2D: franja oscura degradada, sombra, letra más grande, frase verde que se descifra y dato debajo (como SPAWN #227).
- Imagen: lluvia fina (verde cerca de la mordida, blanca fría en el resto) y reflejos de los haces en la carne mojada.

## Dato → pieza
- URL nueva → MORDIDA: reverb invertida 1,7 s antes, cráter, fogonazo, onda de choque, haz que sube, esporas; la infección crece a 1,35 u/s; la placa sale de la carne con la URL. Director: HERIDA → PLACA → CENIT. Sonido: impacto, 808 que cae 5 semitonos, chapa granulada y la trama se enciende (~1 min).
- URL viva → HAZ (hasta 44 a la vez + el de la herida principal).
- URL que pasa a offline → CAÍDA: el haz se derrumba, la infección se enfría en cicatriz. Director: CICATRIZ. Sonido: un compás bajo el agua, esquirla fría que desciende, el pulso se para.
- Número de URLs vivas → abre el pad y la densidad de clics.
- La infección aplana la carne (los cables se funden en placa donde hay pistas).
- El cuerpo guarda las últimas ~160 heridas (poda cada 5 min).

## Planos del director
HERIDA · PLACA · CENIT · RAS · BOSQUE · CICATRIZ.

## Hecho
- `pathogen/`: consola (`index.html`) con pantalla de carga (el cuerpo, la fuente, las heridas, los haces), salida (`salida.html`), escena (`escena.js`), infección (`infeccion.js`), director (`director.js`), datos (`datos.js`), muestra (`muestra.js`), motor de sonido Web Audio (`motor.js`).
- `pelicula.html` + `tools/rueda.js`: película determinista (16:9 o 9:16) con sonido offline del mismo motor. `tools/foto.html` + `tools/foto.js`: fotogramas sueltos. `tools/sonido.html` + `tools/sonido.js`: el motor offline a WAV.
- Web VØID_LOOM: PATHOGEN en *Instalaciones* (`obras/pathogen/`, 3 fotogramas, release `pathogen-app-latest`).
- Reel 9:16 (`pelicula.html?w=1080&h=1920&firma`) con la firma en verde y un cierre de sonido propio: tres latidos verdes que se apagan y la última mordida, sorda, bajo el agua.
- App `pathogen-app/` (puente `pathogen://api/recent` a URLhaus con la Auth-Key; `pathogen://api/clave` para guardarla) y workflow `pathogen-app.yml` (release `pathogen-app-latest`).

## Pendiente
- Probar en vivo con la app y la Auth-Key (desde el entorno de trabajo no se llega a URLhaus).
- Probar ALTA en el PC de sala. Rodar el Reel 9:16 con GPU real.
- Cambiar los fotogramas de la web por unos rodados con GPU real cuando se pruebe en sala.
