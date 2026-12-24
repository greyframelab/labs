# Grabar un Reel de FALLING APART

Saca vídeo y sonido de la obra sin pantalla ni tarjeta de audio, fotograma a fotograma. Con los mismos números sale siempre lo mismo.

Hace falta: `pip install playwright numpy scipy soundfile pyloudnorm`, Chromium de Playwright y ffmpeg.

1. Desde la raíz del repo: `python3 -m http.server 8123`
2. Escribir `numeros.json`: `ronda` (la primera), `compas` (el número de compás en ese momento, `floor(ms/3000)`) y `rand` (un número público por compás; ocho dan 24 s). `numeros-01.json` son los del Reel de NO ARCHITECT. Se leen de `https://api.drand.sh/<cadena>/public/<ronda>`; comprobar que `sha256(signature)` es igual a `randomness`.
3. `python3 sonido.py numeros.json cuerpo.wav` (enseña también los papeles y planos: conviene elegir una frase que empiece en 0 y acabe en 7)
4. `python3 imagen.py numeros.json fotos` (1080×1920 a 30 fps; unos 2 s por fotograma sin gráfica)
5. `python3 firma.py fotos 720` (720 = fotogramas del cuerpo)
6. `python3 cierre.py cuerpo.wav reel.wav`
7. `ffmpeg -framerate 30 -i fotos/%04d.jpg -i reel.wav -vf "scale=out_color_matrix=bt709:out_range=tv,format=yuv420p" -c:v libx264 -crf 17 -maxrate 18M -bufsize 30M -colorspace bt709 -c:a aac -b:a 256k -shortest -movflags +faststart reel.mp4`

Para otra obra de la serie: `OBRA_URL=http://localhost:8123/<carpeta>/` y un `cierre.py` propio.
