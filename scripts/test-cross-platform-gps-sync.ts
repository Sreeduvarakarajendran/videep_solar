/**
 * IMPLEMENTATION 1 — CROSS-PLATFORM GPS, SYNC, ROLE SEPARATION & EDGE-CASE SUITE
 *
 * Uses isolated localTestStore data (zero production Firebase contamination).
 */

import assert from 'node:assert';
import { crmService } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { localTestStore } from '../src/services/localTestStore';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import { DEFAULT_ROLE_PERMISSIONS as MOBILE_ROLE_PERMISSIONS } from '../mobile-app/src/types/auth.types';

async function runCrossPlatformTests() {
  console.log('========================================================================');
  console.log('🧪 IMPLEMENTATION 1 — CROSS-PLATFORM GPS, SYNC & SECURITY TEST SUITE');
  console.log('========================================================================\n');

  localTestStore.clearAllTestData();
  localTestStore.setTestMode(true);
  const orgId = 'org_videep_local_test';

  const adminUser = { uid: 'uid_admin_01', name: 'Super Admin', role: 'ADMIN' };
  const telecallerUser = { uid: 'uid_tele_01', name: 'Kavya Telecaller', role: 'TELECALLING' };
  const salesUser = { uid: 'uid_sales_01', name: 'Arun Sales', role: 'SALES' };
  const wrongSalesUser = { uid: 'uid_sales_other', name: 'Other Sales', role: 'SALES' };
  const techUser = { uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3', name: 'Sreedhu Varaka', role: 'TECHNICAL' };

  let leadId = '';
  let quoteId = '';

  // 1. Desktop creates lead (System Type + Location + DISCOM)
  const createdLead = await crmService.createLead(
    {
      organizationId: orgId,
      contactPerson: 'Suresh Krishnan',
      phone: '9842211223',
      address: '24 Avinashi Road',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641014',
      source: 'Website',
      requirement: '5 kWp On-Grid',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO', discomConsumerNumber: '031260043500' },
      estimatedValue: 325000,
      priority: 'HIGH',
    },
    adminUser
  );
  leadId = createdLead.id;
  assert.strictEqual(createdLead.workflowStage, 'TELECALLING');
  console.log('✅ [CP-01] Desktop Lead Created:', createdLead.leadNumber);

  // 2. Telecalling updates call status & assigns Sales Person UID
  await crmService.logTelecallingActivity(
    leadId,
    { callStatus: 'QUALIFIED', callRemarks: 'Customer verified EB consumer card & roof space.' },
    telecallerUser
  );
  const assignedLead = await crmService.assignLeadToSalesFromTelecalling(
    leadId,
    salesUser.uid,
    salesUser.name,
    telecallerUser,
    'Qualified for site visit'
  );
  assert.strictEqual(assignedLead.assignedTo, salesUser.uid);
  assert.strictEqual(assignedLead.workflowStage, 'SALES_ASSIGNED');
  // Verify wrong sales user UID does NOT match assignment filter
  assert.notStrictEqual(assignedLead.assignedTo, wrongSalesUser.uid);
  console.log('✅ [CP-02] Telecalling assigned Sales UID cleanly:', salesUser.uid);

  // 3. Reject Invalid / Dummy Sales GPS Coordinates (NaN / empty)
  await assert.rejects(
    async () => {
      await crmService.saveSalesPersonGps(
        leadId,
        { latitude: 'not-a-number', longitude: '', isManual: true },
        salesUser
      );
    },
    /Valid numeric latitude and longitude/
  );
  console.log('✅ [CP-03] Rejected invalid/dummy Sales GPS coordinates');

  // 4. Sales Person completes Phase 2 Sales Order Form + Captures Sales GPS Location
  const withSalesGps = await crmService.saveSalesPersonGps(
    leadId,
    {
      latitude: 11.016844,
      longitude: 76.955832,
      accuracyMeters: 8,
      isManual: false,
      addressLabel: 'Coimbatore Sales Visit',
    },
    salesUser
  );
  assert.ok(withSalesGps.salesLocation);
  assert.strictEqual(withSalesGps.salesLocation.captureMethod, 'GPS');
  assert.strictEqual(withSalesGps.salesLocation.accuracyMeters, 8);
  assert.strictEqual(withSalesGps.salesLocation.capturedBy, salesUser.uid);

  const afterPhase2 = await crmService.saveSalesOrderForm(
    leadId,
    {
      customerName: 'Suresh Krishnan',
      customerContactNumber: '9842211223',
      billingAddress: '24 Avinashi Road, Coimbatore',
      tnebConsumerNumber: '031260043500',
      ebSanctionedLoadAndPhase: '3 Phase, 10 KW',
      solarPlantCapacity: '5 kW',
      totalProjectCost: '3,25,000',
    },
    'COMPLETED',
    salesUser
  );
  assert.strictEqual(afterPhase2.salesOrderFormStatus, 'COMPLETED');
  assert.ok(afterPhase2.salesOrderForm?.salesLocation);
  assert.strictEqual(afterPhase2.siteLocation, undefined);
  console.log('✅ [CP-04] Phase 2 Sales Order Form & Sales Location synced (siteLocation remains empty)');

  // 5. Role Enforcement: Technical Engineer CANNOT create Quotations (permissions + service guard)
  assert.ok(!DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
  assert.ok(!DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_EDIT'));
  assert.ok(!MOBILE_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
  assert.ok(!MOBILE_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_EDIT'));

  await assert.rejects(
    async () => {
      await quotationService.createQuotation(
        {
          organizationId: orgId,
          customerId: `cust_${leadId}`,
          customerName: 'Suresh Krishnan',
          customerPhone: '9842211223',
          leadId,
          leadNumber: createdLead.leadNumber,
          assignedSalespersonId: techUser.uid,
          assignedSalespersonName: techUser.name,
          validUntil: '2026-12-31',
          items: [{ productName: 'Waaree 540W', quantity: 10, unitPrice: 18000, taxRate: 13.8 }],
        },
        techUser
      );
    },
    /Technical Engineers perform Site Surveys only/
  );
  console.log('✅ [CP-05] Technical role blocked from creating Quotations across web + mobile permissions & services');

  // 6. Sales Person prepares Quotation & submits for Admin Approval
  const draftQuote = await quotationService.createQuotation(
    {
      organizationId: orgId,
      customerId: `cust_${leadId}`,
      customerName: 'Suresh Krishnan',
      customerPhone: '9842211223',
      leadId,
      leadNumber: createdLead.leadNumber,
      assignedSalespersonId: salesUser.uid,
      assignedSalespersonName: salesUser.name,
      validUntil: '2026-12-31',
      status: 'DRAFT',
      items: [{ productName: 'Waaree 540W Mono PERC', quantity: 10, unitPrice: 18000, taxRate: 13.8 }],
    },
    salesUser
  );
  quoteId = draftQuote.id;
  await quotationService.updateQuotationStatus(quoteId, 'PENDING_ADMIN_APPROVAL', salesUser);
  const quoteAfterSubmit = await quotationService.getQuotationById(quoteId);
  assert.strictEqual(quoteAfterSubmit?.status, 'PENDING_ADMIN_APPROVAL');
  console.log('✅ [CP-06] Sales Person quotation queued as PENDING_ADMIN_APPROVAL');

  // 7. Non-Admin cannot approve quotation; Admin requests changes then approves v2
  await assert.rejects(
    async () => {
      await quotationService.updateQuotationStatus(quoteId, 'APPROVED', salesUser);
    },
    /Only Administrators or Managers/
  );
  await quotationService.updateQuotationStatus(quoteId, 'CHANGES_REQUESTED', adminUser, 'Add earthing kit line');
  const v2Quote = await quotationService.createQuotationRevision(
    quoteId,
    {
      items: [
        { productName: 'Waaree 540W Mono PERC', quantity: 10, unitPrice: 18000, taxRate: 13.8 },
        { productName: 'Copper Earthing Kit', quantity: 1, unitPrice: 12000, taxRate: 13.8 },
      ],
    },
    salesUser
  );
  quoteId = v2Quote.id;
  await quotationService.updateQuotationStatus(quoteId, 'PENDING_ADMIN_APPROVAL', salesUser);
  await quotationService.updateQuotationStatus(quoteId, 'APPROVED', adminUser);
  const approvedQuote = await quotationService.getQuotationById(quoteId);
  assert.strictEqual(approvedQuote?.adminApprovalStatus, 'APPROVED');
  assert.strictEqual(approvedQuote?.quotationVersion, 2);
  console.log('✅ [CP-07] Admin revision & v2 Approval synced cleanly');

  // 8. Assign Technical Engineer after Admin Approval
  const afterTechAssign = await crmService.transferLeadToTechnical(
    leadId,
    techUser.uid,
    techUser.name,
    'Proceed with rooftop verification',
    adminUser
  );
  assert.strictEqual(afterTechAssign.technicalEngineerId, techUser.uid);
  console.log('✅ [CP-08] Technical Engineer assigned post-approval');

  // 9. Technical Engineer completes Site Survey with ACTUAL Site Location (strictly distinct from Sales GPS)
  const afterSurvey = await crmService.saveSiteSurveyChecklist(
    leadId,
    {
      date: '2026-11-12',
      location: 'Avinashi Road Site',
      district: 'Coimbatore',
      latitude: '11.024910',
      longitude: '76.968120',
      gpsAccuracy: 5,
      captureMethod: 'GPS',
      surveyorName: techUser.name,
      customerName: 'Suresh Krishnan',
      contactNumber: '9842211223',
      proposedPlantCapacity: '5 kW',
    },
    'COMPLETED',
    techUser
  );

  // Verify BOTH GPS structures coexist and NEVER overwrite each other!
  assert.strictEqual(afterSurvey.salesLocation?.latitude, 11.016844);
  assert.strictEqual(afterSurvey.salesLocation?.longitude, 76.955832);
  assert.strictEqual(afterSurvey.salesLocation?.captureMethod, 'GPS');
  assert.strictEqual(afterSurvey.siteLocation?.latitude, 11.02491);
  assert.strictEqual(afterSurvey.siteLocation?.longitude, 76.96812);
  assert.strictEqual(afterSurvey.siteLocation?.captureMethod, 'GPS');
  assert.strictEqual(afterSurvey.siteLocation?.accuracyMeters, 5);
  assert.strictEqual(afterSurvey.siteLocation?.capturedBy, techUser.uid);
  assert.strictEqual(afterSurvey.siteLocationConfirmed, true);
  assert.strictEqual(afterSurvey.surveyDetails?.siteLatitude, 11.02491);
  assert.strictEqual(afterSurvey.surveyDetails?.siteLongitude, 76.96812);
  console.log('✅ [CP-09] Dual Location Integrity Verified: Sales GPS (11.016844) & Survey GPS (11.02491) strictly separated');

  // 10. Manual fallback coordinates flagging & Completed Survey lock check
  const manualLead = await crmService.createLead(
    {
      organizationId: orgId,
      contactPerson: 'Manual GPS Edge Customer',
      phone: '9876500001',
      address: 'RS Puram',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641002',
      source: 'Walk-in',
      requirement: '3 kWp',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
      estimatedValue: 210000,
      priority: 'MEDIUM',
    },
    adminUser
  );
  const manualGpsLead = await crmService.saveSalesPersonGps(
    manualLead.id,
    { latitude: '11.009911', longitude: '76.949922', isManual: true },
    salesUser
  );
  assert.strictEqual(manualGpsLead.salesLocation?.captureMethod, 'MANUAL');
  assert.strictEqual(manualGpsLead.salesLocation?.accuracyMeters, undefined);

  // Completed survey lock: Sales cannot overwrite submitted survey
  await assert.rejects(
    async () => {
      await crmService.saveSiteSurveyChecklist(
        leadId,
        {
          proposedPlantCapacity: '99 kW',
          latitude: '12.000',
          longitude: '77.000',
        },
        'COMPLETED',
        salesUser
      );
    },
    /Submitted Site Survey is locked/
  );
  console.log('✅ [CP-10] Manual fallback captureMethod="MANUAL" & Completed Survey lock verified');

  localTestStore.clearAllTestData();
  localTestStore.setTestMode(false);
  console.log('\n🎉 ALL 10 CROSS-PLATFORM GPS & SECURITY CASES PASSED');
}

runCrossPlatformTests().catch((err) => {
  console.error(err);
  process.exit(1);
});
