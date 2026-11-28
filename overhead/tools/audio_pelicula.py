# VØID_LOOM · OVERHEAD — banda sonora (94 s). Dark ambient en la línea de Tineidae: lenta, profunda y muy detallada.
# Todo síntesis limpia (senos, sierras filtradas, resonadores, granos de tonos): sin capas de ruido, agudos domados.
# La misma partitura que la imagen:
#   I   EL OBJETO (0–16)  dron que nace; el destello real (≈8,2 s) es una crecida de vidrio que se abre y se suelta
#   II  LA CUENTA (16–32) cada máquina que entra en la cuenta es un grano; aparece un latido de sub
#   III LA ÓRBITA (32–54) coro sin voz (formantes), metal frotado lejano, espacio enorme
#   IV  EL DUEÑO (54–80)  el clúster se tensa con los colores; silencio (68–70); a los 70 s, un único golpe enorme
#   V   ECO (80–94)       el Re grave que respira y se apaga
# Uso: python3 audio_pelicula.py eventos.json salida.wav
import numpy as np, json, sys, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; D = 94.0; n = int(SR * D); t = np.arange(n) / SR
rng = np.random.default_rng(1978)
ev = json.load(open(sys.argv[1]))
L = np.zeros(n); R = np.zeros(n)
def add(x, i0=0, pan=0.0, g=1.0):
    i0 = int(i0)
    if i0 < 0: x = x[-i0:]; i0 = 0
    m = min(len(x), n - i0)
    if m <= 0: return
    L[i0:i0 + m] += x[:m] * g * np.sqrt((1 - pan) / 2); R[i0:i0 + m] += x[:m] * g * np.sqrt((1 + pan) / 2)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
def lpv(x, fc, B=512):
    y = np.empty_like(x); zi = None
    for i in range(0, len(x), B):
        sos = butter(2, float(np.clip(fc[min(i, len(fc) - 1)], 25, 12000)), 'low', fs=SR, output='sos')
        if zi is None: zi = np.zeros((sos.shape[0], 2))
        y[i:i + B], zi = sosfilt(sos, x[i:i + B], zi=zi)
    return y
def saw(f, ph=0.0, N=n): p = np.cumsum(np.broadcast_to(f, (N,))) / SR + ph; return 2 * (p % 1) - 1
seg = lambda a, b: np.clip((t - a) / (b - a), 0, 1)
sm = lambda x: x * x * (3 - 2 * x)
RE = 36.708                          # Re1
NOTAS = [1, 16/15, 6/5, 4/3, 3/2, 8/5, 9/5]   # Re frigio: Re, Mib, Fa, Sol, La, Sib, Do

# ---------------- 1 · DRON BASE: sub + tres capas que respiran a distinto ritmo
vida = sm(seg(0, 6)) * (1 - sm(seg(90, 94)))
silencio = (t >= 68.0) & (t < 70.0)
sub = np.sin(2 * np.pi * RE * t) * (.55 + .25 * np.sin(2 * np.pi * t / 11))
cuerpo = sum(np.sin(2 * np.pi * RE * 2 * (1 + d) * t + rng.random() * 6) for d in (-.0021, .0013, .0034)) / 3
quinta = sum(np.sin(2 * np.pi * RE * 3 * (1 + d) * t + rng.random() * 6) for d in (-.0017, .0026)) / 2
add((sub * .5 + cuerpo * .32 + quinta * .14 * sm(seg(10, 30))) * vida)
# sierras filtradas (calor) cuyo filtro sigue la tensión de la pieza
tension = .15 + .35 * sm(seg(16, 32)) + .2 * sm(seg(32, 54)) + .45 * sm(seg(56, 68)) - .5 * sm(seg(72, 90))
cl = sum(saw(RE * 2 * r * (1 + d), rng.random()) for r, d in ((1, -.004), (1, .005), (NOTAS[4], .002), (NOTAS[1] * 2, -.003))) / 4
cl = lpv(cl, 90 + 900 * np.clip(tension, 0, 1) ** 1.6)
add(cl * .28 * vida, pan=-.25); add(lpv(np.roll(cl, int(SR * .013)), 90 + 900 * np.clip(tension, 0, 1) ** 1.6) * .28 * vida, pan=.25)

# ---------------- 2 · GRANOS: nube de tonos en Re frigio; la densidad es la partitura
def grano(f, dur, fase=0.0):
    N = int(dur * SR); x = np.arange(N) / SR; w = np.sin(np.pi * x / dur) ** 2
    return (np.sin(2 * np.pi * f * x + fase) + .18 * np.sin(2 * np.pi * f * 2.003 * x)) * w
