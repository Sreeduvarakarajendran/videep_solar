import React, { useState, useEffect, useMemo } from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { crmService } from '@/services/crmService';
import { 
  Lead, 
  FollowUp, 
  Customer, 
  Opportunity, 
  CRMDashboardStats, 
  UserProfile, 
  LeadStatus, 
  LeadTemperature 
} from '@/types';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Phone, 
  ChevronRight, 
  ChevronLeft,
  Flame, 
  IndianRupee, 
  RefreshCw, 
  ArrowUpDown, 
  Briefcase, 
  Building2, 
  Clock,
  FileSpreadsheet,
  History
} from 'lucide-react';

import { CRMDashboardView } from './components/CRMDashboardView';
import { FollowUpsView } from './components/FollowUpsView';
import { CustomersView } from './components/CustomersView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { LeadFormModal } from './components/LeadFormModal';
import { LeadDetailModal } from './components/LeadDetailModal';
import { FollowUpModal } from './components/FollowUpModal';
import { StatusTransitionModal } from './components/StatusTransitionModal';
import { LeadImportModal } from './components/LeadImportModal';
import { ImportHistoryModal } from './components/ImportHistoryModal';
import { LeadCompletionModal } from './components/LeadCompletionModal';

export type CRMTab = 'dashboard' | 'leads' | 'followups' | 'customers' | 'opportunities';

