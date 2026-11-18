import { pincodeService } from '../src/services/pincodeService';
import { geocodingService } from '../src/services/geocodingService';
import { crmService, validateMandatoryLeadFields } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { localTestStore } from '../src/services/localTestStore';
import { Lead, Quotation, Page3ProductDetails } from '../src/types';

interface TestResult {
  name: string;
  passed: boolean;
  details?: string;
  error?: string;
}

const results: TestResult[] = [];

function assert(condition: boolean, name: string, details?: string) {
  if (condition) {
    results.push({ name, passed: true, details });
    console.log(`  ✓ [PASS] ${name}${details ? ` (${details})` : ''}`);
  } else {
    results.push({ name, passed: false, details, error: 'Assertion failed' });
    console.error(`  ✗ [FAIL] ${name}${details ? ` (${details})` : ''}`);
  }
}

async function runTestSuite() {
  console.log('\n===============================================================');
  console.log(' SOLAR OPERATIONS SOFTWARE & MOBILE APP — FINAL CHANGE REQUEST ');
  console.log(' Comprehensive End-to-End Regression Test Suite               ');
  console.log('===============================================================\n');

  localTestStore.setTestMode(true);
  const testOrgId = 'org_videep_solar_main';
  const adminUser = { uid: 'usr_admin', name: 'Admin Operations', role: 'ADMIN' };
  const salesUser = { uid: 'usr_sales_vinoth', name: 'Vinoth Kumar Thangavel', role: 'SALES' };
  const techUser = { uid: 'usr_tech_sreedhu', name: 'Sreedhu Varaka', role: 'TECHNICAL' };

  // ---------------------------------------------------------------------------
  // 1. PINCODE-BASED STATE & CITY AUTOFILL + OPTIONAL STREET ADDRESS
  // ---------------------------------------------------------------------------
  console.log('--- TEST GROUP 1: PINCODE LOOKUP & ADDRESS SEPARATION ---');
  {
    // Test 1a: Offline & Online Pincode Lookup
    const pinRes1 = await pincodeService.lookupPincode('641035');
    assert(
      pinRes1.success && pinRes1.state === 'Tamil Nadu' && Boolean(pinRes1.city?.includes('Coimbatore')),
      'Pincode 641035 resolves Tamil Nadu & Coimbatore',
      `State: ${pinRes1.state}, City: ${pinRes1.city}, PostOffices: ${pinRes1.postOffices?.length}`
    );

    const pinRes2 = await pincodeService.lookupPincode('395007');
    assert(
      pinRes2.success && pinRes2.state === 'Gujarat' && Boolean(pinRes2.city?.includes('Surat')),
      'Pincode 395007 resolves Gujarat & Surat',
      `State: ${pinRes2.state}, City: ${pinRes2.city}`
    );

    const pinInvalid = await pincodeService.lookupPincode('000000');
    assert(
      !pinInvalid.success,
      'Invalid 6-digit Pincode properly rejected with error notice',
      pinInvalid.message
    );

    // Test 1b: Lead validation allows empty street address (City & State required)
    const validNoAddress = validateMandatoryLeadFields({
      contactPerson: 'Karthik Subramanian',
      phone: '9842100001',
      state: 'Tamil Nadu',
      city: 'Coimbatore',
      address: '', // Empty general street address
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
    });
    assert(
      validNoAddress.valid,
      'Lead creation passes validation WITHOUT entering general street address',
      'Address is non-mandatory for lead registration'
    );

    const invalidNoCity = validateMandatoryLeadFields({
      contactPerson: 'Karthik Subramanian',
      phone: '9842100001',
      state: '',
      city: '',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
    });
    assert(
      !invalidNoCity.valid && invalidNoCity.errors.some(e => e.includes('State') || e.includes('City')),
      'Validation preserves mandatory City and State',
      invalidNoCity.errors.join(', ')
    );
  }

  // ---------------------------------------------------------------------------
  // 2. SALES PERSON GPS & REVERSE GEOCODING OF INSTALLATION ADDRESS
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 2: SALES GPS & INSTALLATION SITE ADDRESS ---');
  {
    // Create base lead
    const newLead = await crmService.createLead({
      organizationId: testOrgId,
      contactPerson: 'Anand Gopal',
      phone: '9842200002',
      email: 'anand.gopal@example.com',
      pincode: '641035',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      address: 'General Billing Address',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
      capacityKw: 5,
    }, adminUser);

    // Sales person captures GPS coordinates in Phase 2
    const lat = 11.0827;
    const lng = 76.9958;
    const accuracy = 12.5;

    // Test reverse geocoding
    const geoRes = await geocodingService.reverseGeocode(lat, lng);
    assert(
      geoRes.success && Boolean(geoRes.address?.length > 0),
      'Reverse geocoding resolves coordinates to readable installation address',
      geoRes.address
    );

    // Save GPS via crmService (syncs to lead.installationAddress and lead.salesPersonGps)
    const updatedLead = await crmService.saveSalesPersonGps(newLead.id, {
      latitude: lat,
      longitude: lng,
      accuracyMeters: accuracy,
      isManual: false,
    }, salesUser);

    assert(
      updatedLead.salesPersonGps?.latitude === lat && updatedLead.salesPersonGps?.longitude === lng,
      'Sales Person GPS coordinates persisted on Lead',
      `Lat: ${lat}, Lng: ${lng}, Accuracy: ±${accuracy}m`
    );

    assert(
      Boolean(updatedLead.installationAddress && updatedLead.installationAddress.length > 5),
      'Installation site address auto-populated from reverse geocoded coordinates',
      updatedLead.installationAddress
    );

    assert(
      updatedLead.address === 'General Billing Address',
      'General address and installation address strictly separated (no overwrite)',
      `General Address: "${updatedLead.address}" vs Installation: "${updatedLead.installationAddress}"`
    );
  }

  // ---------------------------------------------------------------------------
  // 3. QUOTATION TEMPLATE PAGE 3 PRODUCT DETAILS & MODIFICATION REVISION LOGIC
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 3: QUOTATION PAGE 3 PRODUCT DETAILS & REVISIONS ---');
  {
    const page3Details: Page3ProductDetails = {
      solarModules: {
        productName: 'Solar Modules',
        brand: 'Adani Solar',
        model: 'DCR TOPCon Bifacial 620Wp',
        wattage: '620 Wp',
        quantity: 8,
        specifications: 'Adani Solar - DCR 620 Wp TOPCon Bifacial Panel (High-Efficiency Tier-1)',
      },
      solarInverter: {
        productName: 'Solar Inverter',
        brand: 'Deye Hybrid',
        model: 'SUN-5K-SG04LP3-EU',
        capacity: '5 kW',
        quantity: 1,
        specifications: 'Deye 5 kW 3-Phase Hybrid Inverter with Dual MPPT & Remote Monitoring',
      },
    };

    // Create quotation with Page 3 product specifications
    const quote = await quotationService.createQuotation({
      organizationId: testOrgId,
      customerId: 'cust_anand_001',
      customerName: 'Anand Gopal',
      customerPhone: '9842200002',
      customerAddress: 'Saravanampatti, Coimbatore',
      plantSize: '5 kW',
      assignedSalespersonId: salesUser.uid,
      assignedSalespersonName: salesUser.name,
      validUntil: '2026-12-31',
      nationalSubsidy: 78000,
      stateSubsidy: 22000,
      page3ProductDetails: page3Details,
      items: [
        {
          productName: 'Adani Solar 620Wp Bifacial Modules',
          description: 'Tier-1 Mono PERC Bifacial Modules',
          hsnSacCode: '85414300',
          quantity: 8,
          unitPrice: 16500,
          discount: 0,
          taxRate: 13.8,
        },
        {
          productName: 'Deye 5kW 3-Phase Inverter',
          description: 'On-Grid String Inverter',
          hsnSacCode: '85044090',
          quantity: 1,
          unitPrice: 65000,
          discount: 0,
          taxRate: 13.8,
        },
      ],
    }, adminUser);

    assert(
      quote.page3ProductDetails?.solarModules?.brand === 'Adani Solar' &&
      quote.page3ProductDetails?.solarModules?.quantity === 8 &&
      quote.page3ProductDetails?.solarInverter?.brand === 'Deye Hybrid',
      'Quotation persists Page 3 Solar Modules and Inverter product specifications',
      `Modules: ${quote.page3ProductDetails?.solarModules?.quantity} Nos (${quote.page3ProductDetails?.solarModules?.brand}), Inverter: ${quote.page3ProductDetails?.solarInverter?.brand}`
    );

    // Approve the quotation
    const { quotation: approvedQuote } = await quotationService.updateQuotationStatus(quote.id, 'APPROVED', adminUser);
    assert(
      approvedQuote.status === 'APPROVED' && approvedQuote.adminApprovalStatus === 'APPROVED',
      'Quotation successfully approved by Administrator',
      `Status: ${approvedQuote.status}, Admin Approval: ${approvedQuote.adminApprovalStatus}`
    );

    // Modify approved quotation: modifying an approved quotation MUST fork to revision v(N+1) and reset status to PENDING_ADMIN_APPROVAL
    const revisedQuote = await quotationService.updateQuotation(
      quote.id,
      {
        page3ProductDetails: {
          ...page3Details,
          solarModules: {
            ...page3Details.solarModules!,
            quantity: 9, // Changed from 8 to 9
          },
        },
      },
      salesUser
    );

    assert(
      revisedQuote.version === 2 && revisedQuote.quotationVersion === 2,
      'Modifying approved quotation increments version to v2',
      `Version: v${revisedQuote.version}`
    );

    assert(
      revisedQuote.status === 'PENDING_ADMIN_APPROVAL' && revisedQuote.adminApprovalStatus === 'PENDING',
      'Modifying approved quotation resets status to PENDING_ADMIN_APPROVAL',
      `Status: ${revisedQuote.status}`
    );
  }

  // ---------------------------------------------------------------------------
  // 4. TRANSFER TO TECHNICAL ENGINEER — CTA BUTTON VISIBILITY
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 4: TECHNICAL TRANSFER CTA VISIBILITY ---');
  {
    // Check that button text in component is 'Confirm Transfer (Phase 2)'
    const fs = await import('fs');
    const modalContent = fs.readFileSync('src/features/crm/components/TechnicalTransferModal.tsx', 'utf-8');
    assert(
      modalContent.includes('Confirm Transfer (Phase 2)'),
      'TechnicalTransferModal CTA button label strictly set to "Confirm Transfer (Phase 2)"',
      'Modal text matches Phase 2 requirement'
    );
    assert(
      modalContent.includes('text-white') && modalContent.includes('bg-purple-600'),
      'TechnicalTransferModal CTA button has high-contrast styling (text-white on purple bg)',
      'No visual clipping or low contrast'
    );
  }

  // ---------------------------------------------------------------------------
  // 5. RECYCLE BIN — SOFT DELETE, RESTORE & PERMANENT DELETE PROTECTION
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 5: RECYCLE BIN & SOFT DELETE AUDITING ---');
  {
    // Create a lead to delete
    const leadToDelete = await crmService.createLead({
      organizationId: testOrgId,
      contactPerson: 'Dinesh Kumar',
      phone: '9842200003',
      pincode: '641035',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
    }, adminUser);

    // 5a. Soft Delete
    await crmService.deleteLead(leadToDelete.id, adminUser, 'Customer opted out of solar');
    const deletedLead = localTestStore.getLead(leadToDelete.id);
    assert(
      deletedLead?.isDeleted === true && Boolean(deletedLead?.deletedAt) && deletedLead?.deletedBy === adminUser.uid,
      'Soft deletion marks lead as isDeleted: true with audit timestamp and user id',
      `DeletedAt: ${deletedLead?.deletedAt}, Reason: "${deletedLead?.deletionReason}"`
    );

    // 5b. Excluded from active queries
    const activeLeads = await crmService.getLeads(testOrgId);
    assert(
      !activeLeads.some(l => l.id === leadToDelete.id),
      'Soft-deleted lead is excluded from active CRM lead list',
      `Active leads count: ${activeLeads.length}`
    );

    // 5c. Present in Recycle Bin
    const recycleBinLeads = await crmService.getDeletedLeads(testOrgId);
    assert(
      recycleBinLeads.some(l => l.id === leadToDelete.id),
      'Soft-deleted lead is accessible in Admin Recycle Bin view',
      `Recycle bin count: ${recycleBinLeads.length}`
    );

    // 5d. Restore Lead
    const restoredLead = await crmService.restoreLead(leadToDelete.id, adminUser);
    assert(
      restoredLead.isDeleted === false && Boolean(restoredLead.restoredAt) && restoredLead.restoredBy === adminUser.uid,
      'Restoring lead returns it to active status, clears deletion flags, preserves Lead ID and audit history',
      `Lead ID: ${restoredLead.id}, Lead Number: ${restoredLead.leadNumber}`
    );

    const activeAfterRestore = await crmService.getLeads(testOrgId);
    assert(
      activeAfterRestore.some(l => l.id === leadToDelete.id),
      'Restored lead immediately visible in active CRM list',
      'Active list updated'
    );

    // 5e. Permanent Deletion Safeguard (Blocked if linked to financial sales order)
    // Soft-delete again
    await crmService.deleteLead(leadToDelete.id, adminUser, 'Testing permanent delete guard');
    // Attach dummy final sales order ID to lead
    localTestStore.updateLead(leadToDelete.id, { salesOrderId: 'so_fin_001' } as any);

    let permanentDeleteBlocked = false;
    try {
      await crmService.permanentlyDeleteLead(leadToDelete.id, adminUser);
    } catch (err: any) {
      permanentDeleteBlocked = true;
      assert(
        err.message.includes('financial') || err.message.includes('Sales Order'),
        'Permanent deletion blocked for leads linked to financial transactions / Sales Orders',
        err.message
      );
    }
    assert(
      permanentDeleteBlocked,
      'Financial retention protection strictly enforced on permanent purge',
      'Safeguard verified'
    );

    // Clear sales order link and test clean permanent deletion
    localTestStore.updateLead(leadToDelete.id, { salesOrderId: undefined } as any);
    await crmService.permanentlyDeleteLead(leadToDelete.id, adminUser);
    const recycleBinAfterPurge = await crmService.getDeletedLeads(testOrgId);
    assert(
      !recycleBinAfterPurge.some(l => l.id === leadToDelete.id),
      'Unlinked lead permanently purged from Recycle Bin upon confirmation',
      'Purged from storage'
    );
  }

  // ---------------------------------------------------------------------------
  // 6. CUSTOMER ACCEPTANCE & FINAL SALES ORDER (SALES PERSON AUTHORIZED)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 6: CUSTOMER ACCEPTANCE & FINAL SALES ORDER ---');
  {
    // Create new lead and quotation
    const lead6 = await crmService.createLead({
      organizationId: testOrgId,
      contactPerson: 'Meenakshi Sundaram',
      phone: '9842200004',
      pincode: '641035',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      systemType: 'On-Grid (Net Meter)',
      discomDetails: { discomName: 'TANGEDCO' },
      assignedTo: salesUser.uid,
      salesExecutiveId: salesUser.uid,
      salesExecutiveName: salesUser.name,
    }, adminUser);

    const quote6 = await quotationService.createQuotation({
      organizationId: testOrgId,
      customerId: 'cust_meenakshi_001',
      customerName: 'Meenakshi Sundaram',
      customerPhone: '9842200004',
      customerAddress: 'Saravanampatti, Coimbatore',
      plantSize: '5 kW',
      leadId: lead6.id,
      assignedSalespersonId: salesUser.uid,
      assignedSalespersonName: salesUser.name,
      validUntil: '2026-12-31',
      nationalSubsidy: 78000,
      stateSubsidy: 22000,
      items: [
        {
          productName: 'Solar PV Modules',
          quantity: 8,
          unitPrice: 16500,
          discount: 0,
          taxRate: 13.8,
        },
      ],
    }, salesUser);

    // 6a. Attempt customer acceptance BEFORE admin approval (MUST FAIL)
    let unapprovedAcceptanceBlocked = false;
    try {
      await quotationService.recordCustomerAcceptance({
        quotationId: quote6.id,
        status: 'CUSTOMER_APPROVED',
        evidenceNote: 'Customer accepted on call',
      }, salesUser);
    } catch (err: any) {
      unapprovedAcceptanceBlocked = true;
      assert(
        err.message.includes('Admin Approved'),
        'Customer acceptance strictly blocked on unapproved quotation',
        err.message
      );
    }
    assert(
      unapprovedAcceptanceBlocked,
      'Strict governance: Only Admin-approved quotations may receive customer acceptance',
      'Unapproved acceptance blocked'
    );

    // 6b. Admin approves quotation
    await quotationService.updateQuotationStatus(quote6.id, 'APPROVED', adminUser);

    // Mark site survey as completed on lead
    localTestStore.updateLead(lead6.id, {
      siteSurveyFormStatus: 'COMPLETED',
      siteSurveyStatus: 'COMPLETED',
    } as any);

    // 6c. Sales Person records Customer Acceptance
    const accepted = await quotationService.recordCustomerAcceptance({
      quotationId: quote6.id,
      status: 'CUSTOMER_APPROVED',
      evidenceNote: 'Confirmed via WhatsApp with signed proposal',
    }, salesUser);

    assert(
      accepted.quotation.customerAcceptanceStatus === 'CUSTOMER_APPROVED' &&
      accepted.quotation.customerAcceptanceDetails?.recordedBy === salesUser.uid,
      'Sales Person successfully records Customer Acceptance with audit trail',
      `Recorded By: ${accepted.quotation.customerAcceptanceDetails?.recordedByName}`
    );

    // 6d. Sales Person initiates Final Sales Order creation (do NOT require Telecalling)
    const finalOrderRes = await quotationService.createFinalSalesOrder(quote6.id, salesUser);
    assert(
      Boolean(finalOrderRes.salesOrder?.salesOrderNumber && finalOrderRes.salesOrder?.id),
      'Sales Person successfully creates Final Sales Order without requiring Telecalling role',
      `Sales Order Number: ${finalOrderRes.salesOrder?.salesOrderNumber}`
    );

    assert(
      finalOrderRes.quotation.salesOrderId === finalOrderRes.salesOrder.id &&
      (finalOrderRes.quotation.status === 'ACCEPTED' || finalOrderRes.quotation.status === 'FINAL_ORDER_CREATED') &&
      finalOrderRes.lead?.workflowStage === 'FINAL_SO_CREATED',
      'Quotation status updated with linked Sales Order ID and lead marked FINAL_SO_CREATED',
      `Quotation Status: ${finalOrderRes.quotation.status}, Lead Stage: ${finalOrderRes.lead?.workflowStage}`
    );
  }

  // ---------------------------------------------------------------------------
  // 7. TECHNICAL PERSON SURVEY — GPS CAPTURE REMOVAL
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 7: TECHNICAL SURVEY GPS CTA REMOVAL ---');
  {
    const fs = await import('fs');
    const surveyWizardCode = fs.readFileSync('mobile-app/src/components/survey/SiteSurveyWizard.tsx', 'utf-8');
    assert(
      !surveyWizardCode.includes('<LocationCapture') && !surveyWizardCode.includes('recaptureCtaLabel'),
      'LocationCapture CTA and permission requests completely removed from SiteSurveyWizard',
      'No prompt for current GPS or location permissions'
    );

    assert(
      surveyWizardCode.includes('Installation Site Location') && surveyWizardCode.includes('View Installation Location on Map'),
      'SiteSurveyWizard displays read-only Installation Site Location recorded by Sales Person with Map CTA',
      'Technical Person views confirmed coordinates from Sales Order Form'
    );
  }

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  const total = results.length;
  const passed = results.filter(r => r.passed).length;
  const failed = results.filter(r => !r.passed).length;

  console.log('\n===============================================================');
  console.log(` TEST RUN COMPLETE: ${passed} PASSED, ${failed} FAILED (${total} TOTAL) `);
  console.log('===============================================================\n');

  if (failed > 0) {
    process.exit(1);
  }
}

runTestSuite().catch(err => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
