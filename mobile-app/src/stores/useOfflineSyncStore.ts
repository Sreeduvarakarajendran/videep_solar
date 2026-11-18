import { create } from 'zustand';
import { offlineStorageService, QueuedSyncItem } from '../services/offlineStorageService';

interface OfflineSyncState {
  isOnline: boolean;
  isSyncing: boolean;
  queuedCount: number;
  queue: QueuedSyncItem[];

  setOnlineStatus: (isOnline: boolean) => void;
  refreshQueue: () => Promise<void>;
  enqueueAction: (item: Omit<QueuedSyncItem, 'id' | 'timestamp' | 'retryCount'>) => Promise<void>;
}

export const useOfflineSyncStore = create<OfflineSyncState>((set, get) => ({
  isOnline: true,
  isSyncing: false,
  queuedCount: 0,
  queue: [],

  setOnlineStatus: (isOnline: boolean) => set({ isOnline }),

  refreshQueue: async () => {
    const queue = await offlineStorageService.getSyncQueue();
    set({ queue, queuedCount: queue.length });
  },

  enqueueAction: async (item) => {
    await offlineStorageService.enqueueMutation(item);
    await get().refreshQueue();
  },
}));
