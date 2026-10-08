import { create } from 'zustand';

interface UIState {
  sidebarCollapsed: boolean;
  isOnline: boolean;
  activeQuickSearch: boolean;
  appVersion: string;
  
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setIsOnline: (online: boolean) => void;
  setActiveQuickSearch: (open: boolean) => void;
  setAppVersion: (version: string) => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  isOnline: navigator.onLine,
  activeQuickSearch: false,
  appVersion: '1.0.0',

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setActiveQuickSearch: (activeQuickSearch) => set({ activeQuickSearch }),
  setAppVersion: (appVersion) => set({ appVersion }),
}));
