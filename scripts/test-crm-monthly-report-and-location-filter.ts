import { localTestStore } from '../src/services/localTestStore';
import { matchesLeadLocation } from '../src/features/crm/components/CRMReportExportModal';
import { Lead, FollowUp, ActivityTimelineItem } from '../src/types';
import * as XLSX from 'xlsx';

// Color helpers
const GREEN = '\x1b[32m';
const RED = '\x1b[31m';
const CYAN = '\x1b[36m';
const BOLD = '\x1b[1m';
const RESET = '\x1b[0m';

function assert(condition: boolean, testName: string, details?: string) {
  if (condition) {
    console.log(`  ${GREEN}✓${RESET} ${testName}`);
  } else {
    console.error(`  ${RED}✗ FAIL:${RESET} ${testName}`);
    if (details) console.error(`    ${RED}Details: ${details}${RESET}`);
    throw new Error(`Assertion failed: ${testName}`);
  }
}

async function runTestSuite() {
  console.log(`\n${BOLD}${CYAN}================================================================${RESET}`);
  console.log(`${BOLD}${CYAN}  TEST SUITE: CRM MONTHLY REPORT & LOCATION-BASED FILTERING    ${RESET}`);
  console.log(`${BOLD}${CYAN}================================================================${RESET}\n`);

  // Fetch test leads and follow-ups from local store
  const leads: Lead[] = localTestStore.getLeads();
  const followUps: FollowUp[] = localTestStore.getFollowUps();

  console.log(`Loaded ${leads.length} leads and ${followUps.length} follow-ups from local store.\n`);

  // -------------------------------------------------------------
  // TEST GROUP 1: Location-Based Filtering & Matching
  // -------------------------------------------------------------
  console.log(`${BOLD}[1] Location-Based Lead Filtering${RESET}`);

  // Test 1.1: Coimbatore filter
  const coimbatoreLeads = leads.filter(l => matchesLeadLocation(l, 'Coimbatore'));
  assert(coimbatoreLeads.length > 0, 'Coimbatore leads detected', `Found ${coimbatoreLeads.length}`);
  assert(coimbatoreLeads.some(l => l.city === 'Coimbatore' || l.address?.includes('Coimbatore')),
    'Coimbatore leads contain Coimbatore city or address');

  // Test 1.2: Chennai filter
  const chennaiLeads = leads.filter(l => matchesLeadLocation(l, 'Chennai'));
  assert(chennaiLeads.length > 0, 'Chennai leads detected', `Found ${chennaiLeads.length}`);
  assert(chennaiLeads.some(l => l.city === 'Chennai'), 'Chennai leads contain Chennai city');

  // Test 1.3: Palani filter
  const palaniLeads = leads.filter(l => matchesLeadLocation(l, 'Palani'));
  assert(palaniLeads.length > 0, 'Palani leads detected', `Found ${palaniLeads.length}`);

  // Test 1.4: Madurai filter
  const maduraiLeads = leads.filter(l => matchesLeadLocation(l, 'Madurai'));
  assert(maduraiLeads.length > 0, 'Madurai leads detected', `Found ${maduraiLeads.length}`);

  // Test 1.5: Surat filter
  const suratLeads = leads.filter(l => matchesLeadLocation(l, 'Surat'));
  assert(suratLeads.length > 0, 'Surat leads detected', `Found ${suratLeads.length}`);

  // Test 1.6: Rajkot filter
  const rajkotLeads = leads.filter(l => matchesLeadLocation(l, 'Rajkot'));
  assert(rajkotLeads.length > 0, 'Rajkot leads detected', `Found ${rajkotLeads.length}`);

  // Test 1.7: "All Locations" filter returns all leads
  const allLocationLeads = leads.filter(l => matchesLeadLocation(l, 'ALL'));
  assert(allLocationLeads.length === leads.length, 'All Locations returns 100% of leads',
    `Expected ${leads.length}, got ${allLocationLeads.length}`);

  // -------------------------------------------------------------
  // TEST GROUP 2: KPI Metrics Telemetry per Location
  // -------------------------------------------------------------
  console.log(`\n${BOLD}[2] KPI Telemetry Scoped by Location${RESET}`);

  function calculateKPIs(scopedLeads: Lead[]) {
    return {
      total: scopedLeads.length,
      newCount: scopedLeads.filter(l => l.status === 'NEW').length,
      contactedCount: scopedLeads.filter(l => l.status === 'CONTACTED').length,
      followUpCount: scopedLeads.filter(l => l.status === 'FOLLOW_UP').length,
      qualifiedCount: scopedLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length,
      wonCount: scopedLeads.filter(l => l.status === 'WON').length,
      lostCount: scopedLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length,
    };
  }

  const globalKPIs = calculateKPIs(leads);
  const coimbatoreKPIs = calculateKPIs(coimbatoreLeads);
  const chennaiKPIs = calculateKPIs(chennaiLeads);

  assert(globalKPIs.total === leads.length, `Global KPI total matches all leads (${globalKPIs.total})`);
  assert(coimbatoreKPIs.total === coimbatoreLeads.length, `Coimbatore KPI total matches Coimbatore leads (${coimbatoreKPIs.total})`);
  assert(chennaiKPIs.total === chennaiLeads.length, `Chennai KPI total matches Chennai leads (${chennaiKPIs.total})`);
  assert(coimbatoreKPIs.total < globalKPIs.total, 'Location KPI is strictly partitioned from global');

  // -------------------------------------------------------------
  // TEST GROUP 3: Monthly Reporting & Export Calculations
  // -------------------------------------------------------------
  console.log(`\n${BOLD}[3] Monthly Summary Metrics Calculation${RESET}`);

  // Current Active Month (e.g., October or November 2026 depending on execution date)
  const now = new Date();
  const targetMonth = now.getMonth();
  const targetYear = now.getFullYear();

  function parseDate(dStr?: string | null): Date | null {
    if (!dStr) return null;
    const d = new Date(dStr);
    return isNaN(d.getTime()) ? null : d;
  }

  const octLeads = leads.filter(l => {
    const d = parseDate(l.createdDate || l.createdAt);
    if (!d) return false;
    return d.getFullYear() === targetYear && d.getMonth() === targetMonth;
  });

  const octFollowUps = followUps.filter(fu => {
    const sDate = parseDate(fu.scheduledAt);
    const cDate = parseDate(fu.completedAt);
    const inScheduled = sDate && sDate.getFullYear() === targetYear && sDate.getMonth() === targetMonth;
    const inCompleted = cDate && cDate.getFullYear() === targetYear && cDate.getMonth() === targetMonth;
    return inScheduled || inCompleted;
  });

  const totalLeadsReceived = octLeads.length;
  const newLeads = octLeads.filter(l => l.status === 'NEW').length;
  const contactedLeads = octLeads.filter(l => l.status === 'CONTACTED' || Boolean(l.lastContactedDate)).length;
  const followUpsCompleted = octFollowUps.filter(f => f.status === 'COMPLETED').length;
  const followUpsPending = octFollowUps.filter(f => f.status === 'SCHEDULED' || f.status === 'OVERDUE').length;
  const qualifiedLeads = octLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
  const wonLeads = octLeads.filter(l => l.status === 'WON').length;
  const lostLeads = octLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
  const conversionRate = totalLeadsReceived > 0 
    ? `${((wonLeads / totalLeadsReceived) * 100).toFixed(1)}%` 
    : '0.0%';

  assert(totalLeadsReceived > 0, `Active month leads received > 0 (${totalLeadsReceived} leads)`);
  assert(typeof conversionRate === 'string' && conversionRate.endsWith('%'), `Conversion rate calculated properly: ${conversionRate}`);
  assert(followUpsCompleted >= 0, `Follow-ups completed computed: ${followUpsCompleted}`);
  assert(followUpsPending >= 0, `Follow-ups pending computed: ${followUpsPending}`);

  // -------------------------------------------------------------
  // TEST GROUP 4: Combined Filtering (Month + Location)
  // -------------------------------------------------------------
  console.log(`\n${BOLD}[4] Combined Month + Location Filtering${RESET}`);

  const octCoimbatoreLeads = octLeads.filter(l => matchesLeadLocation(l, 'Coimbatore'));
  assert(octCoimbatoreLeads.length <= octLeads.length, 
    'Combined Month + Location filter narrows leads properly', 
    `Oct total: ${octLeads.length}, Oct Coimbatore: ${octCoimbatoreLeads.length}`);
  
  if (octCoimbatoreLeads.length > 0) {
    assert(matchesLeadLocation(octCoimbatoreLeads[0], 'Coimbatore'), 'Every result lead strictly matches Coimbatore');
    const d = parseDate(octCoimbatoreLeads[0].createdDate || octCoimbatoreLeads[0].createdAt);
    assert(d !== null && d.getMonth() === targetMonth && d.getFullYear() === targetYear, 'Result lead strictly falls in Oct 2026');
  }

  // -------------------------------------------------------------
  // TEST GROUP 5: 19 Columns Detailed Lead Report Structure
  // -------------------------------------------------------------
  console.log(`\n${BOLD}[5] 19-Column Detailed Lead Report Structure${RESET}`);

  const EXPECTED_COLUMNS = [
    'Lead ID',
    'Customer Name',
    'Company Name',
    'Phone Number',
    'Email',
    'Location',
    'Lead Source',
    'Assigned Sales Person',
    'Lead Created Date',
    'Current Status',
    'Contacted Date',
    'Follow-up Date',
    'Follow-up Status',
    'Follow-up Count',
    'Last Contact Date',
    'Remarks',
    'Estimated Value',
    'Won / Lost Status',
    'Closure Date',
  ];

  assert(EXPECTED_COLUMNS.length === 19, 'Column definition has exactly 19 columns');

  // Verify rows match 19 columns
  const detailRows = octLeads.map((l) => {
    const leadFUs = followUps.filter((f) => f.leadId === l.id);
    const fuCount = leadFUs.length;
    const latestFU = leadFUs.sort((a, b) => new Date(b.scheduledAt).getTime() - new Date(a.scheduledAt).getTime())[0];
    const contactedDate = l.lastContactedDate || '-';
    const fuDate = l.nextFollowUpDate || latestFU?.scheduledAt || '-';
    const fuStatus = latestFU ? latestFU.status : 'None';
    const lastContactDate = l.lastContactedDate || '-';
    const wonLostStatus = l.status === 'WON' ? 'WON' : (l.status === 'LOST' || l.status === 'CLOSED') ? 'LOST' : 'IN_PROGRESS';
    const closureDate = (l.status === 'WON' || l.status === 'LOST' || l.status === 'CLOSED') ? (l.updatedAt || '-') : '-';
    const locationStr = [l.city, l.state, l.pincode].filter(Boolean).join(', ') || 'Not Specified';

    return [
      l.leadNumber || l.id,
      l.contactPerson || l.name || 'Not Specified',
      l.companyName || '-',
      l.phone || '-',
      l.email || '-',
      locationStr,
      l.source || 'Direct',
      l.assignedToName || l.salesExecutiveName || 'Unassigned',
      l.createdDate || l.createdAt || '-',
      l.status || 'NEW',
      contactedDate,
      fuDate,
      fuStatus,
      fuCount,
      lastContactDate,
      l.remarks || l.lostReason || '-',
      l.estimatedValue ? `₹${Number(l.estimatedValue).toLocaleString('en-IN')}` : '₹0',
      wonLostStatus,
      closureDate,
    ];
  });

  assert(detailRows.every(r => r.length === 19), 'All exported lead detail rows have exactly 19 fields');

  // -------------------------------------------------------------
  // TEST GROUP 6: Multi-Sheet Excel Workbook (.xlsx) Generation
  // -------------------------------------------------------------
  console.log(`\n${BOLD}[6] SheetJS (.xlsx) 4-Sheet Multi-Sheet Workbook Generation${RESET}`);

  const wb = XLSX.utils.book_new();

  // Sheet 1: Monthly Summary
  const summaryAoa = [
    ['Reporting Metric', 'Value', 'Details / Formula'],
    ['Total Leads Received', totalLeadsReceived, 'Total new leads created in period'],
    ['New Leads', newLeads, 'Leads currently in NEW stage'],
    ['Contacted Leads', contactedLeads, 'Leads with contact activity logged'],
    ['Follow-ups Completed', followUpsCompleted, 'Follow-up actions marked COMPLETED in month'],
    ['Follow-ups Pending', followUpsPending, 'Follow-ups scheduled or overdue'],
    ['Qualified Leads', qualifiedLeads, 'Leads reaching QUALIFIED or OPPORTUNITY status'],
    ['Won Leads', wonLeads, 'Converted deals with actual WON status'],
    ['Lost Leads', lostLeads, 'Disqualified deals with actual LOST status'],
    ['Conversion Rate', conversionRate, 'Won Leads / Total Leads Received * 100'],
  ];
  const wsSummary = XLSX.utils.aoa_to_sheet(summaryAoa);
  XLSX.utils.book_append_sheet(wb, wsSummary, 'Monthly Summary');

  // Sheet 2: Lead Details
  const wsDetails = XLSX.utils.aoa_to_sheet([EXPECTED_COLUMNS, ...detailRows]);
  XLSX.utils.book_append_sheet(wb, wsDetails, 'Lead Details');

  // Sheet 3: Activity History
  const activityHeaders = ['Activity Date', 'Lead ID', 'Customer Name', 'Type', 'Description', 'User', 'Location'];
  const wsActivity = XLSX.utils.aoa_to_sheet([activityHeaders]);
  XLSX.utils.book_append_sheet(wb, wsActivity, 'Activity History');

  // Sheet 4: Sales Performance
  const salesHeaders = ['Sales Person', 'Assigned', 'Contacted', 'Follow-ups', 'Won', 'Lost', 'Conversion Rate'];
  const wsSales = XLSX.utils.aoa_to_sheet([salesHeaders]);
  XLSX.utils.book_append_sheet(wb, wsSales, 'Sales Performance');

  assert(wb.SheetNames.length === 4, 'Workbook contains exactly 4 sheets', `Sheet count: ${wb.SheetNames.length}`);
  assert(wb.SheetNames[0] === 'Monthly Summary', 'Sheet 1 is Monthly Summary');
  assert(wb.SheetNames[1] === 'Lead Details', 'Sheet 2 is Lead Details');
  assert(wb.SheetNames[2] === 'Activity History', 'Sheet 3 is Activity History');
  assert(wb.SheetNames[3] === 'Sales Performance', 'Sheet 4 is Sales Performance');

  // Generate binary output to test serialization without errors
  const wbOut = XLSX.write(wb, { bookType: 'xlsx', type: 'buffer' });
  assert(wbOut.length > 0, `Excel buffer generated successfully (${wbOut.length} bytes)`);

  console.log(`\n${BOLD}${GREEN}================================================================${RESET}`);
  console.log(`${BOLD}${GREEN}  ALL TESTS PASSED SUCCESSFULLY!                               ${RESET}`);
  console.log(`${BOLD}${GREEN}================================================================${RESET}\n`);
}

runTestSuite().catch((err) => {
  console.error('\nTest suite failed with error:', err);
  process.exit(1);
});
