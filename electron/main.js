/* ═══════════════════════════════════════════════
   BBL SUPER SIX — ELECTRON MAIN PROCESS
   electron/main.js
   ═══════════════════════════════════════════════
   Entry point for the desktop .exe application.
   Run:  npm start
   Build: npm run build  (produces /dist installer)
   ═══════════════════════════════════════════════ */

const { app, BrowserWindow, Menu, shell, dialog } = require('electron');
const path = require('path');
const fs   = require('fs');

/* ─────────────────────────────────────────────────
   SINGLE INSTANCE LOCK
   Only one copy of the app runs at a time.
   ───────────────────────────────────────────────── */
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
}

let mainWindow = null;

/* ─────────────────────────────────────────────────
   CREATE MAIN WINDOW
   ───────────────────────────────────────────────── */
function createWindow() {
  mainWindow = new BrowserWindow({
    width:  1280,
    height: 820,
    minWidth:  900,
    minHeight: 600,
    title: 'BBL Super Six — Scoreboard',
    icon: path.join(__dirname, 'assets', 'icon.png'),
    backgroundColor: '#0D0D0D',
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.js'),
    },
    show: false,  // Show after ready-to-show to avoid flash
  });

  // Load the app
  mainWindow.loadFile(path.join(__dirname, '..', 'index.html'));

  // Show once ready (avoids white flash)
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Open external links in default browser, not Electron
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  // Dev tools shortcut (F12)
  mainWindow.webContents.on('before-input-event', (event, input) => {
    if (input.key === 'F12') {
      mainWindow.webContents.toggleDevTools();
    }
  });
}

/* ─────────────────────────────────────────────────
   APP MENU
   ───────────────────────────────────────────────── */
function buildMenu() {
  const template = [
    {
      label: 'BBL Super Six',
      submenu: [
        { label: 'About BBL Super Six', role: 'about' },
        { type: 'separator' },
        { label: 'Quit', accelerator: 'CmdOrCtrl+Q', role: 'quit' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { label: 'Reload',           accelerator: 'CmdOrCtrl+R',      role: 'reload' },
        { label: 'Force Reload',     accelerator: 'CmdOrCtrl+Shift+R', role: 'forceReload' },
        { type: 'separator' },
        { label: 'Zoom In',          accelerator: 'CmdOrCtrl+=',       role: 'zoomIn' },
        { label: 'Zoom Out',         accelerator: 'CmdOrCtrl+-',       role: 'zoomOut' },
        { label: 'Reset Zoom',       accelerator: 'CmdOrCtrl+0',       role: 'resetZoom' },
        { type: 'separator' },
        {
          label: 'Toggle Full Screen (TV Mode)',
          accelerator: 'F11',
          click: () => {
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
          }
        },
        { type: 'separator' },
        { label: 'Toggle Dev Tools', accelerator: 'F12', role: 'toggleDevTools' },
      ]
    },
    {
      label: 'Data',
      submenu: [
        {
          label: 'Export Data Backup…',
          accelerator: 'CmdOrCtrl+S',
          click: async () => {
            const result = await dialog.showSaveDialog(mainWindow, {
              title: 'Export BBL Data Backup',
              defaultPath: `BBL_Backup_${new Date().toISOString().slice(0,10)}.json`,
              filters: [{ name: 'JSON Backup', extensions: ['json'] }]
            });
            if (!result.canceled && result.filePath) {
              mainWindow.webContents.executeJavaScript(
                `JSON.stringify(localStorage.getItem('BBL_DB'))`
              ).then(data => {
                fs.writeFileSync(result.filePath, data ? JSON.parse(data) : '{}');
              });
            }
          }
        },
        {
          label: 'Import Data Backup…',
          click: async () => {
            const result = await dialog.showOpenDialog(mainWindow, {
              title: 'Import BBL Data Backup',
              filters: [{ name: 'JSON Backup', extensions: ['json'] }],
              properties: ['openFile']
            });
            if (!result.canceled && result.filePaths.length) {
              try {
                const raw = fs.readFileSync(result.filePaths[0], 'utf-8');
                JSON.parse(raw); // Validate it's JSON
                await mainWindow.webContents.executeJavaScript(
                  `localStorage.setItem('BBL_DB', ${JSON.stringify(raw)}); location.reload();`
                );
              } catch (e) {
                dialog.showErrorBox('Import Failed', 'The selected file is not a valid BBL backup.');
              }
            }
          }
        },
        { type: 'separator' },
        {
          label: 'Clear All Data…',
          click: async () => {
            const choice = await dialog.showMessageBox(mainWindow, {
              type: 'warning',
              buttons: ['Cancel', 'Clear Everything'],
              defaultId: 0,
              title: 'Clear All Data',
              message: 'This will permanently delete all match history, league standings, and fixtures.',
              detail: 'This action cannot be undone.'
            });
            if (choice.response === 1) {
              await mainWindow.webContents.executeJavaScript(
                `localStorage.removeItem('BBL_DB'); location.reload();`
              );
            }
          }
        }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'Open README',
          click: () => shell.openPath(path.join(__dirname, '..', 'README.md'))
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

/* ─────────────────────────────────────────────────
   LIFECYCLE
   ───────────────────────────────────────────────── */
app.whenReady().then(() => {
  createWindow();
  buildMenu();

  // macOS: re-open on dock click
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

// Focus existing window if second instance launched
app.on('second-instance', () => {
  if (mainWindow) {
    if (mainWindow.isMinimized()) mainWindow.restore();
    mainWindow.focus();
  }
});

// Quit on all windows closed (except macOS)
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
