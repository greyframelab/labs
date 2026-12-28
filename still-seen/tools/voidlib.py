
import numpy as np, soundfile as sf, pyloudnorm as pyln
from scipy import signal
from scipy.ndimage import minimum_filter1d, uniform_filter1d
SR = 48000
rng = np.random.default_rng()

def T(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440.0 * 2 ** ((m - 69) / 12)
def bus(n, dtype=np.float32): return np.zeros((n, 2), dtype)
def place(b, sig, t, pan=0.0, gain=1.0):
    i = int(round(t * SR))
    if not 0 <= i < len(b): return
    if sig.ndim == 1:
        a = (pan + 1) * np.pi / 4; sig = np.stack([sig * np.cos(a), sig * np.sin(a)], 1)
    n = min(len(sig), len(b) - i); b[i:i + n] += sig[:n] * gain

# --- ritmo
def euclid(k, n, rot=0):
    return [((i + rot) * k) % n < k for i in range(n)]
def humanize(sd=0.0035): return rng.normal(0, sd)

# --- instrumentos
def kick(vel=1.0, tail=0.22, f_end=44, f_start=154, click=0.3):
    t = T(0.9); f = f_end + (f_start - f_end) * np.exp(-t / 0.032)
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / tail) + click * np.sin(2 * np.pi * 1700 * t) * np.exp(-t / 0.0022)
    return np.tanh(1.8 * x) / np.tanh(1.8) * (1 - np.exp(-t / 0.0006)) * vel

def karplus(freq, d=1.5, vel=1.0, bright=0.5, decay=0.995, pick=0.37):
    """Karplus-Strong vectorizado por periodo y afinado por re-muestreo (rápido y sin desafinar en agudos)."""
    L = max(4, int(SR / freq)); r = freq / (SR / L); periods = int(d * SR * r / L) + 2
    buf = rng.uniform(-1, 1, L); buf = buf - np.roll(buf, int(pick * L))
    b, a = signal.butter(1, min(0.95, (700 + 9000 * bright) / (SR / 2))); buf = signal.lfilter(b, a, buf)
    out = np.empty(periods * L)
    for p in range(periods):
        out[p * L:(p + 1) * L] = buf; buf = decay * 0.5 * (buf + np.roll(buf, -1))
    y = np.interp(np.arange(int(d * SR)) * r, np.arange(len(out)), out)
    y *= np.minimum(1, np.arange(len(y)) / (0.0015 * SR)); f = int(0.04 * SR); y[-f:] *= np.linspace(1, 0, f)
    return y / (np.abs(y).max() + 1e-9) * vel

def grains(src, dur, density=40, glen=(0.02, 0.12), pos_jitter=0.3, pitch=(0.97, 1.03), centre=0.5):
    out = bus(int(dur * SR))
    for _ in range(int(dur * density)):
        g = rng.uniform(*glen); L = int(g * SR)
        p = int(np.clip(centre + rng.normal(0, pos_jitter), 0, 1) * (len(src) - L * 2))
        s = signal.resample(src[p:p + int(L * rng.uniform(*pitch))], L) * np.hanning(L)
        place(out, s, rng.uniform(0, dur - g), rng.uniform(-0.8, 0.8))
    return out

def bass_phone(freq, d=0.3, vel=1.0):
    """Bajo con armónicos 2-5 para que se oiga en altavoz de móvil sin inflar el sub."""
    t = T(d); ph = 2 * np.pi * freq * t
    x = sum(np.sin(k * ph) / k * np.exp(-t / (0.22 / k ** 0.8)) for k in range(1, 10))
    return np.tanh(1.6 * x) * (1 - np.exp(-t / 0.001)) * np.exp(-t / 0.18) * vel

def crush(x, bits=8, down=4):
    y = np.repeat(x[::down], down, axis=0)[:len(x)]; q = 2 ** (bits - 1)
    return np.round(y * q) / q

# --- automatización y efectos
def auto(n, pts):  # pts = [(segundo, valor), ...]
    t = np.arange(n) / SR; ts, vs = zip(*pts); return np.interp(t, ts, vs)

def flanger(x, rate=0.09, dmin=0.0004, dmax=0.007, fb=0.8, amt=0.8, phase=0.9, hp=220):
    n = np.arange(len(x)); tt = n / SR; out = np.zeros_like(x)
    bh, ah = signal.butter(2, hp / (SR / 2), 'high'); bl, al = signal.butter(2, hp / (SR / 2))
    for ch in range(2):
        idx = n - (dmin + (dmax - dmin) * (0.5 - 0.5 * np.cos(2 * np.pi * rate * tt + ch * phase))) * SR
        y = x[:, ch].copy()
        for _ in range(4): y = x[:, ch] + fb * np.interp(idx, n, y, left=0)
        out[:, ch] = signal.lfilter(bh, ah, y * (1 - fb) * 1.1)
    return x * (1 - amt) + (signal.lfilter(bl, al, x, axis=0) + out) * amt

