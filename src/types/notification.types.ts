export type NotificationType =
  | 'INFO'
  | 'WARNING'
  | 'SUCCESS'
  | 'NEW_LEAD_TELECALLING'
  | 'LEAD_ASSIGNED'
  | 'FOLLOWUP_DUE'
  | 'FOLLOWUP_OVERDUE'
  | 'SURVEY_SUBMITTED'
  | 'QUOTATION_ACCEPTED'
  | 'QUOTATION_REJECTED'
  | 'QUOTATION_APPROVED'
  | 'QUOTATION_CHANGES_REQUESTED'
  | 'QUOTATION_APPROVAL_REQUIRED'
  | 'CUSTOMER_APPROVED'
  | 'CUSTOMER_REJECTED'
  | 'CUSTOMER_REVISION_REQUESTED'
  | 'STOCK_SHORTAGE'
  | 'LOW_STOCK'
  | 'SALES_ORDER_CREATED'
  | 'FINAL_SALES_ORDER_CREATED'
  | 'DISPATCH_COMPLETED'
  | 'PAYMENT_RECEIVED'
  | 'INVOICE_OVERDUE'
  | 'GENERAL_ALERT';

export type NotificationPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface AppNotification {
  id: string;
  organizationId: string;
  recipientUserId?: string | null; // specific user ID, role code (e.g. 'TELECALLING', 'ADMIN'), or null / 'ALL'
  recipientRole?: string;
  eventKey?: string; // Idempotency key to prevent duplicate notifications for same business transition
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
