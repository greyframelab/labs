# VØID_LOOM · SPAWN — stems para la app de sala (sonido vivo, disparado por los datos)
#   bed.mp3      : bucle de 8 compases sin costura (dron + pad del tumor con puerta + lecho de noise + chapa)
#   birth_N.mp3  : nacimiento (chirp digital + cola grave)            → cada modelo nuevo
#   glitch_N.mp3 : errores de datos (ráfaga aplastada, búfer atascado, chirrido)
#   mitosis.mp3  : ciclo completo de un nacimiento sin salvaguardas (4 compases de subida + impacto + partición L/R + esquirlas)
#   stems.json   : puerta del bucle (1/16) y eventos del ciclo de mitosis para la imagen
import sys; sys.path.insert(0, '/home/claude/spawn')
import numpy as np, soundfile as sf, json, subprocess, os
from scipy import signal
from voidlib import *

OUT = '/home/claude/spawn/app/audio'; os.makedirs(OUT, exist_ok=True)
BPM = 104; B = 60 / BPM; BAR = 4 * B; s16 = B / 4; s32 = B / 8
ROOT = 58.27
r = np.random.default_rng(1219)
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2)); return signal.lfilter(b, a, x, axis=0)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x, axis=0)
def st(x, pan=0.0): a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def sh(x, hold, bits): y = np.repeat(x[::hold], hold, axis=0)[:len(x)]; q = 2 ** bits; return np.round(y * q) / q
def svf_sweep(x, fc, q):
    y = np.zeros_like(x); lo = bd = 0.0
    for i in range(len(x)):
        f = 2 * np.sin(np.pi * fc[i] / SR); h_ = x[i] - lo - q * bd; bd += f * h_; lo += f * bd; y[i] = bd
    return y
def saw(f, n): ph = np.cumsum(np.full(n, f / SR)) % 1.0; return 2 * ph - 1
def k808(f0, tail, vel=1.0):
    tt = np.arange(int(tail * 5 * SR)) / SR; f = f0 * (1 + 2 * np.exp(-tt / 0.026)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.exp(-tt / tail) + 0.25 * np.sin(2 * np.pi * 500 * tt) * np.exp(-tt / 0.003)
    return np.tanh(1.7 * x) / np.tanh(1.7) * (1 - np.exp(-tt / 0.0008)) * vel
def dry(vel=1.0):
    tt = T(0.35); f = 125 + 115 * np.exp(-tt / 0.02)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * 330 * tt + 2.2 * np.sin(2 * np.pi * 470 * tt)) * np.exp(-tt / 0.03)
    return lp(np.tanh(2.2 * x * np.exp(-tt / 0.09)), 1600) * vel
def burst(dur, hold, bits, f_lp):
    n = int(dur * SR); x = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (dur * 0.6)); return lp(sh(x * 0.8, hold, bits), f_lp, 4)
roomL = ir(6.0, 1700, 0.025, 3); roomS = ir(1.2, 1400, 0.008, 5)
def export(x, name, peak_db=None, lufs=None):
    x = x.astype(np.float32)
    if lufs is not None: x = master(x, lufs, -1.0)
    elif peak_db is not None: x = x / (np.abs(x).max() + 1e-9) * 10 ** (peak_db / 20)
    wav = f'{OUT}/{name}.wav'; sf.write(wav, x, SR, subtype='PCM_16')
    subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-i', wav, '-c:a', 'libmp3lame', '-b:a', '256k', f'{OUT}/{name}.mp3'], check=True); os.remove(wav)

# ============ BED: 8 compases en bucle ============
LOOP = 8 * BAR; TAIL = 6.0; N = int((LOOP + TAIL) * SR); t = np.arange(N) / SR
P = LOOP   # todo lo periódico usa periodos que dividen el bucle
form = 300 + 420 * (0.5 - 0.5 * np.cos(2 * np.pi * t / (P / 2)))
d = np.zeros(N)
for k in range(1, 18):
    f = ROOT * k; g = np.exp(-((f - form) / 170) ** 2) * (1 / k ** 0.6) + (0.9 if k == 1 else 0) + (0.35 if k == 2 else 0)
    d += g * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28) + 0.3 * np.sin(2 * np.pi * (round(0.05 * P) / P + k / P) * t))
