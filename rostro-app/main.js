// VØID_LOOM · ROSTRO · app de escritorio
// Envuelve rostro/ en una app para Windows y Mac que funciona sin internet:
// · abre en PELÍCULA: la obra ya renderizada. Se descarga una sola vez (698 MB) y luego funciona sin internet
// · EN DIRECTO (la cabeza calculada al momento y ESPEJO) va entero dentro de la app: no descarga nada
// · la cara del visitante se analiza en el ordenador, sin enviar ni guardar nada
// · cámara permitida sin preguntar (en Mac, el sistema pide permiso la primera vez)
// · fuerza la gráfica de alto rendimiento y no deja que el sistema frene la animación
// · modo instalación: arranca sola, con la SALIDA a pantalla completa en el proyector
// · capturas en Imágenes › VØID_LOOM ROSTRO
'use strict';
const { app, BrowserWindow, protocol, net, session, screen, Menu, dialog, powerSaveBlocker, shell, systemPreferences } = require('electron');
const path = require('path');
const crypto = require('crypto');
const { Readable } = require('stream');
const fs = require('fs');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
app.commandLine.appendSwitch('ignore-gpu-blocklist');
app.commandLine.appendSwitch('force_high_performance_gpu');   // portátiles con dos gráficas: usa la potente
app.commandLine.appendSwitch('enable-gpu-rasterization');
// MODO GRÁFICO: si la tarjeta no consigue preparar la materia con el modo por defecto (Direct3D en Windows),
// la app se reinicia sola probando otro (OpenGL, Vulkan…). El que funciona se queda guardado.
const ANGLES = process.platform === 'win32' ? ['', 'gl', 'd3d11on12', 'vulkan'] : [''];
const GPU_FILE = (() => { try { return require('path').join(app.getPath('userData'), 'grafico.json'); } catch (e) { return null; } })();
// el modo gráfico de reserva se guarda en disco y se quedaba para siempre aunque el fallo no fuera de la gráfica.
// MODO_V: al subirlo (esta versión), cada ordenador vuelve a probar el modo por defecto, el más rápido
const MODO_V = 2;
const gpu = (() => { try { const g = JSON.parse(require('fs').readFileSync(GPU_FILE, 'utf8')); return g.v === MODO_V ? g : { i: 0 }; } catch (e) { return { i: 0 }; } })();
if (ANGLES[gpu.i]) app.commandLine.appendSwitch('use-angle', ANGLES[gpu.i]);
protocol.registerSchemesAsPrivileged([{ scheme: 'rostro', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const CFG_FILE = path.join(app.getPath('userData'), 'ajustes.json');
const cfg = Object.assign({ instalacion: false, modo: 'auto' }, (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch (e) { return {}; } })());
const saveCfg = () => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} };
const INSTALL = cfg.instalacion || process.argv.includes('--instalacion');
// en instalación con proyector: consola en la pantalla principal y la SALIDA sola en el proyector
// la instalación arranca en PELÍCULA salvo que se elija el directo ('auto' es el valor de las versiones anteriores)
const MODO = cfg.modo === 'espejo' || cfg.modo === 'directo' ? cfg.modo : 'pelicula';
const pageURL = () => 'rostro://app/' + (INSTALL ? (MODO === 'pelicula' ? 'index.html?museo' : 'directo.html?museo&modo=' + (MODO === 'espejo' ? 'espejo' : 'auto')) : 'index.html');
const OUT_DIR = (kind) => path.join(app.getPath(kind === 'video' ? 'videos' : 'pictures'), 'VØID_LOOM ROSTRO');

let win = null, sal = null, quitting = false;   // consola y SALIDA

