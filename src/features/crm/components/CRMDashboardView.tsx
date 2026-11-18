import React, { useMemo } from 'react';
import { 
  Users, 
  UserPlus, 
  Phone, 
  Calendar, 
  AlertTriangle, 
  Trophy, 
  XCircle, 
  Percent, 
  Briefcase, 
  MapPin,
  TrendingUp,
  Clock,
  ArrowUpRight
} from 'lucide-react';
import { CRMDashboardStats, Lead, FollowUp, UserProfile, LeadStatus } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface CRMDashboardViewProps {
  stats: CRMDashboardStats | null;
  recentLeads: Lead[];
  upcomingFollowUps: FollowUp[];
  teamMembers?: UserProfile[];
  selectedLocation?: string;
  onSelectLead: (lead: Lead) => void;
  onNavigateTab: (tab: 'leads' | 'followups' | 'customers' | 'opportunities', statusFilter?: string) => void;
}

const CRM_STAGES: { status: LeadStatus; label: string; color: string; bg: string }[] = [
  { status: 'NEW', label: 'New', color: 'text-blue-700', bg: 'bg-blue-50 border-blue-200' },
  { status: 'ASSIGNED', label: 'Assigned', color: 'text-slate-700', bg: 'bg-slate-100 border-slate-200' },
  { status: 'CONTACTED', label: 'Contacted', color: 'text-sky-700', bg: 'bg-sky-50 border-sky-200' },
  { status: 'FOLLOW_UP', label: 'Follow-up', color: 'text-purple-700', bg: 'bg-purple-50 border-purple-200' },
  { status: 'QUALIFIED', label: 'Qualified', color: 'text-amber-700', bg: 'bg-amber-50 border-amber-200' },
  { status: 'OPPORTUNITY', label: 'Opportunity', color: 'text-indigo-700', bg: 'bg-indigo-50 border-indigo-200' },
  { status: 'WON', label: 'Won', color: 'text-emerald-700', bg: 'bg-emerald-50 border-emerald-200' },
  { status: 'LOST', label: 'Lost', color: 'text-rose-700', bg: 'bg-rose-50 border-rose-200' },
];

