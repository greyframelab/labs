# Cierre sonoro propio de SPAWN para la firma VØID_LOOM (5,5 s, sincronizado con VL.stingState)
#   0,0–0,7 caída de hebras → barrido de ruido que baja · 0,75 apertura → 808 en La# (una célula)
#   1,05 trama → esa misma célula se PARTE: dos voces desafinadas que se abren L/R · 1,5–2,6 palabra → clics de datos aplastados
#   3,0 créditos → último chirrido de nacimiento, invertido, que se traga el silencio · 4,7–5,5 salida
import sys; sys.path.insert(0, '/home/claude/spawn')
import numpy as np, soundfile as sf
from scipy import signal
from voidlib import *
D = 5.5; N = int(D * SR); ROOT = 58.27; r = np.random.default_rng(33)
def lp(x, f, o=2): b, a = signal.butter(o, f / (SR / 2)); return signal.lfilter(b, a, x, axis=0)
def st(x, p=0.0): a = (p + 1) * np.pi / 4; return np.stack([x * np.cos(a), x * np.sin(a)], 1)
def sh(x, hold, bits): y = np.repeat(x[::hold], hold)[:len(x)]; q = 2 ** bits; return np.round(y * q) / q
out = bus(N)
# caída: ruido con paso banda que baja
n = int(0.75 * SR); tt = np.arange(n) / SR; wn = r.standard_normal(n)
fc = 2400 * np.exp(-tt / 0.25) + 120
y = np.zeros(n); lo = bd = 0.0
for i in range(n): f = 2 * np.sin(np.pi * fc[i] / SR); h = wn[i] - lo - 0.2 * bd; bd += f * h; lo += f * bd; y[i] = bd
y *= np.minimum(1, tt / 0.05) * (0.3 + 0.7 * tt / 0.75)
out[:n] += st(lp(y, 2600) * 0.10)
def k808(f0, tail, vel, n_=None):
    tt = np.arange(int(tail * 5 * SR)) / SR; f = f0 * (1 + 2 * np.exp(-tt / 0.026)); ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + 0.28 * np.sin(2 * ph) + 0.12 * np.sin(3 * ph)) * np.exp(-tt / tail) + 0.25 * np.sin(2 * np.pi * 500 * tt) * np.exp(-tt / 0.003)
    return np.tanh(1.7 * x) / np.tanh(1.7) * (1 - np.exp(-tt / 0.0008)) * vel
# apertura: una célula
place(out, st(k808(ROOT, 0.35, 0.9)), 0.75)
# trama: la célula se parte en dos voces que se abren
n = int(4.2 * SR); tt = np.arange(n) / SR
for side in (-1, 1):
    curve = 1 - np.exp(-tt / 0.5); f = ROOT * 2 ** (side * 0.35 / 12 * curve); ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.tanh(1.4 * (np.sin(ph) + 0.25 * np.sin(2 * ph)) * np.exp(-tt / 1.4) * (1 - np.exp(-tt / 0.002)))
    pan = side * np.minimum(1, tt / 1.6) * 0.9; a = (pan + 1) * np.pi / 4
    i0 = int(1.05 * SR); out[i0:i0 + n] += np.stack([x * np.cos(a), x * np.sin(a)], 1)[:N - i0] * 0.5
c = np.sin(2 * np.pi * 330 * T(0.08)) * np.exp(-T(0.08) / 0.02)
place(out, st(lp(sh(c, 6, 4), 2200) * 0.35), 1.05)
# palabra: clics de datos aplastados, cada vez más espaciados
tk = 1.5
for k in range(14):
    tt0 = T(0.006); x = np.sin(2 * np.pi * (1500 + 120 * (k % 4)) * tt0) * np.hanning(len(tt0))
    place(out, st(lp(sh(x, 2, 5), 3200) * 0.22, ((k * 7) % 5 - 2) / 2.5), tk); tk += 0.05 + 0.012 * k
# créditos: el último nacimiento, invertido
tt0 = T(0.5); x = np.sin(2 * np.pi * (1500 - 9000 * T(0.05)) * T(0.05)) * np.exp(-T(0.05) / 0.012)
xx = np.zeros(len(tt0)); xx[:len(x)] = lp(sh(x, 3, 5), 2600)
xr = verb(st(xx * 0.6), ir(3.5, 1700, 0.02, 9), 1.0)[::-1]; xr = xr * np.linspace(0, 1, len(xr))[:, None] ** 2
place(out, xr * 0.8, 3.05 - len(xr) / SR + 0.45)
# cola
out += verb(out, ir(5.0, 1600, 0.02, 4), 0.45)
fade = int(0.8 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
out = lp(out, 8500); out /= np.abs(out).max() + 1e-9; out *= 10 ** (-2 / 20)
sf.write('/home/claude/spawn/audio/firma_spawn.wav', out.astype(np.float32), SR)
print('ok', N / SR)