def nube(a, b, dens, oct=(2, 3, 4), dur=(.08, .45), g=.05, pan=1.0):
    tt = a
    while tt < b:
        d = np.interp(tt, t, dens) if not np.isscalar(dens) else dens
        tt += rng.exponential(1 / max(d, .05))
        if tt >= b: break
        f = RE * 2 ** rng.choice(oct) * rng.choice(NOTAS) * (1 + rng.normal(0, .002))
        add(grano(f, rng.uniform(*dur), rng.random() * 6), int(tt * SR), pan=float(rng.uniform(-pan, pan)), g=g * rng.uniform(.4, 1))
dens = 2 + 6 * sm(seg(2, 14)) + 10 * sm(seg(32, 50)) + 16 * sm(seg(58, 66)) - 30 * sm(seg(70, 76))
dens = np.maximum(dens, .3)
nube(1, 94, dens, oct=(2, 3, 4), dur=(.15, .7), g=.03)
nube(30, 66, 4 + 0 * t, oct=(4, 5), dur=(.04, .15), g=.012)            # brillo fino, muy bajo

# ---------------- 3 · EL DESTELLO (≈8,2 s): crecida de vidrio (FM suave) que se abre y se suelta
td = 8.2; N = int(SR * 9); x = np.arange(N) / SR
envd = np.where(x < 4.2, (x / 4.2) ** 3, np.exp(-(x - 4.2) / 1.6))
vid = sum(np.sin(2 * np.pi * RE * 8 * r * x + 1.2 * np.sin(2 * np.pi * RE * 8 * r * 1.5 * x) * envd) for r in (1, NOTAS[4], 2)) / 3
add(lp(vid, 1600) * envd * .16, int((td - 4.2) * SR), pan=-.3); add(lp(vid, 1400) * envd * .16, int((td - 4.15) * SR), pan=.3)
add(np.sin(2 * np.pi * RE * x) * np.exp(-np.clip(x - 4.2, 0, None) / 2) * (x > 4.2) * .45, int((td - 4.2) * SR))

# ---------------- 4 · LA CUENTA: cada máquina que entra es un grano (el número es real)
cuenta = [e for e in ev if e.get('tipo') == 'cuenta']
for e in cuenta:
    k = min(int(e['dn']), 40); base = e['t']
    for j in range(k):
        f = RE * 2 ** (3 + (j % 2)) * NOTAS[(int(e['n']) + j) % 7]
        add(grano(f, .09 + .1 * rng.random()), int((base + j * .025 + rng.random() * .02) * SR), pan=float(rng.uniform(-.9, .9)), g=.05 / (1 + j * .08))
# latido de sub (≈50 lpm) que aparece en la cuenta y se queda en la órbita
lat = 60 / 50; tk = 18.0
while tk < 54:
    a = sm(np.clip((tk - 18) / 10, 0, 1)) * (1 - sm(np.clip((tk - 46) / 8, 0, 1)))
    N = int(SR * 1.2); x = np.arange(N) / SR
    add(np.sin(2 * np.pi * np.cumsum(42 + 30 * np.exp(-x * 20)) / SR) * np.exp(-x * 4) * .55 * a, int(tk * SR))
    add(np.sin(2 * np.pi * np.cumsum(42 + 30 * np.exp(-x * 20)) / SR) * np.exp(-x * 5) * .3 * a, int((tk + lat * .32) * SR))
    tk += lat

# ---------------- 5 · LA ÓRBITA: coro sin voz (formantes que se mueven) y metal frotado lejano
coro_src = sum(saw(RE * 4 * r * (1 + d), rng.random()) for r, d in ((1, -.003), (1, .004), (NOTAS[2], .001), (NOTAS[4], -.002), (2, .003))) / 5
mor = .5 + .5 * np.sin(2 * np.pi * t / 13)
coro = bp(coro_src, 380, 520) * (1 - mor) + bp(coro_src, 600, 900) * mor * .8 + bp(coro_src, 2200, 2600) * .08
ac = sm(seg(30, 40)) * (1 - sm(seg(52, 58))) + .6 * sm(seg(76, 82)) * (1 - sm(seg(88, 93)))
add(coro * .55 * ac, pan=-.4); add(np.roll(coro, int(SR * .021)) * .55 * ac, pan=.4)
def metal_frotado(f0, a, b, g, pan):
    N = int((b - a) * SR); x = np.arange(N) / SR; s = np.zeros(N)
    for r, amp in ((1, 1), (2.32, .5), (3.86, .3), (5.11, .16)):
        s += amp * np.sin(2 * np.pi * f0 * r * x + rng.random() * 6) * (1 + .3 * np.sin(2 * np.pi * x * (.13 + .05 * r)))
    env = np.sin(np.pi * x / (b - a)) ** 2
    add(lp(s, 1500) * env * g, int(a * SR), pan=pan)
