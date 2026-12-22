// node was/tools/rueda.js "was/pelicula.html?w=1080&h=1920&fps=24" carpeta [desde] [hasta]
// Rueda la película fotograma a fotograma (determinista: cada fotograma depende solo de su número) a JPEG. El sonido se monta aparte.
const { chromium } = require('playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const url = process.argv[2], dir = process.argv[3] || 'reel'; fs.mkdirSync(dir, { recursive: true });
  const fps = +(new URL('http://x/' + url).searchParams.get('fps') || 24);
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage(); p.on('pageerror', (e) => console.log('ERROR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log(m.text()); });
  await p.goto('http://localhost:8765/' + url); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 600000 });
  const G = await p.evaluate(() => window.GUION), N = Math.round(G.dur * fps);
  const desde = +(process.argv[4] || 0), hasta = Math.min(N, +(process.argv[5] || N));
  for (let i = desde; i < hasta; i++) {
    const f = path.join(dir, String(i).padStart(5, '0') + '.jpg'); if (fs.existsSync(f)) continue;
    const j = await p.evaluate((i) => window.render(i), i); fs.writeFileSync(f, Buffer.from(j.split(',')[1], 'base64'));
    if (i % 24 === 0) console.log('fotograma', i, '/', N);
  }
  await b.close(); console.log('listo', desde, hasta);
})();
