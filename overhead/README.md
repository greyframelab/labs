# VØID_LOOM · OVERHEAD

Durante cien mil años el cielo fue lo único que compartimos todos. En seis años se han colocado encima unas diez mil máquinas, casi todas de un solo dueño, y la industria las llama *constelaciones*.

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

## El dato
- **Órbitas:** todos los satélites activos de [CelesTrak](https://celestrak.org) (TLE), propagados con SGP4 ([satellite.js](https://github.com/shashwatak/satellite-js), MIT). Si CelesTrak no responde, se usa su [espejo público](https://github.com/astrion-tech/celestrak-mirror). Sin red, la pieza usa `memoria/cielo.tle` y la consola marca MEMORIA.
- **Dueños y fechas de lanzamiento:** el SATCAT de CelesTrak (`memoria/duenos.json` como respaldo).
- **Estrellas:** catálogo hasta magnitud 6 de [d3-celestial](https://github.com/ofrohn/d3-celestial).
- **Luces de las ciudades:** textura nocturna de la NASA, vía los ejemplos de three.js.
- **Frecuencia:** se relee cada 6 horas. Las órbitas no cambian más deprisa; las posiciones se calculan en cada frame.

## Sonido
Dark ambient de drones, construido por capas en `tools/audio_pelicula.py`:
- **Base:** sub que respira, cinta de sierras con paso bajo resonante y chorus lento, y espectro de 24 parciales que caminan solos.
- **Textura:** granos congelados transpuestos hacia abajo y placas metálicas lejanas.
- **Efectos de tránsito:** escalera de Shepard mientras la cámara se aleja y reversos que llevan a cada corte.
- **Momentos clave:** el destello de vidrio, la tensión en anillo con un latido que se acelera, el silencio real y la ruptura con su cola congelada.

En sala, la base va en `sonido/fondo.m4a`. Encima suena en directo, con Web Audio (`sonido.js`), cada máquina que entra en la cuenta: un paso doppler que cruza el estéreo. Es la única capa que depende del dato.

## Sala
- `index.html` es la **consola**: estado del dato, satélite de la vuelta, cuenta, sonido, ubicación de la sala y volumen.
- `salida.html` es la **salida**: el proyector, a pantalla completa, sincronizado por BroadcastChannel y reloj común.
- **App de escritorio:** en `../overhead-app/`, release `overhead-app-latest`.
- **Ubicación:** por defecto Barcelona (41,39 N · 2,17 E). Se cambia en la consola.

## Herramientas
- `tools/prepara.mjs`: regenera la MEMORIA (órbitas, estrellas y dueños).
- `tools/render.js`: render determinista frame a frame de `pelicula.html`.
- `tools/audio_pelicula.py`: la banda sonora para el render.