// ---------------------------------------------------------------- película
// Se baja a la carpeta de datos de la app. Si se corta, sigue donde iba; al acabar se comprueba entera antes de darla por buena.
const PELI = { url: process.env.ROSTRO_PELICULA_URL || 'https://github.com/greyframelab/labs/releases/download/rostro-pelicula-borrador/ROSTRO_pelicula_sala.mp4', bytes: 698393258, sha: 'd6293444a51ca1d8534f5b745a4959b31991a17553f735134d8c79cc905fe180' };
const PELI_F = path.join(app.getPath('userData'), 'pelicula-v1.mp4'), PELI_P = PELI_F + '.parte';
const tam = (f) => { try { return fs.statSync(f).size; } catch (e) { return -1; } };
const peli = { estado: tam(PELI_F) === PELI.bytes ? 'lista' : 'falta', bytes: Math.max(0, tam(PELI_P)), total: PELI.bytes, error: '' };
const huella = (f) => new Promise((ok, mal) => { const h = crypto.createHash('sha256'); fs.createReadStream(f).on('data', (d) => h.update(d)).on('end', () => ok(h.digest('hex'))).on('error', mal); });
async function comprobar(f) { peli.estado = 'comprobando'; if (tam(f) !== PELI.bytes || (await huella(f)) !== PELI.sha) throw new Error('El archivo no es la película o está dañado.'); }
async function bajar() {
  if (peli.estado === 'bajando' || peli.estado === 'comprobando' || peli.estado === 'lista') return;
  Object.assign(peli, { estado: 'bajando', error: '' }); let out = null;
  try {
    let ya = Math.max(0, tam(PELI_P)); if (ya > PELI.bytes) { fs.unlinkSync(PELI_P); ya = 0; }
    if (ya < PELI.bytes) {
      try { const e = fs.statfsSync(path.dirname(PELI_F)); if (e.bavail * e.bsize < PELI.bytes - ya + 2e8) throw new Error('No hay sitio en el disco: hacen falta 900 MB libres.'); } catch (e) { if (/sitio/.test(e.message)) throw e; }
      const corta = new AbortController(); let tic = Date.now(); const vela = setInterval(() => { if (Date.now() - tic > 30000) corta.abort(); }, 5000);   // 30 s sin recibir nada: se da por cortada
      try {
        const r = await net.fetch(PELI.url, { signal: corta.signal, headers: ya ? { Range: `bytes=${ya}-` } : {} });
        if (!r.ok) throw new Error(r.status === 404 ? 'La película todavía no está publicada.' : 'El servidor ha respondido ' + r.status + '.');
        if (r.status !== 206) ya = 0;
        out = fs.createWriteStream(PELI_P, { flags: ya ? 'a' : 'w' }); let fallo = null; out.on('error', (e) => { fallo = e; }); peli.bytes = ya;
        for await (const d of r.body) { if (fallo) throw fallo; tic = Date.now(); if (!out.write(d)) await new Promise((k) => { const f = () => { out.off('drain', f); out.off('error', f); k(); }; out.on('drain', f); out.on('error', f); }); peli.bytes += d.length; }
        await new Promise((ok, mal) => out.end((e) => (e ? mal(e) : ok()))); out = null;
      } finally { clearInterval(vela); }
      if (tam(PELI_P) < PELI.bytes) throw new Error('La descarga se ha cortado.');
    }
    try { await comprobar(PELI_P); } catch (e) { fs.unlinkSync(PELI_P); peli.bytes = 0; throw e; }
    fs.renameSync(PELI_P, PELI_F); peli.estado = 'lista';
  } catch (e) {
    if (out) out.end(); const m = String(e && e.message || e);
    Object.assign(peli, { estado: 'error', error: /ERR_|abort|network|fetch|cortado/i.test(m) ? 'Se ha cortado la conexión a internet.' : m }); console.error('película', m);
  }
}
// para un equipo de sala sin internet: la película se baja en otro ordenador y se trae en un disco
async function elegir() {
  const a = await dialog.showOpenDialog(win, { title: 'Elige ROSTRO_pelicula_sala.mp4', filters: [{ name: 'Vídeo', extensions: ['mp4'] }], properties: ['openFile'] });
  if (a.canceled || !a.filePaths[0]) return;
  try { peli.bytes = peli.total; await comprobar(a.filePaths[0]); await fs.promises.copyFile(a.filePaths[0], PELI_F + '.copia'); fs.renameSync(PELI_F + '.copia', PELI_F); peli.estado = 'lista'; }
  catch (e) { Object.assign(peli, { estado: 'error', bytes: Math.max(0, tam(PELI_P)), error: e.message }); }
}
async function servePeli(req, p) {
  const json = () => new Response(JSON.stringify(peli), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
  if (p === '/pelicula/estado') return json();
  if (p === '/pelicula/bajar' && req.method === 'POST') { bajar(); await new Promise((r) => setTimeout(r, 50)); return json(); }
  if (p === '/pelicula/elegir' && req.method === 'POST') { await elegir(); return json(); }
  if (p !== '/pelicula/sala.mp4' || peli.estado !== 'lista') return new Response('', { status: 404 });
  // por trozos: el vídeo pide solo la parte que necesita (saltos y bucle al momento)
  const n = tam(PELI_F), m = /bytes=(\d*)-(\d*)/.exec(req.headers.get('range') || ''); let a = 0, z = n - 1;
  if (m) { if (m[1]) { a = +m[1]; if (m[2]) z = Math.min(z, +m[2]); } else if (m[2]) a = Math.max(0, n - +m[2]); if (a > z) return new Response('', { status: 416, headers: { 'content-range': `bytes */${n}` } }); }
  const st = fs.createReadStream(PELI_F, { start: a, end: z, highWaterMark: 1 << 20 }); st.on('error', () => {});
  return new Response(Readable.toWeb(st), { status: m ? 206 : 200, headers: { 'content-type': 'video/mp4', 'accept-ranges': 'bytes', 'content-length': String(z - a + 1), ...(m ? { 'content-range': `bytes ${a}-${z}/${n}` } : {}) } });
}

function serveLocal(req) {
  const u = new URL(req.url);
  let p = decodeURIComponent(u.pathname);
  if (p.startsWith('/pelicula/')) return servePeli(req, p);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(WWW, p));
  if (!f.startsWith(path.normalize(WWW + path.sep))) return new Response('', { status: 403 });
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('', { status: 404 });
  return net.fetch(pathToFileURL(f).toString(), { bypassCustomProtocolHandlers: true });
}

