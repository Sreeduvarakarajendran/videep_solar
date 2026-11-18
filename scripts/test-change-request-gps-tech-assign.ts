/**
 * CHANGE REQUEST VERIFICATION SUITE — GPS SYNCHRONIZATION & TECHNICAL ASSIGNMENT RULE
 *
 * Covers ALL 18 scenarios in CHANGE 4:
 *  1-9.  Sales login -> Assigned lead -> Phase 2 SO Form -> Get Current Location -> Lat/Lng populate
 *        -> Saves to Lead/SalesOrderForm -> Synchronizes to Desktop -> Recapture updates latest coords & timestamp
 * 10.   GPS permission denied / invalid dummy (0,0 or NaN) rejected without dummy coords
 * 11-14. Technical Person assigned when quotation is DRAFT / before approval, PENDING_ADMIN_APPROVAL,
 *        APPROVED, CHANGES_REQUESTED, and REJECTED
 * 15-18. Technical Person sees Sales GPS -> Captures Actual Site Survey GPS -> Updates Desktop CRM ->
 *        Sales Person coordinates remain completely unchanged; Quotation Approval & Final SO rules preserved.
 *
 * Run offline (isolated localTestStore):
 *   npx tsx scripts/test-change-request-gps-tech-assign.ts
 *
 * Run against live Firebase Auth + Firestore onSnapshot (outside sandbox, after deploying firestore.rules):
 *   LIVE_FIREBASE=1 npx tsx scripts/test-change-request-gps-tech-assign.ts --live
 */

import assert from 'node:assert';
import { crmService } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { localTestStore } from '../src/services/localTestStore';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import { DEFAULT_ROLE_PERMISSIONS as MOBILE_ROLE_PERMISSIONS } from '../mobile-app/src/types/auth.types';

