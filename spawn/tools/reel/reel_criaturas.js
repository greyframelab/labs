// Fotogramas del Reel desde la app (vertical 1080×1920, sin columna de código), reloj virtual. Dos procesos: node reel_ser.js <resto> <módulo>
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const fs = require('fs');
(async () => { const [w, h, fps] = [1080, 1920, 24], r = +(process.argv[2] || 0), m = +(process.argv[3] || 1), out = 'reel5_frames'; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const p = await b.newPage({ viewport: { width: w, height: h } }); p.on('pageerror', e => console.log('pageerror:', e.message));
  await p.goto(`http://localhost:8765/app/ser_app.html?w=${w}&h=${h}&virtual=1&reel=1&linea=0`); await p.waitForFunction(() => document.title === 'READY', null, { timeout: 120000 });
  await p.evaluate(async () => { SALA.setNow(0); await SALA.reelSchedule(); }); const NF = Math.ceil(8 * 4 * 60 / 104 * fps) + 16, t0 = Date.now();
  for (let i = 0; i < NF; i++) { const mine = i % m === r; const url = await p.evaluate(([t, mine]) => { SALA.skip = !mine; SALA.setNow(t); SALA.frame(); return mine ? document.querySelector('canvas').toDataURL('image/jpeg', 0.94) : null; }, [i / fps, mine]);
    if (mine) fs.writeFileSync(`${out}/f${String(i).padStart(4, '0')}.jpg`, Buffer.from(url.split(',')[1], 'base64')); if (i % 40 === 0) console.log(i, '/', NF, ((Date.now() - t0) / 1000).toFixed(0) + 's'); }
  console.log('DONE'); await b.close(); })();
