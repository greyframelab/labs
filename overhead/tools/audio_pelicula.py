# VØID_LOOM · OVERHEAD — banda sonora (94 s), v2. Dark ambient de drones, construido por capas (línea Tineidae):
#   A SUB          Re1 que respira; se aparta (ducking) cuando entra un golpe
#   B CINTA        seis sierras desafinadas por un paso bajo resonante que sigue la tensión, con chorus lento
#   C ESPECTRO     24 parciales de Re2 con amplitudes que caminan solas (un timbre que nunca se repite)
#   D CONGELADO    granos tomados de B+C, transpuestos hacia abajo (−12, −7, −5): la textura
#   E METAL        resonadores modales lejanos (placas), excitados en los cortes y al azar
#   F ESCALERA     tono de Shepard que sube sin fin mientras la cámara se aleja (II · LA CUENTA)
#   G REVERSOS     crecidas invertidas que llevan a cada corte (16, 32, 54, 70 s)
#   H DOPPLER      cada máquina que entra en la cuenta pasa de un lado a otro y cae de tono (el número es real)
#   I DESTELLO     (≈8,2 s) vidrio que crece, florece el espectro y cae el sub
#   J TENSIÓN      clúster en anillo (modulación en anillo) y latido que se acelera; silencio real 68–70 s
#   K RUPTURA      (70 s) BRAAM + sub que cae + placa enorme, y su cola congelada que evoluciona hasta el ECO
#   L ECO          Re y La graves con lloro de cinta; se apaga
# Todo síntesis limpia (sin ruido): senos, sierras filtradas y resonadores. Agudos domados. Uso: python3 audio_pelicula.py eventos.json salida.wav
import numpy as np, json, sys, wave
from scipy.signal import butter, sosfilt, fftconvolve
SR = 48000; D = 94.0; n = int(SR * D); t = np.arange(n) / SR
rng = np.random.default_rng(1978)
ev = json.load(open(sys.argv[1])) if len(sys.argv) > 1 and sys.argv[1] != '-' else []
L = np.zeros(n); R = np.zeros(n)
def add(x, i0=0, pan=0.0, g=1.0):
    i0 = int(i0)
    if i0 < 0: x = x[-i0:]; i0 = 0
    m = min(len(x), n - i0)
    if m <= 0: return
    if np.ndim(pan) == 0: pl, pr = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    else: pan = pan[:m]; pl, pr = np.sqrt((1 - pan) / 2), np.sqrt((1 + pan) / 2)
    L[i0:i0 + m] += x[:m] * g * pl; R[i0:i0 + m] += x[:m] * g * pr
