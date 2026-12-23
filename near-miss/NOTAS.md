# VØID_LOOM · NEAR MISS — notas y estado (23 dic 2026)

## Concepto
El accidente que no ocurre. Dos objetos reales se cruzan; en el segundo de su distancia mínima se abre la colisión que no fue, queda suspendida y se deshace.

## Decisiones (con Toni)
- Descartado por el camino: asteroides, relieve de máquina, láminas, rocas, y la primera versión publicada (muchas parejas unidas por líneas de luz: «ilustraba el dato»). También los anillos de escáner y el color por distancia («hemos perdido estética»).
- Una pareja cada vez, en blanco y negro y con una sola luz, que sale del punto donde se habrían tocado.
- Texto de sala mínimo: THIS DID NOT HAPPEN y, al deshacerse, MISSED BY y la distancia. `?sala=0` lo quita. Y el dato en bruto, muy pequeño, en la esquina: siete cruces con su hora, distancia y velocidad; cada línea se enciende en su segundo, cuando suena. `?dato=0` lo quita.
- Referencia que hay que citar de frente: Cornelia Parker, *Cold Dark Matter: An Exploded View* (1991). Aquello explotó; esto no.

## Qué es real y qué no
- Real: quién se cruza con quién, la hora, la distancia mínima y la velocidad, según la predicción de SOCRATES Plus. No es una medición en vivo.
- El dato manda: la distancia decide cuánto se abre y cuánto dura; la velocidad, cuánto se dispersa; el instante del cruce, el golpe.
- De la obra: la explosión, las formas (interpretadas por el nombre del catálogo), los tamaños, las posturas y el punto de rotura.
- Fuera los acoplados (menos de 0,05 km/s entre sí).

## Cómo funciona
- `datos.js`: `near-miss-datos.yml` lee CelesTrak cada 8 h y publica las próximas 40 h (GitHub se salta lecturas programadas) en la rama `near-miss-datos`; web y app leen esa copia. No cambiar la frecuencia: CelesTrak pide una descarga por actualización.
- `director.js`: `programa()` elige qué cruces se abren (uno cada 24 s de media). Gana el más cercano; a igual distancia, el tipo menos visto, porque los Starlink son mayoría. En una lectura real de 17 h: 2.571 aperturas y 87 combinaciones de tipos. Los de menos de 500 m tienen prioridad. `crearPareja()` decide postura, encuadre y rotura con una semilla del propio cruce: consola y salida ven lo mismo. La pareja siguiente empieza a llegar en cuanto se va la anterior, con la cámara pegada a uno de los dos: la sala no se queda a oscuras (se probó una espera de 14 s en negro y no funcionaba). `lejanas()`: los demás cruces son una luz al fondo en su segundo.
- `mallas/`: las 14 formas en malla (6,5 MB; la «s» es la ligera, para sombras y trozos). Se generan con `tools/mallas/` a partir de `formas.c`.
- `trozos.js`: rompe cada malla alrededor del impacto, en un worker: diminuto cerca, piezas enteras lejos.
- `campo.js`: WebGL2. Trozos rígidos, una luz con sombra en seis direcciones y el aire marchado contra esa sombra. Dos calidades: la SALIDA empieza en LIGERA; si a los 25 s va a 60 fps sin bajar resolución, sube a ALTA; si se atasca, se queda en ligera. `?calidad=alta|ligera` la fija. Sin tarjeta, la ligera cuesta un tercio que la primera versión.
- `motor.js`: NM-4 0X00 · DR1FT. Drones sin pulso: dos bucles de 31 y 43 s que no encajan. El filtro se abre mientras llegan; casi silencio, golpe hondo suspendido y el mismo golpe al revés. Los cruces que no se abren son tonos lejanos. Tomas: `tools/audio/osc_drones.py`. Sustituye a NM-3 (demasiado rítmica para Toni).
- Fotos y rodaje: `tools/foto.js`. Sonido del Reel: `tools/audio/obra_reel.py`.

## Pendiente
- Medir los fps en una gráfica real (hasta ahora solo sin tarjeta) y en móvil.
- Una jornada entera en la app instalada.
- Escribir a CelesTrak para contarles el uso en sala.
