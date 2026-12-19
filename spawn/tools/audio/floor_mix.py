# Mezcla offline de lo que sonaría en sala: bucle + eventos que la app disparó (floor_audiolog.json)
import json, subprocess, numpy as np, soundfile as sf, io, sys
SR = 48000; DUR = 20.5
A = '/home/claude/spawn/app/audio'
def load(n):
    raw = subprocess.run(['ffmpeg', '-loglevel', 'error', '-i', f'{A}/{n}.mp3', '-f', 'wav', '-ar', str(SR), '-ac', '2', '-'], capture_output=True, check=True).stdout
    x, _ = sf.read(io.BytesIO(raw), dtype='float32'); return x
N = int(DUR * SR); out = np.zeros((N, 2), np.float32); bedb = np.zeros((N, 2), np.float32)
bed = load('bed'); L = int(json.load(open(f'{A}/stems.json'))['loop'] * SR)
for s0 in range(0, N, L): n = min(L, N - s0); bedb[s0:s0 + n] += bed[:n]
log = json.load(open('/home/claude/spawn/app/floor_audiolog.json'))
env = np.ones(N, np.float32)
for e in log:
    if e['name'] == 'mitosis': i0 = int(e['t'] * SR); env[i0:min(N, i0 + int(17 * SR))] = 0.55
from scipy.ndimage import uniform_filter1d
env = uniform_filter1d(env, int(0.8 * SR)); out += bedb * env[:, None]
for e in log:
    x = load(e['name']); a = (e['pan'] + 1) * np.pi / 4
    x = x * e['gain'] * np.array([np.cos(a) * 1.414, np.sin(a) * 1.414], np.float32)
    i = int(e['t'] * SR)
    if i >= N: continue
    n = min(len(x), N - i); out[i:i + n] += x[:n]
pk = np.abs(out).max(); out *= 10 ** (-1.2 / 20) / pk
fade = int(0.6 * SR); out[-fade:] *= np.linspace(1, 0, fade)[:, None]
sf.write('/home/claude/spawn/audio/floor_mix.wav', out, SR)
print('events', len(log), [e['name'] for e in log][:12])
