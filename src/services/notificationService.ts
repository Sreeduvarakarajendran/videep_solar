import { 
  collection, 
  doc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where,
  onSnapshot,
  writeBatch
} from 'firebase/firestore';
import { db, auth } from '../lib/firebase';
import type { AppNotification } from '../types/notification.types';
import { localTestStore } from './localTestStore';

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

export const notificationService = {
  /**
   * Create an in-app notification (with eventKey idempotency to prevent duplicates)
   */
  async createNotification(
    params: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>
  ): Promise<AppNotification> {
    if (localTestStore.isTestModeActive()) {
      if (params.eventKey) {
        const existing = localTestStore.getNotifications().find(n => (n as any).eventKey === params.eventKey);
        if (existing) return existing;
      }
      const saved = localTestStore.createNotification({
        organizationId: params.organizationId,
        recipientUserId: params.recipientUserId,
        recipientRole: params.recipientRole,
        eventKey: params.eventKey,
        title: params.title,
        message: params.message,
        type: params.type,
        link: params.link,
        recordId: params.recordId,
        recordNumber: params.recordNumber,
        metadata: params.metadata,
        priority: params.priority || 'MEDIUM',
      });
      return saved;
    }

    // Use deterministic document ID when eventKey is supplied so retries/races cannot duplicate notifications
    const safeDocId = params.eventKey
      ? `notif_${params.eventKey.replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, 120)}`
      : undefined;
    const notifRef = safeDocId
      ? doc(db, 'notifications', safeDocId)
      : doc(collection(db, 'notifications'));

    const notif: AppNotification = {
      ...params,
      id: notifRef.id,
      isRead: false,
      createdAt: new Date().toISOString(),
    };

    await setDoc(notifRef, sanitizeData(notif), { merge: false });
    return notif;
  },

  /**
   * Fetch user notifications
   */
  async getNotifications(
    organizationId: string,
    userId?: string,
    unreadOnly = false,
    max = 50,
    userRole?: string
  ): Promise<AppNotification[]> {
    if (localTestStore.isTestModeActive()) {
      let notifs = localTestStore.getNotifications();
      if (userId && userId !== 'ALL') {
        notifs = notifs.filter(n => !n.recipientUserId || n.recipientUserId === 'ALL' || n.recipientUserId === userId);
      }
      if (unreadOnly) {
        notifs = notifs.filter(n => !n.isRead);
      }
      return notifs.slice(0, max);
    }
    try {
      const targetUserId = userId || auth.currentUser?.uid;
      const normalizedRole = userRole ? userRole.toUpperCase() : '';
      const q = query(
        collection(db, 'notifications'),
        where('organizationId', '==', organizationId)
      );

      const snap = await getDocs(q);
      let notifs = snap.docs.map(d => d.data() as AppNotification);

      if (targetUserId || normalizedRole) {
        notifs = notifs.filter(n => {
          if (!n.recipientUserId || n.recipientUserId === 'ALL') return true;
          if (targetUserId && n.recipientUserId === targetUserId) return true;
          if (normalizedRole && (n.recipientUserId === normalizedRole || n.recipientRole === normalizedRole)) return true;
          if (normalizedRole === 'ADMIN' && (n.recipientUserId === 'ADMIN' || n.type === 'QUOTATION_APPROVAL_REQUIRED')) return true;
          return false;
        });
      }

      if (unreadOnly) {
        notifs = notifs.filter(n => !n.isRead);
      }

      // Sort descending by createdAt
      notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

      return notifs.slice(0, max);
    } catch (err) {
      console.error('Failed to get notifications:', err);
      return [];
    }
  },

  /**
   * Real-time listener for in-app notifications
   */
  subscribeToNotifications(
    organizationId: string,
    userId: string,
    callback: (notifs: AppNotification[]) => void,
    userRole?: string
  ): () => void {
    if (localTestStore.isTestModeActive()) {
      this.getNotifications(organizationId, userId, false, 50, userRole).then(callback);
      return () => {};
    }
    const targetUserId = userId || auth.currentUser?.uid;
    const q = query(
      collection(db, 'notifications'),
      where('organizationId', '==', organizationId)
    );

    return onSnapshot(q, (snap) => {
      let notifs = snap.docs.map(d => d.data() as AppNotification);
      const normalizedRole = userRole ? userRole.toUpperCase() : '';

      if (targetUserId || normalizedRole) {
        notifs = notifs.filter(n => {
          if (!n.recipientUserId || n.recipientUserId === 'ALL') return true;
          if (targetUserId && n.recipientUserId === targetUserId) return true;
          if (normalizedRole && (n.recipientUserId === normalizedRole || n.recipientRole === normalizedRole)) return true;
          if (normalizedRole === 'ADMIN' && (n.recipientUserId === 'ADMIN' || n.type === 'QUOTATION_APPROVAL_REQUIRED')) return true;
          return false;
        });
      }

      // Sort descending
      notifs.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      callback(notifs);
    }, (error) => {
      console.error('Notification snapshot error:', error);
    });
  },

  /**
   * Mark a single notification as read
   */
  async markAsRead(notificationId: string): Promise<void> {
    return this.setReadStatus(notificationId, true);
  },

  /**
   * Toggle or explicitly set notification read/unread status
   */
  async setReadStatus(notificationId: string, isRead: boolean): Promise<void> {
    if (localTestStore.isTestModeActive()) {
      localTestStore.setNotificationReadStatus(notificationId, isRead);
      return;
    }
    const notifRef = doc(db, 'notifications', notificationId);
    await updateDoc(notifRef, { isRead });
  },

  /**
   * Mark all unread notifications for a user as read
   */
  async markAllAsRead(organizationId: string, userId?: string): Promise<void> {
    if (localTestStore.isTestModeActive()) {
      localTestStore.markAllNotificationsRead();
      return;
    }
    const notifs = await this.getNotifications(organizationId, userId, true, 100);
    if (notifs.length === 0) return;

    const batch = writeBatch(db);
    for (const notif of notifs) {
      const ref = doc(db, 'notifications', notif.id);
      batch.update(ref, { isRead: true });
    }
    await batch.commit();
  },

  // ----------------------------------------------------
  // BUSINESS EVENT NOTIFICATION DISPATCHERS
  // ----------------------------------------------------

  async notifyLeadAssigned(params: {
    organizationId: string;
    recipientUserId: string;
    leadNumber: string;
    customerName: string;
    leadId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId,
      type: 'LEAD_ASSIGNED',
      priority: 'HIGH',
      title: 'New Lead Assigned',
      message: `Lead ${params.leadNumber} (${params.customerName}) has been assigned to you.`,
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.leadNumber,
    });
  },

  async notifyQuotationAccepted(params: {
    organizationId: string;
    recipientUserId?: string;
    quotationNumber: string;
    customerName: string;
    grandTotal: number;
    quotationId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'QUOTATION_ACCEPTED',
      priority: 'HIGH',
      title: 'Quotation Accepted! 🎉',
      message: `Quotation ${params.quotationNumber} for ${params.customerName} (₹${params.grandTotal.toLocaleString('en-IN')}) was approved.`,
      link: '/sales-orders',
      recordId: params.quotationId,
      recordNumber: params.quotationNumber,
    });
  },

  async notifyQuotationRejected(params: {
    organizationId: string;
    recipientUserId?: string;
    quotationNumber: string;
    customerName: string;
    reason?: string;
    quotationId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'QUOTATION_REJECTED',
      priority: 'MEDIUM',
      title: 'Quotation Declined',
      message: `Quotation ${params.quotationNumber} was declined by ${params.customerName}${params.reason ? `: ${params.reason}` : ''}.`,
      link: '/quotations',
      recordId: params.quotationId,
      recordNumber: params.quotationNumber,
    });
  },

  /**
   * Dispatched when Technical Engineer submits a quotation for Admin Approval
   */
  async notifyQuotationApprovalRequired(params: {
    organizationId: string;
    quotationNumber: string;
    customerName: string;
    submittedByName: string;
    submittedByUid?: string;
    submittedAt: string;
    quotationId: string;
    plantSize?: string;
    grandTotal?: number;
  }): Promise<void> {
    // Prevent duplicate notifications if retried
    try {
      const existing = await this.getNotifications(params.organizationId, undefined, true, 20, 'ADMIN');
      const isDuplicate = existing.some(n => 
        n.type === 'QUOTATION_APPROVAL_REQUIRED' && 
        n.recordId === params.quotationId && 
        !n.isRead
      );
      if (isDuplicate) return;
    } catch {
      // Continue if duplicate check errors
    }

    const formattedDate = new Date(params.submittedAt).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });

    const notifPayload = {
      organizationId: params.organizationId,
      type: 'QUOTATION_APPROVAL_REQUIRED' as const,
      priority: 'HIGH' as const,
      title: 'Quotation Approval Required',
      message: `Quotation #${params.quotationNumber} for ${params.customerName} submitted by ${params.submittedByName} on ${formattedDate}. Action: Review Quotation`,
      link: `/quotations?preview=${params.quotationId}`,
      recordId: params.quotationId,
      recordNumber: params.quotationNumber,
      metadata: {
        customerName: params.customerName,
        quotationNumber: params.quotationNumber,
        submittedByName: params.submittedByName,
        submittedAt: params.submittedAt,
        actionText: 'Review Quotation',
      },
    };

    // Broadcast to ADMIN and org
    await this.createNotification({
      ...notifPayload,
      recipientUserId: 'ADMIN',
    });
  },

  async notifyStockShortage(params: {
    organizationId: string;
    recipientUserId?: string;
    productName: string;
    requestedQty: number;
    availableQty: number;
    salesOrderNumber?: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'STOCK_SHORTAGE',
      priority: 'URGENT',
      title: '⚠️ Stock Shortage Alert',
      message: `Shortage for ${params.productName}: Requested ${params.requestedQty}, Available only ${params.availableQty}${params.salesOrderNumber ? ` for SO ${params.salesOrderNumber}` : ''}.`,
      link: '/inventory',
      metadata: params,
    });
  },

  async notifyLowStock(params: {
    organizationId: string;
    recipientUserId?: string;
    productName: string;
    availableStock: number;
    reorderLevel: number;
    productId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'LOW_STOCK',
      priority: 'HIGH',
      title: 'Low Stock Threshold Reached',
      message: `${params.productName} has dropped to ${params.availableStock} units (Reorder level: ${params.reorderLevel}).`,
      link: '/inventory',
      recordId: params.productId,
    });
  },

  async notifySalesOrderCreated(params: {
    organizationId: string;
    recipientUserId?: string;
    salesOrderNumber: string;
    customerName: string;
    grandTotal: number;
    salesOrderId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'SALES_ORDER_CREATED',
      priority: 'MEDIUM',
      title: 'New Sales Order Created',
      message: `Sales Order ${params.salesOrderNumber} generated for ${params.customerName} (₹${params.grandTotal.toLocaleString('en-IN')}).`,
      link: '/sales-orders',
      recordId: params.salesOrderId,
      recordNumber: params.salesOrderNumber,
    });
  },

  async notifyDispatchCompleted(params: {
    organizationId: string;
    recipientUserId?: string;
    dispatchNumber: string;
    customerName: string;
    salesOrderNumber?: string;
    dispatchId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'DISPATCH_COMPLETED',
      priority: 'MEDIUM',
      title: 'Dispatch Confirmed & Shipped',
      message: `Shipment ${params.dispatchNumber} released for ${params.customerName}${params.salesOrderNumber ? ` (SO: ${params.salesOrderNumber})` : ''}.`,
      link: '/dispatch',
      recordId: params.dispatchId,
      recordNumber: params.dispatchNumber,
    });
  },

  async notifyPaymentReceived(params: {
    organizationId: string;
    recipientUserId?: string;
    receiptNumber: string;
    customerName: string;
    amount: number;
    invoiceNumber: string;
    paymentId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'PAYMENT_RECEIVED',
      priority: 'HIGH',
      title: 'Payment Received! 💳',
      message: `Received ₹${params.amount.toLocaleString('en-IN')} from ${params.customerName} against ${params.invoiceNumber} (Receipt: ${params.receiptNumber}).`,
      link: '/billing/payments',
      recordId: params.paymentId,
      recordNumber: params.receiptNumber,
    });
  },

  async notifyInvoiceOverdue(params: {
    organizationId: string;
    recipientUserId?: string;
    invoiceNumber: string;
    customerName: string;
    outstandingAmount: number;
    daysOverdue: number;
    invoiceId: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || auth.currentUser?.uid || 'ALL',
      type: 'INVOICE_OVERDUE',
      priority: 'URGENT',
      title: 'Invoice Overdue Warning',
      message: `Invoice ${params.invoiceNumber} for ${params.customerName} is ${params.daysOverdue} days overdue (Outstanding: ₹${params.outstandingAmount.toLocaleString('en-IN')}).`,
      link: '/billing/invoices',
      recordId: params.invoiceId,
      recordNumber: params.invoiceNumber,
    });
  },

  async notifyNewLeadToTelecalling(params: {
    organizationId: string;
    leadId: string;
    leadNumber: string;
    customerName: string;
    systemType?: string;
    location?: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'TELECALLING',
      recipientRole: 'TELECALLING',
      eventKey: `new_lead_telecalling_${params.leadId}`,
      type: 'NEW_LEAD_TELECALLING',
      priority: 'HIGH',
      title: 'New Lead in Telecalling Queue',
      message: `Lead ${params.leadNumber} (${params.customerName}${params.systemType ? ` • ${params.systemType}` : ''}${params.location ? ` • ${params.location}` : ''}) requires telecalling qualification.`,
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.leadNumber,
    });
  },

  async notifyQuotationApprovedByAdmin(params: {
    organizationId: string;
    recipientUserId?: string;
    quotationId: string;
    quotationNumber: string;
    customerName: string;
    approvedByName: string;
    leadId?: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.recipientUserId || 'SALES',
      recipientRole: 'SALES',
      eventKey: `quote_admin_approved_${params.quotationId}`,
      type: 'QUOTATION_APPROVED',
      priority: 'HIGH',
      title: 'Quotation Admin Approved',
      message: `Quotation #${params.quotationNumber} for ${params.customerName} was approved by ${params.approvedByName}. Proceed to Technical Assignment.`,
      link: '/quotations',
      recordId: params.quotationId,
      recordNumber: params.quotationNumber,
      metadata: { leadId: params.leadId },
    });
  },

  async notifyTechnicalAssigned(params: {
    organizationId: string;
    engineerId: string;
    leadId: string;
    leadNumber: string;
    customerName: string;
    systemType?: string;
  }): Promise<void> {
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: params.engineerId,
      recipientRole: 'TECHNICAL',
      eventKey: `tech_assigned_${params.leadId}_${params.engineerId}`,
      type: 'LEAD_ASSIGNED',
      priority: 'HIGH',
      title: 'New Site Survey Assigned',
      message: `Lead ${params.leadNumber} (${params.customerName}${params.systemType ? ` • ${params.systemType}` : ''}) has been assigned for mobile Site Survey.`,
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.leadNumber,
    });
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
        type: 'SURVEY_SUBMITTED',
        priority: 'HIGH',
        title: 'Site Survey Completed',
        message: `${params.surveyorName} completed Site Survey for Lead ${params.leadNumber} (${params.customerName}). Ready to share approved quotation with customer.`,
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
      type: 'SURVEY_SUBMITTED',
      priority: 'MEDIUM',
      title: 'Site Survey Submitted',
      message: `${params.surveyorName} submitted Site Survey for Lead ${params.leadNumber} (${params.customerName}).`,
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.leadNumber,
    });
  },

  async notifyCustomerAcceptedQuotation(params: {
    organizationId: string;
    leadId: string;
    leadNumber?: string;
    quotationId: string;
    quotationNumber: string;
    customerName: string;
    grandTotal: number;
    salesUserId?: string;
  }): Promise<void> {
    const baseMsg = `Customer approved Quotation #${params.quotationNumber} for ${params.customerName} (₹${params.grandTotal.toLocaleString('en-IN')}). Final Sales Order creation is pending in Telecalling.`;
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'TELECALLING',
      recipientRole: 'TELECALLING',
      eventKey: `cust_accepted_telecalling_${params.quotationId}`,
      type: 'CUSTOMER_APPROVED',
      priority: 'URGENT',
      title: 'Customer Approved — Create Final Sales Order',
      message: baseMsg,
      link: '/crm/leads',
      recordId: params.leadId,
      recordNumber: params.quotationNumber,
      metadata: { quotationId: params.quotationId, leadId: params.leadId },
    });
    if (params.salesUserId) {
      await this.createNotification({
        organizationId: params.organizationId,
        recipientUserId: params.salesUserId,
        recipientRole: 'SALES',
        eventKey: `cust_accepted_sales_${params.quotationId}_${params.salesUserId}`,
        type: 'CUSTOMER_APPROVED',
        priority: 'HIGH',
        title: 'Customer Approved Quotation',
        message: baseMsg,
        link: '/quotations',
        recordId: params.quotationId,
        recordNumber: params.quotationNumber,
      });
    }
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'ADMIN',
      recipientRole: 'ADMIN',
      eventKey: `cust_accepted_admin_${params.quotationId}`,
      type: 'CUSTOMER_APPROVED',
      priority: 'HIGH',
      title: 'Customer Approved Quotation',
      message: baseMsg,
      link: '/quotations',
      recordId: params.quotationId,
      recordNumber: params.quotationNumber,
    });
  },

  async notifyFinalSalesOrderCreated(params: {
    organizationId: string;
    salesOrderId: string;
    salesOrderNumber: string;
    customerName: string;
    grandTotal: number;
    salesUserId?: string;
  }): Promise<void> {
    const msg = `Final Sales Order ${params.salesOrderNumber} confirmed for ${params.customerName} (₹${params.grandTotal.toLocaleString('en-IN')}). Ready for Inventory Reservation.`;
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'ADMIN',
      recipientRole: 'ADMIN',
      eventKey: `final_so_admin_${params.salesOrderId}`,
      type: 'FINAL_SALES_ORDER_CREATED',
      priority: 'HIGH',
      title: 'Final Sales Order Confirmed',
      message: msg,
      link: '/sales-orders',
      recordId: params.salesOrderId,
      recordNumber: params.salesOrderNumber,
    });
    await this.createNotification({
      organizationId: params.organizationId,
      recipientUserId: 'INVENTORY',
      recipientRole: 'INVENTORY',
      eventKey: `final_so_inventory_${params.salesOrderId}`,
      type: 'FINAL_SALES_ORDER_CREATED',
      priority: 'HIGH',
      title: 'New Sales Order — Reserve Stock',
      message: msg,
      link: '/sales-orders',
      recordId: params.salesOrderId,
      recordNumber: params.salesOrderNumber,
    });
    if (params.salesUserId) {
      await this.createNotification({
        organizationId: params.organizationId,
        recipientUserId: params.salesUserId,
        recipientRole: 'SALES',
        eventKey: `final_so_sales_${params.salesOrderId}_${params.salesUserId}`,
        type: 'FINAL_SALES_ORDER_CREATED',
        priority: 'MEDIUM',
        title: 'Final Sales Order Confirmed',
        message: msg,
        link: '/sales-orders',
        recordId: params.salesOrderId,
        recordNumber: params.salesOrderNumber,
      });
    }
  }
};
