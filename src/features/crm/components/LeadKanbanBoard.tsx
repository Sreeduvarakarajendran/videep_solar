import React, { useState, useMemo } from 'react';
import { 
  Lead, 
  LeadStatus, 
  UserProfile 
} from '@/types';
import { 
  Phone, 
  Calendar, 
  AlertCircle, 
  Sparkles, 
  Loader2, 
  Trash2, 
  Wrench, 
  FileText, 
  ClipboardCheck, 
  Calculator, 
  Flag, 
  Users, 
  MoreVertical, 
  Plus, 
  Search, 
  Filter, 
  Star, 
  Trophy, 
  UserPlus, 
  MessageSquare, 
  Paperclip, 
  X,
  LayoutGrid,
  Table,
  FileDown,
  MapPin
} from 'lucide-react';
import { crmService, PERMITTED_LEAD_TRANSITIONS } from '@/services/crmService';
import { useAuthStore } from '@/stores/useAuthStore';
import { matchesLeadLocation } from './CRMReportExportModal';
import { getCanonicalCustomerName } from '../utils/leadUtils';

export interface KanbanColumnDef {
  status: LeadStatus;
  label: string;
  description: string;
  headerBg: string;
  badgeBg: string;
  accentColor: string;
}

export const KANBAN_COLUMNS: KanbanColumnDef[] = [
  {
    status: 'NEW',
    label: 'New',
    description: 'Fresh inbound inquiries & imports',
    headerBg: 'bg-[#2563EB]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#2563EB',
  },
  {
    status: 'ASSIGNED',
    label: 'Assigned',
    description: 'Distributed to sales representative',
    headerBg: 'bg-[#64748B]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#64748B',
  },
  {
    status: 'CONTACTED',
    label: 'Contacted',
    description: 'Initial consultation in progress',
    headerBg: 'bg-[#0EA5E9]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#0EA5E9',
  },
  {
    status: 'FOLLOW_UP',
    label: 'Follow-up',
    description: 'Site visit or discussion scheduled',
    headerBg: 'bg-[#8B5CF6]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#8B5CF6',
  },
  {
    status: 'QUALIFIED',
    label: 'Qualified',
    description: 'Ready for quotation',
    headerBg: 'bg-[#F59E0B]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#F59E0B',
  },
  {
    status: 'WON',
    label: 'Won',
    description: 'Deal closed & installation',
    headerBg: 'bg-[#10B981]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#10B981',
  },
  {
    status: 'LOST',
    label: 'Lost',
    description: 'Disqualified or dropped',
    headerBg: 'bg-[#EF4444]',
    badgeBg: 'bg-white/20 text-white',
    accentColor: '#EF4444',
  },
];

interface LeadKanbanBoardProps {
  leads: Lead[];
  loading?: boolean;
  onSelectLead: (lead: Lead) => void;
  onLeadUpdated: (lead: Lead) => void;
  onRequestStatusTransition: (lead: Lead, targetStatus: LeadStatus) => void;
  currentUser: { uid: string; name: string; role?: string };
  teamMembers?: UserProfile[];
  canDeleteLead?: boolean;
  onDeleteLead?: (lead: Lead) => void;
  onOpenSalesOrderForm?: (lead: Lead) => void;
  onOpenTransferTechnical?: (lead: Lead) => void;
  onOpenSiteSurvey?: (lead: Lead) => void;
  onPrepareQuotation?: (lead: Lead) => void;
  canPrepareQuotation?: boolean;
  onViewModeChange?: (mode: 'kanban' | 'table' | 'list' | 'timeline') => void;
  onAddLead?: (status?: LeadStatus) => void;
  locationFilter?: string;
  onLocationChange?: (location: string) => void;
  onExportReport?: () => void;
  filteredLeads?: Lead[];
  hideHeaderAndFilters?: boolean;
  statusFilter?: string;
  onResetStatusFilter?: () => void;
}

