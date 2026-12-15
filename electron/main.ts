import { app, BrowserWindow, ipcMain, dialog, net } from 'electron';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { BrowserWindow as BrowserWindowType } from 'electron';

// Suppress development Electron security warnings (e.g. unsafe-eval required by Vite HMR)
process.env['ELECTRON_DISABLE_SECURITY_WARNINGS'] = 'true';

// Disable hardware acceleration during development to prevent GPU process crash on hot-reloads
app.disableHardwareAcceleration();

// Append flags for sandboxed execution environments only (Linux CI/headless containers)
// Do not append on macOS, as --no-sandbox breaks Chromium's Mach port rendezvous on Darwin
if (process.platform === 'linux') {
  app.commandLine.appendSwitch('no-sandbox');
  app.commandLine.appendSwitch('disable-gpu');
  app.commandLine.appendSwitch('disable-software-rasterizer');
}

// Determine runtime directory for main/preload (ES Module)
const appDir = path.dirname(fileURLToPath(import.meta.url));

// Set application name and user data directory in /tmp for sandbox compatibility
app.name = 'VIDEEP SOLAR';
app.setAppUserModelId('com.videepsolar.desktop');

if (!app.isPackaged && process.platform !== 'win32') {
  try {
    app.setPath('userData', path.join('/tmp', 'videep-solar-app-userData'));
  } catch { }
}

let mainWindow: BrowserWindowType | null = null;
let updateCheckInterval: ReturnType<typeof setInterval> | null = null;

function formatReleaseNotes(notes: unknown): string | undefined {
  if (typeof notes === 'string') return notes.replace(/<[^>]+>/g, '').trim() || undefined;
  if (Array.isArray(notes)) {
    return notes
      .map((n: any) => (typeof n?.note === 'string' ? n.note.replace(/<[^>]+>/g, '').trim() : ''))
      .filter(Boolean)
      .join(' • ') || undefined;
  }
  return undefined;
}

const isDev = process.env.NODE_ENV === 'development' || !app.isPackaged;

function createWindow() {
  const iconPath = app.isPackaged
    ? path.join(appDir, '../dist/assets/icon.png')
    : path.join(appDir, '../src/assets/icon.png');

  const win = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1024,
    minHeight: 700,
    title: 'VIDEEP SOLAR',
    backgroundColor: '#0f172a',
    frame: true, // Native Windows 10/11 titlebar or custom frameless with controls
    autoHideMenuBar: true,
    icon: iconPath,
    webPreferences: {
      // SECURE ELECTRON SETTINGS AS SPECIFIED
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      preload: path.join(appDir, 'preload.js'),
    },
  });
  mainWindow = win;

  // Security headers and navigation restrictions
  win.webContents.setWindowOpenHandler(() => {
    return { action: 'deny' };
  });

  const loadLocalBundle = () => {
    if (!win || win.isDestroyed()) return;
    win.loadFile(path.join(appDir, '../dist/index.html')).catch((err: unknown) => {
      console.error('Failed to load local index.html bundle:', err);
    });
  };

  win.webContents.on('did-fail-load', () => {
    if (win && !win.isDestroyed()) {
      loadLocalBundle();
    }
  });

  if (isDev && process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(process.env.VITE_DEV_SERVER_URL).catch(() => {
      if (win && !win.isDestroyed()) {
        loadLocalBundle();
      }
    });
  } else {
    loadLocalBundle();
  }

  win.once('ready-to-show', () => {
    if (win && !win.isDestroyed()) {
      win.show();
      win.focus();
    }
  });

  win.webContents.on('did-finish-load', () => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.focus();
    }
  });

  win.webContents.on('console-message', (_event: any, level: any, message: any, line: any, sourceId: any) => {
    console.log(`[Renderer Log ${level}]: ${message} (${sourceId}:${line})`);
  });

  // Safety fallback: Ensure window is revealed within 2.5 seconds regardless of asset delays
  setTimeout(() => {
    if (mainWindow && !mainWindow.isDestroyed() && !mainWindow.isVisible()) {
      mainWindow.show();
      mainWindow.focus();
    }
  }, 2500);

  win.on('closed', () => {
    mainWindow = null;
  });
}

// IPC Handlers for Windows desktop functionality
ipcMain.handle('app:get-version', () => {
  return app.getVersion();
});

