// VØID_LOOM · UNVISITED — rueda la película de validación (pelicula.html) frame a frame, con su sonido.
// Uso: node tools/rueda.js <url de pelicula.html con parámetros> <salida.mp4> [fps=30] [solo-audio]
// Necesita playwright y ffmpeg. Sirve la carpeta del repo con un servidor local (p. ej. python3 -m http.server).
const { chromium } = require(process.env.PW || 'playwright');
const { spawn } = require('child_process');
const fs = require('fs');
(async () => {
  const [url, out, fps = '30', solo] = process.argv.slice(2);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('[err]', e.message));
  await p.goto(url); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 600000 });
  const dur = +(new URL(url).searchParams.get('dur') || 60);
  fs.writeFileSync(out.replace(/\.mp4$/, '.score.json'), JSON.stringify(await p.evaluate(() => window.score)));
  const wav = out.replace(/\.mp4$/, '.wav');
  fs.writeFileSync(wav, Buffer.from(await p.evaluate(() => window.audio()), 'base64')); console.log('audio', wav);
  if (solo) { await b.close(); return; }
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '20', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
  const n = Math.round(dur * +fps), t0 = Date.now();
  for (let i = 0; i < n; i++) {
    const data = await p.evaluate((s) => window.frame(s), i / +fps);
    if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if (i % 150 === 0) console.log(i, '/', n, Math.round((Date.now() - t0) / 1000) + ' s');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('ok', out);
})();
