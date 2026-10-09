import React from 'react';
import { 
  Users, 
  UserPlus, 
  Flame, 
  Calendar, 
  AlertTriangle, 
  Trophy, 
  XCircle, 
  Percent,
  Briefcase,
  ArrowUpRight,
  Clock
} from 'lucide-react';
import { CRMDashboardStats, Lead, FollowUp } from '@/types';

interface CRMDashboardViewProps {
  stats: CRMDashboardStats | null;
  recentLeads: Lead[];
  upcomingFollowUps: FollowUp[];
  onSelectLead: (lead: Lead) => void;
  onNavigateTab: (tab: 'leads' | 'followups' | 'customers' | 'opportunities') => void;
}

export const CRMDashboardView: React.FC<CRMDashboardViewProps> = ({
  stats,
  recentLeads,
  upcomingFollowUps,
  onSelectLead,
  onNavigateTab,
}) => {
  const cards = [
    {
      title: 'Total Leads',
      value: stats?.totalLeads ?? 0,
      icon: Users,
      color: 'text-blue-400',
      bg: 'bg-blue-500/10 border-blue-500/20',
      tab: 'leads' as const,
    },
    {
      title: 'New Leads',
      value: stats?.newLeads ?? 0,
      icon: UserPlus,
      color: 'text-cyan-400',
      bg: 'bg-cyan-500/10 border-cyan-500/20',
      tab: 'leads' as const,
    },
    {
      title: 'Hot Leads',
      value: stats?.hotLeads ?? 0,
      icon: Flame,
      color: 'text-red-400',
      bg: 'bg-red-500/10 border-red-500/20',
      tab: 'leads' as const,
    },
    {
      title: "Today's Follow-ups",
      value: stats?.followUpsToday ?? 0,
      icon: Calendar,
      color: 'text-purple-400',
      bg: 'bg-purple-500/10 border-purple-500/20',
      tab: 'followups' as const,
    },
    {
      title: 'Overdue Follow-ups',
      value: stats?.overdueFollowUps ?? 0,
      icon: AlertTriangle,
      color: 'text-amber-400',
      bg: 'bg-amber-500/10 border-amber-500/20',
      tab: 'followups' as const,
    },
    {
      title: 'Open Opportunities',
      value: stats?.openOpportunities ?? 0,
      icon: Briefcase,
      color: 'text-indigo-400',
      bg: 'bg-indigo-500/10 border-indigo-500/20',
      tab: 'opportunities' as const,
    },
    {
      title: 'Won Leads',
      value: stats?.wonLeads ?? 0,
      icon: Trophy,
      color: 'text-emerald-400',
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      tab: 'leads' as const,
    },
    {
      title: 'Lost Leads',
      value: stats?.lostLeads ?? 0,
      icon: XCircle,
      color: 'text-rose-400',
      bg: 'bg-rose-500/10 border-rose-500/20',
      tab: 'leads' as const,
    },
    {
      title: 'Conversion Rate',
      value: `${stats?.conversionRate ?? 0}%`,
      icon: Percent,
      color: 'text-solar-400 font-bold',
      bg: 'bg-solar-500/10 border-solar-500/30',
      tab: 'leads' as const,
    },
  ];

  return (
    <div className="space-y-6">
      {/* KPI Cards Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {cards.map((c, i) => {
          const Icon = c.icon;
          return (
            <div
              key={i}
              onClick={() => onNavigateTab(c.tab)}
              className={`p-4 rounded-xl border ${c.bg} backdrop-blur-md cursor-pointer hover:scale-[1.02] transition-all shadow-sm`}
            >
              <div className="flex items-center justify-between text-muted-foreground mb-2">
                <span className="text-xs font-semibold">{c.title}</span>
                <Icon className={`h-4 w-4 ${c.color}`} />
              </div>
              <div className="flex items-baseline justify-between">
                <span className={`text-2xl font-bold tracking-tight text-foreground ${c.color}`}>
                  {c.value}
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-muted-foreground/60" />
              </div>
            </div>
          );
        })}
      </div>

      {/* Two Columns: Recent Leads & Immediate Follow-ups */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Active Leads */}
        <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Users className="h-4 w-4 text-solar-500" />
              <span>Recent Leads Pipeline</span>
            </h3>
            <button
              onClick={() => onNavigateTab('leads')}
              className="text-xs text-solar-400 hover:underline font-medium"
            >
              View All Leads →
            </button>
          </div>

          <div className="divide-y divide-border/60">
            {recentLeads.slice(0, 5).map((lead) => (
              <div
                key={lead.id}
                onClick={() => onSelectLead(lead)}
                className="py-3 flex items-center justify-between gap-3 hover:bg-secondary/30 px-2 rounded-lg cursor-pointer transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-foreground">{lead.contactPerson}</span>
                    {lead.companyName && (
                      <span className="text-[11px] text-muted-foreground">({lead.companyName})</span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                    <span className="font-mono text-solar-400">{lead.leadNumber}</span>
                    <span>•</span>
                    <span>{lead.city}, {lead.state}</span>
                    <span>•</span>
                    <span className="text-slate-300">₹{lead.estimatedValue?.toLocaleString('en-IN') || 0}</span>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                    lead.temperature === 'HOT'
                      ? 'bg-red-500/10 text-red-400 border-red-500/30'
                      : lead.temperature === 'WARM'
                      ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                      : 'bg-slate-500/10 text-slate-400 border-slate-500/30'
                  }`}>
                    {lead.temperature}
                  </span>
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-foreground border border-border">
                    {lead.status}
                  </span>
                </div>
              </div>
            ))}

            {recentLeads.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No leads recorded yet. Click "New Solar Lead" to start your pipeline.
              </div>
            )}
          </div>
        </div>

        {/* Immediate Follow-ups Widget */}
        <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md p-5 shadow-sm space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
              <Clock className="h-4 w-4 text-purple-400" />
              <span>Pending & Upcoming Follow-ups</span>
            </h3>
            <button
              onClick={() => onNavigateTab('followups')}
              className="text-xs text-purple-400 hover:underline font-medium"
            >
              Open Follow-ups Hub →
            </button>
          </div>

          <div className="divide-y divide-border/60">
            {upcomingFollowUps.slice(0, 5).map((fu) => (
              <div
                key={fu.id}
                className="py-3 flex items-center justify-between gap-3 hover:bg-secondary/30 px-2 rounded-lg transition-colors"
              >
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-xs text-foreground">
                      {fu.leadName || 'Lead Contact'}
                    </span>
                    <span className="px-1.5 py-0.2 rounded text-[10px] bg-purple-500/15 text-purple-300 font-medium border border-purple-500/30">
                      {fu.type}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {fu.remarks || 'No notes specified'}
                  </div>
                </div>

                <div className="text-right">
                  <div className="text-[11px] font-medium text-foreground">
                    {new Date(fu.scheduledAt).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {new Date(fu.scheduledAt).toLocaleTimeString('en-IN', {
                      hour: '2-digit',
                      minute: '2-digit',
                    })}
                  </div>
                </div>
              </div>
            ))}

            {upcomingFollowUps.length === 0 && (
              <div className="py-8 text-center text-xs text-muted-foreground">
                No pending follow-ups right now.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
