// VØID_LOOM · VEIL — captura de prueba de una página de la pieza (consola o salida) con Playwright.
// Sirve la carpeta del repo dentro del propio navegador (http://labs.local/...), sin servidor aparte.
// Uso: node tools/captura.js <ruta, p. ej. veil/index.html?simulado> <salida.png> [espera ms=20000] [ancho=1600] [alto=900]
const { chromium } = require(process.env.PW || 'playwright');
const fs = require('fs'), path = require('path');
const RAIZ = path.join(__dirname, '..', '..');
const TIPOS = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.png': 'image/png', '.mp3': 'audio/mpeg' };
(async () => {
  const [ruta, out, wait = '20000', w = '1600', h = '900'] = process.argv.slice(2);
  const b = await chromium.launch({ executablePath: process.env.CHROME || undefined, args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: +w, height: +h } });
  await p.route('http://labs.local/**', (r) => {
    const f = path.join(RAIZ, decodeURIComponent(new URL(r.request().url()).pathname));
    if (!f.startsWith(RAIZ) || !fs.existsSync(f)) return r.fulfill({ status: 404, body: '' });
    r.fulfill({ status: 200, contentType: TIPOS[path.extname(f)] || 'application/octet-stream', body: fs.readFileSync(f) });
  });
  p.on('pageerror', (e) => console.log('[err]', e.message));
  p.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') console.log('[' + m.type() + ']', m.text().slice(0, 300)); });
  await p.goto('http://labs.local/' + ruta); await p.waitForTimeout(+wait); await p.screenshot({ path: out }); await b.close(); console.log('ok', out);
})();
