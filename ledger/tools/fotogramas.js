// VØID_LOOM · LEDGER — fotogramas sin texto para la web (void-loom/img), sacados de la propia película.
// Uso: node tools/fotogramas.js [segundos separados por comas=15.2,6.2,19.2]
// Guarda void-loom/img/ledger.jpg, ledger-2.jpg, ledger-3.jpg a 1600×900 (JPG calidad 80).
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript' };
(async () => {
  const ts = (process.argv[2] || '15.2,6.2,19.2').split(',').map(Number);
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage();
  await p.route('http://labs.local/**', (r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  await p.goto('http://labs.local/ledger/pelicula.html?w=1600&h=900'); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 600000 });
  const orden = ts.map((t, i) => [t, i]).sort((a, c) => a[0] - c[0]);           // la película solo avanza
  for (const [t, i] of orden) {
    const data = await p.evaluate((s) => document.getElementById('v').toDataURL('image/jpeg', 0.8) && window.frame(s) && document.getElementById('v').toDataURL('image/jpeg', 0.8), t);
    const out = path.join(RAIZ, 'void-loom', 'img', 'ledger' + (i ? '-' + (i + 1) : '') + '.jpg');
    fs.writeFileSync(out, Buffer.from(data.split(',')[1], 'base64')); console.log(t, '→', path.relative(RAIZ, out));
  }
  await b.close();
})();
