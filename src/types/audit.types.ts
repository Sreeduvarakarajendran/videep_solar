export type AuditModule = 
  | 'CRM'
  | 'SALES'
  | 'INVENTORY'
  | 'DISPATCH'
  | 'BILLING'
  | 'USERS'
  | 'SETTINGS';

export type AuditAction =
  | 'LEAD_CREATE'
  | 'LEAD_UPDATE'
  | 'LEAD_DELETE'
  | 'LEAD_ASSIGN'
  | 'LEAD_STATUS_CHANGE'
  | 'CUSTOMER_CREATE'
  | 'CUSTOMER_UPDATE'
  | 'QUOTATION_CREATE'
  | 'QUOTATION_UPDATE'
  | 'QUOTATION_ACCEPT'
  | 'QUOTATION_REJECT'
  | 'SALES_ORDER_CREATE'
  | 'SALES_ORDER_UPDATE'
  | 'STOCK_INWARD'
  | 'STOCK_RESERVE'
  | 'STOCK_RELEASE'
  | 'STOCK_ADJUST'
  | 'STOCK_TRANSFER'
  | 'DISPATCH_CREATE'
  | 'DISPATCH_CONFIRM'
  | 'DISPATCH_DELIVER'
  | 'INVOICE_CREATE'
  | 'PAYMENT_RECEIVE'
  | 'INVOICE_CANCEL'
  | 'ROLE_PERMISSION_CHANGE'
  | 'USER_CREATE'
  | 'USER_UPDATE'
  | 'USER_STATUS_CHANGE';

export interface AuditLog {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userEmail?: string;
  userRole?: string;
  action: AuditAction | string;
  module: AuditModule;
  recordId: string;
  recordNumber?: string;
  previousData?: Record<string, any> | null;
  newData?: Record<string, any> | null;
  details?: string;
  timestamp: string; // ISO 8601 string
}

export interface AuditLogFilter {
  module?: AuditModule | 'ALL';
  action?: string;
  userId?: string;
  recordId?: string;
  search?: string;
  startDate?: string;
  endDate?: string;
  limit?: number;
}
