import React, { useEffect, useState } from 'react';
import { Settings, Building2, Sliders } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { Organization } from '@/types';

export const SettingsPage: React.FC = () => {
  const { profile, organization: storeOrg } = useAuthStore();
  const orgId = storeOrg?.id || profile?.organizationId || 'org_videep_local_test';
  const [org, setOrg] = useState<Organization | null>(storeOrg);

  useEffect(() => {
    const load = async () => {
      try {
        const data = await authService.getOrganization(orgId);
        if (data) setOrg(data);
      } catch (err) {
        console.error('Failed to load organization settings:', err);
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
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              System & Organization Settings
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Company GSTIN profile, fiscal year configurations, user roles & permissions, and solar billing parameters.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Two-Column Card Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Card: Company Identity & GST Profile */}
        <div className="p-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Building2 className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Company Identity & GST Profile</h2>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-slate-500 block text-xs font-medium">Organization Legal Name</span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {org?.legalName || 'Videep Solar Systems Pvt Ltd'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">GSTIN Number</span>
              <span className="font-mono text-amber-500 font-bold text-sm mt-1 block tracking-wide">
                {org?.gstin || '24AAACV1234F1Z8'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">PAN Number</span>
              <span className="font-mono text-slate-900 font-bold text-sm mt-1 block tracking-wide">
                {org?.pan || 'AAACV1234F'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">Registered Address</span>
              <span className="text-slate-700 font-medium text-xs mt-1 block leading-relaxed">
                {org?.address 
                  ? `${org.address.street}, ${org.address.city}, ${org.address.state} - ${org.address.pincode}, ${org.address.country}`
                  : 'Videep Solar House, Ring Road, Surat, Gujarat - 395002, India'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Card: Solar Taxation & Business Rules */}
        <div className="p-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Sliders className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Solar Taxation & Business Rules</h2>
          </div>

          <div className="space-y-3 text-xs">
            {/* Rule 1: Solar Composite EPC Tax Split */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Solar Composite EPC Tax Split</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">70% Goods (12%) / 30% Services (18%)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ENABLED
              </span>
            </div>

            {/* Rule 2: Financial Year */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Financial Year</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">April 1 to March 31 (FY 2024-2025)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                ACTIVE
              </span>
            </div>

            {/* Rule 3: Gapless Legal Counter Lock */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Gapless Legal Counter Lock</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Atomic sequential number generator</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
