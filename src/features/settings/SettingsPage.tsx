import React from 'react';
import { Settings, Building2, Sliders } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';

export const SettingsPage: React.FC = () => {
  const { organization } = useAuthStore();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Settings className="h-6 w-6 text-solar-500" />
            System & Organization Settings
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Company GSTIN profile, fiscal year configurations, user roles & permissions, and solar billing parameters.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-4">
            <Building2 className="h-5 w-5 text-solar-400" />
            <h2 className="text-sm font-semibold text-white">Company Identity & GST Profile</h2>
          </div>
          <div className="space-y-3 text-xs">
            <div>
              <span className="text-muted-foreground block text-[11px]">Organization Legal Name</span>
              <span className="font-semibold text-foreground text-sm">
                {organization?.legalName || 'Videep Solar Systems Private Limited'}
              </span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">GSTIN Number</span>
              <span className="font-mono text-solar-400 font-semibold">24AAACV1234F1Z8</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">PAN Number</span>
              <span className="font-mono text-foreground font-semibold">AAACV1234F</span>
            </div>
            <div>
              <span className="text-muted-foreground block text-[11px]">Registered Address</span>
              <span className="text-muted-foreground">
                Videep Solar House, Ring Road, Surat, Gujarat - 395002, India
              </span>
            </div>
          </div>
        </div>

        <div className="p-6 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center gap-2 mb-4">
            <Sliders className="h-5 w-5 text-solar-400" />
            <h2 className="text-sm font-semibold text-white">Solar Taxation & Business Rules</h2>
          </div>
          <div className="space-y-3 text-xs">
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border">
              <div>
                <span className="font-medium text-foreground block">Solar Composite EPC Tax Split</span>
                <span className="text-[11px] text-muted-foreground">70% Goods (12%) / 30% Services (18%)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">
                ENABLED
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border">
              <div>
                <span className="font-medium text-foreground block">Financial Year</span>
                <span className="text-[11px] text-muted-foreground">April 1 to March 31 (FY 2024-2025)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-solar-500/10 text-solar-400">
                ACTIVE
              </span>
            </div>
            <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/50 border border-border">
              <div>
                <span className="font-medium text-foreground block">Gapless Legal Counter Lock</span>
                <span className="text-[11px] text-muted-foreground">Atomic sequential number generator</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/10 text-emerald-400">
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
