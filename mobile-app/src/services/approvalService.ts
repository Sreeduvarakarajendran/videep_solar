import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc,
  updateDoc, 
  query, 
  where,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Quotation, QuotationStatus } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { notificationService } from './notificationService';
import { sanitizeLeadNumber, sanitizeText } from '../utils/sanitizer';

export interface ApproverUser {
  uid: string;
  name: string;
  role?: string;
}

export const approvalService = {
  /**
   * Fetch all quotations pending approval for Admin review
   */
  async getPendingQuotations(organizationId: string = DEFAULT_ORGANIZATION_ID): Promise<Quotation[]> {
    const q = query(
      collection(db, 'quotations'),
      where('organizationId', '==', organizationId),
      where('status', '==', 'PENDING_ADMIN_APPROVAL')
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));
  },

  /**
   * Fetch all quotations for Admin with optional status and location filter
   */
  async getAdminQuotations(options: {
    organizationId?: string;
    statusFilter?: string; // 'pending' | 'changes_requested' | 'approved' | 'all'
    locationFilter?: string;
  }): Promise<Quotation[]> {
    const orgId = options.organizationId || DEFAULT_ORGANIZATION_ID;
    const quotesRef = collection(db, 'quotations');
    const q = query(quotesRef, where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    let quotes = snap.docs.map(d => {
      const data = d.data() as Quotation;
      return {
        ...data,
        id: d.id,
        leadNumber: sanitizeLeadNumber(data.leadNumber || (data as any).leadId),
        customerName: sanitizeText(data.customerName),
        companyName: sanitizeText(data.companyName),
      } as Quotation;
    });

    if (options.statusFilter && options.statusFilter !== 'all') {
      if (options.statusFilter === 'pending') {
        quotes = quotes.filter(q => q.status === 'PENDING_ADMIN_APPROVAL');
      } else if (options.statusFilter === 'changes_requested' || options.statusFilter === 'revision') {
        quotes = quotes.filter(q => q.status === 'CHANGES_REQUESTED' || q.status === 'REJECTED');
      } else if (options.statusFilter === 'approved') {
        quotes = quotes.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED');
      }
    }

    if (options.locationFilter && options.locationFilter !== 'All Locations') {
      const loc = options.locationFilter.toLowerCase();
      quotes = quotes.filter(q => {
        const text = `${q.town || ''} ${q.customerAddress || ''} ${q.installationAddress || ''}`.toLowerCase();
        return text.includes(loc);
      });
    }

    return quotes;
  },

  /**
   * Fetch all quotations for a technician to track approval status
   */
  async getTechnicianQuotations(technicianUid: string, organizationId: string = DEFAULT_ORGANIZATION_ID): Promise<Quotation[]> {
    const q = query(
      collection(db, 'quotations'),
      where('organizationId', '==', organizationId),
      where('createdBy', '==', technicianUid)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));
  },

  /**
   * Real-Time Synchronization: Admin listens for incoming technician quotation approval requests
   */
  subscribeToPendingApprovals(
    organizationId: string = DEFAULT_ORGANIZATION_ID,
    onUpdate: (quotations: Quotation[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const q = query(
      collection(db, 'quotations'),
      where('organizationId', '==', organizationId),
      where('status', '==', 'PENDING_ADMIN_APPROVAL')
    );
    return onSnapshot(
      q,
      (snap) => {
        onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Quotation)));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  /**
   * Real-Time Synchronization: Technician listens for Admin approval/rejection updates
   */
  subscribeToTechnicianQuotations(
    technicianUid: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID,
    onUpdate: (quotations: Quotation[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const q = query(
      collection(db, 'quotations'),
      where('organizationId', '==', organizationId),
      where('createdBy', '==', technicianUid)
    );
    return onSnapshot(
      q,
      (snap) => {
        onUpdate(snap.docs.map((d) => ({ id: d.id, ...d.data() } as Quotation)));
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  /**
   * Action: Admin Approves Quotation
   * Enforces security role validation and records audit log & technician notification.
   */
  async approveQuotation(
    quoteId: string, 
    currentUser: ApproverUser,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<Quotation> {
    // Security check: Only Admin / Operations Manager can approve quotations
    if (currentUser.role && currentUser.role !== 'ADMIN' && currentUser.role !== 'MANAGER') {
      throw new Error('Unauthorized: Only Administrators and Operations Managers are authorized to approve solar quotations.');
    }

    const quoteRef = doc(db, 'quotations', quoteId);
    const now = new Date().toISOString();

    let currentQuote: Quotation = {
      id: quoteId,
      quotationNumber: quoteId,
      customerName: 'Customer',
      grandTotal: 0,
      status: 'APPROVED',
      createdAt: now,
      updatedAt: now,
    } as Quotation;

    try {
      const snap = await Promise.race([
        getDoc(quoteRef),
        new Promise<any>((_, reject) => setTimeout(() => reject(new Error('timeout')), 2000))
      ]);
      if (snap && snap.exists()) {
        currentQuote = { id: snap.id, ...snap.data() } as Quotation;
      }
    } catch {
      // Continue with fast optimistic update
    }

    const history = Array.isArray((currentQuote as any).approvalHistory) ? [...(currentQuote as any).approvalHistory] : [];
    const quoteVersion = (currentQuote as any).quotationVersion || currentQuote.version || 1;
    history.push({
      action: 'ADMIN_APPROVED',
      status: 'APPROVED',
      byUserId: currentUser.uid,
      byUserName: currentUser.name,
      byRole: currentUser.role || 'ADMIN',
      timestamp: now,
      remarks: 'Approved for customer presentation and technical survey.',
      version: quoteVersion,
    });

    const updates = {
      status: 'APPROVED' as QuotationStatus,
      adminApprovalStatus: 'APPROVED' as const,
      customerAcceptanceStatus: (currentQuote as any).customerAcceptanceStatus || 'AWAITING_CUSTOMER_RESPONSE',
      approvedBy: currentUser.uid,
      approvedByName: currentUser.name,
      approvedAt: now,
      approvalRemarks: 'Approved for customer presentation and technical survey.',
      approvalHistory: history,
      updatedAt: now,
    };

    // Execute Firestore quote update and lead update in parallel using setDoc merge for sub-second response
    const firestorePromises: Promise<any>[] = [
      setDoc(quoteRef, updates, { merge: true })
    ];

    if (currentQuote.leadId) {
      const leadRef = doc(db, 'leads', currentQuote.leadId);
      firestorePromises.push(
        setDoc(leadRef, {
          quotationStatus: 'APPROVED',
          adminApprovalStatus: 'APPROVED',
          workflowStage: 'ADMIN_APPROVED',
          quotationApprovedAt: now,
          updatedAt: now,
        }, { merge: true }).catch((lErr) => console.warn('Could not update lead quotation status in Firestore:', lErr))
      );
    }
    await Promise.all(firestorePromises);

    const updatedQuote: Quotation = {
      ...currentQuote,
      ...updates,
    };

    // Non-blocking background dispatch of technician notification & immutable audit log
    Promise.all([
      notificationService.notifyTechnicianQuotationApproved(
        updatedQuote,
        currentUser.name,
        organizationId
      ).catch((notifErr) => console.warn('Could not dispatch technician approval notification:', notifErr)),
      setDoc(doc(collection(db, 'auditLogs')), {
        id: `audit_${Date.now()}`,
        organizationId,
        userId: currentUser.uid,
        userName: currentUser.name,
        action: 'QUOTATION_APPROVED',
        category: 'BILLING',
        resourceId: quoteId,
        resourceName: updatedQuote.quotationNumber,
        details: `Quotation ${updatedQuote.quotationNumber} approved for ₹${Number(updatedQuote.grandTotal || 0).toLocaleString('en-IN')}`,
        createdAt: now,
      }).catch((auditErr) => console.warn('Could not record quotation approval audit log:', auditErr)),
    ]).catch(() => {});

    return updatedQuote;
  },

  /**
   * Action: Admin Rejects Quotation / Requests Changes
   * Enforces mandatory rejection remarks, security checks, and dispatches notification.
   */
  async rejectQuotation(
    quoteId: string, 
    remarks: string,
    currentUser: ApproverUser,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<Quotation> {
    if (!remarks || !remarks.trim()) {
      throw new Error('Mandatory requirement: Rejection remarks must be provided for the technician.');
    }

    // Security check: Only Admin / Manager can reject quotations
    if (currentUser.role && currentUser.role !== 'ADMIN' && currentUser.role !== 'MANAGER') {
      throw new Error('Unauthorized: Only Administrators and Operations Managers can review or reject quotations.');
    }

    const quoteRef = doc(db, 'quotations', quoteId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) {
      throw new Error(`Quotation record ${quoteId} not found.`);
    }

    const currentQuote = { id: snap.id, ...snap.data() } as Quotation;
    const now = new Date().toISOString();

    const updates = {
      status: 'CHANGES_REQUESTED' as QuotationStatus,
      adminApprovalStatus: 'CHANGES_REQUESTED' as const,
      rejectedBy: currentUser.uid,
      rejectedByName: currentUser.name,
      rejectedAt: now,
      approvalRemarks: remarks.trim(),
      rejectionReason: remarks.trim(),
      updatedAt: now,
    };

    await updateDoc(quoteRef, updates);

    // Synchronize to Firestore lead record so software and app ecosystems reflect rejection/revision immediately
    if (currentQuote.leadId) {
      try {
        const leadRef = doc(db, 'leads', currentQuote.leadId);
        await updateDoc(leadRef, {
          quotationStatus: 'CHANGES_REQUESTED',
          adminApprovalStatus: 'CHANGES_REQUESTED',
          workflowStage: 'QUOTATION_PREPARED',
          approvalRemarks: remarks.trim(),
          updatedAt: now,
        });
      } catch (lErr) {
        console.warn('Could not update lead quotation status in Firestore:', lErr);
      }
    }

    const updatedQuote: Quotation = {
      ...currentQuote,
      ...updates,
    };

    // 1. Send real-time notification to technician with rejection remarks
    try {
      await notificationService.notifyTechnicianQuotationRejected(
        updatedQuote,
        currentUser.name,
        remarks.trim(),
        organizationId
      );
    } catch (notifErr) {
      console.warn('Could not dispatch technician rejection notification:', notifErr);
    }

    // 2. Record audit log
    try {
      const auditRef = doc(collection(db, 'auditLogs'));
      await setDoc(auditRef, {
        id: auditRef.id,
        organizationId,
        userId: currentUser.uid,
        userName: currentUser.name,
        action: 'QUOTATION_CHANGES_REQUESTED',
        category: 'BILLING',
        resourceId: quoteId,
        resourceName: updatedQuote.quotationNumber,
        details: `Quotation ${updatedQuote.quotationNumber} returned for revision: "${remarks.trim()}"`,
        createdAt: now,
      });
    } catch (auditErr) {
      console.warn('Could not record quotation rejection audit log:', auditErr);
    }

    return updatedQuote;
  },

  /**
   * Action: Record Customer Approval / Revision / Rejection for an Admin-Approved Quotation.
   * Strictly updates customerAcceptanceStatus & notifies Telecalling — NEVER auto-creates a Final Sales Order.
   */
  async recordCustomerAcceptance(
    quoteId: string,
    decision: 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED',
    currentUser: ApproverUser,
    remarks?: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<Quotation> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical users cannot record customer quotation acceptance.');
    }

    const quoteRef = doc(db, 'quotations', quoteId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) {
      throw new Error(`Quotation record ${quoteId} not found.`);
    }

    const currentQuote = { id: snap.id, ...snap.data() } as Quotation;
    if (currentQuote.adminApprovalStatus !== 'APPROVED' && currentQuote.status !== 'APPROVED') {
      throw new Error('Customer acceptance can only be recorded after Admin Approval.');
    }

    const now = new Date().toISOString();
    const nextQuoteStatus =
      decision === 'ACCEPTED'
        ? ('APPROVED' as QuotationStatus)
        : decision === 'REVISION_REQUESTED'
        ? ('CHANGES_REQUESTED' as QuotationStatus)
        : ('REJECTED' as QuotationStatus);
    const acceptanceStatus =
      decision === 'ACCEPTED'
        ? 'CUSTOMER_ACCEPTED'
        : decision === 'REVISION_REQUESTED'
        ? 'CUSTOMER_REVISION_REQUESTED'
        : 'CUSTOMER_REJECTED';
    const nextWorkflowStage =
      decision === 'ACCEPTED'
        ? 'CUSTOMER_ACCEPTED'
        : decision === 'REVISION_REQUESTED'
        ? 'QUOTATION_PREPARED'
        : 'LOST';

    const acceptanceRecord = {
      status: acceptanceStatus,
      confirmedBy: currentUser.uid,
      confirmedByName: currentUser.name,
      confirmedAt: now,
      remarks: remarks?.trim() || undefined,
    };

    const quoteUpdates: Record<string, any> = {
      status: nextQuoteStatus,
      customerAcceptanceStatus: acceptanceStatus,
      customerApprovalStatus: acceptanceStatus,
      customerAcceptedAt: decision === 'ACCEPTED' ? now : undefined,
      customerAcceptedBy: decision === 'ACCEPTED' ? currentUser.name : undefined,
      customerAcceptanceDetails: acceptanceRecord,
      updatedAt: now,
    };
    Object.keys(quoteUpdates).forEach((k) => quoteUpdates[k] === undefined && delete quoteUpdates[k]);

    await updateDoc(quoteRef, quoteUpdates);

    if (currentQuote.leadId) {
      await updateDoc(doc(db, 'leads', currentQuote.leadId), {
        customerAcceptanceStatus: acceptanceStatus,
        customerAcceptanceDetails: acceptanceRecord,
        quotationStatus: nextQuoteStatus,
        workflowStage: nextWorkflowStage,
        updatedAt: now,
      });
    }

    try {
      await notificationService.createNotification({
        organizationId,
        recipientUserId: null,
        recipientRole: 'TELECALLING',
        eventKey: `customer_${decision.toLowerCase()}_${quoteId}_${currentQuote.version || 1}`,
        type: decision === 'ACCEPTED' ? 'CUSTOMER_ACCEPTED' : 'CUSTOMER_REJECTED',
        priority: decision === 'ACCEPTED' ? 'HIGH' : 'MEDIUM',
        title:
          decision === 'ACCEPTED'
            ? `Customer Approved Quotation: ${currentQuote.quotationNumber}`
            : `Customer ${decision === 'REVISION_REQUESTED' ? 'Requested Revision' : 'Declined'}: ${currentQuote.quotationNumber}`,
        message:
          decision === 'ACCEPTED'
            ? `${currentUser.name} recorded Customer Approval for ${currentQuote.customerName}. Ready for Telecalling Final Sales Order.`
            : `${currentUser.name} recorded Customer feedback (${decision}): ${remarks || 'Review required'}.`,
        recordId: currentQuote.leadId || quoteId,
        recordNumber: currentQuote.quotationNumber,
        link: currentQuote.leadId ? `/crm/leads?leadId=${currentQuote.leadId}` : `/quotations`,
        metadata: {
          leadId: currentQuote.leadId,
          quotationId: quoteId,
          quotationNumber: currentQuote.quotationNumber,
          customerName: currentQuote.customerName,
          approvedBy: currentUser.name,
          approvedAt: now,
          rejectionRemarks: remarks?.trim(),
        },
      });
    } catch {
      // Non-blocking
    }

    return {
      ...currentQuote,
      ...quoteUpdates,
    } as Quotation;
  }
};
