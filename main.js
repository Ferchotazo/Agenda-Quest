// Agenda Quest — proceso principal de Electron
const { app, BrowserWindow, ipcMain, Tray, Menu, Notification, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs');
let autoUpdater = null;
try { autoUpdater = require('electron-updater').autoUpdater; } catch (_) { /* modo desarrollo */ }

const APP_ID = 'com.agendaquest.app';
let win = null;
let tray = null;
let quitting = false;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on('second-instance', () => showWindow());
}

app.commandLine.appendSwitch('lang', 'es-AR');
app.setAppUserModelId(APP_ID); // necesario para notificaciones en Windows

const dataFile = () => path.join(app.getPath('userData'), 'save.json');

function iconImage() {
  const p = path.join(__dirname, 'build', 'icon.png');
  return fs.existsSync(p) ? nativeImage.createFromPath(p) : nativeImage.createEmpty();
}

function createWindow() {
  win = new BrowserWindow({
    width: 1360,
    height: 860,
    minWidth: 1100,
    minHeight: 720,
    backgroundColor: '#0d0b1a',
    title: 'Agenda Quest',
    icon: iconImage(),
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false // los recordatorios siguen funcionando minimizado
    }
  });
  win.setMenu(null);
  win.loadFile(path.join(__dirname, 'src', 'index.html'));

  // Cerrar la ventana la manda a la bandeja: así las alarmas siguen sonando
  win.on('close', (e) => {
    if (!quitting) {
      e.preventDefault();
      win.hide();
      if (!global.__trayHintShown && Notification.isSupported()) {
        global.__trayHintShown = true;
        new Notification({
          title: 'Agenda Quest sigue activo',
          body: 'Quedó en la bandeja del sistema para avisarte de tus recordatorios.',
          icon: iconImage()
        }).show();
      }
    }
  });
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
}

function showWindow() {
  if (!win) return;
  if (win.isMinimized()) win.restore();
  win.show();
  win.focus();
}

function createTray() {
  const img = iconImage().resize({ width: 16, height: 16 });
  tray = new Tray(img);
  tray.setToolTip('Agenda Quest');
  tray.setContextMenu(Menu.buildFromTemplate([
    { label: 'Abrir Agenda Quest', click: showWindow },
    { type: 'separator' },
    { label: 'Salir', click: () => { quitting = true; app.quit(); } }
  ]));
  tray.on('click', showWindow);
  tray.on('double-click', showWindow);
}

// ---------- IPC ----------
ipcMain.handle('save:load', () => {
  try {
    if (fs.existsSync(dataFile())) return JSON.parse(fs.readFileSync(dataFile(), 'utf8'));
  } catch (e) {
    // si el archivo se corrompió, se guarda una copia y se arranca limpio
    try { fs.copyFileSync(dataFile(), dataFile() + '.bak-' + Date.now()); } catch (_) {}
  }
  return null;
});

ipcMain.handle('save:write', (_e, data) => {
  const tmp = dataFile() + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data));
  fs.renameSync(tmp, dataFile());
  return true;
});

ipcMain.on('notify', (_e, { title, body, urgent }) => {
  if (Notification.isSupported()) {
    const n = new Notification({ title, body, icon: iconImage(), urgency: urgent ? 'critical' : 'normal', timeoutType: urgent ? 'never' : 'default' });
    n.on('click', showWindow);
    n.show();
  }
  if (urgent) {
    showWindow();
    if (win) { win.setAlwaysOnTop(true); setTimeout(() => win && win.setAlwaysOnTop(false), 4000); win.flashFrame(true); }
  }
});

ipcMain.handle('autostart:get', () => app.getLoginItemSettings().openAtLogin);
ipcMain.handle('autostart:set', (_e, on) => {
  app.setLoginItemSettings({ openAtLogin: !!on, args: ['--hidden'] });
  return app.getLoginItemSettings().openAtLogin;
});
ipcMain.on('app:quit', () => { quitting = true; app.quit(); });

// ---------- Actualizaciones automáticas (desde GitHub Releases) ----------
function setupUpdates() {
  if (!autoUpdater || !app.isPackaged) return;
  autoUpdater.autoDownload = true;
  autoUpdater.autoInstallOnAppQuit = true;
  autoUpdater.on('update-downloaded', (info) => {
    if (win) win.webContents.send('update:ready', info.version);
  });
  autoUpdater.on('error', () => { /* sin internet o sin versiones nuevas */ });
  const check = () => autoUpdater.checkForUpdates().catch(() => {});
  setTimeout(check, 8000);
  setInterval(check, 4 * 60 * 60 * 1000);
}
ipcMain.on('update:install', () => { quitting = true; if (autoUpdater) autoUpdater.quitAndInstall(false, true); });

app.whenReady().then(() => {
  createWindow();
  createTray();
  setupUpdates();
  if (process.argv.includes('--hidden')) win.hide();
});

app.on('before-quit', () => { quitting = true; });
app.on('window-all-closed', () => { /* se queda en la bandeja */ });
