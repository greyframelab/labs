# Reel de BLIND SPOT 1.4 (28 dic 2026)

`reel_audio.m4a` es el audio aprobado. Para rehacer el vídeo encima:

```bash
./preparar.sh             # monta site/ (necesita el historial de git)
python3 reel.py 999 2     # fotogramas de prueba en fr/
rm fr/*
python3 reel.py 1 2.4     # render completo, unos 14 min en 2 núcleos
python3 firma.py          # añade la firma del final
ffmpeg -framerate 60 -i fr/%05d.jpg -i reel_audio.m4a -vf scale=out_color_matrix=bt709:out_range=tv \
  -c:v libx264 -preset medium -b:v 20M -maxrate 28M -bufsize 40M -pix_fmt yuv420p \
  -colorspace bt709 -color_primaries bt709 -color_trc bt709 -c:a copy -movflags +faststart -shortest BLIND_SPOT_reel.mp4
```

Para cambiar también el audio: `reel.py 0 1` graba solo el sonido (`a.pcm`) y `close.py` lo mezcla y le añade el cierre (`reel.wav`).

- `perf.js`: la actuación. `SCORE` son los cortes escritos, por compás y voz.
- `reel.py`: la cámara (`KF`), los tartamudeos de imagen (`ST`) y el fundido a negro del silencio (`DM`).
- Color: `cambia()` en `perf.js` lleva el golpe del compás 9 a Fa frigio. Los clips de la onda van fijos (G, y H desde el golpe): A, B y C la queman.
- Las frases de cada voz se fijan al empezar, porque SOLO las cambia mientras arranca. Si existe `old/a_v5.pcm` (la grabación del audio aprobado), `reel.py` compara la toma y para si no coincide.
- Para una toma solo de audio sin microcortes: `reel.py 0 1`, que no dibuja.
- `instrumento.patch`: cambios solo para grabar. La pieza publicada no los lleva.

Necesita Chrome, ffmpeg y Python con playwright, numpy, scipy, soundfile, pyloudnorm y obspy.
