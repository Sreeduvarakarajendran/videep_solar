import { app, BrowserWindow, ipcMain, dialog } from 'electron';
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

// Auto-updater setup for Windows production desktop builds
async function setupAutoUpdater() {
  if (isDev) {
    console.log('[AutoUpdater]: Skipping auto-update in development mode.');
    return;
  }
  try {
    const { autoUpdater } = await import('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.autoInstallOnAppQuit = true;
    autoUpdater.allowDowngrade = false;

    autoUpdater.on('checking-for-update', () => {
      mainWindow?.webContents.send('updater:status', { status: 'checking' });
    });

    autoUpdater.on('update-available', (info: any) => {
      mainWindow?.webContents.send('updater:status', {
        status: 'available',
        version: info?.version,
        releaseDate: info?.releaseDate,
        releaseNotes: formatReleaseNotes(info?.releaseNotes),
      });
    });

    autoUpdater.on('update-not-available', (info: any) => {
      mainWindow?.webContents.send('updater:status', {
        status: 'not-available',
        version: info?.version,
      });
    });

    autoUpdater.on('download-progress', (progress: any) => {
      mainWindow?.webContents.send('updater:status', {
        status: 'downloading',
        percent: Math.floor(progress?.percent || 0),
        bytesPerSecond: progress?.bytesPerSecond,
        transferred: progress?.transferred,
        total: progress?.total,
      });
    });

    autoUpdater.on('update-downloaded', (info: any) => {
      mainWindow?.webContents.send('updater:status', {
        status: 'downloaded',
        version: info?.version,
        releaseNotes: formatReleaseNotes(info?.releaseNotes),
      });
    });

    autoUpdater.on('error', (err: any) => {
      console.warn('[AutoUpdater Warning]:', err?.message);
      mainWindow?.webContents.send('updater:status', {
        status: 'error',
        message: err?.message || 'Update check failed',
      });
    });

    // Check for updates automatically 5 seconds after startup
    setTimeout(() => {
      autoUpdater.checkForUpdatesAndNotify().catch((err: any) => {
        console.warn('[AutoUpdater]: Automatic check failed:', err?.message);
      });
    }, 5000);

    // Check periodically every 4 hours while the application remains open
    const FOUR_HOURS_MS = 4 * 60 * 60 * 1000;
    if (updateCheckInterval) clearInterval(updateCheckInterval);
    updateCheckInterval = setInterval(() => {
      autoUpdater.checkForUpdatesAndNotify().catch((err: any) => {
        console.warn('[AutoUpdater]: Periodic check failed:', err?.message);
      });
    }, FOUR_HOURS_MS);
  } catch (err) {
    console.warn('[AutoUpdater]: Module not available or initialized:', err);
  }
}

ipcMain.handle('app:check-for-updates', async () => {
  try {
    const { autoUpdater } = await import('electron-updater');
    return await autoUpdater.checkForUpdates();
  } catch (err: any) {
    return { error: err?.message || 'Failed to check for updates' };
  }
});

ipcMain.handle('app:quit-and-install', async () => {
  try {
    const { autoUpdater } = await import('electron-updater');
    autoUpdater.quitAndInstall(false, true);
  } catch (err) {
    console.error('Failed to quit and install update:', err);
  }
});

// App Lifecycle
app.whenReady().then(() => {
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
