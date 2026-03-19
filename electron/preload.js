/* ═══════════════════════════════════════════════
   BBL SUPER SIX — ELECTRON PRELOAD
   electron/preload.js
   ═══════════════════════════════════════════════
   Runs in the renderer context with access to
   Node APIs, but exposes only what the app needs
   via contextBridge — keeping the renderer safe.
   ═══════════════════════════════════════════════ */

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  // Let the renderer know it's inside Electron
  isElectron: true,

  // Platform info (e.g. show native menu hints)
  platform: process.platform,

  // Notify main process to toggle fullscreen
  toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
});