metal_frotado(RE * 4 * NOTAS[1], 34, 50, .05, -.6); metal_frotado(RE * 3 * NOTAS[5], 40, 56, .04, .6)

# ---------------- 6 · EL DUEÑO: el clúster se tensa (segunda menor) mientras aparecen los colores
ten = sm(seg(56, 67.9))
tens = (np.sin(2 * np.pi * RE * 4 * t) + np.sin(2 * np.pi * RE * 4 * 16 / 15 * t) + .6 * np.sin(2 * np.pi * RE * 8 * 16 / 15 * (1 + .002) * t)) / 2.6
add(lp(tens, 900) * ten * .3 * (1 + .4 * np.sin(2 * np.pi * t * (2 + 4 * ten))), pan=0)

# ---------------- 7 · RUPTURA (70 s): un único golpe enorme
r0 = int(70 * SR); N = int(SR * 16); x = np.arange(N) / SR
br = (saw(RE, 0, N) + saw(RE * 1.004, .3, N) + .8 * saw(RE * 2 * .997, .6, N) + .45 * saw(RE * 3, .2, N)) / 3.2
brf = np.empty(N); zi = None
for i in range(0, N, 512):
    sos = butter(4, 60 + 1300 * np.exp(-x[i] * .9), 'low', fs=SR, output='sos')
    if zi is None: zi = np.zeros((sos.shape[0], 2))
    brf[i:i + 512], zi = sosfilt(sos, br[i:i + 512], zi=zi)
eb = np.where(x < .02, x / .02, np.exp(-(x - .02) / 4.5))
add(brf * eb * 1.1, r0, pan=-.1); add(np.roll(brf, 300) * eb * 1.1, r0, pan=.1)
add(np.sin(2 * np.pi * np.cumsum(55 * np.exp(-x * 1.1) + 27) / SR) * np.exp(-x / 2.4) * 1.1, r0)
for f0, p in ((RE * 2, -.5), (RE * 2 * NOTAS[1], .5)):
    s = sum(a * np.sin(2 * np.pi * f0 * r * x + rng.random() * 6) * np.exp(-x / (3.5 / r ** .6)) for r, a in ((1, 1), (2.76, .5), (5.4, .25), (8.93, .1)))
    add(lp(s, 1600) * (1 - np.exp(-x * 600)) * .25, r0, pan=p)

# ---------------- 8 · la máquina escribe (granos secos y graves, 3–10 s y 72–79 s)
for a, b in ((3, 10), (72, 79)):
    for k in range(70):
        tk = a + (b - a) * (k / 70) ** .85 + rng.random() * .03
        N = int(SR * .03); x = np.arange(N) / SR
        add(np.sin(2 * np.pi * (300 + 60 * (k % 4)) * x) * np.exp(-x * 160) * .07, int(tk * SR), pan=-.7 + 1.4 * k / 70)

# ---------------- máster: sala grande y oscura (convolución, sin delay), silencio real, agudos domados
for ch in (L, R): ch[silencio] = 0
ir_n = int(SR * 5.5); ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 1.25)
ir = lp(ir, 2200, 4); ir[:int(SR * .03)] *= np.linspace(0, 1, int(SR * .03)); ir /= np.abs(ir).sum() / 3.5
Lw = L + .38 * fftconvolve(L, ir)[:n]; Rw = R + .38 * fftconvolve(R, np.roll(ir, 97))[:n]
for ch in (Lw, Rw): ch[(t >= 68.15) & (t < 70.0)] = 0
st = np.stack([Lw, Rw], 1)
hi = sosfilt(butter(2, 2400, 'high', fs=SR, output='sos'), st, axis=0); st = st - .55 * hi
st = sosfilt(butter(2, 28, 'high', fs=SR, output='sos'), st, axis=0)
st = np.tanh(st * 1.05) / np.tanh(1.05); st /= np.abs(st).max() / .9
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('audio ok', len(cuenta), 'eventos de cuenta')
