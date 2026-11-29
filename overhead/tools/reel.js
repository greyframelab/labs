// Reel de Instagram de OVERHEAD (9:16, 30 fps): un montaje de momentos reales de la VIGILIA + la firma de VØID_LOOM.
// Cada tramo es lo que la sala vio (o verá) en ese instante con la MEMORIA; imagen y sonido salen del mismo director.
// Uso: PW=… node tools/reel.js <carpeta> [fotos|audio|video|monta]
const { chromium } = require(process.env.PW || 'playwright-core');
const fs = require('fs'), path = require('path'), { execSync } = require('child_process');
const FPS = +(process.env.FPS || 30), W = +(process.env.W || 1080), H = +(process.env.H || 1920), PRE = 1, PRE_AUDIO = 8, URL0 = 'http://localhost:' + (process.env.PUERTO || 8765) + '/';
const TRAMOS = [   // plano: el encuadre de la VIGILIA que se elige para ese tramo (el dato es el real de ese instante)
  { t: '2026-11-28T16:59:27.850Z', dur: 5.6, que: 'OBJETO' },                           // el destello real de STARLINK-2750 en el cénit
  { t: '2026-11-28T16:45:41.000Z', dur: 6, que: 'TELESCOPIO', plano: 'TELESCOPIO' },  // desde la sala: la máquina cruza las estrellas
  { t: '2026-11-28T17:01:24.000Z', dur: 5, que: 'CERCA', plano: 'CERCA' },            // de cerca, sobre las luces de las ciudades
  { t: '2026-11-28T17:13:02.000Z', dur: 7, que: 'TELAR', plano: 'TELAR' },            // el telar: las órbitas reales como hilos
  { t: '2026-11-28T17:20:06.000Z', dur: 8, que: 'CUENTA' },                           // la cámara se aleja y cuenta
  { t: '2026-11-28T23:00:19.000Z', dur: 13, que: 'DUEÑO' },                           // silencio, solo un dueño, "LAS ESTRELLAS NO TENÍAN DUEÑO."
];
const ARGS = ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--autoplay-policy=no-user-gesture-required'];
const iso = (ms) => new Date(ms).toISOString();
(async () => {
  const out = process.argv[2], modo = process.argv[3] || 'fotos', solo = process.env.TRAMO; fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ARGS });
  for (let k = 0; k < TRAMOS.length; k++) { if (solo !== undefined && +solo !== k) continue; const T = TRAMOS[k], t0 = Date.parse(T.t);
    if (modo === 'fotos' || modo === 'video') {
      const p = await b.newPage({ viewport: { width: W, height: H } }); p.on('pageerror', e => console.log('ERR', e.message));
      await p.goto(URL0 + 'vigilia.html?w=' + W + '&h=' + H + '&t=' + iso(t0 - PRE * 1000) + (T.plano ? '&plano=' + T.plano : '')); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 0 });
      const dir = out + '/t' + k; fs.mkdirSync(dir, { recursive: true });
      const guarda = (u, i) => fs.writeFileSync(dir + '/f' + String(i).padStart(5, '0') + '.jpg', Buffer.from(u.split(',')[1], 'base64'));
      if (modo === 'fotos') for (const x of [T.dur * .3, T.dur * .8]) { let u; for (let s = x - .4; s <= x + 1e-6; s += 1 / FPS) u = await p.evaluate(s => window.frame(s), PRE + s); guarda(u, Math.round(x * FPS)); }
      else {   // DESDE/HASTA (frames del tramo): para retomar o repartir un tramo largo; cada trozo arranca con 1 s de rodaje
        const d0 = +(process.env.DESDE || 0), d1 = +(process.env.HASTA || 1e9), n = Math.round((PRE + T.dur) * FPS);
        for (let i = Math.max(0, d0); i < Math.min(n, d1 + PRE * FPS); i++) { const s = i / FPS, u = await p.evaluate(s => window.frame(s), s); const j = i - PRE * FPS;
          if (j >= d0 && j < d1 && !fs.existsSync(dir + '/f' + String(j).padStart(5, '0') + '.jpg')) guarda(u, j); } }
      console.log('imagen', k, T.que); await p.close(); }
    if (modo === 'audio') {
      const p = await b.newPage(); p.on('pageerror', e => console.log('ERR', e.message));
      await p.goto(URL0 + 'escucha.html?t=' + iso(t0 - PRE_AUDIO * 1000) + '&dur=' + (PRE_AUDIO + T.dur + 1)); await p.waitForFunction(() => document.title === 'LISTO', null, { timeout: 0 });
      // los clics de la cuenta salen del recuento real, frame a frame
      const ev = await p.evaluate(([a, d]) => { for (let s = -1; s < d; s += 1 / 30) window.D.frame(a + s * 1000); return window.D.eventos.filter(e => e.tipo === 'cuenta'); }, [t0, T.dur]);
      const r = await p.evaluate(e => window.wav(e), ev); fs.writeFileSync(out + '/a' + k + '.wav', Buffer.from(r.b64, 'base64')); console.log('audio', k, T.que, 'pico', r.pico.toFixed(2), 'cuentas', ev.length); await p.close(); }
  }
  await b.close();
})();
