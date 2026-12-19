const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => {
  const [w, h, ts, pre] = [+process.argv[2], +process.argv[3], process.argv[4].split(','), process.argv[5] || 'st'];
  const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome',
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: w, height: h } });
  page.on('pageerror', e => console.log('pageerror:', e.message));
  page.on('console', m => { const s = m.text(); if (!/GPU stall|GL Driver/.test(s)) console.log('console:', s.slice(0, 200)); });
  await page.goto(`http://localhost:8765/app/index.html?w=${w}&h=${h}&capture=1&${process.argv[6] || ''}`);
  await page.waitForFunction(() => document.title === 'READY', null, { timeout: 300000 });
  for (const t of ts) {
    const t0 = Date.now();
    await page.evaluate(t => { frameAt(t, 0); }, +t);
    const url = await page.evaluate(() => document.querySelector('canvas').toDataURL('image/png'));
    require('fs').writeFileSync(`${pre}_${t}.png`, Buffer.from(url.split(',')[1], 'base64'));
    console.log('t', t, ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  await browser.close();
})();
