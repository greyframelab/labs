# VØID_LOOM · FALLING APART 02 · PANOPTICON
Una prisión circular alrededor de una torre que lo ve todo; en el sitio de la torre hay una cabeza. No se rompe solo el edificio: se rompe el espacio. El cilindro se desenrolla, se tuerce o se vuelve del revés, el cuadro se parte en planos con otra perspectiva de lo mismo, y la mirada se ve como lo que es: pirámides que salen de un punto.

**Pendiente:** medir los fps en un portátil con gráfica integrada (tecla `D`). La obra puede dibujar hasta tres perspectivas a la vez y baja sola la resolución si va justa.

- `index.html` la obra · mismas teclas y parámetros que NO ARCHITECT (`?archivo`, `?auto`, `?alto`, `?t`)
- `tools/materia.py` saca puntos y líneas del edificio y de la cabeza, y empaqueta todo (`python3 tools/materia.py edificios/02`)
- `tools/modelo.py` escribe el edificio pieza a pieza: 3.859 piezas, 438 bloques, 76.872 triángulos. Modelo propio, sin fuentes de terceros
- `partitura.js` decide cada compás: qué anillos giran, qué celdas se abren, a dónde mira la torre, planos, golpes y apagones
- `motor.js` la imagen. Los anillos giran diente a diente y las celdas corren como cajones; la luz nace en la linterna, con dos sombras por haz

- `sonido.js` hierro en directo, raíz Fa: breaks a 160 resonados en hierro, reese con puerta, carraca (un golpe por diente de anillo), arco (celdas), rejas (la torre mira) y un motor que sigue la mirada. La forma del espacio cambia el sonido
- `tools/kit.py` hace los sonidos sueltos · `tools/grabar/` graba vídeo y sonido fotograma a fotograma

## Créditos
Sonidos: bancos de DAEMON y SEVER (Surge XT, VSCO 2 CE, Freesound CC0: autores en `sever/snd/fs/CREDITS.md`) y hierro sintético propio.
Edificio: modelo propio. Cabeza: ICT-FaceKit (USC Institute for Creative Technologies), licencia MIT. Es una cara media, no una persona concreta.

## Avisos
Tiene destellos y cambios bruscos de luz: hay que avisar en la entrada de la sala.

