const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const [w, h, fps, DUR] = [1920, 1080, 24, 20.5];
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto(`http://localhost:8765/app/sala.html?w=${w}&h=${h}&virtual=1`);
  await page.waitForFunction(() => document.title === 'READY', null, { timeout: 300000 });
  // los últimos nacimientos reales de la grabación, en 20 s (como el primer sondeo en sala)
  await page.evaluate(() => { SALA.setNow(0); const toS = s => { const [h, m, x] = s.split(':').map(Number); return (h * 3600 + m * 60 + x) * 1000; };
    SALA.schedule(SPAWN_DATA.map(d => ({ id: d.id, c: toS(d.t) })), 0.6, 19); });
  fs.mkdirSync('floor_frames', { recursive: true });
  const NF = Math.ceil(DUR * fps);
  for (let i = 0; i < NF; i++) {
    const url = await page.evaluate(t => { SALA.setNow(t); SALA.frame(); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); }, i / fps);
    fs.writeFileSync(`floor_frames/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    if (i % 48 === 0) console.log(i, '/', NF);
  }
  fs.writeFileSync('floor_audiolog.json', JSON.stringify(await page.evaluate(() => AUDIOLOG)));
  console.log('DONE'); await browser.close();
})();
