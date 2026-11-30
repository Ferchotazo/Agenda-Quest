const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('native', {
  load: () => ipcRenderer.invoke('save:load'),
  save: (data) => ipcRenderer.invoke('save:write', data),
  notify: (title, body, urgent) => ipcRenderer.send('notify', { title, body, urgent }),
  getAutostart: () => ipcRenderer.invoke('autostart:get'),
  setAutostart: (on) => ipcRenderer.invoke('autostart:set', on),
  quit: () => ipcRenderer.send('app:quit'),
  onUpdateReady: (cb) => ipcRenderer.on('update:ready', (_e, v) => cb(v)),
  installUpdate: () => ipcRenderer.send('update:install')
});
