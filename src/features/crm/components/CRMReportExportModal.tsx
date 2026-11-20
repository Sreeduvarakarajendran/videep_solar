import React, { useState, useMemo, useEffect } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  Download, 
  Calendar, 
  Filter,
  AlertTriangle,
  RotateCcw,
  Sparkles
} from 'lucide-react';
import { Lead, FollowUp, UserProfile } from '@/types';
import { exportToCSV } from '@/lib/exportUtils';
import { exportCRMExcelFile } from '../utils/crmExcelExport';
import { getCanonicalCustomerName } from '../utils/leadUtils';

export interface CRMReportExportModalProps {
  isOpen: boolean;
  onClose: () => void;
  leads: Lead[];
  followUps?: FollowUp[];
  teamMembers?: UserProfile[];
  initialLocation?: string;
  initialSystemType?: string;
  initialStatus?: string;
  initialAssignee?: string;
  initialSource?: string;
  initialMonth?: number | 'ALL';
  initialYear?: number | 'ALL';
  organizationName?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

export const SYSTEM_TYPE_FILTER_OPTIONS = [
  'ALL',
  'Off-Grid (Battery Only)',
  'Solar Heater',
  'Solar Street Light',
  'Heat Pump',
  'On-Grid (Net Meter)',
  'Hybrid (Battery + Grid)',
];

export const STATUS_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'ALL', label: 'All Statuses' },
  { value: 'NEW', label: 'New Leads' },
  { value: 'ASSIGNED', label: 'Assigned' },
  { value: 'CONTACTED', label: 'Contacted' },
  { value: 'FOLLOW_UP', label: 'Follow-up' },
  { value: 'QUALIFIED', label: 'Qualified' },
  { value: 'WON', label: 'Won' },
  { value: 'LOST', label: 'Lost' },
];

export const SOURCE_FILTER_OPTIONS = [
  { value: 'ALL', label: 'All Sources' },
  { value: 'Govt Subsidy Portal', label: 'Govt Subsidy Portal' },
  { value: 'Website', label: 'Website' },
  { value: 'Referral', label: 'Referral' },
  { value: 'Digital Ads', label: 'Digital Ads' },
  { value: 'Cold Call', label: 'Cold Call' },
  { value: 'Exhibition', label: 'Exhibition' },
  { value: 'Partner', label: 'Partner' },
  { value: 'Walk-in', label: 'Walk-in' },
];

// Helper: check if a lead matches the selected location
export const matchesLeadLocation = (lead: Lead, loc?: string | null): boolean => {
  if (!loc || loc === 'ALL') return true;
  if (loc === 'UNKNOWN') {
    return !lead.city && !lead.state && !lead.address;
  }
  const target = loc.toLowerCase().trim();
  const city = (lead.city || '').toLowerCase().trim();
  const state = (lead.state || '').toLowerCase().trim();
  const address = (lead.address || '').toLowerCase().trim();
  const surveyLoc = (lead.siteSurveyChecklist?.location || '').toLowerCase().trim();
  const surveyDist = (lead.siteSurveyChecklist?.district || '').toLowerCase().trim();

  return (
    city === target ||
    state === target ||
    surveyLoc === target ||
    surveyDist === target ||
    city.includes(target) ||
    address.includes(target)
  );
};

export const matchesLoc = matchesLeadLocation;

