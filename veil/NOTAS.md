# VØID_LOOM · VEIL — notas y estado

## v3 (28 dic 2026): láminas de color y la máquina de cerca
Toni pidió mejor sonido con el motor de BLIND SPOT (dark drones, synths, ambient, línea Access to Arasaka) y una app mucho más potente, cyberpunk y espectacular. Validó frames, audio y avance antes de integrar. Lo de la v2 sigue valiendo salvo lo que diga aquí.
- **Velo:** tres láminas translúcidas con la misma forma real (Shue 1998), a distinta escala y fase. Desenfocan lo que hay detrás (copia de la escena a ¼ y 1/16), desvían cada color distinto y tiñen de naranja (hacia el Sol) a verde azulado (la cola). El negro manda: el color vive en manchas, pliegues y cantos.
- **Máquina:** en el anillo geoestacionario hay satélites con volumen, tubos y fibras de luz. **Licencia artística:** la órbita (42.164 km) es real; el tamaño de los satélites y los cables, no. La cartela lo dice.
- **Tierra:** neón en las ciudades reales, nubes y aire más denso; auroras con sus colores reales (verde y rojo del oxígeno, violeta del nitrógeno).
- **Viaje:** la estación ANILLO pasa ahora por dentro del haz (30 s); la vuelta dura 3 min 22 s.
- **Acento:** ya no es solo cian; sigue la estética nueva de VØID_LOOM (láminas, color espectral, mecánica medio oculta).
- **Sonido V3IL v5:** banco propio en `snd/` (70 sonidos en Sol + 2 salas, ~10 MB) hecho con `tools/banco.py`: Surge XT 1.3.4 (GPL-3) y golpes y texturas de `daemon/bank`. `motor.js` los toca según el dato: dos drones siempre (el de la estación y el del viento), pads cada cuatro compases, synths que tocan las cifras de la lectura, pulso de la máquina, y Reese, coro y bombos rotos en tormenta. Cada seis frases, una se vacía. Mezcla: −14 LUFS en el viaje de prueba, calma ~−16, tormenta ~−11.
- **Escuchar sin imagen:** `tools/escucha.html` (150 s, `?solo=drone,pad…` aísla familias).
- **Rendimiento:** por software cuesta unas 2 veces la v2. Por eso el ruido va en texturas y, si la salida baja de resolución o cae a 30 fps, la tercera lámina se retira en 3 s (`E.alivio`). **Sin medir en una gráfica real.**
- **Pendiente:** fps en la gráfica de Toni y en el PC de sala; lectura en vivo de NOAA en web y app; Reel nuevo.

## v2 (27 dic 2026): una tela, no una niebla
Toni: la idea está bien, la ejecución es floja y va a saltos. Lo de abajo sobre raymarching, planos, cortes, «Nivel», «Fluidez» y «Luz» es de la v1 y queda como historia.
- **Por qué iba a saltos:** la niebla volumétrica costaba 2,4 s por fotograma (1080×1920, ALTA) en una gráfica integrada AMD; ninguna optimización la salvaba. Además, al cambiar el viento, la fase del movimiento (tiempo × velocidad) pegaba un acelerón.
- **Velo:** malla (640×340) con la forma de Shue et al. (1998), plegada en el vertex shader; se ve por espesor óptico (de canto o comprimida, acumula luz). Los hilos son las líneas del campo: de polo a polo en la nariz, hacia la cola en los flancos. El número de hilos se adapta a la distancia, sin muaré.
- **Tormenta:** la trama se abre en jirones hilo a hilo; un golpe manda una onda por la tela, de la nariz a la cola.
- **Tierra real:** `tierra.png` (G = tierra, Natural Earth 1:50m, dominio público; R = ciudades por población, GeoNames, CC BY 4.0). Girada a la hora UTC y a la estación del año. Se genera con `tools/tierra/`.
- **Viaje:** una cámara, sin cortes (`director.js`): HOGAR → ANILLO → BOVEDA → PIEL → FLANCO → NARIZ → COLA → HOGAR, 3 min 16 s. Es función del tiempo: consola y salida calculan lo mismo.
- **Movimiento:** la fase se integra (el viento acelera la tela, no la hace saltar) y la salida usa el reloj del monitor.
- **Sonido V3IL v4:** arco grave frotado, cantos de sub, sala de 9 s, menos golpes; la mezcla sigue al viaje y se hunde al cruzar la tela. Grave en mono.
- **Reel:** 65,5 s, el mismo viaje más rápido, con la tormenta de mayo de 2024 dentro de la bóveda. Cierre propio: el arco sube una quinta y cae un golpe hondo.
- **Pendiente:** medir fps en la gráfica de Toni y en el PC de sala.

## Concepto
La Tierra vive dentro de un velo magnético que el viento del Sol empuja a cada minuto, y dentro de ese velo vive la máquina que hemos construido. La pieza lee el viento solar en directo y calcula con él la forma real del velo. Lo que se piensa: todo lo nuestro depende de algo que no vemos, y el margen cambia cada minuto.

