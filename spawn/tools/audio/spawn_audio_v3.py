# VØID_LOOM · SPAWN — audio v3 (ficha Access to Arasaka): dark noise / glitch, batería mínima
# SP-4WN 0X68 · M1T0S1S · 104 BPM medio tiempo · pedal en La#
# Exporta events.json: la misma partitura mueve la imagen (nacimientos, puerta del tumor, glitches, mitosis)
import sys; sys.path.insert(0, '/home/claude/spawn')
import numpy as np, soundfile as sf, json
from scipy import signal
from voidlib import *

BPM = 104; B = 60 / BPM; BAR = 4 * B; s16 = B / 4; s32 = B / 8
DUR = 8 * BAR + 0.6; N = int(DUR * SR); T_MIT = 6 * BAR
ROOT = 58.27
r = np.random.default_rng(1219)
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2)); return signal.lfilter(b, a, x, axis=0)
def hp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2), 'high'); return signal.lfilter(b, a, x, axis=0)
def bp(x, lo, hi, o=2): b, a = signal.butter(o, [lo / (SR / 2), hi / (SR / 2)], 'band'); return signal.lfilter(b, a, x, axis=0)
def st(x, pan=0.0): a = (pan + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def crush(x, hold, bits):   # sample-and-hold + cuantización: error digital
    y = np.repeat(x[::hold], hold, axis=0)[:len(x)]; q = 2 ** bits; return np.round(y * q) / q
def svf_sweep(x, fc, q):    # paso banda resonante con frecuencia variable (barrido)
    y = np.zeros_like(x); lo = bd = 0.0
    for i in range(len(x)):
        f = 2 * np.sin(np.pi * fc[i] / SR); hi = x[i] - lo - q * bd; bd += f * hi; lo += f * bd; y[i] = bd
    return y

t = np.arange(N) / SR
drone, pad, drums, tex, noise, sub = bus(N), bus(N), bus(N), bus(N), bus(N), bus(N)
glitch_t = []; hits = []

# ---------- dron en pedal (aditivo, formante que barre, sombra 2ª menor + tritono)
form = 300 + 420 * (0.5 - 0.5 * np.cos(2 * np.pi * t / 46))
d = np.zeros(N)
for k in range(1, 18):
    f = ROOT * k; g = np.exp(-((f - form) / 170) ** 2) * (1 / k ** 0.6) + (0.9 if k == 1 else 0) + (0.35 if k == 2 else 0)
    d += g * np.sin(2 * np.pi * f * t + r.uniform(0, 6.28) + 0.3 * np.sin(2 * np.pi * (0.05 + 0.02 * k) * t))
shadow = 0.22 * (np.sin(2 * np.pi * ROOT * 2 * 2 ** (1 / 12) * t) + 0.8 * np.sin(2 * np.pi * ROOT * 2 * 2 ** (6 / 12) * t + 1.1))
shadow *= 0.5 + 0.5 * np.sin(2 * np.pi * t / 38 - 1.2)
dm = lp(d + shadow, 1300)
drone += st(dm * 0.17, -0.1) + st(np.roll(dm, 900) * 0.17, 0.1)

# ---------- pad (el tumor) troceado por puerta a 1/16 → exporta la puerta para la imagen
def saw(f, n): ph = np.cumsum(np.full(n, f / SR)) % 1.0; return 2 * ph - 1
padsig = np.zeros(N)
for semi, g in [(0, 1), (3, 0.7), (7, 0.6), (12, 0.35)]:
    for c in (-7, 0, 8): padsig += g * saw(ROOT * 2 * 2 ** (semi / 12) * 2 ** (c / 1200), N)
padLo = lp(padsig, 430, 4); padHi = lp(padsig, 1250, 4)
mixc = auto(N, [(0, 0.0), (T_MIT - 0.5, 0.35), (T_MIT, 0.8), (DUR, 0.2)])
padsig = padLo * (1 - mixc) + padHi * mixc
TEMPL = [[1,1,0,1, 0,1,1,0, 1,0,1,1, 0,0,1,0], [1,0,1,1, 1,0,0,1, 0,1,1,0, 1,1,0,1], [1,1,1,0, 0,1,0,1, 1,1,0,0, 1,0,1,1]]
steps = int(DUR / s16) + 2; gate_steps = []
gate = np.zeros(N)
for i in range(steps):
    bar = i // 16; on = TEMPL[(bar + bar // 2) % 3][i % 16]; gate_steps.append(on)
    gate[int(i * s16 * SR):int((i + 1) * s16 * SR)] = on
gate = gate[:N]; ramp = int(0.003 * SR); gate = np.convolve(gate, np.ones(ramp) / ramp, 'same')
gdepth = auto(N, [(0, 0.85), (BAR * 2, 0.9), (T_MIT, 0.4), (DUR, 0.0)])
padsig *= 1 - gdepth * (1 - gate)
padsig *= auto(N, [(0, 0.0), (1.2, 0.55), (T_MIT - 0.2, 0.8), (T_MIT, 1.0), (DUR, 0.5)])
pad += st(padsig * 0.085, -0.35) + st(np.roll(padsig, 1500) * 0.085, 0.35)

# ---------- NOISE 1: lecho oscuro que respira donde la puerta corta el pad, con barrido resonante
wn = r.standard_normal(N)
fc = 180 + 900 * (0.5 - 0.5 * np.cos(2 * np.pi * t / 9.2)) + 500 * auto(N, [(0, 0), (T_MIT - 2 * BAR, 0.1), (T_MIT, 1.0), (T_MIT + 0.3, 0.0), (DUR, 0.0)])
bed = svf_sweep(wn * 0.6, fc, 0.18)
bed = lp(bed, 1600) * (0.35 + 0.65 * (1 - gate)) * auto(N, [(0, 0.0), (1.5, 0.7), (T_MIT, 1.0), (DUR, 0.6)])
noise += st(bed * 0.05, -0.45) + st(np.roll(bed, 2200) * 0.05, 0.45)
# polvo digital: impulsos dispersos, muy bajos
dust = (r.random(N) < 18 / SR) * r.choice([-1, 1], N) * r.uniform(0.3, 1, N)
noise += st(lp(dust, 2600) * 0.10, 0.0) + st(lp(np.roll(dust, 3011), 2600) * 0.10, 0.6)

# ---------- NOISE 2: errores de datos (ráfagas aplastadas + repeticiones de búfer) → disparan el glitch visual
def burst(dur, hold, bits, f_lp):
    n = int(dur * SR); x = r.standard_normal(n) * np.exp(-np.arange(n) / SR / (dur * 0.6))
    x = crush(x * 0.8, hold, bits); return lp(x, f_lp, 4)
GL = []
for bar in range(1, 6):
    pat = euclid(3 + bar % 3, 16, bar * 5)
    for i in range(16):
        if pat[i] and r.random() < (0.35 + 0.1 * bar): GL.append(bar * BAR + i * s16)
GL += [T_MIT - s16 * k for k in (1, 2, 3, 5, 8)] + [T_MIT + 0.9, T_MIT + 1.7, T_MIT + 2.9, 7 * BAR + B * 1.5, 7 * BAR + B * 2.75]
GL = sorted(set(round(x, 4) for x in GL if 0.5 < x < DUR - 1.0))
for k, tg in enumerate(GL):
    kind = k % 3
    if kind == 0:     # ráfaga de error, sample-and-hold
        x = burst(r.uniform(0.04, 0.11), int(r.integers(6, 24)), 3, 3200); place(noise, st(x * 0.32, r.uniform(-0.7, 0.7)), tg)
    elif kind == 1:   # repetición de búfer del dron/pad: el dato se atasca y cae de tono
        a = int(tg * SR); L = int(r.choice([s32, s32 / 2, s32 / 4]) * SR)
        seg = (drone + pad)[a:a + L].copy()
        if len(seg) == L:
            fl = int(0.0015 * SR); seg[:fl] *= np.linspace(0, 1, fl)[:, None]; seg[-fl:] *= np.linspace(1, 0, fl)[:, None]
            for j in range(int(r.integers(4, 9))):
                sg = signal.resample(seg, int(L * (1 + 0.07 * j)), axis=0) * (1.4 - 0.12 * j)
                place(noise, crush(sg, 1 + j, 5), tg + j * L / SR)
    else:             # chirrido digital grave: FM aplastado
        tt = T(0.07); x = np.sin(2 * np.pi * (300 - 2600 * tt) * tt + 4 * np.sin(2 * np.pi * 91 * tt)) * np.exp(-tt / 0.025)
        place(noise, st(lp(crush(x, 9, 4), 2400) * 0.25, r.uniform(-0.6, 0.6)), tg)
    glitch_t.append(tg)

# ---------- NOISE 3: subida de ruido hacia la mitosis (2 compases), corte seco en el impacto
rise = svf_sweep(r.standard_normal(N) * 0.8, 160 + 2300 * auto(N, [(0, 0), (T_MIT - 2 * BAR, 0), (T_MIT, 1.0), (DUR, 1.0)]) ** 2, 0.12)
rise *= auto(N, [(0, 0), (T_MIT - 2 * BAR, 0.0), (T_MIT - 0.05, 1.0), (T_MIT, 0.0), (DUR, 0.0)]) ** 1.5
noise += st(lp(rise, 3000) * 0.09, -0.2) + st(lp(np.roll(rise, 700), 3000) * 0.09, 0.2)

# ---------- percusión mínima: bombo 808 sólo en los apoyos, golpe seco escaso
def k808(f0, tail, vel=1.0, dur=None):
    dur = dur or tail * 5; tt = np.arange(int(dur * SR)) / SR
    f = f0 * (1 + 2 * np.exp(-tt / 0.026)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.exp(-tt / tail) + 0.25 * np.sin(2 * np.pi * 500 * tt) * np.exp(-tt / 0.003)
    return np.tanh(1.7 * x) / np.tanh(1.7) * (1 - np.exp(-tt / 0.0008)) * vel
def dry(vel=1.0):
    tt = T(0.35); f = 125 + 115 * np.exp(-tt / 0.02)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(2 * np.pi * 330 * tt + 2.2 * np.sin(2 * np.pi * 470 * tt)) * np.exp(-tt / 0.03)
    return lp(np.tanh(2.2 * x * np.exp(-tt / 0.09)), 1600) * vel
KICK = {2: [0, 10], 3: [0, 7], 4: [0, 11, 14], 5: [0, 6]}
for bar, pat in KICK.items():
    for sp in pat:
        tt0 = bar * BAR + sp * s16; place(drums, k808(ROOT, 0.6 if sp == 0 else 0.3, 0.9 if sp == 0 else 0.6), tt0); hits.append(round(tt0, 4))
for bar in (3, 5): place(drums, dry(0.6), bar * BAR + 2 * B, 0.05)
for k in range(6):  # ráfaga en tresillo antes de la mitosis
    tt0 = 5 * BAR + 3 * B + k * (B / 6); place(drums, k808(ROOT, 0.12, 0.35 + 0.07 * k), tt0); hits.append(round(tt0, 4))
# ticks IDM dispersos (mitad de densidad que v2), fríos
def tick(fc_, ratio, idx, d_=0.009, vel=0.3):
    tt = T(d_); x = np.sin(2 * np.pi * fc_ * tt + idx * np.exp(-tt / 0.002) * np.sin(2 * np.pi * fc_ * ratio * tt))
    return lp(x * (1 - np.exp(-tt / 0.0004)) * np.exp(-tt / (d_ / 3)), 1400) * vel
dens = auto(N, [(0, 0.0), (BAR * 2, 0.25), (T_MIT - 0.3, 0.55), (T_MIT, 0.1), (DUR, 0.05)])
for i in range(int(BAR * 2 / s32), int((DUR - 0.8) / s32)):
    tt0 = i * s32; dv = dens[min(N - 1, int(tt0 * SR))]
    if euclid(5, 11, int(tt0 // BAR) % 11)[i % 11] and r.random() < dv:
        place(tex, st(tick(620 + 90 * ((i * 7) % 5), 1.41, 2.6, vel=0.16), r.uniform(-0.7, 0.7)), tt0)

# ---------- nacimientos reales (ESCALA): cada modelo = un chirp digital con cola grave
births_rel = json.load(open('/home/claude/spawn/audio/births.json'))
births = [0.25 + bt * (BAR * 2 - 0.6) for bt in births_rel]
for i, tb in enumerate(births):
    pan = -0.6 + 1.2 * i / max(1, len(births) - 1)
    tt = T(0.05); x = np.sin(2 * np.pi * (1500 - 9000 * tt) * tt) * np.exp(-tt / 0.012)
    place(tex, st(lp(crush(x, 3, 5), 2600) * 0.22, pan), tb)
    place(tex, st(k808(ROOT * 2, 0.07, 0.16), pan), tb + 0.004)

# ---------- MITOSIS: reverb invertida → impacto → 808 largo que cae 5 st y se parte en dos voces L/R
IR = ir(5.5, 1700, 0.02, 7)
pre = np.zeros((int(1.4 * SR), 2)); pre[:int(0.5 * SR)] += st(k808(ROOT, 0.5, 1.0)[:int(0.5 * SR)])
rv = verb(pre, IR, 1.0)[::-1]; rv *= np.linspace(0, 1, len(rv))[:, None] ** 2
place(tex, rv * 0.7, T_MIT - len(rv) / SR)
place(drums, k808(ROOT, 1.6, 1.0), T_MIT); hits.append(round(T_MIT, 4))
place(drums, dry(0.8), T_MIT)
place(noise, st(burst(0.35, 14, 3, 2800) * 0.55, 0.0), T_MIT)          # el tejido se rasga
split = int(4.4 * SR); tt = np.arange(split) / SR
for side, det in [(-1, -1), (1, 1)]:
    curve = 1 - np.exp(-tt / 0.6)
    f = ROOT * 2 ** (-5 / 12 * curve) * 2 ** (det * 0.22 / 12 * curve)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(1.5 * (np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)) * np.exp(-tt / 1.9) * (1 - np.exp(-tt / 0.002)))
    pan = side * np.minimum(1, tt / 2.2) * 0.95; a = (pan + 1) * np.pi / 4
    sub[int(T_MIT * SR):int(T_MIT * SR) + split] += np.stack([x * np.cos(a), x * np.sin(a)], 1) * 0.55
src = signal.resample(lp(padsig[int((T_MIT - 3) * SR):int(T_MIT * SR)], 1400), int(3 * SR) * 2)
gr = grains(src, 3.0, density=55, glen=(0.010, 0.030), pos_jitter=0.25, pitch=(0.98, 1.02))
gr *= np.linspace(1, 0, len(gr))[:, None] ** 1.5
place(tex, lp(gr, 1500) * 0.35, T_MIT + 0.05)
for k in range(9):
    tt0 = T_MIT + 1.3 + k * (B / 2) * (1 - k * 0.05)
    L = int((0.22 - k * 0.018) * SR); seg = padHi[int((T_MIT - 1) * SR):int((T_MIT - 1) * SR) + L] * np.hanning(L)
    place(tex, st(lp(crush(signal.resample(seg, int(L * 1.5)), 2 + k, 6), 1500) * 0.25, (-1) ** k * 0.5), tt0)

# chapa granulada de fondo
ch = signal.resample(sum(karplus(f, 2.0, 1.0, 0.25, 0.9994) for f in (93.0, 141.7, 211.9)), int(2.0 * SR) * 4)
cg = grains(ch, DUR, density=22, glen=(0.06, 0.2), pos_jitter=0.35, pitch=(0.99, 1.01))
tex += lp(cg, 900) * auto(N, [(0, 0.10), (T_MIT, 0.18), (DUR, 0.12)])[:, None]

# ---------- mezcla
roomL = ir(6.0, 1700, 0.025, 3); roomS = ir(1.2, 1400, 0.008, 5)
d_s = drums + verb(drums, roomS, 0.22)
par = lp(hp(np.tanh(3 * d_s), 180), 2400) * 0.45
sc = sidechain(N, hits, 0.35, 0.16)
mixb = (drone + verb(drone, roomL, 0.5)) * sc + (pad + verb(pad, roomL, 0.7)) * sc + d_s + par + tex + verb(tex, roomL, 0.6) \
     + noise + verb(noise, roomL, 0.45) + sub
mixb = lp(mixb, 8500)
m = master(mixb.astype(np.float32), -14.0, -1.0)
fade = int(0.4 * SR); m[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write('/home/claude/spawn/audio/SPAWN_audio_v3.wav', m, SR, subtype='PCM_24')
json.dump({'bpm': BPM, 'bar': BAR, 'tmit': T_MIT, 'dur': DUR, 'births': births, 'gate': gate_steps, 'glitch': glitch_t, 'hits': hits},
          open('/home/claude/spawn/audio/events.json', 'w'))
rep = verify(m, [(0, 2 * BAR), (2 * BAR, T_MIT), (T_MIT, DUR - 0.6)], png='/home/claude/spawn/audio/spec_v3.png')
print(json.dumps(rep, indent=1)); print('glitches', len(glitch_t), 'kicks', len(hits))
