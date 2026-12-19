const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const [w, h, fps] = [1080, 1920, 24];
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  await page.goto(`http://localhost:8765/app/index.html?w=${w}&h=${h}&capture=1`);
  await page.waitForFunction(() => document.title === 'READY', null, { timeout: 300000 });
  const DUR = await page.evaluate(() => SPAWN.DUR);
  const NF = Math.ceil(DUR * fps); const t0 = Date.now();
  for (let i = 0; i < NF; i++) {
    const url = await page.evaluate(([t, i]) => { frameAt(t, i); return document.querySelector('canvas').toDataURL('image/jpeg', 0.95); }, [i / fps, i]);
    fs.writeFileSync(`reel_frames/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64'));
    if (i % 24 === 0) console.log(i, '/', NF, ((Date.now() - t0) / 1000).toFixed(0) + 's');
  }
  console.log('DONE', NF); await browser.close();
})();
