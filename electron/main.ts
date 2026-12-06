import { app, BrowserWindow, dialog, ipcMain, shell } from 'electron';
import path from 'node:path';
import fs from 'node:fs/promises';
import { existsSync } from 'node:fs';
import {
  checkGithubLatestRelease,
  readStudioConfig,
  StudioConfig,
  writeStudioConfig
} from './updater';

let mainWindow: BrowserWindow | null = null;

interface RecentProject {
  title: string;
  filePath: string;
  updatedAt: string;
}

const getRecentStorePath = () => path.join(app.getPath('userData'), 'recent-projects.json');

async function readRecentProjects(): Promise<RecentProject[]> {
  try {
    const p = getRecentStorePath();
    if (!existsSync(p)) return [];
    const raw = await fs.readFile(p, 'utf-8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function addRecentProject(entry: RecentProject): Promise<RecentProject[]> {
  const list = await readRecentProjects();
  const filtered = list.filter((item) => item.filePath !== entry.filePath);
  const updated = [entry, ...filtered].slice(0, 12);
  await fs.writeFile(getRecentStorePath(), JSON.stringify(updated, null, 2), 'utf-8');
  return updated;
}

function getMimeType(filePath: string): string {
  const ext = path.extname(filePath).toLowerCase();
  const map: Record<string, string> = {
    '.png': 'image/png',
    '.jpg': 'image/jpeg',
    '.jpeg': 'image/jpeg',
    '.webp': 'image/webp',
    '.gif': 'image/gif',
    '.svg': 'image/svg+xml',
    '.mp3': 'audio/mpeg',
    '.ogg': 'audio/ogg',
    '.wav': 'audio/wav',
    '.flac': 'audio/flac',
    '.m4a': 'audio/mp4'
  };
  return map[ext] || 'application/octet-stream';
}

function createWindow() {
  const appVersion = app.getVersion();
  const iconPath = app.isPackaged
    ? path.join(process.resourcesPath, 'icon.ico')
    : path.join(process.cwd(), 'build', 'icon.png');
  mainWindow = new BrowserWindow({
    width: 1480,
    height: 920,
    minWidth: 1120,
    minHeight: 700,
    backgroundColor: '#0d0f15',
    title: `NoteNovell Studio v${appVersion}`,
    icon: existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: false
    }
  });

  const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged && existsSync(path.join(process.cwd(), 'vite.config.ts')) && process.env.VITE_DEV === '1';

  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https:\/\//i.test(url)) {
      shell.openExternal(url);
    }
    return { action: 'deny' };
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

ipcMain.handle('project:open-dialog', async () => {
  const result = await dialog.showOpenDialog({
    title: 'Open NoteNovell Project',
    filters: [
      { name: 'NoteNovell Project', extensions: ['notenovell', 'json'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf-8');
  return { filePath, content };
});

ipcMain.handle('project:save-dialog', async (_event, defaultName: string) => {
  const result = await dialog.showSaveDialog({
    title: 'Save NoteNovell Project',
    defaultPath: defaultName || 'story.notenovell',
    filters: [{ name: 'NoteNovell Project', extensions: ['notenovell', 'json'] }]
  });
  if (result.canceled || !result.filePath) return null;
  return result.filePath;
});

ipcMain.handle('project:save-file', async (_event, payload: { filePath: string; content: string; title?: string }) => {
  await fs.writeFile(payload.filePath, payload.content, 'utf-8');
  if (payload.title) {
    await addRecentProject({
      title: payload.title,
      filePath: payload.filePath,
      updatedAt: new Date().toISOString()
    });
  }
  return { ok: true, filePath: payload.filePath };
});

ipcMain.handle('project:read-file', async (_event, filePath: string) => {
  const content = await fs.readFile(filePath, 'utf-8');
  return { filePath, content };
});

ipcMain.handle('project:get-recent', async () => {
  return readRecentProjects();
});

ipcMain.handle('asset:pick-file', async (_event, kind: 'image' | 'audio' | 'any') => {
  const filters =
    kind === 'image'
      ? [{ name: 'Images', extensions: ['png', 'jpg', 'jpeg', 'webp', 'gif', 'svg'] }]
      : kind === 'audio'
        ? [{ name: 'Audio', extensions: ['ogg', 'mp3', 'wav', 'flac', 'm4a'] }]
        : [{ name: 'All Assets', extensions: ['png', 'jpg', 'jpeg', 'webp', 'ogg', 'mp3', 'wav'] }];

  const result = await dialog.showOpenDialog({
    title: 'Select Asset File',
    filters,
    properties: ['openFile']
  });
  if (result.canceled || result.filePaths.length === 0) return null;

  const filePath = result.filePaths[0];
  const buffer = await fs.readFile(filePath);
  const mime = getMimeType(filePath);
  const dataUrl = `data:${mime};base64,${buffer.toString('base64')}`;

  return {
    filePath,
    fileName: path.basename(filePath),
    dataUrl
  };
});

ipcMain.handle('asset:read-data-url', async (_event, filePath: string) => {
  if (!existsSync(filePath)) return null;
  const buffer = await fs.readFile(filePath);
  const mime = getMimeType(filePath);
  return `data:${mime};base64,${buffer.toString('base64')}`;
});

ipcMain.handle('export:save-file', async (_event, payload: { defaultName: string; content: string; filters?: Array<{ name: string; extensions: string[] }> }) => {
  const result = await dialog.showSaveDialog({
    title: 'Export Script',
    defaultPath: payload.defaultName,
    filters: payload.filters || [{ name: 'All Files', extensions: ['*'] }]
  });
  if (result.canceled || !result.filePath) return null;
  await fs.writeFile(result.filePath, payload.content, 'utf-8');
  return { ok: true, filePath: result.filePath };
});

ipcMain.handle('import:pick-text-file', async (_event, filters?: Array<{ name: string; extensions: string[] }>) => {
  const result = await dialog.showOpenDialog({
    title: 'Import Script',
    filters: filters || [
      { name: 'Scripts', extensions: ['rpy', 'txt', 'md', 'json', 'csv'] },
      { name: 'All Files', extensions: ['*'] }
    ],
    properties: ['openFile']
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  const filePath = result.filePaths[0];
  const content = await fs.readFile(filePath, 'utf-8');
  return { filePath, fileName: path.basename(filePath), content };
});

ipcMain.handle('app:toggle-fullscreen', async () => {
  if (!mainWindow) return false;
  const next = !mainWindow.isFullScreen();
  mainWindow.setFullScreen(next);
  return next;
});

const DEFAULT_STUDIO_CONFIG: StudioConfig = {
  authorName: 'Terminal11',
  githubRepo: 'Saigeko/NoteNovell',
  autoCheckUpdates: true
};

ipcMain.handle('app:get-meta', async () => {
  const config = await readStudioConfig(app.getPath('userData'), DEFAULT_STUDIO_CONFIG);
  return {
    name: app.getName() || 'NoteNovell Studio',
    version: app.getVersion(),
    config
  };
});

ipcMain.handle('updater:save-config', async (_event, nextConfig: StudioConfig) => {
  return writeStudioConfig(app.getPath('userData'), nextConfig);
});

ipcMain.handle('updater:check', async (_event, repoOverride?: string) => {
  const config = await readStudioConfig(app.getPath('userData'), DEFAULT_STUDIO_CONFIG);
  const repo = repoOverride !== undefined ? repoOverride : config.githubRepo;
  return checkGithubLatestRelease(repo, app.getVersion());
});

ipcMain.handle('updater:open-external', async (_event, url: string) => {
  if (typeof url === 'string' && /^https:\/\//i.test(url)) {
    await shell.openExternal(url);
    return true;
  }
  return false;
});