export const CRMHubPage: React.FC = () => {
  const { profile, hasPermission } = useAuthStore();
  const organizationId = profile?.organizationId || 'org_videep_solar_main';
  const currentUser = {
    uid: profile?.uid || 'usr_admin',
    name: profile?.name || profile?.displayName || 'User',
  };

  // Active Hub Tab
  const [activeTab, setActiveTab] = useState<CRMTab>('leads');

  // Domain Data States
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [dashboardStats, setDashboardStats] = useState<CRMDashboardStats | null>(null);
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Leads Filter, Sort & Search States
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [tempFilter, setTempFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<string>('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'estimatedValue' | 'nextFollowUpDate'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;

  // Modal Open States
  const [isLeadFormOpen, setIsLeadFormOpen] = useState(false);
  const [editingLead, setEditingLead] = useState<Lead | null>(null);

  const [selectedLeadForDetail, setSelectedLeadForDetail] = useState<Lead | null>(null);

  const [followUpTargetLead, setFollowUpTargetLead] = useState<Lead | null>(null);

  const [statusTransitionTarget, setStatusTransitionTarget] = useState<{
    lead: Lead;
    targetStatus: LeadStatus;
  } | null>(null);

  const [isImportModalOpen, setIsImportModalOpen] = useState(false);
  const [isImportHistoryOpen, setIsImportHistoryOpen] = useState(false);
  const [completingLead, setCompletingLead] = useState<Lead | null>(null);

  // Permission helpers
  const isAdminOrManager = profile?.role === 'ADMIN' || profile?.role === 'MANAGER' || hasPermission('CRM_CREATE');

  // Load All CRM Records
  const loadCRMData = async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const [leadsData, fuData, custData, oppData, statsData, membersData] = await Promise.all([
        crmService.getLeads(organizationId),
        crmService.getFollowUps(organizationId),
        crmService.getCustomers(organizationId),
        crmService.getOpportunities(organizationId),
        crmService.getCRMDashboardStats(organizationId),
        authService.getOrganizationUsers(organizationId),
      ]);

      setLeads(leadsData);
      setFollowUps(fuData);
      setCustomers(custData);
      setOpportunities(oppData);
      setDashboardStats(statsData);
      setTeamMembers(membersData);
    } catch (err) {
      console.error('Error loading CRM data from Firestore:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCRMData();
  }, [organizationId]);

  // Filtered & Sorted Leads
  const processedLeads = useMemo(() => {
    let result = [...leads];

    // Search query
    if (searchTerm.trim()) {
      const q = searchTerm.toLowerCase();
      result = result.filter(l => 
        l.contactPerson.toLowerCase().includes(q) ||
        (l.companyName?.toLowerCase() || '').includes(q) ||
        l.leadNumber.toLowerCase().includes(q) ||
        l.phone.includes(q) ||
        l.city.toLowerCase().includes(q) ||
        (l.discomDetails?.discomConsumerNumber || '').includes(q)
      );
    }

    // Status filter
    if (statusFilter !== 'ALL') {
      result = result.filter(l => l.status === statusFilter);
    }

    // Temperature filter
    if (tempFilter !== 'ALL') {
      result = result.filter(l => l.temperature === tempFilter);
    }

    // Priority filter
    if (priorityFilter !== 'ALL') {
      result = result.filter(l => l.priority === priorityFilter);
    }

    // Assignee filter
    if (assigneeFilter !== 'ALL') {
      result = result.filter(l => l.assignedTo === assigneeFilter);
    }

    // Sorting
    result.sort((a, b) => {
      let valA: any = a[sortBy];
      let valB: any = b[sortBy];

      if (sortBy === 'estimatedValue') {
        valA = Number(valA || 0);
        valB = Number(valB || 0);
      } else {
        valA = new Date(valA || 0).getTime();
        valB = new Date(valB || 0).getTime();
      }

      if (sortOrder === 'asc') {
        return valA > valB ? 1 : -1;
      } else {
        return valA < valB ? 1 : -1;
      }
    });

    return result;
  }, [leads, searchTerm, statusFilter, tempFilter, priorityFilter, assigneeFilter, sortBy, sortOrder]);

  // Pagination
  const totalPages = Math.ceil(processedLeads.length / itemsPerPage) || 1;
  const paginatedLeads = useMemo(() => {
    const startIndex = (currentPage - 1) * itemsPerPage;
    return processedLeads.slice(startIndex, startIndex + itemsPerPage);
  }, [processedLeads, currentPage, itemsPerPage]);

  const handleLeadSaved = (savedLead: Lead) => {
    setLeads(prev => {
      const idx = prev.findIndex(l => l.id === savedLead.id);
      if (idx >= 0) {
        const next = [...prev];
        next[idx] = savedLead;
        return next;
      }
      return [savedLead, ...prev];
    });

    // Refresh stats in background
    crmService.getCRMDashboardStats(organizationId).then(setDashboardStats);
  };

  const handleSelectLeadById = (leadId: string) => {
    const found = leads.find(l => l.id === leadId);
    if (found) {
      setSelectedLeadForDetail(found);
      setActiveTab('leads');
    }
  };

  const getTemperatureBadge = (temp: LeadTemperature) => {
    switch (temp) {
      case 'HOT':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'WARM':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'COLD':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case 'NEW':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'ASSIGNED':
        return 'bg-indigo-500/10 text-indigo-400 border-indigo-500/30';
      case 'CONTACTED':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/30';
      case 'FOLLOW_UP':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'QUALIFIED':
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30';
      case 'OPPORTUNITY':
      case 'WON':
        return 'bg-solar-500/15 text-solar-400 border-solar-500/40 font-bold';
      case 'LOST':
        return 'bg-red-500/10 text-red-400 border-red-500/30';
      case 'CLOSED':
        return 'bg-slate-500/10 text-slate-400 border-slate-500/30';
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header & New Lead CTA */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="h-6 w-6 text-solar-500" />
            CRM & Pipeline Hub
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Enterprise lead lifecycle, follow-up scheduler, customer profiles, and opportunity conversion.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            onClick={loadCRMData}
            className="p-2 rounded-lg bg-secondary text-muted-foreground hover:text-foreground border border-border transition-colors"
            title="Refresh CRM Data"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
          </button>

          {isAdminOrManager && (
            <>
              <button
                onClick={() => setIsImportModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-all cursor-pointer"
                title="Admin Excel/CSV Lead Upload & Auto-Assignment"
              >
                <FileSpreadsheet className="h-4 w-4" />
                <span>Import Leads</span>
              </button>

              <button
                onClick={() => setIsImportHistoryOpen(true)}
                className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-navy-800 hover:bg-navy-700 text-muted-foreground hover:text-white font-medium text-xs border border-border transition-all cursor-pointer"
                title="View Import Batch History & Error Logs"
              >
                <History className="h-4 w-4" />
                <span>Import History</span>
              </button>
            </>
          )}

          <button
            onClick={() => {
              setEditingLead(null);
              setIsLeadFormOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md shadow-solar-500/20 transition-all cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>New Solar Lead</span>
          </button>
        </div>
      </div>

      {/* Primary Tab Navigation */}
      <div className="flex items-center gap-1 p-1 bg-navy-900 border border-border/80 rounded-xl overflow-x-auto shadow-sm">
        <button
          onClick={() => setActiveTab('dashboard')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'dashboard'
              ? 'bg-solar-500 text-navy-950 font-bold shadow-sm'
              : 'text-muted-foreground hover:text-white hover:bg-secondary/40'
          }`}
        >
          <span>Dashboard & Telemetry</span>
        </button>

        <button
          onClick={() => setActiveTab('leads')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'leads'
              ? 'bg-solar-500 text-navy-950 font-bold shadow-sm'
              : 'text-muted-foreground hover:text-white hover:bg-secondary/40'
          }`}
        >
          <span>Leads Management</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-navy-950/40 text-foreground">
            {leads.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('followups')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'followups'
              ? 'bg-solar-500 text-navy-950 font-bold shadow-sm'
              : 'text-muted-foreground hover:text-white hover:bg-secondary/40'
          }`}
        >
          <Clock className="h-3.5 w-3.5" />
          <span>Follow-ups Hub</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-navy-950/40 text-foreground">
            {followUps.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('customers')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'customers'
              ? 'bg-solar-500 text-navy-950 font-bold shadow-sm'
              : 'text-muted-foreground hover:text-white hover:bg-secondary/40'
          }`}
        >
          <Building2 className="h-3.5 w-3.5" />
          <span>Customer Profiles</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-navy-950/40 text-foreground">
            {customers.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('opportunities')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-semibold transition-all whitespace-nowrap ${
            activeTab === 'opportunities'
              ? 'bg-solar-500 text-navy-950 font-bold shadow-sm'
              : 'text-muted-foreground hover:text-white hover:bg-secondary/40'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5" />
          <span>Opportunities</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-navy-950/40 text-foreground">
            {opportunities.length}
          </span>
        </button>
      </div>

      {/* Tab Views */}
      {activeTab === 'dashboard' && (
        <CRMDashboardView
          stats={dashboardStats}
          recentLeads={leads}
          upcomingFollowUps={followUps.filter(f => f.status === 'SCHEDULED')}
          onSelectLead={(l) => setSelectedLeadForDetail(l)}
          onNavigateTab={(t) => setActiveTab(t)}
        />
      )}

      {activeTab === 'leads' && (
        <div className="space-y-4">
          {/* Filter, Search & Sort Bar */}
          <div className="p-3 rounded-xl border border-border bg-card/60 backdrop-blur-md space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              {/* Search */}
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
                <input
                  type="text"
                  value={searchTerm}
                  onChange={(e) => {
                    setSearchTerm(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search leads by name, phone, company, city, DISCOM consumer no..."
                  className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                />
              </div>

              {/* Sort selector */}
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-muted-foreground">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-2.5 py-1.5 rounded-md bg-secondary text-xs text-foreground border border-border focus:outline-none"
                >
                  <option value="createdAt">Created Date</option>
                  <option value="estimatedValue">Deal Value</option>
                  <option value="nextFollowUpDate">Next Follow-up</option>
                </select>
                <button
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="p-1.5 rounded-md bg-secondary text-muted-foreground hover:text-foreground border border-border"
                  title="Toggle Asc/Desc"
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-border/40 text-xs">
              <span className="text-[11px] font-semibold text-muted-foreground flex items-center gap-1">
                <Filter className="h-3 w-3" /> Filters:
              </span>

              {/* Status */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-secondary/80 text-[11px] text-foreground border border-border focus:outline-none"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">NEW</option>
                <option value="ASSIGNED">ASSIGNED</option>
                <option value="CONTACTED">CONTACTED</option>
                <option value="FOLLOW_UP">FOLLOW_UP</option>
                <option value="QUALIFIED">QUALIFIED</option>
                <option value="OPPORTUNITY">OPPORTUNITY</option>
                <option value="WON">WON</option>
                <option value="LOST">LOST</option>
                <option value="CLOSED">CLOSED</option>
              </select>

              {/* Temperature */}
              <select
                value={tempFilter}
                onChange={(e) => {
                  setTempFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-secondary/80 text-[11px] text-foreground border border-border focus:outline-none"
              >
                <option value="ALL">All Temperatures</option>
                <option value="HOT">HOT 🔥</option>
                <option value="WARM">WARM ☀️</option>
                <option value="COLD">COLD ❄️</option>
              </select>

              {/* Priority */}
              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-secondary/80 text-[11px] text-foreground border border-border focus:outline-none"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              {/* Assignee */}
              <select
                value={assigneeFilter}
                onChange={(e) => {
                  setAssigneeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="px-2 py-1 rounded bg-secondary/80 text-[11px] text-foreground border border-border focus:outline-none"
              >
                <option value="ALL">All Salespeople</option>
                {teamMembers.map(u => (
                  <option key={u.uid} value={u.uid}>
                    {u.name || u.displayName}
                  </option>
                ))}
              </select>

              {(statusFilter !== 'ALL' || tempFilter !== 'ALL' || priorityFilter !== 'ALL' || assigneeFilter !== 'ALL' || searchTerm) && (
                <button
                  onClick={() => {
                    setStatusFilter('ALL');
                    setTempFilter('ALL');
                    setPriorityFilter('ALL');
                    setAssigneeFilter('ALL');
                    setSearchTerm('');
                    setCurrentPage(1);
                  }}
                  className="text-[11px] text-solar-400 hover:underline ml-auto"
                >
                  Reset Filters
                </button>
              )}
            </div>
          </div>

          {/* Leads Table */}
          <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                  <tr>
                    <th className="py-3 px-4 font-medium">Lead ID</th>
                    <th className="py-3 px-4 font-medium">Customer / Company</th>
                    <th className="py-3 px-4 font-medium">Location</th>
                    <th className="py-3 px-4 font-medium">Product / Requirement</th>
                    <th className="py-3 px-4 font-medium">Estimated Value</th>
                    <th className="py-3 px-4 font-medium">Assigned To</th>
                    <th className="py-3 px-4 font-medium">Temp & Priority</th>
                    <th className="py-3 px-4 font-medium">Status</th>
                    <th className="py-3 px-4 font-medium text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/50">
                  {paginatedLeads.map((lead) => (
                    <tr
                      key={lead.id}
                      onClick={() => setSelectedLeadForDetail(lead)}
                      className="hover:bg-secondary/30 transition-colors cursor-pointer group"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-solar-400">
                        {lead.leadNumber}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-foreground group-hover:text-solar-400 transition-colors">
                          {lead.contactPerson}
                        </div>
                        {lead.companyName && (
                          <div className="text-[11px] text-muted-foreground">{lead.companyName}</div>
                        )}
                        <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                          <Phone className="h-3 w-3 text-solar-400" />
                          <span>{lead.phone}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="text-foreground">{lead.city}, {lead.state}</div>
                        <div className="text-[10px] text-muted-foreground font-mono">{lead.pincode}</div>
                      </td>

                      <td className="py-3 px-4 max-w-xs">
                        <div className="font-medium text-foreground truncate">{lead.productInterest}</div>
                        {lead.requirement && (
                          <div className="text-[11px] text-muted-foreground truncate">{lead.requirement}</div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-bold text-solar-400 flex items-center gap-0.5">
                          <IndianRupee className="h-3 w-3" />
                          <span>{lead.estimatedValue ? lead.estimatedValue.toLocaleString('en-IN') : '0'}</span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="text-foreground">
                          {lead.assignedToName || <span className="text-muted-foreground italic">Unassigned</span>}
                        </span>
                      </td>

                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex items-center gap-0.5 ${getTemperatureBadge(lead.temperature)}`}>
                            <Flame className="h-3 w-3" />
                            <span>{lead.temperature}</span>
                          </span>
                          <span className="px-1.5 py-0.5 rounded text-[10px] bg-secondary text-muted-foreground">
                            {lead.priority}
                          </span>
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(lead.status)}`}>
                          {lead.status}
                        </span>
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setCompletingLead(lead);
                            }}
                            className="px-2 py-1 rounded bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 text-[11px] font-medium border border-amber-500/30 transition-colors"
                            title="Complete or Edit Lead Details"
                          >
                            Edit
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setFollowUpTargetLead(lead);
                            }}
                            className="px-2 py-1 rounded bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 text-[11px] font-medium border border-purple-500/30 transition-colors"
                            title="Schedule Follow-up"
                          >
                            Follow-up
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedLeadForDetail(lead);
                            }}
                            className="px-2.5 py-1 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-navy-950 font-medium text-xs inline-flex items-center gap-1 transition-all"
                          >
                            <span>View</span>
                            <ChevronRight className="h-3 w-3" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}

                  {paginatedLeads.length === 0 && (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-muted-foreground">
                        No leads found matching current criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Bar */}
            {totalPages > 1 && (
              <div className="px-4 py-3 bg-secondary/30 border-t border-border flex items-center justify-between text-xs">
                <span className="text-muted-foreground">
                  Showing {(currentPage - 1) * itemsPerPage + 1} to{' '}
                  {Math.min(currentPage * itemsPerPage, processedLeads.length)} of {processedLeads.length} leads
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-medium text-foreground">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1 rounded bg-secondary text-muted-foreground hover:text-foreground disabled:opacity-40"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'followups' && (
        <FollowUpsView
          followUps={followUps}
          onRefresh={loadCRMData}
          currentUser={currentUser}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {activeTab === 'customers' && (
        <CustomersView
          customers={customers}
          onRefresh={loadCRMData}
          organizationId={organizationId}
          currentUser={currentUser}
          teamMembers={teamMembers}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {activeTab === 'opportunities' && (
        <OpportunitiesView
          opportunities={opportunities}
          onRefresh={loadCRMData}
          currentUser={currentUser}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {/* MODALS */}
      {/* 1. Lead Form Modal (Create / Edit) */}
      {isLeadFormOpen && (
        <LeadFormModal
          isOpen={true}
          onClose={() => {
            setIsLeadFormOpen(false);
            setEditingLead(null);
          }}
          onSuccess={(lead) => {
            handleLeadSaved(lead);
            setIsLeadFormOpen(false);
            setEditingLead(null);
          }}
          organizationId={organizationId}
          currentUser={currentUser}
          teamMembers={teamMembers}
          initialData={editingLead}
        />
      )}

      {/* 2. Lead Detail Modal */}
      {selectedLeadForDetail && (
        <LeadDetailModal
          isOpen={true}
          onClose={() => setSelectedLeadForDetail(null)}
          lead={selectedLeadForDetail}
          onLeadUpdated={(updated) => {
            handleLeadSaved(updated);
            setSelectedLeadForDetail(updated);
          }}
          onEditClick={(lead) => {
            setSelectedLeadForDetail(null);
            setEditingLead(lead);
            setIsLeadFormOpen(true);
          }}
          onScheduleFollowUp={(lead) => {
            setFollowUpTargetLead(lead);
          }}
          onStatusChangeRequest={(lead, st) => {
            setStatusTransitionTarget({ lead, targetStatus: st });
          }}
          teamMembers={teamMembers}
          currentUser={currentUser}
        />
      )}

      {/* 3. Follow Up Scheduler Modal */}
      {followUpTargetLead && (
        <FollowUpModal
          isOpen={true}
          onClose={() => setFollowUpTargetLead(null)}
          onSuccess={() => {
            loadCRMData();
            setFollowUpTargetLead(null);
          }}
          organizationId={organizationId}
          currentUser={currentUser}
          lead={followUpTargetLead}
          teamMembers={teamMembers}
        />
      )}

      {/* 4. Status Transition Modal (Handles Won/Lost/Closed logic) */}
      {statusTransitionTarget && (
        <StatusTransitionModal
          isOpen={true}
          onClose={() => setStatusTransitionTarget(null)}
          onSuccess={(updated) => {
            handleLeadSaved(updated);
            if (selectedLeadForDetail?.id === updated.id) {
              setSelectedLeadForDetail(updated);
            }
            setStatusTransitionTarget(null);
          }}
          lead={statusTransitionTarget.lead}
          targetStatus={statusTransitionTarget.targetStatus}
          currentUser={currentUser}
        />
      )}

      {/* 5. Admin Excel / CSV Lead Import Modal */}
      {isImportModalOpen && (
        <LeadImportModal
          isOpen={isImportModalOpen}
          onClose={() => setIsImportModalOpen(false)}
          organizationId={organizationId}
          currentUser={{
            uid: currentUser.uid,
            name: currentUser.name,
            role: profile?.role || 'ADMIN',
          }}
          onSuccess={() => {
            loadCRMData();
            setIsImportModalOpen(false);
          }}
          onImportComplete={() => {
            loadCRMData();
            setIsImportModalOpen(false);
          }}
        />
      )}

      {/* 6. Admin Import History & Row-Level Error Logs Modal */}
      {isImportHistoryOpen && (
        <ImportHistoryModal
          isOpen={isImportHistoryOpen}
          onClose={() => setIsImportHistoryOpen(false)}
          organizationId={organizationId}
        />
      )}

      {/* 7. Salesperson Lead Completion & Detailed Edit Modal */}
      {completingLead && (
        <LeadCompletionModal
          isOpen={true}
          onClose={() => setCompletingLead(null)}
          onSuccess={(updated) => {
            handleLeadSaved(updated);
            if (selectedLeadForDetail?.id === updated.id) {
              setSelectedLeadForDetail(updated);
            }
            setCompletingLead(null);
          }}
          lead={completingLead}
          currentUser={{
            uid: currentUser.uid,
            name: currentUser.name,
            role: profile?.role,
          }}
        />
      )}
    </div>
  );
};
