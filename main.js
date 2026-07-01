const { app, BrowserWindow, ipcMain, dialog, nativeImage, shell } = require('electron');
const path = require('path');
const fs = require('fs/promises');

const REPO_URL = 'https://github.com/imehesz/gilwaava';
const GIPHY_BASE_URL = 'https://api.giphy.com/v1/gifs/search';
const CACHE_DIR = path.join(app.getPath('temp'), 'gilwaava-cache');
const CONFIG_PATH = path.join(app.getPath('userData'), 'config.json');

// nativeImage can't decode GIF pixel data (createFromPath on a .gif silently
// returns an empty image, which makes startDrag() a silent no-op on Windows),
// so use a plain solid-color PNG as the drag cursor instead. The dragged
// file itself is still the real cached gif — only the on-screen icon differs.
const DRAG_ICON_PNG_BASE64 =
  'iVBORw0KGgoAAAANSUhEUgAAACAAAAAgCAIAAAD8GO2jAAAAKUlEQVR4nO3NQQkAAAgEsMtnJ7NrCh/CYP+lek5FIBAIBAKBQCAQfAkWPS8Yam9P/cEAAAAASUVORK5CYII=';
const DRAG_ICON = nativeImage.createFromBuffer(Buffer.from(DRAG_ICON_PNG_BASE64, 'base64'));

let giphyApiKey = '';

async function loadSettings() {
  try {
    const raw = await fs.readFile(CONFIG_PATH, 'utf-8');
    giphyApiKey = JSON.parse(raw).giphyApiKey || '';
  } catch {
    giphyApiKey = '';
  }
}

async function saveSettings({ giphyApiKey: newKey }) {
  giphyApiKey = newKey || '';
  await fs.mkdir(path.dirname(CONFIG_PATH), { recursive: true });
  await fs.writeFile(CONFIG_PATH, JSON.stringify({ giphyApiKey }, null, 2));
}

async function ensureCached(gif) {
  await fs.mkdir(CACHE_DIR, { recursive: true });
  const filePath = path.join(CACHE_DIR, `${gif.id}.gif`);

  try {
    await fs.access(filePath);
    return filePath;
  } catch {
    const response = await fetch(gif.downloadUrl);
    if (!response.ok) {
      throw new Error(`Failed to cache gif: ${response.status} ${response.statusText}`);
    }
    const buffer = Buffer.from(await response.arrayBuffer());
    await fs.writeFile(filePath, buffer);
    return filePath;
  }
}

function createWindow() {
  const win = new BrowserWindow({
    width: 900,
    height: 700,
    title: `${app.getName()} v.${app.getVersion()}`,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });

  // Open external links (e.g. the About section's GitHub link) in the
  // system browser instead of navigating the app's own window.
  win.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  win.loadFile('index.html');
}

ipcMain.handle('app:get-info', () => ({
  name: app.getName(),
  version: app.getVersion(),
  repoUrl: REPO_URL,
}));

ipcMain.handle('settings:get', () => ({ giphyApiKey }));

ipcMain.handle('settings:save', async (_event, settings) => {
  await saveSettings(settings);
  return { giphyApiKey };
});

ipcMain.handle('gif:search', async (_event, query) => {
  if (!giphyApiKey) {
    throw new Error('No GIPHY API key set. Click the gear icon to add one.');
  }

  const url = new URL(GIPHY_BASE_URL);
  url.searchParams.set('api_key', giphyApiKey);
  url.searchParams.set('q', query);
  url.searchParams.set('limit', '25');
  url.searchParams.set('rating', 'g');

  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`GIPHY request failed: ${response.status} ${response.statusText}`);
  }

  const data = await response.json();
  return data.data.map((gif) => ({
    id: gif.id,
    title: gif.title,
    previewUrl: gif.images.fixed_height.url,
    downloadUrl: gif.images.original.url,
  }));
});

ipcMain.handle('gif:download', async (_event, gif) => {
  const defaultName = `${gif.id}.gif`;
  const { canceled, filePath } = await dialog.showSaveDialog({
    defaultPath: path.join(app.getPath('downloads'), defaultName),
    filters: [{ name: 'GIF Image', extensions: ['gif'] }],
  });

  if (canceled || !filePath) {
    return { saved: false };
  }

  const cachedPath = await ensureCached(gif);
  await fs.copyFile(cachedPath, filePath);

  return { saved: true, filePath };
});

ipcMain.handle('gif:cache', async (_event, gif) => {
  return ensureCached(gif);
});

// Must stay fully synchronous: any await here delays the call to startDrag()
// past the OS's native drag-gesture window, silently breaking the drag on Windows.
ipcMain.on('gif:start-drag', (event, filePath) => {
  event.sender.startDrag({ file: filePath, icon: DRAG_ICON });
});

app.whenReady().then(async () => {
  await loadSettings();
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
