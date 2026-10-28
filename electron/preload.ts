import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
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
}

const api: ElectronAPI = {
  getVersion: () => ipcRenderer.invoke('app:get-version'),
  getPlatformInfo: () => ipcRenderer.invoke('app:get-platform-info'),
  minimizeWindow: () => ipcRenderer.invoke('window:minimize'),
  maximizeWindow: () => ipcRenderer.invoke('window:maximize'),
  closeWindow: () => ipcRenderer.invoke('window:close'),
  showSavePdfDialog: (defaultFilename: string) => ipcRenderer.invoke('dialog:show-save-pdf', defaultFilename),
};

// Safe Context Bridge exposure
contextBridge.exposeInMainWorld('electronAPI', api);