async function runIsolatedTests() {
  console.log('========================================================================');
  console.log('🧪 CHANGE REQUEST SUITE (ISOLATED): GPS SYNC & FLEXIBLE TECH ASSIGNMENT');
  console.log('========================================================================\n');

  localTestStore.clearAllTestData();
  localTestStore.setTestMode(true);
  const orgId = 'org_videep_local_test';

  const adminUser = { uid: 'uid_admin_01', name: 'Super Admin', role: 'ADMIN' };
  const telecallerUser = { uid: 'uid_tele_01', name: 'Kavya Telecaller', role: 'TELECALLING' };
  const salesUser = { uid: 'uid_sales_01', name: 'Arun Sales', role: 'SALES' };
  const techUser = { uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3', name: 'Sreedhu Varaka', role: 'TECHNICAL' };

  // Test Cases 1 & 2: Lead created -> assigned to Sales UID -> visible to Sales
  const lead = await crmService.createLead(
    {
      organizationId: orgId,
      contactPerson: 'Karthik Subramanian',
      phone: '9843011224',
      address: '12 Race Course Road',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641018',
      source: 'Website',
      requirement: '5 kW On-Grid Rooftop Solar',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO', discomConsumerNumber: '031260088991' },
      estimatedValue: 340000,
      priority: 'HIGH',
    },
    adminUser
  );
  const assignedSalesLead = await crmService.assignLeadToSalesFromTelecalling(
    lead.id,
    salesUser.uid,
    salesUser.name,
    telecallerUser,
    'Assigned to Sales Person'
  );
  assert.strictEqual(assignedSalesLead.assignedTo, salesUser.uid);
  const allLeads = await crmService.getLeads(orgId);
  assert.ok(allLeads.some((l) => l.id === lead.id && l.assignedTo === salesUser.uid));
  console.log('✅ [CR-01..02] Sales assigned lead visible for UID:', salesUser.uid);

  // Test Cases 3-7: Sales completes Phase 2 SO Form & clicks Get Current Location -> populates & syncs
  const withFirstGps = await crmService.saveSalesPersonGps(
    lead.id,
    {
      latitude: 11.001234,
      longitude: 76.961234,
      accuracyMeters: 12,
      isManual: false,
      addressLabel: 'Coimbatore Visit #1',
    },
    salesUser
  );
  const firstCapturedAt = withFirstGps.salesLocation?.capturedAt;
  assert.strictEqual(withFirstGps.salesLocation?.latitude, 11.001234);
  assert.strictEqual(withFirstGps.salesLocation?.longitude, 76.961234);
  assert.strictEqual(withFirstGps.salesLocation?.accuracyMeters, 12);
  assert.strictEqual(withFirstGps.salesLocation?.captureMethod, 'GPS');
  assert.strictEqual(withFirstGps.salesLocation?.capturedBy, salesUser.uid);

  const afterForm = await crmService.saveSalesOrderForm(
    lead.id,
    {
      customerName: 'Karthik Subramanian',
      customerContactNumber: '9843011224',
      billingAddress: '12 Race Course Road, Coimbatore',
      tnebConsumerNumber: '031260088991',
      ebSanctionedLoadAndPhase: '3 Phase, 8 KW',
      solarPlantCapacity: '5 kW',
      totalProjectCost: '3,40,000',
    },
    'COMPLETED',
    salesUser
  );
  assert.strictEqual(afterForm.salesOrderForm?.customerName, 'Karthik Subramanian');
  assert.strictEqual(afterForm.salesOrderForm?.salesLocation?.latitude, 11.001234);
  assert.strictEqual(afterForm.salesOrderForm?.salesLocation?.longitude, 76.961234);
  console.log('✅ [CR-03..07] Phase 2 SO Form & First Sales GPS capture synced');

  // Test Cases 8 & 9: Capture GPS location again -> Desktop reflects latest saved location & preserves customer fields
  await new Promise((r) => setTimeout(r, 15));
  const withSecondGps = await crmService.saveSalesPersonGps(
    lead.id,
    {
      latitude: 11.005678,
      longitude: 76.969876,
      accuracyMeters: 6,
      isManual: false,
      addressLabel: 'Coimbatore Visit #2 (Rooftop Entrance)',
    },
    salesUser
  );
  assert.strictEqual(withSecondGps.salesLocation?.latitude, 11.005678);
  assert.strictEqual(withSecondGps.salesLocation?.longitude, 76.969876);
  assert.strictEqual(withSecondGps.salesLocation?.accuracyMeters, 6);
  assert.strictEqual(withSecondGps.salesOrderForm?.salesLocation?.latitude, 11.005678);
  assert.strictEqual(withSecondGps.salesOrderForm?.customerName, 'Karthik Subramanian');
  assert.notStrictEqual(withSecondGps.salesLocation?.capturedAt, firstCapturedAt);
  console.log('✅ [CR-08..09] Re-captured GPS reflected latest coordinates without overwriting customer info');

  // Test Case 10: GPS permission denied / invalid dummy coordinates must not store dummy values
  await assert.rejects(
    async () => {
      await crmService.saveSalesPersonGps(
        lead.id,
        { latitude: '', longitude: '', isManual: false },
        salesUser
      );
    },
    /Valid numeric latitude and longitude/
  );
  const afterInvalidAttempt = await crmService.getLeadById(lead.id);
  assert.strictEqual(afterInvalidAttempt?.salesLocation?.latitude, 11.005678);
  console.log('✅ [CR-10] Empty/denied GPS rejected cleanly without dummy coordinates');

  // Test Cases 11-14: Technical Person assigned BEFORE Admin Approval across all quotation statuses
  // 11a: Before any quotation exists / DRAFT
  const assignNoQuote = await crmService.transferLeadToTechnical(
    lead.id,
    techUser.uid,
    techUser.name,
    'Pre-quotation technical inspection',
    salesUser
  );
  assert.strictEqual(assignNoQuote.technicalEngineerId, techUser.uid);

  const qDraft = await quotationService.createQuotation(
    {
      organizationId: orgId,
      customerId: `cust_${lead.id}`,
      customerName: 'Karthik Subramanian',
      customerPhone: '9843011224',
      leadId: lead.id,
      leadNumber: lead.leadNumber,
      assignedSalespersonId: salesUser.uid,
      assignedSalespersonName: salesUser.name,
      validUntil: '2026-12-31',
      status: 'DRAFT',
      items: [{ productName: 'Waaree 540W Mono PERC', quantity: 10, unitPrice: 18000, taxRate: 13.8 }],
    },
    salesUser
  );
  localTestStore.updateLead(lead.id, { quotationId: qDraft.id, quotationStatus: 'DRAFT', adminApprovalStatus: 'PENDING' });
  const assignDraft = await crmService.transferLeadToTechnical(lead.id, techUser.uid, techUser.name, 'Quote is DRAFT', salesUser);
  assert.strictEqual(assignDraft.technicalEngineerId, techUser.uid);
  assert.strictEqual(assignDraft.adminApprovalStatus, 'PENDING');
  console.log('✅ [CR-11] Technical assigned before Admin approval (No Quote & DRAFT)');

  // 12: While PENDING_ADMIN_APPROVAL
  await quotationService.updateQuotationStatus(qDraft.id, 'PENDING_ADMIN_APPROVAL', salesUser);
  const assignPending = await crmService.transferLeadToTechnical(lead.id, techUser.uid, techUser.name, 'Quote is PENDING_ADMIN_APPROVAL', salesUser);
  assert.strictEqual(assignPending.quotationStatus, 'PENDING_ADMIN_APPROVAL');
  assert.strictEqual(assignPending.adminApprovalStatus, 'PENDING');
  console.log('✅ [CR-12] Technical assigned while quotation PENDING_ADMIN_APPROVAL (no false APPROVED overwrite)');

  // 14: When CHANGES_REQUESTED & REJECTED
  await quotationService.updateQuotationStatus(qDraft.id, 'CHANGES_REQUESTED', adminUser, 'Add DC isolator');
  const assignChanges = await crmService.transferLeadToTechnical(lead.id, techUser.uid, techUser.name, 'Quote CHANGES_REQUESTED', salesUser);
  assert.strictEqual(assignChanges.quotationStatus, 'CHANGES_REQUESTED');

  await quotationService.updateQuotationStatus(qDraft.id, 'REJECTED', adminUser, 'Superseded quote');
  const assignRejected = await crmService.transferLeadToTechnical(lead.id, techUser.uid, techUser.name, 'Quote REJECTED', salesUser);
  assert.strictEqual(assignRejected.quotationStatus, 'REJECTED');
  console.log('✅ [CR-14] Technical assigned during CHANGES_REQUESTED & REJECTED');

  // 13: After APPROVED + Change 3: Admin approval required & NEVER auto-creates Sales Order
  const q2 = await quotationService.createQuotationRevision(
    qDraft.id,
    { notes: 'Added DC isolator v2' },
    salesUser
  );
  await quotationService.updateQuotationStatus(q2.id, 'PENDING_ADMIN_APPROVAL', salesUser);
  await quotationService.updateQuotationStatus(q2.id, 'APPROVED', adminUser);
  const approvedQ2 = await quotationService.getQuotationById(q2.id);
  assert.strictEqual(approvedQ2?.adminApprovalStatus, 'APPROVED');
  assert.strictEqual(approvedQ2?.salesOrderId, undefined, 'Approving quotation must NEVER auto-create Sales Order');
  assert.strictEqual(localTestStore.getSalesOrders().length, 0);

  const assignApproved = await crmService.transferLeadToTechnical(lead.id, techUser.uid, techUser.name, 'Quote APPROVED', salesUser);
  assert.strictEqual(assignApproved.adminApprovalStatus, 'APPROVED');
  assert.strictEqual(localTestStore.getSalesOrders().length, 0, 'Assigning Technical must NEVER auto-create Sales Order');
  console.log('✅ [CR-13] Technical assigned after APPROVED; zero auto-Sales-Order created');

  // Test Cases 15-18: Technical sees Sales GPS, submits Actual Site Coordinates, Sales GPS remains unchanged
  const techSeenLead = await crmService.getLeadById(lead.id);
  assert.strictEqual(techSeenLead?.salesLocation?.latitude, 11.005678);
  assert.strictEqual(techSeenLead?.salesLocation?.longitude, 76.969876);

  // Confirm Technical still blocked from Quotations
  assert.ok(!DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
  assert.ok(!MOBILE_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
  await assert.rejects(
    async () => {
      await quotationService.createQuotation(
        {
          organizationId: orgId,
          customerId: `cust_${lead.id}`,
          customerName: 'Karthik Subramanian',
          customerPhone: '9843011224',
          leadId: lead.id,
          assignedSalespersonId: techUser.uid,
          assignedSalespersonName: techUser.name,
          validUntil: '2026-12-31',
          items: [{ productName: 'Test Panel', quantity: 1, unitPrice: 10000, taxRate: 13.8 }],
        },
        techUser
      );
    },
    /Technical Engineers perform Site Surveys only/
  );

  const afterSurvey = await crmService.saveSiteSurveyChecklist(
    lead.id,
    {
      date: '2026-11-12',
      location: 'Race Course Site Rooftop',
      district: 'Coimbatore',
      latitude: '11.007999',
      longitude: '76.972111',
      gpsAccuracy: 4,
      captureMethod: 'GPS',
      surveyorName: techUser.name,
      customerName: 'Karthik Subramanian',
      contactNumber: '9843011224',
      proposedPlantCapacity: '5 kW',
    },
    'COMPLETED',
    techUser
  );

  // Verify independent dual coordinates
  assert.strictEqual(afterSurvey.siteLocation?.latitude, 11.007999);
  assert.strictEqual(afterSurvey.siteLocation?.longitude, 76.972111);
  assert.strictEqual(afterSurvey.siteLocation?.accuracyMeters, 4);
  assert.strictEqual(afterSurvey.siteLocation?.capturedBy, techUser.uid);
  assert.strictEqual(afterSurvey.salesLocation?.latitude, 11.005678, 'Sales GPS MUST remain completely unchanged!');
  assert.strictEqual(afterSurvey.salesLocation?.longitude, 76.969876, 'Sales GPS MUST remain completely unchanged!');
  assert.strictEqual(afterSurvey.salesOrderForm?.salesLocation?.latitude, 11.005678);
  console.log('✅ [CR-15..18] Site Survey GPS (11.007999, 76.972111) saved independently; Sales GPS (11.005678, 76.969876) preserved untouched');

  localTestStore.clearAllTestData();
  localTestStore.setTestMode(false);
  console.log('\n🎉 ALL 18 CHANGE REQUEST SCENARIOS PASSED (ISOLATED SUITE)');
}

async function runLiveFirebaseTest() {
  console.log('========================================================================');
  console.log('🔥 LIVE FIREBASE FIRESTORE ONSNAPSHOT SYNC TEST');
  console.log('========================================================================\n');

  const { auth, db } = await import('../src/lib/firebase');
  const { signInWithEmailAndPassword } = await import('firebase/auth');
  const { doc, onSnapshot, deleteDoc } = await import('firebase/firestore');

  const email = process.env.TEST_USER_EMAIL || 'admin@videepsolar.com';
  const password = process.env.TEST_USER_PASSWORD;
  if (!password) {
    throw new Error('Set TEST_USER_PASSWORD in environment to run --live Firebase verification.');
  }

  const cred = await signInWithEmailAndPassword(auth, email, password);
  const actor = { uid: cred.user.uid, name: cred.user.displayName || 'Admin Tester', role: 'ADMIN' };
  const lead = await crmService.createLead(
    {
      organizationId: 'org_videep_solar_main',
      contactPerson: 'Live GPS Sync Verification',
      phone: '9999900000',
      address: 'Coimbatore Test Site',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641001',
      source: 'Website',
      requirement: '3 kW On-Grid',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
      estimatedValue: 200000,
      priority: 'LOW',
    },
    actor
  );

  let latestSnapshot: any = null;
  const unsub = onSnapshot(doc(db, 'leads', lead.id), (snap) => {
    if (snap.exists()) latestSnapshot = snap.data();
  });

  try {
    await crmService.saveSalesOrderForm(
      lead.id,
      {
        customerName: 'Live GPS Sync Verification',
        customerContactNumber: '9999900000',
        billingAddress: 'Coimbatore Test Site',
        solarPlantCapacity: '3 kW',
        salesLocation: {
          latitude: 11.0111,
          longitude: 76.9555,
          accuracyMeters: 5,
          capturedAt: new Date().toISOString(),
          capturedBy: actor.uid,
          capturedByName: actor.name,
          captureMethod: 'GPS',
        },
      },
      'COMPLETED',
      actor
    );
    await new Promise((r) => setTimeout(r, 1500));
    assert.strictEqual(latestSnapshot?.salesLocation?.latitude, 11.0111);
    assert.strictEqual(latestSnapshot?.salesOrderForm?.salesLocation?.longitude, 76.9555);
    console.log('✅ Live Firestore onSnapshot synced Sales Location accurately on Lead:', lead.id);
  } finally {
    unsub();
    await deleteDoc(doc(db, 'leads', lead.id));
    console.log('🧹 Cleaned up temporary live test Lead:', lead.id);
  }
}

const isLive = process.argv.includes('--live') || process.env.LIVE_FIREBASE === '1';
(isLive ? runLiveFirebaseTest() : runIsolatedTests()).catch((err) => {
  console.error('❌ Verification failed:', err);
  process.exit(1);
});

