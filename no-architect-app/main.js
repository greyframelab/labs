// VØID_LOOM · NO ARCHITECT · app de escritorio
// Envuelve no-architect/ en una app para Windows y Mac:
// · el azar público (drand) llega en directo y sin claves por el puente noarchitect://api/ (solo lectura).
//   Sin red la pieza sigue con el número de archivo y el LED lo dice
// · una sola ventana, el cuadro: se abre a pantalla completa y se puede mover al proyector o a la tele
// · obra física: solo el cuadro en un monitor 4:5 puesto de pie, y el código al panel LED por USB (placa ESP32)
// · modo instalación: arranca sola en la pantalla externa y no se cierra con Escape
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
// MODO GRÁFICO: si la GPU falla con el modo por defecto (Direct3D en Windows), la app se reinicia probando otro y lo recuerda
const ANGLES = process.platform === 'win32' ? ['', 'gl', 'd3d11on12', 'vulkan'] : [''];
const GPU_FILE = (() => { try { return path.join(app.getPath('userData'), 'grafico.json'); } catch (e) { return null; } })();
const gpu = (() => { try { return JSON.parse(fs.readFileSync(GPU_FILE, 'utf8')); } catch (e) { return { i: 0 }; } })();
if (ANGLES[gpu.i]) app.commandLine.appendSwitch('use-angle', ANGLES[gpu.i]);
protocol.registerSchemesAsPrivileged([{ scheme: 'noarchitect', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const CFG_FILE = path.join(app.getPath('userData'), 'ajustes.json');
const cfg = Object.assign({ instalacion: false, fisica: '', edificio: '' }, (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch (e) { return {}; } })());
const saveCfg = () => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} };
const INSTALL = cfg.instalacion || process.argv.includes('--instalacion');
const FISICA = ['0', '90', '-90'].includes(cfg.fisica) ? cfg.fisica : '';
const EDIF = ['v2', 'nuevo'].includes(cfg.edificio) ? cfg.edificio : '';
const pageURL = () => { const q = [...(EDIF ? ['edificio=v2'] : []), ...(EDIF === 'nuevo' ? ['nace=nuevo'] : []), ...(INSTALL ? ['auto'] : []), ...(FISICA ? ['fisica', 'giro=' + FISICA] : [])]; return 'noarchitect://app/index.html' + (q.length ? '?' + q.join('&') : ''); };

const DRAND = '52db9ba70e0cc0f6eaf7803dd07447a1f5477735fd3f661792ba94600c84e971';
let win = null, quitting = false;

function serveLocal(req) {
  const u = new URL(req.url);
  // noarchitect://api/<cadena>/public/latest → drand (solo lectura, solo quicknet)
  if (u.host === 'api') {
    if (u.pathname !== '/' + DRAND + '/public/latest') return new Response('', { status: 404 });
    return net.fetch('https://api.drand.sh' + u.pathname, { cache: 'no-store' })
      .then((r) => new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store', 'access-control-allow-origin': '*' } }))
      .catch(() => new Response('', { status: 502, headers: { 'access-control-allow-origin': '*' } }));
  }
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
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
  win = new BrowserWindow({
    width: 1600, height: 960, minWidth: 480, minHeight: 480, show: false,
    backgroundColor: '#000000', title: 'VØID_LOOM · NO ARCHITECT', autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  });
  win.once('ready-to-show', () => {
    const d = INSTALL ? external() : null; if (d) win.setBounds(d.bounds);
    win.show(); setFull(win, true);
  });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown' || i.control || i.meta) return;
    if (i.key === 'Escape') { e.preventDefault(); if (!INSTALL) setFull(win, false); }
    if (i.key.toLowerCase() === 'f') { e.preventDefault(); toggleFull(); }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.loadURL(pageURL()); });
  win.webContents.on('console-message', (...args) => {
    const msg = typeof args[2] === 'string' ? args[2] : (args[0] && args[0].message) || '';
    if (!msg.includes('[NOARCHITECT_GPU_FALLO]') || gpu.tried) return;
    gpu.tried = true;
    if (gpu.i + 1 < ANGLES.length) { try { fs.writeFileSync(GPU_FILE, JSON.stringify({ i: gpu.i + 1 })); } catch (e) {} setTimeout(() => { app.relaunch(); app.exit(0); }, 2500); }
  });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · NO ARCHITECT?', detail: 'Se apagan la imagen y el sonido.' })
      .then((r) => { if (r.response === 0) { quitting = true; app.quit(); } });
  });
  win.on('closed', () => { win = null; });
}

