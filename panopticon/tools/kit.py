# Sonidos sueltos de PANOPTICON: hierro. python3 tools/kit.py -> audio/golpes.flac, audio/aire.flac, audio/kit.json
# Material real: bancos de DAEMON y SEVER (Surge XT, VSCO 2 CE, Freesound CC0), pasado por hierro modal propio. Raiz: Fa (43,65 Hz)
import os, json, numpy as np, soundfile as sf
from scipy import signal
AQ = os.path.dirname(os.path.abspath(__file__)); BK = AQ + '/../../daemon/bank/'; FS_ = AQ + '/../../sever/snd/fs/'; OUT = AQ + '/../audio/'; SR = 48000; F0 = 43.654; rg = np.random.default_rng(6752728)
flt = lambda x, f, t, n=4: signal.sosfiltfilt(signal.butter(n // 2, f, t, fs=SR, output='sos'), x, axis=0); lp = lambda x, f: flt(x, f, 'low'); hp = lambda x, f: flt(x, f, 'high'); T = lambda d: np.arange(int(d * SR)) / SR
def banco(n, d, r=1., off=0.):
    for e in ('.wav', '.mp3'):
        if os.path.exists(BK + n + e): x, s = sf.read(BK + n + e, always_2d=True); break
    x = np.repeat(x, 2, 1)[:, :2] if x.shape[1] == 1 else x[:, :2]; m = np.abs(x).max(1); a = max(0, int(np.argmax(m > .06 * m.max())) - 40) + int(off * s); q = a + np.arange(int(d * SR)) * r * s / SR; q = q[q < len(x) - 1]
    y = np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1); y /= np.abs(y).max() + 1e-9; f = min(len(y) // 3, int(.2 * d * SR)); y[-f:] *= np.linspace(1, 0, f)[:, None] ** 2; return y
def suma(*L): n = max(len(x) for x, _ in L); o = np.zeros((n, 2)); [o.__setitem__(slice(0, len(x)), o[:len(x)] + (x if x.ndim > 1 else x[:, None]) * g) for x, g in L]; return o
# hierro: modos de barra libre (1 : 2,76 : 5,40 : 8,93) con pares batiendo, mas un cuerpo. Oscuro: los agudos mueren antes
def hierro(f, d, br=1., cuerpo=.5):
    t = T(d); y = np.zeros((len(t), 2))
    for i, (r, a) in enumerate(((1, 1), (2.756, .62), (5.404, .34), (8.933, .15), (1.52, .3), (3.9, .22))):
        for c in (0, 1): fr = f * r * (1 + rg.normal(0, .0016)); y[:, c] += a * np.sin(2 * np.pi * fr * t + rg.uniform(0, 6)) * np.exp(-t * (4.2 / d + fr / 420 / br)) if fr < 5200 else 0
    c = np.sin(2 * np.pi * (f * .5 * t + f * .02 * (1 - np.exp(-t / .012)))) * np.exp(-t / .05) * cuerpo; y += c[:, None]; y *= np.minimum(1, t / .0006)[:, None] * np.minimum(1, (len(t) - np.arange(len(t))) / 400)[:, None]; return y / np.abs(y).max()
sat = lambda x, k: np.tanh(x * k) / np.tanh(k); G = {}; S = []; pos = 0
def add(g, x, v=1., **m):
    global pos; x = np.asarray(x, np.float32) * v; x[-96:] *= np.linspace(1, 0, 96)[:, None]; G.setdefault(g, []).append(dict(o=round(pos / SR, 6), d=round(len(x) / SR, 6), **m)); S.extend([x, np.zeros((1440, 2), np.float32)]); pos += len(x) + 1440
ESC = [0, 1, 3, 5, 7, 8, 10]                                                   # Fa frigio
conv = lambda x, h: np.stack([signal.fftconvolve(x[:, c], h[:, c % h.shape[1]]) for c in (0, 1)], 1)
norm = lambda x, v=1.: x / (np.abs(x).max() + 1e-9) * v
rms = lambda x: np.sqrt((x ** 2).mean() + 1e-12)
def crudo(p): x, s = sf.read(p, always_2d=True); x = np.repeat(x, 2, 1)[:, :2] if x.shape[1] == 1 else x[:, :2]; return x if s == SR else signal.resample_poly(x, SR, s, axis=0)
def rate(x, r): q = np.arange(0, len(x) - 1, r); return np.stack([np.interp(q, np.arange(len(x)), x[:, c]) for c in (0, 1)], 1)
def comp(x, th=.25, k=.35, a=.003, r=.09):                                     # compresor paralelo: cuerpo sin perder el ataque
    e = np.abs(x).max(1); ca, cr = np.exp(-1 / (a * SR / 32)), np.exp(-1 / (r * SR / 32)); n = len(e) // 32 + 1; m = np.array([e[i * 32:(i + 1) * 32].max(initial=0) for i in range(n)]); g = np.zeros(n); v = 0
    for i in range(n): v = max(m[i], v * cr + m[i] * (1 - cr)) if m[i] < v else v * ca + m[i] * (1 - ca); g[i] = (max(v, th) / th) ** (k - 1)
    return x + np.tanh(x * np.repeat(g, 32)[:len(x), None] * 2.2) * .7
def sub(tail, v, gl=0, f=F0): t = T(min(2.6, tail * 4)); fr = f * (1 + 3.2 * np.exp(-t / .016)) * 2 ** (gl / 12 * np.minimum(1, t / 1.1)); p = 2 * np.pi * np.cumsum(fr) / SR; x = np.tanh(2.2 * (np.sin(p) + .5 * np.sin(2 * p) + .34 * np.sin(3 * p) + .16 * np.sin(5 * p)) * np.exp(-t / tail) * (1 - np.exp(-t / .0006))) * v; return hp(np.stack([x, x], 1), 32)
# ---- bateria
KS = ['k_tight', 'k_fm', 'k_punch', 'k_drk']; KS = [k for k in KS if os.path.exists(BK + k + '.wav') or os.path.exists(BK + k + '.mp3')]
for i, r in enumerate((1, .94, 1.05, .9)): x = suma((banco('k_tight', .24, r * .95), .75), (hp(banco(KS[i % len(KS)], .2, r), 120), .45), (sub(.13, 1), .75), (hp(banco('mic1', .012, .8), 900), .3)); add('bombo', norm(lp(comp(sat(x, 1.6)), 7000)), .86)
for i, (n, r) in enumerate((('sn10', .8), ('s_fmlo', .85), ('sn11', .74), ('s_gate', .8))): b = banco(n, .2, r); x = suma((b, .8), (conv(b[:4000], hierro(F0 * [5.34, 4, 6, 4.76][i], .45, 1.2, .2))[:int(.42 * SR)], .035 / rms(b)), (hierro(F0 * 4, .16, .6, 1), .5), (banco('mt6', .12, .9), .35)); add('seco', norm(lp(comp(sat(norm(x), 1.8)), 6500)), .8)
for i in range(7):
    for r in (1, 1.03): add('diente', norm(lp(suma((hierro(F0 * 2 ** (ESC[i] / 12) * 6, .10, .5, .7), .8), (banco('mic1', .02, .75 * r), .5), (banco('h_fmlo', .03, .7 * r), .4)), 5200)), .5, k=i)
for i in range(8): x = suma((np.concatenate([hierro(F0 * [4, 4.76, 5.34, 6, 3.56, 7.1, 8, 4.5][i], .05, .8), np.zeros((int(.011 * SR), 2)), hierro(F0 * [3, 3.56, 4, 4.5, 2.67, 5.3, 6, 2.38][i], .34, 1.2, .9)]), .7), (banco(['mt0', 'mt1', 'mt2', 'metal1', 'mt3', 'metal4', 'mt4', 'mt5'][i], .22, .55 + .04 * i), .75), (banco('mt6', .16, .7 + .05 * i), .5)); add('cerrojo', norm(lp(comp(sat(norm(x), 1.4)), 4800)), .74)
# ---- breaks reales a 160 (doble de 80) y su sombra de hierro: el mismo break sonando dentro de los barrotes
IB = {x['id']: x for x in json.load(open(FS_ + 'bank.json'))}; HR = sum(np.pad(hierro(F0 * f, .55, 1.6, 0), ((0, 0), (0, 0))) * g for f, g in ((3, 1), (4, .8), (4.76, .7), (7.12, .4)))
for n in ('fs697847', 'fs162679', 'fs615771', 'fs846944'):
    m = IB[n]; x = rate(crudo(FS_ + n + '.mp3'), 160 / m['bpm']); N = int(6 * SR); x = np.resize(np.concatenate([x[:int(m['bars'] * 1.5 * SR)]] * 4), (N, 2)) if False else np.concatenate([x[:int(min(4, m['bars']) * 1.5 * SR)]] * 4)[:N]
    x = norm(hp(lp(x, 7000), 95)); y = norm(comp(sat(x, 2.4), .16, .3)); add('brk', y, .8); w = conv(x, HR)[:N]; w = norm(comp(norm(lp(hp(w, 130), 3400)), .12, .3)) * .8 + y * .22; add('fer', norm(w), .8)
# ---- tono: reese y FM de Surge, a Fa (raiz 44 bajada tres semitonos)
def tono(p, d, r=2 ** (-3 / 12), off=0.): x = rate(crudo(BK + p + '.mp3'), r); a = int(off * SR); return x[a:a + int(d * SR)]
for p, f, g in (('bass12_44', 900, 1), ('bass9_44', 1500, .9), ('bass2_44', 1100, 1), ('bass4_44', 900, .9)): x = tono(p, 3.0, off=.02); x = np.stack([x.mean(1)] * 2, 1) * .55 + x * .45; add('reese', norm(comp(sat(norm(hp(lp(x, f), 42)), 1.8), .2, .4)), .74)
for i, n in enumerate((0, 1, 3, 7, 10, 12, -2)): t = T(.42); f = F0 * 2 * 2 ** (n / 12); p = 2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t / .014))) / SR; x = np.sin(p + (.5 + 3.6 * np.exp(-t / .06)) * np.sin(p) + 1.1 * np.exp(-t / .025) * np.sin(p * 2.76)) * np.exp(-t / .16) * np.minimum(1, t / .0015) * np.minimum(1, (len(t) - np.arange(len(t))) / 900); add('bajo', norm(sat(lp(np.stack([x, x], 1), 2400), 1.7)), .66, n=n)
for a in ((.2, .8, 0), (.42, .8, 0), (.42, .8, -2), (1.1, .9, 0), (1.1, .9, -5), (1.0, .9, -1)): add('sub', sub(*a), t=a[0])
# ---- grandes: porton, metales, subidas
for i in range(4): x = suma((hierro(F0 * [1, 1.5, 1.335, .89][i] * 2, 3., 2.6, 1.2), .5), (lp(banco('mt6', 1.2, .5), 1800), .7), (hp(lp(banco(['imp1', 'imp3', 'imp6', 'imp2'][i], 2.8, .8), 2400), 45), .75), (lp(banco(['metal0', 'metal3', 'gong0', 'metal5'][i], 2.2, .4), 2200), .45)); add('porton', norm(lp(comp(sat(norm(x), 1.7)), 3800)), .85)
for p, k in (('braam0_44', 1), ('braam3_44', 1), ('braam2_44', .5)): x = tono(p, 2.9, 2 ** (-3 / 12) * k); add('braam', norm(lp(hp(sat(norm(x), 1.5), 55), 640)), .7)
for p, r in (('rsr0', .8), ('rsr3', .7), ('rsr2', .55)): x = lp(crudo(BK + p + '.mp3'), 4200); x = rate(x, r); x = x[-int(1.5 * SR):] if len(x) > 1.5 * SR else np.pad(x, ((int(1.5 * SR) - len(x), 0), (0, 0))); x = x * (np.linspace(0, 1, len(x)) ** 2.2)[:, None]; add('sube', norm(x), .5)
for i in range(14): add('reja', lp(hierro(F0 * 2 ** ((ESC[i % 7] + 12 * (i // 7)) / 12) * 4, 1.7 - .05 * i, 2.4, .1), 3400), .42, i=i)
for i, n in enumerate((0, 3, 7, 10, 12, 1)):                                    # hierro frotado con arco: las celdas al salir
    d = 1.7; t = T(d); y = np.zeros((len(t), 2)); f = F0 * 4 * 2 ** (n / 12)
    for c in (0, 1):
        for h, g in ((1, 1), (2.756, .5), (1.503, .5), (5.404, .2), (2.003, .35)): vb = 1 + .004 * np.sin(2 * np.pi * (4.7 + c * .3) * t + h); p = 2 * np.pi * np.cumsum(f * h * vb * (1 + rg.normal(0, .0015)) * (1 - .035 * np.exp(-t / .12))) / SR; y[:, c] += g * np.sin(p + rg.uniform(0, 6)) * (1 + .4 * np.sin(2 * np.pi * (6.1 + h) * t + c)) * np.exp(-((t - .55 - .06 * h) / (.5 / h ** .25)) ** 2)
    add('arco', norm(lp(sat(norm(y), 1.6), 3000)), .5)
def ir(d, da, pre, s): q = np.random.default_rng(s); n = int(d * SR); t = np.arange(n) / SR; x = q.standard_normal((n, 2)) * np.exp(-t * 6.9 / d)[:, None]; e = lp(x, da); m = lp(x, da * .35); w = np.exp(-t / (d * .18))[:, None]; y = hp(e * w + m * (1 - w), 120); y = np.concatenate([np.zeros((int(pre * SR), 2)), y]); return y / np.sqrt((y ** 2).sum(0)).max()
def tubo(d, s):                                                                 # sala de chapa: reflejos tempranos + modos de un cilindro de 40 m
    y = ir(d, 2600, .009, s); q = np.random.default_rng(s + 1); t = np.arange(len(y)) / SR
    for k in range(1, 26): f = 34.3 * np.sqrt(k * 3.7 + q.uniform(0, 2)); y += (.0035 * np.exp(-t * (2.2 + f / 260)) * 1.)[:, None] * np.stack([np.sin(2 * np.pi * f * t + q.uniform(0, 6)), np.sin(2 * np.pi * f * 1.001 * t + q.uniform(0, 6))], 1)
    for _ in range(18): i = int(q.uniform(.006, .11) * SR); y[i, q.integers(0, 2)] += q.uniform(.03, .16) * q.choice([-1, 1])
    return y / np.sqrt((y ** 2).sum(0)).max()
add('irl', tubo(4.6, 11)); add('irs', ir(.55, 3400, .004, 12))
x = np.concatenate(S); pk = float(np.abs(x).max() / .98); G['pico'] = pk; os.makedirs(OUT, exist_ok=True); sf.write(OUT + 'golpes.flac', x / pk, SR, subtype='PCM_16'); print('golpes', round(len(x) / SR, 1), 's', {k: len(v) for k, v in G.items() if isinstance(v, list)})
# ---- aire: acordes reales en Fa, coro, cuerdas y drones resonados en Fa. A 12 kHz
A = []; pos = 0; G['aire'] = {}; AS = 12000
def aire(n, x, v, f=3600):
    global pos; x = hp(lp(x, f), 48); x = x / rms(x) * v; y = signal.resample_poly(x, 1, 4, axis=0).astype(np.float32); G['aire'][n] = dict(o=round(pos / AS, 6), d=round(len(y) / AS, 6)); A.extend([y, np.zeros((600, 2), np.float32)]); pos += len(y) + 600
def bucle(x, d, X=2.):                                                          # alarga con fundidos largos
    n, k = int(d * SR), int(X * SR); x = x[:len(x) - int(.1 * SR)]; k = min(k, len(x) // 3); o = np.zeros((n + len(x), 2)); w = np.ones(len(x)); w[:k] = np.sin(np.linspace(0, np.pi / 2, k)); w[-k:] = np.cos(np.linspace(0, np.pi / 2, k)); p = 0
    while p < n: o[p:p + len(x)] += x * w[:, None]; p += len(x) - k
    return o[k:n]
R3 = 2 ** (-3 / 12); P = lambda p, r=R3: rate(crudo(BK + p + '.mp3'), r)
aire('coro', bucle(P('pad1m_44') * 1., 14) + .5 * bucle(P('pad1m_44', R3 / 2), 14), .12, 2600)
aire('pulmon', bucle(P('pad5sus_44'), 14) + .6 * bucle(P('strm_44', R3 / 2), 14), .12, 2000)
aire('cuerda', bucle(P('strm_44'), 14) + .7 * bucle(P('trem_44', R3 / 2), 14), .11, 2400)
aire('oscuro', bucle(P('strb2_44'), 14) + .6 * bucle(P('pad7b2_38', 2 ** (3 / 12)), 14), .11, 1900)
def resona(x):                                                                  # afina un drone de ruido: peine de resonadores en Fa
    o = np.zeros_like(x)
    for h, g in ((1, 1), (2, .9), (3, .6), (4, .5), (4.76, .4), (6, .35), (8, .25), (9.5, .2), (12, .14)): b = signal.iirpeak(F0 * h, 14, fs=SR); o += signal.lfilter(*b, x, axis=0) * g
    return o / rms(o) * .8 + lp(x, 1200) / rms(x) * .28
aire('nave', bucle(resona(crudo(FS_ + 'fs826597.mp3')), 20), .13, 1600); aire('chapa', bucle(resona(crudo(FS_ + 'fs841168.mp3')), 20), .11, 2600); aire('abismo', bucle(resona(crudo(FS_ + 'fs546356.mp3')), 20), .12, 1500)
t = T(16)
def motor(c): p = 2 * np.pi * F0 * 2 * t + 1.6 * np.sin(2 * np.pi * .31 * t + c); a = .55 + .45 * np.clip(np.cos(2 * np.pi * 5.33333 * t), 0, 1) ** 2; return np.tanh(1.6 * (np.sin(p) + .6 * np.sin(p * 1.5015 + c) + .5 * np.sin(p * 2.0009 + 1.5 * np.sin(p * .5)) + .3 * np.sin(p * 3.17 + c))) * a
aire('motor', np.stack([motor(0), motor(1)], 1), .12, 1500)
y = np.concatenate(A); pa = float(np.abs(y).max() / .98); G['picoAire'] = pa; sf.write(OUT + 'aire.flac', y / pa, AS, subtype='PCM_16'); G['nivel'] = .6
with open(OUT + 'kit.json', 'w') as f: json.dump(G, f, separators=(',', ':'))
print('aire', round(len(y) / AS, 1), 's')
