// node pathogen/tools/rueda.js "pathogen/pelicula.html?w=1280&h=720&fps=30" salida.mp4 [desde] [hasta] [solo-fotogramas]
// (se puede repartir en varios procesos por tramos: cada fotograma depende solo de t)
// Rueda la película fotograma a fotograma (determinista) y le pone el sonido offline del mismo motor.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
(async () => {
  const url = process.argv[2], out = process.argv[3] || 'pathogen.mp4', dir = out + '.frames';
  fs.mkdirSync(dir, { recursive: true });
  const fps = +(new URL('http://x/' + url).searchParams.get('fps') || 30);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto('http://localhost:8765/' + url); await p.waitForFunction(() => document.title === 'LISTO');
  const G = await p.evaluate(() => window.GUION), N = Math.round(G.dur * fps);
  const desde = +(process.argv[4] || 0), hasta = +(process.argv[5] || N);
  for (let i = desde; i < hasta; i++) {
    const j = await p.evaluate((i) => window.render(i), i);
    fs.writeFileSync(path.join(dir, String(i).padStart(5, '0') + '.jpg'), Buffer.from(j.split(',')[1], 'base64'));
    if (i % 30 === 0) console.log('fotograma', i, '/', N);
  }
  await b.close();
  if (process.argv[6] === 'solo-fotogramas') return;
  // sonido: el mismo motor, offline
  const b2 = await chromium.launch(); const q = await b2.newPage();
  await q.goto(`http://localhost:8765/pathogen/tools/sonido.html?dur=${G.dur}&m=${G.mordida}&c=${G.caida}&act=0.6${G.firma ? '&firma=' + G.fin : ''}`);
  await q.waitForFunction(() => document.title === 'LISTO', null, { timeout: 600000 });
  fs.writeFileSync(out + '.wav', Buffer.from(await q.evaluate(() => window.WAV), 'base64')); await b2.close();
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', String(fps), '-start_number', '0', '-i', path.join(dir, '%05d.jpg'), '-i', out + '.wav',
    '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '256k', '-shortest', out]);
  console.log('listo', out);
})();
