import React, { useState, useEffect } from 'react';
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
  Loader2
} from 'lucide-react';

interface PermissionGroup {
  category: string;
  permissions: { key: PermissionKey; label: string; description: string }[];
}

const PERMISSION_GROUPS: PermissionGroup[] = [
  {
    category: 'CRM & Lead Management',
    permissions: [
      { key: 'CRM_VIEW', label: 'CRM View', description: 'View leads list and opportunity details' },
      { key: 'CRM_CREATE', label: 'CRM Create', description: 'Create new solar leads and log follow-ups' },
      { key: 'CRM_EDIT', label: 'CRM Edit', description: 'Update lead stages and survey remarks' },
      { key: 'CRM_DELETE', label: 'CRM Delete', description: 'Archive or remove unqualified leads' },
    ],
  },
  {
    category: 'Customer Accounts',
    permissions: [
      { key: 'CUSTOMER_VIEW', label: 'Customer View', description: 'View client directory and site installations' },
      { key: 'CUSTOMER_CREATE', label: 'Customer Create', description: 'Add new customers and DISCOM records' },
      { key: 'CUSTOMER_EDIT', label: 'Customer Edit', description: 'Edit customer address and billing metadata' },
    ],
  },
  {
    category: 'Solar Quotations (CPQ)',
    permissions: [
      { key: 'QUOTATION_VIEW', label: 'Quotation View', description: 'Read engineering quotations and BOMs' },
      { key: 'QUOTATION_CREATE', label: 'Quotation Create', description: 'Generate solar proposals and calculate GST' },
      { key: 'QUOTATION_EDIT', label: 'Quotation Edit', description: 'Revise solar BOM and line item pricing' },
      { key: 'QUOTATION_APPROVE', label: 'Quotation Approve', description: 'Authorize discounts and executive margin overrides' },
    ],
  },
  {
    category: 'Sales Orders & Booking',
    permissions: [
      { key: 'SALES_ORDER_VIEW', label: 'Sales Order View', description: 'View customer confirmed orders and milestone schedule' },
      { key: 'SALES_ORDER_CREATE', label: 'Sales Order Create', description: 'Convert accepted quotation into sales order and reserve stock' },
    ],
  },
  {
    category: 'Inventory & Warehouse Ledger',
    permissions: [
      { key: 'INVENTORY_VIEW', label: 'Inventory View', description: 'View physical, reserved, and available stock levels' },
      { key: 'INVENTORY_CREATE', label: 'Inventory Create', description: 'Add new hardware SKUs and create GRN inward receipts' },
      { key: 'INVENTORY_ADJUST', label: 'Inventory Adjust', description: 'Manual stock corrections and physical count audits' },
      { key: 'INVENTORY_TRANSFER', label: 'Inventory Transfer', description: 'Transfer stock between warehouses and transit vehicles' },
    ],
  },
  {
    category: 'Billing & GST Invoices',
    permissions: [
      { key: 'BILLING_VIEW', label: 'Billing View', description: 'View tax invoices and accounts receivable balances' },
      { key: 'BILLING_CREATE', label: 'Billing Create', description: 'Issue legal GST tax invoices with continuous numbering' },
      { key: 'BILLING_CANCEL', label: 'Billing Cancel', description: 'Issue credit/debit notes for invoice adjustments' },
    ],
  },
  {
    category: 'Payment Receipts',
    permissions: [
      { key: 'PAYMENT_VIEW', label: 'Payment View', description: 'View payment receipts and bank reconciliation status' },
      { key: 'PAYMENT_CREATE', label: 'Payment Create', description: 'Record advance deposits, NEFT/RTGS, UPI receipts' },
    ],
  },
  {
    category: 'Reports & Analytics',
    permissions: [
      { key: 'REPORT_VIEW', label: 'Report View', description: 'Export sales registers, stock valuation, and GSTR summaries' },
    ],
  },
  {
    category: 'Administration & System',
    permissions: [
      { key: 'USER_MANAGE', label: 'User Manage', description: 'Provision users, assign roles, and toggle active status' },
      { key: 'SETTINGS_MANAGE', label: 'Settings Manage', description: 'Configure organization profile, tax rules, and company GST' },
      { key: 'AUDIT_LOG_VIEW', label: 'Audit Log View', description: 'Inspect immutable system event trail' },
    ],
  },
];

const ROLES_ORDER: SystemRole[] = ['ADMIN', 'MANAGER', 'SALES', 'ACCOUNTS', 'INVENTORY', 'TECHNICAL'];

