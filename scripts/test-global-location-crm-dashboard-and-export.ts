import { localTestStore } from '../src/services/localTestStore';
import { matchesLeadLocation } from '../src/features/crm/components/CRMReportExportModal';
import { generateCRMExcelWorkbook } from '../src/features/crm/utils/crmExcelExport';
import * as XLSX from 'xlsx';

const db = localTestStore.getDatabase();
const LOCAL_TEST_LEADS = db.leads;
const LOCAL_TEST_FOLLOW_UPS = db.followUps;
const LOCAL_TEST_USERS = db.users;

console.log('========================================================================');
console.log('🧪 VERIFICATION SUITE: GLOBAL LOCATION CRM DASHBOARD & EXCEL EXPORT');
console.log('========================================================================\n');

let passCount = 0;
let failCount = 0;

function assert(condition: boolean, testName: string, detail?: string) {
  if (condition) {
    console.log(`  ✅ PASS: ${testName}`);
    passCount++;
  } else {
    console.error(`  ❌ FAIL: ${testName}`);
    if (detail) console.error(`     Detail: ${detail}`);
    failCount++;
  }
}

// ---------------------------------------------------------------------------
// TEST 1: Dynamic Location Extraction from CRM Leads
// ---------------------------------------------------------------------------
console.log('--- TEST GROUP 1: Dynamic Location Extraction ---');
const locSet = new Set<string>();
LOCAL_TEST_LEADS.forEach((l) => {
  if (l.city && l.city.trim()) locSet.add(l.city.trim());
  else if (l.siteSurveyChecklist?.location && l.siteSurveyChecklist.location.trim()) locSet.add(l.siteSurveyChecklist.location.trim());
  else if (l.siteSurveyChecklist?.district && l.siteSurveyChecklist.district.trim()) locSet.add(l.siteSurveyChecklist.district.trim());
  else if (l.state && l.state.trim()) locSet.add(l.state.trim());
});
const extractedLocations = Array.from(locSet).sort();
console.log(`  Discovered ${extractedLocations.length} unique locations:`, extractedLocations);

assert(extractedLocations.includes('Coimbatore'), 'Extracts Coimbatore');
assert(extractedLocations.includes('Chennai'), 'Extracts Chennai');
assert(extractedLocations.includes('Palani'), 'Extracts Palani');
assert(extractedLocations.includes('Madurai'), 'Extracts Madurai');
assert(extractedLocations.includes('Pollachi'), 'Extracts Pollachi');
assert(extractedLocations.includes('Ooty'), 'Extracts Ooty');
assert(extractedLocations.length >= 7, 'Has at least 7 dynamic locations');

// ---------------------------------------------------------------------------
// TEST 2: matchesLeadLocation Helper Behavior
// ---------------------------------------------------------------------------
console.log('\n--- TEST GROUP 2: matchesLeadLocation Evaluation ---');
const cbeLead = LOCAL_TEST_LEADS.find(l => l.city === 'Coimbatore');
const chennaiLead = LOCAL_TEST_LEADS.find(l => l.city === 'Chennai');
const pollachiLead = LOCAL_TEST_LEADS.find(l => l.city === 'Pollachi');
const ootyLead = LOCAL_TEST_LEADS.find(l => l.city === 'Ooty');

assert(Boolean(cbeLead && matchesLeadLocation(cbeLead, 'Coimbatore')), 'Coimbatore lead matches "Coimbatore"');
assert(Boolean(cbeLead && matchesLeadLocation(cbeLead, 'coimbatore')), 'Location match is case-insensitive');
assert(Boolean(cbeLead && matchesLeadLocation(cbeLead, 'ALL')), 'Matches "ALL" location filter');
assert(Boolean(cbeLead && !matchesLeadLocation(cbeLead, 'Chennai')), 'Coimbatore lead does not match "Chennai"');

assert(Boolean(chennaiLead && matchesLeadLocation(chennaiLead, 'Chennai')), 'Chennai lead matches "Chennai"');
assert(Boolean(pollachiLead && matchesLeadLocation(pollachiLead, 'Pollachi')), 'Pollachi lead matches "Pollachi"');
assert(Boolean(ootyLead && matchesLeadLocation(ootyLead, 'Ooty')), 'Ooty lead matches "Ooty"');

// ---------------------------------------------------------------------------
// TEST 3: Telemetry Scoping Across Locations
// ---------------------------------------------------------------------------
console.log('\n--- TEST GROUP 3: Telemetry Scoping Across Locations ---');