def ir(dur=3.6, damp=5500, pre=0.018, seed=3):
    r = np.random.default_rng(seed); t = T(dur); out = []
    for _ in range(2):
        n = r.standard_normal(len(t)) * np.exp(-t / (dur / 6.5))
        b, a = signal.butter(2, damp / (SR / 2)); n = signal.lfilter(b, a, n); n[:int(pre * SR)] = 0
        out.append(n / np.sqrt(np.sum(n ** 2)))
    return np.stack(out, 1)
def verb(x, IR, amt=0.9, hp=300):
    b, a = signal.butter(2, hp / (SR / 2), 'high'); x = signal.lfilter(b, a, x, axis=0)
    return np.stack([signal.oaconvolve(x[:, c], IR[:, c])[:len(x)] for c in range(2)], 1).astype(x.dtype) * amt

def sidechain(n, kick_times, depth=0.5, rel=0.13):
    d = np.ones(n)
    for kt in kick_times:
        i = int(kt * SR); m = min(int(0.4 * SR), n - i)
        if m > 0: d[i:i + m] *= 1 - depth * np.exp(-np.arange(m) / SR / rel)
    return d[:, None]

# --- master y verificación
def true_peak(x, chunk=SR * 10):
    pk = 0.0
    for i in range(0, len(x), chunk):                      # por bloques: no agota la memoria en temas largos
        seg = x[max(0, i - 64):i + chunk + 64]
        pk = max(pk, float(np.max(np.abs(signal.resample_poly(seg, 4, 1, axis=0)))))
    return 20 * np.log10(pk + 1e-12)
def master(mix, lufs=-14.0, tp=-1.0, mono_below=130, lp=16000):
    b, a = signal.butter(2, 24 / (SR / 2), 'high'); mix = signal.filtfilt(b, a, mix, axis=0)
    M, S = (mix[:, 0] + mix[:, 1]) / 2, (mix[:, 0] - mix[:, 1]) / 2
    b, a = signal.butter(2, mono_below / (SR / 2), 'high'); S = signal.filtfilt(b, a, S)
    b, a = signal.butter(1, lp / (SR / 2)); M, S = signal.filtfilt(b, a, M), signal.filtfilt(b, a, S)
    mix = np.stack([M + S, M - S], 1); meter = pyln.Meter(SR); thr = 10 ** ((tp - 0.6) / 20)
    for _ in range(2):
        mix *= 10 ** ((lufs - meter.integrated_loudness(mix)) / 20)
        for _ in range(4):
            W = int(0.008 * SR); g = np.minimum(1, thr / (np.max(np.abs(mix), 1) + 1e-9))
            mix *= uniform_filter1d(minimum_filter1d(g, 2 * W + 1), W)[:, None]
            if true_peak(mix) <= tp: break
            thr *= 0.97
    return mix

def verify(mix, sections, png=None):
    m = pyln.Meter(SR, block_size=0.4); rep = {}
    rep['LUFS'] = round(pyln.Meter(SR).integrated_loudness(mix), 2); rep['TP'] = round(true_peak(mix), 2)
    rep['corr'] = round(float(np.corrcoef(mix[:, 0], mix[:, 1])[0, 1]), 2)
    rep['mono_drop_dB'] = round(10 * np.log10(np.mean(((mix[:, 0] + mix[:, 1]) / 2) ** 2) / np.mean(mix ** 2)), 1)
    rep['secciones'] = {f'{a}-{b}': round(m.integrated_loudness(mix[int(a * SR):int(b * SR)]), 1) for a, b in sections}
    f, P = signal.welch(mix.mean(1), SR, nperseg=8192)
    rep['bandas_dB'] = {f'{lo}-{hi}': round(10 * np.log10(P[(f >= lo) & (f < hi)].mean()), 1)
                        for lo, hi in [(20, 60), (60, 120), (120, 500), (500, 2000), (2000, 6000), (6000, 12000)]}
    b, a = signal.butter(4, [200 / (SR / 2), 8000 / (SR / 2)], 'band')     # simulación altavoz de móvil
    ph = signal.lfilter(b, a, mix.mean(1)); rep['movil_vs_full_dB'] = round(10 * np.log10(np.mean(ph ** 2) / np.mean(mix.mean(1) ** 2)), 1)
    rep['salto_max'] = round(float(np.abs(np.diff(mix, axis=0)).max()), 3)
    blk = int(0.05 * SR); e = np.sqrt(np.mean(mix[:len(mix) // blk * blk].reshape(-1, blk, 2) ** 2, axis=(1, 2)))
    rep['huecos_50ms'] = [round(i * 0.05, 2) for i in np.where(e[1:-1] < 1e-4)[0] + 1][:10]
    if png:
        import matplotlib; matplotlib.use('Agg'); import matplotlib.pyplot as plt
        fig, ax = plt.subplots(2, 1, figsize=(14, 7)); mm = mix.mean(1)
        ax[0].plot(np.arange(len(mm))[::200] / SR, mm[::200], lw=.3)
        ax[1].specgram(mm[::2], NFFT=4096, Fs=SR / 2, noverlap=2048, cmap='magma', vmin=-140); ax[1].set_ylim(0, 8000)
        plt.tight_layout(); plt.savefig(png, dpi=75); plt.close()
    return rep
