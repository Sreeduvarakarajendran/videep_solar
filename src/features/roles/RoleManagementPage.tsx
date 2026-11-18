import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { RoleDefinition, SystemRole, DEFAULT_ROLE_PERMISSIONS } from '@/types';
import { 
  ShieldCheck, 
  ArrowRight, 
  KeyRound, 
  Sliders,
  Zap
} from 'lucide-react';

interface RoleCardMeta {
  role: SystemRole;
  badgeStyle: string;
  description: string;
  autoMatch?: {
    patternText: string;
    exampleText: string;
  };
}

const ROLES_DISPLAY_ORDER: RoleCardMeta[] = [
  {
    role: 'ADMIN',
    badgeStyle: 'bg-gradient-to-r from-slate-900 via-slate-800 to-slate-950 text-white shadow-xs border border-slate-700/50',
    description: 'Super-user with unrestricted access across all modules, billing, settings, and user provisioning.',
    autoMatch: {
      patternText: 'regex of "admin" in email id are admin',
      exampleText: 'e.g. prabha.admin@videepsolar.com',
    },
  },
  {
    role: 'MANAGER',
    badgeStyle: 'bg-gradient-to-r from-indigo-600 to-blue-600 text-white shadow-xs border border-indigo-500/40',
    description: 'Operational leadership with full CRM, Quotation approval, Order tracking, and executive reports.',
  },
  {
    role: 'SALES',
    badgeStyle: 'bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-xs border border-emerald-500/40',
    description: 'Client facing team: Lead capture, technical site surveys, Quotations, and Sales Order creation.',
    autoMatch: {
      patternText: "regex of 'operation' in email id are sales level email",
      exampleText: 'e.g. balravi.operations@videepsolar.com, jeyan..',
    },
  },
  {
    role: 'ACCOUNTS',
    badgeStyle: 'bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs border border-amber-400/40',
    description: 'Finance & compliance: GST tax invoicing, payment receipts, debit/credit notes, and GSTR registers.',
  },
  {
    role: 'INVENTORY',
    badgeStyle: 'bg-gradient-to-r from-cyan-600 to-blue-600 text-white shadow-xs border border-cyan-500/40',
    description: 'Warehouse officers: Physical stock counters, inward goods receipt, stock reservations, and dispatch.',
  },
  {
    role: 'TECHNICAL',
    badgeStyle: 'bg-gradient-to-r from-teal-600 to-cyan-700 text-white shadow-xs border border-teal-500/40',
    description: 'Engineers & site surveyors: Shadow analysis, structure feasibility, and net-metering validation.',
    autoMatch: {
      patternText: 'regex of "technical" in technical level',
      exampleText: 'e.g. prem.technical@videepsolar.com',
    },
  },
];

export const RoleManagementPage: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const orgId = organization?.id || profile?.organizationId || 'org_videep_local_test';
  const [roles, setRoles] = useState<RoleDefinition[]>([]);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await authService.getRoles(orgId);
        setRoles(data);
      } catch (err) {
        console.error('Error loading roles:', err);
      }
    };
    load();
  }, [orgId]);

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Header */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Roles & Access Control (RBAC)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Predefined enterprise roles and permission boundaries for Videep Solar Systems Private Limited.
            </p>
          </div>
        </div>

        <Link
          to="/permissions"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white font-semibold text-xs shadow-md transition-all cursor-pointer self-start sm:self-auto"
        >
          <Sliders className="h-3.5 w-3.5 text-amber-400" />
          <span>Open Permission Matrix</span>
          <ArrowRight className="h-3.5 w-3.5 text-amber-400" />
        </Link>
      </div>

      {/* 3. Roles 6-Card Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {ROLES_DISPLAY_ORDER.map((meta) => {
          const matchedRole = roles.find((r) => r.name === meta.role);
          const activePermissions = matchedRole?.permissions || DEFAULT_ROLE_PERMISSIONS[meta.role];

          return (
            <div
              key={meta.role}
              className="bg-white border border-slate-200/90 rounded-2xl p-5 shadow-2xs hover:shadow-xs transition-all flex flex-col justify-between"
            >
              <div>
                {/* Role Header */}
                <div className="flex items-center justify-between mb-3">
                  <span className={`px-3 py-1 rounded-md text-xs font-bold ${meta.badgeStyle}`}>
                    {meta.role}
                  </span>
                  <span className="text-xs font-medium text-slate-400">
                    System Role
                  </span>
                </div>

                {/* Description */}
                <p className="text-xs text-slate-600 leading-relaxed min-h-[36px]">
                  {meta.description}
                </p>

                {/* Auto-Match Rule & Action Box (Redesigned with Linear Gradient) */}
                {meta.autoMatch ? (
                  <div className="my-3.5 p-3 rounded-xl bg-gradient-to-r from-amber-500/10 via-amber-50/60 to-orange-500/10 border border-amber-300/60 shadow-xs text-xs">
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="font-bold text-amber-700 flex items-center gap-1 bg-gradient-to-r from-amber-500 to-amber-600 text-white text-[10px] px-2 py-0.5 rounded-full shadow-2xs">
                        <Zap className="h-3 w-3 text-white fill-white" />
                        <span>Automatic Role & Action:</span>
                      </span>
                      <span className="font-mono text-slate-900 text-[11px] font-bold">
                        {meta.autoMatch.patternText}
                      </span>
                    </div>
                    <div className="text-[10px] text-amber-800/80 font-mono mt-1 pl-1">
                      {meta.autoMatch.exampleText}
                    </div>
                  </div>
                ) : (
                  <div className="my-3.5 min-h-[58px]" />
                )}
              </div>

              {/* Bottom Action Bar */}
              <div className="pt-3.5 border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="flex items-center gap-1.5 text-slate-600">
                  <KeyRound className="h-3.5 w-3.5 text-amber-500" />
                  <span className="font-bold text-slate-900">{activePermissions.length}</span>
                  <span>Active Permissions</span>
                </div>

                <Link
                  to="/permissions"
                  className="font-bold text-slate-800 hover:text-amber-600 transition-colors flex items-center gap-1 cursor-pointer"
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
