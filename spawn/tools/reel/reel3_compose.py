# Monta el Reel: pieza (fotogramas de la app) → firma VØID_LOOM en violeta, con fundido aditivo de 0,6 s
import numpy as np, os, subprocess
from PIL import Image
FPS = 24; T0 = 8 * 60 / 104 * 4; i0 = int(round(T0 * FPS))           # la firma entra al acabar el compás 8
piece = sorted(os.listdir('reel3_frames')); sting = sorted(os.listdir('sting_frames'))
os.makedirs('reel3_out', exist_ok=True)
n = i0 + len(sting)
for i in range(n):
    out = np.zeros((1920, 1080, 3), np.float32)
    if i < len(piece):
        fade = 1.0 if i < i0 else max(0.0, 1 - (i - i0) / (0.6 * FPS))
        if fade > 0: out += np.asarray(Image.open(f'reel3_frames/{piece[i]}').convert('RGB'), np.float32) * fade
    if i >= i0: out += np.asarray(Image.open(f'sting_frames/{sting[i - i0]}').convert('RGB'), np.float32)
    Image.fromarray(np.clip(out, 0, 255).astype(np.uint8)).save(f'reel3_out/r{i:04d}.jpg', quality=95)
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', 'reel3_out/r%04d.jpg', '-i', '../audio/reel_audio.wav',
                '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '17', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '320k', '-shortest',
                '-movflags', '+faststart', '../SPAWN_reel_v3.mp4'], check=True)
print('frames', n, 'dur', n / FPS)
