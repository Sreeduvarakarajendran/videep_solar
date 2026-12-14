import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { crmService } from '@/services/crmService';
import { quotationService } from '@/services/quotationService';
import { 
  Lead, 
  FollowUp, 
  Customer, 
  Opportunity, 
  CRMDashboardStats, 
  UserProfile, 
  LeadStatus, 
  LeadTemperature,
  Quotation,
} from '@/types';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Phone, 
  PhoneCall,
  ChevronRight, 
  ChevronLeft, 
  RefreshCw, 
  ArrowUpDown, 
  Briefcase, 
  Building2, 
  Clock, 
  FileSpreadsheet, 
  History, 
  LayoutGrid, 
  Table,
  Sparkles,
  Calendar,
  Layers,
  Trash2,
  ClipboardCheck,
} from 'lucide-react';

import { useDebounce } from '@/lib/useDebounce';
import { CRMDashboardView } from './components/CRMDashboardView';
import { TelecallingDashboardView } from './components/TelecallingDashboardView';
import { SalesPipelineBoard } from './components/SalesPipelineBoard';
import { Button } from '@/components/ui/Button';
import { FollowUpsView } from './components/FollowUpsView';
import { CustomersView } from './components/CustomersView';
import { OpportunitiesView } from './components/OpportunitiesView';
import { RecycleBinView } from './components/RecycleBinView';
import { LeadFormModal } from './components/LeadFormModal';
import { LeadDetailModal } from './components/LeadDetailModal';
import { FollowUpModal } from './components/FollowUpModal';
import { StatusTransitionModal } from './components/StatusTransitionModal';
import { LeadImportModal } from './components/LeadImportModal';
import { ImportHistoryModal } from './components/ImportHistoryModal';
import { LeadCompletionModal } from './components/LeadCompletionModal';
import { LeadKanbanBoard } from './components/LeadKanbanBoard';
import { SalesOrderFormModal } from './components/SalesOrderFormModal';
import { TechnicalTransferModal } from './components/TechnicalTransferModal';
import { SiteSurveyChecklistModal } from './components/SiteSurveyChecklistModal';
import { SiteSurveysDashboardView } from './components/SiteSurveysDashboardView';
import { QuotationFormModal } from '@/features/quotations/components/QuotationFormModal';
import { CRMReportExportModal, matchesLeadLocation } from './components/CRMReportExportModal';
import { GlobalLocationDropdown } from './components/GlobalLocationDropdown';
import { CountingNumber } from '@/components/ui/counting-number';
import { getCanonicalCustomerName } from './utils/leadUtils';

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export type CRMTab = 'leads' | 'calls' | 'followups' | 'pipeline' | 'surveys' | 'customers' | 'opportunities' | 'dashboard' | 'recycle-bin';

const resolveCrmTabParam = (param: string | null): CRMTab | null => {
  if (!param) return null;
  if (param === 'telecalling' || param === 'calls') return 'calls';
  if (param === 'surveys' || param === 'survey' || param === 'site-surveys') return 'surveys';
  if (param === 'recycle-bin' || param === 'trash') return 'recycle-bin';
  if (['leads', 'followups', 'pipeline', 'surveys', 'customers', 'opportunities', 'dashboard', 'recycle-bin'].includes(param)) {
    return param as CRMTab;
  }
  return null;
};