// ---------------------------------------------------------------- pantalla
const displayOf = (w) => screen.getDisplayMatching(w.getBounds());
function external() {
  const cur = screen.getPrimaryDisplay();
  return screen.getAllDisplays().find((d) => d.id !== cur.id) || null;
}
function fullOn(d) {
  win.setBounds(d.bounds);
  if (process.platform === 'darwin') win.setSimpleFullScreen(true); else win.setFullScreen(true);
}
function toggleFull() {
  if (process.platform === 'darwin') win.setSimpleFullScreen(!win.isSimpleFullScreen());
  else win.setFullScreen(!win.isFullScreen());
}
function moveNext() {
  const ds = screen.getAllDisplays(), cur = displayOf(win);
  const next = ds[(ds.findIndex((d) => d.id === cur.id) + 1) % ds.length];
  if (process.platform === 'darwin') win.setSimpleFullScreen(false); else win.setFullScreen(false);
  setTimeout(() => fullOn(next), 150);
}
// en instalación, la obra va al proyector (o a la única pantalla) a pantalla completa
function placeInstall() { if (win && INSTALL && !external()) fullOn(screen.getPrimaryDisplay()); placeSalida(); }
// la SALIDA sigue al proyector: si se apaga y vuelve, o cambia de resolución, se recoloca a pantalla completa
function placeSalida() {
  if (!sal || sal.isDestroyed()) return;
  const d = external() || (win ? displayOf(win) : screen.getPrimaryDisplay()), b = sal.getBounds();
  if (b.x === d.bounds.x && b.y === d.bounds.y && b.width === d.bounds.width && b.height === d.bounds.height) return;
  if (process.platform === 'darwin') sal.setSimpleFullScreen(false); else sal.setFullScreen(false);
  setTimeout(() => { if (!sal || sal.isDestroyed()) return; sal.setBounds(d.bounds); if (process.platform === 'darwin') sal.setSimpleFullScreen(true); else sal.setFullScreen(true); }, 200);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 960, minWidth: 1100, minHeight: 640, show: false,
    backgroundColor: '#000000', title: 'VØID_LOOM · ROSTRO', autoHideMenuBar: true,
    frame: !(INSTALL && !external()), webPreferences: { backgroundThrottling: false },
  });
  win.once('ready-to-show', () => { if (INSTALL && !external()) placeInstall(); else win.maximize(); win.show(); });
  // PROYECTAR abre la ventana de salida: va sola al proyector (o a la pantalla actual) a pantalla completa
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (/salida(-pelicula)?\.html/.test(url)) {
      const d = external() || displayOf(win);
      return { action: 'allow', overrideBrowserWindowOptions: { x: d.bounds.x, y: d.bounds.y, width: d.bounds.width, height: d.bounds.height, frame: false, backgroundColor: '#000000', title: 'VØID_LOOM · ROSTRO · SALIDA', autoHideMenuBar: true, webPreferences: { backgroundThrottling: false } } };
    }
    if (/^https?:/.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  win.webContents.on('did-create-window', (w) => {
    if (sal && !sal.isDestroyed()) sal.destroy();   // solo una salida: si la anterior se colgó, esta la sustituye
    sal = w; w.on('closed', () => { if (sal === w) sal = null; });
    w.webContents.on('render-process-gone', () => { setTimeout(() => { if (!w.isDestroyed()) w.webContents.reload(); }, 1500); });
    const d = external() || displayOf(win);
    w.setBounds(d.bounds);
    if (process.platform === 'darwin') w.setSimpleFullScreen(true); else w.setFullScreen(true);
    w.webContents.on('before-input-event', (e, i) => { if (i.key === 'Escape') e.preventDefault(); });
  });
  // si la consola se cae, vuelve y arranca sola aunque no esté en modo instalación
  win.webContents.on('render-process-gone', () => { setTimeout(() => { if (win && !win.isDestroyed()) win.loadURL(INSTALL || !/directo\.html/.test(win.webContents.getURL()) ? pageURL() : 'rostro://app/directo.html?arranca=1'); }, 1000); });
  // la página avisa si la GPU no pudo preparar la cabeza: se prueba el siguiente modo gráfico
  win.webContents.on('console-message', (...args) => {
    const msg = typeof args[2] === 'string' ? args[2] : (args[0] && args[0].message) || '';
    if (!msg.includes('[ROSTRO_GPU_FALLO]') || gpu.tried) return;
    gpu.tried = true;
    if (gpu.i + 1 < ANGLES.length) {
      try { fs.writeFileSync(GPU_FILE, JSON.stringify({ i: gpu.i + 1, v: MODO_V })); } catch (e) {}
      setTimeout(() => { app.relaunch(); app.exit(0); }, 2500);
    }
  });
  if (INSTALL) win.webContents.on('before-input-event', (e, i) => { if (i.key === 'Escape') e.preventDefault(); });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · ROSTRO?', detail: 'Se apagan la obra y el sonido.' })
      .then((r) => { if (r.response === 0) { quitting = true; app.quit(); } });
  });
  win.on('closed', () => { win = null; });
}

