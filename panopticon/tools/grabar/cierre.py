# python3 cierre.py cuerpo.wav reel.wav [compases]  -> anade el sonido de la firma (5,5 s) y masteriza a -14 LUFS
# El cierre de PANOPTICON: siete anillos echan el cerrojo, cada vez mas juntos; se cierra el porton; la sala se queda sonando en Fa y un ultimo pestillo.
import sys, os, json, numpy as np, soundfile as sf, pyloudnorm as pl
from scipy.signal import butter, sosfiltfilt, fftconvolve, resample_poly
AU = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../audio/'); K = json.load(open(AU + 'kit.json')); G, SR = sf.read(AU + 'golpes.flac'); G = G * K['pico']
x, sr = sf.read(sys.argv[1]); assert sr == SR; F = (int(sys.argv[3]) if len(sys.argv) > 3 else int(round((len(x) / SR - 1.6) / 3))) * 3 * SR; N = F + int(5.5 * SR); o = np.zeros((N, 2)); L = min(len(x), F); o[:L] = x[:L]; o[F - 480:F] *= np.linspace(1, 0, 480)[:, None]
c = np.zeros((N - F, 2)); wet = np.zeros_like(c); lp = lambda y, f: sosfiltfilt(butter(3, f, fs=SR, output='sos'), y, axis=0)
def pon(n, i, t, g=1., pan=0., r=1., w=.2):
    e = K[n][i]; a = int(e['o'] * SR); y = G[a:a + int(e['d'] * SR)]; q = np.arange(0, len(y) - 1, r); y = np.stack([np.interp(q, np.arange(len(y)), y[:, k]) for k in (0, 1)], 1) * g * np.array([np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)]) * 1.41
    s = int(t * SR); y = y[:max(0, len(c) - s)]; c[s:s + len(y)] += y; wet[s:s + len(y)] += y * w
ts = .98 * (1 - (1 - np.arange(7) / 7) ** 1.55)                                      # un cerrojo por anillo, del ancho al estrecho
for k, t in enumerate(ts):
    p = (-1) ** k * (.85 - .12 * k); pon('cerrojo', k, .03 + t, .95 + .06 * k, p, 1.26 - .05 * k, .25)
    if k: [pon('diente', k * 2 + j % 2, .03 + t + (j - 3) * .022, .36 + .06 * j, p, 1, .1) for j in range(3)]
pon('porton', 0, 1.08, 1.0, 0, .89, .5); pon('sub', 3, 1.08, 1.0, 0, 1, 0); pon('bombo', 0, 1.08, .8, 0, 1, .1); pon('braam', 0, 1.09, .34, 0, 1, .3)
for i, (n, p) in enumerate(((0, -.7), (4, .7), (7, -.3), (9, .4), (11, 0))): pon('reja', n, 1.34 + i * .075, .42, p, 1, .8)     # las rejas quedan vibrando
pon('arco', 0, 1.5, .34, -.4, .5, .6); pon('arco', 2, 1.9, .26, .4, .5, .6)
pon('cerrojo', 0, 4.02, .5, .1, 1.5, .5); pon('diente', 0, 3.96, .3, .1, 1, .3)            # el ultimo pestillo
e = K['irl'][0]; a = int(e['o'] * SR); ir = G[a:a + int(e['d'] * SR)]; w = np.stack([fftconvolve(wet[:, k], ir[:, k])[:len(wet)] for k in (0, 1)], 1); c = lp(c + .55 * w, 5600); c *= np.interp(np.arange(len(c)) / SR, [0, 4.7, 5.45], [1, 1, 0])[:, None]; c *= .78 / np.abs(c).max(); o[F:] += c
m = pl.Meter(SR); tp = lambda z: 20 * np.log10(np.abs(resample_poly(z, 4, 1, axis=0)).max()); o *= 10 ** ((-14 - m.integrated_loudness(o)) / 20); T = tp(o)
if T > -1: o *= 10 ** ((-1 - T) / 20)
print('LUFS', round(m.integrated_loudness(o), 1), 'TP', round(tp(o), 2), 'cierre', round(m.integrated_loudness(o[F:]), 1), len(o) / SR); sf.write(sys.argv[2], o, SR, subtype='PCM_24')
