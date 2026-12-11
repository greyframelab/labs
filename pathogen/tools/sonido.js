// node pathogen/tools/sonido.js "dur=48&m=6,30&c=22" salida.wav
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch(); const p = await b.newPage();
  p.on('pageerror', (e) => console.log('ERROR', e.message));
  await p.goto('http://localhost:8765/pathogen/tools/sonido.html?' + (process.argv[2] || ''));
  await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 600000 });
  require('fs').writeFileSync(process.argv[3] || 'sonido.wav', Buffer.from(await p.evaluate(() => window.WAV), 'base64')); console.log('ok'); await b.close();
})();
