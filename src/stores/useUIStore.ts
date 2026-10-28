import { create } from 'zustand';

interface UIState {
  sidebarCollapsed: boolean;
  isOnline: boolean;
  activeQuickSearch: boolean;
  appVersion: string;
  isShortcutsOpen: boolean;
  isWorkflowBarOpen: boolean;
  
  toggleSidebar: () => void;
  setSidebarCollapsed: (collapsed: boolean) => void;
  setIsOnline: (online: boolean) => void;
  setActiveQuickSearch: (open: boolean) => void;
  setAppVersion: (version: string) => void;
  setIsShortcutsOpen: (open: boolean) => void;
  toggleWorkflowBar: () => void;
}

export const useUIStore = create<UIState>((set) => ({
  sidebarCollapsed: false,
  isOnline: navigator.onLine,
  activeQuickSearch: false,
  appVersion: '1.0.0',
  isShortcutsOpen: false,
  isWorkflowBarOpen: true,

  toggleSidebar: () => set((state) => ({ sidebarCollapsed: !state.sidebarCollapsed })),
  setSidebarCollapsed: (sidebarCollapsed) => set({ sidebarCollapsed }),
  setIsOnline: (isOnline) => set({ isOnline }),
  setActiveQuickSearch: (activeQuickSearch) => set({ activeQuickSearch }),
  setAppVersion: (appVersion) => set({ appVersion }),
  setIsShortcutsOpen: (isShortcutsOpen) => set({ isShortcutsOpen }),
  toggleWorkflowBar: () => set((state) => ({ isWorkflowBarOpen: !state.isWorkflowBarOpen })),
}));
