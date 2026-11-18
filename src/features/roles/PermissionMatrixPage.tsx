import React, { useState, useEffect, useCallback } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { 
  PermissionKey, 
  SystemRole, 
  DEFAULT_ROLE_PERMISSIONS 
} from '@/types';
import { 
  Sliders, 
  Save, 
  RotateCcw, 
  CheckCircle2, 
  AlertCircle, 
  Lock,
  Loader2,
  X
} from 'lucide-react';

interface PermissionItem {
  key: PermissionKey;
  label: string;
  description: string;
}

interface PermissionGroup {
  category: string;
  permissions: PermissionItem[];
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    category: 'CRM & LEAD MANAGEMENT',
    permissions: [
      { key: 'CRM_VIEW', label: 'CRM View', description: 'View leads list and opportunity details' },
      { key: 'CRM_CREATE', label: 'CRM Create', description: 'Create new solar leads and log follow-ups' },
      { key: 'CRM_EDIT', label: 'CRM Edit', description: 'Update lead stages and survey remarks' },
      { key: 'CRM_DELETE', label: 'CRM Delete', description: 'Archive or remove unqualified leads' },
    ],
  },
  {
    category: 'CUSTOMER ACCOUNTS',
    permissions: [
      { key: 'CUSTOMER_VIEW', label: 'Customer View', description: 'View client directory and site installations' },
      { key: 'CUSTOMER_CREATE', label: 'Customer Create', description: 'Add new customers and DISCOM records' },
      { key: 'CUSTOMER_EDIT', label: 'Customer Edit', description: 'Edit customer address and billing metadata' },
    ],
  },
  {
    category: 'SOLAR QUOTATIONS (CPQ)',
    permissions: [
      { key: 'QUOTATION_VIEW', label: 'Quotation View', description: 'Read engineering quotations and BOMs' },
      { key: 'QUOTATION_CREATE', label: 'Quotation Create', description: 'Generate solar proposals and calculate GST' },
      { key: 'QUOTATION_EDIT', label: 'Quotation Edit', description: 'Revise solar BOM and line item pricing' },
      { key: 'QUOTATION_APPROVE', label: 'Quotation Approve', description: 'Authorize discounts and executive margin overrides' },
    ],
  },
  {
    category: 'SALES ORDERS & BOOKING',
    permissions: [
      { key: 'SALES_ORDER_VIEW', label: 'Sales Order View', description: 'View customer confirmed orders and milestone schedule' },
      { key: 'SALES_ORDER_CREATE', label: 'Sales Order Create', description: 'Convert accepted quotation into sales order and reserve stock' },
    ],
  },
  {
    category: 'INVENTORY & WAREHOUSE LEDGER',
    permissions: [
      { key: 'INVENTORY_VIEW', label: 'Inventory View', description: 'View physical, reserved, and available stock levels' },
      { key: 'INVENTORY_CREATE', label: 'Inventory Create', description: 'Add new hardware SKUs and create GRN inward receipts' },
      { key: 'INVENTORY_ADJUST', label: 'Inventory Adjust', description: 'Manual stock corrections and physical count audits' },
      { key: 'INVENTORY_TRANSFER', label: 'Inventory Transfer', description: 'Transfer stock between warehouses and transit vehicles' },
    ],
  },
  {
    category: 'BILLING & GST INVOICES',
    permissions: [
      { key: 'BILLING_VIEW', label: 'Billing View', description: 'View tax invoices and accounts receivable balances' },
      { key: 'BILLING_CREATE', label: 'Billing Create', description: 'Issue legal GST tax invoices with continuous numbering' },
      { key: 'BILLING_CANCEL', label: 'Billing Cancel', description: 'Issue credit/debit notes for invoice adjustments' },
    ],
  },
  {
    category: 'PAYMENT RECEIPTS',
    permissions: [
      { key: 'PAYMENT_VIEW', label: 'Payment View', description: 'View payment receipts and bank reconciliation status' },
      { key: 'PAYMENT_CREATE', label: 'Payment Create', description: 'Record advance deposits, NEFT/RTGS, UPI receipts' },
    ],
  },
  {
    category: 'REPORTS & ANALYTICS',
    permissions: [
      { key: 'REPORT_VIEW', label: 'Report View', description: 'Export sales registers, stock valuation, and GSTR summaries' },
    ],
  },
  {
    category: 'ADMINISTRATION & SYSTEM',
    permissions: [
      { key: 'USER_MANAGE', label: 'User Manage', description: 'Provision users, assign roles, and toggle active status' },
      { key: 'SETTINGS_MANAGE', label: 'Settings Manage', description: 'Configure organization profile, tax rules, and company GST' },
      { key: 'AUDIT_LOG_VIEW', label: 'Audit Log View', description: 'Inspect immutable system event trail' },
    ],
  },
];

