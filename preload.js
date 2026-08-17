const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getGamePaths: () => ipcRenderer.invoke('get-game-paths'),
  listSaveFiles: (game) => ipcRenderer.invoke('list-save-files', game),
  readSaveFile: (game, filename) => ipcRenderer.invoke('read-save-file', game, filename),
  writeSaveFile: (game, filename, content) => ipcRenderer.invoke('write-save-file', game, filename, content),
  listVault: () => ipcRenderer.invoke('list-vault'),
  vaultBackup: (opts) => ipcRenderer.invoke('vault-backup', opts),
  vaultInject: (opts) => ipcRenderer.invoke('vault-inject', opts),
  vaultDelete: (id) => ipcRenderer.invoke('vault-delete', id),
  vaultReadFile: (id, filename) => ipcRenderer.invoke('vault-read-file', id, filename),
  showOpenDialog: (opts) => ipcRenderer.invoke('show-open-dialog', opts),
  listLibrary: (game) => ipcRenderer.invoke('list-library', game),
  injectLibrary: (opts) => ipcRenderer.invoke('inject-library', opts),
  readLibraryFile: (savePath, filename) => ipcRenderer.invoke('read-library-file', savePath, filename),
});
