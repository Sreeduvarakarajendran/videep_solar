/**
 * Identity, Roles, Multi-Tenant Organization & Audit Trail Contracts
 */

export type SystemRole = 'ADMIN' | 'SALES' | 'ACCOUNTS' | 'INVENTORY' | 'MANAGER' | 'TECHNICAL';

export type PermissionKey =
  // CRM
  | 'CRM_LEADS_VIEW'
  | 'CRM_LEADS_MANAGE'
  | 'CRM_OPP_MANAGE'
  // Quotations & Sales
  | 'QUOTE_CREATE'
  | 'QUOTE_APPROVE'
  | 'ORDER_CONFIRM'
  // Inventory
  | 'INV_STOCK_VIEW'
  | 'INV_STOCK_ADJUST'
  | 'INV_TRANSFER'
  | 'DISPATCH_CREATE'
  // Billing
  | 'BILLING_VIEW'
  | 'BILLING_CREATE'
  | 'PAYMENT_RECORD'
  // Technical & Survey
  | 'TECH_SITE_SURVEY'
  // Admin & System
  | 'REPORTS_EXPORT'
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

export interface UserProfile {
  id: string; // Firebase UID
  organizationId: string;
  email: string;
  displayName: string;
  phoneNumber?: string;
  roleId: string;
  role: SystemRole;
  allowedLocationIds?: string[]; // Allowed warehouse / store locations
  status: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleDefinition {
  id: string;
  organizationId: string;
  name: SystemRole | string;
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
