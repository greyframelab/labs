const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
(async () => { const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome' }); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  p.on('pageerror', e => console.log('pageerror', e.message));
  await p.goto('http://localhost:8765/app/sting.html'); await p.waitForFunction(() => document.title === 'LISTO');
  const dur = await p.evaluate(() => VL.STING_DUR); fs.mkdirSync('sting_frames', { recursive: true });
  for (let i = 0; i < Math.ceil(dur * 24); i++) { const u = await p.evaluate(t => renderSting(t), i / 24); fs.writeFileSync(`sting_frames/s${String(i).padStart(4, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')); }
  console.log('DONE', dur); await b.close(); })();