ipcMain.handle('app:get-platform-info', () => {
  return {
    platform: process.platform,
    arch: process.arch,
    isWindows: process.platform === 'win32',
    appVersion: app.getVersion(),
  };
});

ipcMain.handle('window:minimize', () => {
  if (mainWindow) mainWindow.minimize();
});

ipcMain.handle('window:maximize', () => {
  if (mainWindow) {
    if (mainWindow.isMaximized()) {
      mainWindow.unmaximize();
    } else {
      mainWindow.maximize();
    }
  }
});

ipcMain.handle('window:close', () => {
  if (mainWindow) mainWindow.close();
});

ipcMain.handle('dialog:show-save-pdf', async (_event: any, defaultFilename: string) => {
  if (!mainWindow) return null;
  const result = await dialog.showSaveDialog(mainWindow, {
    title: 'Export Document to PDF',
    defaultPath: defaultFilename,
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
  });
  return result.filePath;
});

interface UpdateDiagnostics {
  deviceId: string;
  installedVersion: string;
  availableVersion: string | null;
  updateProviderUrl: string;
  updateSizeBytes: number | null;
  osVersion: string;
  architecture: string;
  lastCheckTimestamp: string | null;
  lastCheckResult: 'idle' | 'checking' | 'up-to-date' | 'update-available' | 'error';
  updateAvailableEmitted: boolean;
  downloadProgress: number;
  downloadStatus: 'idle' | 'downloading' | 'downloaded' | 'failed';
  installStatus: 'idle' | 'ready' | 'installing' | 'succeeded' | 'failed';
  ipcEventStatus: 'not-sent' | 'sent' | 'no-window';
  uiStatus:
    | 'Checking for updates'
    | 'You are up to date'
    | 'Update available'
    | 'Downloading update'
    | 'Download complete'
    | 'Ready to install'
    | 'Installing update'
    | 'Update successful'
    | 'Update failed'
    | 'Retry required';
  errorCode: string | null;
  errorMessage: string | null;
  networkStatus: 'online' | 'offline' | 'github-unreachable';
}

const UPDATE_PROVIDER_URL =
  'https://github.com/Sreeduvarakarajendran/videep_solar/releases/latest/download/latest.yml';

function getOrCreateDeviceId(): string {
  try {
    const filePath = path.join(app.getPath('userData'), 'videep-device-id.txt');
    if (fs.existsSync(filePath)) {
      const existing = fs.readFileSync(filePath, 'utf8').trim();
      if (existing) return existing;
    }
    const generated = `win-${crypto.randomUUID()}`;
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, generated, 'utf8');
    return generated;
  } catch {
    return `win-${crypto.randomUUID()}`;
  }
}

const updateDiagnostics: UpdateDiagnostics = {
  deviceId: getOrCreateDeviceId(),
  installedVersion: app.getVersion(),
  availableVersion: null,
  updateProviderUrl: UPDATE_PROVIDER_URL,
  updateSizeBytes: null,
  osVersion: `${process.platform} ${os.release()}`,
  architecture: process.arch,
  lastCheckTimestamp: null,
  lastCheckResult: 'idle',
  updateAvailableEmitted: false,
  downloadProgress: 0,
  downloadStatus: 'idle',
  installStatus: 'idle',
  ipcEventStatus: 'not-sent',
  uiStatus: 'You are up to date',
  errorCode: null,
  errorMessage: null,
  networkStatus: 'online',
};

let lastCheckEpochMs = 0;
let checkInFlight = false;
let latestUpdaterPayload: any = null;

async function getAutoUpdater() {
  const mod: any = await import('electron-updater');
  const updater = mod?.autoUpdater ?? mod?.default?.autoUpdater;
  if (!updater) {
    throw new Error('electron-updater autoUpdater export not found');
  }
  return updater;
}

function emitUpdaterStatus(payload: Record<string, any>) {
  if (mainWindow && !mainWindow.isDestroyed()) {
    updateDiagnostics.ipcEventStatus = 'sent';
    const enriched = { ...payload, diagnostics: { ...updateDiagnostics } };
    latestUpdaterPayload = enriched;
    mainWindow.webContents.send('updater:status', enriched);
  } else {
    updateDiagnostics.ipcEventStatus = 'no-window';
    latestUpdaterPayload = { ...payload, diagnostics: { ...updateDiagnostics } };
  }
}

