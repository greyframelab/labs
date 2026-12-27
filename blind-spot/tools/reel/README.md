# Reel de BLIND SPOT (27 dic 2026)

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
- `instrumento.patch`: cambios solo para grabar. La pieza publicada no los lleva.

Necesita Chrome, ffmpeg y Python con playwright, numpy, scipy, soundfile, pyloudnorm y obspy.
