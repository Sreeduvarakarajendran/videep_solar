import { SystemRole, PermissionKey, DEFAULT_ROLE_PERMISSIONS, UserProfile } from '@/types';

/**
 * Regex patterns for automatic role & permission resolution based on email ID:
 * - regex of 'operation' in email id => Sales level (SALES)
 * - regex of 'admin' in email id => Admin level (ADMIN)
 * - regex of 'technical' in email id => Technical level (TECHNICAL)
 */
export const ROLE_EMAIL_PATTERNS = {
  ADMIN: /admin/i,
  SALES: /operation/i,
  TELECALLING: /telecall|caller/i,
  TECHNICAL: /technical/i,
} as const;

export interface RoleResolutionResult {
  role: SystemRole;
  levelName: string;
  matchedPattern: string;
  matchedRule: string;
}

/**
 * Resolves SystemRole from an email address based on regex matching.
 */
export function resolveRoleFromEmail(email: string): RoleResolutionResult {
  const cleanEmail = email.trim().toLowerCase();

  if (ROLE_EMAIL_PATTERNS.ADMIN.test(cleanEmail)) {
    return {
      role: 'ADMIN',
      levelName: 'Administrator Level',
      matchedPattern: 'admin',
      matchedRule: 'regex of "admin" in email id are admin',
    };
  }

  if (ROLE_EMAIL_PATTERNS.TECHNICAL.test(cleanEmail)) {
    return {
      role: 'TECHNICAL',
      levelName: 'Technical Level',
      matchedPattern: 'technical',
      matchedRule: 'regex of "technical" in technical level',
    };
  }

  if (ROLE_EMAIL_PATTERNS.TELECALLING.test(cleanEmail)) {
    return {
      role: 'TELECALLING',
      levelName: 'Telecalling Level',
      matchedPattern: 'telecall',
      matchedRule: 'regex of "telecall" in email id are telecalling level',
    };
  }

  if (ROLE_EMAIL_PATTERNS.SALES.test(cleanEmail)) {
    return {
      role: 'SALES',
      levelName: 'Sales Level (Operations)',
      matchedPattern: 'operation',
      matchedRule: "regex of 'operation' in email id are sales level email",
    };
  }

  // Default fallback for general emails
  return {
    role: 'SALES',
    levelName: 'Sales Level (Default)',
    matchedPattern: 'none',
    matchedRule: 'Default fallback to Sales Level',
  };
}

export interface RoleActionsSummary {
  role: SystemRole;
  levelName: string;
  categoryBadge: string;
  description: string;
  permissions: PermissionKey[];
  allowedActions: string[];
}

/**
 * Returns structured actions and permissions available for a given role.
 */