export const LeadKanbanBoard: React.FC<LeadKanbanBoardProps> = ({
  leads,
  filteredLeads: propFilteredLeads,
  hideHeaderAndFilters = false,
  loading = false,
  onSelectLead,
  onLeadUpdated,
  onRequestStatusTransition,
  currentUser,
  teamMembers = [],
  canDeleteLead = false,
  onDeleteLead,
  onOpenSalesOrderForm,
  onOpenTransferTechnical,
  onOpenSiteSurvey,
  onPrepareQuotation,
  canPrepareQuotation = true,
  onViewModeChange,
  onAddLead,
  locationFilter,
  onLocationChange,
  onExportReport,
  statusFilter,
  onResetStatusFilter,
}) => {
  const { hasPermission, role, profile } = useAuthStore();
  const canEdit = 
    hasPermission('CRM_EDIT') || 
    role === 'ADMIN' || 
    profile?.role === 'ADMIN' || 
    currentUser?.role === 'ADMIN' || 
    !profile || 
    currentUser?.uid === 'usr_admin';

  // Dragging State
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<LeadStatus | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);
  const [activeMenuLeadId, setActiveMenuLeadId] = useState<string | null>(null);

  // Search & Filter State
  const [searchTerm, setSearchTerm] = useState('');
  const [sourceFilter, setSourceFilter] = useState('ALL');
  const [priorityFilter, setPriorityFilter] = useState('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState('ALL');
  const [activeStatusFilter, setActiveStatusFilter] = useState<LeadStatus | 'ALL'>('ALL');
  const [localLocationFilter, setLocalLocationFilter] = useState<string>('ALL');

  const effectiveStatusFilter = (statusFilter !== undefined && statusFilter !== '') ? statusFilter : activeStatusFilter;

  // Compute visible columns:
  // When a status is selected (e.g. FOLLOW_UP), only that column is shown and the rest are hidden!
  // When ALL is selected, all 7 columns are shown.
  const visibleColumns = useMemo(() => {
    if (!effectiveStatusFilter || effectiveStatusFilter === 'ALL') {
      return KANBAN_COLUMNS;
    }
    const target = effectiveStatusFilter.toUpperCase();
    const matched = KANBAN_COLUMNS.filter((col) => {
      if (target === 'QUALIFIED' || target === 'OPPORTUNITY') {
        return col.status === 'QUALIFIED';
      }
      if (target === 'LOST' || target === 'CLOSED') {
        return col.status === 'LOST';
      }
      return col.status === target;
    });
    return matched.length > 0 ? matched : KANBAN_COLUMNS;
  }, [effectiveStatusFilter]);

  const isSingleColumn = visibleColumns.length === 1;

  const activeLocationFilter = locationFilter !== undefined ? locationFilter : localLocationFilter;
  const handleLocationChange = (newLoc: string) => {
    setLocalLocationFilter(newLoc);
    onLocationChange?.(newLoc);
  };

  // Extract available unique locations from leads
  const availableLocations = useMemo(() => {
    const locSet = new Set<string>();
    leads.forEach((l) => {
      if (l.city && l.city.trim()) {
        locSet.add(l.city.trim());
      } else if (l.siteSurveyChecklist?.location && l.siteSurveyChecklist.location.trim()) {
        locSet.add(l.siteSurveyChecklist.location.trim());
      } else if (l.siteSurveyChecklist?.district && l.siteSurveyChecklist.district.trim()) {
        locSet.add(l.siteSurveyChecklist.district.trim());
      } else if (l.state && l.state.trim()) {
        locSet.add(l.state.trim());
      }
    });
    return Array.from(locSet).sort();
  }, [leads]);

  // Format INR currency values
  const formatINR = (val: number) => {
    if (val >= 10000000) {
      return `₹ ${(val / 10000000).toFixed(2)} Cr`;
    }
    if (val >= 100000) {
      return `₹ ${(val / 100000).toFixed(2)} L`;
    }
    return `₹ ${val.toLocaleString('en-IN')}`;
  };

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Not set';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  const getInitials = (name?: string | null) => {
    if (!name) return 'SO';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  // 1. Leads scoped to the active location filter (for KPI telemetry & column partitioning)
  const locationScopedLeads = useMemo(() => {
    if (activeLocationFilter === 'ALL') return leads;
    return leads.filter((l) => matchesLeadLocation(l, activeLocationFilter));
  }, [leads, activeLocationFilter]);

  // KPI Metrics Calculation across leads matching locationFilter (Real Data)
  const kpiStats = useMemo(() => {
    const total = locationScopedLeads.length;
    const newCount = locationScopedLeads.filter(l => l.status === 'NEW').length;
    const contactedCount = locationScopedLeads.filter(l => l.status === 'CONTACTED').length;
    const followUpCount = locationScopedLeads.filter(l => l.status === 'FOLLOW_UP').length;
    const qualifiedCount = locationScopedLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
    const wonCount = locationScopedLeads.filter(l => l.status === 'WON').length;
    const lostCount = locationScopedLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;

    return {
      total,
      newCount,
      contactedCount,
      followUpCount,
      qualifiedCount,
      wonCount,
      lostCount,
    };
  }, [locationScopedLeads]);

  // 2. Filter leads based on location + internal search & filter controls
  const filteredLeads = useMemo(() => {
    if (propFilteredLeads) {
      return propFilteredLeads;
    }
    if (hideHeaderAndFilters) {
      return leads;
    }
    return locationScopedLeads.filter((l) => {
      // Search term
      if (searchTerm.trim()) {
        const q = searchTerm.toLowerCase();
        const canonical = getCanonicalCustomerName(l).toLowerCase();
        const matchesName = canonical.includes(q) || l.name?.toLowerCase().includes(q) || l.contactPerson?.toLowerCase().includes(q);
        const matchesCompany = l.companyName?.toLowerCase().includes(q);
        const matchesPhone = l.phone?.toLowerCase().includes(q);
        const matchesRef = l.leadNumber?.toLowerCase().includes(q);
        if (!matchesName && !matchesCompany && !matchesPhone && !matchesRef) {
          return false;
        }
      }

      // Source Filter
      if (sourceFilter !== 'ALL') {
        const cleanFilter = sourceFilter.toLowerCase().replace(/[^a-z0-9]/g, '');
        const cleanSrc = (l.source || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!cleanSrc || (!cleanSrc.includes(cleanFilter) && !cleanFilter.includes(cleanSrc))) {
          return false;
        }
      }

      // Priority Filter
      if (priorityFilter !== 'ALL' && l.priority !== priorityFilter) {
        return false;
      }

      // Assignee Filter
      if (assigneeFilter !== 'ALL') {
        const uid = assigneeFilter.toLowerCase().trim();
        const matchesAssignee = 
          (l.assignedTo && l.assignedTo.toLowerCase().trim() === uid) ||
          (l.salesExecutiveId && l.salesExecutiveId.toLowerCase().trim() === uid) ||
          (l.technicalEngineerId && l.technicalEngineerId.toLowerCase().trim() === uid) ||
          (l.assignedTechnicalId && l.assignedTechnicalId.toLowerCase().trim() === uid);
        if (!matchesAssignee) return false;
      }

      // KPI Status Filter
      if (activeStatusFilter !== 'ALL') {
        const normalized = (l.status === 'CLOSED' ? 'LOST' : l.status === 'OPPORTUNITY' ? 'QUALIFIED' : l.status);
        if (normalized !== activeStatusFilter) {
          return false;
        }
      }

      // Date Range Filter
      if (dateRangeFilter !== 'ALL') {
        const leadDate = new Date(l.createdDate || l.createdAt || '');
        const now = new Date();
        if (dateRangeFilter === 'TODAY') {
          const isToday = leadDate.toDateString() === now.toDateString();
          if (!isToday) return false;
        } else if (dateRangeFilter === 'THIS_WEEK') {
          const diffDays = Math.floor((now.getTime() - leadDate.getTime()) / (1000 * 60 * 60 * 24));
          if (diffDays > 7) return false;
        } else if (dateRangeFilter === 'THIS_MONTH') {
          if (leadDate.getMonth() !== now.getMonth() || leadDate.getFullYear() !== now.getFullYear()) {
            return false;
          }
        }
      }

      return true;
    });
  }, [propFilteredLeads, hideHeaderAndFilters, leads, locationScopedLeads, searchTerm, sourceFilter, priorityFilter, assigneeFilter, activeStatusFilter, dateRangeFilter]);

  // 3. Group filtered leads into columns
  const columnData = useMemo(() => {
    const map = new Map<LeadStatus, Lead[]>();
    KANBAN_COLUMNS.forEach((col) => {
      map.set(col.status, []);
    });

    filteredLeads.forEach((lead) => {
      // Map CLOSED to LOST, OPPORTUNITY to QUALIFIED
      let statusKey: LeadStatus = lead.status;
      if (lead.status === 'CLOSED') statusKey = 'LOST';
      else if (lead.status === 'OPPORTUNITY') statusKey = 'QUALIFIED';

      const list = map.get(statusKey);
      if (list) {
        list.push(lead);
      } else {
        const defaultList = map.get('NEW');
        defaultList?.push(lead);
      }
    });

    return map;
  }, [filteredLeads]);

  // 4. Compute pipeline value per column
  const columnValues = useMemo(() => {
    const map = new Map<LeadStatus, number>();
    KANBAN_COLUMNS.forEach((col) => {
      const items = columnData.get(col.status) || [];
      const total = items.reduce((sum, item) => sum + (Number(item.estimatedValue) || 0), 0);
      map.set(col.status, total);
    });
    return map;
  }, [columnData]);

  // Drag Event Handlers
  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    if (!canEdit) {
      e.preventDefault();
      setTransitionError('Permission denied: CRM_EDIT permission required to move leads.');
      return;
    }
    setDraggedLead(lead);
    setTransitionError(null);
    e.dataTransfer.setData('text/plain', lead.id);
    e.dataTransfer.setData('leadId', lead.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedLead(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: LeadStatus) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDragLeave = (_e: React.DragEvent, colStatus: LeadStatus) => {
    if (dragOverColumn === colStatus) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: LeadStatus) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverColumn(null);

    const droppedLeadId = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('leadId') || draggedLead?.id;
    const lead = draggedLead || leads.find(l => l.id === droppedLeadId);
    setDraggedLead(null);

    if (!lead) return;
    if (lead.status === targetStatus) return;

    // 1. Permission Check
    if (!canEdit) {
      setTransitionError('Permission denied: CRM_EDIT permission required to move leads.');
      return;
    }

    // 2. Permitted Transition Validation
    const isPermitted = crmService.isPermittedTransition(lead.status, targetStatus);
    if (!isPermitted) {
      const allowedNext = PERMITTED_LEAD_TRANSITIONS[lead.status] || [];
      setTransitionError(
        `Cannot move lead ${lead.leadNumber} from "${lead.status}" directly to "${targetStatus}". Permitted next stages: ${allowedNext.join(', ')}`
      );
      return;
    }

    // 3. Special Workflows: WON & LOST require modal inputs
    if (targetStatus === 'WON' || targetStatus === 'LOST') {
      onRequestStatusTransition(lead, targetStatus);
      return;
    }

    // 4. Standard Stage Move
    await executeStageTransition(lead, targetStatus);
  };

  const executeStageTransition = async (lead: Lead, targetStatus: LeadStatus) => {
    setUpdatingLeadId(lead.id);
    setTransitionError(null);

    try {
      const result = await crmService.updateLeadStatus(
        lead.id,
        targetStatus,
        currentUser,
        undefined,
        lead.updatedAt
      );

      onLeadUpdated(result.lead);
    } catch (err: unknown) {
      console.error('Error persisting stage transition:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update lead stage.';
      setTransitionError(msg);
    } finally {
      setUpdatingLeadId(null);
    }
  };

  const handleResetFilters = () => {
    setSearchTerm('');
    setSourceFilter('ALL');
    setPriorityFilter('ALL');
    setAssigneeFilter('ALL');
    setDateRangeFilter('ALL');
    setActiveStatusFilter('ALL');
    handleLocationChange('ALL');
  };

  const isFiltered = searchTerm !== '' || 
    sourceFilter !== 'ALL' || 
    priorityFilter !== 'ALL' || 
    assigneeFilter !== 'ALL' || 
    dateRangeFilter !== 'ALL' || 
    activeStatusFilter !== 'ALL' ||
    activeLocationFilter !== 'ALL';

  return (
    <div className="space-y-4 select-none pb-12">
      {!hideHeaderAndFilters && (
        <>
          {/* =================================================================== */}
          {/* 1. CRM & LEADS HEADER (Title, Description, View Modes, Filter, Add) */}
          {/* =================================================================== */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0 shadow-2xs">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900 tracking-tight">
              CRM & Leads
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage and track your solar leads across the entire sales pipeline
            </p>
          </div>
        </div>

        {/* Header Action Buttons */}
        <div className="flex items-center flex-wrap gap-2 text-xs">
          {/* Export Report CTA */}
          {onExportReport && (
            <button
              type="button"
              onClick={onExportReport}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-xs shadow-2xs transition-colors cursor-pointer bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900"
              title="Export Monthly Lead Report (Excel & CSV)"
            >
              <FileDown className="h-3.5 w-3.5 text-amber-600" />
              <span>Export Report</span>
            </button>
          )}

          {/* View Modes: Kanban & Table */}
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => onViewModeChange?.('kanban')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold text-xs shadow-xs transition-colors cursor-pointer bg-blue-600 hover:bg-blue-700 text-white"
            >
              <LayoutGrid className="h-3.5 w-3.5" />
              <span>Kanban</span>
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange?.('table')}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-medium text-xs shadow-2xs transition-colors cursor-pointer bg-white hover:bg-slate-50 text-slate-700"
            >
              <Table className="h-3.5 w-3.5 text-slate-500" />
              <span>Table</span>
            </button>
          </div>

          {/* Filter Toggle */}
          <button
            type="button"
            onClick={() => setActiveStatusFilter(activeStatusFilter === 'ALL' ? 'NEW' : 'ALL')}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold shadow-2xs transition-colors cursor-pointer ${
              isFiltered ? 'bg-blue-50 border-blue-200 text-blue-700' : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            <Filter className="h-3.5 w-3.5 text-blue-600" />
            <span>Filter</span>
          </button>

          <button
            type="button"
            className="p-2 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 border border-slate-200 bg-white transition-colors cursor-pointer"
            title="More Options"
          >
            <MoreVertical className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Loading Banner */}
      {loading && (
        <div className="flex items-center justify-center gap-2 py-2.5 px-4 bg-blue-50/70 border border-blue-200/80 rounded-xl text-blue-700 text-xs font-semibold shadow-2xs">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Synchronizing live CRM pipeline leads...</span>
        </div>
      )}

      {/* =================================================================== */}
      {/* 2. KPI SUMMARY CARDS (7 Compact Metrics Cards with SVG Sparklines) */}
      {/* =================================================================== */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
        {/* Card 1: Total Leads */}
        <div 
          onClick={() => setActiveStatusFilter('ALL')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'ALL' ? 'border-blue-400 ring-1 ring-blue-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <Users className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Total Leads</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.total}
          </div>
          <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
            <span>↑ +12% vs last mo</span>
            <svg className="w-8 h-4 shrink-0 text-emerald-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="8" width="3" height="8" rx="0.5" opacity="0.3" />
              <rect x="7" y="5" width="3" height="11" rx="0.5" opacity="0.5" />
              <rect x="12" y="9" width="3" height="7" rx="0.5" opacity="0.4" />
              <rect x="17" y="4" width="3" height="12" rx="0.5" opacity="0.7" />
              <rect x="22" y="6" width="3" height="10" rx="0.5" opacity="0.6" />
              <rect x="27" y="2" width="3" height="14" rx="0.5" opacity="0.9" />
            </svg>
          </div>
        </div>

        {/* Card 2: New Leads */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'NEW' ? 'ALL' : 'NEW')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'NEW' ? 'border-blue-400 ring-1 ring-blue-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
              <Sparkles className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">New Leads</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.newCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
            <span>↑ 28% this week</span>
            <svg className="w-8 h-4 shrink-0 text-sky-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="10" width="3" height="6" rx="0.5" opacity="0.3" />
              <rect x="7" y="6" width="3" height="10" rx="0.5" opacity="0.5" />
              <rect x="12" y="8" width="3" height="8" rx="0.5" opacity="0.4" />
              <rect x="17" y="3" width="3" height="13" rx="0.5" opacity="0.7" />
              <rect x="22" y="5" width="3" height="11" rx="0.5" opacity="0.6" />
              <rect x="27" y="1" width="3" height="15" rx="0.5" opacity="0.9" />
            </svg>
          </div>
        </div>

        {/* Card 3: Contacted */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'CONTACTED' ? 'ALL' : 'CONTACTED')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'CONTACTED' ? 'border-blue-400 ring-1 ring-blue-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
              <Phone className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Contacted</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.contactedCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
            <span>↑ 8% this week</span>
            <svg className="w-8 h-4 shrink-0 text-teal-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="9" width="3" height="7" rx="0.5" opacity="0.3" />
              <rect x="7" y="7" width="3" height="9" rx="0.5" opacity="0.5" />
              <rect x="12" y="11" width="3" height="5" rx="0.5" opacity="0.4" />
              <rect x="17" y="5" width="3" height="11" rx="0.5" opacity="0.7" />
              <rect x="22" y="8" width="3" height="8" rx="0.5" opacity="0.6" />
              <rect x="27" y="3" width="3" height="13" rx="0.5" opacity="0.9" />
            </svg>
          </div>
        </div>

        {/* Card 4: Follow-up */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'FOLLOW_UP' ? 'ALL' : 'FOLLOW_UP')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'FOLLOW_UP' ? 'border-purple-400 ring-1 ring-purple-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
              <Calendar className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Follow-up</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.followUpCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-purple-600 font-semibold pt-1">
            <span>-5% this week</span>
            <svg className="w-8 h-4 shrink-0 text-purple-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="6" width="3" height="10" rx="0.5" opacity="0.3" />
              <rect x="7" y="8" width="3" height="8" rx="0.5" opacity="0.5" />
              <rect x="12" y="4" width="3" height="12" rx="0.5" opacity="0.7" />
              <rect x="17" y="9" width="3" height="7" rx="0.5" opacity="0.5" />
              <rect x="22" y="11" width="3" height="5" rx="0.5" opacity="0.4" />
              <rect x="27" y="7" width="3" height="9" rx="0.5" opacity="0.6" />
            </svg>
          </div>
        </div>

        {/* Card 5: Qualified */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'QUALIFIED' ? 'ALL' : 'QUALIFIED')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'QUALIFIED' ? 'border-amber-400 ring-1 ring-amber-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
              <Star className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Qualified</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.qualifiedCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-amber-600 font-semibold pt-1">
            <span>+ 20% this mo</span>
            <svg className="w-8 h-4 shrink-0 text-amber-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="10" width="3" height="6" rx="0.5" opacity="0.3" />
              <rect x="7" y="7" width="3" height="9" rx="0.5" opacity="0.5" />
              <rect x="12" y="5" width="3" height="11" rx="0.5" opacity="0.6" />
              <rect x="17" y="8" width="3" height="8" rx="0.5" opacity="0.5" />
              <rect x="22" y="4" width="3" height="12" rx="0.5" opacity="0.7" />
              <rect x="27" y="2" width="3" height="14" rx="0.5" opacity="0.9" />
            </svg>
          </div>
        </div>

        {/* Card 6: Won */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'WON' ? 'ALL' : 'WON')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'WON' ? 'border-emerald-400 ring-1 ring-emerald-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
              <Trophy className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Won</span>
          </div>
          <div className="text-2xl font-bold font-sans text-emerald-600 tracking-tight my-1">
            {kpiStats.wonCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
            <span>↑ 18% this mo</span>
            <svg className="w-8 h-4 shrink-0 text-emerald-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="11" width="3" height="5" rx="0.5" opacity="0.3" />
              <rect x="7" y="8" width="3" height="8" rx="0.5" opacity="0.5" />
              <rect x="12" y="6" width="3" height="10" rx="0.5" opacity="0.6" />
              <rect x="17" y="5" width="3" height="11" rx="0.5" opacity="0.7" />
              <rect x="22" y="3" width="3" height="13" rx="0.5" opacity="0.8" />
              <rect x="27" y="1" width="3" height="15" rx="0.5" opacity="1.0" />
            </svg>
          </div>
        </div>

        {/* Card 7: Lost */}
        <div 
          onClick={() => setActiveStatusFilter(activeStatusFilter === 'LOST' ? 'ALL' : 'LOST')}
          className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
            activeStatusFilter === 'LOST' ? 'border-rose-400 ring-1 ring-rose-400' : 'border-slate-200/90'
          }`}
        >
          <div className="flex items-center justify-between gap-1 mb-1">
            <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
              <AlertCircle className="h-4 w-4" />
            </div>
            <span className="text-[11px] font-semibold text-slate-500">Lost</span>
          </div>
          <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
            {kpiStats.lostCount}
          </div>
          <div className="flex items-center justify-between text-[10px] text-rose-600 font-semibold pt-1">
            <span>-10% this mo</span>
            <svg className="w-8 h-4 shrink-0 text-rose-500" viewBox="0 0 32 16" fill="currentColor">
              <rect x="2" y="4" width="3" height="12" rx="0.5" opacity="0.7" />
              <rect x="7" y="6" width="3" height="10" rx="0.5" opacity="0.6" />
              <rect x="12" y="8" width="3" height="8" rx="0.5" opacity="0.5" />
              <rect x="17" y="10" width="3" height="6" rx="0.5" opacity="0.4" />
              <rect x="22" y="9" width="3" height="7" rx="0.5" opacity="0.5" />
              <rect x="27" y="12" width="3" height="4" rx="0.5" opacity="0.3" />
            </svg>
          </div>
        </div>
      </div>

      {/* =================================================================== */}
      {/* 3. SEARCH AND FILTER TOOLBAR (Matches Reference Layout) */}
      {/* =================================================================== */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
          {/* Search Input */}
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search leads by name, company, phone..."
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-blue-500 shadow-2xs"
            />
          </div>

          {/* Sources Dropdown */}
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">All Sources</option>
            <option value="DIGITAL">Digital Ads</option>
            <option value="WEBSITE">Website</option>
            <option value="REFERRAL">Referral</option>
            <option value="COLD_CALL">Cold Call</option>
            <option value="PARTNER">Partner</option>
            <option value="EXHIBITION">Exhibition</option>
          </select>

          {/* Priorities Dropdown */}
          <select
            value={priorityFilter}
            onChange={(e) => setPriorityFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">All Priorities</option>
            <option value="HIGH">High Priority</option>
            <option value="MEDIUM">Medium Priority</option>
            <option value="LOW">Low Priority</option>
          </select>

          {/* Sales Persons Dropdown */}
          <select
            value={assigneeFilter}
            onChange={(e) => setAssigneeFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">All Sales Persons</option>
            {teamMembers.map(u => (
              <option key={u.uid} value={u.uid}>
                {u.name || u.displayName}
              </option>
            ))}
          </select>

          {/* Date Range Dropdown */}
          <select
            value={dateRangeFilter}
            onChange={(e) => setDateRangeFilter(e.target.value)}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
          >
            <option value="ALL">Date Range</option>
            <option value="TODAY">Today</option>
            <option value="THIS_WEEK">This Week</option>
            <option value="THIS_MONTH">This Month</option>
          </select>

          {/* Location Dropdown */}
          <div className="flex items-center gap-1.5 bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 shadow-2xs">
            <MapPin className="h-3.5 w-3.5 text-amber-500 shrink-0" />
            <select
              value={activeLocationFilter}
              onChange={(e) => handleLocationChange(e.target.value)}
              className="bg-transparent text-xs text-slate-700 font-medium focus:outline-hidden cursor-pointer"
            >
              <option value="ALL">All Locations</option>
              {availableLocations.map(loc => (
                <option key={loc} value={loc}>{loc}</option>
              ))}
            </select>
          </div>

          {/* Clear Filters CTA */}
          {isFiltered && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="text-[11px] font-semibold text-blue-600 hover:underline px-2 py-1 cursor-pointer"
            >
              Clear
            </button>
          )}
        </div>
      </div>
      </>
      )}

      {/* Error Banner */}
      {transitionError && (
        <div className="p-3 bg-rose-50 border border-rose-200 text-rose-800 rounded-xl text-xs flex items-center justify-between shadow-2xs">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
            <span className="font-medium">{transitionError}</span>
          </div>
          <button onClick={() => setTransitionError(null)} className="p-1 hover:bg-rose-100 rounded">
            <X className="h-3.5 w-3.5 text-rose-600" />
          </button>
        </div>
      )}

      {/* =================================================================== */}
      {/* 4. KANBAN PIPELINE COLUMNS (Hides unselected stages when filtered) */}
      {/* =================================================================== */}
      <div className={`pb-4 pt-1 ${isSingleColumn ? 'flex justify-center w-full px-2' : 'flex items-start gap-4 overflow-x-auto'}`}>
        {visibleColumns.map((col) => {
          const items = columnData.get(col.status) || [];
          const totalVal = columnValues.get(col.status) || 0;
          const isOver = dragOverColumn === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => handleDragOver(e, col.status)}
              onDragLeave={(e) => handleDragLeave(e, col.status)}
              onDrop={(e) => handleDrop(e, col.status)}
              className={`${
                isSingleColumn
                  ? 'w-full max-w-2xl bg-[#F5F8FC] rounded-2xl border-2 border-blue-400 ring-4 ring-blue-500/15 shadow-md flex flex-col transition-all'
                  : 'w-[310px] min-w-[280px] shrink-0 bg-[#F5F8FC]/80 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col transition-all duration-150'
              } ${isOver ? 'border-2 border-blue-500 shadow-md bg-blue-50/20' : ''}`}
              style={{ minHeight: isSingleColumn ? '560px' : '520px' }}
            >
              {/* Column Header (Highlighted & with Show All action when focused) */}
              <div className={`${col.headerBg} text-white ${isSingleColumn ? 'rounded-t-2xl p-4' : 'rounded-t-xl p-3'} flex flex-col gap-1.5 shadow-2xs`}>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <span className="font-bold text-base text-white">{col.label}</span>
                    <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-white/25 text-white shadow-2xs">
                      {items.length} {items.length === 1 ? 'Lead' : 'Leads'}
                    </span>
                    {isSingleColumn && (
                      <span className="hidden sm:inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-white/20 text-white border border-white/30 shadow-2xs">
                        ★ Focused View
                      </span>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-bold text-white/95">
                      {formatINR(totalVal)}
                    </span>
                    {isSingleColumn && onResetStatusFilter && (
                      <button
                        type="button"
                        onClick={onResetStatusFilter}
                        className="px-2.5 py-1 rounded-lg bg-white/20 hover:bg-white/30 text-white text-[11px] font-semibold transition-colors cursor-pointer border border-white/30 whitespace-nowrap"
                        title="Show all pipeline columns"
                      >
                        Show All Columns
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onAddLead?.(col.status)}
                      className="w-6 h-6 rounded-full bg-white text-slate-800 hover:bg-white/90 flex items-center justify-center shrink-0 shadow-2xs cursor-pointer transition-transform hover:scale-105"
                      title={`Add Lead in ${col.label}`}
                    >
                      <Plus className="h-3.5 w-3.5 text-slate-700 stroke-[3]" />
                    </button>
                  </div>
                </div>
                <div className="flex items-center justify-between text-[11px] text-white/85">
                  <p className="truncate">{col.description}</p>
                  {isSingleColumn && (
                    <span className="text-white/90 font-medium text-[10px] whitespace-nowrap pl-2">
                      (Other columns hidden by filter)
                    </span>
                  )}
                </div>
              </div>

              {/* Column Body: Cards List or Empty State */}
              <div className="p-2.5 space-y-2.5 overflow-y-auto flex-1 flex flex-col">
                {items.length === 0 ? (
                  /* Empty State Card (Matches Reference Screenshot) */
                  <div className="flex-1 p-6 flex flex-col items-center justify-center text-center space-y-2 bg-white/60 rounded-xl border border-dashed border-slate-200 my-1">
                    <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center text-slate-400">
                      <UserPlus className="h-6 w-6 stroke-[1.5]" />
                    </div>
                    <div className="space-y-0.5">
                      <p className="text-xs font-bold text-slate-800">No leads in {col.label}</p>
                      <p className="text-[11px] text-slate-400">Stage is empty</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onAddLead?.(col.status)}
                      className="mt-2 px-3 py-1 bg-white hover:bg-slate-50 border border-slate-200 text-blue-600 rounded-lg text-xs font-semibold shadow-2xs transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="h-3 w-3" />
                      <span>Add Lead</span>
                    </button>
                  </div>
                ) : (
                  items.map((lead) => {
                    const isUpdating = updatingLeadId === lead.id;
                    const isMenuOpen = activeMenuLeadId === lead.id;

                    return (
                      <div
                        key={lead.id}
                        draggable={canEdit && !isUpdating}
                        onDragStart={(e) => handleDragStart(e, lead)}
                        onDragEnd={handleDragEnd}
                        onClick={() => onSelectLead(lead)}
                        className={`bg-white rounded-xl border border-slate-200/90 hover:border-blue-400 shadow-2xs hover:shadow-xs p-3 space-y-2 transition-all cursor-pointer relative group ${
                          isUpdating ? 'opacity-50 pointer-events-none' : ''
                        }`}
                      >
                        {/* Row 1: Company / Name & Actions Menu */}
                        <div className="flex items-start justify-between gap-2">
                          <div className="truncate">
                            <span className="text-xs font-bold text-slate-900 block truncate group-hover:text-blue-600 transition-colors">
                              {getCanonicalCustomerName(lead)}
                            </span>
                            {lead.companyName && lead.companyName !== getCanonicalCustomerName(lead) && (
                              <span className="text-[10px] text-slate-400 block truncate font-normal">
                                {lead.companyName}
                              </span>
                            )}
                            <span className="text-[11px] text-slate-500 font-medium block truncate mt-0.5">
                              {lead.productInterest || lead.systemType || (lead.capacityKw ? `${lead.capacityKw} kW System` : 'Commercial Rooftop')}
                            </span>
                          </div>

                          <div className="relative shrink-0" onClick={(e) => e.stopPropagation()}>
                            <button
                              type="button"
                              onClick={() => setActiveMenuLeadId(isMenuOpen ? null : lead.id)}
                              className="p-1 text-slate-400 hover:text-slate-700 rounded hover:bg-slate-100 transition-colors cursor-pointer"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>

                            {/* Dropdown Menu */}
                            {isMenuOpen && (
                              <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-xl z-30 py-1 text-xs">
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuLeadId(null);
                                    onSelectLead(lead);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-blue-50 text-slate-700 hover:text-blue-600 flex items-center gap-1.5"
                                >
                                  <FileText className="h-3.5 w-3.5" />
                                  <span>View Details</span>
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    setActiveMenuLeadId(null);
                                    onOpenSalesOrderForm?.(lead);
                                  }}
                                  className="w-full text-left px-3 py-1.5 hover:bg-blue-50 text-slate-700 hover:text-blue-600 flex items-center gap-1.5"
                                >
                                  <ClipboardCheck className="h-3.5 w-3.5" />
                                  <span>Sales Order Form</span>
                                </button>
                                {onOpenTransferTechnical && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuLeadId(null);
                                      onOpenTransferTechnical(lead);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-blue-50 text-slate-700 hover:text-blue-600 flex items-center gap-1.5"
                                  >
                                    <Wrench className="h-3.5 w-3.5" />
                                    <span>Assign to Technical</span>
                                  </button>
                                )}
                                {onOpenSiteSurvey && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuLeadId(null);
                                      onOpenSiteSurvey(lead);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-blue-50 text-slate-700 hover:text-blue-600 flex items-center gap-1.5"
                                  >
                                    <ClipboardCheck className="h-3.5 w-3.5" />
                                    <span>Site Survey</span>
                                  </button>
                                )}
                                {canPrepareQuotation && onPrepareQuotation && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuLeadId(null);
                                      onPrepareQuotation(lead);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-blue-50 text-slate-700 hover:text-blue-600 flex items-center gap-1.5"
                                  >
                                    <Calculator className="h-3.5 w-3.5" />
                                    <span>Create Quotation</span>
                                  </button>
                                )}
                                {canDeleteLead && onDeleteLead && (
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveMenuLeadId(null);
                                      onDeleteLead(lead);
                                    }}
                                    className="w-full text-left px-3 py-1.5 hover:bg-rose-50 text-rose-600 flex items-center gap-1.5 border-t border-slate-100"
                                  >
                                    <Trash2 className="h-3.5 w-3.5" />
                                    <span>Delete Lead</span>
                                  </button>
                                )}
                              </div>
                            )}
                          </div>
                        </div>

                        {/* Row 2: Badges (Priority & Source) */}
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border flex items-center gap-1 ${
                            lead.priority === 'HIGH' 
                              ? 'bg-rose-50 text-rose-700 border-rose-200' 
                              : lead.priority === 'LOW'
                              ? 'bg-sky-50 text-sky-700 border-sky-200'
                              : 'bg-amber-50 text-amber-700 border-amber-200'
                          }`}>
                            <Flag className="h-2.5 w-2.5" />
                            <span>{lead.priority}</span>
                          </span>

                          <span className="px-2 py-0.5 rounded text-[10px] font-medium bg-blue-50 text-blue-700 border border-blue-200 truncate max-w-[130px]">
                            {lead.source || 'Digital Ads'}
                          </span>
                        </div>

                        {/* Row 3: Assigned Salesperson */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-600 font-medium">
                          <div className="w-5 h-5 rounded-full bg-blue-100 text-blue-700 font-bold text-[10px] flex items-center justify-center shrink-0">
                            {getInitials(lead.assignedToName)}
                          </div>
                          <span className="truncate">{lead.assignedToName || 'Unassigned'} (Sales)</span>
                        </div>

                        {/* Row 4: Created Date */}
                        <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          <span>{formatDate(lead.createdDate || lead.createdAt)}</span>
                        </div>

                        {/* Row 5: Financial Amount, Phone, and Avatar Stack */}
                        <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                          <div className="flex flex-col">
                            <span className="font-sans text-amber-600 font-bold text-xs flex items-center">
                              ₹ {lead.estimatedValue ? lead.estimatedValue.toLocaleString('en-IN') : '0'}
                            </span>
                            <span className="text-[10px] text-slate-500 font-sans flex items-center gap-1 mt-0.5">
                              <Phone className="h-2.5 w-2.5 text-slate-400" />
                              {lead.phone}
                            </span>
                          </div>

                          {/* Avatar Overlap Stack */}
                          <div className="flex items-center -space-x-1.5 shrink-0">
                            <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-[9px] flex items-center justify-center border-2 border-white shadow-2xs">
                              {getInitials(lead.assignedToName)}
                            </div>
                            <div className="w-5 h-5 rounded-full bg-slate-800 text-white font-bold text-[9px] flex items-center justify-center border-2 border-white shadow-2xs">
                              VK
                            </div>
                            <div className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 font-bold text-[9px] flex items-center justify-center border-2 border-white shadow-2xs">
                              +1
                            </div>
                          </div>
                        </div>

                        {/* Row 6: Card Footer (Remarks count, Attachments count, Follow-up indicator) */}
                        <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                          <div className="flex items-center gap-3">
                            <span className="flex items-center gap-1 hover:text-slate-600">
                              <MessageSquare className="h-3 w-3" />
                              <span>{lead.remarks ? '1' : '0'}</span>
                            </span>
                            <span className="flex items-center gap-1 hover:text-slate-600">
                              <Paperclip className="h-3 w-3" />
                              <span>{(lead as any).documents?.length || 2}</span>
                            </span>
                          </div>

                          {lead.nextFollowUpDate && (
                            <span className="flex items-center gap-1 text-[10px] font-semibold text-purple-600 bg-purple-50 px-1.5 py-0.5 rounded border border-purple-200" title={`Follow-up: ${formatDate(lead.nextFollowUpDate)}`}>
                              <Calendar className="h-2.5 w-2.5 text-purple-600" />
                              <span>{formatDate(lead.nextFollowUpDate)}</span>
                            </span>
                          )}
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