def lp(x, fc, o=2): return sosfilt(butter(o, fc, 'low', fs=SR, output='sos'), x)
def hp(x, fc, o=2): return sosfilt(butter(o, fc, 'high', fs=SR, output='sos'), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def reson_lp(x, fc, q=2.2, B=256):
    """paso bajo resonante (biquad RBJ) con frecuencia que se mueve; estado continuo entre bloques"""
    y = np.empty_like(x); z1 = z2 = 0.0
    for i in range(0, len(x), B):
        f = float(np.clip(fc[min(i, len(fc) - 1)], 25, 9000)); w = 2 * np.pi * f / SR; a = np.sin(w) / (2 * q); c = np.cos(w)
        b0 = (1 - c) / 2; b1 = 1 - c; b2 = b0; a0 = 1 + a; a1 = -2 * c; a2 = 1 - a
        b0, b1, b2, a1, a2 = b0 / a0, b1 / a0, b2 / a0, a1 / a0, a2 / a0
        seg_ = x[i:i + B]; out = np.empty_like(seg_)
        for k in range(len(seg_)):        # forma transpuesta II
            v = seg_[k]; o = b0 * v + z1; z1 = b1 * v - a1 * o + z2; z2 = b2 * v - a2 * o; out[k] = o
        y[i:i + B] = out
    return y
def saw(f, ph=0.0, N=None):
    N = N or n; p = np.cumsum(np.broadcast_to(f, (N,))) / SR + ph; x = 2 * (p % 1) - 1
    return x
def caminata(N, paso, suav):          # amplitud que camina sola (suave), 0..1
    k = max(2, int(N / (SR * suav))); v = np.cumsum(rng.normal(0, paso, k)); v = (v - v.min()) / (np.ptp(v) + 1e-9)
    return np.interp(np.arange(N), np.linspace(0, N - 1, k), v)
seg = lambda a, b: np.clip((t - a) / (b - a), 0, 1)
sm = lambda x: x * x * (3 - 2 * x)
RE = 36.708
NOTAS = [1, 16/15, 6/5, 4/3, 3/2, 8/5, 9/5]
vida = sm(seg(0, 5)) * (1 - sm(seg(89, 94)))
CORTES = [16.0, 32.0, 54.0, 70.0]

# ---------------- A · SUB (con ducking en los golpes)
duck = np.ones(n)
def golpe_duck(ts, prof=.7, rel=.6):
    i = int(ts * SR); m = min(n - i, int(SR * rel * 5)); x = np.arange(m) / SR
    duck[i:i + m] = np.minimum(duck[i:i + m], 1 - prof * np.exp(-x / rel))
deriva = 1 + .0025 * np.sin(2 * np.pi * t / 37)
sub = np.sin(2 * np.pi * np.cumsum(RE * deriva) / SR) + .18 * np.sin(2 * np.pi * np.cumsum(2 * RE * deriva) / SR)
resp = .7 + .3 * np.sin(2 * np.pi * t / 9.5)

# ---------------- B · CINTA: sierras desafinadas → paso bajo resonante que sigue la tensión, chorus lento
tension = np.clip(.12 + .3 * sm(seg(14, 32)) + .15 * sm(seg(32, 52)) + .5 * sm(seg(55, 68)) - .55 * sm(seg(71, 88)), 0, 1)
fuente = np.zeros(n)
for r, d in ((2, -.006), (2, .004), (2 * NOTAS[4], -.002), (2 * NOTAS[4], .005), (4, -.003), (4 * NOTAS[1], .002)):
    fuente += saw(RE * r * (1 + d), rng.random())
fuente /= 6
cinta = reson_lp(fuente, 70 + 1100 * tension ** 1.7 * (1 + .25 * np.sin(2 * np.pi * t / 7.3)), q=2.6)
def chorus(x, prof_ms=7, vel=.11, fase=0.0):
    d = (12 + prof_ms * np.sin(2 * np.pi * vel * t + fase)) * SR / 1000; idx = np.arange(n) - d
    return np.interp(idx, np.arange(n), x, left=0)
cintaL = cinta * .6 + chorus(cinta, 7, .11, 0) * .5; cintaR = cinta * .6 + chorus(cinta, 7, .13, 2.1) * .5

# ---------------- C · ESPECTRO: 24 parciales de Re2 con amplitudes que caminan (ligeramente estirados: metal oscuro)
esp = np.zeros(n)
for k in range(1, 25):
    f = 2 * RE * k * (1 + .0007 * k * k)
    if f > 2400: break
    a = caminata(n, 1.0, 2.5) ** 2 * (1.0 / k ** .9) * (1.4 if k % 2 else .7)
    esp += np.sin(2 * np.pi * f * t + rng.random() * 6) * a
esp = lp(esp, 1800) * .5
flor = np.exp(-((t - 8.6) / 1.6) ** 2) + .8 * np.exp(-((t - 47) / 6) ** 2)          # el espectro florece en el destello y en la órbita
espG = (.25 + .5 * sm(seg(30, 40)) * (1 - sm(seg(52, 58))) + .3 * sm(seg(74, 80)) * (1 - sm(seg(88, 93))) + .9 * flor)

# ---------------- D · CONGELADO: granos de B+C transpuestos hacia abajo
madre = (cinta + esp) * .5
def congelado(a, b, dens, g=.08, trans=(-12, -7, -5), dur=(.12, .6)):
    tt = a
    while True:
        dd = float(np.interp(tt, t, dens)); tt += rng.exponential(1 / max(dd, .05))
        if tt >= b: break
        du = rng.uniform(*dur); N = int(du * SR); src = int(rng.uniform(0, n - N * 3))
        ratio = 2 ** (rng.choice(trans) / 12)
        idx = src + np.arange(N) * ratio; gr = np.interp(idx, np.arange(n), madre) * np.sin(np.pi * np.arange(N) / N) ** 2
        add(gr, int(tt * SR), pan=float(rng.uniform(-.95, .95)), g=g * rng.uniform(.5, 1))
densC = np.maximum(.4, 3 + 5 * sm(seg(2, 12)) + 10 * sm(seg(30, 46)) + 14 * sm(seg(58, 67)) - 25 * sm(seg(70, 74)) + 8 * sm(seg(74, 84)) - 10 * sm(seg(86, 92)))
congelado(1, 93, densC)

# ---------------- E · METAL lejano (resonadores modales)
def placa(f0, dur, g, modos=((1, 1), (1.59, .6), (2.14, .45), (2.65, .3), (3.91, .18), (5.1, .1))):
    N = int(dur * SR); x = np.arange(N) / SR; s = np.zeros(N)
    for r, a in modos: s += a * np.sin(2 * np.pi * f0 * r * x + rng.random() * 6) * np.exp(-x / (dur * .35 / r ** .5))
    return lp(s * (1 - np.exp(-x * 400)), 1700) * g
for tc in CORTES[:3]: add(placa(RE * 4 * NOTAS[1], 7, .16), int(tc * SR), pan=float(rng.uniform(-.5, .5)))
for _ in range(9):
    tc = rng.uniform(4, 88)
    if 66 < tc < 72: continue
    add(placa(RE * 2 ** rng.integers(2, 4) * rng.choice(NOTAS), rng.uniform(4, 8), .05), int(tc * SR), pan=float(rng.uniform(-.9, .9)))

# ---------------- F · ESCALERA de Shepard mientras la cámara se aleja (16–32 s)
she = np.zeros(n); fase0 = seg(16, 32) * 1.6        # sube 1,6 octavas sin llegar nunca
for k in range(7):
    oc = (k + fase0) % 7; f = 40 * 2 ** oc
    w = np.exp(-((oc - 3.2) / 1.4) ** 2)
    she += np.sin(2 * np.pi * np.cumsum(f) / SR) * w
add(lp(she, 1200) * .09 * sm(seg(16, 19)) * (1 - sm(seg(30.5, 32))))

# ---------------- G · REVERSOS que llevan a cada corte
ir_n = int(SR * 3.5); irv = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 1.6); irv = lp(irv, 1800); irv /= np.abs(irv).sum() / 2
for tc in CORTES:
    N = int(SR * 1.2); x = np.arange(N) / SR
    acorde = sum(np.sin(2 * np.pi * RE * 4 * r * x) for r in (1, NOTAS[2], NOTAS[4])) * np.exp(-x * 3)
    cola = fftconvolve(acorde, irv)[:int(SR * 3.4)]; rev = cola[::-1] * np.linspace(0, 1, len(cola)) ** 2
    add(rev * .5, int((tc - len(rev) / SR) * SR), pan=-.2); add(rev * .5, int((tc - len(rev) / SR + .011) * SR), pan=.2)

