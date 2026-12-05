# VØID_LOOM · LEDGER — notas y estado (5 dic 2026)

## Concepto
Una ciudad que nadie gobierna, levantada con el dinero de desconocidos. La pieza lee la red de Bitcoin en directo y la convierte en una megaciudad en cañón, de noche y bajo la lluvia (tipo Kowloon). Todo lo que brilla es dato real.

## Decisiones tomadas
- Elegida frente a ARENA (azar público), SIEGE y HARBOR: Toni pidió algo mucho más visual y cyberpunk.
- Que se entienda: el dato va **escrito en neón dentro de la ciudad** (no es HUD): importe en BTC en carteles verticales (alto ∝ importe), importe + huella en horizontales, fragmentos de huella en placas de fachada y el gran cartel del bloque que cruza la calle ("978 749 · 1633 TX").
- Acento único **ámbar**; luces frías secundarias; negro y hormigón mojado.
- Audio aprobado: **LEDGER v6** (dark ambient tipo Access to Arasaka): drones por delante, percusión mínima, sin melodía, todo por debajo de ~2 kHz; el bloque es un impacto con un compás "bajo el agua".

## Dato → ciudad
- Transacción → una ventana se enciende (ámbar) y el cartel más viejo pasa a ser ella (parpadeo de neón); una placa graba un trozo de su huella; en el sonido, un grano grave (más grave cuanto mayor el importe).
- Transacción ≥ 1 BTC → el director corta a CARTEL sobre su neón (no más de una cada 20 s).
- Bloque real → el cartel del bloque cambia; una planta entera de la ciudad se enciende y caen chispas; la sala tiembla; secuencia CONTRAPICADO → AZOTEA → CENIT; impacto y compás bajo el agua en el sonido.

## Planos del director
CALLE · CARTEL · VENTANA · CHARCO · CABLES · CONTRAPICADO · AZOTEA · CENIT.

## Hecho
- Pieza en vivo en `ledger/`: consola con pantalla de carga (`index.html`: la ciudad, la red, el último bloque, la luz) y salida (`salida.html`); escena (`escena.js`), director (`director.js`), datos (`datos.js`, mempool.space), motor de sonido Web Audio (`motor.js`, receta v6).
- `?simulado` recorre una muestra real guardada (`muestra.js`, bloque 978.749) y la consola lo marca en rojo. Para pruebas: `?plano=CHARCO` fija un plano; `?cadabloque=12` cierra un bloque simulado cada 12 s.
- `pelicula.html` + `tools/rueda.js`: Reel 9:16 determinista con la muestra real, su sonido offline del mismo motor y la firma de cierre (ámbar). `tools/captura.js`: captura de prueba.
- App de escritorio `ledger-app/` (puente `ledger://api` a mempool.space) y workflow `ledger-app.yml` (release `ledger-app-latest`).

## Pendiente
- Probar en vivo con la app y en la web (desde el entorno de trabajo no se llega a mempool.space).
- Probar ALTA en el PC de sala.
- Texto curatorial y presentación propia de la pieza.