// ---------------------------------------------------------------- panel LED por USB
// Solo se ofrecen placas ESP32 y sus adaptadores USB; la obra comprueba además que la placa se presenta como panel.
const PLACAS = new Set([0x303a, 0x10c4, 0x1a86, 0x0403].flatMap((v) => [String(v), v.toString(16).padStart(4, '0')]));   // Electron da el número en decimal
const esPlaca = (p) => PLACAS.has(String(p.vendorId || '').toLowerCase());
let turno = 0;
function panelUSB(ses) {
  ses.on('select-serial-port', (e, puertos, wc, cb) => { e.preventDefault(); const L = puertos.filter(esPlaca); cb(L.length ? L[turno++ % L.length].portId : ''); });
  if (!FISICA) return;
  // sin nadie delante que haga clic: cada 5 s, si el panel no está, lo busca
  setInterval(() => { if (win && !win.isDestroyed()) win.webContents.executeJavaScript('window.NA && NA.panel && !NA.panel.conectado && NA.panel.pide(); 0', true).catch(() => {}); }, 5000);
}

// ---------------------------------------------------------------- menú
async function restartAsk(msg) {
  const a = await dialog.showMessageBox(win, { buttons: ['Reiniciar ahora', 'Más tarde'], defaultId: 0, cancelId: 1, message: msg, detail: 'Se aplica al reiniciar la app.' });
  if (a.response === 0) { quitting = true; app.relaunch(); app.quit(); }
}
function buildMenu() {
  const mac = process.platform === 'darwin';
  const t = [
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · NO ARCHITECT' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'No Architect', submenu: [
      { label: 'Modo instalación (arranca sola en la pantalla externa)', type: 'checkbox', checked: cfg.instalacion, click: (m) => { cfg.instalacion = m.checked; saveCfg(); restartAsk(m.checked ? 'Modo instalación activado' : 'Modo instalación desactivado'); } },
      { label: 'Abrir al encender el ordenador', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
      { label: 'Edificio', submenu: [['', 'V1: el edificio original'], ['v2', 'V2: edificio generado, siempre el mismo'], ['nuevo', 'V2: un edificio nuevo cada vez que se abre']].map(([v, label]) => ({ label, type: 'radio', checked: EDIF === v, click: () => { if (cfg.edificio === v) return; cfg.edificio = v; saveCfg(); restartAsk(v ? 'Edificio V2 activado' : 'Edificio V1 activado'); } })) },
      { label: 'Obra física (cuadro en el monitor y código en el panel LED)', submenu: [['', 'No: cuadro y tira en la misma pantalla'], ['0', 'Sí, el sistema ya gira el monitor'], ['90', 'Sí, girar la imagen a la derecha'], ['-90', 'Sí, girar la imagen a la izquierda']].map(([v, label]) => ({ label, type: 'radio', checked: FISICA === v, click: () => { if (cfg.fisica === v) return; cfg.fisica = v; saveCfg(); restartAsk(v ? 'Modo obra física activado' : 'Modo obra física desactivado'); } })) },
      ...(mac ? [] : [{ type: 'separator' }, { label: 'Salir', accelerator: 'Ctrl+Q', click: () => (win ? win.close() : app.quit()) }]),
    ] },
    { role: 'editMenu', label: 'Edición' },
    { label: 'Pantalla', submenu: [
      { label: 'Pantalla completa sí / no', accelerator: 'CmdOrCtrl+Shift+F', click: toggleFull },
      { label: 'Mover a la siguiente pantalla', accelerator: 'CmdOrCtrl+Shift+M', click: moveNext },
    ] },
    { label: 'Ver', submenu: [
      { label: 'Recargar', accelerator: 'CmdOrCtrl+Shift+R', click: async () => {
        const a = await dialog.showMessageBox(win, { buttons: ['Recargar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Recargar NO ARCHITECT?', detail: 'La obra y el sonido se cortan un momento.' });
        if (a.response === 0 && win) win.loadURL(pageURL());
      } },
      { type: 'separator' },
      { label: 'Herramientas de desarrollo', accelerator: 'CmdOrCtrl+Alt+I', click: () => { const w = BrowserWindow.getFocusedWindow() || win; w && w.webContents.toggleDevTools(); } },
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
  const allow = new Set(['screen-wake-lock', 'fullscreen', 'serial']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  protocol.handle('noarchitect', serveLocal);
  panelUSB(ses);
  powerSaveBlocker.start('prevent-display-sleep');
  buildMenu();
  createWindow();
  await win.loadURL(pageURL());
});
