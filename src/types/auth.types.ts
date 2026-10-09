/**
 * Identity, Roles, Multi-Tenant Organization & Audit Trail Contracts
 * Videep Solar Systems - Enterprise Architecture
 */

export type SystemRole = 'ADMIN' | 'SALES' | 'ACCOUNTS' | 'INVENTORY' | 'MANAGER' | 'TECHNICAL';

export type PermissionKey =
  // CRM
  | 'CRM_VIEW'
  | 'CRM_CREATE'
  | 'CRM_EDIT'
  | 'CRM_DELETE'
  // Customer
  | 'CUSTOMER_VIEW'
  | 'CUSTOMER_CREATE'
  | 'CUSTOMER_EDIT'
  // Quotations
  | 'QUOTATION_VIEW'
  | 'QUOTATION_CREATE'
  | 'QUOTATION_EDIT'
  | 'QUOTATION_APPROVE'
  // Sales Orders
  | 'SALES_ORDER_VIEW'
  | 'SALES_ORDER_CREATE'
  // Inventory
  | 'INVENTORY_VIEW'
  | 'INVENTORY_CREATE'
  | 'INVENTORY_ADJUST'
  | 'INVENTORY_TRANSFER'
  // Billing
  | 'BILLING_VIEW'
  | 'BILLING_CREATE'
  | 'BILLING_CANCEL'
  // Payments
  | 'PAYMENT_VIEW'
  | 'PAYMENT_CREATE'
  // Reports
  | 'REPORT_VIEW'
  // Administration
  | 'USER_MANAGE'
  | 'SETTINGS_MANAGE'
  | 'AUDIT_LOG_VIEW';

export interface Address {
  street: string;
  city: string;
  state: string;
  pincode: string;
  country: string;
}

export interface BankAccount {
  id: string;
  bankName: string;
  accountNumber: string;
  ifscCode: string;
  branch: string;
  isPrimary: boolean;
}

export interface Organization {
  id: string;
  name: string;
  legalName: string;
  gstin: string;
  pan: string;
  email: string;
  phone: string;
  address: Address;
  bankAccounts: BankAccount[];
  logoUrl?: string;
  subscription: {
    plan: 'TRIAL' | 'PRO' | 'ENTERPRISE';
    status: 'ACTIVE' | 'PAST_DUE' | 'CANCELLED';
    maxUsers: number;
    validUntil: string;
  };
  settings: {
    currency: 'INR';
    fiscalYearStartMonth: number; // 4 = April
    solarSplitTaxEnabled: boolean; // 70% Goods @ 12%, 30% Services @ 18%
    defaultStateCode: string;
  };
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

/**
 * Standard User Profile as specified:
 * - uid
 * - organizationId
 * - name
 * - email
 * - phone
 * - roleId
 * - active
 * - createdAt
 * - updatedAt
 */
export interface UserProfile {
  uid: string;
  id?: string; // alias for uid for backwards-compatibility
  organizationId: string;
  name: string;
  displayName?: string; // alias for name
  email: string;
  phone: string;
  phoneNumber?: string; // alias for phone
  roleId: string;
  role: SystemRole;
  active: boolean;
  status?: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  allowedLocationIds?: string[];
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleDefinition {
  id: string;
  organizationId: string;
  name: SystemRole;
  description?: string;
  isSystemRole: boolean;
  permissions: PermissionKey[];
  createdAt: string;
  updatedAt: string;
}

export interface AuditLog {
  id: string;
  organizationId: string;
  userId: string;
  userName: string;
  userRole: string;
  module: 'AUTH' | 'CRM' | 'INVENTORY' | 'BILLING' | 'SETTINGS';
  action: 'CREATE' | 'UPDATE' | 'DELETE' | 'STATUS_CHANGE' | 'STOCK_ADJUST' | 'EXPORT';
  targetCollection: string;
  targetDocumentId: string;
  previousValue?: Record<string, unknown> | null;
  newValue?: Record<string, unknown> | null;
  clientMetadata: {
    appVersion: string;
    platform: string;
  };
  timestamp: string;
}

/**
 * Standard Roles & Baseline Permission Mappings
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, PermissionKey[]> = {
  ADMIN: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT', 'CRM_DELETE',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE', 'QUOTATION_EDIT', 'QUOTATION_APPROVE',
    'SALES_ORDER_VIEW', 'SALES_ORDER_CREATE',
    'INVENTORY_VIEW', 'INVENTORY_CREATE', 'INVENTORY_ADJUST', 'INVENTORY_TRANSFER',
    'BILLING_VIEW', 'BILLING_CREATE', 'BILLING_CANCEL',
    'PAYMENT_VIEW', 'PAYMENT_CREATE',
    'REPORT_VIEW',
    'USER_MANAGE',
    'SETTINGS_MANAGE',
    'AUDIT_LOG_VIEW',
  ],
  MANAGER: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT', 'CRM_DELETE',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE', 'QUOTATION_EDIT', 'QUOTATION_APPROVE',
    'SALES_ORDER_VIEW', 'SALES_ORDER_CREATE',
    'INVENTORY_VIEW',
    'BILLING_VIEW',
    'PAYMENT_VIEW',
    'REPORT_VIEW',
    'USER_MANAGE',
    'AUDIT_LOG_VIEW',
  ],
  SALES: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE',
    'SALES_ORDER_VIEW', 'SALES_ORDER_CREATE',
    'INVENTORY_VIEW',
  ],
  ACCOUNTS: [
    'CUSTOMER_VIEW',
    'QUOTATION_VIEW',
    'SALES_ORDER_VIEW',
    'BILLING_VIEW', 'BILLING_CREATE', 'BILLING_CANCEL',
    'PAYMENT_VIEW', 'PAYMENT_CREATE',
    'REPORT_VIEW',
  ],
  INVENTORY: [
    'INVENTORY_VIEW', 'INVENTORY_CREATE', 'INVENTORY_ADJUST', 'INVENTORY_TRANSFER',
    'SALES_ORDER_VIEW',
  ],
  TECHNICAL: [
    'CRM_VIEW',
    'CUSTOMER_VIEW',
    'QUOTATION_VIEW',
    'SALES_ORDER_VIEW',
    'INVENTORY_VIEW',
  ],
};
