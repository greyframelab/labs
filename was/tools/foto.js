// node was/tools/foto.js "plano=FUE&u=6&w=1600&h=900&spp=4" salida.png [más pares…]   (sirve el repo en http://localhost:8765)
const { chromium } = require('playwright');
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  for (let k = 2; k < process.argv.length; k += 2) {
    const p = await b.newPage({ viewport: { width: 400, height: 300 } }); p.on('console', (m) => { if (m.type() === 'error') console.log('consola:', m.text().slice(0, 1500)); });
    await p.goto('http://localhost:8765/was/tools/foto.html?' + process.argv[k]); await p.waitForFunction(() => document.title === 'LISTO' || document.title.startsWith('ERROR'), null, { timeout: 600000, polling: 300 });
    const t = await p.title(); if (t !== 'LISTO') { console.log(t); continue; }
    const d = await p.evaluate(() => [document.getElementById('o').toDataURL('image/png'), JSON.stringify(window.INFO)]);
    require('fs').writeFileSync(process.argv[k + 1], Buffer.from(d[0].split(',')[1], 'base64')); console.log(process.argv[k + 1], d[1]); await p.close();
  }
  await b.close();
})();
