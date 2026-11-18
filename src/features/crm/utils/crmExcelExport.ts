import * as XLSX from 'xlsx';
import { Lead, FollowUp, UserProfile, LeadStatus } from '@/types';

export interface CRMExcelExportOptions {
  leads: Lead[];
  followUps?: FollowUp[];
  teamMembers?: UserProfile[];
  selectedLocation?: string;
  selectedMonth?: number | 'ALL'; // 0-11 or 'ALL'
  selectedYear?: number | 'ALL';
  dateRangeMode?: 'MONTHLY' | 'CUSTOM';
  startDate?: string;
  endDate?: string;
  dateRangeLabel?: string;
  activeFiltersSummary?: string;
  generatedByName?: string;
  companyName?: string;
}

const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December'
];

const CRM_STAGES: { status: LeadStatus; label: string }[] = [
  { status: 'NEW', label: 'New Inquiry' },
  { status: 'ASSIGNED', label: 'Assigned to Sales' },
  { status: 'CONTACTED', label: 'Contacted' },
  { status: 'FOLLOW_UP', label: 'Follow-up / Survey' },
  { status: 'QUALIFIED', label: 'Qualified for Proposal' },
  { status: 'OPPORTUNITY', label: 'Opportunity' },
  { status: 'WON', label: 'Deal Won' },
  { status: 'LOST', label: 'Deal Lost' },
  { status: 'CLOSED', label: 'Closed / Archived' },
];

function formatCurrency(val: number): string {
  return `₹ ${val.toLocaleString('en-IN')}`;
}

function formatDate(dStr?: string | null): string {
  if (!dStr) return '-';
  try {
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return dStr;
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return dStr;
  }
}

function formatDateTime(dStr?: string | null): string {
  if (!dStr) return '-';
  try {
    const d = new Date(dStr);
    if (isNaN(d.getTime())) return dStr;
    return d.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return dStr;
  }
}

