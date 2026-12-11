// node pathogen/tools/foto.js "plano=HERIDA&t=8&w=1600&h=900" salida.png
const { chromium } = require('playwright');
const path = require('path');
(async () => {
  const q = process.argv[2] || '', out = process.argv[3] || 'foto.png';
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const p = await b.newPage({ viewport: { width: 400, height: 300 } });
  p.on('console', (m) => { if (m.type() === 'error') console.log('consola:', m.text().slice(0, 900)); });
  await p.goto('http://localhost:8765/pathogen/tools/foto.html?' + q, { waitUntil: 'commit', timeout: 600000 });
  await p.waitForFunction(() => document.title === 'LISTO' || document.title.startsWith('ERROR'), null, { timeout: 600000 });
  const t = await p.title(); if (t !== 'LISTO') { console.log(t); process.exit(1); }
  const data = await p.evaluate(() => document.getElementById('o').toDataURL('image/png'));
  require('fs').writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); console.log('ok', out);
  await b.close();
})();
