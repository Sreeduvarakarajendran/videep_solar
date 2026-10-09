import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { RoleDefinition, SystemRole, DEFAULT_ROLE_PERMISSIONS } from '@/types';
import { 
  ShieldCheck, 
  ArrowRight, 
  KeyRound, 
  Sliders
} from 'lucide-react';

export const RoleManagementPage: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const [roles, setRoles] = useState<RoleDefinition[]>([]);

  const roleMetadata: Record<SystemRole, { description: string; badgeColor: string }> = {
    ADMIN: {
      description: 'Super-user with unrestricted access across all modules, billing, settings, and user provisioning.',
      badgeColor: 'bg-navy-900 text-solar-400 border-navy-900',
    },
    MANAGER: {
      description: 'Operational leadership with full CRM, Quotation approval, Order tracking, and executive reports.',
      badgeColor: 'bg-indigo-100 text-indigo-800 border-indigo-200',
    },
    SALES: {
      description: 'Client facing team: Lead capture, technical site surveys, Quotations, and Sales Order creation.',
      badgeColor: 'bg-emerald-100 text-emerald-800 border-emerald-200',
    },
    ACCOUNTS: {
      description: 'Finance & compliance: GST tax invoicing, payment receipts, debit/credit notes, and GSTR registers.',
      badgeColor: 'bg-amber-100 text-amber-800 border-amber-200',
    },
    INVENTORY: {
      description: 'Warehouse officers: Physical stock counters, inward goods receipt, stock reservations, and dispatch.',
      badgeColor: 'bg-cyan-100 text-cyan-800 border-cyan-200',
    },
    TECHNICAL: {
      description: 'Engineers & site surveyors: Shadow analysis, structure feasibility, and net-metering validation.',
      badgeColor: 'bg-slate-100 text-slate-800 border-slate-200',
    },
  };

  useEffect(() => {
    const load = async () => {
      if (!profile?.organizationId) return;
      try {
        const data = await authService.getRoles(profile.organizationId);
        setRoles(data);
      } catch (err) {
        console.error('Error loading roles:', err);
      }
    };
    load();
  }, [profile?.organizationId]);

  return (
    <div className="space-y-6 select-none">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 flex items-center gap-2">
            <ShieldCheck className="h-7 w-7 text-solar-500" />
            Roles & Access Control (RBAC)
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Predefined enterprise roles and permission boundaries for {organization?.name || 'Videep Solar Systems'}.
          </p>
        </div>

        <Link
          to="/permissions"
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold text-xs shadow-md transition-all cursor-pointer"
        >
          <Sliders className="h-4 w-4 text-solar-400" />
          <span>Open Permission Matrix</span>
          <ArrowRight className="h-3.5 w-3.5 text-solar-400" />
        </Link>
      </div>

      {/* Roles Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {(Object.keys(DEFAULT_ROLE_PERMISSIONS) as SystemRole[]).map((roleName) => {
          const meta = roleMetadata[roleName];
          const matchedRole = roles.find((r) => r.name === roleName);
          const activePermissions = matchedRole?.permissions || DEFAULT_ROLE_PERMISSIONS[roleName];

          return (
            <div
              key={roleName}
              className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm hover:shadow-md transition-all flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-2.5 py-1 rounded-lg text-xs font-bold border ${meta.badgeColor}`}>
                    {roleName}
                  </span>
                  <span className="text-[11px] font-semibold text-slate-400">
                    System Role
                  </span>
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-4">
                  {meta.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-500">
                  <KeyRound className="h-3.5 w-3.5 text-solar-500" />
                  <span className="font-semibold text-navy-900">{activePermissions.length}</span>
                  <span>Active Permissions</span>
                </div>

                <Link
                  to="/permissions"
                  className="font-bold text-navy-900 hover:text-solar-600 transition-colors flex items-center gap-1"
                >
                  <span>Configure</span>
                  <ArrowRight className="h-3 w-3" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
