# VØID_LOOM · UNVISITED — notas y estado (4 dic 2026)

## Concepto
Cada segundo, unas máquinas certifican ante otras el nacimiento de cientos de lugares nuevos en internet (Certificate Transparency). Casi ninguno será visitado. La pieza lee esos certificados en directo, elige cuál merece ser mirado (comisario automático), lo levanta como sala y lo mide con un escáner LiDAR. Quien está en la sala es, probablemente, el único visitante que tendrán esas habitaciones.

## Decisiones tomadas
- Nombre en inglés: **UNVISITED** (antes NACIMIENTO).
- Estilo: arquitectura en nube de puntos / escaneo LiDAR (ref. mmnksr) con precisión Ikeda; negro manda, acento **rojo** solo para el impostor.
- Plano favorito de Toni: **SALA** (cámara baja en perspectiva dentro de la sala recién nacida).
- Pieza de museo muy variada en tiempo real: un **director** decide planos según los datos.
- Sin zonas quemadas (tone map que comprime altas luces; control objetivo: menos del 1 % de píxeles por encima del 90 % de brillo).
- Audio: dark ambient tipo **Ikeda + Access to Arasaka + Tineidae**, rítmico (72 bpm), sin delay, sin ruido, sin agudos.

## Dato → forma
- Número de dominios (SAN) → tamaño de sala; más de 25 → nave doble con columnas de datos.
- Comodín (`*.dominio`) → sala-pasillo con pórticos que se repiten.
- Emisor de pago (Sectigo, DigiCert, GlobalSign…) → doble altura y muro cortina.
- Nombre aleatorio (generado por máquina) → sala propia, tono más grave.
- Imitación de marca → IMPOSTOR (rojo; todo lo demás se apaga).
- El nombre del dominio queda grabado en puntos en el suelo de su sala, legible desde la cámara.
- El suelo de todo el edificio es el **REGISTRO**: un libro con todos los certificados que llegan (6 por fila, una fila cada 0,2 s).

## Planos del director
SALA · TRÍPODE · PASILLO · PLANTA · REGISTRO · ESCALA · IMPOSTOR. Corte con micro-glitch; el impostor interrumpe lo que esté pasando; ESCALA no antes de 28 s desde la anterior; profundidad de campo en SALA, TRÍPODE, PASILLO, REGISTRO e IMPOSTOR.

## Hecho
- Pieza en vivo en `unvisited/`: consola (`index.html`) y salida (`salida.html`), con comisario (`comisario.js`), escena (`escena.js`), director (`director.js`), datos (`datos.js`), motor de sonido Web Audio (`motor.js`).
- Datos: CertStream; en la app, si no responde, lectura directa de los registros de Certificate Transparency (lista oficial de Chrome) por el puente `unvisited://ct` (`unvisited-app/ct.js`). Sin red no nace nada. `?simulado` solo para pruebas (la consola lo marca en rojo).
- DESMONTAJE: 150 salas en pie como máximo; las viejas se deshacen en 6 s en orden inverso al escaneo y sus puntos pasan a las nuevas (anillo). El edificio es el mismo en todas las calidades.
- Calidades de la salida: ALTA 7,5 M puntos · MEDIA 4,6 M · BAJA 2,8 M (la vista previa de la consola va siempre en BAJA).
- `pelicula.html` + `tools/rueda.js`: película de validación determinista (flujo simulado) con su audio offline del mismo motor.
- App de escritorio `unvisited-app/` y workflow `unvisited-app.yml` (release `unvisited-app-latest`).

## v3 (4 dic 2026, tarde)
- **GLOSA**: el escáner escribe en el suelo, delante del edificio, una frase hecha con el dato real (`poeta.js`, ES/EN): la hora de nacimiento y "visitas: 0", quién da fe, hasta cuándo es válido ("vacío desde siempre"), cuántos lugares han nacido desde que entraste, cada cuántos milisegundos nace uno, comodines ("habitaciones infinitas… ninguna habitada"), nombres de máquina, certificados de muchos nombres ("para una sola puerta"), salas desmontadas, y el impostor ("imita a PayPal. tiene el mismo candado."). Cada 40–60 s, tras cada impostor y a cada hora en punto.
- Polvo suspendido en cada sala (solo visible cuando el escáner lo alcanza) y onda de cierre en el suelo al terminar cada medición.
- Comisario: detección de impostores por trozos del nombre (evita falsos positivos como `kdh1s7tf2` → DHL) y nombre de la marca imitada.
- Sonido: coro de formantes (Tineidae) que se abre en GLOSA y ESCALA; raíz del drone que se desplaza cada 2 min (Mi, Fa, Re, Mi, Re#); golpe FM oscuro roto en el tercer tiempo y glitch/granos al nacer algunas salas (Access to Arasaka); caída de sub en salas grandes; la glosa suena letra a letra.
- Aberración cromática radial (nada en el centro).

## v4 (4 dic 2026, noche)
- Imagen: hoja de luz del escáner (abanico translúcido hecho de rayos, intenso junto al cabezal); suelo de laca que refleja el edificio, cada vez más tenue con la altura (ALTA y MEDIA); foco que se desplaza en SALA; TRÍPODE con más luz; IMPOSTOR menos negro; aberración cromática mínima.
- Sonido más oscuro (Tineidae, Access to Arasaka, Ryoji Ikeda): drone el doble de presente, nueva capa SOMBRA (clúster grave con segunda menor y tritono que respira en periodos de 30–50 s), coro más presente en todos los planos, nube granular más presente, bajo en pedal (raíz, medio tono arriba y vuelta) muy filtrado, metal fantasma y datos más contenidos. −14 LUFS aprox.

## v5 (4 dic 2026, noche) · sonido hacia Access to Arasaka ("Decryption" como referencia de Toni: atmósfera, percusión rota, motivo y sensación general)
- PAD: acordes menores anchos y lentos (i–VI–iv–v sobre la raíz), sierras desafinadas muy filtradas.
- MOTIVO: línea melódica escasa que sale de la huella del certificado (cada carácter hex, un grado de la escala).
- ROTO: cuerpo seco en el tres, fantasmas y redobles al final de cada cuatro compases; todo por debajo de 1,5 kHz.
- Más oscuro: sala de 6,5 s, datos y tono del escáner una octava abajo, pulso más grave y largo, granos a 1/4 y 1/2 de velocidad, trituración más frecuente, coro y sombra más presentes. −13,3 LUFS, pico −1,9 dB.

## Pendiente
- Probar en vivo con la app (CertStream y el puente CT nunca se han probado desde aquí: el entorno de trabajo no llega a esos servidores).
- Probar ALTA en el PC de sala (fps con 7,5 M de puntos).
- Impostores con punycode: hoy se clasifican como MÁQUINA (falta decodificar).
- Texto curatorial y presentación propia de la pieza.

## Reel 9:16
- `escena.js` reencuadra sola cuando la salida es vertical (alto > ancho): cámaras más abiertas por plano, la glosa se parte en líneas de 12 caracteres y se mira de frente. La versión apaisada no cambia.
- Render: `node tools/rueda.js "http://localhost:8770/unvisited/pelicula.html?w=1080&h=1920&dur=52&calidad=ALTA&pimp=0.0001&seed=36" reel.mp4 30` y después la firma de cierre (`murmullo/tools/firma.html?acento=%23FF1A1A` para la imagen y `tools/firma_audio.py` para el sonido, propio de UNVISITED: dark drones en Mi, golpe del vacío, acorde menor que se abre), con fundido a negro en 51 s.
