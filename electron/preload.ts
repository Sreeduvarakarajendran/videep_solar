// In Electron sandboxed renderer, preload scripts are evaluated in CommonJS scope
// contextBridge and ipcRenderer are exposed by Electron's sandbox module loader
const { contextBridge, ipcRenderer } = require('electron');

export interface ElectronAPI {
  getVersion: () => Promise<string>;
  getPlatformInfo: () => Promise<{
    platform: string;
    arch: string;
    isWindows: boolean;
    appVersion: string;
  }>;
  minimizeWindow: () => Promise<void>;
  maximizeWindow: () => Promise<void>;
  closeWindow: () => Promise<void>;
  showSavePdfDialog: (defaultFilename: string) => Promise<string | null>;
  checkForUpdates?: () => Promise<any>;
  downloadUpdate?: () => Promise<any>;
  getUpdateDiagnostics?: () => Promise<any>;
  getLatestUpdateStatus?: () => Promise<any>;
  quitAndInstall?: () => Promise<any>;
  onUpdateStatus?: (callback: (data: any) => void) => () => void;
}

const api: ElectronAPI = {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  getPlatformInfo: () => ipcRenderer.invoke('app:get-platform-info'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  showSavePdfDialog: (defaultFilename: string) => ipcRenderer.invoke('dialog:show-save-pdf', defaultFilename),
  checkForUpdates: () => ipcRenderer.invoke('app:check-for-updates'),
  downloadUpdate: () => ipcRenderer.invoke('app:download-update'),
  getUpdateDiagnostics: () => ipcRenderer.invoke('app:get-update-diagnostics'),
  getLatestUpdateStatus: () => ipcRenderer.invoke('app:get-latest-update-status'),
  quitAndInstall: () => ipcRenderer.invoke('app:quit-and-install'),
  onUpdateStatus: (callback: (data: any) => void) => {
    const subscription = (_event: any, data: any) => callback(data);
    ipcRenderer.on('updater:status', subscription);
    return () => {
      ipcRenderer.removeListener('updater:status', subscription);
    };
  },
};

// Safe Context Bridge exposure
contextBridge.exposeInMainWorld('electronAPI', api);
