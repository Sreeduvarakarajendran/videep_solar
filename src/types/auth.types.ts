/**
 * Identity, Roles, Multi-Tenant Organization & Audit Trail Contracts
 * Videep Solar Systems - Enterprise Architecture
 */

export type SystemRole = 'ADMIN' | 'SALES' | 'TELECALLING' | 'ACCOUNTS' | 'INVENTORY' | 'MANAGER' | 'TECHNICAL';

export type PermissionKey =
  // CRM & Telecalling
  | 'CRM_VIEW'
  | 'CRM_CREATE'
  | 'CRM_EDIT'
  | 'CRM_DELETE'
  | 'TELECALLING_VIEW'
  | 'TELECALLING_EDIT'
  | 'LEAD_ASSIGN_SALES'
  | 'CUSTOMER_ACCEPTANCE_RECORD'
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
  | 'FINAL_SALES_ORDER_CREATE'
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
  designation?: string;
  roleId: string;
  role: SystemRole;
  active: boolean;
  status?: 'ACTIVE' | 'INVITED' | 'SUSPENDED';
  mustChangePassword?: boolean;
  isSuperAdmin?: boolean;
  allowedLocationIds?: string[];
  lastLoginAt?: string;
  createdAt: string;
  updatedAt: string;
  regexRule?: string;
  levelName?: string;
  isTeamMember?: boolean;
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

export type { AuditLog } from './audit.types';

/**
 * Standard Roles & Baseline Permission Mappings
 */
export const DEFAULT_ROLE_PERMISSIONS: Record<SystemRole, PermissionKey[]> = {
  ADMIN: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT', 'CRM_DELETE',
    'TELECALLING_VIEW', 'TELECALLING_EDIT', 'LEAD_ASSIGN_SALES', 'CUSTOMER_ACCEPTANCE_RECORD',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE', 'QUOTATION_EDIT', 'QUOTATION_APPROVE',
    'SALES_ORDER_VIEW', 'SALES_ORDER_CREATE', 'FINAL_SALES_ORDER_CREATE',
    'INVENTORY_VIEW', 'INVENTORY_CREATE', 'INVENTORY_ADJUST', 'INVENTORY_TRANSFER',
    'BILLING_VIEW', 'BILLING_CREATE', 'BILLING_CANCEL',
    'PAYMENT_VIEW', 'PAYMENT_CREATE',
    'REPORT_VIEW',
    'USER_MANAGE',
    'SETTINGS_MANAGE',
    'AUDIT_LOG_VIEW',
  ],
  MANAGER: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT',
    'TELECALLING_VIEW', 'LEAD_ASSIGN_SALES', 'CUSTOMER_ACCEPTANCE_RECORD',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE', 'QUOTATION_EDIT', 'QUOTATION_APPROVE',
    'SALES_ORDER_VIEW',
    'INVENTORY_VIEW',
    'BILLING_VIEW',
    'PAYMENT_VIEW',
    'REPORT_VIEW',
    'USER_MANAGE',
    'AUDIT_LOG_VIEW',
  ],
  TELECALLING: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT',
    'TELECALLING_VIEW', 'TELECALLING_EDIT', 'LEAD_ASSIGN_SALES',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE',
    'SALES_ORDER_VIEW', 'FINAL_SALES_ORDER_CREATE',
    'INVENTORY_VIEW',
  ],
  SALES: [
    'CRM_VIEW', 'CRM_CREATE', 'CRM_EDIT',
    'CUSTOMER_ACCEPTANCE_RECORD',
    'CUSTOMER_VIEW', 'CUSTOMER_CREATE', 'CUSTOMER_EDIT',
    'QUOTATION_VIEW', 'QUOTATION_CREATE', 'QUOTATION_EDIT',
    'SALES_ORDER_VIEW',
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
    'CRM_EDIT',
    'CUSTOMER_VIEW',
    'QUOTATION_VIEW',
    'SALES_ORDER_VIEW',
    'INVENTORY_VIEW',
  ],
};
