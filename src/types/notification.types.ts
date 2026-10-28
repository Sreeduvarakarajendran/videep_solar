export type NotificationType =
  | 'INFO'
  | 'WARNING'
  | 'SUCCESS'
  | 'LEAD_ASSIGNED'
  | 'FOLLOWUP_DUE'
  | 'FOLLOWUP_OVERDUE'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_REJECTED'
  | 'QUOTATION_APPROVED'
  | 'QUOTATION_CHANGES_REQUESTED'
  | 'QUOTATION_APPROVAL_REQUIRED'
  | 'STOCK_SHORTAGE'
  | 'LOW_STOCK'
  | 'SALES_ORDER_CREATED'
  | 'DISPATCH_COMPLETED'
  | 'PAYMENT_RECEIVED'
  | 'INVOICE_OVERDUE'
  | 'GENERAL_ALERT';

export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AppNotification {
  id: string;
  organizationId: string;
  recipientUserId?: string | null; // specific user ID or null / 'ALL' for org broadcast
  userId?: string | null;
  type: NotificationType;
  priority?: NotificationPriority;
  title: string;
  message: string;
  link?: string; // route link e.g. /crm/leads, /billing/invoices, /inventory
  actionUrl?: string;
  recordId?: string;
  recordNumber?: string;
  metadata?: Record<string, any>;
  isRead?: boolean;
  read?: boolean;
  createdAt: string; // ISO 8601 string
}

export interface NotificationFilter {
  type?: NotificationType | 'ALL';
  isRead?: boolean;
  limit?: number;
}