function computeTelemetry(loc: string) {
  const scopedLeads = loc === 'ALL' 
    ? LOCAL_TEST_LEADS 
    : LOCAL_TEST_LEADS.filter(l => matchesLeadLocation(l, loc));

  const total = scopedLeads.length;
  const newCount = scopedLeads.filter(l => l.status === 'NEW').length;
  const contacted = scopedLeads.filter(l => l.status === 'CONTACTED').length;
  const followUp = scopedLeads.filter(l => l.status === 'FOLLOW_UP').length;
  const qualified = scopedLeads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length;
  const won = scopedLeads.filter(l => l.status === 'WON').length;
  const lost = scopedLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
  const pipelineValue = scopedLeads.reduce((s, l) => s + (Number(l.estimatedValue) || 0), 0);
  const conversionRate = total > 0 ? ((won / total) * 100).toFixed(1) + '%' : '0.0%';

  return { total, newCount, contacted, followUp, qualified, won, lost, pipelineValue, conversionRate };
}

const allTelemetry = computeTelemetry('ALL');
console.log('  ALL Locations Telemetry:', allTelemetry);
assert(allTelemetry.total === LOCAL_TEST_LEADS.length, 'All locations total leads matches store total');
assert(allTelemetry.pipelineValue > 0, 'All locations pipeline value is computed');

const cbeTelemetry = computeTelemetry('Coimbatore');
console.log('  Coimbatore Telemetry:', cbeTelemetry);
assert(cbeTelemetry.total > 0 && cbeTelemetry.total < allTelemetry.total, 'Coimbatore leads is a valid subset');

const chennaiTelemetry = computeTelemetry('Chennai');
console.log('  Chennai Telemetry:', chennaiTelemetry);
assert(chennaiTelemetry.total > 0 && chennaiTelemetry.total < allTelemetry.total, 'Chennai leads is a valid subset');

// Switching from Coimbatore to Chennai updates the telemetry
assert(cbeTelemetry.total !== chennaiTelemetry.total || cbeTelemetry.pipelineValue !== chennaiTelemetry.pipelineValue, 'Switching locations refreshes telemetry figures');

// ---------------------------------------------------------------------------
// TEST 4: Combined Filter Interoperability
// ---------------------------------------------------------------------------
console.log('\n--- TEST GROUP 4: Combined Filters (Location + Status + Source) ---');
const cbeWonLeads = LOCAL_TEST_LEADS.filter(l => matchesLeadLocation(l, 'Coimbatore') && l.status === 'WON');
const cbeNewLeads = LOCAL_TEST_LEADS.filter(l => matchesLeadLocation(l, 'Coimbatore') && l.status === 'NEW');
console.log(`  Coimbatore NEW: ${cbeNewLeads.length}, WON: ${cbeWonLeads.length}`);
assert(cbeNewLeads.length + cbeWonLeads.length <= cbeTelemetry.total, 'Combined location + status filter preserves subset hierarchy');

// ---------------------------------------------------------------------------
// TEST 5: Complete 4-Sheet Excel Report Generation
// ---------------------------------------------------------------------------
console.log('\n--- TEST GROUP 5: Complete 4-Sheet Excel Export Generation ---');

const testOptions = {
  leads: LOCAL_TEST_LEADS.filter(l => matchesLeadLocation(l, 'Coimbatore')),
  followUps: LOCAL_TEST_FOLLOW_UPS,
  teamMembers: LOCAL_TEST_USERS,
  selectedLocation: 'Coimbatore',
  selectedMonth: 1, // February
  selectedYear: 2026,
  dateRangeLabel: 'February 2026',
  generatedByName: 'System Test Auditor',
  companyName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
};

const wb = generateCRMExcelWorkbook(testOptions);

// Check Sheet Names
const sheetNames = wb.SheetNames;
console.log('  Generated Sheets:', sheetNames);
assert(sheetNames.includes('Dashboard Summary'), 'Contains Sheet 1: Dashboard Summary');
assert(sheetNames.includes('Complete Lead Details'), 'Contains Sheet 2: Complete Lead Details');
assert(sheetNames.includes('Follow-up & Activities'), 'Contains Sheet 3: Follow-up & Activities');
assert(sheetNames.includes('Sales Performance'), 'Contains Sheet 4: Sales Performance');

