import React from 'react';
import { 
  Zap, 
  Users, 
  Boxes, 
  Receipt, 
  ArrowUpRight, 
  TrendingUp, 
  Activity, 
  SunMedium 
} from 'lucide-react';
import { formatCurrencyINR, formatCapacityKw } from '@/lib/utils';

export const DashboardPage: React.FC = () => {
  const kpis = [
    {
      title: 'Solar Installed Capacity',
      value: formatCapacityKw(385.5),
      change: '+42.5 kW this month',
      icon: Zap,
      accent: 'text-amber-400',
    },
    {
      title: 'Active CRM Pipeline',
      value: '28 Leads',
      change: '12 site surveys pending',
      icon: Users,
      accent: 'text-blue-400',
    },
    {
      title: 'Inventory Valuation',
      value: formatCurrencyINR(4850000),
      change: '94% stock available',
      icon: Boxes,
      accent: 'text-emerald-400',
    },
    {
      title: 'Outstanding Receivables',
      value: formatCurrencyINR(1240000),
      change: '3 overdue invoices',
      icon: Receipt,
      accent: 'text-rose-400',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <SunMedium className="h-6 w-6 text-solar-500" />
            Solar Operations Dashboard
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Real-time telemetry across CRM, stock reservations, project dispatches, and GST billing.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-secondary text-foreground border border-border">
            <Activity className="h-3 w-3 text-emerald-400 animate-pulse" />
            Live Cloud Sync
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
              className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md shadow-lg hover:border-solar-500/30 transition-all"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-muted-foreground">{kpi.title}</span>
                <div className={`p-2 rounded-lg bg-secondary ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
              </div>
              <div className="mt-3">
                <span className="text-2xl font-bold text-white tracking-tight">{kpi.value}</span>
              </div>
              <div className="mt-2 flex items-center gap-1 text-[11px] text-muted-foreground">
                <TrendingUp className="h-3 w-3 text-emerald-400" />
                <span>{kpi.change}</span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Workflow Phase Cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md lg:col-span-2">
          <h2 className="text-sm font-semibold text-white mb-3 flex items-center justify-between">
            <span>Recent Solar Projects in Execution</span>
            <span className="text-xs font-normal text-solar-400 cursor-pointer hover:underline flex items-center gap-0.5">
              View All <ArrowUpRight className="h-3 w-3" />
            </span>
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="text-muted-foreground border-b border-border">
                <tr>
                  <th className="pb-2 font-medium">Customer / Project</th>
                  <th className="pb-2 font-medium">Capacity</th>
                  <th className="pb-2 font-medium">System</th>
                  <th className="pb-2 font-medium">Stock Status</th>
                  <th className="pb-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                <tr className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 font-medium text-foreground">Apex Textiles Mill</td>
                  <td className="py-3 text-amber-400 font-semibold">50 kWp</td>
                  <td className="py-3 text-muted-foreground">On-Grid (3-Phase)</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Reserved (100%)
                    </span>
                  </td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400">
                      Dispatched
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 font-medium text-foreground">Dr. Verma Residency</td>
                  <td className="py-3 text-amber-400 font-semibold">10 kWp</td>
                  <td className="py-3 text-muted-foreground">Hybrid (1-Phase)</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      Reserved (100%)
                    </span>
                  </td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400">
                      Order Confirmed
                    </span>
                  </td>
                </tr>
                <tr className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 font-medium text-foreground">Kisan Cold Storage</td>
                  <td className="py-3 text-amber-400 font-semibold">100 kWp</td>
                  <td className="py-3 text-muted-foreground">On-Grid (3-Phase)</td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-rose-500/10 text-rose-400 border border-rose-500/20">
                      Backorder (Inverters)
                    </span>
                  </td>
                  <td className="py-3">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-500/10 text-purple-400">
                      In Progress
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* Quick Solar Technical Calculator / Summary */}
        <div className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h2 className="text-sm font-semibold text-white mb-2">Solar Quick Estimator</h2>
            <p className="text-xs text-muted-foreground mb-4">
              Quick estimation formula based on rooftop units and sanctioned load.
            </p>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                <span className="text-muted-foreground block text-[10px]">1 kWp Generates Approx</span>
                <span className="font-semibold text-foreground text-sm">~4 Units / Day (120 Units/Mo)</span>
              </div>
              <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                <span className="text-muted-foreground block text-[10px]">Shadow-Free Area Required</span>
                <span className="font-semibold text-foreground text-sm">~100 Sq. Ft. per kWp</span>
              </div>
              <div className="p-3 rounded-lg bg-secondary/50 border border-border">
                <span className="text-muted-foreground block text-[10px]">GST Composite EPC Ratio</span>
                <span className="font-semibold text-solar-400 text-sm">70% Goods (12%) / 30% Service (18%)</span>
              </div>
            </div>
          </div>
          <div className="pt-4 border-t border-border/50 text-[11px] text-muted-foreground">
            SaaS Tenant isolation active for Videep Solar Systems.
          </div>
        </div>
      </div>
    </div>
  );
};