export function generateCRMExcelWorkbook(options: CRMExcelExportOptions): XLSX.WorkBook {
  const {
    leads,
    followUps = [],
    teamMembers = [],
    selectedLocation = 'ALL',
    selectedMonth = 'ALL',
    selectedYear = 'ALL',
    dateRangeLabel = 'All Time',
    generatedByName = 'Administrator',
    companyName = 'VIDEEP SOLAR SYSTEMS PVT LTD',
  } = options;

  const wb = XLSX.utils.book_new();
  const now = new Date();

  // -------------------------------------------------------------
  // CALCULATE METRICS FOR SHEET 1
  // -------------------------------------------------------------
  const totalLeads = leads.length;
  const newLeads = leads.filter(l => l.status === 'NEW').length;
  const assignedLeads = leads.filter(l => l.status === 'ASSIGNED' || Boolean(l.assignedTo)).length;
  const contactedLeads = leads.filter(l => l.status === 'CONTACTED' || Boolean(l.lastContactedDate)).length;
  const qualifiedLeads = leads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
  const wonLeads = leads.filter(l => l.status === 'WON').length;
  const lostLeads = leads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
  const conversionRate = totalLeads > 0 
    ? `${((wonLeads / totalLeads) * 100).toFixed(1)}%` 
    : '0.0%';

  const totalPipelineValue = leads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
  const wonDealValue = leads
    .filter(l => l.status === 'WON')
    .reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);

  // Follow-up statistics
  const followUpsCompleted = followUps.filter(f => f.status === 'COMPLETED').length;
  const followUpsPending = followUps.filter(f => f.status === 'SCHEDULED').length;
  const overdueFollowUps = followUps.filter(f => {
    if (f.status === 'OVERDUE') return true;
    if (f.status === 'SCHEDULED' && f.scheduledAt) {
      const d = new Date(f.scheduledAt);
      return !isNaN(d.getTime()) && d < now;
    }
    return false;
  }).length;

  // Period label
  const monthLabel = typeof selectedMonth === 'number' ? MONTH_NAMES[selectedMonth] : 'All Months';
  const yearLabel = selectedYear === 'ALL' ? 'All Years' : String(selectedYear);
  const locationLabel = selectedLocation === 'ALL' ? 'All Locations' : selectedLocation;

  // -------------------------------------------------------------
  // SHEET 1: LEADS REGISTER (EXACT 14 COLUMNS REQUIRED)
  // -------------------------------------------------------------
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

  const leadRegisterRows = leads.map((l) => {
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

  const wsRegister = XLSX.utils.aoa_to_sheet([leadRegisterHeaders, ...leadRegisterRows]);
  wsRegister['!cols'] = [
    { wch: 16 }, // Lead ID
    { wch: 26 }, // Customer Name
    { wch: 18 }, // Contact Number
    { wch: 24 }, // Email
    { wch: 35 }, // Address
    { wch: 18 }, // District
    { wch: 24 }, // System Type
    { wch: 20 }, // Lead Source
    { wch: 24 }, // Assigned Sales Person
    { wch: 16 }, // Lead Status
    { wch: 16 }, // Created Date
    { wch: 16 }, // Last Updated Date
    { wch: 16 }, // Follow-up Date
    { wch: 35 }, // Remarks
  ];
  XLSX.utils.book_append_sheet(wb, wsRegister, 'Leads Register');

  // -------------------------------------------------------------
  // SHEET 2: DASHBOARD SUMMARY
  // -------------------------------------------------------------
  const sheet1Data: (string | number)[][] = [
    ['VIDEEP SOLAR SYSTEMS — CRM DASHBOARD & PIPELINE REPORT'],
    [],
    ['REPORT INFORMATION', '', ''],
    ['Company Name', companyName, 'Enterprise Solar PV EPC & Solutions Provider'],
    ['Report Title', 'Global CRM Location & Pipeline Analytics Report', 'Automated Export'],
    ['Selected Location', locationLabel, 'Geographic scope of this report'],
    ['Selected Month', monthLabel, 'Selected reporting month'],
    ['Selected Year', yearLabel, 'Selected reporting year'],
    ['Reporting Date Range', dateRangeLabel, 'Applicable temporal window'],
    ['Report Generated Date', formatDateTime(now.toISOString()), 'System timestamp'],
    ['Generated By', generatedByName, 'Authorized personnel'],
    [],
    ['CRM KPI SUMMARY', 'VALUE', 'FORMULA / AUDIT NOTES'],
    ['Total Leads Received', totalLeads, 'Total active leads in selected location & scope'],
    ['New Leads', newLeads, 'Fresh inquiries awaiting sales qualification'],
    ['Assigned Leads', assignedLeads, 'Distributed to designated sales executives'],
    ['Contacted Leads', contactedLeads, 'Leads with completed consultation calls or meetings'],
    ['Follow-ups Completed', followUpsCompleted, 'Follow-up actions marked COMPLETED in period'],
    ['Follow-ups Pending', followUpsPending, 'Upcoming scheduled follow-ups'],
    ['Overdue Follow-ups', overdueFollowUps, 'Follow-ups that exceeded target scheduled date'],
    ['Qualified Leads', qualifiedLeads, 'Leads meeting feasibility criteria & ready for quotation'],
    ['Won Leads (Closed Deals)', wonLeads, 'Deals successfully closed and approved for execution'],
    ['Lost Leads (Disqualified)', lostLeads, 'Disqualified inquiries or cancelled requirements'],
    ['Lead Conversion Rate', conversionRate, 'Won Deals / Total Leads * 100'],
    ['Total Estimated Pipeline Value', formatCurrency(totalPipelineValue), 'Cumulative gross commercial value'],
    ['Total Won Deals Value', formatCurrency(wonDealValue), 'Closed revenue for installation'],
    [],
    ['LEAD PIPELINE BREAKDOWN BY STAGE', 'LEAD COUNT', 'ESTIMATED VALUE (₹)', '% OF TOTAL VALUE'],
  ];

  CRM_STAGES.forEach(({ status, label }) => {
    const stageLeads = leads.filter(l => l.status === status);
    const count = stageLeads.length;
    const value = stageLeads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
    const pct = totalPipelineValue > 0 
      ? `${((value / totalPipelineValue) * 100).toFixed(1)}%` 
      : '0.0%';
    sheet1Data.push([label, count, formatCurrency(value), pct]);
  });

  sheet1Data.push([]);
  sheet1Data.push(['MONTHLY ACQUISITION PERFORMANCE', 'LEADS COUNT', 'WON DEALS', 'TOTAL VALUE (₹)']);
  
  // Aggregate by month for the active leads
  const monthlyMap = new Map<string, { count: number; won: number; value: number }>();
  leads.forEach((l) => {
    const dStr = l.createdDate || l.createdAt;
    if (dStr) {
      const d = new Date(dStr);
      if (!isNaN(d.getTime())) {
        const key = `${MONTH_NAMES[d.getMonth()]} ${d.getFullYear()}`;
        if (!monthlyMap.has(key)) {
          monthlyMap.set(key, { count: 0, won: 0, value: 0 });
        }
        const item = monthlyMap.get(key)!;
        item.count += 1;
        if (l.status === 'WON') item.won += 1;
        item.value += Number(l.estimatedValue) || 0;
      }
    }
  });

  if (monthlyMap.size === 0) {
    sheet1Data.push(['Current Period', totalLeads, wonLeads, formatCurrency(totalPipelineValue)]);
  } else {
    Array.from(monthlyMap.entries()).forEach(([period, data]) => {
      sheet1Data.push([period, data.count, data.won, formatCurrency(data.value)]);
    });
  }

  const wsSummary = XLSX.utils.aoa_to_sheet(sheet1Data);
  wsSummary['!cols'] = [{ wch: 32 }, { wch: 26 }, { wch: 38 }, { wch: 20 }];
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Dashboard Summary');

  // -------------------------------------------------------------
  // SHEET 2: COMPLETE LEAD DETAILS (31 COLUMNS AS SPECIFIED)
  // -------------------------------------------------------------
  const leadHeaders = [
    // Lead Identification
    'Lead ID',
    'Lead Reference Number',
    'Customer Name',
    'Company Name',

    // Contact Information
    'Contact Person',
    'Phone Number',
    'Email Address',

    // Location Information
    'Country',
    'State',
    'City / Town',
    'Pincode',
    'Full Address',
    'Installation Site Location',

    // Lead Information
    'Lead Source',
    'Product Interest',
    'Lead Priority',
    'Lead Temperature',
    'Lead Created Date',
    'Current Lead Status',
    'Assigned Sales Person',
    'Estimated Project Value (₹)',
    'Requirement Notes',

    // Solar Project Information
    'Consumer Number',
    'Plant Size',
    'Structure Type',
    'Solar Type',
    'Phase',
    'DISCOM',

    // Lead Outcome
    'Won / Lost Status',
    'Closure Date',
    'Lost Reason',
  ];

  const leadRows = leads.map((l) => {
    // Lead Identification
    const leadId = l.id || '-';
    const refNum = l.leadNumber || l.id || '-';
    const customerName = l.customerDisplayName || l.ebConsumerName || l.contactPerson || l.name || 'Not Specified';
    const company = l.companyName || '-';

    // Contact Information
    const contactPerson = l.customerDisplayName || l.ebConsumerName || l.contactPerson || l.name || '-';
    const phone = l.phone || l.altPhone || '-';
    const email = l.email || '-';

    // Location Information
    const country = 'India';
    const state = l.state || 'Tamil Nadu';
    const city = l.city || '-';
    const pincode = l.pincode || '-';
    const address = l.address || '-';
    const installationSite = l.siteSurveyChecklist?.location || 
      l.siteSurveyChecklist?.district || 
      l.city || 
      '-';

    // Lead Information
    const source = l.source || 'Direct';
    const productInterest = l.productInterest || 'Solar Rooftop System';
    const priority = l.priority || 'MEDIUM';
    const temperature = l.temperature || 'WARM';
    const createdDate = formatDate(l.createdDate || l.createdAt);
    const status = l.status || 'NEW';
    const salesPerson = l.assignedToName || l.salesExecutiveName || 'Unassigned';
    const estimatedValue = formatCurrency(Number(l.estimatedValue) || 0);
    const requirements = l.requirement || l.remarks || '-';

    // Solar Project Information
    const consumerNo = l.ebServiceNumber ||
      l.discomDetails?.discomConsumerNumber || 
      l.siteSurveyChecklist?.consumerNo || 
      l.salesOrderForm?.tnebConsumerNumber || 
      '-';
    const plantSize = l.capacityKw ? `${l.capacityKw} kWp` : 
      l.siteSurveyChecklist?.proposedPlantCapacity || 
      l.salesOrderForm?.solarPlantCapacity || 
      '-';
    const structureType = l.siteSurveyChecklist?.structureType || 
      l.siteSurveyChecklist?.structureMaterialType || 
      l.salesOrderForm?.structureRoofTop || 
      '-';
    const solarType = l.systemType || 
      l.siteSurveyChecklist?.typeOfRoof || 
      'Rooftop On-Grid';
    const phase = (l.technicalConfig?.gridPhase as string) || 
      l.siteSurveyChecklist?.existingEbPhase || 
      l.salesOrderForm?.ebSanctionedLoadAndPhase || 
      '-';
    const discom = l.discomDetails?.discomName || 
      l.siteSurveyChecklist?.circle || 
      'TANGEDCO';

    // Lead Outcome
    const wonLostStatus = l.status === 'WON' 
      ? 'WON' 
      : (l.status === 'LOST' || l.status === 'CLOSED') 
      ? 'LOST' 
      : 'IN_PROGRESS';
    const closureDate = (l.status === 'WON' || l.status === 'LOST' || l.status === 'CLOSED')
      ? formatDate(l.updatedAt)
      : '-';
    const lostReason = l.lostReason || (l.status === 'LOST' ? (l.remarks || 'Client Disqualified') : '-');

    return [
      leadId,
      refNum,
      customerName,
      company,
      contactPerson,
      phone,
      email,
      country,
      state,
      city,
      pincode,
      address,
      installationSite,
      source,
      productInterest,
      priority,
      temperature,
      createdDate,
      status,
      salesPerson,
      estimatedValue,
      requirements,
      consumerNo,
      plantSize,
      structureType,
      solarType,
      phase,
      discom,
      wonLostStatus,
      closureDate,
      lostReason,
    ];
  });

  const wsDetails = XLSX.utils.aoa_to_sheet([leadHeaders, ...leadRows]);
  wsDetails['!cols'] = leadHeaders.map(() => ({ wch: 22 }));
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Complete Lead Details');

  // -------------------------------------------------------------
  // SHEET 3: FOLLOW-UP & ACTIVITY HISTORY
  // -------------------------------------------------------------
  const activityHeaders = [
    'Activity Date & Time',
    'Lead ID / Reference',
    'Customer Name',
    'Activity Type',
    'Description / Remarks',
    'Responsible User',
    'Follow-up Status',
    'Location',
  ];

  const activityRows: (string | number)[][] = [];

  // Extract from followUps
  followUps.forEach((fu) => {
    const matchingLead = leads.find(l => l.id === fu.leadId);
    activityRows.push([
      formatDateTime(fu.completedAt || fu.scheduledAt || fu.createdAt),
      matchingLead?.leadNumber || fu.leadId || '-',
      fu.leadName || matchingLead?.contactPerson || 'Customer',
      `Follow-up (${fu.type || 'Call'})`,
      fu.remarks || fu.outcome || matchingLead?.remarks || 'Routine follow-up consultation',
      fu.assignedToName || 'Sales Representative',
      fu.status || 'SCHEDULED',
      matchingLead?.city || 'Not Specified',
    ]);
  });

  // Extract from lead activities
  leads.forEach((l) => {
    if (l.activities && l.activities.length > 0) {
      l.activities.forEach((act) => {
        activityRows.push([
          formatDateTime(act.createdAt),
          l.leadNumber,
          l.contactPerson,
          act.type || 'CRM Activity',
          act.description || act.title || '-',
          act.performedByName || 'System',
          l.status,
          l.city || 'Not Specified',
        ]);
      });
    }
  });

  if (activityRows.length === 0) {
    activityRows.push(['-', '-', 'No recorded activities in selected period', '-', '-', '-', '-', '-']);
  }

  const wsActivity = XLSX.utils.aoa_to_sheet([activityHeaders, ...activityRows]);
  wsActivity['!cols'] = [
    { wch: 22 },
    { wch: 18 },
    { wch: 24 },
    { wch: 22 },
    { wch: 38 },
    { wch: 22 },
    { wch: 16 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsActivity, 'Follow-up & Activities');

  // -------------------------------------------------------------
  // SHEET 4: SALES PERFORMANCE
  // -------------------------------------------------------------
  const salesHeaders = [
    'Sales Person Name',
    'Leads Assigned',
    'Leads Contacted',
    'Follow-ups Completed',
    'Qualified Leads',
    'Won Leads',
    'Lost Leads',
    'Total Won Value (₹)',
    'Conversion Rate (%)',
  ];

  const repMap = new Map<string, {
    name: string;
    assigned: number;
    contacted: number;
    followUps: number;
    qualified: number;
    won: number;
    lost: number;
    wonValue: number;
  }>();

  // Initialize team members
  teamMembers.forEach((m) => {
    const repName = m.name || m.displayName || 'Representative';
    repMap.set(m.uid, {
      name: repName,
      assigned: 0,
      contacted: 0,
      followUps: 0,
      qualified: 0,
      won: 0,
      lost: 0,
      wonValue: 0,
    });
  });

  // Calculate from active leads
  leads.forEach((l) => {
    const key = l.assignedTo || 'unassigned';
    const repName = l.assignedToName || l.salesExecutiveName || 'Unassigned';
    if (!repMap.has(key)) {
      repMap.set(key, {
        name: repName,
        assigned: 0,
        contacted: 0,
        followUps: 0,
        qualified: 0,
        won: 0,
        lost: 0,
        wonValue: 0,
      });
    }
    const data = repMap.get(key)!;
    data.assigned += 1;
    if (l.status === 'CONTACTED' || l.lastContactedDate) data.contacted += 1;
    if (l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY') data.qualified += 1;
    if (l.status === 'WON') {
      data.won += 1;
      data.wonValue += Number(l.estimatedValue) || 0;
    }
    if (l.status === 'LOST' || l.status === 'CLOSED') data.lost += 1;
  });

  // Add follow-up counts
  followUps.forEach((fu) => {
    if (fu.status === 'COMPLETED' && fu.assignedTo && repMap.has(fu.assignedTo)) {
      repMap.get(fu.assignedTo)!.followUps += 1;
    }
  });

  const salesRows = Array.from(repMap.values())
    .filter(r => r.assigned > 0 || r.followUps > 0 || r.name !== 'Unassigned')
    .map((s) => {
      const convPct = s.assigned > 0 ? `${((s.won / s.assigned) * 100).toFixed(1)}%` : '0.0%';
      return [
        s.name,
        s.assigned,
        s.contacted,
        s.followUps,
        s.qualified,
        s.won,
        s.lost,
        formatCurrency(s.wonValue),
        convPct,
      ];
    });

  if (salesRows.length === 0) {
    salesRows.push(['All Representatives', totalLeads, contactedLeads, followUpsCompleted, qualifiedLeads, wonLeads, lostLeads, formatCurrency(wonDealValue), conversionRate]);
  }

  const wsSales = XLSX.utils.aoa_to_sheet([salesHeaders, ...salesRows]);
  wsSales['!cols'] = [
    { wch: 28 },
    { wch: 16 },
    { wch: 16 },
    { wch: 22 },
    { wch: 16 },
    { wch: 14 },
    { wch: 14 },
    { wch: 22 },
    { wch: 18 },
  ];
  XLSX.utils.book_append_sheet(wb, wsSales, 'Sales Performance');

  return wb;
}

export function exportCRMExcelFile(options: CRMExcelExportOptions): string {
  const wb = generateCRMExcelWorkbook(options);
  const locSanitized = (options.selectedLocation || 'All_Locations')
    .trim()
    .replace(/[^a-zA-Z0-9_-]/g, '_');

  let periodStr = '';
  if (options.dateRangeMode === 'CUSTOM' && options.startDate && options.endDate) {
    periodStr = `${options.startDate}_to_${options.endDate}`;
  } else {
    const monthSanitized = typeof options.selectedMonth === 'number' 
      ? MONTH_NAMES[options.selectedMonth] 
      : 'All_Months';
    const yearSanitized = options.selectedYear ? String(options.selectedYear) : '2026';
    periodStr = `${monthSanitized}_${yearSanitized}`;
  }

  const filename = `Videep_Solar_CRM_Report_${locSanitized}_${periodStr}.xlsx`;
  XLSX.writeFile(wb, filename);
  return filename;
}