function classifyNetworkStatus(err?: any): UpdateDiagnostics['networkStatus'] {
  if (!net.isOnline()) return 'offline';
  const msg = String(err?.message || '').toLowerCase();
  const code = String(err?.code || '').toLowerCase();
  if (
    msg.includes('etimedout') ||
    msg.includes('econnrefused') ||
    msg.includes('enotfound') ||
    msg.includes('network') ||
    msg.includes('err_internet_disconnected') ||
    code.includes('net')
  ) {
    return 'github-unreachable';
  }
  return 'online';
}

// Auto-updater setup for Windows production desktop builds (skipped in dev and Microsoft Store MSIX)
async function setupAutoUpdater() {
  if (isDev) {
    console.log('[AutoUpdater]: Skipping auto-update in development mode.');
    return;
  }
  if (process.windowsStore) {
    console.log('[AutoUpdater]: Microsoft Store MSIX container detected; updates are Store-managed.');
    updateDiagnostics.uiStatus = 'You are up to date';
    updateDiagnostics.updateProviderUrl = 'Microsoft Store (Store-managed)';
    return;
  }
  try {
    const autoUpdater = await getAutoUpdater();
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.allowDowngrade = false;

    autoUpdater.on('checking-for-update', () => {
      updateDiagnostics.installedVersion = app.getVersion();
      updateDiagnostics.lastCheckTimestamp = new Date().toISOString();
      updateDiagnostics.lastCheckResult = 'checking';
      updateDiagnostics.uiStatus = 'Checking for updates';
      updateDiagnostics.errorCode = null;
      updateDiagnostics.errorMessage = null;
      updateDiagnostics.networkStatus = net.isOnline() ? 'online' : 'offline';
      emitUpdaterStatus({ status: 'checking' });
    });

    autoUpdater.on('update-available', (info: any) => {
      const sizeBytes = Array.isArray(info?.files) && typeof info.files[0]?.size === 'number'
        ? info.files[0].size
        : null;
      updateDiagnostics.availableVersion = info?.version ?? null;
      updateDiagnostics.lastCheckResult = 'update-available';
      updateDiagnostics.updateAvailableEmitted = true;
      updateDiagnostics.updateSizeBytes = sizeBytes;
      updateDiagnostics.uiStatus = 'Update available';
      updateDiagnostics.downloadStatus = 'idle';
      updateDiagnostics.downloadProgress = 0;
      updateDiagnostics.errorCode = null;
      updateDiagnostics.errorMessage = null;
      emitUpdaterStatus({
        status: 'available',
        version: info?.version,
        sizeBytes,
        releaseDate: info?.releaseDate,
        releaseNotes: formatReleaseNotes(info?.releaseNotes),
      });
    });

    autoUpdater.on('update-not-available', (info: any) => {
      updateDiagnostics.availableVersion = info?.version ?? app.getVersion();
      updateDiagnostics.lastCheckResult = 'up-to-date';
      updateDiagnostics.uiStatus = 'You are up to date';
      updateDiagnostics.downloadStatus = 'idle';
      updateDiagnostics.downloadProgress = 0;
      updateDiagnostics.errorCode = null;
      updateDiagnostics.errorMessage = null;
      emitUpdaterStatus({
        status: 'not-available',
        version: info?.version,
      });
    });

    autoUpdater.on('download-progress', (progress: any) => {
      const pct = Math.floor(progress?.percent || 0);
      updateDiagnostics.uiStatus = 'Downloading update';
      updateDiagnostics.downloadStatus = 'downloading';
      updateDiagnostics.downloadProgress = pct;
      emitUpdaterStatus({
        status: 'downloading',
        percent: pct,
        bytesPerSecond: progress?.bytesPerSecond,
        transferred: progress?.transferred,
        total: progress?.total,
      });
    });

    autoUpdater.on('update-downloaded', (info: any) => {
      updateDiagnostics.availableVersion = info?.version ?? updateDiagnostics.availableVersion;
      updateDiagnostics.downloadStatus = 'downloaded';
      updateDiagnostics.downloadProgress = 100;
      updateDiagnostics.installStatus = 'ready';
      updateDiagnostics.uiStatus = 'Ready to install';
      updateDiagnostics.errorCode = null;
      updateDiagnostics.errorMessage = null;
      emitUpdaterStatus({
        status: 'downloaded',
        version: info?.version,
        releaseNotes: formatReleaseNotes(info?.releaseNotes),
      });
    });

    autoUpdater.on('error', (err: any) => {
      const code = String(err?.code || 'ERR_UPDATE_CHECK');
      const message = String(err?.message || 'Update check failed').slice(0, 300);
      updateDiagnostics.lastCheckResult = 'error';
      updateDiagnostics.networkStatus = classifyNetworkStatus(err);
      if (updateDiagnostics.downloadStatus === 'downloading') {
        updateDiagnostics.downloadStatus = 'failed';
        updateDiagnostics.uiStatus = 'Update failed';
      } else {
        updateDiagnostics.uiStatus = 'Retry required';
      }
      updateDiagnostics.errorCode = code;
      updateDiagnostics.errorMessage = message;
      console.warn('[AutoUpdater Warning]:', code, message);
      emitUpdaterStatus({
        status: 'error',
        message,
      });
    });

    const runSafeUpdateCheck = async (reason: string) => {
      if (checkInFlight) return;
      if (!net.isOnline()) {
        updateDiagnostics.lastCheckTimestamp = new Date().toISOString();
        updateDiagnostics.networkStatus = 'offline';
        updateDiagnostics.uiStatus = 'Retry required';
        updateDiagnostics.errorCode = 'ERR_NETWORK_OFFLINE';
        updateDiagnostics.errorMessage = 'No internet connection detected. Will retry when online.';
        return;
      }
      checkInFlight = true;
      lastCheckEpochMs = Date.now();
      try {
        await autoUpdater.checkForUpdates();
      } catch (err: any) {
        console.warn(`[AutoUpdater]: ${reason} check failed:`, err?.message);
      } finally {
        checkInFlight = false;
      }
    };

    // Check for updates automatically 5 seconds after startup
    setTimeout(() => {
      void runSafeUpdateCheck('startup');
    }, 5000);

    // Check periodically every 4 hours while the application remains open
    const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
    if (updateCheckInterval) clearInterval(updateCheckInterval);
    updateCheckInterval = setInterval(() => {
      void runSafeUpdateCheck('periodic-4h');
    }, FOUR_HOURS_MS);

    // Check when the application returns to the foreground (throttled to 15 minutes)
    const FOREGROUND_THROTTLE_MS = 15 * 60 * 1000;
    mainWindow?.on('focus', () => {
      if (Date.now() - lastCheckEpochMs >= FOREGROUND_THROTTLE_MS) {
        void runSafeUpdateCheck('foreground');
      }
    });
  } catch (err) {
    console.warn('[AutoUpdater]: Module not available or initialized:', err);
  }
}

