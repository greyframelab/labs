# VØID_LOOM · OVERHEAD

Durante cien mil años el cielo fue lo único que compartimos todos. En seis años se han colocado encima unas diez mil máquinas, casi todas de un solo dueño, y la industria las llama *constelaciones*.

<<<<<<< HEAD
OVERHEAD enseña ese techo en directo, desde la sala, y nunca se repite. Es una **vigilia continua**: la cámara sigue a la máquina real que en cada momento pasa más alta sobre la sala, y los momentos fuertes los dispara el dato.

*Overhead* significa "encima de ti" y también "el coste que no se ve".

## La vigilia y sus momentos
| | Cuándo | Qué pasa |
|---|---|---|
| VIGILIA | siempre | La cámara sigue a la máquina real que está más alta sobre la sala y cambia de plano y de máquina cada 40 s. Los planos son CERCA (a pocos metros), ESCOLTA (a unos kilómetros, sobre la curva de la Tierra), CÉNIT (sobre la vertical de la sala, que late, con las ciudades reales debajo) y HORIZONTE (a ras de la capa, mirando al borde de la Tierra). Encuadre, óptica y movimiento salen de la propia máquina y de la hora. |
| EL OBJETO | cuando un satélite iluminado pasa a más de 70° sobre la sala (el mejor paso de cada 5 min) | Primer plano a escala real, el destello real del sol en sus paneles y su identidad. |
| LA CUENTA | a los :20 y :40 de cada hora | La cámara se aleja de la máquina que sigue y cuenta las reales a su alrededor. |
| EL DUEÑO | en punto, cada hora | La jaula entera. Cada máquina toma el color de su dueño. Silencio. Se apaga todo lo que no es de un solo dueño. Quedan las cifras de esa hora. |

Todo es función del reloj y del dato: la consola y la salida ven lo mismo sin hablarse más que para pasarse el dato. `pelicula.html` (`pieza.js`) conserva la versión de 94 s para el Reel y las candidaturas.
=======
OVERHEAD enseña ese techo en directo, desde la sala. Cada vuelta (94 s) empieza con el satélite que en ese instante pasa más cerca de la vertical de la sala, y acaba con el planeta entero en su jaula.

*Overhead* significa "encima de ti" y también "el coste que no se ve".

## Los cinco movimientos
| | Tiempo | Qué pasa | El dato |
|---|---|---|---|
| I · EL OBJETO | 0–16 s | Un Starlink a 10 m de la cámara. El sol resbala por sus paneles hasta el destello, y la máquina escribe su nombre, su altura, su dueño y su fecha de lanzamiento. | Es el Starlink iluminado más cercano al cénit de la sala. La orientación sale de su órbita y los paneles siguen al sol real. La cámara se coloca donde el reflejo real le llega. |
| II · LA CUENTA | 16–32 s | La cámara se aleja y aparecen los demás. | El número es la cuenta real de máquinas que hay alrededor. Cada una que entra suena como un grano. |
| III · LA ÓRBITA | 32–54 s | Larga exposición mirando al sol que roza el borde de la Tierra, con las ciudades en ámbar abajo. | El sol, la sombra de la Tierra y las posiciones son reales. |
| IV · EL DUEÑO | 54–80 s | La cuenta llega al total. Cada máquina toma el color de su dueño. Silencio (68–70 s). Se apaga todo lo que no es de un solo dueño, y la jaula sigue casi entera. | Los dueños salen del catálogo SATCAT. Colores: SpaceX hielo, OneWeb ámbar, Amazon verde, China rojo, Rusia violeta, militares de EE. UU. magenta, Europa cian y el resto gris. |
| V · ECO | 80–94 s | `10.580 DE LAS 12.082 MÁQUINAS · SON DE UN SOLO DUEÑO` (los números de ese momento). | Totales reales. |
>>>>>>> origin/main

## El dato
- **Órbitas:** todos los satélites activos de [CelesTrak](https://celestrak.org) (TLE), propagados con SGP4 ([satellite.js](https://github.com/shashwatak/satellite-js), MIT). Si CelesTrak no responde, se usa su [espejo público](https://github.com/astrion-tech/celestrak-mirror). Sin red, la pieza usa `memoria/cielo.tle` y la consola marca MEMORIA.
- **Dueños y fechas de lanzamiento:** el SATCAT de CelesTrak (`memoria/duenos.json` como respaldo).
- **Estrellas:** catálogo hasta magnitud 6 de [d3-celestial](https://github.com/ofrohn/d3-celestial).
- **Luces de las ciudades:** textura nocturna de la NASA, vía los ejemplos de three.js.
- **Frecuencia:** se relee cada 6 horas. Las órbitas no cambian más deprisa; las posiciones se calculan en cada frame.

## Sonido
<<<<<<< HEAD
Sin pista grabada: todo se sintetiza en directo (`motor.js`) y la partitura (`partitura.js`) traduce lo que hace el director en gestos. Es dark ambient de drones:
- **Capas continuas:** sub que respira y se aparta en los golpes, cinta de sierras con paso bajo resonante que sigue la tensión, espectro de parciales que caminan solos y nube de granos. La densidad de granos sigue cuántas máquinas iluminadas hay sobre la sala.
- **Pasos reales:** cada máquina iluminada que entra en el cielo de la sala es un doppler que lo cruza.
- **Gestos de los momentos:** reversos antes de cada corte, el destello de vidrio en EL OBJETO, la escalera de Shepard en LA CUENTA (con cada máquina contada) y la tensión en anillo, el silencio real y la ruptura en EL DUEÑO.

`escucha.html` renderiza el mismo motor sin tiempo real, para validar. `tools/audio_pelicula.py` es la banda sonora de la película de 94 s.
=======
Dark ambient de drones, construido por capas en `tools/audio_pelicula.py`:
- **Base:** sub que respira, cinta de sierras con paso bajo resonante y chorus lento, y espectro de 24 parciales que caminan solos.
- **Textura:** granos congelados transpuestos hacia abajo y placas metálicas lejanas.
- **Efectos de tránsito:** escalera de Shepard mientras la cámara se aleja y reversos que llevan a cada corte.
- **Momentos clave:** el destello de vidrio, la tensión en anillo con un latido que se acelera, el silencio real y la ruptura con su cola congelada.

En sala, la base va en `sonido/fondo.m4a`. Encima suena en directo, con Web Audio (`sonido.js`), cada máquina que entra en la cuenta: un paso doppler que cruza el estéreo. Es la única capa que depende del dato.
>>>>>>> origin/main

## Sala
- `index.html` es la **consola**: estado del dato, satélite de la vuelta, cuenta, sonido, ubicación de la sala y volumen.
- `salida.html` es la **salida**: el proyector, a pantalla completa, sincronizado por BroadcastChannel y reloj común.
- **App de escritorio:** en `../overhead-app/`, release `overhead-app-latest`.
- **Ubicación:** por defecto Barcelona (41,39 N · 2,17 E). Se cambia en la consola.

## Herramientas
- `tools/prepara.mjs`: regenera la MEMORIA (órbitas, estrellas y dueños).
<<<<<<< HEAD
- `tools/render.js`: render determinista frame a frame de `pelicula.html` o, con `PAGINA=vigilia.html`, de la vigilia desde un instante.
=======
- `tools/render.js`: render determinista frame a frame de `pelicula.html`.
>>>>>>> origin/main
- `tools/audio_pelicula.py`: la banda sonora para el render.
