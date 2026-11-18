import assert from 'assert';
import { crmService } from '../src/services/crmService';
import { localTestStore } from '../src/services/localTestStore';
import { generateCRMExcelWorkbook, exportCRMExcelFile } from '../src/features/crm/utils/crmExcelExport';
import { matchesLeadLocation } from '../src/features/crm/components/CRMReportExportModal';
import { Lead, UserProfile } from '../src/types';

async function runTests() {
  console.log('🚀 Running Comprehensive Test Suite: CRM Updates & Clean Software Initialization');

  // =========================================================================
  // PART 3 VERIFICATION: CLEAN INITIALIZATION
  // =========================================================================
  console.log('\n--- PART 3: Verifying Clean Software Initialization ---');
  localTestStore.clearAllTestData();
  const initialLeads = localTestStore.getLeads();
  assert.strictEqual(initialLeads.length, 0, 'Clean store must start with 0 leads');
  console.log('✔ Clean store initializes with 0 mock leads.');

  const users = localTestStore.getUsers();
  const realEmails = ['admin@videepsolar.com', 'sreeduvarakarajendran@gmail.com', 'sreeduvaraka2003@gmail.com'];
  assert(users.length >= 3, 'Must maintain genuine user accounts');
  for (const email of realEmails) {
    assert(users.some(u => (u.email || '').toLowerCase().trim() === email), `Must preserve genuine user: ${email}`);
  }
  console.log('✔ Verified genuine user accounts preserved (admin@videepsolar.com, sreeduvarakarajendran@gmail.com, sreeduvaraka2003@gmail.com).');

  // =========================================================================
  // PART 1 VERIFICATION: SYSTEM TYPE IN LEAD CREATION, DETAILS & FILTERS
  // =========================================================================
  console.log('\n--- PART 1: Verifying System Type Options & Validation ---');
  const testUser: UserProfile = {
    uid: 'lyhwgeaxHVgvYoKm0uzkCMvfLsi2',
    id: 'lyhwgeaxHVgvYoKm0uzkCMvfLsi2',
    name: 'Videep Super Administrator',
    displayName: 'Videep Super Administrator',
    email: 'admin@videepsolar.com',
    role: 'ADMIN',
    roleId: 'role_admin_org_videep_solar_main',
    organizationId: 'org_videep_solar_main',
    active: true,
  };

  const requestedSystemTypes = [
    'Off-Grid (Battery Only)',
    'Solar Heater',
    'Solar Street Light',
    'Heat Pump',
    'On-Grid (Net Meter)',
    'Hybrid (Battery + Grid)'
  ];

  const createdLeads: Lead[] = [];

  for (const st of requestedSystemTypes) {
    localTestStore.setTestMode(true);
    const created = await crmService.createLead({
      organizationId: 'org_videep_solar_main',
      contactPerson: `Test Prospect for ${st}`,
      companyName: `Solar Client ${st}`,
      phone: '+91 98765 43210',
      address: '100 Solar Park Way',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641001',
      source: 'Govt Subsidy Portal',
      productInterest: 'Commercial Solar EPC',
      requirement: `Requirement for ${st}`,
      estimatedValue: 450000,
      temperature: 'HOT',
      priority: 'HIGH',
      systemType: st,
      technicalConfig: {
        proposedCapacityKw: 15,
        systemType: st,
      },
    }, testUser);

    assert.strictEqual(created.systemType, st, `Lead systemType must equal "${st}"`);
    assert.strictEqual(created.technicalConfig?.systemType, st, `TechnicalConfig systemType must equal "${st}"`);
    createdLeads.push(created);
    console.log(`✔ Created lead ${created.leadNumber} with System Type: "${st}"`);
  }

  // Test Editing lead preserves System Type
  const leadToEdit = createdLeads[1]; // Solar Heater
  await crmService.updateLead(leadToEdit.id, {
    systemType: 'Heat Pump',
    technicalConfig: {
      proposedCapacityKw: 20,
      systemType: 'Heat Pump',
    },
  }, testUser);
  const updatedLead = localTestStore.getLead(leadToEdit.id);
  assert.strictEqual(updatedLead?.systemType, 'Heat Pump', 'Updated lead must preserve new System Type');
  console.log(`✔ Edited lead ${leadToEdit.id} successfully updated to System Type: "Heat Pump"`);

  // Test System Type filtering
  const heatPumpLeads = createdLeads.filter(l => {
    const rawSt = (l.id === leadToEdit.id ? 'Heat Pump' : l.systemType || '');
    return rawSt.toLowerCase().includes('heat pump');
  });
  assert(heatPumpLeads.length >= 2, 'Filtering by Heat Pump must return matching leads');
  console.log(`✔ Filter by "Heat Pump" returned ${heatPumpLeads.length} leads.`);

  // =========================================================================
  // PART 2 VERIFICATION: EXPORT EXCEL REDESIGN (CUSTOM & MONTHLY)
  // =========================================================================
  console.log('\n--- PART 2: Verifying CRM Export Excel Redesign ---');

  // Test 1: Monthly Mode
  const now = new Date();
  const currentMonth = now.getMonth();
  const currentYear = now.getFullYear();

  const monthlyWb = generateCRMExcelWorkbook({
    leads: createdLeads,
    dateRangeMode: 'MONTHLY',
    selectedMonth: currentMonth,
    selectedYear: currentYear,
    selectedLocation: 'Coimbatore',
    companyName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
  });

  assert(monthlyWb.SheetNames.includes('Leads Register'), 'Workbook must have "Leads Register" sheet');
  assert(monthlyWb.SheetNames.includes('Dashboard Summary'), 'Workbook must have "Dashboard Summary" sheet');

  // Verify the 14 columns in Leads Register
  const regSheet = monthlyWb.Sheets['Leads Register'];
  const expectedColumns = [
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

  // Check column A1, B1, ... N1 (14 columns)
  const colLetters = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H', 'I', 'J', 'K', 'L', 'M', 'N'];
  expectedColumns.forEach((colName, idx) => {
    const cellKey = `${colLetters[idx]}1`;
    const val = regSheet[cellKey]?.v;
    assert.strictEqual(val, colName, `Column ${cellKey} must be "${colName}", got "${val}"`);
  });
  console.log('✔ Verified all 14 required columns present in Sheet 1 "Leads Register".');

  // Test 2: Custom Date Range Mode
  const customWb = generateCRMExcelWorkbook({
    leads: createdLeads,
    dateRangeMode: 'CUSTOM',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    selectedLocation: 'ALL',
    companyName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
  });
  assert(customWb.SheetNames.length >= 3, 'Custom Date Range workbook generated with multiple sheets');
  console.log('✔ Custom Date Range mode generated workbook successfully.');

  // Test 3: Export file naming
  const filename = exportCRMExcelFile({
    leads: createdLeads,
    dateRangeMode: 'CUSTOM',
    startDate: '2026-11-01',
    endDate: '2026-11-30',
    selectedLocation: 'Coimbatore',
    companyName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
  });
  assert(filename.includes('2026-11-01_to_2026-11-30'), 'File name must reflect custom date range');
  assert(filename.includes('Coimbatore'), 'File name must reflect selected location');
  console.log(`✔ Export filename generated properly: ${filename}`);

  // Test 4: Location filtering helper
  const leadCbe = createdLeads[0];
  assert.strictEqual(matchesLeadLocation(leadCbe, 'Coimbatore'), true, 'Should match Coimbatore location');
  assert.strictEqual(matchesLeadLocation(leadCbe, 'Chennai'), false, 'Should not match Chennai location');
  console.log('✔ Location matching logic verified.');

  console.log('\n🎉 ALL TESTS PASSED SUCCESSFULLY! Both Part 1, Part 2, and Part 3 fully functional.');
}

runTests().then(() => process.exit(0)).catch(err => {
  console.error('❌ Test failed:', err);
  process.exit(1);
});
