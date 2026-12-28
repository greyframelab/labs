# VØID_LOOM · CORTEX

La noche de una persona dormida, en diecisiete láminas. Un cerebro de cristal conectado a cinco cables, que se toca con las manos, con la voz o con una DDJ-200.

**Abrir:** https://greyframelab.github.io/labs/cortex/

## Cómo se toca
| Gesto | Qué pasa |
|---|---|
| Tocar una lámina | Suena su nota y la obra pasa a esa media hora de la noche. La altura del dedo elige la materia: cuerda, FM, golpe, bajo o garganta |
| Deslizar | Rasguea las láminas como un arpa |
| Mantener y soltar | Carga (3,2 s como máximo) y descarga. A tope, cuatro compases de rotura |
| Pulsar un cable | Corta o conecta esa voz |
| Pellizcar, rueda o crossfader | Abre el cerebro: las láminas se separan y el sonido se abre |
| Callarse | La obra contesta con tu última frase del revés |

Cuantas más manos y más ganas, más cables entran: dron, bombo, bajo, percusión y cuerdas. Tras unos segundos sin nadie, se apaga poco a poco y se duerme. Dormida, **sueña con lo último que le hicieron**: repite esos gestos a media velocidad y una octava abajo. Solo guarda los gestos (lámina, altura y fuerza), en memoria, hasta que se cierra.

**Teclado:** `Q…J` 17 láminas · `↑ ↓` materia · `espacio` carga · `1–5` cables · `← →` abrir · `N` rotura · `M` sola o tocada · `K` calibrar el micro · `Intro` pantalla completa.

**DDJ-200:** pads = láminas 1–16 (mantener = carga) · SHIFT + pads A = cables · SHIFT + pads B = planos · jog A recorre la noche · jog B y crossfader abren · fader A energía · fader B materia · EQ nivel de cada cable · PLAY despierta o duerme · CUE rotura · SYNC carga.

**Voz:** una palmada toca una lámina; una nota recorre la noche con su tono; si se sostiene, carga. Se analiza en el momento: no se graba ni se envía.

**Sala:** `?museo&modo=pub`, `?museo&modo=auto` o `?museo&modo=ddj` arrancan sin portada.

## El dato
- **EEG:** CAP Sleep Database, sujeto sano n16 (PhysioNet, ODC-BY). 8,5 h y cinco canales. Cada lámina es media hora.
- **Color:** bandas del EEG. Delta es rojo y gamma, violeta. En cada lámina cambia de la frente a la nuca, según el canal.
- **Sonido:** 85 frases de dos compases, una por media hora y cable. Dónde caen las notas, la densidad, las ráfagas y el tono salen de esa media hora. El dron lleva la señal cruda acelerada 165 veces.
- **Anatomía:** plantilla MNI ICBM152 2009a (vía nilearn). No es el cerebro de la persona grabada: el EEG y la anatomía son de fuentes distintas.
- **De la obra, no del dato:** los cables gruesos, la máquina, las notas de la mano y los puntos de luz sobre los pliegues.

## Cómo funciona
- `tools/luz.c`: trazador propio. Calcula cada plano con 25 luces separadas: 17 láminas, 5 cables y 3 focos. `empaqueta.py` y `paquete.py` lo convierten en `luz/*.bin`.
- `imagen.js`: enciende esas luces en directo. Cada lámina es un plano real reproyectado, por eso vibra, se separa y la cámara se mueve.
- `sonido.js`: reloj, cambio de frase a compás y cortador del motor de BLIND SPOT.
- `instrumento.js`: gestos, energía, rotura, respuesta y sueño. `entradas.js`: dedos, teclado, DDJ-200 y voz.
- `tools/preview.js`: mismo motor sin tiempo real, con visitante simulado, para sacar fotogramas y medir el audio.

App de escritorio: [`cortex-app/`](../cortex-app/README.md).