export const PermissionMatrixPage: React.FC = () => {
  const { profile, organization, setPermissions } = useAuthStore();
  
  // Matrix state: roleName -> array of granted PermissionKey
  const [matrix, setMatrix] = useState<Record<SystemRole, PermissionKey[]>>(DEFAULT_ROLE_PERMISSIONS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  useEffect(() => {
    const loadMatrix = async () => {
      if (!profile?.organizationId) return;
      setLoading(true);
      try {
        const rolesData = await authService.getRoles(profile.organizationId);
        const mapped = { ...DEFAULT_ROLE_PERMISSIONS };
        rolesData.forEach((r) => {
          if (r.name && r.permissions) {
            mapped[r.name as SystemRole] = r.permissions;
          }
        });
        setMatrix(mapped);
      } catch (err) {
        console.error('Error loading permissions:', err);
      } finally {
        setLoading(false);
      }
    };
    loadMatrix();
  }, [profile?.organizationId]);

  const togglePermission = (role: SystemRole, perm: PermissionKey) => {
    // ADMIN has all permissions immutable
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
  };

  const handleSaveMatrix = async () => {
    if (!profile?.organizationId) return;
    setSaving(true);
    setFeedbackMsg(null);

    try {
      // Save all roles to Firestore
      for (const roleName of ROLES_ORDER) {
        const roleId = `role_${roleName.toLowerCase()}`;
        await authService.updateRolePermissions(
          roleId,
          profile.organizationId,
          roleName,
          matrix[roleName]
        );
      }

      // Update current user's local store permissions if matching
      if (profile.role) {
        setPermissions(matrix[profile.role] || []);
      }

      setFeedbackMsg({
        type: 'success',
        text: 'Permission matrix updated and synchronized to Firestore successfully.',
      });
    } catch (err: unknown) {
      console.error('Error saving matrix:', err);
      setFeedbackMsg({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update permissions in Firestore.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleResetDefaults = () => {
    setMatrix(DEFAULT_ROLE_PERMISSIONS);
    setFeedbackMsg({
      type: 'success',
      text: 'Matrix reset to standard enterprise defaults. Click Save to persist.',
    });
  };

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 flex items-center gap-2">
            <Sliders className="h-7 w-7 text-solar-500" />
            Granular Permission Matrix
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Configure permission boundaries per role for {organization?.name || 'Videep Solar Systems'}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleResetDefaults}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer border border-slate-200"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Defaults</span>
          </button>
          <button
            onClick={handleSaveMatrix}
            disabled={saving}
            className="flex items-center gap-2 px-5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-md transition-all cursor-pointer disabled:opacity-50"
          >
            {saving ? (
              <>
                <Loader2 className="h-3.5 w-3.5 animate-spin text-solar-400" />
                <span>Saving to Firestore...</span>
              </>
            ) : (
              <>
                <Save className="h-3.5 w-3.5 text-solar-400" />
                <span>Save Matrix Changes</span>
              </>
            )}
          </button>
        </div>
      </div>

      {feedbackMsg && (
        <div className={`p-4 rounded-xl border flex items-center gap-3 text-xs font-medium ${
          feedbackMsg.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-rose-50 border-rose-200 text-rose-800'
        }`}>
          {feedbackMsg.type === 'success' ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="h-5 w-5 text-rose-600 shrink-0" />
          )}
          <span>{feedbackMsg.text}</span>
        </div>
      )}

      {/* Permission Matrix Table */}
      <div className="bg-white border border-slate-200 rounded-2xl shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-16 flex flex-col items-center justify-center gap-3 text-slate-400">
            <Loader2 className="h-8 w-8 animate-spin text-solar-500" />
            <span className="text-xs font-medium">Loading permission matrix...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-navy-900 font-bold">
                  <th className="py-4 px-4 w-72 sticky left-0 bg-slate-50 z-10 border-r border-slate-200">
                    Granular Permission
                  </th>
                  {ROLES_ORDER.map((role) => (
                    <th key={role} className="py-4 px-3 text-center min-w-[110px]">
                      <div className="flex flex-col items-center gap-1">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          role === 'ADMIN' ? 'bg-navy-900 text-solar-400' : 'bg-slate-200 text-slate-800'
                        }`}>
                          {role}
                        </span>
                        {role === 'ADMIN' && (
                          <span className="text-[9px] text-slate-400 flex items-center gap-0.5">
                            <Lock className="h-2.5 w-2.5" /> Full Root
                          </span>
                        )}
                      </div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {PERMISSION_GROUPS.map((group) => (
                  <React.Fragment key={group.category}>
                    {/* Section Header Row */}
                    <tr className="bg-slate-100/70 border-y border-slate-200">
                      <td 
                        colSpan={ROLES_ORDER.length + 1}
                        className="py-2 px-4 font-bold text-navy-900 text-[11px] uppercase tracking-wider bg-slate-100/90"
                      >
                        {group.category}
                      </td>
                    </tr>

                    {/* Permission Rows */}
                    {group.permissions.map((perm) => (
                      <tr 
                        key={perm.key} 
                        className="hover:bg-slate-50/80 transition-colors border-b border-slate-100"
                      >
                        <td className="py-3 px-4 border-r border-slate-200 sticky left-0 bg-white">
                          <div className="font-semibold text-navy-900">{perm.label}</div>
                          <div className="font-mono text-[10px] text-solar-600 mt-0.5">{perm.key}</div>
                          <div className="text-[11px] text-slate-500 mt-0.5 leading-snug">{perm.description}</div>
                        </td>

                        {ROLES_ORDER.map((role) => {
                          const isGranted = (matrix[role] || []).includes(perm.key);
                          const isAdmin = role === 'ADMIN';

                          return (
                            <td 
                              key={role} 
                              className="py-3 px-3 text-center align-middle"
                              onClick={() => !isAdmin && togglePermission(role, perm.key)}
                            >
                              <div className="flex items-center justify-center">
                                <input
                                  type="checkbox"
                                  disabled={isAdmin}
                                  checked={isAdmin ? true : isGranted}
                                  onChange={() => !isAdmin && togglePermission(role, perm.key)}
                                  className={`h-4 w-4 rounded border-slate-300 text-navy-900 focus:ring-solar-500 cursor-pointer ${
                                    isAdmin ? 'cursor-not-allowed opacity-70 accent-navy-900' : 'accent-navy-900'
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
