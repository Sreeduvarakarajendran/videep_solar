import { approvalService } from '../src/services/approvalService';
import { offlineStorageService } from '../src/services/offlineStorageService';

export async function testApprovalAndOfflineSync(): Promise<{ name: string; passed: boolean; error?: string }> {
  try {
    // 1. Mandatory Remarks Validation on Rejection
    let threwOnEmptyRemarks = false;
    try {
      await approvalService.rejectQuotation('q_1', '', { uid: 'admin_1', name: 'Admin' });
    } catch (err: any) {
      if (err.message.includes('Mandatory requirement: Rejection remarks must be provided')) {
        threwOnEmptyRemarks = true;
      }
    }
    if (!threwOnEmptyRemarks) {
      throw new Error('Expected rejection without remarks to fail');
    }

    // 2. Conflict Detection Test (Never silently overwrite server changes)
    const localTime = '2026-11-03T10:00:00.000Z';
    const serverTimeOlder = '2026-11-03T09:30:00.000Z';
    const serverTimeNewer = '2026-11-03T10:30:00.000Z';

    const noConflict = offlineStorageService.detectConflict(localTime, serverTimeOlder);
    if (noConflict.hasConflict) {
      throw new Error('Expected no conflict when server data is older than local write');
    }

    const conflictDetected = offlineStorageService.detectConflict(localTime, serverTimeNewer);
    if (!conflictDetected.hasConflict) {
      throw new Error('Expected conflict when server data was updated after local snapshot');
    }

    return { name: 'Approval Synchronization & Conflict Protection', passed: true };
  } catch (err: any) {
    return { name: 'Approval Synchronization & Conflict Protection', passed: false, error: err.message };
  }
}