const ROLES_ORDER: SystemRole[] = ['ADMIN', 'MANAGER', 'TELECALLING', 'SALES', 'ACCOUNTS', 'INVENTORY', 'TECHNICAL'];

export const PermissionMatrixPage: React.FC = () => {
  const { profile, organization, setPermissions } = useAuthStore();
  const orgId = organization?.id || profile?.organizationId || 'org_videep_local_test';

  const [matrix, setMatrix] = useState<Record<SystemRole, PermissionKey[]>>(DEFAULT_ROLE_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [hasChanges, setHasChanges] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const loadMatrix = useCallback(async () => {
    setLoading(true);
    try {
      const rolesData = await authService.getRoles(orgId);
      const mapped: Record<SystemRole, PermissionKey[]> = {
        ADMIN: [...DEFAULT_ROLE_PERMISSIONS.ADMIN],
        MANAGER: [...DEFAULT_ROLE_PERMISSIONS.MANAGER],
        TELECALLING: [...DEFAULT_ROLE_PERMISSIONS.TELECALLING],
        SALES: [...DEFAULT_ROLE_PERMISSIONS.SALES],
        ACCOUNTS: [...DEFAULT_ROLE_PERMISSIONS.ACCOUNTS],
        INVENTORY: [...DEFAULT_ROLE_PERMISSIONS.INVENTORY],
        TECHNICAL: [...DEFAULT_ROLE_PERMISSIONS.TECHNICAL],
      };

      rolesData.forEach((r) => {
        if (r.name && r.permissions) {
          mapped[r.name as SystemRole] = [...r.permissions];
        }
      });

      // Always guarantee ADMIN has full root permissions
      mapped.ADMIN = [...DEFAULT_ROLE_PERMISSIONS.ADMIN];
      setMatrix(mapped);
      setHasChanges(false);
    } catch (err) {
      console.error('Error loading permissions:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadMatrix();
  }, [loadMatrix]);

  const togglePermission = (role: SystemRole, perm: PermissionKey) => {
    // Root administrator permissions are protected and immutable
    if (role === 'ADMIN') return;

    setMatrix((prev) => {
      const currentList = prev[role] || [];
      const hasIt = currentList.includes(perm);
      const updated = hasIt
        ? currentList.filter((p) => p !== perm)
        : [...currentList, perm];

      return {
        ...prev,
        [role]: updated,
      };
    });
    setHasChanges(true);
  };

  const handleSaveMatrix = async () => {
    setSaving(true);
    setFeedbackMsg(null);

    try {
      for (const roleName of ROLES_ORDER) {
        const roleId = `role_${roleName.toLowerCase()}`;
        await authService.updateRolePermissions(
          roleId,
          orgId,
          roleName,
          matrix[roleName]
        );
      }

      if (profile?.role) {
        setPermissions(matrix[profile.role] || []);
      }

      setHasChanges(false);
      setFeedbackMsg({
        type: 'success',
        text: 'Permission matrix updated and synchronized successfully.',
      });
    } catch (err: unknown) {
      console.error('Error saving matrix:', err);
      setFeedbackMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update permissions in store.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = async () => {
    const defaults: Record<SystemRole, PermissionKey[]> = {
      ADMIN: [...DEFAULT_ROLE_PERMISSIONS.ADMIN],
      MANAGER: [...DEFAULT_ROLE_PERMISSIONS.MANAGER],
      TELECALLING: [...DEFAULT_ROLE_PERMISSIONS.TELECALLING],
      SALES: [...DEFAULT_ROLE_PERMISSIONS.SALES],
      ACCOUNTS: [...DEFAULT_ROLE_PERMISSIONS.ACCOUNTS],
      INVENTORY: [...DEFAULT_ROLE_PERMISSIONS.INVENTORY],
      TECHNICAL: [...DEFAULT_ROLE_PERMISSIONS.TECHNICAL],
    };
    setMatrix(defaults);
    setHasChanges(true);
    setFeedbackMsg({
      type: 'success',
      text: 'Matrix reset to standard enterprise defaults. Click "Save Matrix Changes" to persist.',
    });
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Header */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Sliders className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Granular Permission Matrix
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure permission boundaries per role for Videep Solar Systems Private Limited.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-pointer transition-all"
            title="Reset to factory baseline defaults"
          >
            <RotateCcw className="h-3.5 w-3.5 text-slate-500" />
            <span>Reset Defaults</span>
          </button>

          <button
            onClick={handleSaveMatrix}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white text-xs font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-400" />
                <span>Saving Matrix...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 text-amber-400" />
                <span>Save Matrix Changes</span>
                {hasChanges && (
                  <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
                )}
              </>
            )}
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs font-medium shadow-2xs ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          <div className="flex items-center gap-2">
            {feedbackMsg.type === 'success' ? (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            )}
            <span>{feedbackMsg.text}</span>
          </div>
          <button onClick={() => setFeedbackMsg(null)} className="text-slate-400 hover:text-slate-600 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 3. Permission Matrix Full Table */}
      <div className="bg-white border border-slate-200/90 rounded-xl shadow-2xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-2">
            <Loader2 className="h-6 w-6 text-amber-500 animate-spin" />
            <p className="text-xs font-semibold text-slate-600">Loading permission matrix...</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50/90 border-b border-slate-200/90 text-slate-800 font-bold">
                  <th className="py-3.5 px-4 w-72 sticky left-0 bg-slate-50/95 z-10 border-r border-slate-200/90 text-[11px]">
                    Granular Permission
                  </th>
                  {ROLES_ORDER.map((role) => (
                    <th key={role} className="py-3 px-3 text-center min-w-[105px]">
                      <div className="flex flex-col items-center gap-0.5">
                        <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold shadow-2xs whitespace-nowrap ${
                          role === 'ADMIN' ? 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 text-white border border-slate-700/50' :
                          role === 'MANAGER' ? 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white border border-indigo-500/40' :
                          role === 'SALES' ? 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white border border-emerald-500/40' :
                          role === 'ACCOUNTS' ? 'bg-gradient-to-r from-amber-500 to-orange-500 text-white border border-amber-400/40' :
                          role === 'INVENTORY' ? 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white border border-cyan-500/40' :
                          'bg-gradient-to-r from-teal-600 to-cyan-700 text-white border border-teal-500/40'
                        }`}>
                          {role}
                        </span>
                        {role === 'ADMIN' && (
                          <span className="text-[9px] text-slate-400 flex items-center gap-0.5 font-normal">
                            <Lock className="h-2.5 w-2.5 text-slate-400" /> Full Root
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {PERMISSION_GROUPS.map((group) => (
                  <React.Fragment key={group.category}>
                    {/* Section Header Row */}
                    <tr className="bg-slate-100/70 border-y border-slate-200/90">
                      <td 
                        colSpan={ROLES_ORDER.length + 1}
                        className="py-2 px-4 font-bold text-slate-700 text-[10px] uppercase tracking-wider bg-slate-100/90"
                      >
                        {group.category}
                      </td>
                    </tr>

                    {/* Permission Rows */}
                    {group.permissions.map((perm) => (
                      <tr 
                        key={perm.key} 
                        className="hover:bg-slate-50/70 transition-colors border-b border-slate-100"
                      >
                        <td className="py-2.5 px-4 border-r border-slate-200/90 sticky left-0 bg-white z-5">
                          <div className="font-semibold text-slate-900 text-xs">{perm.label}</div>
                          <div className="font-mono text-[10px] text-amber-600 font-bold mt-0.2">{perm.key}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{perm.description}</div>
                        </td>

                        {ROLES_ORDER.map((role) => {
                          const isGranted = (matrix[role] || []).includes(perm.key);
                          const isAdmin = role === 'ADMIN';

                          return (
                            <td 
                              key={role} 
                              className="py-2.5 px-3 text-center align-middle"
                              onClick={() => !isAdmin && togglePermission(role, perm.key)}
                            >
                              <div className="flex items-center justify-center">
                                <input
                                  type="checkbox"
                                  disabled={isAdmin}
                                  checked={isAdmin ? true : isGranted}
                                  onChange={() => !isAdmin && togglePermission(role, perm.key)}
                                  className={`h-4 w-4 rounded border-slate-300 text-[#0f172a] focus:ring-amber-500 cursor-pointer ${
                                    isAdmin 
                                      ? 'cursor-not-allowed opacity-60 accent-slate-400' 
                                      : 'accent-[#0f172a]'
                                  }`}
                                />
                              </div>
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </React.Fragment>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
