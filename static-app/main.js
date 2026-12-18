// VØID_LOOM · STATIC FLOOR · app de escritorio
// Envuelve static/ en una app para Windows y Mac:
// · el espectro de radio llega en directo de receptores públicos KiwiSDR (lista pública de kiwisdr.com vía rx.linkfanel.net);
//   la app se conecta por WebSocket al waterfall (solo lectura, una plaza) y la pieza lo recoge por el puente static://api/wf
// · NOISE FLOOR: además escucha en AM la voz más fuerte del aire (la frecuencia la pide la pieza) por el canal de audio
//   del mismo receptor (una plaza más); la pieza la recoge por static://api/au
// · cada pocos minutos salta a otro receptor de otro lugar del mundo; si un receptor corta o está lleno, prueba otro
// · consola en la pantalla principal; SALIDA sola, a pantalla completa, en el proyector
// · modo instalación: arranca sola, abre la salida en el proyector y no se cierra con Escape
'use strict';
const { app, BrowserWindow, protocol, net, session, screen, Menu, dialog, powerSaveBlocker, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');   // portátiles con dos gráficas: usa la potente
app.commandLine.appendSwitch('enable-gpu-rasterization');      // los lienzos 2D (textos, capas) también en la gráfica
const ANGLES = process.platform === 'win32' ? ['', 'gl', 'd3d11on12', 'vulkan'] : [''];
const GPU_FILE = (() => { try { return path.join(app.getPath('userData'), 'grafico.json'); } catch (e) { return null; } })();
// el modo gráfico de reserva se guarda en disco y se quedaba para siempre aunque el fallo no fuera de la gráfica.
// MODO_V: al subirlo (esta versión), cada ordenador vuelve a probar el modo por defecto, el más rápido
const MODO_V = 2;
const gpu = (() => { try { const g = JSON.parse(fs.readFileSync(GPU_FILE, 'utf8')); return g.v === MODO_V ? g : { i: 0 }; } catch (e) { return { i: 0 }; } })();
if (ANGLES[gpu.i]) app.commandLine.appendSwitch('use-angle', ANGLES[gpu.i]);
protocol.registerSchemesAsPrivileged([{ scheme: 'static', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);
if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const CFG_FILE = path.join(app.getPath('userData'), 'ajustes.json');
const cfg = Object.assign({ instalacion: false }, (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch (e) { return {}; } })());
const saveCfg = () => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} };
const INSTALL = cfg.instalacion || process.argv.includes('--instalacion');
const pageURL = () => 'static://app/index.html' + (INSTALL ? '?instalacion' : '');
let win = null, quitting = false;

