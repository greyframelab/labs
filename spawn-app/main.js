// VØID_LOOM · SPAWN · app de escritorio
// Envuelve spawn/ en una app para Windows y Mac:
// · los modelos de IA nuevos llegan en directo de Hugging Face (API pública, sin claves) por el puente spawn://api,
//   así no dependen de las reglas del navegador; sin red la pieza reproduce la grabación real y la línea de sala lo dice
// · la obra va a pantalla completa en el proyector cenital (o en esta pantalla si no hay otro)
// · modo instalación: arranca sola, va al proyector y no se cierra con Escape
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
protocol.registerSchemesAsPrivileged([{ scheme: 'spawn', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const CFG_FILE = path.join(app.getPath('userData'), 'ajustes.json');
const cfg = Object.assign({ instalacion: false }, (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch (e) { return {}; } })());
const saveCfg = () => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} };
const INSTALL = cfg.instalacion || process.argv.includes('--instalacion');
const pageURL = () => 'spawn://app/index.html' + (INSTALL ? '?instalacion' : '');

let win = null, quitting = false;

function serveLocal(req) {
  const u = new URL(req.url);
  // spawn://api/models → los 60 modelos más recientes de Hugging Face (solo lectura, solo esa dirección)
  if (u.host === 'api') {
    // spawn://api/count?q=palabra → ids de todos los modelos cuyo nombre la contiene (paginado aquí, 1000 por página)
    if (u.pathname === '/count') {
      const q = (u.searchParams.get('q') || '').replace(/[^a-z]/gi, '').slice(0, 20);
      if (!q) return new Response('', { status: 400 });
      return (async () => { const ids = []; let url = `https://huggingface.co/api/models?search=${q}&limit=1000`;
        for (let k = 0; k < 80 && url; k++) { const r = await net.fetch(url, { headers: { 'user-agent': 'VOID_LOOM-SPAWN/1.0 (greyframelab.github.io/labs)' } });
          if (!r.ok) return new Response('', { status: r.status }); (await r.json()).forEach(m => m.id && ids.push(m.id));
          const L = r.headers.get('link'), m = L && L.match(/<([^>]+)>;\s*rel="next"/); url = m ? m[1] : null; }
        return new Response(JSON.stringify(ids), { headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }); })()
        .catch(() => new Response('', { status: 502 }));
    }
    if (u.pathname !== '/models') return new Response('', { status: 404 });
    return net.fetch('https://huggingface.co/api/models?sort=createdAt&direction=-1&limit=60', { headers: { 'user-agent': 'VOID_LOOM-SPAWN/1.0 (greyframelab.github.io/labs)' } })
      .then((r) => new Response(r.body, { status: r.status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } }))
      .catch(() => new Response('', { status: 502 }));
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
  const d = (INSTALL && external()) || screen.getPrimaryDisplay();
  win = new BrowserWindow({
    x: d.bounds.x, y: d.bounds.y, width: 1600, height: 900, show: false,
    backgroundColor: '#000000', title: 'VØID_LOOM · SPAWN', autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  });
  win.once('ready-to-show', () => { if (INSTALL) { win.setBounds(d.bounds); setFull(win, true); } else win.maximize(); win.show(); });
  if (INSTALL) win.webContents.on('before-input-event', (e, i) => { if (i.key === 'Escape') e.preventDefault(); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.loadURL(pageURL()); });
  win.webContents.on('console-message', (...args) => {
    const msg = typeof args[2] === 'string' ? args[2] : (args[0] && args[0].message) || '';
    if (!msg.includes('[MENSAJERO_GPU_FALLO]') || gpu.tried) return;
    gpu.tried = true;
    if (gpu.i + 1 < ANGLES.length) { try { fs.writeFileSync(GPU_FILE, JSON.stringify({ i: gpu.i + 1 })); } catch (e) {} setTimeout(() => { app.relaunch(); app.exit(0); }, 2500); }
  });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · SPAWN?', detail: 'Se apagan el cultivo y el sonido. El tumor se guarda y sigue al volver a abrir.' })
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
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · SPAWN' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Spawn', submenu: [
      { label: 'Modo instalación (arranca sola, a pantalla completa en el proyector)', type: 'checkbox', checked: cfg.instalacion, click: (m) => { cfg.instalacion = m.checked; saveCfg(); restartAsk(m.checked ? 'Modo instalación activado' : 'Modo instalación desactivado'); } },
      { label: 'Abrir al encender el ordenador', type: 'checkbox', checked: app.getLoginItemSettings().openAtLogin, click: (m) => app.setLoginItemSettings({ openAtLogin: m.checked }) },
      ...(mac ? [] : [{ type: 'separator' }, { label: 'Salir', accelerator: 'Ctrl+Q', click: () => (win ? win.close() : app.quit()) }]),
    ] },
    { role: 'editMenu', label: 'Edición' },
    { label: 'Pantalla', submenu: [
      { label: 'Pantalla completa sí / no', accelerator: 'CmdOrCtrl+Shift+F', click: toggleFull },
      { label: 'Mover a la siguiente pantalla', accelerator: 'CmdOrCtrl+Shift+M', click: moveNext },
    ] },
    { label: 'Ver', submenu: [
      { label: 'Recargar', accelerator: 'CmdOrCtrl+Shift+R', click: async () => {
        const a = await dialog.showMessageBox(win, { buttons: ['Recargar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Recargar SPAWN?', detail: 'El cultivo y el sonido se cortan un momento; el tumor se conserva.' });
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
  const allow = new Set(['screen-wake-lock', 'fullscreen']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  protocol.handle('spawn', serveLocal);
  powerSaveBlocker.start('prevent-display-sleep');
  buildMenu();
  createWindow();
  await win.loadURL(pageURL());
});
