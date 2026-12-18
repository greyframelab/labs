# VØID_LOOM · pase de rendimiento (dic 2026)

Auditoría de todas las apps con consola + salida (y SEVER) buscando por qué algunas van a saltos en el PC del directo
(gráfica integrada AMD). Ninguna pieza cambia de aspecto: lo que cambia es cuánto trabajo cuesta cada frame y cómo se reparte.

## Lo que afectaba a todas

| Problema | Efecto | Arreglo |
|---|---|---|
| La SALIDA se abría con `window.open` normal | consola y salida compartían **un solo hilo**: cada repintado de la consola, el sonido y los datos le robaban tiempo al proyector → tirones | `noopener`: la salida va en su propio proceso (ya se hacía en LIVE). Se siguen hablando por BroadcastChannel. Un segundo clic no abre otra |
| Sin tope de píxeles en la salida | en una pantalla 4K o retina se dibujaban 8 Mpx | `ritmo-gpu.js`: tope de ~2,1 Mpx (1080p) |
| Sin calidad automática en LEDGER, PATHOGEN, STATIC, UNVISITED, UNREACHABLE, OVERHEAD | si la gráfica no llegaba a 60, iba a 40–50 irregulares = a saltos | `ritmo-gpu.js`: baja la resolución por pasos **en los cortes de plano**; si ni así llega, **30 fps exactos** (fluidos). Cada 2–3 min vuelve a probar |
| `preserveDrawingBuffer: true` en salidas que no lo necesitan | una copia a pantalla completa por frame | apagado (se mantiene solo para capturas: pelicula, CAPTURA de ROSTRO) |
| El modo gráfico de reserva de las apps de escritorio se guardaba para siempre | un error que no era de la gráfica (p. ej. de audio) cambiaba el ordenador a un modo más lento (OpenGL…) y se quedaba así | solo un fallo real de WebGL cambia de modo; `MODO_V = 2` hace que cada PC vuelva a probar el modo rápido con esta versión |
| Apps de escritorio sin `force_high_performance_gpu` / `enable-gpu-rasterization` | en portátiles con dos gráficas podía usar la débil; lienzos 2D en CPU | añadidos a todas |

## Por pieza

- **OVERHEAD** — el peor caso. Cada 250 ms se propagaban por SGP4 las 12 082 máquinas de golpe (≈20–40 ms: un tirón 4 veces por segundo). Ahora se reparte por tandas en orden barajado (≈1–2 ms por frame, error < 12 m). Además: 170 000 arrays temporales por frame en las estelas (GC), 6 cos/sin por máquina → 1, el destello anamórfico (29 muestras/píxel a resolución completa) pasa a 1/16 de resolución, sin MSAA inútil en el lienzo final.
- **PATHOGEN** — el lienzo de la infección mide 3072 × 3840 (47 MB) y se subía entero con mipmaps cada 6 frames mientras crecía una herida. Ahora solo sube el rectángulo que cambia. Basura por frame fuera.
- **UNREACHABLE** — el estado (512² × 4 float = 4 MB) se decaía y subía cada frame: ahora ≤ 20 Hz y el shader sigue apagándolo entre subidas (idéntico a la vista). La capa de texto (lienzo completo + mipmaps) solo se sube si cambia. El volumétrico recorría siempre 96 luces por píxel: se corta en la última encendida. La salida enseña el lienzo WebGL directamente (sin copiarlo a un 2D cada frame).
- **VEIL** — la vista previa nunca bajaba a 15 fps con la salida abierta (la línea `tPinta = now` había quedado dentro de un comentario). Su resolución adaptable ahora entiende proyectores a 50 Hz y la salida a 30 fps.
- **LEDGER** — 3 600 arrays temporales por frame en la lluvia.
- **UNVISITED** — arrays temporales por segmento de láser y se subían los búferes enteros (~800 KB/frame); ahora solo la parte usada.
- **STATIC, VEIL, PATHOGEN** — al cambiar de tamaño no se liberaban los búferes viejos (la memoria de vídeo crecía).
- **THE LISTENER, MURMULLO** — tope de píxeles y salida en su proceso; su calidad automática ya existía.
- **SEMILLA, OJO, ROSTRO** — salida en su proceso. ROSTRO: error de audio al arrancar (oleaje con tiempo negativo) que la app tomaba por fallo de gráfica.
- **SEVER** — la interfaz reescribía textos y estilos del DOM 60 veces por segundo aunque no cambiaran.
- **CORTEX, DAEMON, LIVE** — sin problemas de peso; CORTEX solo cambia el disparador del modo gráfico.

## Cómo probar

- `?ritmo=60` fuerza 60 fps (sin bajar a 30), `?ritmo=30` fija 30, `?ritmo=fijo` desactiva la adaptación.
- En las apps de escritorio, la primera vez con esta versión vuelven al modo gráfico por defecto.
- `shared/ritmo-gpu.js` es el original; cada pieza lleva su copia (las apps de escritorio solo empaquetan su carpeta).

## Pendiente de validar en los PCs reales

- Probar en el PC del directo (AMD integrada) y en el de la empresa, en navegador y app: OVERHEAD, PATHOGEN y UNREACHABLE son las que más cambian.
- Si alguna pieza baja a 30 fps y se prefiere más resolución que fluidez, se puede ajustar `minEsc` por pieza.
