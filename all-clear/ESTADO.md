# VØID_LOOM · ALL CLEAR · estado (27 dic 2026)

Un cuerpo negro con 27 sirenas, una por región de Ucrania, de oeste a este. Arde la que está en alerta aérea. La obra termina el día que las 27 callen a la vez.

- **Obra (web):** https://greyframelab.github.io/labs/all-clear/
- **Ficha:** https://greyframelab.github.io/labs/void-loom/obras/all-clear/
- **App 1.0.3 (Windows y Mac):** https://github.com/greyframelab/labs/releases/tag/all-clear-app-latest
- **Repo `greyframelab/labs`:** `all-clear/`, `all-clear-app/`, `all-clear-datos/`

## PRs
| PR | Qué | Estado |
|---|---|---|
| #247 | Obra conectada al dato en directo, app, web y audio | Mergeada 22 dic |
| #248 | Arreglo de carga en móvil y consola en vertical | Mergeada 23 dic |
| #249 | Solo fechas confirmadas (Luhansk sin fecha) y película del Reel | Mergeada 23 dic |
| #251 | Bocinas torneadas, solo sirenas, texto más pequeño con mando TEXTO | Mergeada 23 dic |

No queda ninguna PR abierta ni trabajo sin subir a main.

## Decisiones
- **Concepto:** elegido por Toni frente a LAST SEEN. La alarma se entiende por la forma, el rojo y el sonido.
- **Imagen:** abstracta, sin persona. Bocinas de metal negro torneado, con labio, brida y surcos por dentro. Un solo acento, rojo.
- **Presentación:** proyectada en pared.
- **Texto de sala:** nombre de la región y desde cuándo está en alerta. Pequeño, y ajustable con el mando TEXTO de la consola. `?sala=0` lo quita.
- **Sonido de la app:** solo sirenas, una por región. Todas callan un instante antes de cada alerta nueva.
- **27 regiones:** 24 óblast, Crimea, Kyiv y Sebastopol. Las primeras versiones decían 26 porque faltaba Crimea.
- **«Under alert», no «siren sounding»:** en zonas ocupadas la alerta consta en el sistema, no significa que suene una sirena en la calle.
- **Sin inventar:** regla de Toni para textos y caption. Solo datos con fuente.
- **Luhansk, sin fecha:** las fuentes no coinciden (4 abr 2022 / 1 nov 2026).
- **Sin señal no es «all clear»:** la sala aguanta lo último y lo dice. El final solo se acepta si lo confirman dos fuentes.

## Descartado
- Persona en la escena, cabeza, mástil y suelo mojado.
- Versión de satén negro en 26 tiras y versión con «ALL CLEAR» en letras gigantes: no se entendía el concepto.
- En la app: ritmo, clics, bajo y dron.
- Rehacer el Reel con las bocinas nuevas: Toni dijo que no hace falta.
- Caption con frases sobre la gente que no salían de los datos.

## Entregado
- **Reel válido:** `ALL_CLEAR_reel_v2.mp4`, 1080×1920, 35 s, con sonido. Lleva las bocinas anteriores y ritmo.
- **Portada:** `portada_v2.jpg`
- **Sonido de la app (muestra):** `ALL_CLEAR_solo_sirenas.mp3`, 78 s
- **Tema de la web:** `4L-CL_0X6E_W41L.mp3`, 110 BPM, 38 s
- **No usar:** `ALL_CLEAR_montaje_v2.mp4` y `ALL_CLEAR_prueba_motion.mp4` (dicen 26 regiones) ni `ALL_CLEAR_reel.mp4` (fechas sin corregir).

### Caption del Reel (último, solo datos)
> 22 de diciembre de 2026, 22:11 en Kyiv: nueve regiones de Ucrania en alerta aérea.
> Poco después de medianoche: diecinueve.
>
> Rusia lanzó la invasión a gran escala el 24 de febrero de 2022. Según la ONU, 2025 fue el año más mortal para los civiles desde entonces.
>
> ALL CLEAR es un cuerpo negro con 27 sirenas, una por región. Arde la que está en alerta.
>
> «All clear» es la señal de que ha pasado el peligro. La obra termina cuando callen las 27.
>
> ⚠️ Destellos rojos y sonido de sirenas.
>
> VØID_LOOM · ALL CLEAR
> #voidloom #dataart #newmediaart #ukraine #stopthewar

## Pendiente
**Toni**
- [ ] Confirmar si la obra carga ya en su móvil.
- [ ] Instalar la app 1.0.3 y probarla en la pared: tamaño del texto, sonido y línea SALIDA (resolución y fps).
- [ ] Escuchar el sonido solo de sirenas y dar el OK.
- [ ] Publicar el Reel (por confirmar si ya está publicado).

**Antes de exponerla** (recomendado por Claude)
- [ ] Que la vea alguien ucraniano: sonido, nombres, «under alert» en zonas ocupadas y tono del título.
- [ ] Escribir a los responsables de las fuentes para contarles el uso en sala.
- [ ] Aviso en la entrada: luz roja intensa, destellos y sirenas.
- [ ] Dejar la app una jornada entera encendida.

## A tener en cuenta
- **App:** lee cada 15 s tres fuentes públicas sin clave (vadimklimenko.com, siren.pp.ua, ubilling.net.ua). Son no oficiales y pueden fallar o cambiar.
- **Web:** enseña una lectura de cada pocos minutos, con su hora. La publica un proceso de GitHub que se relanza solo; para pararlo, desactivar «ALL CLEAR · lectura» en Actions.
- **Hora de Járkov en el Reel (21:47):** sale de una sola fuente, sin contrastar.
- **Fluidez medida el 23 dic en el portátil de Toni:** entre 23 y 35 ms por fotograma a 1080p (unos 30 fps), con mediciones variables.
- La app no se ha probado instalada con las fuentes reales.

## Para retomar
- **Notas técnicas:** `all-clear/NOTAS.md`. **Cartela:** `all-clear/CARTELA.md`.
- **Probar sin red:** `all-clear/index.html?simulado` (la noche del 22 dic).
- **Reel:** `all-clear/pelicula.html` + `all-clear/tools/audio/reel.py`.
- **Próximo paso:** probar la app 1.0.3 en la pared y ajustar texto y volumen allí.
