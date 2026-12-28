// VØID_LOOM · VEIL — rueda la película (pelicula.html) frame a frame, con su sonido.
// Sirve la carpeta del repo dentro del propio navegador (http://labs.local/...), sin servidor aparte.
// Uso: node veil/tools/rueda.js "veil/pelicula.html?w=1080&h=1920" <salida.mp4> [fps=30] [solo-audio|desde,hasta]
// Necesita playwright y ffmpeg.
// Con GPU (recomendado): GPU=1 node veil/tools/rueda.js "veil/pelicula.html?w=1080&h=1920" VEIL-reel.mp4 30
const { chromium } = require(process.env.PW || 'playwright');
const { spawn } = require('child_process');
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
(async () => {
  const [ruta, out, fps = '30', extra] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, headless: !process.env.GPU,
    // GPU=1: usa la tarjeta gráfica real (Mac/Windows), sin teselas; sin GPU, SwiftShader por software (muy lento)
    args: process.env.GPU ? ['--ignore-gpu-blocklist', '--enable-gpu-rasterization', ...(process.platform === 'darwin' ? ['--use-angle=metal'] : [])] : ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.route('http://labs.local/**', (r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  p.on('pageerror', (e) => console.log('[err]', e.message));
  await p.goto('http://labs.local/' + ruta, { waitUntil: 'commit', timeout: 0 }); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 0 });
  const dur = await p.evaluate(() => window.DUR);
  fs.writeFileSync(out.replace(/\.mp4$/, '.score.json'), JSON.stringify(await p.evaluate(() => window.score)));
  const wav = out.replace(/\.mp4$/, '.wav');
  fs.writeFileSync(wav, Buffer.from(await p.evaluate(() => window.audio()), 'base64')); console.log('audio', wav);
  if (extra === 'solo-audio') { await b.close(); return; }
  const [a, z] = extra ? extra.split(',').map(Number) : [0, dur];
  const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', fps, '-c:v', 'mjpeg', '-i', '-', '-ss', String(a), '-i', wav, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', process.env.CRF || '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', '-movflags', '+faststart', out]);
  const n0 = Math.round(a * +fps), n1 = Math.round(z * +fps), t0 = Date.now();
  if (n0 > 0) await p.evaluate(([a, f]) => window.calienta && window.calienta(a, f), [a, +fps]);
  for (let i = n0; i < n1; i++) {
    const data = await p.evaluate((s) => window.frame(s), i / +fps);
    if (!ff.stdin.write(Buffer.from(data.split(',')[1], 'base64'))) await new Promise((r) => ff.stdin.once('drain', r));
    if ((i - n0) % 60 === 0) console.log(i, '/', n1, Math.round((Date.now() - t0) / 1000) + ' s');
  }
  ff.stdin.end(); await new Promise((r) => ff.on('close', r)); await b.close(); console.log('ok', out);
})();
