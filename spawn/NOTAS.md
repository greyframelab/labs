# VØID_LOOM · SPAWN — notas y estado (19 dic 2026)

## Versión actual (22 dic 2026): criaturas
Sustituye a los rostros (y antes a torres, red neuronal y células). Lo de abajo sobre suelo, células y mitosis es historia; datos, sonido y app siguen igual.
- **Concepto en la forma**: la envoltura de hilos = salvaguardas. Sin ellas se rompe y aparece el cuerpo.
- `src/sala.js`: una criatura = una malla (cuerpo de 19 placas, 24 patas, 6 mandíbulas) + una nube de líneas. La columna (64 puntos, dos posturas) se calcula en CPU y la GPU dobla malla e hilos. Tres niveles de detalle: protagonista (3.000 hilos), cultivo (máx. 9) y enjambre (máx. 54; `?q=low` 26).
- Ciclo de la copia: se teje la original → recorrido → cabeza → la copia sale hilo a hilo → impacto (9,23 s) → rotura → cabeza libre → se suma al enjambre.
- Si el equipo no llega a ~48 fps, baja calidad sola en tres pasos (medio enjambre, sin bloom, resolución al 75 %).
- `assets/LeePerrySmith.glb` ya no se usa.
- **Por probar**: fluidez en una GPU real y proyección física.

## Concepto
Pieza de museo de suelo. El público camina sobre un cultivo de células de silicio visto desde arriba, como por un microscopio. Cada célula es un modelo de IA real publicado en Hugging Face. Los publicados como sin salvaguardas (nombre con `abliterated`, `uncensored`, `unfiltered`, `jailbreak` o `heretic`) se dividen en violeta, con su nombre real grabado en las dos hijas, y hacen crecer un tumor que avanza hacia el público durante toda la exposición.

## Decisiones tomadas (con Toni)
- Elegida tras CHARGE, EMISSION, CAPTURED y BLACK SUN. Pedía algo nuevo, de futuro, apabullante, cyber (no solo orgánico), de museo, con datos reales y que se entienda.
- Descartado el ovoide ("no deja de ser un huevo"). Dirección de microscopio: células-chip, mitosis con huso, tumor violeta.
- Para llegar a nivel se pasó de un raymarcher casero a three.js en tiempo real; los frames de validación son capturas reales de la app.
- Legibilidad: el nombre va en una zona de marcaje limpia, sin circuito debajo.
- Audio: dark noise / glitch con la ficha "ref - Access to Arasaka" (v3): menos batería, más noise y errores de datos.
- Formato: **suelo** (cámara cenital fija, ortográfica). Contención: negro, poco bloom, violeta solo en el tumor y blanco solo al nacer.
- Para que se entienda: línea de sala en el borde del suelo (ES + EN) y cartela con la frase "sin salvaguardas = se le ha quitado la capacidad de negarse". El Reel va sin texto.
- Acento: violeta (#8A2BFF).

## Cómo funciona
- `src/sala.js` → `spawn.js` (`tools/build.sh`, three.js 0.187.0 dentro). Una sola escena: tejido instanciado (hexágonos con bisel, textura de die generada: pads, memoria, buses, lógica), tumor instanciado con capacidad de crecer, mitosis (dos hijas con el mismo nombre, puente que se estrangula, huso de 15 filamentos), post (GTAO, bloom, glitch, viñeta, grano).
- Datos: `huggingface.co/api/models?sort=createdAt` cada 20 s (en la app, por el puente `spawn://api/models`). Los modelos nuevos se reparten en el tiempo con sus intervalos reales. Si la API no responde dos veces, reproduce la grabación real (`data.js`, 19 dic 2026 08:29–08:38 UTC) y la línea de sala lo dice.
- Mitosis: arranca en el siguiente compás del sonido; ~17 s; al terminar las hijas quedan en el frente (máx. 10 parejas) y el tumor crece según los parámetros del modelo. Estado guardado en `localStorage` (tumor, nombres, recuento): sigue al día siguiente. `?reset=1` para una exposición nueva.
- Sonido: `audio/bed.mp3` (bucle de 8 compases, 104 BPM, pedal en La#) + `birth_0–3`, `glitch_0–5`, `mitosis` (ciclo completo), sincronizados por el reloj de audio. `audio/stems.json`: puerta del pad (el tumor late con ella) y eventos de la mitosis (glitch visual en los mismos instantes).
- Modos: suelo (por defecto) · `?mode=screen` cámara cinematográfica (general, cenital, rasante, visita a los nombres) · `?q=low`.
- Tecla D (personal de sala): DIRECTO / GRABACIÓN, último sondeo, último modelo, mitosis.
- `tools/pelicula/`: película y Reel deterministas (fotogramas con Playwright + mezcla offline). `tools/audio/`: scripts de sonido (usan `voidlib.py` de la skill void-loom-music).
- App `spawn-app/` y workflow `spawn-app.yml` → release `spawn-app-latest`.

## Pendiente
- Probar en directo con internet (desde el entorno de trabajo no se llega a huggingface.co): tecla D tiene que decir DIRECTO.
- Prueba física en suelo: tamaño de los nombres a ~5 m de proyección, sombras del público, negro del proyector.
- Ritmo real de modelos sin salvaguardas por hora.