# ---------------- H · DOPPLER: cada máquina que entra en la cuenta pasa y cae de tono
cuenta = [e for e in ev if e.get('tipo') == 'cuenta']
for e in cuenta:
    k = min(int(e['dn']), 30); base = e['t']
    for j in range(k):
        N = int(SR * rng.uniform(.35, .8)); x = np.arange(N) / SR; f0 = RE * 2 ** (3 + (j % 2)) * NOTAS[(int(e['n']) + j) % 7]
        f = f0 * (1.06 - .12 * x / x[-1]); s = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * x / x[-1]) ** 2
        p0 = rng.uniform(-1, 1); pan = np.clip(p0 + np.linspace(0, -np.sign(p0) * 1.4, N), -1, 1)
        add(lp(s, 1400), int((base + j * .04 + rng.random() * .03) * SR), pan=pan, g=.045 / (1 + j * .06))

# ---------------- I · EL DESTELLO (≈8,2 s)
td = 8.2; N = int(SR * 9); x = np.arange(N) / SR
envd = np.where(x < 4.2, (x / 4.2) ** 3, np.exp(-(x - 4.2) / 1.8))
vid = sum(np.sin(2 * np.pi * RE * 8 * r * x + 1.1 * np.sin(2 * np.pi * RE * 8 * r * 1.5 * x) * envd) for r in (1, NOTAS[4], 2)) / 3
add(lp(vid, 1500) * envd * .14, int((td - 4.2) * SR), pan=-.35); add(lp(vid, 1300) * envd * .14, int((td - 4.17) * SR), pan=.35)
xs = np.arange(int(SR * 6)) / SR; add(np.sin(2 * np.pi * np.cumsum(48 * np.exp(-xs * .8) + 30) / SR) * np.exp(-xs / 1.6) * .5, int(td * SR)); golpe_duck(td, .5, .8)

