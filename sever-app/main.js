// VØID_LOOM · SEVER · app de escritorio
// Envuelve sever/ en una app para Windows y Mac:
// · todo va dentro (código, breaks y banco de sonidos): funciona sin internet
// · salida MIDI a Ableton (u otro DAW) con permiso ya concedido
// · Export .mid abre el diálogo de guardar del sistema
'use strict';
const { app, BrowserWindow, protocol, net, session, Menu, dialog, powerSaveBlocker, shell } = require('electron');
const path = require('path');
const fs = require('fs');
const { pathToFileURL } = require('url');

app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
app.commandLine.appendSwitch('disable-renderer-backgrounding');
app.commandLine.appendSwitch('disable-background-timer-throttling');
app.commandLine.appendSwitch('disable-backgrounding-occluded-windows');
protocol.registerSchemesAsPrivileged([{ scheme: 'sever', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true, stream: true, codeCache: true } }]);

if (!app.requestSingleInstanceLock()) { app.quit(); }

const WWW = path.join(__dirname, 'www');
const URL0 = 'sever://app/index.html';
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

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 940, minWidth: 900, minHeight: 640, show: false,
    backgroundColor: '#000000', title: 'VØID_LOOM · SEVER', autoHideMenuBar: true,
    webPreferences: { backgroundThrottling: false },
  });
  win.once('ready-to-show', () => win.show());
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('render-process-gone', () => { if (!win.isDestroyed()) win.loadURL(URL0); });
  win.on('close', (e) => {
    if (quitting) return;
    e.preventDefault();
    dialog.showMessageBox(win, { type: 'question', buttons: ['Cerrar', 'Cancelar'], defaultId: 1, cancelId: 1, message: '¿Cerrar VØID_LOOM · SEVER?', detail: 'Se apaga el sonido y la salida MIDI.' })
      .then((r) => { if (r.response === 0) { quitting = true; app.quit(); } });
  });
  win.on('closed', () => { win = null; });
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  const t = [
    ...(mac ? [{ label: app.name, submenu: [{ role: 'about', label: 'Acerca de VØID_LOOM · SEVER' }, { type: 'separator' }, { role: 'hide', label: 'Ocultar' }, { role: 'hideOthers', label: 'Ocultar otras' }, { type: 'separator' }, { role: 'quit', label: 'Salir' }] }] : []),
    { label: 'Sever', submenu: [
      { label: 'Abrir la carpeta de descargas (.mid exportados)', click: () => shell.openPath(app.getPath('downloads')) },
      ...(mac ? [] : [{ type: 'separator' }, { label: 'Salir', accelerator: 'Ctrl+Q', click: () => (win ? win.close() : app.quit()) }]),
    ] },
    { role: 'editMenu', label: 'Edición' },
    { label: 'Ver', submenu: [
      { label: 'Pantalla completa sí / no', accelerator: 'CmdOrCtrl+Shift+F', click: () => win && win.setFullScreen(!win.isFullScreen()) },
      { label: 'Recargar', accelerator: 'CmdOrCtrl+Shift+R', click: () => win && win.loadURL(URL0) },
      { type: 'separator' },
      { label: 'Herramientas de desarrollo', accelerator: 'CmdOrCtrl+Alt+I', click: () => win && win.webContents.toggleDevTools() },
    ] },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(t));
}

app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.on('window-all-closed', () => app.quit());
app.on('before-quit', () => { quitting = true; });

app.whenReady().then(async () => {
  const ses = session.defaultSession;
  const allow = new Set(['fullscreen', 'midi', 'midiSysex']);
  ses.setPermissionRequestHandler((wc, perm, cb) => cb(allow.has(perm)));
  ses.setPermissionCheckHandler((wc, perm) => allow.has(perm));
  // .mid: el sistema pregunta dónde guardar, por defecto en Descargas
  ses.on('will-download', (e, item) => item.setSaveDialogOptions({ defaultPath: path.join(app.getPath('downloads'), item.getFilename()) }));
  protocol.handle('sever', serveLocal);
  powerSaveBlocker.start('prevent-app-suspension');
  buildMenu();
  createWindow();
  await win.loadURL(URL0);
});
