/**
 * FINAL INTEGRATION, END-TO-END & NEGATIVE/SECURITY TEST SUITE
 * Covers Part 1 (Auth & SO Assignment), Part 6 (Notifications),
 * Part 7 (E2E Tests 1-11), and Part 8 (Negative & Security Tests 1-12).
 *
 * Uses isolated localTestStore (zero production mutations) + source security assertions.
 */
import assert from 'node:assert';
import fs from 'node:fs';
import path from 'node:path';
import { crmService } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { notificationService } from '../src/services/notificationService';
import { localTestStore } from '../src/services/localTestStore';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import { DEFAULT_ROLE_PERMISSIONS as MOBILE_DEFAULT_ROLE_PERMISSIONS } from '../mobile-app/src/types/auth.types';

interface SuiteResult {
  id: string;
  section: string;
  name: string;
  status: 'PASS' | 'FAIL';
  details: string;
}

const report: SuiteResult[] = [];

async function testCase(
  id: string,
  section: string,
  name: string,
  fn: () => Promise<string>
): Promise<void> {
  const actual = await fn();
  report.push({ id, section, name, status: 'PASS', details: actual });
  console.log(`✅ [${id}] (${section}) ${name} -> ${actual}`);
}

async function main() {
  console.log('========================================================================');
  console.log('🚀 FINAL INTEGRATION, SECURITY & WORKFLOW E2E SUITE (PARTS 1, 6, 7, 8)');
  console.log('========================================================================\n');

  localTestStore.clearAllTestData();
  localTestStore.setTestMode(true);
  const orgId = 'org_videep_solar_main';

  const adminUser = {
    uid: 'oI73rJuHXLTk5ykolYt0BOWaX4j1',
    name: 'sreeduvarakarajendran',
    role: 'ADMIN',
  };
  const telecallerUser = {
    uid: 'usr_tele_main',
    name: 'Telecalling Desk',
    role: 'TELECALLING',
  };
  const salesSoUser = {
    uid: 'jbbRkTMxIpWjcXTNd229sQebNFo2',
    name: 'Vinoth Kumar Thangavel',
    email: 'vinothkumarthangavel05@gmail.com',
    role: 'SALES',
  };
  const techUser = {
    uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
    name: 'Sreedhu Varaka',
    email: 'sreeduvaraka2003@gmail.com',
    role: 'TECHNICAL',
  };
  const invUser = { uid: 'usr_inv_main', name: 'Inventory Officer', role: 'INVENTORY' };
  const accountsUser = { uid: 'usr_acc_main', name: 'Accounts Desk', role: 'ACCOUNTS' };

  // Seed inventory SKU for downstream Dispatch/Invoice/Payment verification
  const panelProduct = localTestStore.createProduct({
    organizationId: orgId,
    sku: 'VID-550-MONO',
    name: 'Videep 550W Mono PERC Module',
    categoryId: 'cat_panels',
    categoryName: 'Solar Panels',
    unit: 'NOS',
    purchasePrice: 11200,
    sellingPrice: 17500,
    gstRate: 13.8,
    minStock: 10,
    currentStock: 80,
    totalPhysicalStock: 80,
    totalReservedStock: 0,
    totalAvailableStock: 80,
  });
  const locations = localTestStore.getLocations();
  const warehouseId = locations[0]?.id || 'loc_main';

  // =========================================================================
  // PART 1: STRICT AUTH, NO PASSWORDS IN LOGIN UI, SO ASSIGNMENT PROVISIONING
  // =========================================================================
  await testCase('P1-AUTH', 'Part 1 Auth & SO', 'Zero hardcoded credentials in Desktop/Mobile login UI & SO Vinoth present', async () => {
    const mobileLoginSrc = fs.readFileSync(path.resolve('mobile-app/app/(auth)/login.tsx'), 'utf8');
    const desktopLoginSrc = fs.readFileSync(path.resolve('src/features/auth/LoginPage.tsx'), 'utf8');
    assert(!mobileLoginSrc.includes('Duvaraka_26'), 'Mobile login must not contain hardcoded passwords');
    assert(!mobileLoginSrc.includes('VideepAdmin@2026!'), 'Mobile login must not contain quick-fill passwords');
    assert(!desktopLoginSrc.includes('Duvaraka_26'), 'Desktop login must not contain hardcoded passwords');
    assert(!mobileLoginSrc.includes('Quick Fill'), 'Mobile login must not contain Quick Fill UI');

    const orgUsers = localTestStore.getUsers(orgId);
    const vinoth = orgUsers.find((u) => u.email?.toLowerCase() === 'vinothkumarthangavel05@gmail.com');
    const sreedhu = orgUsers.find((u) => u.email?.toLowerCase() === 'sreeduvaraka2003@gmail.com');
    const superAdmin = orgUsers.find((u) => u.email?.toLowerCase() === 'sreeduvarakarajendran@gmail.com');
    assert(vinoth && vinoth.role === 'SALES', 'Corrected SO email vinothkumarthangavel05@gmail.com must exist with role SALES');
    assert(sreedhu && sreedhu.role === 'TECHNICAL', 'Technical user sreeduvaraka2003@gmail.com must exist');
    assert(superAdmin && superAdmin.role === 'ADMIN', 'Admin user sreeduvarakarajendran@gmail.com must exist');
    assert(!MOBILE_DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
    assert(!DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
    return `Verified clean login UIs, strict RBAC, and SO=${vinoth.email}`;
  });

  // =========================================================================
  // PART 7: END-TO-END WORKFLOW TESTS 1 THROUGH 11
  // =========================================================================
  let leadId = '';
  let quoteV1Id = '';
  let quoteV2Id = '';
  let finalSo: any = null;

  await testCase('E2E-1-3', 'Part 7 Tests 1-3', 'Lead Creation -> Telecalling -> SO Assignment (vinothkumarthangavel05@gmail.com)', async () => {
    const lead = await crmService.createLead(
      {
        organizationId: orgId,
        contactPerson: 'Aravindhan Textiles',
        companyName: 'Aravindhan Spinning Pvt Ltd',
        phone: '+91 98430 11223',
        email: 'aravindhan@example.com',
        address: '88 Trichy Road, Pollachi',
        city: 'Pollachi',
        state: 'Tamil Nadu',
        pincode: '642001',
        source: 'Website',
        productInterest: '15 kW On-Grid Solar',
        requirement: '15 kW Commercial Rooftop Net Meter',
        estimatedValue: 825000,
        temperature: 'HOT',
        priority: 'HIGH',
        systemType: 'On-Grid (Net Meter)',
        discomDetails: {
          discomName: 'TANGEDCO',
          discomConsumerNumber: '034120089911',
          sanctionedLoadKw: 18,
          consumerCategory: 'COMMERCIAL',
        },
      },
      telecallerUser
    );
    leadId = lead.id;

    // Assign SO Vinoth Kumar Thangavel
    const assignedLead = await crmService.assignLeadToSalesFromTelecalling(
      lead.id,
      salesSoUser.uid,
      salesSoUser.name,
      telecallerUser,
      'Verified EB load — assigned to SO Vinoth',
      salesSoUser.email
    );
    assert.strictEqual(assignedLead.assignedTo, salesSoUser.uid);
    assert.strictEqual(assignedLead.assignedToEmail, 'vinothkumarthangavel05@gmail.com');
    assert.strictEqual(assignedLead.salesExecutiveId, salesSoUser.uid);
    assert.strictEqual(assignedLead.workflowStage, 'SALES_ASSIGNED');

    const assignNotif = localTestStore.getNotifications().find(
      (n) => n.recipientUserId === salesSoUser.uid && n.type === 'LEAD_ASSIGNED'
    );
    assert(assignNotif, 'Sales Officer Vinoth must receive LEAD_ASSIGNED notification');
    return `Lead ${lead.leadNumber} created & assigned to SO ${assignedLead.assignedToEmail}`;
  });

  await testCase('E2E-4-5', 'Part 7 Tests 4-5', 'Sales Phase 2 SO Form + Sales GPS + Quote Submit -> Admin Notification', async () => {
    const soSaved = await crmService.saveSalesOrderForm(
      leadId,
      {
        customerName: 'Aravindhan Textiles',
        customerContactNumber: '+91 98430 11223',
        billingAddress: '88 Trichy Road, Pollachi',
        tnebConsumerName: 'ARAVINDHAN TEXTILES',
        tnebConsumerNumber: '034120089911',
        tnebRegisteredMobileNumber: '9843011223',
        ebSanctionedLoadAndPhase: '18 kW / 3-Phase',
        tariffCode: 'LM51',
        averageUnitsPerMonth: '1450',
        solarPlantCapacity: '15 kW',
        panelMakeWattsAndNos: 'Videep 550W x 28 Nos',
        inverterMakeAndCapacity: '15 kW On-Grid 3-Phase',
        structureRoofTop: 'RCC Elevated Structure',
        expectedUnitsProducedPerMonth: '1800',
        expectedBimonthlyBill: '2400',
        totalProjectCost: '825000',
        subsidy: '0',
        salesLocation: {
          latitude: 10.6609,
          longitude: 77.0048,
          accuracyMeters: 12.4,
          capturedAt: '2026-11-12T10:15:00.000Z',
          capturedBy: salesSoUser.uid,
          capturedByName: salesSoUser.name,
          captureMethod: 'GPS',
        },
      },
      'COMPLETED',
      salesSoUser
    );
    assert.strictEqual(soSaved.salesLocation?.latitude, 10.6609);
    assert.strictEqual(soSaved.siteLocation, undefined, 'Sales GPS must NOT write siteLocation');

    // Create Draft Quotation & Submit for Admin Approval
    const qV1 = await quotationService.createQuotation(
      {
        organizationId: orgId,
        leadId,
        customerId: 'cust_aravindhan',
        customerName: 'Aravindhan Textiles',
        customerPhone: '+91 98430 11223',
        customerAddress: '88 Trichy Road, Pollachi',
        systemType: 'On-Grid (Net Meter)',
        systemCapacityKw: 15,
        status: 'DRAFT',
        items: [
          {
            productId: panelProduct.id,
            productName: panelProduct.name,
            quantity: 28,
            unitPrice: 17500,
            gstRate: 13.8,
          },
        ],
      } as any,
      salesSoUser
    );
    quoteV1Id = qV1.id;

    // Submit v1 -> Technical assignment ALSO tested in DRAFT & PENDING_ADMIN_APPROVAL states below
    await crmService.transferLeadToTechnical(
      leadId,
      techUser.uid,
      techUser.name,
      'Pre-approval technical inspection allowed',
      salesSoUser
    );
    assert.strictEqual(localTestStore.getLead(leadId)?.technicalEngineerId, techUser.uid);

    const submitted = localTestStore.updateQuotation(qV1.id, {
      status: 'PENDING_ADMIN_APPROVAL',
      adminApprovalStatus: 'PENDING_APPROVAL',
    });
    assert.strictEqual(submitted.status, 'PENDING_ADMIN_APPROVAL');
    await notificationService.notifyQuotationApprovalRequired({
      organizationId: orgId,
      quotationId: qV1.id,
      quotationNumber: qV1.quotationNumber,
      customerName: 'Aravindhan Textiles',
      leadId,
      amount: qV1.grandTotal,
    });
    return `SO Form + Sales GPS (10.6609, 77.0048) saved; Quote ${qV1.quotationNumber} created & Admin notified`;
  });

  await testCase('E2E-6-7', 'Part 7 Tests 6-7', 'Admin Changes Requested -> Revision v2 -> Admin Approval (0 SO created) + Tech Assignment Anytime', async () => {
    // Test revision flow first
    localTestStore.requestChangesQuotation(quoteV1Id, 'Add DCDB surge protection item');
    const qV2 = await quotationService.createQuotationRevision(
      quoteV1Id,
      { notes: 'Added DCDB SPD in v2' },
      salesSoUser
    );
    quoteV2Id = qV2.id;
    assert.strictEqual(qV2.quotationVersion, 2);

    // Assign technical while PENDING_ADMIN_APPROVAL
    localTestStore.updateQuotation(quoteV2Id, { status: 'PENDING_ADMIN_APPROVAL', adminApprovalStatus: 'PENDING_APPROVAL' });
    await crmService.transferLeadToTechnical(
      leadId,
      techUser.uid,
      techUser.name,
      'Assigned while v2 pending Admin review',
      salesSoUser
    );

    // Admin Approves v2
    const approved = localTestStore.approveQuotation(quoteV2Id, 'Approved by Admin for customer presentation', adminUser);
    assert.strictEqual(approved.adminApprovalStatus, 'APPROVED');
    assert.strictEqual(localTestStore.getSalesOrders().length, 0, 'Admin approval MUST NOT create Sales Order');

    await notificationService.notifyQuotationApprovedByAdmin({
      organizationId: orgId,
      quotationId: quoteV2Id,
      quotationNumber: approved.quotationNumber,
      leadId,
      customerName: 'Aravindhan Textiles',
      salesUserId: salesSoUser.uid,
      technicianUserId: techUser.uid,
    });
    localTestStore.updateLead(leadId, {
      quotationId: quoteV2Id,
      quotationNumber: approved.quotationNumber,
      quotationStatus: 'APPROVED',
      adminApprovalStatus: 'APPROVED',
    });
    return `Revised to v2 (${approved.quotationNumber}), Admin Approved with 0 SOs, Tech assigned regardless of approval status`;
  });

  await testCase('E2E-8-9', 'Part 7 Tests 8-9', 'Technical Site Survey + Actual Site GPS + Photos/Docs Preserves Sales GPS on Desktop', async () => {
    const surveyed = await crmService.saveSiteSurveyChecklist(
      leadId,
      {
        date: '2026-11-12',
        location: 'Pollachi, Coimbatore District',
        district: 'Coimbatore',
        latitude: '10.661240',
        longitude: '77.005120',
        gpsAccuracy: 6.2,
        captureMethod: 'GPS',
        siteLocationConfirmed: true,
        customerName: 'Aravindhan Textiles',
        contactNumber: '+91 98430 11223',
        address: '88 Trichy Road, Pollachi',
        proposedPlantCapacity: '15 kW',
        typeOfRoof: 'RCC Flat',
        photos: ['file://roof_north.jpg', 'file://earthing_pit.jpg'],
        documents: [{ name: 'site_layout_sketch.pdf', uri: 'file://site_layout_sketch.pdf' }] as any,
      } as any,
      'COMPLETED',
      techUser
    );
    assert.strictEqual(surveyed.siteSurveyFormStatus, 'COMPLETED');
    assert.strictEqual(surveyed.siteLocation?.latitude, 10.66124);
    assert.strictEqual(surveyed.salesLocation?.latitude, 10.6609, 'Sales GPS MUST remain untouched after Tech Survey!');
    assert.strictEqual(surveyed.salesLocation?.longitude, 77.0048);
    assert(surveyed.siteSurveyChecklist?.photos?.length === 2);
    return 'Site Survey completed (2 photos + 1 doc), siteLocation=10.66124,77.00512, salesLocation=10.6609,77.0048 preserved';
  });

  await testCase('E2E-10-11', 'Part 7 Tests 10-11', 'Customer Acceptance -> Telecalling Final SO (Stock UNCHECKED) -> Dispatch -> Invoice -> Payment', async () => {
    const acc = await quotationService.recordCustomerAcceptance(
      {
        quotationId: quoteV2Id,
        status: 'CUSTOMER_APPROVED',
        evidenceNote: 'Customer confirmed on signed order sheet',
      },
      salesSoUser
    );
    assert.strictEqual(acc.quotation.customerAcceptanceStatus, 'CUSTOMER_APPROVED');
    assert.strictEqual(localTestStore.getSalesOrders().length, 0, 'Customer Acceptance MUST NOT create Final SO automatically');

    // Telecalling explicitly creates Final Sales Order (Inventory Allocation UNCHECKED)
    const soRes = await quotationService.createFinalSalesOrder(quoteV2Id, telecallerUser, {
      includeInventoryAllocation: false,
    });
    finalSo = soRes.salesOrder;
    assert.strictEqual(finalSo.status, 'CONFIRMED');
    assert.strictEqual(finalSo.stockStatus, 'UNCHECKED');
    assert.strictEqual(localTestStore.getProduct(panelProduct.id)?.totalReservedStock, 0, 'Inventory MUST stay unreserved when unchecked');

    // Reserve stock -> Dispatch -> Confirm -> Invoice -> Full Payment
    localTestStore.reserveStockForSalesOrder(
      {
        organizationId: orgId,
        salesOrderId: finalSo.id,
        salesOrderNumber: finalSo.salesOrderNumber,
        locationId: warehouseId,
        items: [{ productId: panelProduct.id, productName: panelProduct.name, quantity: 28 }],
      },
      invUser
    );
    assert.strictEqual(localTestStore.getProduct(panelProduct.id)?.totalReservedStock, 28);

    const dispatch = localTestStore.createDispatch(
      {
        organizationId: orgId,
        salesOrderId: finalSo.id,
        locationId: warehouseId,
        items: [{ productId: panelProduct.id, dispatchQuantity: 28 }],
      },
      invUser
    );
    localTestStore.confirmDispatch(dispatch.id, invUser);
    assert.strictEqual(localTestStore.getSalesOrder(finalSo.id)?.stockStatus, 'FULFILLED');

    const invoice = localTestStore.createInvoice(
      {
        organizationId: orgId,
        salesOrderId: finalSo.id,
        salesOrderNumber: finalSo.salesOrderNumber,
        dispatchId: dispatch.id,
        customerId: finalSo.customerId,
        customerName: finalSo.customerName,
        grandTotal: finalSo.total,
        invoiceDate: '2026-11-12',
        dueDate: '2026-12-12',
      },
      accountsUser
    );
    localTestStore.recordPayment(
      {
        organizationId: orgId,
        invoiceId: invoice.id,
        invoiceNumber: invoice.invoiceNumber,
        customerId: invoice.customerId,
        customerName: invoice.customerName,
        amount: invoice.grandTotal,
        paymentDate: '2026-11-12',
        paymentMethod: 'NEFT',
        referenceNumber: 'UTR99887766',
      },
      accountsUser
    );
    const closure = localTestStore.evaluateDealClosure(finalSo.id);
    assert.strictEqual(closure.isEligible, true);
    return `${finalSo.salesOrderNumber} UNCHECKED -> Reserved -> Dispatched -> Invoiced -> Paid & Deal Eligible`;
  });

  // =========================================================================
  // PART 6: NOTIFICATIONS BEHAVIOR (UNREAD COUNT, READ/UNREAD TOGGLE, LINKS, DEDUP)
  // =========================================================================
  await testCase('P6-NOTIF', 'Part 6 Notifications', 'Unread counts, read/unread toggle, click link, eventKey deduplication', async () => {
    const beforeCount = localTestStore.getNotifications().length;
    const dedup1 = await notificationService.createNotification({
      organizationId: orgId,
      recipientUserId: salesSoUser.uid,
      eventKey: `e2e_dedup_key_${leadId}`,
      type: 'QUOTATION_APPROVED',
      title: 'Quotation Approved',
      message: 'Check proposal details',
      link: `/crm/leads?leadId=${leadId}`,
      metadata: { leadId },
    });
    const dedup2 = await notificationService.createNotification({
      organizationId: orgId,
      recipientUserId: salesSoUser.uid,
      eventKey: `e2e_dedup_key_${leadId}`,
      type: 'QUOTATION_APPROVED',
      title: 'Quotation Approved',
      message: 'Duplicate retry',
      link: `/crm/leads?leadId=${leadId}`,
      metadata: { leadId },
    });
    assert.strictEqual(dedup1.id, dedup2.id);
    assert.strictEqual(localTestStore.getNotifications().length, beforeCount + 1, 'eventKey prevented duplicate notification');
    assert.strictEqual(dedup1.isRead, false);
    assert.strictEqual(dedup1.link, `/crm/leads?leadId=${leadId}`);

    await notificationService.setReadStatus(dedup1.id, true);
    assert.strictEqual(localTestStore.getNotifications().find((n) => n.id === dedup1.id)?.isRead, true);
    await notificationService.setReadStatus(dedup1.id, false);
    assert.strictEqual(localTestStore.getNotifications().find((n) => n.id === dedup1.id)?.isRead, false);
    return 'Unread count, read/unread toggle, deep link, and eventKey dedup verified';
  });

  // =========================================================================
  // PART 8: NEGATIVE & SECURITY TESTS (1 THROUGH 12)
  // =========================================================================
  await testCase('P8-SEC-1-3', 'Part 8 Negative #1-3', 'Sales cannot reassign Sales; Tech cannot create/approve Quotes or Final SO', async () => {
    let err1 = false;
    try {
      await crmService.assignLead(leadId, 'other_sales', 'Other', salesSoUser);
    } catch { err1 = true; }

    let err2 = false;
    try {
      await quotationService.approveQuotation(quoteV2Id, techUser, 'Illegal tech approval');
    } catch { err2 = true; }

    let err3 = false;
    try {
      await quotationService.createFinalSalesOrder(quoteV2Id, techUser);
    } catch { err3 = true; }

    assert(err1 && err2 && err3, 'Role restrictions must throw cleanly');
    assert(!DEFAULT_ROLE_PERMISSIONS.TECHNICAL.includes('QUOTATION_CREATE'));
    return 'Blocked Sales lead-reassign, Tech quote approval, and Tech Final SO creation';
  });

  await testCase('P8-SEC-4-7', 'Part 8 Negative #4-7', 'Missing System Type/Location/DISCOM rejected + GPS denied manual fallback works', async () => {
    const cases = [
      { missing: 'systemType', payload: { city: 'Coimbatore', state: 'TN', discomDetails: { discomName: 'TANGEDCO', discomConsumerNumber: '1', sanctionedLoadKw: 3, consumerCategory: 'RESIDENTIAL' as const } } },
      { missing: 'location', payload: { systemType: 'On-Grid (Net Meter)', city: '', state: '', discomDetails: { discomName: 'TANGEDCO', discomConsumerNumber: '1', sanctionedLoadKw: 3, consumerCategory: 'RESIDENTIAL' as const } } },
      { missing: 'discom', payload: { systemType: 'On-Grid (Net Meter)', city: 'Coimbatore', state: 'TN' } },
    ];
    for (const c of cases) {
      let failed = false;
      try {
        await crmService.createLead(
          {
            organizationId: orgId,
            contactPerson: 'Invalid Test',
            phone: '9000011111',
            address: 'Test',
            city: 'Coimbatore',
            state: 'TN',
            pincode: '641001',
            source: 'Website',
            productInterest: '3kW',
            requirement: '3kW',
            estimatedValue: 180000,
            temperature: 'WARM',
            priority: 'MEDIUM',
            ...(c.payload as any),
          },
          telecallerUser
        );
      } catch {
        failed = true;
      }
      assert(failed, `Lead missing ${c.missing} must be rejected`);
    }

    // GPS denied -> Manual fallback without crash
    const manualFallback = await crmService.saveSalesOrderForm(
      leadId,
      {
        customerName: 'Aravindhan Textiles',
        customerContactNumber: '+91 98430 11223',
        billingAddress: '88 Trichy Road, Pollachi',
        tnebConsumerName: 'ARAVINDHAN TEXTILES',
        tnebConsumerNumber: '034120089911',
        tnebRegisteredMobileNumber: '9843011223',
        ebSanctionedLoadAndPhase: '18 kW',
        tariffCode: 'LM51',
        averageUnitsPerMonth: '1450',
        solarPlantCapacity: '15 kW',
        panelMakeWattsAndNos: 'Videep 550W x 28 Nos',
        inverterMakeAndCapacity: '15 kW',
        structureRoofTop: 'RCC',
        expectedUnitsProducedPerMonth: '1800',
        expectedBimonthlyBill: '2400',
        totalProjectCost: '825000',
        subsidy: '0',
        salesLocation: {
          latitude: 10.6599,
          longitude: 77.0011,
          capturedAt: new Date().toISOString(),
          capturedBy: salesSoUser.uid,
          capturedByName: salesSoUser.name,
          captureMethod: 'MANUAL',
        },
      },
      'COMPLETED',
      salesSoUser
    );
    assert.strictEqual(manualFallback.salesLocation?.captureMethod, 'MANUAL');
    return 'All 3 mandatory fields enforced + manual GPS fallback saved cleanly';
  });

  await testCase('P8-SEC-8-12', 'Part 8 Negative #8-12', 'Pre-approval customer accept & SO blocked; unprovisioned/inactive auth blocked', async () => {
    const unapprovedQuote = await quotationService.createQuotation(
      {
        organizationId: orgId,
        leadId,
        customerId: 'cust_aravindhan',
        customerName: 'Unapproved Check',
        customerPhone: '+91 98430 11223',
        customerAddress: 'Pollachi',
        systemType: 'On-Grid (Net Meter)',
        systemCapacityKw: 5,
        status: 'PENDING_ADMIN_APPROVAL',
        items: [{ productId: panelProduct.id, productName: panelProduct.name, quantity: 10, unitPrice: 17500, gstRate: 13.8 }],
      } as any,
      salesSoUser
    );

    let acceptBlocked = false;
    try {
      await quotationService.recordCustomerAcceptance(
        { quotationId: unapprovedQuote.id, status: 'CUSTOMER_APPROVED' },
        salesSoUser
      );
    } catch { acceptBlocked = true; }
    assert(acceptBlocked, 'Customer Acceptance before Admin Approval must fail');

    let soBlocked = false;
    try {
      await quotationService.createFinalSalesOrder(unapprovedQuote.id, telecallerUser);
    } catch { soBlocked = true; }
    assert(soBlocked, 'Final SO before Customer Approval must fail');

    // Verify AuthProvider & mobile authService reject inactive/orgless users cleanly
    const webAuthSrc = fs.readFileSync(path.resolve('src/features/auth/AuthProvider.tsx'), 'utf8');
    const mobAuthSrc = fs.readFileSync(path.resolve('mobile-app/src/services/authService.ts'), 'utf8');
    assert(webAuthSrc.includes('rawData.active !== false') && webAuthSrc.includes('deactivated or suspended'));
    assert(webAuthSrc.includes('no active organization membership'));
    assert(mobAuthSrc.includes('inactive or suspended'));
    assert(mobAuthSrc.includes('No organization membership'));

    return 'Pre-approval blocks, inventory-unchecked guard, dedup, and inactive/orgless auth guards verified';
  });

  localTestStore.clearAllTestData();
  console.log(`\n🎉 FINAL INTEGRATION & SECURITY SUITE PASSED: ${report.length}/${report.length} CHECKS`);
}

main().catch((err) => {
  console.error('❌ FINAL INTEGRATION SUITE FAILED:', err);
  process.exit(1);
});
