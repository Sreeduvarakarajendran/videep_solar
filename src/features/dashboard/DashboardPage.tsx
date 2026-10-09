import React from 'react';
import { 
  Zap, 
  Users, 
  Boxes, 
  Receipt, 
  ArrowUpRight, 
  TrendingUp, 
  Activity, 
  SunMedium,
  ShieldCheck
} from 'lucide-react';
import { formatCurrencyINR, formatCapacityKw } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';

export const DashboardPage: React.FC = () => {
  const { profile, organization } = useAuthStore();

  const kpis = [
    {
      title: 'Solar Installed Capacity',
      value: formatCapacityKw(385.5),
      change: '+42.5 kW this month',
      icon: Zap,
      accent: 'text-solar-600 bg-solar-50 border-solar-200',
    },
    {
      title: 'Active CRM Pipeline',
      value: '28 Leads',
      change: '12 site surveys pending',
      icon: Users,
      accent: 'text-blue-600 bg-blue-50 border-blue-200',
    },
    {
      title: 'Inventory Valuation',
      value: formatCurrencyINR(4850000),
      change: '94% stock available',
      icon: Boxes,
      accent: 'text-emerald-600 bg-emerald-50 border-emerald-200',
    },
    {
      title: 'Outstanding Receivables',
      value: formatCurrencyINR(1240000),
      change: '3 overdue invoices',
      icon: Receipt,
      accent: 'text-rose-600 bg-rose-50 border-rose-200',
    },
  ];

  return (
    <div className="space-y-6 select-none">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-navy-900 flex items-center gap-2">
            <SunMedium className="h-7 w-7 text-solar-500" />
            Solar Operations Telemetry
          </h1>
          <p className="text-xs text-slate-500 mt-1">
            Active workspace: <span className="font-semibold text-navy-900">{organization?.name || 'Videep Solar Systems'}</span> • Signed in as <span className="font-semibold text-navy-900">{profile?.name || 'Admin'}</span> ({profile?.role})
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Activity className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
            Real-Time Cloud Sync
          </span>
        </div>
      </div>

      {/* KPI Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpis.map((kpi, idx) => {
          const Icon = kpi.icon;
          return (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-slate-200 bg-white shadow-sm hover:shadow-md transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-500">{kpi.title}</span>
                <div className={`p-2 rounded-xl border ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-navy-900 tracking-tight">{kpi.value}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-[11px] text-slate-500">
                <TrendingUp className="h-3.5 w-3.5 text-emerald-600" />
                <span className="font-medium text-emerald-700">{kpi.change}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Project Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm lg:col-span-2">
          <h2 className="text-sm font-bold text-navy-900 mb-3 flex items-center justify-between">
            <span>Recent Solar Projects in Execution</span>
            <span className="text-xs font-semibold text-solar-600 hover:text-solar-700 cursor-pointer flex items-center gap-0.5">
              View All <ArrowUpRight className="h-3 w-3" />
            </span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold uppercase text-[10px]">
                <tr>
                  <th className="py-2.5 px-3">Customer / Project</th>
                  <th className="py-2.5 px-3">Capacity</th>
                  <th className="py-2.5 px-3">System Type</th>
                  <th className="py-2.5 px-3">Stock Status</th>
                  <th className="py-2.5 px-3">Stage</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-semibold text-navy-900">Apex Textiles Mill</td>
                  <td className="py-3 px-3 text-solar-600 font-bold">50 kWp</td>
                  <td className="py-3 px-3 text-slate-600">On-Grid (3-Phase)</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Reserved (100%)
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                      Dispatched
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-semibold text-navy-900">Dr. Verma Residency</td>
                  <td className="py-3 px-3 text-solar-600 font-bold">10 kWp</td>
                  <td className="py-3 px-3 text-slate-600">Hybrid (1-Phase)</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Reserved (100%)
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      Confirmed
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-slate-50/70 transition-colors">
                  <td className="py-3 px-3 font-semibold text-navy-900">Kisan Cold Storage</td>
                  <td className="py-3 px-3 text-solar-600 font-bold">100 kWp</td>
                  <td className="py-3 px-3 text-slate-600">On-Grid (3-Phase)</td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      Backorder
                    </span>
                  </td>
                  <td className="py-3 px-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      In Progress
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Estimator */}
        <div className="p-6 rounded-2xl border border-slate-200 bg-white shadow-sm flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-bold text-navy-900 mb-1">Solar Sizing Quick Guide</h2>
            <p className="text-xs text-slate-500 mb-4">
              Standard engineering sizing references for residential & commercial sites.
            </p>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Generation Metric</span>
                <span className="font-bold text-navy-900 text-sm">~4 Units / Day per kWp</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Roof Space</span>
                <span className="font-bold text-navy-900 text-sm">~100 Sq. Ft. shadow-free / kWp</span>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                <span className="text-slate-500 block text-[10px] uppercase font-bold">Composite Tax Ratio</span>
                <span className="font-bold text-solar-600 text-sm">70% Goods (12%) / 30% Services (18%)</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-slate-100 flex items-center gap-1.5 text-[11px] text-slate-400">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            <span>Tenant isolation active for {organization?.name || 'Videep Solar'}</span>
          </div>
        </div>
      </div>
    </div>
  );
};