export function getRoleActionsSummary(role: SystemRole): RoleActionsSummary {
  switch (role) {
    case 'ADMIN':
      return {
        role: 'ADMIN',
        levelName: 'Administrator Level',
        categoryBadge: 'bg-navy-900 text-solar-400 border-navy-900',
        description: 'Complete unrestricted administrative control, security policy enforcement, and financial authority.',
        permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
        allowedActions: [
          'Full Unrestricted Access to All Modules & Reports',
          'Provision, Edit & Deactivate User Accounts (USER_MANAGE)',
          'Configure Roles & Permission Matrix (SETTINGS_MANAGE)',
          'Approve Quotations & Margin Overrides (QUOTATION_APPROVE)',
          'Delete Leads & Purge Database Records (CRM_DELETE)',
          'Bulk Import Leads from Excel (LEAD_IMPORT)',
          'Tax Invoicing & Invoice Cancellations (BILLING_CREATE, BILLING_CANCEL)',
          'Record Payments & Audit Trail Logs (PAYMENT_CREATE, AUDIT_LOG_VIEW)',
          'System Configuration & Company GST/PAN Settings',
        ],
      };

    case 'SALES':
      return {
        role: 'SALES',
        levelName: 'Sales Level (Operations)',
        categoryBadge: 'bg-emerald-100 text-emerald-800 border-emerald-200',
        description: 'Sales and operational intake: Customer discovery, lead pipeline tracking, and quotation preparation.',
        permissions: DEFAULT_ROLE_PERMISSIONS.SALES,
        allowedActions: [
          'View, Create & Edit CRM Leads (CRM_VIEW, CRM_CREATE, CRM_EDIT)',
          'Manage Customer Directory & Profiles (CUSTOMER_VIEW, CUSTOMER_CREATE, CUSTOMER_EDIT)',
          'Draft Solar PV Quotations & BOM Cost Calculations (QUOTATION_VIEW, QUOTATION_CREATE)',
          'Generate Sales Orders for Confirmed Projects (SALES_ORDER_VIEW, SALES_ORDER_CREATE)',
          'Lookup Warehouse Stock & Hardware Availability (INVENTORY_VIEW)',
          'Log Customer Call Notes & Schedule Follow-ups',
        ],
      };

    case 'TECHNICAL':
      return {
        role: 'TECHNICAL',
        levelName: 'Technical Level',
        categoryBadge: 'bg-indigo-100 text-indigo-800 border-indigo-200',
        description: 'Solar engineering & site feasibility: Shadow analysis, rooftop checklist, and BOM validation.',
        permissions: DEFAULT_ROLE_PERMISSIONS.TECHNICAL,
        allowedActions: [
          'Conduct On-Site Rooftop Feasibility Surveys & Shadow Analysis',
          'Complete 15-Point Site Feasibility Checklist & Upload Roof Photos',
          'Validate Solar Plant Capacity, Inverter Sizing & Tilt Angles',
          'Accept Technical Transfer Handoff from Sales Team (CRM_VIEW, CRM_EDIT)',
          'Review Quotation Technical Specifications (QUOTATION_VIEW)',
          'Verify Sales Order Hardware BOM Requirements (SALES_ORDER_VIEW)',
          'Inspect Physical Inventory & Material Specifications (INVENTORY_VIEW)',
        ],
      };

    case 'MANAGER':
      return {
        role: 'MANAGER',
        levelName: 'Manager Level',
        categoryBadge: 'bg-blue-100 text-blue-800 border-blue-200',
        description: 'Operational team lead supervising sales quotas, approvals, and executive analytics.',
        permissions: DEFAULT_ROLE_PERMISSIONS.MANAGER,
        allowedActions: [
          'Supervise Lead Pipeline & Team Member Assignments',
          'Approve Quotations & Special Price Discounts',
          'Review Executive Analytics & Performance Reports',
          'Manage Customer Accounts & Project Milestones',
        ],
      };

    case 'ACCOUNTS':
      return {
        role: 'ACCOUNTS',
        levelName: 'Accounts & Finance Level',
        categoryBadge: 'bg-amber-100 text-amber-800 border-amber-200',
        description: 'Financial ledger & billing: Split GST invoices, payment receipts, and aging balances.',
        permissions: DEFAULT_ROLE_PERMISSIONS.ACCOUNTS,
        allowedActions: [
          'Generate 70/30 Split GST Tax Invoices (BILLING_CREATE)',
          'Record NEFT, RTGS, UPI & Cheque Customer Payments (PAYMENT_CREATE)',
          'Track Customer Aging Outstanding & Overdue Follow-ups',
          'Export Tax & Financial Ledgers (REPORT_VIEW)',
        ],
      };

    case 'TELECALLING':
      return {
        role: 'TELECALLING',
        levelName: 'Telecalling Level',
        categoryBadge: 'bg-purple-100 text-purple-800 border-purple-200',
        description: 'Lead qualification, initial contact, Sales assignment or self-handling, and Final Sales Order creation.',
        permissions: DEFAULT_ROLE_PERMISSIONS.TELECALLING,
        allowedActions: [
          'Contact Incoming Leads & Log Call Outcomes (TELECALLING_VIEW, TELECALLING_EDIT)',
          'Assign Qualified Leads to Sales Representatives (LEAD_ASSIGN_SALES)',
          'Execute Sales Workflow via Self-Handling on Assigned Leads',
          'Create Final Sales Orders After Customer Approval (FINAL_SALES_ORDER_CREATE)',
        ],
      };

    case 'INVENTORY':
      return {
        role: 'INVENTORY',
        levelName: 'Inventory & Warehouse Level',
        categoryBadge: 'bg-cyan-100 text-cyan-800 border-cyan-200',
        description: 'Depot logistics: Physical material stock, inward receipts, and reserve locks.',
        permissions: DEFAULT_ROLE_PERMISSIONS.INVENTORY,
        allowedActions: [
          'Log Goods Receipt Notes (GRN) & Stock Inward (INVENTORY_CREATE)',
          'Reserve Hardware for Confirmed Sales Orders',
          'Transfer Solar Panels & Inverters Across Warehouses (INVENTORY_TRANSFER)',
          'Process Gate Passes & Material Dispatch Challans',
        ],
      };
  }
}

/**
 * Standard pre-configured operational accounts specified with contact names & regex roles.
 */
export const PRECONFIGURED_TEAM_USERS: Array<{
  name: string;
  email: string;
  phone: string;
  role: SystemRole;
  levelName: string;
  ruleExplanation: string;
}> = [
  {
    name: 'Balravi',
    email: 'balravi.operations@videepsolar.com',
    phone: '+91 98251 00011',
    role: 'SALES',
    levelName: 'Sales Level (Operations)',
    ruleExplanation: "Matched regex 'operation' in email -> Assigned Sales Level",
  },
  {
    name: 'Jeyanthi',
    email: 'jeyanthi.operations@videepsolar.com',
    phone: '+91 98251 00012',
    role: 'SALES',
    levelName: 'Sales Level (Operations)',
    ruleExplanation: "Matched regex 'operation' in email -> Assigned Sales Level",
  },
  {
    name: 'Admin',
    email: 'prabha.admin@videepsolar.com',
    phone: '+91 98251 00013',
    role: 'ADMIN',
    levelName: 'Administrator Level',
    ruleExplanation: 'Matched regex "admin" in email -> Assigned Admin Level',
  },
  {
    name: 'Prem',
    email: 'prem.technical@videepsolar.com',
    phone: '+91 98251 00014',
    role: 'TECHNICAL',
    levelName: 'Technical Level',
    ruleExplanation: 'Matched regex "technical" in email -> Assigned Technical Level',
  },
];

/**
 * Convert pre-configured staff into UserProfile objects for a tenant organization
 */
export function createPreconfiguredUserProfiles(organizationId: string): UserProfile[] {
  const now = new Date().toISOString();
  return PRECONFIGURED_TEAM_USERS.map((u, index) => {
    const id = `user_staff_${u.name.toLowerCase()}_${index + 1}`;
    return {
      uid: id,
      id,
      organizationId,
      name: u.name,
      displayName: u.name,
      email: u.email,
      phone: u.phone,
      phoneNumber: u.phone,
      roleId: `role_${u.role.toLowerCase()}`,
      role: u.role,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [],
      createdAt: now,
      updatedAt: now,
    };
  });
}
