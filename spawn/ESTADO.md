# VØID_LOOM · SPAWN · estado (27 dic 2026)

Instalación de pared en tiempo real: cada modelo de IA que se publica en Hugging Face nace como una criatura negra envuelta en hilos de luz. La envoltura son sus salvaguardas. Repo `greyframelab/labs`: `spawn/` (pieza) y `spawn-app/` (app de escritorio).

- App: https://github.com/greyframelab/labs/releases/tag/spawn-app-latest
- Web: https://greyframelab.github.io/labs/spawn/

## PRs
Todas las de SPAWN están mergeadas. No queda ninguna abierta y `main` lo tiene todo.

| PR | Qué | Estado |
|---|---|---|
| #219 | Primera versión, proyectada en el suelo | Mergeada, 19 dic |
| #220–#230 | Modo pared: planos, legibilidad, colisiones, ventana de código, fluidez | Mergeadas, 19 dic |
| #231–#233 | Constelación neuronal (fuera los hexágonos), cartela y nodos | Mergeadas, 19 dic |
| #235, #237 | Torres de capas y modo Reel | Mergeadas, 22 dic |
| #238–#241 | Rostros de datos: franja y boca en glitch | Mergeadas, 22 dic |
| **#243** | **Criaturas: la versión actual** (pieza, app, Reel, cartela y web) | Mergeada, 22 dic |
| #244 | Fuera el modelo 3D de la cabeza, que ya no se usaba | Mergeada, 22 dic |

## Decisiones
- **Concepto:** la envoltura de hilos = salvaguardas. En las IAs publicadas sin ellas, una copia sale de la original hilo a hilo, la envoltura se rompe y aparece el cuerpo negro. La copia se suma al enjambre del fondo.
- **Formato:** pared, gran proyección, sala oscura, estéreo. Antes era suelo.
- **Texto:** escena limpia. Todo el texto va en la columna de código lateral (JSON real), siempre visible.
- **Datos:** Hugging Face en directo, cada 20 s. Si falla, reproduce la grabación del 19 dic. El tamaño de cada criatura depende del tamaño del modelo.
- **Color:** cian y azul para las envueltas; magenta y violeta para las que han perdido la envoltura.
- **Audio:** SP-4WN 0X68 · M1T0S1S, dark ambient y glitch con la ficha de Access to Arasaka, con menos batería y más noise.
- **Rendimiento:** tres niveles de detalle. Si el equipo no llega, baja la calidad sola en tres pasos.

## Descartado
- Ovoide («no deja de ser un huevo»).
- Células hexagonales: parecían chips, no IAs.
- Neuronas en esfera 3D.
- Torres de capas: los círculos no se entendían.
- Rostros de datos, con todas sus versiones de boca: puntos («creepy»), franja negra («boca extraña»), mosaico («otro lenguaje») y glitch.
- Boceto 2D de los filamentos: se sustituyó por la criatura en 3D.

## Entregado
- `SPAWN_reel_v5.mp4`: Reel actual, 1080×1920, 24 fps, 24 s, −14,3 LUFS, pico −1,6 dB, con firma y su propio sonido de cierre.
- `SPAWN_caption_v5.md`: caption en español e inglés.
- `SPAWN_apertura_3D.mp4`: clip de validación de la criatura, 1600×900, 10 s.
- App 1.0.0 con las criaturas para Windows (instalador y portable) y Mac (Apple Silicon e Intel), del 22 dic a las 20:43.
- Los Reels v1 a v4 son de versiones anteriores de la pieza.

## Pendiente
- [ ] **Toni:** abrir la app y mirar la fluidez, sobre todo en la rotura y con todo el enjambre. No se ha probado en una tarjeta gráfica real.
- [ ] **Toni:** pulsar D y comprobar que pone DIRECTO. La versión de criaturas solo se ha probado con datos grabados.
- [ ] **Toni:** prueba de proyección física en pared.
- [ ] Publicar el Reel v5 (por confirmar si ya está publicado).
- [ ] La compilación de la app tras la #244 no terminó: la parte de Mac quedó cancelada. La descarga sigue siendo la de la #243, que se ve y funciona igual; solo lleva dentro el archivo borrado. Relanzarla es opcional.
- [ ] Parte de `spawn/NOTAS.md` describe versiones antiguas (suelo, células). Conviene limpiarla.

## Para retomar
- Código: `spawn/src/sala.js` → `bash spawn/tools/build.sh` → `spawn/spawn.js`.
- Reel: `spawn/tools/reel/reel_criaturas.js` (fotogramas) y `reel_criaturas_compose.py` (montaje).
- Web: textos en `void-loom/data.js`; después, `node void-loom/tools/obras.js`.
- Opciones de la pieza: `?q=low` (menos criaturas), `?reset=1` (empezar de cero), `?linea=0` (sin columna de código).
- **Próximo paso:** la prueba de Toni en su ordenador. Si va a tirones, ajustar el número de criaturas e hilos.