// Check Sheet 1: Dashboard Summary Content
const sheet1 = wb.Sheets['Dashboard Summary'];
const sheet1Json = XLSX.utils.sheet_to_json<string[]>(sheet1, { header: 1 });
const sheet1Text = JSON.stringify(sheet1Json);
assert(sheet1Text.includes('VIDEEP SOLAR SYSTEMS'), 'Sheet 1 has organization header');
assert(sheet1Text.includes('Coimbatore'), 'Sheet 1 includes selected location');
assert(sheet1Text.includes('Total Leads Received'), 'Sheet 1 has Total Leads KPI');
assert(sheet1Text.includes('Lead Conversion Rate'), 'Sheet 1 has Conversion Rate');
assert(sheet1Text.includes('LEAD PIPELINE BREAKDOWN BY STAGE'), 'Sheet 1 has stage breakdown section');

// Check Sheet 2: Complete Lead Details (31 Columns)
const sheet2 = wb.Sheets['Complete Lead Details'];
const sheet2Rows = XLSX.utils.sheet_to_json<string[]>(sheet2, { header: 1 });
const actualHeaders = sheet2Rows[0];
console.log(`  Sheet 2 Header Count: ${actualHeaders.length}`);

const expected31Headers = [
  'Lead ID',
  'Lead Reference Number',
  'Customer Name',
  'Company Name',
  'Contact Person',
  'Phone Number',
  'Email Address',
  'Country',
  'State',
  'City / Town',
  'Pincode',
  'Full Address',
  'Installation Site Location',
  'Lead Source',
  'Product Interest',
  'Lead Priority',
  'Lead Temperature',
  'Lead Created Date',
  'Current Lead Status',
  'Assigned Sales Person',
  'Estimated Project Value (₹)',
  'Requirement Notes',
  'Consumer Number',
  'Plant Size',
  'Structure Type',
  'Solar Type',
  'Phase',
  'DISCOM',
  'Won / Lost Status',
  'Closure Date',
  'Lost Reason',
];

assert(actualHeaders.length === 31, `Sheet 2 has exactly 31 columns (Found ${actualHeaders.length})`);

let headersMatch = true;
expected31Headers.forEach((expected, idx) => {
  if (actualHeaders[idx] !== expected) {
    console.error(`     Column ${idx + 1} mismatch: expected "${expected}", got "${actualHeaders[idx]}"`);
    headersMatch = false;
  }
});
assert(headersMatch, 'All 31 column headers exactly match the specification');

// Verify data rows in Sheet 2
assert(sheet2Rows.length > 1, `Sheet 2 contains data rows (Found ${sheet2Rows.length - 1} rows)`);
const firstDataRow = sheet2Rows[1];
console.log('  Sample Lead Row (First 6 columns):', firstDataRow.slice(0, 6));
assert(Boolean(firstDataRow[0]), 'First row has Lead ID');
assert(Boolean(firstDataRow[1]), 'First row has Lead Reference Number');
assert(Boolean(firstDataRow[2]), 'First row has Customer Name');

// Check Sheet 3: Follow-up & Activities
const sheet3 = wb.Sheets['Follow-up & Activities'];
const sheet3Rows = XLSX.utils.sheet_to_json<string[]>(sheet3, { header: 1 });
const sheet3Headers = sheet3Rows[0];
assert(sheet3Headers.length === 8, `Sheet 3 has 8 activity columns (Found ${sheet3Headers.length})`);
assert(sheet3Headers[0] === 'Activity Date & Time', 'Sheet 3 starts with Activity Date & Time');
assert(sheet3Headers[4] === 'Description / Remarks', 'Sheet 3 has Description / Remarks');

// Check Sheet 4: Sales Performance
const sheet4 = wb.Sheets['Sales Performance'];
const sheet4Rows = XLSX.utils.sheet_to_json<string[]>(sheet4, { header: 1 });
const sheet4Headers = sheet4Rows[0];
assert(sheet4Headers.length === 9, `Sheet 4 has 9 performance columns (Found ${sheet4Headers.length})`);
assert(sheet4Headers[0] === 'Sales Person Name', 'Sheet 4 starts with Sales Person Name');
assert(sheet4Headers[7] === 'Total Won Value (₹)', 'Sheet 4 has Total Won Value (₹)');
assert(sheet4Headers[8] === 'Conversion Rate (%)', 'Sheet 4 has Conversion Rate (%)');
assert(sheet4Rows.length > 1, `Sheet 4 contains sales performance rows (Found ${sheet4Rows.length - 1} rows)`);

// ---------------------------------------------------------------------------
// SUMMARY
// ---------------------------------------------------------------------------
console.log('\n========================================================================');
console.log(`TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
console.log('========================================================================');

if (failCount > 0) {
  process.exit(1);
} else {
  console.log('🎉 ALL LOCATION DASHBOARD & EXCEL EXPORT TESTS PASSED SUCCESSFULLY!\n');
}