export const CRMDashboardView: React.FC<CRMDashboardViewProps> = ({
  stats,
  recentLeads,
  upcomingFollowUps,
  teamMembers = [],
  selectedLocation = 'ALL',
  onSelectLead,
  onNavigateTab,
}) => {
  // Compute Real Telemetry from active location-scoped leads
  const totalLeads = recentLeads.length;
  const newLeads = recentLeads.filter(l => l.status === 'NEW').length;
  const contactedLeads = recentLeads.filter(l => l.status === 'CONTACTED').length;
  const followUpLeads = recentLeads.filter(l => l.status === 'FOLLOW_UP').length;
  const qualifiedLeads = recentLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
  const wonLeads = recentLeads.filter(l => l.status === 'WON').length;
  const lostLeads = recentLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
  const conversionRate = totalLeads > 0 
    ? `${((wonLeads / totalLeads) * 100).toFixed(1)}%` 
    : '0.0%';

  const totalPipelineValue = useMemo(() => {
    return recentLeads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
  }, [recentLeads]);

  // Stage breakdown
  const stageBreakdown = useMemo(() => {
    return CRM_STAGES.map((s) => {
      const stageItems = recentLeads.filter(l => l.status === s.status);
      const count = stageItems.length;
      const value = stageItems.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
      return {
        ...s,
        count,
        value,
      };
    });
  }, [recentLeads]);

  // Sales team performance for current location
  const salesPerformance = useMemo(() => {
    const map = new Map<string, {
      name: string;
      assigned: number;
      contacted: number;
      won: number;
      value: number;
    }>();

    teamMembers.forEach((m) => {
      map.set(m.uid, {
        name: m.name || m.displayName || 'Representative',
        assigned: 0,
        contacted: 0,
        won: 0,
        value: 0,
      });
    });

    recentLeads.forEach((l) => {
      const key = l.assignedTo || 'unassigned';
      const name = l.assignedToName || l.salesExecutiveName || 'Unassigned';
      if (!map.has(key)) {
        map.set(key, { name, assigned: 0, contacted: 0, won: 0, value: 0 });
      }
      const item = map.get(key)!;
      item.assigned += 1;
      if (l.status === 'CONTACTED' || l.lastContactedDate) item.contacted += 1;
      if (l.status === 'WON') {
        item.won += 1;
        item.value += Number(l.estimatedValue) || 0;
      }
    });

    return Array.from(map.values()).filter(r => r.assigned > 0 || r.name !== 'Unassigned');
  }, [recentLeads, teamMembers]);

  // Top 9 KPI Cards as specified in Section 5
  const kpiCards = [
    {
      title: 'Total Leads',
      value: totalLeads,
      icon: Users,
      iconColor: 'text-blue-600',
      valueColor: 'text-slate-900',
      bg: 'bg-blue-50/60 border-blue-200/80',
      tab: 'leads' as const,
      status: 'ALL',
    },
    {
      title: 'New Leads',
      value: newLeads,
      icon: UserPlus,
      iconColor: 'text-sky-600',
      valueColor: 'text-slate-900',
      bg: 'bg-sky-50/60 border-sky-200/80',
      tab: 'leads' as const,
      status: 'NEW',
    },
    {
      title: 'Contacted',
      value: contactedLeads,
      icon: Phone,
      iconColor: 'text-cyan-600',
      valueColor: 'text-slate-900',
      bg: 'bg-cyan-50/60 border-cyan-200/80',
      tab: 'leads' as const,
      status: 'CONTACTED',
    },
    {
      title: 'Follow-up',
      value: followUpLeads,
      icon: Calendar,
      iconColor: 'text-purple-600',
      valueColor: 'text-purple-700',
      bg: 'bg-purple-50/60 border-purple-200/80',
      tab: 'leads' as const,
      status: 'FOLLOW_UP',
    },
    {
      title: 'Qualified',
      value: qualifiedLeads,
      icon: Briefcase,
      iconColor: 'text-amber-600',
      valueColor: 'text-amber-700',
      bg: 'bg-amber-50/60 border-amber-200/80',
      tab: 'leads' as const,
      status: 'QUALIFIED',
    },
    {
      title: 'Won Leads',
      value: wonLeads,
      icon: Trophy,
      iconColor: 'text-emerald-600',
      valueColor: 'text-emerald-700',
      bg: 'bg-emerald-50/60 border-emerald-200/80',
      tab: 'leads' as const,
      status: 'WON',
    },
    {
      title: 'Lost Leads',
      value: lostLeads,
      icon: XCircle,
      iconColor: 'text-rose-600',
      valueColor: 'text-rose-700',
      bg: 'bg-rose-50/60 border-rose-200/80',
      tab: 'leads' as const,
      status: 'LOST',
    },
    {
      title: 'Conversion Rate',
      value: conversionRate,
      icon: Percent,
      iconColor: 'text-indigo-600',
      valueColor: 'text-indigo-700',
      bg: 'bg-indigo-50/60 border-indigo-200/80',
      tab: 'leads' as const,
    },
    {
      title: 'Estimated Pipeline Value',
      value: formatCurrencyINR(totalPipelineValue),
      icon: TrendingUp,
      iconColor: 'text-amber-600',
      valueColor: 'text-slate-900',
      bg: 'bg-amber-50/70 border-amber-300/80',
      tab: 'leads' as const,
    },
  ];

  return (
    <div className="space-y-4">
      {/* Location Scope Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-white border border-slate-200/90 rounded-xl shadow-2xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-amber-500/10 text-amber-600 flex items-center justify-center shrink-0">
            <MapPin className="h-4 w-4 stroke-[2.5]" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-900">
                {selectedLocation === 'ALL' ? 'Global CRM Pipeline (All Locations)' : `Location Scope: ${selectedLocation}`}
              </span>
              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                {totalLeads} {totalLeads === 1 ? 'Lead' : 'Leads'}
              </span>
            </div>
            <p className="text-[11px] text-slate-500">
              {selectedLocation === 'ALL' 
                ? 'Displaying all authorized leads and activities across all territories.' 
                : `All dashboard KPIs, stage counts, and pipeline values are scoped strictly to ${selectedLocation}.`}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 text-xs font-semibold text-slate-600">
          <span className="flex items-center gap-1">
            <Clock className="h-3.5 w-3.5 text-purple-600" />
            <span>Follow-ups: {upcomingFollowUps.length}</span>
          </span>
          {stats?.overdueFollowUps !== undefined && stats.overdueFollowUps > 0 && (
            <span className="flex items-center gap-1 text-rose-600 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
              <AlertTriangle className="h-3 w-3" />
              <span>{stats.overdueFollowUps} Overdue</span>
            </span>
          )}
        </div>
      </div>

      {/* Row of 9 Primary CRM KPI Telemetry Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 xl:grid-cols-9 gap-2.5">
        {kpiCards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={i}
              onClick={() => onNavigateTab(c.tab, (c as any).status)}
              className={`p-3 rounded-xl border ${c.bg} cursor-pointer hover:shadow-xs transition-all flex flex-col justify-between`}
            >
              <div className="flex items-center justify-between text-slate-600 mb-1.5">
                <span className="text-[11px] font-semibold text-slate-700 truncate">{c.title}</span>
                <Icon className={`h-3.5 w-3.5 ${c.iconColor} shrink-0`} />
              </div>
              <div className="flex items-baseline justify-between mt-0.5">
                <span className={`text-xl font-bold font-mono tracking-tight ${c.valueColor} truncate`}>
                  {c.value}
                </span>
                <ArrowUpRight className="h-3 w-3 text-slate-400 shrink-0 ml-1" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Lead Pipeline Stages Distribution */}
      <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
        <div className="flex items-center justify-between border-b border-slate-100 pb-2">
          <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-amber-500" />
            <span>Pipeline Distribution by Stage ({selectedLocation === 'ALL' ? 'All Locations' : selectedLocation})</span>
          </h3>
          <span className="text-xs font-semibold text-slate-600 font-mono">
            Total Pipeline: {formatCurrencyINR(totalPipelineValue)}
          </span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2 text-xs">
          {stageBreakdown.map((s) => (
            <div 
              key={s.status} 
              onClick={() => onNavigateTab('leads', s.status)}
              className={`p-2.5 rounded-lg border ${s.bg} cursor-pointer hover:shadow-2xs transition-all flex flex-col justify-between`}
            >
              <span className="text-[11px] font-semibold text-slate-600">{s.label}</span>
              <div className="my-1">
                <span className={`text-lg font-bold font-mono ${s.color}`}>
                  {s.count}
                </span>
              </div>
              <span className="text-[10px] text-slate-500 font-medium truncate">
                {formatCurrencyINR(s.value)}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Two Columns: Recent Leads Pipeline & Pending Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Left Column: Recent Leads Pipeline */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Users className="h-4 w-4 text-amber-500" />
              <span>Recent Leads Pipeline ({recentLeads.length})</span>
            </h3>
            <button
              onClick={() => onNavigateTab('leads')}
              className="text-xs font-bold text-amber-600 hover:text-amber-700 transition-colors cursor-pointer"
            >
              View All Leads →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {recentLeads.slice(0, 6).map((lead) => (
              <div
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-lg cursor-pointer transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 truncate">
                    <span className="font-bold text-xs text-slate-900">{getCanonicalCustomerName(lead)}</span>
                    {lead.companyName && lead.companyName !== getCanonicalCustomerName(lead) && (
                      <span className="text-[11px] text-slate-500 truncate">({lead.companyName})</span>
                    )}
                  </div>
                  <div className="text-[11px] text-slate-500 flex items-center gap-1.5 mt-0.5 truncate">
                    <span className="font-mono text-amber-600 font-bold">{lead.leadNumber}</span>
                    <span>•</span>
                    <span>{lead.city}, {lead.state}</span>
                    <span>•</span>
                    <span className="font-semibold text-slate-700">{formatCurrencyINR(lead.estimatedValue || 0)}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${
                    lead.temperature === 'HOT'
                      ? 'border-rose-300 text-rose-600 bg-rose-50/50'
                      : lead.temperature === 'WARM'
                      ? 'border-amber-300 text-amber-600 bg-amber-50/50'
                      : 'border-sky-300 text-sky-600 bg-sky-50/50'
                  }`}>
                    {lead.temperature}
                  </span>
                  <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-50 text-slate-700 border border-slate-200">
                    {lead.status}
                  </span>
                </div>
              </div>
            ))}

            {recentLeads.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400">
                No leads recorded for {selectedLocation === 'ALL' ? 'the selected criteria' : selectedLocation}.
              </div>
            )}
          </div>
        </div>

        {/* Right Column: Pending & Upcoming Follow-ups */}
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-purple-600" />
              <span>Pending & Upcoming Follow-ups ({upcomingFollowUps.length})</span>
            </h3>
            <button
              onClick={() => onNavigateTab('followups')}
              className="text-xs font-bold text-purple-600 hover:text-purple-700 transition-colors cursor-pointer"
            >
              Open Follow-ups →
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {upcomingFollowUps.slice(0, 6).map((fu) => (
              <div
                key={fu.id}
                className="py-2.5 flex items-center justify-between gap-3 hover:bg-slate-50/70 px-2 rounded-lg transition-colors"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-xs text-slate-900">{fu.leadName || 'Customer'}</span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
                      {fu.type}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                    {fu.remarks || fu.outcome || 'Scheduled consultation'}
                  </p>
                </div>
                <div className="text-right shrink-0">
                  <div className="text-[11px] font-semibold text-slate-700">
                    {fu.scheduledAt ? new Date(fu.scheduledAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) : '-'}
                  </div>
                  <span className="text-[10px] text-slate-500">{fu.assignedToName || 'Representative'}</span>
                </div>
              </div>
            ))}

            {upcomingFollowUps.length === 0 && (
              <div className="py-12 text-center text-xs text-slate-400 font-normal">
                No pending follow-ups for {selectedLocation === 'ALL' ? 'the selected criteria' : selectedLocation}.
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Sales Team Performance for Location */}
      {salesPerformance.length > 0 && (
        <div className="rounded-xl border border-slate-200/90 bg-white p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between border-b border-slate-100 pb-2">
            <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
              <Trophy className="h-4 w-4 text-amber-500" />
              <span>Sales Performance in {selectedLocation === 'ALL' ? 'All Territories' : selectedLocation}</span>
            </h3>
            <span className="text-xs text-slate-500">
              {salesPerformance.length} Active Representatives
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-semibold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3">Sales Person</th>
                  <th className="py-2 px-3">Leads Assigned</th>
                  <th className="py-2 px-3">Contacted</th>
                  <th className="py-2 px-3">Deals Won</th>
                  <th className="py-2 px-3">Closed Value (₹)</th>
                  <th className="py-2 px-3">Conversion Rate</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {salesPerformance.map((sp, idx) => {
                  const rate = sp.assigned > 0 ? `${((sp.won / sp.assigned) * 100).toFixed(1)}%` : '0.0%';
                  return (
                    <tr key={idx} className="hover:bg-slate-50/60">
                      <td className="py-2 px-3 font-bold text-slate-900">{sp.name}</td>
                      <td className="py-2 px-3 font-mono">{sp.assigned}</td>
                      <td className="py-2 px-3 font-mono">{sp.contacted}</td>
                      <td className="py-2 px-3 font-mono font-bold text-emerald-600">{sp.won}</td>
                      <td className="py-2 px-3 font-mono font-semibold text-slate-800">{formatCurrencyINR(sp.value)}</td>
                      <td className="py-2 px-3 font-mono font-bold text-amber-600">{rate}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
