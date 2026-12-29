// Fotogramas de OVERHEAD 7 sin servidor. Uso: PW=<playwright-core> node overhead/tools/hojas.js <salida> <w> <h> <ISO,ISO,…>   ·   … saltos <ISO> (mide cortes en una vuelta)
const { chromium } = require(process.env.PW || 'playwright-core'), fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..'), [, , OUT, A, B, C] = process.argv;
const MIME = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.mp3': 'audio/mpeg' };
(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  await p.route('http://localhost:8765/**', (r) => { const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname)); if (!fs.existsSync(f)) return r.fulfill({ status: 404, body: '' }); r.fulfill({ status: 200, body: fs.readFileSync(f), headers: { 'content-type': MIME[path.extname(f)] || 'text/plain' } }); });
  p.on('pageerror', e => console.log('ERR', e.message)); p.on('console', m => m.type() === 'error' && console.log('C', m.text().slice(0, 700)));
  await p.goto('http://localhost:8765/tools/hojas.html'); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 90000 });
  if (A === 'saltos') {
    const r = await p.evaluate(async (iso) => { const t0 = Date.parse(iso); await window.foto(iso, 320, 180); const c = document.createElement('canvas'); c.width = 80; c.height = 45; const x = c.getContext('2d', { willReadFrequently: true });
      const im = (u) => new Promise(r => { const i = new Image(); i.onload = () => { x.drawImage(i, 0, 0, 80, 45); r(x.getImageData(0, 0, 80, 45).data.slice()); }; i.src = u; }); let a = null; const o = [];
      for (let k = 0; k < 520; k++) { const d = await im(window.sigue(t0 + k * 200)); let s = 0, l = 0; for (let i = 0; i < d.length; i++) { if (a) s += Math.abs(d[i] - a[i]); if (i % 4 < 3) l += d[i]; } if (a) o.push([+window.info.t.toFixed(1), +(s / d.length).toFixed(2), +(l / d.length * 4 / 3).toFixed(1)]); a = d; } return o; }, B);
    const v = r.map(e => e[1]).sort((a, b) => a - b); console.log('mediana', v[v.length >> 1], 'p95', v[Math.floor(v.length * .95)], '\npicos', r.slice().sort((a, b) => b[1] - a[1]).slice(0, 10).map(e => e[0] + 's:' + e[1]).join('  '), '\nluz cada 4 s', r.filter((e, i) => i % 20 === 0).map(e => e[0] + ':' + e[2]).join(' '));
  } else for (const iso of C.split(',')) { const u = await p.evaluate(([i, w, h]) => window.foto(i, w, h), [iso, +A, +B]); const f = path.join(OUT, iso.replace(/[:.]/g, '') + '.jpg'); fs.writeFileSync(f, Buffer.from(u.split(',')[1], 'base64')); console.log(f, JSON.stringify(await p.evaluate(() => window.info))); }
  await b.close();
})();
