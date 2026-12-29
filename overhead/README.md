# VØID_LOOM · OVERHEAD

Durante cien mil años el cielo fue lo único que compartimos todos. En seis años se han colocado encima unas diez mil máquinas, casi todas de un solo dueño, y la industria las llama *constelaciones*.

OVERHEAD enseña ese techo en directo, desde la sala: miras hacia arriba y ves el cielo repartido en láminas de cristal. **Cada lámina es un plano orbital real**: los satélites que comparten dueño y camino van montados en su canto, y su color dice de quién son.

*Overhead* significa "encima de ti" y también "el coste que no se ve".

## Una vuelta (100 segundos)
| Segundo | Qué pasa |
|---|---|
| 0–10 | Cielo casi vacío. Una máquina lo cruza y corta la primera lámina. |
| 8–19 | Entran al compás las láminas de los demás dueños, hasta que el cielo queda ocupado. |
| 19 y 53 | Pasa muy cerca la Starlink que en ese momento está más alta sobre la sala. |
| 72–86 | EL DUEÑO: corte y silencio. La cámara está sobre la ciudad y se aleja de espaldas hasta ver la Tierra entera, de noche, dentro de la red de SpaceX. Todo lo demás está apagado. |
| 86–93 | Vuelven de golpe los colores de los demás dueños y la cámara cae a la sala atravesando las láminas. |
| 93–99 | Las láminas se retiran. |

Cada vuelta elige otra dirección del cielo de ese momento y otra versión de la música. La vuelta la marca el reloj: la consola y la salida calculan lo mismo sin hablarse más que para pasarse el dato.

**Real:** posiciones, planos, dueños, luces de las ciudades y dirección del sol, a la hora y a la velocidad de verdad. **Licencias:** la altura (×5,5), el tamaño de las máquinas, el cristal y los tubos, el recorrido del paso cercano y un anochecer permanente.

## El dato
- **Órbitas:** todos los satélites activos de [CelesTrak](https://celestrak.org) (TLE), propagados con SGP4 ([satellite.js](https://github.com/shashwatak/satellite-js), MIT). Si CelesTrak no responde, se usa su [espejo público](https://github.com/astrion-tech/celestrak-mirror). Sin red, la pieza usa `memoria/cielo.tle` y la consola marca MEMORIA.
- **Dueños y fechas de lanzamiento:** el SATCAT de CelesTrak (`memoria/duenos.json` como respaldo).
- **Estrellas:** catálogo hasta magnitud 6 de [d3-celestial](https://github.com/ofrohn/d3-celestial).
- **Luces de las ciudades:** textura nocturna de la NASA, vía los ejemplos de three.js.
- **Frecuencia:** se relee cada 6 horas. Las órbitas no cambian más deprisa; las posiciones se calculan en cada frame.

## Sonido
OVH-7 0X56 · C4NOPY: 36 compases a 86,4 BPM, pedal en Mi, tres versiones con la misma forma (`snd/`, hechas con `tools/c4nopy.py`). Drones oscuros, 808 y ritmo roto; cada dueño tiene una voz (coro, tuba, canto grave) y SpaceX es un enjambre de pulsos. Bancos: los de VEIL y BLIND SPOT (Surge XT 1.3.4, GPL-3, y grabaciones y síntesis propias). `sonido.js` las coloca con el reloj y las funde entre vuelta y vuelta.

## Sala
- `index.html` es la **consola**: estado del dato, máquina que se sigue, láminas, sonido, ubicación de la sala y volumen. En el móvil, el botón VER A PANTALLA COMPLETA deja solo la obra.
- `salida.html` es la **salida**: el proyector, a pantalla completa, sincronizado por BroadcastChannel y reloj común.
- **App de escritorio:** en `../overhead-app/`, release `overhead-app-latest`.
- **Ubicación:** por defecto Barcelona (41,39 N · 2,17 E). Se cambia en la consola.

## Herramientas
- `tools/prepara.mjs`: regenera la MEMORIA (órbitas, estrellas y dueños).
- `tools/render.js`: render determinista frame a frame de `pelicula.html` o, con `PAGINA=vigilia.html`, de la vigilia desde un instante.
- `tools/audio_pelicula.py`: la banda sonora para el render.
- `tools/hojas.js`: fotogramas de la versión 7 en cualquier instante y medida de saltos de una vuelta (`saltos`).
- `tools/c4nopy.py`: la música.

La versión 6 (vigilia, `director.js`, `ascension.js`, `motor.js`, `partitura.js`, `glosas.js`, `pieza.js`) sigue en la carpeta para el Reel antiguo y la película; la consola y la salida ya no la usan.
