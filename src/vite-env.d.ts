/// <reference types="vite/client" />

import { ElectronAPI } from '../electron/preload';

declare global {
  interface Window {
    electronAPI?: ElectronAPI;
  }
  const __APP_VERSION__: string;
  const __APP_BUILD_ID__: string;
}

declare module 'electron-updater' {
  export const autoUpdater: any;
}
