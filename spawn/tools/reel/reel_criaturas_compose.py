# Monta el Reel: fotogramas de la app → firma VØID_LOOM en violeta, con fundido aditivo de 0,6 s
import cv2, os, shutil, subprocess
FPS = 24; i0 = int(round(8 * 60 / 104 * 4 * FPS))
piece = sorted(os.listdir('reel5_frames')); sting = sorted(os.listdir('sting_frames'))
shutil.rmtree('reel5_out', ignore_errors=True); os.makedirs('reel5_out'); n = i0 + len(sting)
for i in range(n):
    o = f'reel5_out/r{i:04d}.jpg'
    if i < i0: os.link(f'reel5_frames/{piece[i]}', o); continue
    s = cv2.imread(f'sting_frames/{sting[i - i0]}'); k = max(0.0, 1 - (i - i0) / (0.6 * FPS))
    if k > 0 and i < len(piece): s = cv2.addWeighted(s, 1, cv2.imread(f'reel5_frames/{piece[i]}'), k, 0)
    cv2.imwrite(o, s, [cv2.IMWRITE_JPEG_QUALITY, 95])
subprocess.run(['ffmpeg', '-y', '-loglevel', 'error', '-framerate', str(FPS), '-i', 'reel5_out/r%04d.jpg', '-i', '../audio/reel_audio.wav', '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-maxrate', '24M', '-bufsize', '48M', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '320k', '-shortest', '-movflags', '+faststart', '../SPAWN_reel_v5.mp4'], check=True)
print('frames', n, 'dur', n / FPS)