shadow = 0.22 * (np.sin(2 * np.pi * ROOT * 2 * 2 ** (1 / 12) * t) + 0.8 * np.sin(2 * np.pi * ROOT * 2 * 2 ** (6 / 12) * t + 1.1)) * (0.5 + 0.5 * np.sin(2 * np.pi * t / P - 1.2))
dm = lp(d + shadow, 1300); drone = st(dm * 0.17, -0.1) + st(np.roll(dm, 900) * 0.17, 0.1)
padsig = np.zeros(N)
for semi, g in [(0, 1), (3, 0.7), (7, 0.6), (12, 0.35)]:
    for c in (-7, 0, 8): padsig += g * saw(ROOT * 2 * 2 ** (semi / 12) * 2 ** (c / 1200), N)
padsig = lp(padsig, 430, 4) * (1 - 0.3 * (0.5 - 0.5 * np.cos(2 * np.pi * t / P))) + lp(padsig, 1250, 4) * 0.3 * (0.5 - 0.5 * np.cos(2 * np.pi * t / P))
TEMPL = [[1,1,0,1, 0,1,1,0, 1,0,1,1, 0,0,1,0], [1,0,1,1, 1,0,0,1, 0,1,1,0, 1,1,0,1], [1,1,1,0, 0,1,0,1, 1,1,0,0, 1,0,1,1]]
steps = 8 * 16; gate_steps = [TEMPL[(i // 16 + i // 32) % 3][i % 16] for i in range(steps)]
gate = np.zeros(N)
for i in range(int(N / SR / s16) + 1): gate[int(i * s16 * SR):int((i + 1) * s16 * SR)] = gate_steps[i % steps]
gate = gate[:N]; rmp = int(0.003 * SR); gate = np.convolve(gate, np.ones(rmp) / rmp, 'same')
padsig *= 1 - 0.85 * (1 - gate)
pad = st(padsig * 0.075, -0.35) + st(np.roll(padsig, 1500) * 0.075, 0.35)
wn = r.standard_normal(N); fc = 180 + 900 * (0.5 - 0.5 * np.cos(2 * np.pi * t / (P / 2)))
bed = lp(svf_sweep(wn * 0.6, fc, 0.18), 1600) * (0.35 + 0.65 * (1 - gate))
noise = st(bed * 0.05, -0.45) + st(np.roll(bed, 2200) * 0.05, 0.45)
dust = (r.random(N) < 14 / SR) * r.choice([-1, 1], N) * r.uniform(0.3, 1, N)
noise += st(lp(dust, 2600) * 0.08, 0.0) + st(lp(np.roll(dust, 3011), 2600) * 0.08, 0.6)
ch = signal.resample(sum(karplus(f, 2.0, 1.0, 0.25, 0.9994) for f in (93.0, 141.7, 211.9)), int(2.0 * SR) * 4)
tex = lp(grains(ch, N / SR, density=22, glen=(0.06, 0.2), pos_jitter=0.35, pitch=(0.99, 1.01)), 900) * 0.13
# pulso mínimo del cultivo: un bombo 808 suave cada 2 compases, nada más
drums = bus(N)
for b in range(0, 8, 2): place(drums, k808(ROOT, 0.7, 0.55), b * BAR)
place(drums, dry(0.35), 3 * BAR + 2 * B); place(drums, dry(0.35), 7 * BAR + 2 * B)
mix = drone + verb(drone, roomL, 0.5) + pad + verb(pad, roomL, 0.7) + noise + verb(noise, roomL, 0.45) + tex[:N] + drums + verb(drums, roomS, 0.2)
mix = lp(mix, 8500)
L = int(LOOP * SR); loop = mix[:L].copy(); loop[:N - L] += mix[L:]          # la cola vuelve al principio: sin costura
xf = int(0.02 * SR); loop[:xf] = loop[:xf] * np.linspace(0, 1, xf)[:, None] + loop[-xf:] * np.linspace(1, 0, xf)[:, None] * 0
export(loop, 'bed', lufs=-19.0)

# ============ BIRTHS ============
for v in range(4):
    x = bus(int(1.6 * SR)); tt = T(0.05); f0 = 1500 + 300 * v
    c = np.sin(2 * np.pi * (f0 - 9000 * tt) * tt) * np.exp(-tt / 0.012)
    place(x, st(lp(sh(c, 3 + v, 5), 2600) * 0.9, 0), 0); place(x, st(k808(ROOT * (2 if v % 2 == 0 else 3), 0.07, 0.6), 0), 0.004)
    x = x + verb(x, roomL, 0.35)
    export(x, f'birth_{v}', peak_db=-10)

# ============ GLITCHES ============
srcbuf = (drone + pad)[int(2 * SR):int(4 * SR)]
for v in range(6):
    x = bus(int(1.2 * SR)); kind = v % 3
    if kind == 0: place(x, st(burst(0.05 + 0.025 * v, 8 + 4 * v, 3, 3200), 0), 0)
    elif kind == 1:
        Lb = int([s32, s32 / 2][v % 2] * SR); seg = srcbuf[v * 3000:v * 3000 + Lb].copy(); fl = int(0.0015 * SR)
        seg[:fl] *= np.linspace(0, 1, fl)[:, None]; seg[-fl:] *= np.linspace(1, 0, fl)[:, None]
        for j in range(6): place(x, sh(signal.resample(seg, int(Lb * (1 + 0.07 * j)), axis=0) * (1.4 - 0.15 * j), 1 + j, 5), j * Lb / SR)
    else:
        tt = T(0.07); c = np.sin(2 * np.pi * (300 + 40 * v - 2600 * tt) * tt + 4 * np.sin(2 * np.pi * 91 * tt)) * np.exp(-tt / 0.025)
        place(x, st(lp(sh(c, 9, 4), 2400), 0), 0)
    export(x + verb(x, roomL, 0.3), f'glitch_{v}', peak_db=-11)

# ============ MITOSIS: ciclo de 6 compases + cola ============
T_IMP = 4 * BAR; MD = 6 * BAR + 0.6; N = int(MD * SR); t = np.arange(N) / SR
drums, noise, tex, sub = bus(N), bus(N), bus(N), bus(N); hits = []; glt = []
rise = svf_sweep(r.standard_normal(N) * 0.8, 160 + 2300 * auto(N, [(0, 0), (T_IMP - 2 * BAR, 0), (T_IMP, 1.0), (MD, 1.0)]) ** 2, 0.12)
rise *= auto(N, [(0, 0), (T_IMP - 2 * BAR, 0.0), (T_IMP - 0.05, 1.0), (T_IMP, 0.0), (MD, 0.0)]) ** 1.5
noise += st(lp(rise, 3000) * 0.09, -0.2) + st(lp(np.roll(rise, 700), 3000) * 0.09, 0.2)
for b, pat in {0: [0, 10], 1: [0, 7], 2: [0, 11, 14], 3: [0, 6]}.items():
    for sp in pat: place(drums, k808(ROOT, 0.6 if sp == 0 else 0.3, 0.9 if sp == 0 else 0.6), b * BAR + sp * s16); hits.append(b * BAR + sp * s16)
place(drums, dry(0.6), 1 * BAR + 2 * B); place(drums, dry(0.6), 3 * BAR + 2 * B)
for k in range(6): place(drums, k808(ROOT, 0.12, 0.35 + 0.07 * k), 3 * BAR + 3 * B + k * (B / 6)); hits.append(3 * BAR + 3 * B + k * (B / 6))
GL = []
for b in range(0, 4):
    pat = euclid(3 + b % 3, 16, b * 5)
    GL += [b * BAR + i * s16 for i in range(16) if pat[i] and r.random() < 0.45]
GL += [T_IMP - s16 * k for k in (1, 2, 3, 5, 8)] + [T_IMP + 0.9, T_IMP + 1.7, T_IMP + 2.9, 5 * BAR + B * 1.5, 5 * BAR + B * 2.75]
GL = sorted(set(round(x, 4) for x in GL if 0.3 < x < MD - 0.8))
for k, tg in enumerate(GL):
    if k % 2 == 0: place(noise, st(burst(r.uniform(0.04, 0.11), int(r.integers(6, 24)), 3, 3200) * 0.32, r.uniform(-0.7, 0.7)), tg)
    else:
        tt = T(0.07); c = np.sin(2 * np.pi * (300 - 2600 * tt) * tt + 4 * np.sin(2 * np.pi * 91 * tt)) * np.exp(-tt / 0.025)
        place(noise, st(lp(sh(c, 9, 4), 2400) * 0.25, r.uniform(-0.6, 0.6)), tg)
    glt.append(tg)
IR = ir(5.5, 1700, 0.02, 7)
pre = np.zeros((int(1.4 * SR), 2)); pre[:int(0.5 * SR)] += st(k808(ROOT, 0.5, 1.0)[:int(0.5 * SR)])
rv = verb(pre, IR, 1.0)[::-1]; rv *= np.linspace(0, 1, len(rv))[:, None] ** 2
place(tex, rv * 0.7, T_IMP - len(rv) / SR)
place(drums, k808(ROOT, 1.6, 1.0), T_IMP); place(drums, dry(0.8), T_IMP); hits.append(T_IMP)
place(noise, st(burst(0.35, 14, 3, 2800) * 0.55, 0.0), T_IMP)
split = int(4.4 * SR); tt = np.arange(split) / SR
for side, det in [(-1, -1), (1, 1)]:
    curve = 1 - np.exp(-tt / 0.6); f = ROOT * 2 ** (-5 / 12 * curve) * 2 ** (det * 0.22 / 12 * curve); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(1.5 * (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.exp(-tt / 1.9) * (1 - np.exp(-tt / 0.002)))
    pan = side * np.minimum(1, tt / 2.2) * 0.95; a = (pan + 1) * np.pi / 4
    seg = np.stack([x * np.cos(a), x * np.sin(a)], 1) * 0.55; i0 = int(T_IMP * SR); n_ = min(split, N - i0); sub[i0:i0 + n_] += seg[:n_]
src = signal.resample(lp(loop[int(2 * SR):int(5 * SR), :] if False else padsig[int(2 * SR):int(5 * SR)], 1400), int(3 * SR) * 2)
gr = grains(src, 3.0, density=55, glen=(0.010, 0.030), pos_jitter=0.25, pitch=(0.98, 1.02)) * np.linspace(1, 0, int(3.0 * SR))[:, None] ** 1.5
place(tex, lp(gr, 1500) * 0.35, T_IMP + 0.05)
for k in range(8):
    tt0 = T_IMP + 1.3 + k * (B / 2) * (1 - k * 0.05); Ls = int((0.22 - k * 0.018) * SR)
    seg = lp(padsig, 1250)[int(3 * SR):int(3 * SR) + Ls] * np.hanning(Ls)
    if tt0 < MD - 0.5: place(tex, st(lp(sh(signal.resample(seg, int(Ls * 1.5)), 2 + k, 6), 1500) * 0.25, (-1) ** k * 0.5), tt0)
d_s = drums + verb(drums, roomS, 0.22)
mx = lp(d_s + lp(hp(np.tanh(3 * d_s), 180), 2400) * 0.45 + tex + verb(tex, roomL, 0.6) + noise + verb(noise, roomL, 0.45) + sub, 8500)
fade = int(0.5 * SR); mx[-fade:] *= np.linspace(1, 0, fade)[:, None]
export(mx, 'mitosis', lufs=-15.5)

json.dump({'bpm': BPM, 'bar': BAR, 'loop': LOOP, 'gate': gate_steps,
           'mitosis': {'dur': MD, 'impact': T_IMP, 'glitch': glt, 'hits': hits},
           'births': 4, 'glitches': 6}, open(f'{OUT}/stems.json', 'w'))
print('ok', LOOP, MD, len(glt))