export const CRMReportExportModal: React.FC<CRMReportExportModalProps> = ({
  isOpen,
  onClose,
  leads,
  followUps = [],
  teamMembers = [],
  initialLocation = 'ALL',
  initialSystemType = 'ALL',
  initialStatus = 'ALL',
  initialAssignee = 'ALL',
  initialSource = 'ALL',
  initialMonth = 'ALL',
  initialYear = 'ALL',
  organizationName = 'VIDEEP SOLAR SYSTEMS PVT LTD',
}) => {
  const now = new Date();
  const currentYear = now.getFullYear();
  const currentMonth = now.getMonth();

  // Mode: Custom Date Range vs Monthly Report
  const [reportMode, setReportMode] = useState<'CUSTOM' | 'MONTHLY'>('MONTHLY');

  // Period state
  const [selectedMonth, setSelectedMonth] = useState<number>(
    typeof initialMonth === 'number' ? initialMonth : currentMonth
  );
  const [selectedYear, setSelectedYear] = useState<number>(
    typeof initialYear === 'number' ? initialYear : currentYear
  );

  // Default Custom Date Range: 1st of current month to today
  const defaultStartDate = new Date(currentYear, currentMonth, 1).toISOString().slice(0, 10);
  const defaultEndDate = now.toISOString().slice(0, 10);
  const [startDate, setStartDate] = useState<string>(defaultStartDate);
  const [endDate, setEndDate] = useState<string>(defaultEndDate);

  // Filters state (pre-populated with active CRM filters)
  const [filterLocation, setFilterLocation] = useState<string>(initialLocation || 'ALL');
  const [filterSystemType, setFilterSystemType] = useState<string>(initialSystemType || 'ALL');
  const [filterStatus, setFilterStatus] = useState<string>(initialStatus || 'ALL');
  const [filterAssignee, setFilterAssignee] = useState<string>(initialAssignee || 'ALL');
  const [filterSource, setFilterSource] = useState<string>(initialSource || 'ALL');

  // Preview tab
  const [activeTab, setActiveTab] = useState<'register' | 'summary' | 'performance'>('register');
  const [isExporting, setIsExporting] = useState(false);

  // Sync initial filters when opened
  useEffect(() => {
    if (isOpen) {
      setFilterLocation(initialLocation || 'ALL');
      setFilterSystemType(initialSystemType || 'ALL');
      setFilterStatus(initialStatus || 'ALL');
      setFilterAssignee(initialAssignee || 'ALL');
      setFilterSource(initialSource || 'ALL');
      if (typeof initialMonth === 'number') {
        setSelectedMonth(initialMonth);
        setReportMode('MONTHLY');
      }
      if (typeof initialYear === 'number') {
        setSelectedYear(initialYear);
      }
    }
  }, [isOpen, initialLocation, initialSystemType, initialStatus, initialAssignee, initialSource, initialMonth, initialYear]);

  // Extract unique available locations
  const availableLocations = useMemo(() => {
    const locSet = new Set<string>();
    leads.forEach((l) => {
      if (l.city && l.city.trim()) locSet.add(l.city.trim());
      else if (l.siteSurveyChecklist?.location && l.siteSurveyChecklist.location.trim()) {
        locSet.add(l.siteSurveyChecklist.location.trim());
      } else if (l.siteSurveyChecklist?.district && l.siteSurveyChecklist.district.trim()) {
        locSet.add(l.siteSurveyChecklist.district.trim());
      } else if (l.state && l.state.trim()) {
        locSet.add(l.state.trim());
      }
    });
    return Array.from(locSet).sort();
  }, [leads]);

  // Helper: parse date safely
  const parseDate = (dStr?: string | null): Date | null => {
    if (!dStr) return null;
    const d = new Date(dStr);
    return isNaN(d.getTime()) ? null : d;
  };

  // Helper formatters
  const formatDate = (dStr?: string | null): string => {
    if (!dStr) return '-';
    const d = parseDate(dStr);
    if (!d) return dStr;
    return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
  };

  // Preset Date shortcuts
  const handleApplyPreset = (preset: 'LAST_7_DAYS' | 'LAST_30_DAYS' | 'THIS_MONTH' | 'THIS_QUARTER' | 'THIS_YEAR') => {
    setReportMode('CUSTOM');
    const today = new Date();
    const endStr = today.toISOString().slice(0, 10);
    let startD = new Date();

    if (preset === 'LAST_7_DAYS') {
      startD = new Date(today.getTime() - 7 * 86400000);
    } else if (preset === 'LAST_30_DAYS') {
      startD = new Date(today.getTime() - 30 * 86400000);
    } else if (preset === 'THIS_MONTH') {
      startD = new Date(today.getFullYear(), today.getMonth(), 1);
    } else if (preset === 'THIS_QUARTER') {
      const qMonth = Math.floor(today.getMonth() / 3) * 3;
      startD = new Date(today.getFullYear(), qMonth, 1);
    } else if (preset === 'THIS_YEAR') {
      startD = new Date(today.getFullYear(), 0, 1);
    }

    setStartDate(startD.toISOString().slice(0, 10));
    setEndDate(endStr);
  };

  // ---------------------------------------------------------------------------
  // FILTERING ENGINE: Combine Report Period with Active CRM Filters
  // ---------------------------------------------------------------------------
  const filteredLeads = useMemo(() => {
    return leads.filter((lead) => {
      // 1. Period Filter (Date Basis: Lead Creation Date)
      const dateStr = lead.createdDate || lead.createdAt;
      const d = parseDate(dateStr);
      if (!d) return false;

      if (reportMode === 'MONTHLY') {
        if (d.getFullYear() !== selectedYear || d.getMonth() !== selectedMonth) {
          return false;
        }
      } else {
        // Custom Date Range
        if (startDate) {
          const start = new Date(startDate);
          start.setHours(0, 0, 0, 0);
          if (d < start) return false;
        }
        if (endDate) {
          const end = new Date(endDate);
          end.setHours(23, 59, 59, 999);
          if (d > end) return false;
        }
      }

      // 2. Location / District Filter
      if (filterLocation !== 'ALL' && !matchesLeadLocation(lead, filterLocation)) {
        return false;
      }

      // 3. System Type Filter
      if (filterSystemType !== 'ALL') {
        const targetSt = filterSystemType.toLowerCase().replace(/[^a-z0-9]/g, '');
        const rawSt = (lead.systemType || lead.technicalConfig?.systemType || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!rawSt.includes(targetSt) && !targetSt.includes(rawSt)) {
          return false;
        }
      }

      // 4. Lead Status Filter
      if (filterStatus !== 'ALL') {
        const sf = filterStatus.toUpperCase();
        if (sf === 'QUALIFIED') {
          if (lead.status !== 'QUALIFIED' && lead.status !== 'OPPORTUNITY') return false;
        } else if (lead.status !== sf) {
          return false;
        }
      }

      // 5. Sales Person Filter
      if (filterAssignee !== 'ALL') {
        const targetUser = teamMembers.find((u) => u.uid === filterAssignee || u.id === filterAssignee);
        const assignedUid = lead.assignedTo || '';
        const assignedName = (lead.assignedToName || '').toLowerCase().trim();
        const techId = lead.technicalEngineerId || '';

        let matched = false;
        if (assignedUid === filterAssignee || techId === filterAssignee) {
          matched = true;
        } else if (targetUser) {
          const userEmail = (targetUser.email || '').toLowerCase().trim();
          const userName = (targetUser.name || targetUser.displayName || '').toLowerCase().trim();
          if (userEmail && assignedUid.toLowerCase().trim() === userEmail) matched = true;
          if (userName && assignedName.includes(userName)) matched = true;
          if (userEmail && assignedName.includes(userEmail.split('@')[0])) matched = true;
        }
        if (!matched) return false;
      }

      // 6. Lead Source Filter
      if (filterSource !== 'ALL') {
        const targetSrc = filterSource.toLowerCase().replace(/[^a-z0-9]/g, '');
        const leadSrc = (lead.source || '').toLowerCase().replace(/[^a-z0-9]/g, '');
        if (!leadSrc.includes(targetSrc) && !targetSrc.includes(leadSrc)) {
          return false;
        }
      }

      return true;
    });
  }, [
    leads, 
    reportMode, 
    selectedMonth, 
    selectedYear, 
    startDate, 
    endDate, 
    filterLocation, 
    filterSystemType, 
    filterStatus, 
    filterAssignee, 
    filterSource, 
    teamMembers
  ]);

  // Associated Follow-ups for the filtered period and location
  const filteredFollowUps = useMemo(() => {
    const activeLeadIds = new Set(leads.filter(l => !l.isDeleted).map(l => l.id));
    return followUps.filter((fu) => {
      if (fu.leadId && !activeLeadIds.has(fu.leadId)) return false;
      const assocLead = leads.find((l) => l.id === fu.leadId);
      if (assocLead && filterLocation !== 'ALL' && !matchesLeadLocation(assocLead, filterLocation)) {
        return false;
      }
      return true;
    });
  }, [followUps, leads, filterLocation]);

  // KPI Metrics calculation for summary
  const summaryMetrics = useMemo(() => {
    const total = filteredLeads.length;
    const newCount = filteredLeads.filter((l) => l.status === 'NEW').length;
    const contactedCount = filteredLeads.filter((l) => l.status === 'CONTACTED' || Boolean(l.lastContactedDate)).length;
    const qualifiedCount = filteredLeads.filter((l) => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
    const wonCount = filteredLeads.filter((l) => l.status === 'WON').length;
    const lostCount = filteredLeads.filter((l) => l.status === 'LOST' || l.status === 'CLOSED').length;
    const conversionRate = total > 0 ? `${((wonCount / total) * 100).toFixed(1)}%` : '0.0%';
    const pipelineValue = filteredLeads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
    const wonValue = filteredLeads
      .filter((l) => l.status === 'WON')
      .reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);

    return {
      total,
      newCount,
      contactedCount,
      qualifiedCount,
      wonCount,
      lostCount,
      conversionRate,
      pipelineValue,
      wonValue,
    };
  }, [filteredLeads]);

  // Period label for export
  const periodLabel = useMemo(() => {
    if (reportMode === 'CUSTOM') {
      return `Custom Range: ${startDate || 'Start'} to ${endDate || 'End'}`;
    }
    return `${MONTH_NAMES[selectedMonth]} ${selectedYear}`;
  }, [reportMode, startDate, endDate, selectedMonth, selectedYear]);

  // Exact 14 columns requested
  const leadRegisterHeaders = [
    'Lead ID',
    'Customer Name',
    'Contact Number',
    'Email',
    'Address',
    'District',
    'System Type',
    'Lead Source',
    'Assigned Sales Person',
    'Lead Status',
    'Created Date',
    'Last Updated Date',
    'Follow-up Date',
    'Remarks',
  ];

  const leadRegisterRows = useMemo(() => {
    return filteredLeads.map((l) => {
      const fu = followUps.find((f) => f.leadId === l.id);
      const district = l.siteSurveyChecklist?.district || l.city || l.state || '-';
      const sysType = l.systemType || l.technicalConfig?.systemType || 'On-Grid (Net Meter)';
      const nextFuDate = l.nextFollowUpDate || fu?.scheduledAt;

      return [
        l.leadNumber || l.id || '-',
        l.contactPerson || l.name || l.companyName || 'Not Specified',
        l.phone || l.altPhone || '-',
        l.email || '-',
        l.address || '-',
        district,
        sysType,
        l.source || 'Direct',
        l.assignedToName || l.salesExecutiveName || 'Unassigned',
        l.status || 'NEW',
        formatDate(l.createdDate || l.createdAt),
        formatDate(l.updatedAt || l.createdDate || l.createdAt),
        formatDate(nextFuDate),
        l.remarks || l.requirement || '-',
      ];
    });
  }, [filteredLeads, followUps]);

  // Handle Excel Export
  const handleExportExcel = async () => {
    setIsExporting(true);
    try {
      exportCRMExcelFile({
        leads: filteredLeads,
        followUps: filteredFollowUps,
        teamMembers,
        selectedLocation: filterLocation,
        selectedMonth: reportMode === 'MONTHLY' ? selectedMonth : 'ALL',
        selectedYear: reportMode === 'MONTHLY' ? selectedYear : 'ALL',
        dateRangeMode: reportMode,
        startDate: reportMode === 'CUSTOM' ? startDate : undefined,
        endDate: reportMode === 'CUSTOM' ? endDate : undefined,
        dateRangeLabel: periodLabel,
        companyName: organizationName,
      });
    } finally {
      setIsExporting(false);
    }
  };

  // Handle CSV Export
  const handleExportCSV = () => {
    const locSanitized = filterLocation === 'ALL' ? 'All_Locations' : filterLocation.replace(/\s+/g, '_');
    const periodSanitized = reportMode === 'CUSTOM' 
      ? `${startDate}_to_${endDate}` 
      : `${MONTH_NAMES[selectedMonth]}_${selectedYear}`;
    const filename = `Videep_Solar_CRM_Leads_${locSanitized}_${periodSanitized}.csv`;
    exportToCSV(filename, leadRegisterHeaders, leadRegisterRows);
  };

  const handleResetFilters = () => {
    setFilterLocation('ALL');
    setFilterSystemType('ALL');
    setFilterStatus('ALL');
    setFilterAssignee('ALL');
    setFilterSource('ALL');
  };

  const isFilterActive = 
    filterLocation !== 'ALL' ||
    filterSystemType !== 'ALL' ||
    filterStatus !== 'ALL' ||
    filterAssignee !== 'ALL' ||
    filterSource !== 'ALL';

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-5xl flex flex-col max-h-[94vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70 flex items-center justify-center shrink-0 shadow-2xs">
              <FileSpreadsheet className="h-5 w-5 stroke-[2.2]" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 tracking-tight flex items-center gap-2">
                Export Leads to Excel (.xlsx)
                <span className="text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Custom & Monthly
                </span>
              </h2>
              <p className="text-xs text-slate-500">
                Configure your reporting period and filter criteria to generate a clean, consolidated lead report
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            title="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* SECTION 1: REPORT PERIOD SELECTION */}
        <div className="p-4 bg-white border-b border-slate-200/80 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-blue-600" />
                Report Period:
              </span>
              {/* Mode Toggle: Monthly vs Custom Range */}
              <div className="inline-flex p-0.5 rounded-lg bg-slate-100 border border-slate-200 text-xs">
                <button
                  type="button"
                  onClick={() => setReportMode('MONTHLY')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    reportMode === 'MONTHLY'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Monthly Report
                </button>
                <button
                  type="button"
                  onClick={() => setReportMode('CUSTOM')}
                  className={`px-3 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                    reportMode === 'CUSTOM'
                      ? 'bg-white text-slate-900 shadow-2xs font-bold'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Custom Date Range
                </button>
              </div>
            </div>

            {/* Presets (when Custom Range) */}
            {reportMode === 'CUSTOM' && (
              <div className="flex items-center gap-1.5 text-[11px]">
                <span className="text-slate-400 font-medium">Quick:</span>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('LAST_7_DAYS')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  7 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('LAST_30_DAYS')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  30 Days
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('THIS_MONTH')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  This Month
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyPreset('THIS_QUARTER')}
                  className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium transition-colors cursor-pointer"
                >
                  This Quarter
                </button>
              </div>
            )}
          </div>

          {/* Period Inputs */}
          {reportMode === 'MONTHLY' ? (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">Select Month:</span>
                <select
                  value={selectedMonth}
                  onChange={(e) => setSelectedMonth(Number(e.target.value))}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  {MONTH_NAMES.map((name, idx) => (
                    <option key={idx} value={idx}>
                      {name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">Select Year:</span>
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(Number(e.target.value))}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 shadow-2xs cursor-pointer"
                >
                  {[2024, 2025, 2026, 2027].map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ) : (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-xs">
              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">Start Date:</span>
                <input
                  type="date"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 shadow-2xs"
                />
              </div>

              <div className="flex items-center gap-1.5">
                <span className="font-semibold text-slate-600">End Date:</span>
                <input
                  type="date"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="h-8 px-2.5 rounded-lg border border-slate-200 bg-white font-medium text-slate-800 focus:outline-hidden focus:border-blue-500 shadow-2xs"
                />
              </div>
            </div>
          )}
        </div>

        {/* SECTION 2: COMBINED CRM FILTERS (System Type, Status, Salesperson, Location, Source) */}
        <div className="p-4 bg-slate-50/60 border-b border-slate-200/80 space-y-2.5 text-xs">
          <div className="flex items-center justify-between">
            <span className="font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5 text-[11px]">
              <Filter className="h-3 w-3 text-amber-500" />
              Applied CRM Filters:
            </span>
            {isFilterActive && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="text-[11px] text-amber-600 hover:text-amber-700 font-semibold flex items-center gap-1 cursor-pointer"
              >
                <RotateCcw className="h-3 w-3" />
                Clear Active Filters
              </button>
            )}
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-5 gap-2.5">
            {/* 1. System Type */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                System Type
              </label>
              <select
                value={filterSystemType}
                onChange={(e) => setFilterSystemType(e.target.value)}
                className="w-full h-7.5 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                {SYSTEM_TYPE_FILTER_OPTIONS.map((st) => (
                  <option key={st} value={st}>
                    {st === 'ALL' ? 'All System Types' : st}
                  </option>
                ))}
              </select>
            </div>

            {/* 2. Lead Status */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Lead Status
              </label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full h-7.5 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                {STATUS_FILTER_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            {/* 3. Salesperson */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Assigned Salesperson
              </label>
              <select
                value={filterAssignee}
                onChange={(e) => setFilterAssignee(e.target.value)}
                className="w-full h-7.5 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Salespeople</option>
                {teamMembers.map((u) => (
                  <option key={u.uid} value={u.uid}>
                    {u.name || u.displayName}
                  </option>
                ))}
              </select>
            </div>

            {/* 4. Location / District */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                District / Location
              </label>
              <select
                value={filterLocation}
                onChange={(e) => setFilterLocation(e.target.value)}
                className="w-full h-7.5 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                <option value="ALL">All Locations</option>
                {availableLocations.map((loc) => (
                  <option key={loc} value={loc}>
                    {loc}
                  </option>
                ))}
              </select>
            </div>

            {/* 5. Lead Source */}
            <div>
              <label className="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Lead Source
              </label>
              <select
                value={filterSource}
                onChange={(e) => setFilterSource(e.target.value)}
                className="w-full h-7.5 px-2 rounded-md bg-white text-[11px] font-medium text-slate-700 border border-slate-200 focus:outline-hidden cursor-pointer"
              >
                {SOURCE_FILTER_OPTIONS.map((src) => (
                  <option key={src.value} value={src.value}>
                    {src.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>

        {/* SECTION 3: LIVE MATCHING RECORD COUNT & DATE BASIS BADGE */}
        <div className="px-6 py-2.5 bg-amber-50/50 border-b border-amber-200/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2">
            <span className="font-semibold text-slate-700">Matching Leads to Export:</span>
            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full font-bold text-xs bg-emerald-600 text-white shadow-2xs">
              {filteredLeads.length} Records
            </span>
            <span className="text-slate-400 font-normal">|</span>
            <span className="text-slate-600 text-[11px]">
              Gross Pipeline Value: <strong className="text-amber-700 font-semibold">₹ {summaryMetrics.pipelineValue.toLocaleString('en-IN')}</strong>
            </span>
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
            <Sparkles className="h-3 w-3 text-amber-500" />
            <span>Date Basis: <strong>Lead Creation Date (createdAt)</strong></span>
          </div>
        </div>

        {/* SECTION 4: PREVIEW TABS & CONTENT */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-100 bg-white">
          <button
            type="button"
            onClick={() => setActiveTab('register')}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'register'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Leads Register ({filteredLeads.length})
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('summary')}
            className={`pb-2 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer ${
              activeTab === 'summary'
                ? 'border-blue-600 text-blue-600 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Period Summary & KPIs
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-4 bg-slate-50/40">
          {filteredLeads.length === 0 ? (
            <div className="py-12 px-4 text-center">
              <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-500 border border-amber-200 mx-auto flex items-center justify-center mb-3">
                <AlertTriangle className="h-6 w-6" />
              </div>
              <h3 className="text-sm font-bold text-slate-800">
                0 Leads Match the Selected Period and Filters
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                No lead creation records matched your selected criteria for {periodLabel}. 
                Adjust your date range or reset filters to view and export records.
              </p>
              <button
                type="button"
                onClick={handleResetFilters}
                className="mt-3 px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 shadow-2xs cursor-pointer inline-flex items-center gap-1.5"
              >
                <RotateCcw className="h-3 w-3" />
                Reset All Filters
              </button>
            </div>
          ) : activeTab === 'register' ? (
            /* TAB 1: 14-COLUMN LEADS REGISTER PREVIEW TABLE */
            <div className="bg-white rounded-xl border border-slate-200/90 shadow-2xs overflow-hidden">
              <div className="overflow-x-auto max-h-[380px]">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 text-slate-500 border-b border-slate-200 text-[10px] font-bold uppercase tracking-wider sticky top-0 z-10">
                    <tr>
                      <th className="py-2.5 px-3">Lead ID</th>
                      <th className="py-2.5 px-3 min-w-[150px]">Customer Name</th>
                      <th className="py-2.5 px-3 min-w-[120px]">Contact</th>
                      <th className="py-2.5 px-3 min-w-[120px]">District</th>
                      <th className="py-2.5 px-3 min-w-[140px]">System Type</th>
                      <th className="py-2.5 px-3 min-w-[100px]">Lead Source</th>
                      <th className="py-2.5 px-3 min-w-[120px]">Sales Person</th>
                      <th className="py-2.5 px-3">Status</th>
                      <th className="py-2.5 px-3 min-w-[100px]">Created Date</th>
                      <th className="py-2.5 px-3 min-w-[140px]">Remarks</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-[11px]">
                    {filteredLeads.map((lead) => (
                      <tr key={lead.id} className="hover:bg-slate-50/70">
                        <td className="py-2 px-3 font-mono font-bold text-amber-600">
                          {lead.leadNumber}
                        </td>
                        <td className="py-2 px-3 font-semibold text-slate-800">
                          {getCanonicalCustomerName(lead)}
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          {lead.phone}
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          {lead.siteSurveyChecklist?.district || lead.city || '-'}
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-2 py-0.5 rounded font-semibold text-[10px] bg-amber-50 text-amber-900 border border-amber-200/60 whitespace-nowrap">
                            {lead.systemType || lead.technicalConfig?.systemType || 'On-Grid (Net Meter)'}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-600">
                          {lead.source || 'Direct'}
                        </td>
                        <td className="py-2 px-3 text-slate-700">
                          {lead.assignedToName || 'Unassigned'}
                        </td>
                        <td className="py-2 px-3">
                          <span className="px-1.5 py-0.5 rounded text-[10px] font-bold uppercase bg-slate-100 text-slate-700">
                            {lead.status}
                          </span>
                        </td>
                        <td className="py-2 px-3 text-slate-500 whitespace-nowrap">
                          {formatDate(lead.createdDate || lead.createdAt)}
                        </td>
                        <td className="py-2 px-3 text-slate-500 max-w-[200px] truncate" title={lead.remarks || lead.requirement}>
                          {lead.remarks || lead.requirement || '-'}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          ) : (
            /* TAB 2: KPI METRICS SUMMARY */
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-400">Total Leads Received</span>
                <div className="text-xl font-bold text-slate-900 mt-0.5">{summaryMetrics.total}</div>
                <span className="text-[10px] text-slate-500">In selected reporting scope</span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-400">New Leads</span>
                <div className="text-xl font-bold text-blue-600 mt-0.5">{summaryMetrics.newCount}</div>
                <span className="text-[10px] text-slate-500">Awaiting qualification</span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-400">Won Leads</span>
                <div className="text-xl font-bold text-emerald-600 mt-0.5">{summaryMetrics.wonCount}</div>
                <span className="text-[10px] text-emerald-600 font-semibold">{summaryMetrics.conversionRate} Conversion</span>
              </div>
              <div className="bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                <span className="text-[10px] uppercase font-bold text-slate-400">Won Value</span>
                <div className="text-xl font-bold text-amber-600 mt-0.5">₹ {summaryMetrics.wonValue.toLocaleString('en-IN')}</div>
                <span className="text-[10px] text-slate-500">Confirmed orders</span>
              </div>
            </div>
          )}
        </div>

        {/* MODAL FOOTER */}
        <div className="px-6 py-3.5 border-t border-slate-200/80 bg-white flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs text-slate-500">
            Selected: <strong className="text-slate-800">{filteredLeads.length} leads</strong> across {periodLabel}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancel
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              disabled={filteredLeads.length === 0}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 font-semibold text-xs shadow-2xs transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Download CSV file"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export CSV</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={filteredLeads.length === 0 || isExporting}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs shadow-sm hover:shadow transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              title="Download formatted Excel workbook (.xlsx)"
            >
              <FileSpreadsheet className="h-4 w-4 stroke-[2.5]" />
              <span>{isExporting ? 'Generating Excel...' : 'Download Excel (.xlsx)'}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
