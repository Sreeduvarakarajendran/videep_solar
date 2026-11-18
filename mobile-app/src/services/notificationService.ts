import { 
  collection, 
  query, 
  where, 
  onSnapshot, 
  getDocs,
  doc,
  setDoc,
  updateDoc 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { Quotation } from '../types';

export interface MobileNotification {
  id: string;
  organizationId: string;
  recipientUserId?: string | null; // specific technician UID, or null / 'ALL' for Admin broadcast
  recipientRole?: string;
  eventKey?: string;
  userId?: string | null;
  title: string;
  message: string;
  type: 
    | 'LEAD_ASSIGNED' 
    | 'SURVEY_COMPLETED' 
    | 'SURVEY_SUBMITTED'
    | 'QUOTATION_SUBMITTED' 
    | 'QUOTATION_APPROVAL_REQUIRED'
    | 'QUOTATION_APPROVED' 
    | 'QUOTATION_REJECTED' 
    | 'QUOTATION_CHANGES_REQUESTED'
    | 'CUSTOMER_ACCEPTED'
    | 'CUSTOMER_REJECTED'
    | 'FINAL_SALES_ORDER_CREATED'
    | 'ORDER_CONFIRMED';
  priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
  recordId?: string;
  recordNumber?: string;
  link?: string;
  metadata?: {
    customerName?: string;
    leadId?: string;
    quotationId?: string;
    quotationNumber?: string;
    plantCapacity?: string;
    quotationAmount?: number;
    technicianName?: string;
    submissionTime?: string;
    approvedBy?: string;
    approvedAt?: string;
    rejectedBy?: string;
    rejectedAt?: string;
    rejectionRemarks?: string;
  };
  isRead?: boolean;
  createdAt: string;
}

export const notificationService = {
  /**
   * Create an in-app notification in shared Firestore notifications collection
   */
  async createNotification(
    params: Omit<MobileNotification, 'id' | 'createdAt'>
  ): Promise<MobileNotification> {
    const notifId = params.eventKey
      ? `notif_${params.eventKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)}`
      : `notif_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    const notif: MobileNotification = {
      ...params,
      id: notifId,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    try {
      const notifRef = doc(collection(db, 'notifications'), notifId);
      setDoc(notifRef, JSON.parse(JSON.stringify(notif))).catch((err) => {
        // Non-blocking catch to prevent Hermes unhandled promise rejection
        console.warn('Notification write background notice:', err?.message || err);
      });
    } catch {
      // Offline / sandbox fallback
    }
    return notif;
  },

  async notifySiteSurveySubmitted(params: {
    organizationId: string;
    leadId: string;
    leadNumber: string;
    customerName: string;
    salesUserId?: string;
    surveyorName: string;
  }): Promise<void> {
    if (params.salesUserId) {
      await this.createNotification({
        organizationId: params.organizationId,
        recipientUserId: params.salesUserId,
        recipientRole: 'SALES',
        eventKey: `survey_submitted_sales_${params.leadId}_${params.salesUserId}`,
        title: 'Site Survey Completed',
        message: `${params.surveyorName} completed Site Survey for Lead ${params.leadNumber} (${params.customerName}). Ready to share approved quotation with customer.`,
        type: 'SURVEY_SUBMITTED',
        priority: 'HIGH',
        link: '/crm/leads',
        recordId: params.leadId,
        recordNumber: params.leadNumber,
      });
    }
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'ADMIN',
      recipientRole: 'ADMIN',
      eventKey: `survey_submitted_admin_${params.leadId}`,
      title: 'Site Survey Submitted',
      message: `${params.surveyorName} submitted Site Survey for Lead ${params.leadNumber} (${params.customerName}).`,
      type: 'SURVEY_SUBMITTED',
      priority: 'MEDIUM',
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.leadNumber,
    });
  },

  /**
   * Dispatches Owner/Admin approval notification when a technician submits a proposal.
   * Includes all 7 required Phase 5 metadata fields:
   * 1. Customer name
   * 2. Lead ID
   * 3. Quotation ID
   * 4. Plant capacity
   * 5. Quotation amount
   * 6. Technician name
   * 7. Submission time
   */
  async notifyAdminQuotationSubmitted(
    quotation: Quotation,
    technicianName: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<MobileNotification> {
    const submissionTime = new Date().toISOString();
    const formattedAmount = Number(quotation.grandTotal || 0).toLocaleString('en-IN');
    const plantCap = quotation.plantSize || `${quotation.proposedCapacityKw || 5} kW`;

    return await this.createNotification({
      organizationId,
      recipientUserId: null, // Broadcast to Admin / Owner team
      title: 'New Solar Quotation Submitted for Approval',
      message: `Quotation ${quotation.quotationNumber} for customer ${quotation.customerName} (${plantCap}, ₹${formattedAmount}) submitted by ${technicianName} requires Admin review and authorization.`,
      type: 'QUOTATION_APPROVAL_REQUIRED',
      priority: 'HIGH',
      link: '/quotations',
      recordId: quotation.id,
      recordNumber: quotation.quotationNumber,
      metadata: {
        customerName: quotation.customerName,
        leadId: quotation.leadId,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        plantCapacity: plantCap,
        quotationAmount: quotation.grandTotal,
        technicianName,
        submissionTime,
      },
    });
  },

  /**
   * Dispatches notification to technician when Admin approves quotation
   */
  async notifyTechnicianQuotationApproved(
    quotation: Quotation,
    adminName: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<MobileNotification | null> {
    if (!quotation.createdBy) return null;

    return await this.createNotification({
      organizationId,
      recipientUserId: quotation.createdBy,
      title: 'Quotation Approved by Admin',
      message: `Quotation ${quotation.quotationNumber} for ${quotation.customerName} has been approved by ${adminName}. You can now share the official proposal with the customer.`,
      type: 'QUOTATION_APPROVED',
      priority: 'HIGH',
      link: `/jobs/${quotation.leadId}/prepare-quote`,
      recordId: quotation.id,
      recordNumber: quotation.quotationNumber,
      metadata: {
        customerName: quotation.customerName,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        approvedBy: adminName,
        approvedAt: new Date().toISOString(),
      },
    });
  },

  /**
   * Dispatches notification to technician when Admin rejects quotation or requests changes
   */
  async notifyTechnicianQuotationRejected(
    quotation: Quotation,
    adminName: string,
    remarks: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<MobileNotification | null> {
    if (!quotation.createdBy) return null;

    return await this.createNotification({
      organizationId,
      recipientUserId: quotation.createdBy,
      title: 'Quotation Changes Requested by Admin',
      message: `Quotation ${quotation.quotationNumber} for ${quotation.customerName} requires changes: "${remarks}". Please revise and resubmit.`,
      type: 'QUOTATION_CHANGES_REQUESTED',
      priority: 'HIGH',
      link: `/jobs/${quotation.leadId}/prepare-quote`,
      recordId: quotation.id,
      recordNumber: quotation.quotationNumber,
      metadata: {
        customerName: quotation.customerName,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        rejectedBy: adminName,
        rejectedAt: new Date().toISOString(),
        rejectionRemarks: remarks,
      },
    });
  },

  /**
   * Subscribes to real-time backend-triggered notifications for current user
   */
  subscribeToNotifications(
    userId: string,
    organizationId: string = DEFAULT_ORGANIZATION_ID,
    onUpdate: (notifications: MobileNotification[]) => void
  ): () => void {
    const q = query(
      collection(db, 'notifications'),
      where('organizationId', '==', organizationId),
      where('recipientUserId', '==', userId)
    );

    return onSnapshot(q, (snapshot) => {
      const items = snapshot.docs.map(d => ({
        id: d.id,
        ...d.data(),
      } as MobileNotification));
      onUpdate(items);
    }, (err) => {
      console.error('Notification snapshot error:', err);
    });
  },

  /**
   * Mark notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    const docRef = doc(db, 'notifications', notificationId);
    await updateDoc(docRef, { isRead: true });
  }
};
