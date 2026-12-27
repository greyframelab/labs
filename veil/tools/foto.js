// VØID_LOOM · VEIL — saca un fotograma de tools/foto.html con Playwright (sin servidor: sirve el repo dentro del navegador).
// Uso: node veil/tools/foto.js "<consulta, p. ej. plano=BOVEDA&w=1920&h=1080>" <salida.png>
// ?plano: HOGAR, ANILLO, BOVEDA, PIEL, FLANCO, NARIZ o COLA. Sin GPU también vale.
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png' };
(async () => {
  const [q, out] = process.argv.slice(2);
  const u = new URLSearchParams(q), w = +(u.get('w') || 1920), h = +(u.get('h') || 1080);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.route('http://labs.local/**', (r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  p.on('pageerror', (e) => console.log('[err]', e.message));
  p.on('console', (m) => { if (m.type() === 'error') console.log('[error]', m.text().slice(0, 400)); });
  await p.goto('http://labs.local/veil/tools/foto.html?' + q, { waitUntil: 'commit', timeout: 0 });
  await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 0 });
  await p.screenshot({ path: out }); await b.close(); console.log('ok', out);
})();
