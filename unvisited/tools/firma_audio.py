# VØID_LOOM · UNVISITED — sonido propio de la firma de cierre del Reel (5,5 s).
# Dark drones en Mi (la raíz de la pieza en ese momento), golpe del vacío con sub que cae,
# acorde menor de sierras desafinadas bajo filtro, descifrado digital grave y cola de dron.
# Uso: python3 firma_audio.py salida.wav   (necesita numpy, scipy, soundfile)
import sys, numpy as np, soundfile as sf
from scipy import signal
SR = 48000; D = 5.5; n = int(SR * D); t = np.arange(n) / SR
rng = np.random.default_rng(1203)
L = np.zeros(n); R = np.zeros(n)
def add(x, pan=0.0, g=1.0):
    a = (pan + 1) * np.pi / 4; L[:len(x)] += x[:n] * np.cos(a) * g; R[:len(x)] += x[:n] * np.sin(a) * g
def env(t0, a, d, end=None):
    x = t - t0; e = np.where(x < 0, 0, np.where(x < a, x / max(a, 1e-4), np.exp(-(x - a) / d)))
    if end: e *= np.clip((end - t) / 0.8, 0, 1)
    return e
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2)); return signal.lfilter(b, a, x)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x)
def saw(f, det=0.0, ph=0.0):
    p = np.cumsum(np.broadcast_to(f, t.shape) * (1 + det)) / SR + ph
    return 2 * (p % 1) - 1
E1 = 41.2
# 1 · los siete hilos caen (0–0,7 s): siete sierras graves que se deslizan hacia abajo, filtradas
for k in range(7):
    t0 = 0.02 + k * 0.07; f0 = E1 * 4 * 2 ** (-k / 12); f = np.where(t < t0, f0, f0 * 2 ** (-np.clip(t - t0, 0, .8) * 0.6))
    add(lp(saw(f, rng.uniform(-.004, .004)), 520) * env(t0, .03, .32) * .05, (k - 3) / 4)
# swell invertido hacia el vacío
sw = lp(saw(E1 * 2) + saw(E1 * 2, .007), 900) * np.clip(t / .75, 0, 1) ** 3 * (t < .75)
add(sw * .12)
# 2 · el vacío se abre (0,75 s): sub que cae + golpe metálico grave saturado + stutter roto
ph = 2 * np.pi * np.cumsum(np.where(t >= .75, E1 * 1.5 * np.exp(-np.clip(t - .75, 0, None) * 3) + 30, 0)) / SR
add(np.sin(ph) * env(.75, .006, .9) * .9)
x = t - .75; mod = 2.7 * np.exp(-np.clip(x, 0, None) * 9) * np.sin(2 * np.pi * 61.7 * t)
hit = np.tanh(3 * np.sin(2 * np.pi * 87.3 * t + mod) * env(.75, .002, .28)); hit = lp(hit, 2600)
add(hit * .35, -.1); add(hit * .3, .12)
for j, tj in enumerate([.75 + .104 * 1.5, .75 + .104 * 1.75, .75 + .104 * 1.875]):   # stutter a 1/32 de 72 bpm
    i0, i1 = int(.75 * SR), int(.80 * SR); seg = hit[i0:i1] * np.hanning(i1 - i0) ** .3 * (0.55 - .15 * j)
    k0 = int(tj * SR); add(np.pad(seg, (k0, max(0, n - k0 - len(seg))))[:n] * .5, (-1) ** j * .4)
# 3 · el hilo rojo (1,05 s): acorde menor de sierras desafinadas, filtro que se abre y se cierra (melancolía Arasaka)
cut = 220 + 1500 * np.clip((t - 1.05) / .8, 0, 1) * np.exp(-np.clip(t - 1.9, 0, None) * .55)
for m, g in [(0, .5), (3, .3), (7, .32), (14, .18), (10, .14)]:
    f = E1 * 4 * 2 ** (m / 12)
    v = saw(f, -.0035) + saw(f, .0041, .3) + .6 * saw(f / 2, .0012, .6)
    blk = 256; y = np.zeros(n); zi = None; b0 = None                       # filtro que barre por bloques
    for i in range(0, n, blk):
        b, a = signal.butter(2, min(.45, cut[i] / (SR / 2)))
        if zi is None: zi = signal.lfilter_zi(b, a) * 0
        y[i:i + blk], zi = signal.lfilter(b, a, v[i:i + blk], zi=zi)
    add(y * env(1.05, .5, 9, end=5.45) * g * .22, rng.uniform(-.5, .5))
# 4 · descifrado (1,5–2,6 s): ráfagas digitales graves en rejilla de semicorcheas que se desordena
step = 60 / 72 / 4
for i in range(14):
    if rng.random() < .3: continue
    tk = 1.5 + i * step / 2 + rng.normal(0, .004); f = rng.choice([650, 820, 980, 1240])
    c = np.sign(np.sin(2 * np.pi * f * t)) * env(tk, .0008, .009); c = lp(hp(c, 300), 2600)
    add(c * .07 * (1 - i / 20), rng.uniform(-.7, .7))
# 5 · lema y créditos (2,6 / 3,0 s): dos golpes sordos, el segundo más lejos
for tk, g in [(2.6, .5), (3.0, .3)]:
    f = 58 * (1 + .6 * np.exp(-np.clip(t - tk, 0, None) * 30))
    add(np.tanh(2 * np.sin(2 * np.pi * np.cumsum(f * (t >= tk)) / SR)) * env(tk, .003, .2) * g)
# 6 · dron oscuro: Mi grave con batido y armónicos que se apagan con la firma
dr = sum(np.sin(2 * np.pi * E1 * h * (1 + .0018 * s) * t) / h for h in (1, 2, 3) for s in (-1, 1))
dr = lp(dr, 260) * np.clip((t - .75) / 1.2, 0, 1) * np.clip((D - t) / 1.6, 0, 1)
add(dr * .11, -.2); add(lp(saw(E1 * 2, .003), 220) * np.clip((t - .75) / 1.2, 0, 1) * np.clip((D - t) / 1.6, 0, 1) * .05, .2)
# sala oscura grande (convolución), sin delay
irn = int(SR * 4.5); ir = np.stack([lp(rng.standard_normal(irn) * np.exp(-np.arange(irn) / SR * 1.5), 1500) for _ in range(2)])
ir[:, :int(.025 * SR)] = 0; ir /= np.sqrt((ir ** 2).sum(1, keepdims=True))
dry = np.stack([L, R]); wet = np.stack([signal.oaconvolve(hp(dry[c], 140), ir[c])[:n] for c in range(2)])
out = (dry + .45 * wet).T; out[-int(.3 * SR):] *= np.linspace(1, 0, int(.3 * SR))[:, None]
out /= np.abs(out).max() / .8
sf.write(sys.argv[1], out.astype(np.float32), SR, subtype='PCM_24'); print('firma UNVISITED ok')