## Decisiones tomadas
- Elegida tras aparcar SPOOF (GPS falseado): Toni pidió una pieza apabullante, poética, que se entienda, en tiempo real y cyberpunk.
- Render en GPU desde el primer frame (shaders WebGL2, sin librerías): volumen del velo con raymarching, no puntos proyectados.
- El dato se lee en una sola línea grabada (no HUD): fuente, hora, velocidad, densidad, Bz; y "THE VEIL IS … KM AWAY · THE MACHINES LIVE AT 42 164 KM · THIS WIND ARRIVES IN … MIN".
- Acento único **cian** (la máquina). Todo lo demás, blanco quemado sobre negro.
- MEMORIA: en calma, cada ~12 min la pieza recuerda 70 s de una tormenta real (mayo de 2024) y lo dice (HISTORICAL). `?memoria=0` la apaga.
- Audio: receta **V3IL v3** con la ficha `ref - Access to Arasaka` (dark drones, percusión mínima, todo por debajo de ~2 kHz). Toni pidió "más dark drones" sobre la v1; la v3 da más cuerpo en medios a la tormenta (Reese alto troceado a 1/16, coro, membrana más abierta): ~+5 dB en 500–2000 Hz respecto a la calma.

## Dato → pieza
- Velocidad, densidad, Bz → presión dinámica → distancia y forma del velo (Shue 1998). Hoy (6 dic, 09:19 UTC): 374 km/s, 0,33 p/cm³, Bz −0,25 nT → velo a ~106 900 km.
- Velocidad → ondas Kelvin-Helmholtz de los flancos, velocidad de los granos de viento y TEMPO del sonido (v / 4,07: hoy 92 BPM).
- Densidad → cuántos granos de viento (imagen) y de chapa (sonido).
- Bz al sur → desgarros incandescentes, chorros hacia los polos, óvalos de aurora, coro y Reese; golpe del director y desgarro en el sonido.
- Velo por dentro del anillo geoestacionario (6,62 RE) → los satélites quedan fuera: parpadean, la imagen falla en franjas y la máquina tartamudea en el sonido.

## Planos del director
FLANCO · NARIZ · CENIT · CATEDRAL · ANILLO. Golpe → NARIZ → ANILLO → CATEDRAL.

## Hecho
- Pieza en vivo en `veil/`: consola con pantalla de carga (el velo, el viento, el campo, la máquina) y salida (`salida.html`); escena (`escena.js`), director (`director.js`), datos (`datos.js`, NOAA SWPC rtsw 1 min), motor de sonido Web Audio (`motor.js`).
- `?simulado` recorre la serie real guardada (`muestra.js`) y la consola lo marca en rojo.
- `pelicula.html` + `tools/rueda.js`: película 9:16 determinista (viento real de hoy → memoria de la tormenta → calma) con su sonido offline del mismo motor y la firma de cierre en cian. `tools/foto.html` + `tools/foto.js`: fotogramas sueltos por plano.
- App de escritorio `veil-app/` (puente `veil://api` a NOAA SWPC) y workflow `veil-app.yml` (release `veil-app-latest`).

## Nivel (6 dic, segunda pasada)
- Velo: membrana más fina con pliegues brillantes (crestas), sin lavado de niebla cerca de la cámara.
- Máquina: satélites más pequeños, más oscuros en el lado de noche, destellos cuando un panel refleja el Sol; trazas de órbita más presentes; luces de la noche de la Tierra más visibles.
- ANILLO en tormenta: si el velo deja fuera el anillo, la cámara se queda dentro del velo y mira la máquina a través de él.

## Pendiente
- Probar en vivo con la app y en la web (desde el entorno de trabajo no se llega a NOAA; en la web depende de que NOAA permita CORS).
- Rodar el Reel con GPU real (`node veil/tools/rueda.js "veil/pelicula.html?w=1080&h=1920" veil.mp4`): con render por software tarda horas.
- Probar ALTA en el PC de sala. Texto curatorial y presentación propia.

## Fluidez (dic 2026)
- El velo se acumula en el tiempo: cada frame dibuja menos pasos con otro desfase y se mezcla con la historia (sin parpadeo de ruido).
- Resolución adaptable: si el frame pasa de ~19 ms, el velo baja de resolución (hasta 0,42) y sube cuando sobra; el búfer del velo se limita a ~2,1 Mpx en retina y 4K.
- El ruido caro solo se calcula cerca de la lámina, la funda y el choque.
- Cortes de plano: fundido de ~0,9 s a través del velo y la máquina entra después; los golpes (racha, Bz al sur, tormenta) siguen siendo corte seco.
- Cámara sin frenazos: arranca en 4 s y sigue a velocidad constante.
- Fotos y Reel siguen en modo determinista (`fijo`). Prueba del modo en vivo: `tools/foto.html?…&vivo=40&desde=FLANCO`.

## Luz (dic 2026)
- El velo lo ilumina el Sol: nariz con luz cálida, cola en sombra fría, crestas a contraluz cuando la cámara mira al Sol.
- La Tierra es un disco oscuro con día tenue, línea del amanecer, ciudades y un hilo de atmósfera; los satélites bajos son finos y tenues.
- Tormenta: el velo se arruga y se deshilacha; chorros finos; sin quemarse en blanco.
- Plano nuevo ESCALA: desde detrás, a contraluz, el velo entero como bóveda y la Tierra un punto con su anillo. Abre el ciclo lento y el Reel.
- En el eje las hebras se funden en un tejido (sin punto de fuga tipo túnel).
- El rayo solo se marcha dentro de la esfera del velo (pasos más finos en todos los planos).
- Reel: sin rótulos; con GPU: `GPU=1 node veil/tools/rueda.js "veil/pelicula.html?w=1080&h=1920" VEIL-reel.mp4 30`.
