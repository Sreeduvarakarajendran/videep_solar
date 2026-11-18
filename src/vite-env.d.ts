/// <reference types="vite/client" />

import { ElectronAPI } from '../electron/preload';

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
}

declare module 'electron-updater' {
  export const autoUpdater: any;
}
