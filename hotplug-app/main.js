// VØID_LOOM · HOTPLUG · app de escritorio
// Envuelve hotplug/ en una app para Windows y Mac:
// · todo va dentro (código y banco de sonidos): funciona sin internet
// · compone solo, sin fin; se toca en directo con el teclado, una DDJ-200 o cualquier teclado MIDI (permiso MIDI ya concedido)
// · modo concierto: arranca sola a pantalla completa y no se cierra con Escape
'use strict';
const { app, BrowserWindow, protocol, net, session, screen, Menu, dialog, powerSaveBlocker, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
protocol.registerSchemesAsPrivileged([{ scheme: 'hotplug', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const CFG_FILE = path.join(app.getPath('userData'), 'ajustes.json');
const cfg = Object.assign({ concierto: false }, (() => { try { return JSON.parse(fs.readFileSync(CFG_FILE, 'utf8')); } catch (e) { return {}; } })());
const saveCfg = () => { try { fs.writeFileSync(CFG_FILE, JSON.stringify(cfg, null, 2)); } catch (e) {} };
const CONCERT = cfg.concierto || process.argv.includes('--concierto');
const pageURL = () => 'hotplug://app/index.html' + '?' + [CONCERT ? 'concierto' : '', cfg.caida ? 'caida' : ''].filter(Boolean).join('&');

let win = null, quitting = false;

function serveLocal(req) {
  const u = new URL(req.url);
  let p = decodeURIComponent(u.pathname);
  if (p.endsWith('/')) p += 'index.html';
  const f = path.normalize(path.join(WWW, p));
  if (!f.startsWith(path.normalize(WWW + path.sep))) return new Response('', { status: 403 });
  if (!fs.existsSync(f) || fs.statSync(f).isDirectory()) return new Response('', { status: 404 });
  return net.fetch(pathToFileURL(f).toString(), { bypassCustomProtocolHandlers: true });
}

// ---------------------------------------------------------------- pantallas
const displayOf = (w) => screen.getDisplayMatching(w.getBounds());
function setFull(w, on) { if (process.platform === 'darwin') w.setSimpleFullScreen(on); else w.setFullScreen(on); }
function isFull(w) { return process.platform === 'darwin' ? w.isSimpleFullScreen() : w.isFullScreen(); }
function toggleFull() { if (win) setFull(win, !isFull(win)); }
function moveNext() {
  if (!win) return;
  const ds = screen.getAllDisplays(), cur = displayOf(win), next = ds[(ds.findIndex((d) => d.id === cur.id) + 1) % ds.length];
  setFull(win, false); setTimeout(() => { win.setBounds(next.bounds); setFull(win, true); }, 150);
}

function createWindow() {
  win = new BrowserWindow({
    width: 1600, height: 960, minWidth: 960, minHeight: 600, show: false,
    backgroundColor: '#000000', title: 'VØID_LOOM · HOTPLUG', autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  });
  win.once('ready-to-show', () => { win.maximize(); win.show(); if (CONCERT) setFull(win, true); });
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  if (CONCERT) win.webContents.on('before-input-event', (e, i) => { if (i.key === 'Escape') e.preventDefault(); });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.loadURL(pageURL()); });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · HOTPLUG?', detail: 'Se apaga el sonido.' })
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
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · HOTPLUG' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Hotplug', submenu: [
      { label: 'Modo sala (para exposición: sola, sin textos y con suelo que recuerda)', type: 'checkbox', checked: cfg.concierto, click: (m) => { cfg.concierto = m.checked; saveCfg(); restartAsk(m.checked ? 'Modo sala activado' : 'Modo sala desactivado'); } },
      ...(CONCERT ? [{ label: 'Vaciar el suelo (exposición nueva)…', click: async () => {
        const a = await dialog.showMessageBox(win, { type: 'warning', buttons: ['Vaciar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Vaciar el suelo de HOTPLUG?', detail: 'Se borran todos los cables que han caído hasta ahora. No se puede deshacer.' });
        if (a.response === 0 && win) win.loadURL(pageURL() + '&vaciar');
      } }] : []),
      { label: 'Con caídas (la máquina se apaga y vuelve de golpe)', type: 'checkbox', checked: !!cfg.caida, click: (m) => { cfg.caida = m.checked; saveCfg(); if (win) win.loadURL(pageURL()); } },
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
        const a = await dialog.showMessageBox(win, { buttons: ['Recargar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Recargar HOTPLUG?', detail: 'El sonido se corta y vuelve a empezar.' });
        if (a.response === 0 && win) win.loadURL(pageURL());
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
  const allow = new Set(['screen-wake-lock', 'fullscreen', 'midi', 'midiSysex']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  protocol.handle('hotplug', serveLocal);
  powerSaveBlocker.start('prevent-display-sleep');
  buildMenu();
  createWindow();
  await win.loadURL(pageURL());
});