// ---------------------------------------------------------------- KiwiSDR
const LISTA = 'http://rx.linkfanel.net/kiwisdr_com.js';
const MIN_POR_RECEPTOR = 8;          // minutos con cada receptor antes de saltar a otro lugar
const FPS = 8;                       // filas por segundo que se guardan (la pieza graba una por semicorchea)
const K = { lista: [], usados: new Set(), rx: null, ws: null, n: 0, filas: [], vivo: false, error: 'CONECTANDO', desde: 0, fallos: 0, ultFila: 0, ka: null, ruta: '/ws/kiwi' };
async function cargaLista() {
  try {
    const t = await (await net.fetch(LISTA, { headers: { 'user-agent': 'VOID_LOOM-STATIC/1.0 (greyframelab.github.io/labs)' } })).text();
    const arr = JSON.parse(t.slice(t.indexOf('['), t.lastIndexOf(']') + 1).replace(/,\s*\]$/, ']'));
    K.lista = arr.filter((r) => r.offline === 'no' && r.status === 'active' && r.url && /^http:\/\//.test(r.url)
      && (+r.users) < (+r.users_max) - 1 && /^0-3\d{7}$/.test(r.bands || '')).map((r) => ({ url: r.url, name: r.name || '', loc: r.loc || '', gps: r.gps || '' }));
  } catch (e) { K.error = 'SIN LISTA DE RECEPTORES'; }
}
function elige() {
  let c = K.lista.filter((r) => !K.usados.has(r.url)); if (!c.length) { K.usados.clear(); c = K.lista; }
  // preferir otro país que el anterior
  const prev = K.rx ? String(K.rx.loc).split(',').pop().trim() : '';
  const otros = c.filter((r) => String(r.loc).split(',').pop().trim() !== prev); if (otros.length) c = otros;
  return c[Math.floor(Math.random() * c.length)] || null;
}
function cierra() { cierraAu(); clearInterval(K.ka); if (K.ws) { try { K.ws.onclose = null; K.ws.close(); } catch (e) {} } K.ws = null; K.vivo = false; }
function conecta(rx, reintento = false) {
  cierra(); if (!rx) { K.error = 'SIN RECEPTOR LIBRE'; return; }
  if (!reintento) { K.rx = rx; K.desde = Date.now(); K.usados.add(rx.url); K.fallos = 0; }
  const host = rx.url.replace(/^http:\/\//, '').replace(/\/$/, '');
  K.ts = Date.now(); let ws; try { ws = new WebSocket(`ws://${host}${K.ruta}/${K.ts}/W/F`); } catch (e) { return siguiente(); }
  ws.binaryType = 'arraybuffer'; K.ws = ws; K.error = 'CONECTANDO';
  ws.onopen = () => { for (const m of ['SET auth t=kiwi p=#', 'SET zoom=0 start=0', 'SET maxdb=-10 mindb=-110', 'SET wf_speed=4', 'SET wf_comp=0', 'SET interp=13', 'SET ident_user=VOID_LOOM_STATIC']) ws.send(m);
    setTimeout(() => sintoniza(A.khz || 9420), 400);
    K.ka = setInterval(() => { try { ws.send('SET keepalive'); } catch (e) {} }, 5000); };
  ws.onmessage = (e) => { const b = Buffer.from(e.data);
    if (b.toString('latin1', 0, 3) === 'MSG') { const m = b.toString('utf8', 4);
      if (/\bbadp=1\b|\btoo_busy=[1-9]|\bdown=1|\bredirect=/.test(m)) { K.error = 'RECEPTOR OCUPADO'; siguiente(); } return; }
    if (b.toString('latin1', 0, 3) !== 'W/F') return;
    const now = Date.now(); if (now - K.ultFila < 1000 / FPS) return; K.ultFila = now;
    K.vivo = true; K.error = ''; K.fallos = 0;
    K.filas.push(b.subarray(16, 16 + 1024).toString('base64')); K.n++; if (K.filas.length > 400) K.filas.splice(0, K.filas.length - 400); };
  ws.onerror = () => {};
  ws.onclose = () => { K.vivo = false;
    if (!K.n && K.ruta === '/ws/kiwi' && K.fallos === 0) { K.ruta = '/kiwi'; K.fallos++; return setTimeout(() => conecta(K.rx, true), 800); }   // firmware antiguo
    if (++K.fallos <= 4) return setTimeout(() => conecta(K.rx, true), 1500);    // algunos receptores cortan cada pocos segundos: reconectar
    siguiente(); };
}
// ---------------------------------------------------------------- audio AM de la voz dominante
const A = { ws: null, khz: 0, n: 0, trozos: [], sr: 12000, ka: null };
function cierraAu() { clearInterval(A.ka); if (A.ws) { try { A.ws.onclose = null; A.ws.close(); } catch (e) {} } A.ws = null; }
function sintoniza(khz) {
  if (!K.rx || !(khz > 100)) return;
  if (A.ws && A.ws.readyState === 1) { A.khz = khz; A.ws.send(`SET mod=am low_cut=-4900 high_cut=4900 freq=${khz.toFixed(3)}`); return; }
  cierraAu(); A.khz = khz;
  const host = K.rx.url.replace(/^http:\/\//, '').replace(/\/$/, '');
  let ws; try { ws = new WebSocket(`ws://${host}${K.ruta}/${K.ts || Date.now()}/SND`); } catch (e) { return; }
  ws.binaryType = 'arraybuffer'; A.ws = ws;
  ws.onopen = () => { for (const m of ['SET auth t=kiwi p=#', 'SET ident_user=VOID_LOOM_STATIC', 'SET compression=0', `SET mod=am low_cut=-4900 high_cut=4900 freq=${khz.toFixed(3)}`,
    'SET agc=1 hang=0 thresh=-100 slope=6 decay=1000 manGain=50', 'SET squelch=0 max=0', 'SET AR OK in=12000 out=44100']) ws.send(m);
    A.ka = setInterval(() => { try { ws.send('SET keepalive'); } catch (e) {} }, 5000); };
  ws.onmessage = (e) => { const b = Buffer.from(e.data), tag = b.toString('latin1', 0, 3);
    if (tag === 'MSG') { const m = b.toString('utf8', 4); const r = m.match(/sample_rate=([\d.]+)/); if (r) A.sr = Math.round(+r[1]);
      if (/audio_init|sample_rate/.test(m)) { try { ws.send('SET AR OK in=12000 out=44100'); } catch (e2) {} } return; }
    if (tag !== 'SND') return;
    const d = b.subarray(10), n = d.length >> 1, out = Buffer.alloc(n * 2);
    for (let i = 0; i < n; i++) out.writeInt16LE(d.readInt16BE(2 * i), 2 * i);       // el receptor manda big-endian
    A.trozos.push(out.toString('base64')); A.n++; if (A.trozos.length > 200) A.trozos.splice(0, A.trozos.length - 200); };
  ws.onerror = () => {};
  ws.onclose = () => { A.ws = null; };
}
async function siguiente() { K.ruta = '/ws/kiwi'; if (!K.lista.length) await cargaLista(); conecta(elige()); }
setInterval(() => { if (K.rx && Date.now() - K.desde > MIN_POR_RECEPTOR * 60000) siguiente(); }, 15000);
setInterval(cargaLista, 30 * 60000);

function serveLocal(req) {
  const u = new URL(req.url);
  // static://api/wf?desde=N: las filas nuevas del waterfall (solo lectura) y el receptor que escucha
  if (u.host === 'api') {
    const J = (o) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
    if (u.pathname === '/au') { const desde = +u.searchParams.get('desde') || 0, base = A.n - A.trozos.length;
      return J({ n: A.n, sr: A.sr, khz: A.khz, trozos: A.trozos.slice(Math.max(0, desde - base)).slice(-40) }); }
    if (u.pathname === '/sintoniza') { sintoniza(+u.searchParams.get('khz')); return J({ ok: true, khz: A.khz }); }
    if (u.pathname !== '/wf') return new Response('', { status: 404 });
    const desde = +u.searchParams.get('desde') || 0, base = K.n - K.filas.length;
    const filas = K.filas.slice(Math.max(0, desde - base)).slice(-60);
    return new Response(JSON.stringify({ n: K.n, filas, vivo: K.vivo, error: K.error, receptor: K.rx }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  }
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(WWW, p));
  if (!f.startsWith(path.normalize(WWW + path.sep))) return new Response('', { status: 403 });
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('', { status: 404 });
  return net.fetch(pathToFileURL(f).toString(), { bypassCustomProtocolHandlers: true });
}

// ---------------------------------------------------------------- pantallas
const displayOf = (w) => screen.getDisplayMatching(w.getBounds());
function external() { const cur = screen.getPrimaryDisplay(); return screen.getAllDisplays().find((d) => d.id !== cur.id) || null; }
function setFull(w, on) { if (process.platform === 'darwin') w.setSimpleFullScreen(on); else w.setFullScreen(on); }
function toggleFull() { const w = BrowserWindow.getFocusedWindow() || win; if (!w) return; setFull(w, process.platform === 'darwin' ? !w.isSimpleFullScreen() : !w.isFullScreen()); }
function moveNext() {
  const w = BrowserWindow.getFocusedWindow() || win; if (!w) return;
  const ds = screen.getAllDisplays(), cur = displayOf(w), next = ds[(ds.findIndex((d) => d.id === cur.id) + 1) % ds.length];
  setFull(w, false); setTimeout(() => { w.setBounds(next.bounds); setFull(w, true); }, 150);
}
function createWindow() {
  win = new BrowserWindow({ width: 1600, height: 960, minWidth: 1100, minHeight: 640, show: false, backgroundColor: '#000000', title: 'VØID_LOOM · STATIC FLOOR', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); });
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/salida\.html/.test(url)) { const d = external() || displayOf(win);
      return { action: 'allow', overrideBrowserWindowOptions: { x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height, frame: false, backgroundColor: '#000000', title: 'VØID_LOOM · STATIC FLOOR · SALIDA', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false } } }; }
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('did-create-window', (w) => { const d = external() || displayOf(win); w.setBounds(d.bounds); setFull(w, true);
    w.webContents.on('before-input-event', (e, i) => { if (i.key === 'Escape') e.preventDefault(); }); });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.loadURL(pageURL()); });
  win.webContents.on('console-message', (...args) => {
    const msg = typeof args[2] === 'string' ? args[2] : (args[0] && args[0].message) || '';
    if (!msg.includes('[STATIC_GPU_FALLO]') || gpu.tried) return; gpu.tried = true;
    if (gpu.i + 1 < ANGLES.length) { try { fs.writeFileSync(GPU_FILE, JSON.stringify({ i: gpu.i + 1, v: MODO_V })); } catch (e) {} setTimeout(() => { app.relaunch(); app.exit(0); }, 2500); }
  });
  win.on('close', (e) => { if (quitting) return; e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · STATIC FLOOR?', detail: 'Se paran la máquina y el sonido.' })
      .then((r) => { if (r.response === 0) { quitting = true; app.quit(); } }); });
  win.on('closed', () => { win = null; });
}
async function restartAsk(msg) {
  const a = await dialog.showMessageBox(win, { buttons: ['Reiniciar ahora', 'Más tarde'], defaultId: 0, cancelId: 1, message: msg, detail: 'Se aplica al reiniciar la app.' });
  if (a.response === 0) { quitting = true; app.relaunch(); app.quit(); }
}
function buildMenu() {
  const mac = process.platform === 'darwin';
  const t = [
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · STATIC FLOOR' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Static', submenu: [
      { label: 'Modo instalación (arranca sola y abre la salida en el proyector)', type: 'checkbox', checked: cfg.instalacion, click: (m) => { cfg.instalacion = m.checked; saveCfg(); restartAsk(m.checked ? 'Modo instalación activado' : 'Modo instalación desactivado'); } },
      { label: 'Abrir al encender el ordenador', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
      { label: 'Saltar a otro receptor ahora', accelerator: 'CmdOrCtrl+Shift+N', click: () => siguiente() },
      ...(mac ? [] : [{ type: 'separator' }, { label: 'Salir', accelerator: 'Ctrl+Q', click: () => (win ? win.close() : app.quit()) }]),
    ] },
    { role: 'editMenu', label: 'Edición' },
    { label: 'Pantalla', submenu: [
      { label: 'Pantalla completa sí / no', accelerator: 'CmdOrCtrl+Shift+F', click: toggleFull },
      { label: 'Mover a la siguiente pantalla', accelerator: 'CmdOrCtrl+Shift+M', click: moveNext },
    ] },
    { label: 'Ver', submenu: [
      { label: 'Recargar', accelerator: 'CmdOrCtrl+Shift+R', click: async () => {
        const a = await dialog.showMessageBox(win, { buttons: ['Recargar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Recargar STATIC FLOOR?', detail: 'La máquina y el sonido se cortan un momento.' });
        if (a.response === 0 && win) win.loadURL(pageURL()); } },
      { type: 'separator' },
      { label: 'Herramientas de desarrollo', accelerator: 'CmdOrCtrl+Alt+I', click: () => { const w = BrowserWindow.getFocusedWindow() || win; w && w.webContents.toggleDevTools(); } },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { quitting = true; cierra(); });
app.whenReady().then(async () => {
  const ses = session.defaultSession, allow = new Set(['screen-wake-lock', 'fullscreen']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm))); ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  protocol.handle('static', serveLocal);
  powerSaveBlocker.start('prevent-display-sleep');
  buildMenu(); createWindow();
  siguiente();
  await win.loadURL(pageURL());
});