// ---------------------------------------------------------------- menú
async function restartAsk(msg) {
  const a = await dialog.showMessageBox(win, { buttons: ['Reiniciar ahora', 'Más tarde'], defaultId: 0, cancelId: 1, message: msg, detail: 'Se aplica al reiniciar la app.' });
  if (a.response === 0) { quitting = true; app.relaunch(); app.quit(); }
}
function buildMenu() {
  const mac = process.platform === 'darwin';
  const t = [
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · ROSTRO' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Rostro', submenu: [
      { label: 'Modo instalación (arranca sola en el proyector)', type: 'checkbox', checked: cfg.instalacion, click: (m) => { cfg.instalacion = m.checked; saveCfg(); restartAsk(m.checked ? 'Modo instalación activado' : 'Modo instalación desactivado'); } },
      { label: 'La instalación arranca en', submenu: [
        ...[['pelicula', 'PELÍCULA (fluida en cualquier equipo)'], ['directo', 'EN DIRECTO (las piezas nacen solas; pide una gráfica potente)'], ['espejo', 'ESPEJO (copia la cara de quien tiene delante; pide una gráfica potente)']]
          .map(([id, label]) => ({ label, type: 'radio', checked: (cfg.modo === 'espejo' || cfg.modo === 'directo' ? cfg.modo : 'pelicula') === id, click: () => { cfg.modo = id; saveCfg(); if (INSTALL) restartAsk('La instalación arrancará en ' + label.split(' (')[0]); } })),
      ] },
      { label: 'Abrir al encender el ordenador', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
      { type: 'separator' },
      { label: 'Abrir carpeta de capturas', click: () => { fs.mkdirSync(OUT_DIR('png'), { recursive: true }); shell.openPath(OUT_DIR('png')); } },
      ...(mac ? [] : [{ type: 'separator' }, { label: 'Salir', accelerator: 'Ctrl+Q', click: () => (win ? win.close() : app.quit()) }]),
    ] },
    { role: 'editMenu', label: 'Edición' },
    { label: 'Pantalla', submenu: [
      { label: 'Pantalla completa sí / no', accelerator: 'CmdOrCtrl+Shift+F', click: toggleFull },
      { label: 'Mover a la siguiente pantalla', accelerator: 'CmdOrCtrl+Shift+M', click: moveNext },
    ] },
    { label: 'Ver', submenu: [
      { label: 'Recargar', accelerator: 'CmdOrCtrl+Shift+R', click: async () => {
        const a = await dialog.showMessageBox(win, { buttons: ['Recargar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Recargar ROSTRO?', detail: 'La obra y el sonido se cortan un momento.' });
        if (a.response === 0 && win) win.loadURL(INSTALL ? pageURL() : win.webContents.getURL());
      } },
      { type: 'separator' },
      { label: 'Herramientas de desarrollo', accelerator: 'CmdOrCtrl+Alt+I', click: () => win && win.webContents.toggleDevTools() },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

// ---------------------------------------------------------------- arranque
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { quitting = true; });

app.whenReady().then(async () => {
  const ses = session.defaultSession;
  const allow = new Set(['media', 'screen-wake-lock', 'fullscreen']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  ses.on('will-download', (e, item) => {
    const name = item.getFilename();
    const dir = OUT_DIR(/\.(mp4|webm)$/i.test(name) ? 'video' : 'png');
    try { fs.mkdirSync(dir, { recursive: true }); } catch (err) {}
    item.setSavePath(path.join(dir, name));
  });
  protocol.handle('rostro', serveLocal);
  if (process.platform === 'darwin') { try { await systemPreferences.askForMediaAccess('camera'); } catch (e) {} }
  powerSaveBlocker.start('prevent-display-sleep');
  buildMenu();
  createWindow();
  await win.loadURL(pageURL());
  screen.on('display-added', () => setTimeout(placeInstall, 800));
  screen.on('display-removed', () => setTimeout(placeInstall, 800));
  screen.on('display-metrics-changed', () => setTimeout(placeSalida, 800));
});
