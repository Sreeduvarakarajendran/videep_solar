import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { AuditLog, AuditLogFilter } from '../types/audit.types';
import { localTestStore } from './localTestStore';

/**
 * Strips undefined values recursively so Firestore does not reject documents
 */
function sanitizeData<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeData(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export const auditService = {
  /**
   * Append an immutable audit entry to the organization ledger.
   * Does not throw if writing fails to avoid blocking primary business operations.
   */
  async logAction(
    entry: Omit<AuditLog, 'id' | 'timestamp'> & { timestamp?: string }
  ): Promise<AuditLog | null> {
    if (localTestStore.isTestModeActive()) {
      const logRecord: AuditLog = {
        ...entry,
        id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
        timestamp: entry.timestamp || new Date().toISOString(),
        previousData: entry.previousData || null,
        newData: entry.newData || null,
      };
      localTestStore.logAudit(logRecord);
      return logRecord;
    }
    try {
      if (!entry.organizationId) {
        console.warn('AuditLog ignored: missing organizationId', entry);
        return null;
      }

      const logRef = doc(collection(db, 'auditLogs'));
      const logRecord: AuditLog = {
        ...entry,
        id: logRef.id,
        timestamp: entry.timestamp || new Date().toISOString(),
        previousData: entry.previousData || null,
        newData: entry.newData || null,
      };

      await setDoc(logRef, sanitizeData(logRecord));
      return logRecord;
    } catch (err) {
      console.error('Failed to write immutable audit log:', err);
      return null;
    }
  },

  /**
   * Retrieve audit logs with multi-parameter filtering
   */
  async getAuditLogs(
    organizationId: string,
    filter?: AuditLogFilter
  ): Promise<AuditLog[]> {
    if (localTestStore.isTestModeActive()) {
      let logs = localTestStore.getAuditLogs();
      logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      if (filter) {
        if (filter.module && filter.module !== 'ALL') {
          logs = logs.filter(l => l.module === filter.module);
        }
        if (filter.action && filter.action !== 'ALL') {
          logs = logs.filter(l => l.action.toLowerCase().includes(filter.action!.toLowerCase()));
        }
        if (filter.userId && filter.userId !== 'ALL') {
          logs = logs.filter(l => l.userId === filter.userId);
        }
        if (filter.recordId) {
          logs = logs.filter(l => 
            l.recordId === filter.recordId || 
            (l.recordNumber && l.recordNumber.toLowerCase().includes(filter.recordId!.toLowerCase()))
          );
        }
        if (filter.startDate) {
          const start = new Date(filter.startDate).getTime();
          logs = logs.filter(l => new Date(l.timestamp).getTime() >= start);
        }
        if (filter.endDate) {
          const end = new Date(filter.endDate).getTime() + 86400000;
          logs = logs.filter(l => new Date(l.timestamp).getTime() <= end);
        }
        if (filter.search) {
          const s = filter.search.toLowerCase();
          logs = logs.filter(l => 
            (l.userName && l.userName.toLowerCase().includes(s)) ||
            (l.recordNumber && l.recordNumber.toLowerCase().includes(s)) ||
            (l.recordId && l.recordId.toLowerCase().includes(s)) ||
            (l.details && l.details.toLowerCase().includes(s)) ||
            (l.action && l.action.toLowerCase().includes(s))
          );
        }
        if (filter.limit && filter.limit > 0) {
          logs = logs.slice(0, filter.limit);
        }
      }
      return logs;
    }
    try {
      const q = query(
        collection(db, 'auditLogs'),
        where('organizationId', '==', organizationId)
      );

      const snap = await getDocs(q);
      let logs: AuditLog[] = snap.docs.map(d => d.data() as AuditLog);

      // Sort descending by timestamp
      logs.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

      // Client-side filtering for flexible combined queries
      if (filter) {
        if (filter.module && filter.module !== 'ALL') {
          logs = logs.filter(l => l.module === filter.module);
        }
        if (filter.action && filter.action !== 'ALL') {
          logs = logs.filter(l => l.action.toLowerCase().includes(filter.action!.toLowerCase()));
        }
        if (filter.userId && filter.userId !== 'ALL') {
          logs = logs.filter(l => l.userId === filter.userId);
        }
        if (filter.recordId) {
          logs = logs.filter(l => 
            l.recordId === filter.recordId || 
            (l.recordNumber && l.recordNumber.toLowerCase().includes(filter.recordId!.toLowerCase()))
          );
        }
        if (filter.startDate) {
          const start = new Date(filter.startDate).getTime();
          logs = logs.filter(l => new Date(l.timestamp).getTime() >= start);
        }
        if (filter.endDate) {
          const end = new Date(filter.endDate).getTime() + 86400000; // include full day
          logs = logs.filter(l => new Date(l.timestamp).getTime() <= end);
        }
        if (filter.search) {
          const s = filter.search.toLowerCase();
          logs = logs.filter(l => 
            (l.userName && l.userName.toLowerCase().includes(s)) ||
            (l.recordNumber && l.recordNumber.toLowerCase().includes(s)) ||
            (l.recordId && l.recordId.toLowerCase().includes(s)) ||
            (l.details && l.details.toLowerCase().includes(s)) ||
            (l.action && l.action.toLowerCase().includes(s))
          );
        }
        if (filter.limit && filter.limit > 0) {
          logs = logs.slice(0, filter.limit);
        }
      }

      return logs;
    } catch (err) {
      console.error('Error fetching audit logs:', err);
      return [];
    }
  }
};