# ---------------- J · TENSIÓN: clúster en anillo y latido que se acelera; silencio real 68–70
ten = sm(seg(55, 67.95))
clu = (np.sin(2 * np.pi * RE * 4 * t) + np.sin(2 * np.pi * RE * 4 * 16 / 15 * t) + .6 * np.sin(2 * np.pi * RE * 8 * 6 / 5 * t)) / 2.6
anillo = clu * np.sin(2 * np.pi * (23 + 30 * ten) * t)
add(lp(anillo, 1100) * ten * .22, pan=.15); add(lp(clu, 700) * ten * .18, pan=-.15)
tk = 56.0
while tk < 67.6:
    per = 1.25 - .65 * sm(np.array((tk - 56) / 11.6)); N = int(SR * .9); x = np.arange(N) / SR
    add(np.sin(2 * np.pi * np.cumsum(38 + 40 * np.exp(-x * 22)) / SR) * np.exp(-x * 5) * .5 * float(sm(np.array((tk - 55) / 6))), int(tk * SR)); tk += float(per)

# ---------------- K · RUPTURA (70 s) y su cola congelada
r0 = 70.0; N = int(SR * 16); x = np.arange(N) / SR
br = (saw(RE, 0, N) + saw(RE * 1.004, .3, N) + .8 * saw(RE * 2 * .997, .6, N) + .45 * saw(RE * 3, .2, N)) / 3.2
brf = reson_lp(br, 55 + 1400 * np.exp(-x * .85), q=1.6)
eb = np.where(x < .02, x / .02, np.exp(-(x - .02) / 4.8))
add(brf * eb * 1.05, int(r0 * SR), pan=-.12); add(np.roll(brf, 240) * eb * 1.05, int(r0 * SR), pan=.12)
add(np.sin(2 * np.pi * np.cumsum(58 * np.exp(-x * 1.1) + 25) / SR) * np.exp(-x / 2.6) * 1.2, int(r0 * SR))
add(placa(RE * 2, 14, .5), int(r0 * SR), pan=-.4); add(placa(RE * 2 * NOTAS[1], 13, .4), int(r0 * SR), pan=.4)
golpe_duck(r0, .9, 1.5)
# cola congelada: granos largos del propio golpe que siguen sonando, cada vez más oscuros
golpe = brf * eb
for k in range(140):
    tt = r0 + 1.5 + (k / 140) ** 1.3 * 18; du = rng.uniform(.5, 1.4); M = int(du * SR); src = int(rng.uniform(.5, 4) * SR)
    gr = golpe[src:src + M] * np.sin(np.pi * np.arange(M) / M) ** 2
    add(lp(gr, 900 - 30 * k / 5 if k < 140 else 300), int(tt * SR), pan=float(rng.uniform(-.8, .8)), g=.25 * (1 - k / 160))

# ---------------- mezcla de capas con su vida
mezcla_sub = sub * resp * duck * vida * .42
L += mezcla_sub; R += mezcla_sub
cg = vida * (1 - .4 * sm(seg(70, 72)) + .4 * sm(seg(76, 84)))
L += cintaL * .24 * cg; R += cintaR * .24 * cg
add(esp * espG * vida, pan=0, g=.9)
# L · ECO: Re y La graves con lloro de cinta
lloro = 1 + .004 * np.sin(2 * np.pi * .23 * t) + .002 * np.sin(2 * np.pi * 1.1 * t)
eco = (np.sin(2 * np.pi * np.cumsum(RE * 2 * lloro) / SR) + .55 * np.sin(2 * np.pi * np.cumsum(RE * 3 * lloro) / SR)) * sm(seg(76, 82)) * (1 - sm(seg(89, 94)))
add(lp(eco, 600) * .22)

# ---------------- máster: sala oscura (convolución), silencio real, agudos domados
sil = (t >= 68.0) & (t < 70.0)
for ch in (L, R): ch[sil] = 0
ir_n = int(SR * 6.5); ir = rng.standard_normal(ir_n) * np.exp(-np.arange(ir_n) / SR * 1.05)
ir = lp(ir, 1900, 4); ir[:int(SR * .04)] *= np.linspace(0, 1, int(SR * .04)); ir /= np.abs(ir).sum() / 3.2
Lw = L + .42 * fftconvolve(L, ir)[:n]; Rw = R + .42 * fftconvolve(R, np.roll(ir, 131))[:n]
for ch in (Lw, Rw): ch[(t >= 68.12) & (t < 70.0)] = 0
st = np.stack([Lw, Rw], 1)
st = st - .55 * sosfilt(butter(2, 2500, 'high', fs=SR, output='sos'), st, axis=0)
st = sosfilt(butter(2, 26, 'high', fs=SR, output='sos'), st, axis=0)
st = np.tanh(st * 1.15) / np.tanh(1.15); st /= np.abs(st).max() / .9
with wave.open(sys.argv[2], 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('audio ok', len(cuenta), 'eventos de cuenta')