export const CRMHubPage: React.FC = () => {
  const { profile, hasPermission } = useAuthStore();
  const organizationId = profile?.organizationId || 'org_videep_solar_main';
  const currentUser = {
    uid: profile?.uid || 'usr_admin',
    name: profile?.name || profile?.displayName || profile?.email?.split('@')[0] || 'User',
    role: profile?.role,
  };

  const [searchParams, setSearchParams] = useSearchParams();

  // Active Tab: check URL searchParam 'tab' (supporting 'telecalling' alias -> 'calls') or role default
  const activeTabParam = resolveCrmTabParam(searchParams.get('tab'));
  const [activeTab, setActiveTab] = useState<CRMTab>(
    activeTabParam || (profile?.role === 'TELECALLING' ? 'calls' : 'leads')
  );

  useEffect(() => {
    if (activeTabParam && activeTabParam !== activeTab) {
      setActiveTab(activeTabParam);
    }
  }, [activeTabParam]);

  const handleTabSelect = (tab: CRMTab) => {
    setActiveTab(tab);
    setSearchParams(prev => {
      const next = new URLSearchParams(prev);
      next.set('tab', tab);
      return next;
    });
  };

  // Domain Data States
  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [dashboardStats, setDashboardStats] = useState<CRMDashboardStats | null>(null);
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);

  // Leads Filter, Sort & Search States
  const initialSearchParam = searchParams.get('search') || '';
  const [searchTerm, setSearchTerm] = useState(initialSearchParam);
  const debouncedSearchTerm = useDebounce(searchTerm, 200);
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [systemTypeFilter, setSystemTypeFilter] = useState<string>('ALL');
  const [tempFilter, setTempFilter] = useState<string>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<string>('ALL');
  const [assigneeFilter, setAssigneeFilter] = useState<string>(
    profile?.role === 'SALES' && profile?.uid ? profile.uid : 'ALL'
  );
  const [locationFilter, setLocationFilter] = useState<string>('ALL');
  const [monthFilter, setMonthFilter] = useState<number | 'ALL'>('ALL');
  const [yearFilter, setYearFilter] = useState<number | 'ALL'>('ALL');
  const [dateRangeFilter, setDateRangeFilter] = useState<'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_QUARTER'>('ALL');
  const [sortBy, setSortBy] = useState<'createdAt' | 'estimatedValue' | 'nextFollowUpDate'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 8;
  const [leadViewMode, setLeadViewMode] = useState<'kanban' | 'table'>('kanban');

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
  const [isReportExportModalOpen, setIsReportExportModalOpen] = useState(false);
  const [completingLead, setCompletingLead] = useState<Lead | null>(null);

  // Workflow Step Modals
  const [selectedLeadForSalesOrderForm, setSelectedLeadForSalesOrderForm] = useState<Lead | null>(null);
  const [selectedLeadForTechnicalTransfer, setSelectedLeadForTechnicalTransfer] = useState<Lead | null>(null);
  const [selectedLeadForSiteSurvey, setSelectedLeadForSiteSurvey] = useState<Lead | null>(null);
  const [selectedLeadForQuotation, setSelectedLeadForQuotation] = useState<Lead | null>(null);

  // Permission helpers
  const isAdminOrManager = profile?.role === 'ADMIN' || profile?.role === 'MANAGER';

  // Load All CRM Records
  const loadCRMData = useCallback(async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const [leadsData, quotesData, fuData, custData, oppData, statsData, membersData] = await Promise.all([
        crmService.getLeads(organizationId),
        quotationService.getQuotations(organizationId),
        crmService.getFollowUps(organizationId),
        crmService.getCustomers(organizationId),
        crmService.getOpportunities(organizationId),
        crmService.getCRMDashboardStats(organizationId),
        authService.getOrganizationUsers(organizationId),
      ]);

      setLeads(leadsData);
      setQuotations(quotesData);
      setFollowUps(fuData);
      setCustomers(custData);
      setOpportunities(oppData);
      setDashboardStats(statsData);

      // Ensure Technical Engineer (sreeduvaraka2003@gmail.com) and Sales Officer (vinothkumarthangavel05@gmail.com) are always available in team members
      const nowIso = new Date().toISOString();
      const completeMembers: UserProfile[] = [...membersData];

      const hasSreedhu = completeMembers.some(
        (m) => m.email?.toLowerCase() === 'sreeduvaraka2003@gmail.com' || m.uid === 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3'
      );
      if (!hasSreedhu) {
        completeMembers.push({
          uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
          id: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
          name: 'Sreedhu Varaka',
          displayName: 'Sreedhu Varaka',
          email: 'sreeduvaraka2003@gmail.com',
          phone: '+91 94433 12345',
          phoneNumber: '+91 94433 12345',
          role: 'TECHNICAL',
          roleId: 'role_technical',
          active: true,
          status: 'ACTIVE',
          organizationId: organizationId || 'org_videep_solar_main',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      const hasVinoth = completeMembers.some(
        (m) => m.email?.toLowerCase() === 'vinothkumarthangavel05@gmail.com' || m.uid === 'jbbRkTMxIpWjcXTNd229sQebNFo2'
      );
      if (!hasVinoth) {
        completeMembers.push({
          uid: 'jbbRkTMxIpWjcXTNd229sQebNFo2',
          id: 'jbbRkTMxIpWjcXTNd229sQebNFo2',
          name: 'Vinoth Kumar Thangavel',
          displayName: 'Vinoth Kumar Thangavel',
          email: 'vinothkumarthangavel05@gmail.com',
          phone: '+91 98422 00005',
          phoneNumber: '+91 98422 00005',
          role: 'SALES',
          roleId: 'role_sales',
          active: true,
          status: 'ACTIVE',
          organizationId: organizationId || 'org_videep_solar_main',
          createdAt: nowIso,
          updatedAt: nowIso,
        });
      }

      setTeamMembers(completeMembers);
    } catch (err) {
      console.error('Error loading CRM data:', err);
    } finally {
      setLoading(false);
    }
  }, [organizationId]);

  useEffect(() => {
    loadCRMData();
  }, [loadCRMData]);

  // Real-time Firestore sync between Desktop CRM & Mobile App (Phase 2 SO, GPS, Quotations, Site Survey)
  useEffect(() => {
    const unsubLeads = crmService.subscribeToLeads(organizationId, (liveLeads) => {
      setLeads(liveLeads);
      setSelectedLeadForDetail((prev) =>
        prev ? liveLeads.find((l) => l.id === prev.id) || prev : null
      );
      setSelectedLeadForSalesOrderForm((prev) =>
        prev ? liveLeads.find((l) => l.id === prev.id) || prev : null
      );
      setSelectedLeadForSiteSurvey((prev) =>
        prev ? liveLeads.find((l) => l.id === prev.id) || prev : null
      );
    });
    const unsubQuotes = quotationService.subscribeToQuotations(organizationId, (liveQuotes) => {
      setQuotations(liveQuotes);
    });
    return () => {
      unsubLeads();
      unsubQuotes();
    };
  }, [organizationId]);

  // Sync search from global search param if changed
  useEffect(() => {
    const s = searchParams.get('search');
    if (s !== null && s !== searchTerm) {
      setSearchTerm(s);
      setActiveTab('leads');
    }
  }, [searchParams]);

  // Extract unique available locations from leads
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

  // Lead counts per location
  const locationCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    availableLocations.forEach((loc) => {
      counts[loc] = leads.filter(l => matchesLeadLocation(l, loc)).length;
    });
    return counts;
  }, [availableLocations, leads]);

  // Role-based visibility over the single underlying Lead list
  const roleScopedLeads = useMemo(() => {
    const uid = profile?.uid;
    const role = profile?.role;
    if (!uid || !role || role === 'ADMIN' || role === 'MANAGER' || role === 'TELECALLING') {
      return leads;
    }
    if (role === 'TECHNICAL') {
      return leads.filter(l => l.technicalEngineerId === uid || l.assignedTechnicalId === uid);
    }
    if (role === 'SALES') {
      return leads.filter(l => l.assignedTo === uid || l.salesExecutiveId === uid);
    }
    return leads;
  }, [leads, profile?.role, profile?.uid]);

  // Location scoped leads for KPI telemetry & dashboard partitioning
  const locationScopedLeads = useMemo(() => {
    if (locationFilter === 'ALL') return roleScopedLeads;
    return roleScopedLeads.filter((l) => matchesLeadLocation(l, locationFilter));
  }, [roleScopedLeads, locationFilter]);

  // Location scoped follow-ups
  const locationScopedFollowUps = useMemo(() => {
    const activeLeadIds = new Set(leads.filter(l => !l.isDeleted).map(l => l.id));
    const activeFollowUps = followUps.filter(f => !f.leadId || activeLeadIds.has(f.leadId));
    if (locationFilter === 'ALL') return activeFollowUps;
    return activeFollowUps.filter(f => {
      const matchLead = leads.find(l => l.id === f.leadId);
      return matchLead ? matchesLeadLocation(matchLead, locationFilter) : false;
    });
  }, [followUps, leads, locationFilter]);

  // Location scoped customers
  const locationScopedCustomers = useMemo(() => {
    if (locationFilter === 'ALL') return customers;
    const target = locationFilter.toLowerCase().trim();
    return customers.filter(c => {
      const city = (c.billingAddress?.city || '').toLowerCase().trim();
      const state = (c.billingAddress?.state || '').toLowerCase().trim();
      const address = (c.billingAddress?.street || '').toLowerCase().trim();
      return city === target || state === target || city.includes(target) || address.includes(target);
    });
  }, [customers, locationFilter]);

  // Location scoped opportunities
  const locationScopedOpportunities = useMemo(() => {
    if (locationFilter === 'ALL') return opportunities;
    return opportunities.filter(o => {
      const matchLead = leads.find(l => l.id === o.leadId);
      if (matchLead) return matchesLeadLocation(matchLead, locationFilter);
      return (o.customerName || '').toLowerCase().includes(locationFilter.toLowerCase().trim());
    });
  }, [opportunities, leads, locationFilter]);

  // Location scoped stats for CRMDashboardView
  const locationScopedStats = useMemo<CRMDashboardStats>(() => {
    const total = locationScopedLeads.length;
    const newCount = locationScopedLeads.filter(l => l.status === 'NEW').length;
    const hotCount = locationScopedLeads.filter(l => l.temperature === 'HOT').length;
    const wonCount = locationScopedLeads.filter(l => l.status === 'WON').length;
    const lostCount = locationScopedLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
    const openOpps = locationScopedLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
    
    const now = new Date();
    const todayStr = now.toDateString();
    const followUpsToday = locationScopedFollowUps.filter(f => {
      if (!f.scheduledAt) return false;
      const d = new Date(f.scheduledAt);
      return !isNaN(d.getTime()) && d.toDateString() === todayStr && f.status === 'SCHEDULED';
    }).length;

    const overdueFollowUps = locationScopedFollowUps.filter(f => {
      if (f.status === 'OVERDUE') return true;
      if (f.status === 'SCHEDULED' && f.scheduledAt) {
        const d = new Date(f.scheduledAt);
        return !isNaN(d.getTime()) && d < now;
      }
      return false;
    }).length;

    const conversionRate = total > 0 ? Number(((wonCount / total) * 100).toFixed(1)) : 0;

    return {
      totalLeads: total,
      newLeads: newCount,
      hotLeads: hotCount,
      followUpsToday,
      overdueFollowUps,
      openOpportunities: openOpps,
      wonLeads: wonCount,
      lostLeads: lostCount,
      conversionRate,
    };
  }, [locationScopedLeads, locationScopedFollowUps]);

  // Active filter state detection & reset
  const hasActiveFilters = 
    locationFilter !== 'ALL' ||
    statusFilter !== 'ALL' ||
    systemTypeFilter !== 'ALL' ||
    sourceFilter !== 'ALL' ||
    priorityFilter !== 'ALL' ||
    assigneeFilter !== 'ALL' ||
    tempFilter !== 'ALL' ||
    monthFilter !== 'ALL' ||
    yearFilter !== 'ALL' ||
    dateRangeFilter !== 'ALL' ||
    Boolean(searchTerm.trim());

  const handleClearAllFilters = () => {
    setLocationFilter('ALL');
    setStatusFilter('ALL');
    setSystemTypeFilter('ALL');
    setSourceFilter('ALL');
    setPriorityFilter('ALL');
    setAssigneeFilter('ALL');
    setTempFilter('ALL');
    setMonthFilter('ALL');
    setYearFilter('ALL');
    setDateRangeFilter('ALL');
    setSearchTerm('');
    setCurrentPage(1);
  };

  // Base filtered leads: applies Location, Temperature, Source, Priority, Assignee, Month/Year, DateRange, Search
  // (Excludes statusFilter so each status KPI card shows accurate live counts matching current filter criteria)
  const baseFilteredLeads = useMemo(() => {
    let result = [...roleScopedLeads];

    // 1. Location filter
    if (locationFilter !== 'ALL') {
      result = result.filter(l => matchesLeadLocation(l, locationFilter));
    }

    // 2. Month and Year filter (lead creation date)
    if (monthFilter !== 'ALL' || yearFilter !== 'ALL') {
      result = result.filter(l => {
        const dStr = l.createdDate || l.createdAt;
        if (!dStr) return false;
        const d = new Date(dStr);
        if (isNaN(d.getTime())) return false;
        if (monthFilter !== 'ALL' && d.getMonth() !== monthFilter) return false;
        if (yearFilter !== 'ALL' && d.getFullYear() !== yearFilter) return false;
        return true;
      });
    }

    // 3. Date Range filter
    if (dateRangeFilter !== 'ALL') {
      const now = new Date();
      result = result.filter(l => {
        const dStr = l.createdDate || l.createdAt;
        if (!dStr) return false;
        const d = new Date(dStr);
        if (isNaN(d.getTime())) return false;

        if (dateRangeFilter === 'TODAY') {
          return d.toDateString() === now.toDateString();
        } else if (dateRangeFilter === 'THIS_WEEK') {
          const diffDays = Math.floor((now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24));
          return diffDays >= 0 && diffDays <= 7;
        } else if (dateRangeFilter === 'THIS_MONTH') {
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        } else if (dateRangeFilter === 'THIS_QUARTER') {
          const qNow = Math.floor(now.getMonth() / 3);
          const qLead = Math.floor(d.getMonth() / 3);
          return qNow === qLead && d.getFullYear() === now.getFullYear();
        }
        return true;
      });
    }

    // 4. Search query
    if (debouncedSearchTerm.trim()) {
      const q = debouncedSearchTerm.toLowerCase();
      result = result.filter(l => 
        getCanonicalCustomerName(l).toLowerCase().includes(q) ||
        (l.contactPerson || '').toLowerCase().includes(q) ||
        (l.name || '').toLowerCase().includes(q) ||
        (l.ebConsumerName || '').toLowerCase().includes(q) ||
        (l.companyName || '').toLowerCase().includes(q) ||
        (l.leadNumber || '').toLowerCase().includes(q) ||
        (l.phone || '').includes(q) ||
        (l.city || '').toLowerCase().includes(q) ||
        (l.discomDetails?.discomConsumerNumber || '').includes(q) ||
        (l.requirement || '').toLowerCase().includes(q)
      );
    }

    // 5. Source filter (flexible fuzzy matching across uppercase codes and full labels)
    if (sourceFilter !== 'ALL') {
      const normFilter = sourceFilter.toUpperCase().replace(/[^A-Z0-9]/g, '');
      result = result.filter(l => {
        const rawSrc = (l.source || '').trim();
        if (!rawSrc) return false;
        const normSrc = rawSrc.toUpperCase().replace(/[^A-Z0-9]/g, '');

        if (normSrc.includes(normFilter) || normFilter.includes(normSrc)) return true;

        if (normFilter === 'DIGITAL' && normSrc.includes('DIGITAL')) return true;
        if ((normFilter === 'WALKIN' || normFilter === 'WALK_IN') && normSrc.includes('WALK')) return true;
        if ((normFilter === 'COLDCALL' || normFilter === 'COLD_CALL') && normSrc.includes('COLD')) return true;
        if ((normFilter === 'GOVTPORTAL' || normFilter === 'GOVT' || normFilter === 'SUBSIDY') && (normSrc.includes('GOVT') || normSrc.includes('SUBSIDY'))) return true;
        if (normFilter === 'WEBSITE' && normSrc.includes('WEB')) return true;
        if (normFilter === 'REFERRAL' && normSrc.includes('REFER')) return true;
        if (normFilter === 'EXHIBITION' && normSrc.includes('EXHIBIT')) return true;
        if (normFilter === 'PARTNER' && normSrc.includes('PARTNER')) return true;
        if (normFilter === 'OTHER' && normSrc.includes('OTHER')) return true;

        return false;
      });
    }

    // 6. Temperature filter (e.g. HOT shows ONLY hot leads, WARM includes system defaults)
    if (tempFilter !== 'ALL') {
      const tf = tempFilter.toUpperCase().trim();
      result = result.filter(l => {
        const rawTemp = (l.temperature || '').toUpperCase().trim();
        if (tf === 'HOT') return rawTemp === 'HOT';
        if (tf === 'COLD') return rawTemp === 'COLD';
        if (tf === 'WARM') return rawTemp === 'WARM' || !rawTemp; // WARM is the system default
        return rawTemp === tf;
      });
    }

    // 7. Priority filter (e.g. HIGH shows ONLY high priority, MEDIUM includes system defaults)
    if (priorityFilter !== 'ALL') {
      const pf = priorityFilter.toUpperCase().trim();
      result = result.filter(l => {
        const rawPri = (l.priority || '').toUpperCase().trim();
        if (pf === 'HIGH') return rawPri === 'HIGH';
        if (pf === 'LOW') return rawPri === 'LOW';
        if (pf === 'MEDIUM') return rawPri === 'MEDIUM' || !rawPri; // MEDIUM is the system default
        return rawPri === pf;
      });
    }

    // 8. Assignee filter (matches by UID, email, or team member name across all assignment fields)
    if (assigneeFilter !== 'ALL') {
      const targetUser = teamMembers.find(u => u.uid === assigneeFilter || u.id === assigneeFilter);
      const targetUid = assigneeFilter.toLowerCase().trim();
      const targetEmail = (targetUser?.email || '').toLowerCase().trim();
      const targetName = (targetUser?.name || targetUser?.displayName || '').toLowerCase().trim();

      result = result.filter(l => {
        // Direct UID check across all assignee roles
        if (l.assignedTo && l.assignedTo.toLowerCase().trim() === targetUid) return true;
        if (l.salesExecutiveId && l.salesExecutiveId.toLowerCase().trim() === targetUid) return true;
        if (l.technicalEngineerId && l.technicalEngineerId.toLowerCase().trim() === targetUid) return true;
        if (l.assignedTechnicalId && l.assignedTechnicalId.toLowerCase().trim() === targetUid) return true;
        if (l.telecallingDetails?.assignedSalespersonId && l.telecallingDetails.assignedSalespersonId.toLowerCase().trim() === targetUid) return true;

        // Email matching
        if (targetEmail) {
          if (l.assignedToEmail && l.assignedToEmail.toLowerCase().trim() === targetEmail) return true;
          if (l.assignedTo && l.assignedTo.toLowerCase().trim() === targetEmail) return true;
        }

        // Full name matching
        if (targetName) {
          const aName = (l.assignedToName || '').toLowerCase().trim();
          const sName = (l.salesExecutiveName || '').toLowerCase().trim();
          const tName = (l.technicalEngineerName || l.assignedTechnicalName || '').toLowerCase().trim();
          if (aName && (aName.includes(targetName) || targetName.includes(aName))) return true;
          if (sName && (sName.includes(targetName) || targetName.includes(sName))) return true;
          if (tName && (tName.includes(targetName) || targetName.includes(tName))) return true;
        }

        return false;
      });
    }

    // 9. System Type filter (accurate matching across all known system types)
    if (systemTypeFilter !== 'ALL') {
      const cleanFilter = systemTypeFilter.toLowerCase().replace(/[^a-z0-9]/g, '');
      result = result.filter(l => {
        const rawSysType = (l.systemType || l.technicalConfig?.systemType || l.productInterest || '').trim();
        if (!rawSysType) return false;
        const cleanSt = rawSysType.toLowerCase().replace(/[^a-z0-9]/g, '');

        // Direct / bidirectional substring match
        if (cleanSt.includes(cleanFilter) || cleanFilter.includes(cleanSt)) return true;

        // Semantic category matches
        if (cleanFilter.includes('offgrid') && cleanSt.includes('offgrid')) return true;
        if (cleanFilter.includes('ongrid') && cleanSt.includes('ongrid') && !cleanSt.includes('offgrid')) return true;
        if (cleanFilter.includes('hybrid') && cleanSt.includes('hybrid')) return true;
        if (cleanFilter.includes('heater') && cleanSt.includes('heater')) return true;
        if (cleanFilter.includes('streetlight') && (cleanSt.includes('streetlight') || cleanSt.includes('light'))) return true;
        if (cleanFilter.includes('heatpump') && (cleanSt.includes('heatpump') || cleanSt.includes('pump'))) return true;

        return false;
      });
    }

    return result;
  }, [
    roleScopedLeads, 
    locationFilter,  
    monthFilter, 
    yearFilter, 
    dateRangeFilter, 
    debouncedSearchTerm, 
    sourceFilter, 
    systemTypeFilter,
    tempFilter, 
    priorityFilter, 
    assigneeFilter
  ]);

  // Filtered & Sorted Leads across all combined filters (including statusFilter)
  const processedLeads = useMemo(() => {
    let result = [...baseFilteredLeads];

    // Status filter
    if (statusFilter !== 'ALL') {
      const sf = statusFilter.toUpperCase();
      if (sf === 'QUALIFIED') {
        result = result.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY');
      } else if (sf === 'LOST') {
        result = result.filter(l => l.status === 'LOST' || l.status === 'CLOSED');
      } else {
        result = result.filter(l => l.status === sf);
      }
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
  }, [
    baseFilteredLeads, 
    statusFilter, 
    sortBy, 
    sortOrder
  ]);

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
      handleTabSelect('leads');
    }
  };

  const getTemperatureBadge = (temp: LeadTemperature) => {
    switch (temp) {
      case 'HOT':
        return 'border-rose-300 text-rose-600 bg-rose-50/60';
      case 'WARM':
        return 'border-amber-300 text-amber-600 bg-amber-50/60';
      case 'COLD':
        return 'border-sky-300 text-sky-600 bg-sky-50/60';
    }
  };

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case 'NEW':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'ASSIGNED':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'CONTACTED':
        return 'bg-cyan-50 text-cyan-700 border-cyan-200';
      case 'FOLLOW_UP':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'QUALIFIED':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'OPPORTUNITY':
        return 'bg-amber-50 text-amber-800 border-amber-300 font-bold';
      case 'WON':
        return 'bg-emerald-100 text-emerald-800 border-emerald-300 font-bold';
      case 'LOST':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'CLOSED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-50 text-slate-700 border-slate-200';
    }
  };

  return (
    <div className="space-y-4 px-4 py-3 select-none pb-20 max-w-[1536px] mx-auto text-slate-800">
      {/* CRM PAGE HEADER & ACTION BUTTONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/10 border border-amber-500/20 flex items-center justify-center text-amber-600 shrink-0">
            <Users className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 leading-tight">
              CRM & Sales Pipeline
            </h1>
          </div>
        </div>

        <div className="flex items-center flex-wrap gap-2.5">
          {/* Refresh Button - Circular Pill with Elevated Tactile Design */}
          <Button
            variant="icon"
            onClick={loadCRMData}
            title="Refresh CRM Data"
            icon={<RefreshCw className={`h-4 w-4 text-slate-700 ${loading ? 'animate-spin' : ''}`} />}
          />

          {/* Import Tools (Admin / Manager / Telecalling) */}
          {(isAdminOrManager || profile?.role === 'TELECALLING') && (
            <>
              {/* Import History Button */}
              <Button
                variant="secondary"
                onClick={() => setIsImportHistoryOpen(true)}
                title="View Lead Import Batch History & Error Logs"
                icon={<History className="h-4 w-4 text-amber-500 stroke-[2.2]" />}
              >
                Import History
              </Button>

              {/* Import Leads Button */}
              <Button
                variant="secondary"
                onClick={() => setIsImportModalOpen(true)}
                title="Admin Excel/CSV Lead Upload & Auto-Assignment"
                icon={<FileSpreadsheet className="h-4 w-4 text-amber-500 stroke-[2.2]" />}
              >
                Import Leads
              </Button>
            </>
          )}

          {/* Consolidated Export Excel CTA */}
          <Button
            variant="export"
            onClick={() => setIsReportExportModalOpen(true)}
            title="Configure and Export Leads Report to Excel (.xlsx)"
            icon={<FileSpreadsheet className="h-4 w-4 stroke-[2.5]" />}
          >
            Export Excel
          </Button>

          {/* New Solar Lead CTA Button */}
          <Button
            variant="primary"
            onClick={() => {
              setEditingLead(null);
              setIsLeadFormOpen(true);
            }}
            icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
          >
            New Solar Lead
          </Button>
        </div>
      </div>

      {/* 3. CONSOLIDATED CRM & LEADS NAVIGATION (6 WORKFLOW TABS) */}
      <div className="flex items-center gap-1 p-1 bg-slate-100/90 border border-slate-200/80 rounded-xl overflow-x-auto shadow-2xs">
        <button
          onClick={() => handleTabSelect('leads')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'leads'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Users className="h-3.5 w-3.5 text-amber-500" />
          <span>All Leads</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200/80 text-slate-700 font-bold">
            {processedLeads.length}
          </span>
        </button>

        {(hasPermission('TELECALLING_VIEW') || isAdminOrManager) && (
          <button
            onClick={() => handleTabSelect('calls')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
              activeTab === 'calls'
                ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
                : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
            }`}
          >
            <PhoneCall className="h-3.5 w-3.5 text-amber-500" />
            <span>Call Management</span>
            <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-amber-100 text-amber-800 font-bold">
              {locationScopedLeads.filter(l => l.workflowStage === 'TELECALLING' || l.status === 'NEW').length}
            </span>
          </button>
        )}

        <button
          onClick={() => handleTabSelect('followups')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'followups'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Clock className="h-3.5 w-3.5 text-amber-500" />
          <span>Follow-ups</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200/80 text-slate-700 font-bold">
            {locationScopedFollowUps.length}
          </span>
        </button>

        <button
          onClick={() => handleTabSelect('pipeline')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'pipeline'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Layers className="h-3.5 w-3.5 text-amber-500" />
          <span>Sales Pipeline</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200/80 text-slate-700 font-bold">
            {locationScopedLeads.length}
          </span>
        </button>

        <button
          onClick={() => handleTabSelect('surveys')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'surveys'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <ClipboardCheck className="h-3.5 w-3.5 text-purple-600" />
          <span>Site Surveys</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-purple-100 text-purple-800 font-bold">
            {locationScopedLeads.filter(l => Boolean(l.technicalEngineerId || l.siteSurveyChecklist || l.siteSurveyFormStatus)).length}
          </span>
        </button>

        <button
          onClick={() => handleTabSelect('customers')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'customers'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Building2 className="h-3.5 w-3.5 text-amber-500" />
          <span>Customer Profiles</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200/80 text-slate-700 font-bold">
            {locationScopedCustomers.length}
          </span>
        </button>

        <button
          onClick={() => handleTabSelect('opportunities')}
          className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ${
            activeTab === 'opportunities'
              ? 'bg-white text-slate-900 font-bold shadow-2xs border border-slate-200/60'
              : 'text-slate-600 hover:text-slate-900 hover:bg-white/50'
          }`}
        >
          <Briefcase className="h-3.5 w-3.5 text-amber-500" />
          <span>Opportunities</span>
          <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-slate-200/80 text-slate-700 font-bold">
            {locationScopedOpportunities.length}
          </span>
        </button>

        {isAdminOrManager && (
          <button
            onClick={() => handleTabSelect('recycle-bin')}
            className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer ml-auto ${
              activeTab === 'recycle-bin'
                ? 'bg-rose-50 text-rose-700 font-bold shadow-2xs border border-rose-200'
                : 'text-rose-600 hover:text-rose-800 hover:bg-rose-50/50'
            }`}
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-500" />
            <span>Recycle Bin</span>
          </button>
        )}
      </div>

      {/* 5. TAB CONTENTS */}
      {/* TAB 1: DASHBOARD & ANALYTICS (Preserved for analytics URL deep links) */}
      {activeTab === 'dashboard' && (
        <CRMDashboardView
          stats={locationScopedStats || dashboardStats}
          recentLeads={locationScopedLeads}
          upcomingFollowUps={locationScopedFollowUps.filter(f => f.status === 'SCHEDULED')}
          teamMembers={teamMembers}
          selectedLocation={locationFilter}
          onSelectLead={(l) => setSelectedLeadForDetail(l)}
          onNavigateTab={(t, status) => {
            if (status) {
              setStatusFilter(status);
              setCurrentPage(1);
            }
            handleTabSelect(t);
          }}
        />
      )}

      {/* TAB 2: CALL MANAGEMENT (Integrated Telecalling Workflow) */}
      {activeTab === 'calls' && (
        <TelecallingDashboardView
          leads={locationScopedLeads}
          quotations={quotations}
          teamMembers={teamMembers}
          currentUser={currentUser}
          onOpenLead={(l) => setSelectedLeadForDetail(l)}
          onEditLead={(l) => {
            setEditingLead(l);
            setIsLeadFormOpen(true);
          }}
          onScheduleFollowUp={(l) => setFollowUpTargetLead(l)}
          onLeadUpdated={(updated) => handleLeadSaved(updated)}
          onRefresh={loadCRMData}
        />
      )}

      {/* TAB 4: SALES PIPELINE (10-Stage Lifecycle Progression) */}
      {activeTab === 'pipeline' && (
        <SalesPipelineBoard
          leads={locationScopedLeads}
          quotations={quotations}
          onSelectLead={(l) => setSelectedLeadForDetail(l)}
        />
      )}

      {/* TAB 2: LEADS MANAGEMENT (KANBAN OR TABLE) */}
      {activeTab === 'leads' && (
        <div className="space-y-4">
          {/* =================================================================== */}
          {/* 1. KPI SECTION (7 Compact Metrics Cards with 2-Way Filter Sync) */}
          {/* =================================================================== */}
          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
            {/* Total Leads (Clicking shows whole kanban view & resets status filter to ALL) */}
            <div 
              onClick={() => { setStatusFilter('ALL'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'ALL' ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Click to view all stages across the complete Kanban pipeline"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Total Leads</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
                <span>↑ +12% vs last mo</span>
              </div>
            </div>

            {/* New Leads */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'NEW' ? 'ALL' : 'NEW'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'NEW' ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by New Leads (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center shrink-0">
                  <Sparkles className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">New Leads</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'NEW').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
                <span>↑ 28% this week</span>
              </div>
            </div>

            {/* Contacted */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'CONTACTED' ? 'ALL' : 'CONTACTED'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'CONTACTED' ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by Contacted Leads (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                  <Phone className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Contacted</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'CONTACTED').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
                <span>↑ 8% this week</span>
              </div>
            </div>

            {/* Follow-up */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'FOLLOW_UP' ? 'ALL' : 'FOLLOW_UP'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'FOLLOW_UP' ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by Follow-up Leads (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                  <Clock className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Follow-up</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'FOLLOW_UP').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-rose-600 font-semibold pt-1">
                <span>-5% this week</span>
              </div>
            </div>

            {/* Qualified */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'QUALIFIED' || statusFilter === 'OPPORTUNITY' ? 'ALL' : 'QUALIFIED'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                (statusFilter === 'QUALIFIED' || statusFilter === 'OPPORTUNITY') ? 'border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by Qualified Leads (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                  <Briefcase className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Qualified</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
                <span>+ 20% this mo</span>
              </div>
            </div>

            {/* Won */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'WON' ? 'ALL' : 'WON'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                statusFilter === 'WON' ? 'border-emerald-500 ring-2 ring-emerald-500/20 bg-emerald-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by Won Deals (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                  <Building2 className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Won</span>
              </div>
              <div className="text-2xl font-bold font-sans text-emerald-600 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'WON').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-emerald-600 font-semibold pt-1">
                <span>↑ 18% this month</span>
              </div>
            </div>

            {/* Lost */}
            <div 
              onClick={() => { setStatusFilter(statusFilter === 'LOST' || statusFilter === 'CLOSED' ? 'ALL' : 'LOST'); setCurrentPage(1); }}
              className={`bg-white rounded-xl p-3 border shadow-2xs hover:shadow-xs transition-all cursor-pointer flex flex-col justify-between ${
                (statusFilter === 'LOST' || statusFilter === 'CLOSED') ? 'border-rose-500 ring-2 ring-rose-500/20 bg-rose-50/20' : 'border-slate-200/90 hover:border-slate-300'
              }`}
              title="Filter by Lost Leads (Click again to show all stages)"
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className="w-7 h-7 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                  <Users className="h-4 w-4" />
                </div>
                <span className="text-[11px] font-semibold text-slate-500">Lost</span>
              </div>
              <div className="text-2xl font-bold font-sans text-slate-900 tracking-tight my-1">
                <CountingNumber number={baseFilteredLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length} inView />
              </div>
              <div className="flex items-center justify-between text-[10px] text-rose-600 font-semibold pt-1">
                <span>-10% this month</span>
              </div>
            </div>
          </div>

          {/* =================================================================== */}
          {/* 2. ONE UNIFIED FILTER TOOLBAR */}
          {/* =================================================================== */}
          <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs space-y-2.5">
            {/* Top Row: Location + Month/Year + Date Range + Search + Sort */}
            <div className="flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex flex-wrap items-center gap-2 flex-1 min-w-[280px]">
                {/* 1. Global Searchable Location Dropdown */}
                <GlobalLocationDropdown
                  selectedLocation={locationFilter}
                  onLocationChange={(loc) => {
                    setLocationFilter(loc);
                    setCurrentPage(1);
                  }}
                  availableLocations={availableLocations}
                  locationCounts={locationCounts}
                  totalLeadsCount={leads.length}
                />

                {/* 2. Month & Year Selectors */}
                <div className="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2 h-8 text-xs shadow-2xs">
                  <Calendar className="h-3.5 w-3.5 text-slate-400 shrink-0" />
                  <select
                    value={monthFilter === 'ALL' ? 'ALL' : String(monthFilter)}
                    onChange={(e) => {
                      setMonthFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-xs text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                  >
                    <option value="ALL">All Months</option>
                    {MONTH_NAMES.map((m, idx) => (
                      <option key={m} value={idx}>{m}</option>
                    ))}
                  </select>

                  <select
                    value={yearFilter === 'ALL' ? 'ALL' : String(yearFilter)}
                    onChange={(e) => {
                      setYearFilter(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value));
                      setCurrentPage(1);
                    }}
                    className="bg-transparent text-xs text-slate-700 font-medium focus:outline-hidden cursor-pointer"
                  >
                    <option value="ALL">All Years</option>
                    <option value="2027">2027</option>
                    <option value="2026">2026</option>
                    <option value="2025">2025</option>
                    <option value="2024">2024</option>
                  </select>
                </div>

                {/* 3. Date Range Selector */}
                <select
                  value={dateRangeFilter}
                  onChange={(e) => {
                    setDateRangeFilter(e.target.value as any);
                    setCurrentPage(1);
                  }}
                  className="h-8 px-2.5 rounded-lg bg-white border border-slate-200 text-xs text-slate-700 font-medium focus:outline-hidden focus:border-amber-500 shadow-2xs cursor-pointer"
                >
                  <option value="ALL">Date Range</option>
                  <option value="TODAY">Today</option>
                  <option value="THIS_WEEK">This Week</option>
                  <option value="THIS_MONTH">This Month</option>
                  <option value="THIS_QUARTER">This Quarter</option>
                </select>

                {/* 4. Unified Search Input */}
                <div className="relative min-w-[220px] max-w-md flex-1">
                  <Search className="absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400 pointer-events-none" />
                  <input
                    type="text"
                    value={searchTerm}
                    onChange={(e) => {
                      setSearchTerm(e.target.value);
                      setCurrentPage(1);
                    }}
                    placeholder="Search leads by name, phone, company, city, DISCOM..."
                    className="w-full h-8 pl-8 pr-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 placeholder:text-slate-400 focus:outline-hidden focus:border-amber-500 shadow-2xs"
                  />
                </div>
              </div>

              {/* Sort Controls */}
              <div className="flex items-center gap-1.5 text-xs shrink-0">
                <span className="text-[11px] text-slate-500 font-medium">Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="h-8 px-2 text-xs bg-white text-slate-700 border border-slate-200 rounded-lg font-medium focus:outline-hidden cursor-pointer shadow-2xs"
                >
                  <option value="createdAt">Created Date</option>
                  <option value="estimatedValue">Deal Value</option>
                  <option value="nextFollowUpDate">Next Follow-up</option>
                </select>
                <button
                  type="button"
                  onClick={() => setSortOrder(prev => prev === 'asc' ? 'desc' : 'asc')}
                  className="h-8 w-8 rounded-lg bg-white text-slate-500 hover:text-slate-800 border border-slate-200 flex items-center justify-center transition-colors cursor-pointer shadow-2xs"
                  title={`Sort direction: ${sortOrder === 'asc' ? 'Ascending' : 'Descending'}`}
                >
                  <ArrowUpDown className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {/* Bottom Row: Detailed Attribute Filters & Clear Action */}
            <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-slate-100 text-xs">
              <span className="text-[11px] font-semibold text-slate-600 flex items-center gap-1">
                <Filter className="h-3 w-3 text-slate-400" /> Filters:
              </span>

              {/* Status Filter */}
              <select
                value={statusFilter}
                onChange={(e) => {
                  setStatusFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="NEW">New Leads</option>
                <option value="ASSIGNED">Assigned</option>
                <option value="CONTACTED">Contacted</option>
                <option value="FOLLOW_UP">Follow-up</option>
                <option value="QUALIFIED">Qualified</option>
                <option value="WON">Won</option>
                <option value="LOST">Lost</option>
              </select>

              {/* System Type Filter */}
              <select
                value={systemTypeFilter}
                onChange={(e) => {
                  setSystemTypeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All System Types</option>
                <option value="Off-Grid (Battery Only)">Off-Grid (Battery Only)</option>
                <option value="Solar Heater">Solar Heater</option>
                <option value="Solar Street Light">Solar Street Light</option>
                <option value="Heat Pump">Heat Pump</option>
                <option value="On-Grid (Net Meter)">On-Grid (Net Meter)</option>
                <option value="Hybrid (Battery + Grid)">Hybrid (Battery + Grid)</option>
              </select>

              {/* Temperature Filter */}
              <select
                value={tempFilter}
                onChange={(e) => {
                  setTempFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Temperature</option>
                <option value="HOT">HOT</option>
                <option value="WARM">WARM</option>
                <option value="COLD">COLD</option>
              </select>

              {/* Source Filter */}
              <select
                value={sourceFilter}
                onChange={(e) => {
                  setSourceFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Sources</option>
                <option value="DIGITAL">Digital Ads</option>
                <option value="WEBSITE">Website</option>
                <option value="REFERRAL">Referral</option>
                <option value="WALK_IN">Walk-in</option>
                <option value="COLD_CALL">Cold Call</option>
                <option value="EXHIBITION">Exhibition</option>
                <option value="PARTNER">Partner</option>
                <option value="GOVT_PORTAL">Govt Subsidy Portal</option>
                <option value="OTHER">Other</option>
              </select>

              {/* Priority Filter */}
              <select
                value={priorityFilter}
                onChange={(e) => {
                  setPriorityFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Priorities</option>
                <option value="HIGH">HIGH</option>
                <option value="MEDIUM">MEDIUM</option>
                <option value="LOW">LOW</option>
              </select>

              {/* Salesperson Filter */}
              <select
                value={assigneeFilter}
                onChange={(e) => {
                  setAssigneeFilter(e.target.value);
                  setCurrentPage(1);
                }}
                className="h-7 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Salespeople</option>
                {teamMembers.map(u => (
                  <option key={u.uid} value={u.uid}>
                    {u.name || u.displayName}
                  </option>
                ))}
              </select>

              {/* Clear Filters CTA */}
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={handleClearAllFilters}
                  className="text-[11px] font-semibold text-amber-600 hover:underline ml-auto cursor-pointer"
                >
                  Clear Filters
                </button>
              )}
            </div>
          </div>

          {/* =================================================================== */}
          {/* 3. LEAD MANAGEMENT SECTION */}
          {/* =================================================================== */}
          <div className="space-y-3">
            {/* Section Header with ONLY ONE View Selector */}
            <div className="bg-white rounded-xl border border-slate-200/90 p-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0 shadow-2xs">
                  <Users className="h-4.5 w-4.5" />
                </div>
                <div>
                  <h2 className="text-lg font-bold text-slate-900 tracking-tight leading-tight">
                    CRM & Leads
                  </h2>
                  <p className="text-xs text-slate-500">
                    Manage and track your solar leads across the entire sales pipeline
                  </p>
                </div>
              </div>

              {/* ONLY ONE View Selector: Kanban vs Table */}
              <div className="flex items-center rounded-lg border border-slate-200 bg-slate-100/80 p-0.5 shrink-0 self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setLeadViewMode('kanban')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    leadViewMode === 'kanban'
                      ? 'bg-blue-600 text-white shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                  title="Kanban Board View"
                >
                  <LayoutGrid className="h-3.5 w-3.5" />
                  <span>Kanban</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLeadViewMode('table')}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer ${
                    leadViewMode === 'table'
                      ? 'bg-blue-600 text-white shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                  }`}
                  title="Table View"
                >
                  <Table className="h-3.5 w-3.5" />
                  <span>Table</span>
                </button>
              </div>
            </div>

            {/* Active Stage Filter Helper Banner */}
            {statusFilter !== 'ALL' && (
              <div className="flex items-center justify-between gap-2 px-3.5 py-2 bg-blue-50/90 border border-blue-200/80 rounded-xl text-xs text-blue-800 shadow-2xs">
                <div className="flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />
                  <span className="font-semibold">
                    Viewing stage: <span className="font-bold underline">{statusFilter}</span> ({processedLeads.length} {processedLeads.length === 1 ? 'lead' : 'leads'})
                  </span>
                </div>
                <button 
                  type="button"
                  onClick={() => {
                    setStatusFilter('ALL');
                    setCurrentPage(1);
                  }}
                  className="font-bold text-blue-600 hover:text-blue-900 bg-white hover:bg-blue-100/50 border border-blue-200 px-2.5 py-1 rounded-md text-[11px] transition-colors cursor-pointer shadow-2xs"
                >
                  Show Whole Kanban View (All Stages)
                </button>
              </div>
            )}

            {/* Content: Kanban Board or Table */}
            {leadViewMode === 'kanban' ? (
              <LeadKanbanBoard
                leads={leads}
                filteredLeads={processedLeads}
                statusFilter={statusFilter}
                onResetStatusFilter={() => setStatusFilter('ALL')}
                hideHeaderAndFilters={true}
                loading={loading}
                onSelectLead={(l) => setSelectedLeadForDetail(l)}
                onLeadUpdated={handleLeadSaved}
                onRequestStatusTransition={(lead, targetStatus) => {
                  setStatusTransitionTarget({ lead, targetStatus });
                }}
                currentUser={currentUser}
                teamMembers={teamMembers}
                canDeleteLead={profile?.role === 'ADMIN'}
                onDeleteLead={async (lead) => {
                  if (currentUser.role !== 'ADMIN') {
                    alert('Unauthorized: Only administrators can delete leads.');
                    return;
                  }
                  if (window.confirm(`Are you sure you want to delete lead ${lead.leadNumber} (${lead.contactPerson})? This will also delete all associated quotations, sales orders, invoices, and related records.`)) {
                    try {
                      await crmService.deleteLead(lead.id, currentUser);
                      setLeads(prev => prev.filter(l => l.id !== lead.id));
                    } catch (err: any) {
                      alert(`Failed to delete lead: ${err?.message || 'Error'}`);
                    }
                  }
                }}
                onOpenSalesOrderForm={(l) => {
                  setSelectedLeadForSalesOrderForm(l);
                }}
                onOpenTransferTechnical={(l) => {
                  setSelectedLeadForTechnicalTransfer(l);
                }}
                onOpenSiteSurvey={(l) => {
                  setSelectedLeadForSiteSurvey(l);
                }}
                onPrepareQuotation={(l) => {
                  setSelectedLeadForQuotation(l);
                }}
                canPrepareQuotation={hasPermission('QUOTATION_CREATE')}
                onViewModeChange={(mode) => {
                  if (mode === 'table') {
                    setLeadViewMode('table');
                  } else {
                    setLeadViewMode('kanban');
                  }
                }}
                onAddLead={() => {
                  setEditingLead(null);
                  setIsLeadFormOpen(true);
                }}
                locationFilter={locationFilter}
                onLocationChange={setLocationFilter}
              />
            ) : (
              /* DENSE ENTERPRISE LEAD TABLE (9 COLUMNS MATCHING SCREENSHOT) */
              <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 text-slate-500 border-b border-slate-200 text-[11px] font-bold">
                    <tr>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[85px]">Lead ID</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider min-w-[170px]">Customer & Phone</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider min-w-[140px]">System Type</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider min-w-[130px]">Location & DISCOM</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[110px]">Source</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider min-w-[170px]">Workflow Stage</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[130px]">Assigned To</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[150px]">Last Activity</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[115px]">Next Follow-up</th>
                      <th className="py-2.5 px-3.5 font-bold uppercase tracking-wider w-[90px]">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {paginatedLeads.map((lead) => {
                      const p2Complete = lead.salesOrderFormStatus === 'COMPLETED';
                      const p3Complete = lead.siteSurveyFormStatus === 'COMPLETED';
                      const latestAct = lead.activities?.[0];

                      return (
                        <tr
                          key={lead.id}
                          onClick={() => setSelectedLeadForDetail(lead)}
                          className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                        >
                          {/* Col 1: Lead ID */}
                          <td className="py-3 px-3.5 align-top">
                            <span className="font-mono font-bold text-amber-600 text-[11px] leading-tight block break-words max-w-[75px]">
                              {lead.leadNumber}
                            </span>
                          </td>

                          {/* Col 2: Customer / Company + Phone */}
                          <td className="py-3 px-3.5 align-top">
                            <div className="font-bold text-slate-900 group-hover:text-amber-600 transition-colors">
                              {getCanonicalCustomerName(lead)}
                            </div>
                            {lead.companyName && lead.companyName !== getCanonicalCustomerName(lead) && (
                              <div className="text-[11px] text-slate-500 font-normal">
                                {lead.companyName}
                              </div>
                            )}
                            <div className="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 font-mono">
                              <Phone className="h-3 w-3 text-slate-400 shrink-0" />
                              <span>{lead.phone}</span>
                            </div>
                          </td>

                          {/* Col 3: System Type */}
                          <td className="py-3 px-3.5 align-top">
                            <span className="inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200/80 whitespace-nowrap">
                              {lead.systemType || lead.technicalConfig?.systemType || 'On-Grid (Net Meter)'}
                            </span>
                          </td>

                          {/* Col 4: Location & DISCOM */}
                          <td className="py-3 px-3.5 align-top text-slate-700 text-xs font-medium">
                            <div>{lead.city}, {lead.state}</div>
                            <div className="text-[10px] text-slate-500 font-mono">
                              {lead.discomDetails?.discomName || '—'}
                            </div>
                          </td>

                          {/* Col 5: Lead Source */}
                          <td className="py-3 px-3.5 align-top text-slate-700 text-[11px]">
                            {lead.source || '—'}
                          </td>

                          {/* Col 6: Current Workflow Stage */}
                          <td className="py-3 px-3.5 align-top">
                            <div className="text-[11px] font-bold text-slate-800 mb-1">
                              {(lead.workflowStage || 'TELECALLING').replace(/_/g, ' ')}
                            </div>
                            <div className="flex flex-wrap items-center gap-1">
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${
                                p2Complete 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold' 
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                SO: {p2Complete ? 'Done' : 'Pending'}
                              </span>
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-mono border ${
                                p3Complete 
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200 font-semibold' 
                                  : 'bg-slate-50 text-slate-500 border-slate-200'
                              }`}>
                                Survey: {p3Complete ? 'Done' : 'Pending'}
                              </span>
                            </div>
                          </td>

                          {/* Col 7: Assigned Person */}
                          <td className="py-3 px-3.5 align-top">
                            <span className="text-slate-800 font-medium text-xs block leading-tight">
                              {lead.assignedToName || <span className="text-slate-400 italic">Telecalling Queue</span>}
                            </span>
                            {lead.technicalEngineerName && (
                              <span className="text-[10px] text-purple-700 block mt-0.5">
                                Tech: {lead.technicalEngineerName}
                              </span>
                            )}
                          </td>

                          {/* Col 8: Last Activity */}
                          <td className="py-3 px-3.5 align-top text-[11px] text-slate-600">
                            {latestAct ? (
                              <div className="line-clamp-2" title={latestAct.description}>
                                <span className="font-semibold text-slate-800">{latestAct.title}</span>
                              </div>
                            ) : (
                              <span className="text-slate-400 italic">Lead created</span>
                            )}
                          </td>

                          {/* Col 9: Next Follow-up */}
                          <td className="py-3 px-3.5 align-top text-[11px] font-mono text-slate-600">
                            {lead.nextFollowUpDate
                              ? new Date(lead.nextFollowUpDate).toLocaleDateString('en-IN')
                              : '—'}
                          </td>

                          {/* Col 10: Status & Temp */}
                          <td className="py-3 px-3.5 align-top space-y-1">
                            <span className={`inline-block px-2 py-0.5 rounded-md text-[10px] font-bold border ${getStatusBadge(lead.status)}`}>
                              {lead.status}
                            </span>
                            {lead.temperature && (
                              <span className={`block w-fit px-1.5 py-0.2 rounded-full text-[9px] font-bold border ${getTemperatureBadge(lead.temperature)}`}>
                                {lead.temperature}
                              </span>
                            )}
                          </td>
                        </tr>
                      );
                    })}

                    {paginatedLeads.length === 0 && (
                      <tr>
                        <td colSpan={10} className="py-12 text-center text-slate-400 text-xs">
                          No leads found matching current criteria.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>

              {/* Table Footer & Pagination */}
              <div className="px-4 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between text-xs">
                <span className="text-slate-500 font-normal">
                  Showing {processedLeads.length > 0 ? (currentPage - 1) * itemsPerPage + 1 : 0} to{' '}
                  {Math.min(currentPage * itemsPerPage, processedLeads.length)} of {processedLeads.length} leads
                </span>
                <div className="flex items-center gap-1 text-slate-600">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="p-1 rounded text-slate-400 hover:text-slate-700 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    title="Previous page"
                  >
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="px-2 font-medium text-slate-700 text-xs">
                    Page {currentPage} of {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                    disabled={currentPage === totalPages}
                    className="p-1 rounded text-slate-600 hover:text-slate-900 disabled:opacity-30 cursor-pointer disabled:cursor-not-allowed"
                    title="Next page"
                  >
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
      )}

      {/* TAB 3: FOLLOW-UPS HUB */}
      {activeTab === 'followups' && (
        <FollowUpsView
          followUps={locationScopedFollowUps}
          onRefresh={loadCRMData}
          currentUser={currentUser}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {/* TAB: SITE SURVEYS & MEDIA MANAGEMENT */}
      {activeTab === 'surveys' && (
        <SiteSurveysDashboardView
          leads={locationScopedLeads}
          teamMembers={teamMembers}
          currentUser={currentUser}
          onOpenSiteSurvey={(lead) => {
            setSelectedLeadForSiteSurvey(lead);
          }}
          onSelectLead={(lead) => {
            setSelectedLeadForDetail(lead);
          }}
          onRefresh={loadCRMData}
        />
      )}

      {/* TAB 4: CUSTOMER PROFILES */}
      {activeTab === 'customers' && (
        <CustomersView
          customers={locationScopedCustomers}
          onRefresh={loadCRMData}
          organizationId={organizationId}
          currentUser={currentUser}
          teamMembers={teamMembers}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {/* TAB 5: OPPORTUNITIES */}
      {activeTab === 'opportunities' && (
        <OpportunitiesView
          opportunities={locationScopedOpportunities}
          onRefresh={loadCRMData}
          currentUser={currentUser}
          onSelectLeadById={handleSelectLeadById}
        />
      )}

      {/* TAB 6: RECYCLE BIN (Admin/Manager Soft Delete Management) */}
      {activeTab === 'recycle-bin' && isAdminOrManager && (
        <RecycleBinView
          organizationId={organizationId}
          currentUser={currentUser}
          onLeadRestored={() => {
            loadCRMData();
          }}
          onViewLead={(lead) => {
            setSelectedLeadForDetail(lead);
          }}
        />
      )}

      {/* ================================================================= */}
      {/* ALL MODALS PRESERVED AND HOOKED */}
      {/* ================================================================= */}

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
          onOpenSalesOrderForm={(lead) => {
            setSelectedLeadForSalesOrderForm(lead);
          }}
          onOpenTransferTechnical={(lead) => {
            setSelectedLeadForTechnicalTransfer(lead);
          }}
          onOpenSiteSurvey={(lead) => {
            setSelectedLeadForSiteSurvey(lead);
          }}
          onPrepareQuotation={(lead) => {
            setSelectedLeadForQuotation(lead);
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

      {/* 8. Sales Order Form (Image 1) Modal */}
      {selectedLeadForSalesOrderForm && (
        <SalesOrderFormModal
          isOpen={true}
          onClose={() => setSelectedLeadForSalesOrderForm(null)}
          lead={selectedLeadForSalesOrderForm}
          currentUser={currentUser}
          onSuccess={(updatedLead) => {
            handleLeadSaved(updatedLead);
            if (selectedLeadForDetail?.id === updatedLead.id) {
              setSelectedLeadForDetail(updatedLead);
            }
            setSelectedLeadForSalesOrderForm(null);
          }}
        />
      )}

      {/* 9. Technical Transfer Modal */}
      {selectedLeadForTechnicalTransfer && (
        <TechnicalTransferModal
          isOpen={true}
          onClose={() => setSelectedLeadForTechnicalTransfer(null)}
          lead={selectedLeadForTechnicalTransfer}
          teamMembers={teamMembers}
          currentUser={currentUser}
          onSuccess={(updatedLead) => {
            handleLeadSaved(updatedLead);
            if (selectedLeadForDetail?.id === updatedLead.id) {
              setSelectedLeadForDetail(updatedLead);
            }
            setSelectedLeadForTechnicalTransfer(null);
          }}
        />
      )}

      {/* 10. Site Survey Checklist (Image 2) Modal */}
      {selectedLeadForSiteSurvey && (
        <SiteSurveyChecklistModal
          isOpen={true}
          onClose={() => setSelectedLeadForSiteSurvey(null)}
          lead={selectedLeadForSiteSurvey}
          currentUser={currentUser}
          onSuccess={(updatedLead) => {
            handleLeadSaved(updatedLead);
            if (selectedLeadForDetail?.id === updatedLead.id) {
              setSelectedLeadForDetail(updatedLead);
            }
            setSelectedLeadForSiteSurvey(null);
          }}
        />
      )}

      {/* 11. 5-Page Quotation Form Modal */}
      {selectedLeadForQuotation && (
        <QuotationFormModal
          isOpen={true}
          onClose={() => setSelectedLeadForQuotation(null)}
          initialLead={selectedLeadForQuotation}
          onSuccess={(createdQuotation) => {
            const updatedLead: Lead = {
              ...selectedLeadForQuotation,
              quotationId: createdQuotation.id,
              quotationNumber: createdQuotation.quotationNumber,
              isQuotationReady: true,
            };
            handleLeadSaved(updatedLead);
            if (selectedLeadForDetail?.id === updatedLead.id) {
              setSelectedLeadForDetail(updatedLead);
            }
            setSelectedLeadForQuotation(null);
            loadCRMData();
          }}
        />
      )}

      {/* 12. CRM Monthly Lead Report & Export Modal */}
      {isReportExportModalOpen && (
        <CRMReportExportModal
          isOpen={isReportExportModalOpen}
          onClose={() => setIsReportExportModalOpen(false)}
          leads={leads}
          followUps={followUps}
          teamMembers={teamMembers}
          initialLocation={locationFilter}
          initialSystemType={systemTypeFilter}
          initialStatus={statusFilter}
          initialAssignee={assigneeFilter}
          initialSource={sourceFilter}
          initialMonth={monthFilter}
          initialYear={yearFilter}
          organizationName="VIDEEP SOLAR SYSTEMS PVT LTD"
        />
      )}
    </div>
  );
};

export default CRMHubPage;
