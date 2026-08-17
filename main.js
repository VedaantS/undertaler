const { app, BrowserWindow, ipcMain, dialog } = require('electron');
const path = require('path');
const fs = require('fs');
const os = require('os');

const HOME = os.homedir();

const GAME_PATHS = {
  undertale: path.join(HOME, 'Library/Application Support/com.tobyfox.undertale'),
  uty: path.join(HOME, 'Library/Application Support/CrossOver/Bottles/undertale yellow/drive_c/users/crossover/AppData/Local/Undertale_Yellow'),
  deltarune: path.join(HOME, 'Library/Application Support/com.tobyfox.deltarune'),
};

const VAULT_DIR = path.join(HOME, 'Library/Application Support/Undertaler/vault');
const VAULT_META = path.join(HOME, 'Library/Application Support/Undertaler/vault.json');

function ensureVault() {
  fs.mkdirSync(VAULT_DIR, { recursive: true });
  if (!fs.existsSync(VAULT_META)) {
    fs.writeFileSync(VAULT_META, JSON.stringify([], null, 2));
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1100,
    height: 720,
    minWidth: 900,
    minHeight: 600,
    backgroundColor: '#000000',
    titleBarStyle: 'hiddenInset',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile('index.html');
}

app.whenReady().then(() => {
  ensureVault();
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ── File I/O helpers ─────────────────────────────────────────────────────────

ipcMain.handle('get-game-paths', () => GAME_PATHS);

ipcMain.handle('list-save-files', (_, game) => {
  const dir = GAME_PATHS[game];
  if (!fs.existsSync(dir)) return { error: 'Directory not found', dir };
  const files = fs.readdirSync(dir);
  return files.map(name => {
    const full = path.join(dir, name);
    const stat = fs.statSync(full);
    return { name, size: stat.size, mtime: stat.mtime.toISOString() };
  });
});

ipcMain.handle('read-save-file', (_, game, filename) => {
  const full = path.join(GAME_PATHS[game], filename);
  if (!fs.existsSync(full)) return { error: 'File not found' };
  const content = fs.readFileSync(full, 'utf8');
  return { content, path: full };
});

ipcMain.handle('write-save-file', (_, game, filename, content) => {
  const full = path.join(GAME_PATHS[game], filename);
  fs.writeFileSync(full, content, 'utf8');
  return { ok: true, path: full };
});

// ── Vault ─────────────────────────────────────────────────────────────────────

ipcMain.handle('list-vault', () => {
  const meta = JSON.parse(fs.readFileSync(VAULT_META, 'utf8'));
  return meta;
});

ipcMain.handle('vault-backup', (_, { game, name, files }) => {
  const ts = Date.now();
  const slug = ts + '_' + name.replace(/[^a-zA-Z0-9_-]/g, '_');
  const dir = path.join(VAULT_DIR, slug);
  fs.mkdirSync(dir, { recursive: true });

  const savedFiles = [];
  for (const { filename } of files) {
    const src = path.join(GAME_PATHS[game], filename);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, path.join(dir, filename));
      savedFiles.push(filename);
    }
  }

  const meta = JSON.parse(fs.readFileSync(VAULT_META, 'utf8'));
  const entry = { id: slug, game, name, ts, files: savedFiles };
  meta.unshift(entry);
  fs.writeFileSync(VAULT_META, JSON.stringify(meta, null, 2));
  return entry;
});

ipcMain.handle('vault-inject', (_, { id, game, fileMap }) => {
  const dir = path.join(VAULT_DIR, id);
  const results = [];
  for (const [srcFile, destFile] of Object.entries(fileMap)) {
    const src = path.join(dir, srcFile);
    const dest = path.join(GAME_PATHS[game], destFile);
    if (fs.existsSync(src)) {
      fs.copyFileSync(src, dest);
      results.push({ src: srcFile, dest: destFile, ok: true });
    } else {
      results.push({ src: srcFile, dest: destFile, ok: false, error: 'not found' });
    }
  }
  return results;
});

ipcMain.handle('vault-delete', (_, id) => {
  const meta = JSON.parse(fs.readFileSync(VAULT_META, 'utf8'));
  const entry = meta.find(e => e.id === id);
  if (entry) {
    const dir = path.join(VAULT_DIR, id);
    if (fs.existsSync(dir)) fs.rmSync(dir, { recursive: true });
    const newMeta = meta.filter(e => e.id !== id);
    fs.writeFileSync(VAULT_META, JSON.stringify(newMeta, null, 2));
  }
  return { ok: true };
});

ipcMain.handle('vault-read-file', (_, id, filename) => {
  const full = path.join(VAULT_DIR, id, filename);
  if (!fs.existsSync(full)) return { error: 'not found' };
  return { content: fs.readFileSync(full, 'utf8') };
});

ipcMain.handle('show-open-dialog', async (_, opts) => {
  const result = await dialog.showOpenDialog(opts);
  return result;
});

// ── Save Library (pre-existing folders in app dir) ────────────────────────────

const LIBRARY_BASE = app.isPackaged ? process.resourcesPath : __dirname;
const LIBRARY_PATHS = {
  undertale: path.join(LIBRARY_BASE, 'Undertale Save Files'),
  uty:       path.join(LIBRARY_BASE, 'Undertale Yellow Saves'),
  deltarune: path.join(LIBRARY_BASE, 'Deltarune Chapters 1-4 Save Files'),
};

function scanDir(dir) {
  if (!fs.existsSync(dir)) return [];
  const names = fs.readdirSync(dir)
    .filter(n => !n.startsWith('.'))
    .sort((a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' }));
  const result = [];
  for (const name of names) {
    const full = path.join(dir, name);
    let stat;
    try { stat = fs.statSync(full); } catch { continue; }
    if (!stat.isDirectory()) continue;

    const children = fs.readdirSync(full).filter(n => !n.startsWith('.'));
    const childFiles = children.filter(n => {
      try { return fs.statSync(path.join(full, n)).isFile(); } catch { return false; }
    });
    const childDirs = children.filter(n => {
      try { return fs.statSync(path.join(full, n)).isDirectory(); } catch { return false; }
    });

    if (childFiles.length > 0 && childDirs.length === 0) {
      // Leaf: named save folder
      result.push({ type: 'save', name, path: full, files: childFiles });
    } else {
      // Group folder — recurse
      result.push({ type: 'group', name, children: scanDir(full) });
    }
  }
  return result;
}

ipcMain.handle('list-library', (_, game) => {
  const dir = LIBRARY_PATHS[game];
  if (!dir || !fs.existsSync(dir)) return { error: 'Library folder not found', dir };
  return scanDir(dir);
});

ipcMain.handle('inject-library', (_, { savePath, game }) => {
  const destDir = GAME_PATHS[game];
  if (!fs.existsSync(destDir)) return { ok: false, error: 'Game save directory not found' };
  const files = fs.readdirSync(savePath).filter(n => !n.startsWith('.'));
  const results = [];
  for (const file of files) {
    const src = path.join(savePath, file);
    try {
      const stat = fs.statSync(src);
      if (!stat.isFile()) continue;
      const dest = path.join(destDir, file);
      fs.copyFileSync(src, dest);
      results.push({ file, ok: true });
    } catch (e) {
      results.push({ file, ok: false, error: e.message });
    }
  }
  return { ok: true, results };
});

ipcMain.handle('read-library-file', (_, savePath, filename) => {
  const full = path.join(savePath, filename);
  if (!fs.existsSync(full)) return { error: 'not found' };
  return { content: fs.readFileSync(full, 'utf8') };
});