ipcMain.handle('app:get-update-diagnostics', async () => ({
  ...updateDiagnostics,
  installedVersion: app.getVersion(),
  networkStatus: net.isOnline() ? updateDiagnostics.networkStatus : 'offline',
}));

ipcMain.handle('app:get-latest-update-status', async () => latestUpdaterPayload);

ipcMain.handle('app:check-for-updates', async () => {
  if (process.windowsStore) {
    return {
      storeManaged: true,
      updateInfo: { version: app.getVersion() },
      diagnostics: { ...updateDiagnostics, updateProviderUrl: 'Microsoft Store (Store-managed)' },
    };
  }
  if (!net.isOnline()) {
    updateDiagnostics.lastCheckTimestamp = new Date().toISOString();
    updateDiagnostics.lastCheckResult = 'error';
    updateDiagnostics.networkStatus = 'offline';
    updateDiagnostics.uiStatus = 'Retry required';
    updateDiagnostics.errorCode = 'ERR_NETWORK_OFFLINE';
    updateDiagnostics.errorMessage = 'Internet connection is offline.';
    return { error: updateDiagnostics.errorMessage, diagnostics: { ...updateDiagnostics } };
  }
  try {
    lastCheckEpochMs = Date.now();
    const autoUpdater = await getAutoUpdater();
    const res = await autoUpdater.checkForUpdates();
    return { ...res, diagnostics: { ...updateDiagnostics } };
  } catch (err: any) {
    updateDiagnostics.lastCheckResult = 'error';
    updateDiagnostics.networkStatus = classifyNetworkStatus(err);
    updateDiagnostics.uiStatus = 'Retry required';
    updateDiagnostics.errorCode = String(err?.code || 'ERR_UPDATE_CHECK');
    updateDiagnostics.errorMessage = String(err?.message || 'Failed to check for updates').slice(0, 300);
    return { error: updateDiagnostics.errorMessage, diagnostics: { ...updateDiagnostics } };
  }
});

