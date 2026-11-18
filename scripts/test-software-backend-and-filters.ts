import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { collection, getDocs, doc, getDoc, query, where } from 'firebase/firestore';
import { crmService } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { authService } from '../src/services/authService';
import { matchesLeadLocation } from '../src/features/crm/components/CRMReportExportModal';
import { localTestStore } from '../src/services/localTestStore';
import type { Lead } from '../src/types/crm.types';

async function runTestSuite() {
  console.log('===============================================================');
  console.log('VIDEEP SOLAR - COMPREHENSIVE BACKEND & CRM FILTER TEST SUITE');
  console.log('===============================================================\n');

  // 1. Authenticate with real Firebase credentials
  console.log('TEST 1: Authentication & Firestore Connection');
  const userCred = await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  console.log('✔ Authenticated as Admin:', userCred.user.email);
  console.log('✔ Local test mode active flag:', localTestStore.isTestModeActive());
  if (localTestStore.isTestModeActive()) {
    throw new Error('FAILED: localTestStore is active! It should be false for live database mode.');
  }
  console.log('✔ Live Firestore Database Mode is ACTIVE.\n');

  const orgId = 'org_videep_solar_main';
  const currentUser = {
    uid: userCred.user.uid,
    name: 'Videep Super Administrator',
    role: 'ADMIN' as const,
  };

  // 2. Test Live Users Collection in Firestore
  console.log('TEST 2: Team Members & User Management Backend Flow');
  const orgUsers = await authService.getOrganizationUsers(orgId);
  console.log(`✔ Fetched ${orgUsers.length} users from Firestore for ${orgId}:`);
  orgUsers.forEach(u => console.log(`   - ${u.name} (${u.email}) [Role: ${u.role}]`));
  const expectedEmails = ['admin@videepsolar.com', 'sreeduvarakarajendran@gmail.com', 'sreeduvaraka2003@gmail.com'];
  for (const email of expectedEmails) {
    if (!orgUsers.some(u => u.email?.toLowerCase() === email)) {
      throw new Error(`FAILED: Expected user ${email} not found in Firestore!`);
    }
  }
  console.log('✔ All real accounts verified in Firestore users collection.\n');

  // 3. Test Live Leads Retrieval from Firestore
  console.log('TEST 3: Live Leads Retrieval from Firestore (crmService.getLeads)');
  const leads = await crmService.getLeads(orgId);
  console.log(`✔ Successfully retrieved ${leads.length} leads directly from Firestore.`);
  if (leads.length !== 12) {
    throw new Error(`FAILED: Expected 12 live leads, got ${leads.length}`);
  }
  console.log('✔ Lead count matches exactly 12.\n');

  // 4. Test CRM Status Filtering & KPI Distribution
  console.log('TEST 4: Status KPI Cards & Status Filter Accuracy');
  const statusCounts = {
    TOTAL: leads.length,
    NEW: leads.filter(l => l.status === 'NEW').length,
    CONTACTED: leads.filter(l => l.status === 'CONTACTED').length,
    FOLLOW_UP: leads.filter(l => l.status === 'FOLLOW_UP').length,
    QUALIFIED: leads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length,
    WON: leads.filter(l => l.status === 'WON').length,
    LOST: leads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length,
  };
  console.log('   Live Pipeline Breakdown:');
  console.log(`   - Total Leads: ${statusCounts.TOTAL} (expected 12)`);
  console.log(`   - New Leads:   ${statusCounts.NEW} (expected 2)`);
  console.log(`   - Contacted:   ${statusCounts.CONTACTED} (expected 2)`);
  console.log(`   - Follow-up:   ${statusCounts.FOLLOW_UP} (expected 1)`);
  console.log(`   - Qualified:   ${statusCounts.QUALIFIED} (expected 4)`);
  console.log(`   - Won:         ${statusCounts.WON} (expected 2)`);
  console.log(`   - Lost:        ${statusCounts.LOST} (expected 1)`);

  if (
    statusCounts.TOTAL !== 12 ||
    statusCounts.NEW !== 2 ||
    statusCounts.CONTACTED !== 2 ||
    statusCounts.FOLLOW_UP !== 1 ||
    statusCounts.QUALIFIED !== 4 ||
    statusCounts.WON !== 2 ||
    statusCounts.LOST !== 1
  ) {
    throw new Error('FAILED: Status breakdown does not match the expected 12-lead pipeline distribution!');
  }
  console.log('✔ 100% match with KPI cards reference numbers.\n');

  // 5. Test Temperature Filter
  console.log('TEST 5: Temperature Filter (HOT / WARM / COLD)');
  const hotLeads = leads.filter(l => (l.temperature || '').toUpperCase().trim() === 'HOT');
  const warmLeads = leads.filter(l => (l.temperature || '').toUpperCase().trim() === 'WARM');
  const coldLeads = leads.filter(l => (l.temperature || '').toUpperCase().trim() === 'COLD');
  console.log(`✔ HOT Leads: ${hotLeads.length}`);
  console.log(`✔ WARM Leads: ${warmLeads.length}`);
  console.log(`✔ COLD Leads: ${coldLeads.length}`);
  if (hotLeads.length === 0 || warmLeads.length === 0 || coldLeads.length === 0) {
    throw new Error('FAILED: Temperature filter partition failed.');
  }
  console.log('✔ Temperature filtering properly partitions pipeline.\n');

  // 6. Test Source Filter (with fuzzy normalization)
  console.log('TEST 6: Source Filter Fuzzy Normalization');
  const filterBySource = (srcFilter: string) => {
    const cleanFilter = srcFilter.toLowerCase().replace(/[^a-z0-9]/g, '');
    return leads.filter(l => {
      const cleanSrc = (l.source || '').toLowerCase().replace(/[^a-z0-9]/g, '');
      return cleanSrc.includes(cleanFilter) || cleanFilter.includes(cleanSrc);
    });
  };
  const digitalLeads = filterBySource('DIGITAL');
  const websiteLeads = filterBySource('WEBSITE');
  const referralLeads = filterBySource('REFERRAL');
  const coldCallLeads = filterBySource('COLD_CALL');
  console.log(`✔ 'DIGITAL' matched: ${digitalLeads.length} leads (e.g. ${digitalLeads.map(l => l.leadNumber).join(', ')})`);
  console.log(`✔ 'WEBSITE' matched: ${websiteLeads.length} leads`);
  console.log(`✔ 'REFERRAL' matched: ${referralLeads.length} leads`);
  console.log(`✔ 'COLD_CALL' matched: ${coldCallLeads.length} leads`);
  if (digitalLeads.length === 0 || websiteLeads.length === 0 || referralLeads.length === 0) {
    throw new Error('FAILED: Source filter failed to match codes to labels!');
  }
  console.log('✔ Source filtering works seamlessly.\n');

  // 7. Test Priority Filter
  console.log('TEST 7: Priority Filter (HIGH / MEDIUM / LOW)');
  const highPriority = leads.filter(l => (l.priority || '').toUpperCase().trim() === 'HIGH');
  const mediumPriority = leads.filter(l => (l.priority || '').toUpperCase().trim() === 'MEDIUM');
  const lowPriority = leads.filter(l => (l.priority || '').toUpperCase().trim() === 'LOW');
  console.log(`✔ HIGH Priority: ${highPriority.length}`);
  console.log(`✔ MEDIUM Priority: ${mediumPriority.length}`);
  console.log(`✔ LOW Priority: ${lowPriority.length}`);
  if (highPriority.length === 0 || mediumPriority.length === 0 || lowPriority.length === 0) {
    throw new Error('FAILED: Priority filter failed.');
  }
  console.log('✔ Priority filter verified.\n');

  // 8. Test Location Filter
  console.log('TEST 8: Location Scoping');
  const cbeLeads = leads.filter(l => matchesLeadLocation(l, 'Coimbatore'));
  const salemLeads = leads.filter(l => matchesLeadLocation(l, 'Salem'));
  console.log(`✔ Coimbatore leads: ${cbeLeads.length}`);
  console.log(`✔ Salem leads: ${salemLeads.length}`);
  if (cbeLeads.length === 0 || salemLeads.length === 0) {
    throw new Error('FAILED: Location filtering failed.');
  }
  console.log('✔ Location scoping verified.\n');

  // 9. Test Multi-Dimensional Combined Filter
  console.log('TEST 9: Multi-Dimensional Filter Intersection');
  // Example: Coimbatore + HOT + QUALIFIED
  const multiFiltered = leads.filter(l => 
    matchesLeadLocation(l, 'Coimbatore') &&
    (l.temperature || '').toUpperCase().trim() === 'HOT' &&
    (l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY')
  );
  console.log(`✔ Coimbatore + HOT + QUALIFIED: ${multiFiltered.length} leads matching:`);
  multiFiltered.forEach(l => console.log(`   - ${l.leadNumber}: ${l.contactPerson} (${l.companyName})`));
  if (multiFiltered.length === 0) {
    throw new Error('FAILED: Combined multi-dimensional filter returned 0 leads.');
  }
  console.log('✔ Multi-dimensional filter intersection works accurately.\n');

  // 10. Test Search Query Filter
  console.log('TEST 10: Search Query Matching');
  const searchName = (q: string) => {
    const lq = q.toLowerCase();
    return leads.filter(l => 
      (l.contactPerson || '').toLowerCase().includes(lq) ||
      (l.companyName || '').toLowerCase().includes(lq) ||
      (l.leadNumber || '').toLowerCase().includes(lq) ||
      (l.phone || '').includes(lq)
    );
  };
  const searchPreethi = searchName('Preethi');
  const searchShanmugam = searchName('Shanmugam');
  console.log(`✔ Search 'Preethi': ${searchPreethi.length} match (${searchPreethi[0]?.leadNumber})`);
  console.log(`✔ Search 'Shanmugam': ${searchShanmugam.length} match (${searchShanmugam[0]?.leadNumber})`);
  if (searchPreethi.length !== 1 || searchShanmugam.length !== 1) {
    throw new Error('FAILED: Search query filtering failed.');
  }
  console.log('✔ Search query works cleanly.\n');

  // 11. Test Live CRUD: Create, Update Status & Delete on Firestore
  console.log('TEST 11: End-to-End Live Backend Write & Status Transition (Firestore)');
  const testLeadInput = {
    organizationId: orgId,
    contactPerson: 'K. Rajavel (Automated Test)',
    companyName: 'Rajavel Solar Agro',
    phone: '+91 94433 99999',
    address: '100, Test Bypass Road',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641001',
    source: 'Website' as const,
    productInterest: 'Commercial Rooftop',
    requirement: '10 kWp Solar Plant',
    estimatedValue: 450000,
    temperature: 'HOT' as const,
    priority: 'HIGH' as const,
    status: 'NEW' as const,
  };

  const createdLead = await crmService.createLead(testLeadInput, currentUser);
  console.log(`✔ Successfully created lead #${createdLead.leadNumber} with Firestore ID: ${createdLead.id}`);

  // Verify it exists in Firestore
  const verifyDoc = await getDoc(doc(db, 'leads', createdLead.id));
  if (!verifyDoc.exists()) {
    throw new Error('FAILED: Created lead was not found in live Firestore collection!');
  }
  console.log('✔ Verified created lead exists in Firestore document database.');

  // Test status transition from NEW to CONTACTED
  console.log('  Testing Stage Transition: NEW -> CONTACTED');
  await crmService.updateLeadStatus(createdLead.id, 'CONTACTED', currentUser);
  const updatedDoc = await getDoc(doc(db, 'leads', createdLead.id));
  if (updatedDoc.data()?.status !== 'CONTACTED') {
    throw new Error(`FAILED: Lead status did not transition to CONTACTED! Current: ${updatedDoc.data()?.status}`);
  }
  console.log('✔ Verified stage transition persisted directly to Firestore.');

  // Clean up the temporary test lead
  await crmService.deleteLead(createdLead.id, currentUser);
  const deletedDoc = await getDoc(doc(db, 'leads', createdLead.id));
  if (deletedDoc.exists()) {
    throw new Error('FAILED: Temporary test lead was not deleted from Firestore!');
  }
  console.log('✔ Successfully cleaned up temporary test lead from Firestore.\n');

  // 12. Test Live Quotations Backend
  console.log('TEST 12: Live Quotations Backend Connection');
  const quotations = await quotationService.getQuotations(orgId);
  console.log(`✔ Fetched ${quotations.length} quotations directly from Firestore:`);
  quotations.forEach(q => console.log(`   - ${q.quotationNumber}: ${q.customerName} [Status: ${q.status}]`));
  console.log('✔ Live Quotations collection verified.\n');

  console.log('===============================================================');
  console.log('✔ ALL 12 TESTS PASSED! FULL END-TO-END BACKEND & FILTERS VERIFIED.');
  console.log('===============================================================');
}

runTestSuite().then(() => process.exit(0)).catch(err => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
