import AsyncStorage from '@react-native-async-storage/async-storage';
import { Lead } from '../types';

export interface QueuedSyncItem {
  id: string;
  type: 'UPDATE_LEAD' | 'SUBMIT_SURVEY' | 'SUBMIT_QUOTE' | 'SAVE_SALES_ORDER_FORM';
  leadId: string;
  payload: Record<string, any>;
  timestamp: string;
  retryCount: number;
}

export const offlineStorageService = {
  ASSIGNMENTS_CACHE_KEY: '@videep_cached_assignments',
  SYNC_QUEUE_KEY: '@videep_sync_queue',

  /**
   * Cache assignments for offline viewing
   */
  async cacheAssignments(leads: Lead[]): Promise<void> {
    await AsyncStorage.setItem(this.ASSIGNMENTS_CACHE_KEY, JSON.stringify(leads));
  },

  /**
   * Read cached assignments while offline
   */
  async getCachedAssignments(): Promise<Lead[]> {
    const raw = await AsyncStorage.getItem(this.ASSIGNMENTS_CACHE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  /**
   * Enqueue a pending mutation when offline
   */
  async enqueueMutation(item: Omit<QueuedSyncItem, 'id' | 'timestamp' | 'retryCount'>): Promise<void> {
    const queue = await this.getSyncQueue();
    const newItem: QueuedSyncItem = {
      ...item,
      id: `queue_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`,
      timestamp: new Date().toISOString(),
      retryCount: 0,
    };
    queue.push(newItem);
    await AsyncStorage.setItem(this.SYNC_QUEUE_KEY, JSON.stringify(queue));
  },

  /**
   * Read current offline sync queue
   */
  async getSyncQueue(): Promise<QueuedSyncItem[]> {
    const raw = await AsyncStorage.getItem(this.SYNC_QUEUE_KEY);
    if (!raw) return [];
    try {
      return JSON.parse(raw);
    } catch {
      return [];
    }
  },

  /**
   * Dequeue an item after successful sync
   */
  async dequeueMutation(itemId: string): Promise<void> {
    let queue = await this.getSyncQueue();
    queue = queue.filter(it => it.id !== itemId);
    await AsyncStorage.setItem(this.SYNC_QUEUE_KEY, JSON.stringify(queue));
  },

  /**
   * Conflict Detection: Compares local draft timestamp against server timestamp
   * Returns true if server has newer data, preventing silent overwrites
   */
  detectConflict(localTimestamp: string, serverTimestamp: string): { hasConflict: boolean; reason?: string } {
    if (!localTimestamp || !serverTimestamp) {
      return { hasConflict: false };
    }

    const localMs = new Date(localTimestamp).getTime();
    const serverMs = new Date(serverTimestamp).getTime();

    // If server document was updated more recently than local write
    if (serverMs > localMs) {
      return {
        hasConflict: true,
        reason: 'This lead has been modified by office personnel on desktop since your last download. Review server changes before overwriting.',
      };
    }

    return { hasConflict: false };
  }
};