ipcMain.handle('app:download-update', async () => {
  if (!net.isOnline()) {
    updateDiagnostics.networkStatus = 'offline';
    updateDiagnostics.downloadStatus = 'failed';
    updateDiagnostics.uiStatus = 'Retry required';
    updateDiagnostics.errorCode = 'ERR_NETWORK_OFFLINE';
    updateDiagnostics.errorMessage = 'Cannot download update while offline.';
    return { error: updateDiagnostics.errorMessage, diagnostics: { ...updateDiagnostics } };
  }
  try {
    updateDiagnostics.uiStatus = 'Downloading update';
    updateDiagnostics.downloadStatus = 'downloading';
    updateDiagnostics.errorCode = null;
    updateDiagnostics.errorMessage = null;
    const autoUpdater = await getAutoUpdater();
    await autoUpdater.downloadUpdate();
    return { ok: true, diagnostics: { ...updateDiagnostics } };
  } catch (err: any) {
    const message = String(err?.message || 'Failed to download update').slice(0, 300);
    updateDiagnostics.networkStatus = classifyNetworkStatus(err);
    updateDiagnostics.downloadStatus = 'failed';
    updateDiagnostics.uiStatus = 'Update failed';
    updateDiagnostics.errorCode = String(err?.code || 'ERR_DOWNLOAD_FAILED');
    updateDiagnostics.errorMessage = message;
    return { error: message, diagnostics: { ...updateDiagnostics } };
  }
});

ipcMain.handle('app:quit-and-install', async () => {
  try {
    updateDiagnostics.installStatus = 'installing';
    updateDiagnostics.uiStatus = 'Installing update';
    const { autoUpdater } = await import('electron-updater');
    autoUpdater.quitAndInstall(false, true);
    return { ok: true };
  } catch (err: any) {
    const message = String(err?.message || 'Failed to launch installer').slice(0, 300);
    updateDiagnostics.installStatus = 'failed';
    updateDiagnostics.uiStatus = 'Update failed';
    updateDiagnostics.errorCode = String(err?.code || 'ERR_QUIT_AND_INSTALL');
    updateDiagnostics.errorMessage = message;
    mainWindow?.webContents.send('updater:status', {
      status: 'error',
      message,
      diagnostics: { ...updateDiagnostics },
    });
    console.error('Failed to quit and install update:', err);
    return { error: message, diagnostics: { ...updateDiagnostics } };
  }
});

function migrateLegacyUserData() {
  if (process.platform !== 'win32' || process.windowsStore || !app.isPackaged) {
    return;
  }
  try {
    const appDataDir = app.getPath('appData');
    const legacyDir = path.join(appDataDir, 'Videep Solar Systems');
    const currentDir = app.getPath('userData');
    const marker = path.join(currentDir, '.migrated-from-v100');
    if (!fs.existsSync(legacyDir) || fs.existsSync(marker)) {
      return;
    }
    fs.mkdirSync(currentDir, { recursive: true });
    for (const entry of ['videep-device-id.txt', 'Local Storage', 'IndexedDB', 'Preferences']) {
      const src = path.join(legacyDir, entry);
      const dest = path.join(currentDir, entry);
      if (fs.existsSync(src) && !fs.existsSync(dest)) {
        fs.cpSync(src, dest, { recursive: true, force: false });
      }
    }
    fs.writeFileSync(marker, new Date().toISOString(), 'utf8');
  } catch (err) {
    console.warn('[UserDataMigration]: Non-fatal migration warning:', err);
  }
}

// App Lifecycle
app.whenReady().then(() => {
  migrateLegacyUserData();
  createWindow();
  setupAutoUpdater();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      createWindow();
    }
  });
});

app.on('will-quit', () => {
  if (updateCheckInterval) {
    clearInterval(updateCheckInterval);
    updateCheckInterval = null;
  }
});

app.on('window-all-closed', () => {
  app.quit();
});
