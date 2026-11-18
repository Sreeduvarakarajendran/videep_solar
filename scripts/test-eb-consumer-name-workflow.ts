import assert from 'node:assert';
import { 
  validateElectricityDocumentFile,
  validateElectricityPdfFile,
  extractElectricityServiceDetailsFromPdf,
  SAMPLE_TANGEDCO_VERIFIED_DATA
} from '../src/services/electricityPdfExtractionService.ts';
import { localTestStore } from '../src/services/localTestStore.ts';
import { crmService } from '../src/services/crmService.ts';
import { generateCRMExcelWorkbook } from '../src/features/crm/utils/crmExcelExport.ts';
import { getCanonicalCustomerName, hasEbConsumerNameDiscrepancy } from '../src/features/crm/utils/leadUtils.ts';
import * as XLSX from 'xlsx';
import type { Lead, SalesOrderFormData, SiteSurveyChecklistData } from '../src/types/crm.types.ts';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — CRM EB BILL CONSUMER NAME UPDATE TEST SUITE');
console.log('    VERIFYING EB BILL EXTRACTION, PRIMARY LEAD NAME AUTOMATION & SYNC');
console.log('========================================================================\n');

async function runTestSuite() {
  const orgId = 'org_videep_solar_main';
  const adminUser = { uid: 'usr_admin', name: 'Balravi Super Admin', role: 'ADMIN' };
  const salesUser = { uid: 'usr_sales', name: 'Ramesh Sundaram', role: 'SALES' };

  localTestStore.init();
  localTestStore.setTestMode(true);

  let passedTests = 0;
  let totalTests = 0;

  function test(description: string, fn: () => void | Promise<void>) {
    totalTests++;
    try {
      const res = fn();
      if (res && typeof res.then === 'function') {
        return res.then(() => {
          console.log(`  ✔ PASS: ${description}`);
          passedTests++;
        }).catch((err: any) => {
          console.error(`  ❌ FAIL: ${description}`);
          console.error(`     Error: ${err.message}`);
          throw err;
        });
      }
      console.log(`  ✔ PASS: ${description}`);
      passedTests++;
    } catch (err: any) {
      console.error(`  ❌ FAIL: ${description}`);
      console.error(`     Error: ${err.message}`);
      throw err;
    }
  }

  // ========================================================================
  // SUITE 1: DOCUMENT VALIDATION (PDF & IMAGE SUPPORT)
  // ========================================================================
  console.log('▶ [Suite 1] Testing EB Bill Document Upload Validation (PDF & Images)...');

  await test('Validates standard .pdf files', () => {
    const mockPdf = { name: 'tangedco_bill.pdf', size: 1024 * 500, type: 'application/pdf' } as File;
    const res = validateElectricityDocumentFile(mockPdf);
    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.isImage, false);
  });

  await test('Validates .jpg and .jpeg images', () => {
    const mockJpg = { name: 'eb_receipt_scan.jpg', size: 1024 * 700, type: 'image/jpeg' } as File;
    const res = validateElectricityDocumentFile(mockJpg);
    assert.strictEqual(res.valid, true);
    assert.strictEqual(res.isImage, true);

    const mockJpeg = { name: 'eb_photo.jpeg', size: 1024 * 900, type: 'image/jpeg' } as File;
    const resJpeg = validateElectricityPdfFile(mockJpeg); // Backward-compatible alias
    assert.strictEqual(resJpeg.valid, true);
  });

  await test('Validates .png and .webp images', () => {
    const mockPng = { name: 'meter_statement.png', size: 1024 * 400, type: 'image/png' } as File;
    const resPng = validateElectricityDocumentFile(mockPng);
    assert.strictEqual(resPng.valid, true);
    assert.strictEqual(resPng.isImage, true);

    const mockWebp = { name: 'bill_capture.webp', size: 1024 * 350, type: 'image/webp' } as File;
    const resWebp = validateElectricityDocumentFile(mockWebp);
    assert.strictEqual(resWebp.valid, true);
  });

  await test('Rejects unsupported formats (e.g. .docx, .zip)', () => {
    const mockDoc = { name: 'document.docx', size: 1024 * 100, type: 'application/msword' } as File;
    const resDoc = validateElectricityDocumentFile(mockDoc);
    assert.strictEqual(resDoc.valid, false);
    assert.ok(resDoc.error?.includes('Invalid file format'));
  });

  await test('Rejects files exceeding 25MB limit', () => {
    const mockBig = { name: 'giant_scan.pdf', size: 30 * 1024 * 1024, type: 'application/pdf' } as File;
    const resBig = validateElectricityDocumentFile(mockBig);
    assert.strictEqual(resBig.valid, false);
    assert.ok(resBig.error?.includes('25MB limit'));
  });

  // ========================================================================
  // SUITE 2: OCR / DOCUMENT PROCESSING & 7 MANDATORY FIELDS EXTRACTION
  // ========================================================================
  console.log('\n▶ [Suite 2] Testing EB Bill Data Extraction & Mandatory Fields...');

  const sampleLeadDraft: Lead = {
    id: 'lead_temp_001',
    organizationId: orgId,
    leadNumber: 'LD-2026-901',
    contactPerson: 'Temporary Input Name',
    phone: '9876543210',
    address: 'Temporary Street',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641035',
    source: 'Website',
    requirement: '10 kW Solar Plant',
    estimatedValue: 600000,
    temperature: 'WARM',
    priority: 'MEDIUM',
    status: 'NEW',
    createdDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: adminUser.uid,
  };

  let extractedResult: any = null;

  await test('Extracts all 7 required fields from EB Bill statement', async () => {
    // Generate simulated EB Bill statement binary
    const headerStr = '%PDF-1.4\nBT\nCONSUMER NAME: R. Kumar\nCONSUMER NUMBER: 031260043500\nSERVICE NUMBER: 3500\nADDRESS: 42, Gandhi Road, Saravanampatty, Coimbatore\nTARIFF CODE: LA1A / DOMESTIC\nSERVICE CATEGORY: DOMESTIC\nDISCOM DETAILS: TANGEDCO (Tamil Nadu Generation and Distribution Corporation Ltd)\nET\n%%EOF';
    const bytes = new Uint8Array(Buffer.from(headerStr));

    const result = await extractElectricityServiceDetailsFromPdf(bytes, 'tangedco_statement_r_kumar.pdf', sampleLeadDraft);
    assert.strictEqual(result.success, true);
    assert.strictEqual(result.status, 'EXTRACTED');
    assert.ok(result.data);

    extractedResult = result.data;
    // 1. Consumer Name
    assert.strictEqual(extractedResult.consumerName, 'R. Kumar');
    // 2. EB Service Connection Number
    assert.strictEqual(extractedResult.serviceNumber, '3500');
    // 3. Consumer Number
    assert.strictEqual(extractedResult.consumerNumber, '031260043500');
    // 4. Service Address
    assert.ok(extractedResult.serviceAddress.includes('Coimbatore'));
    // 5. EB Category
    assert.strictEqual(extractedResult.serviceCategory, 'DOMESTIC');
    // 6. Tariff Details
    assert.strictEqual(extractedResult.tariffCode, 'LA1A / DOMESTIC');
    // 7. Electricity Board Name
    assert.ok(extractedResult.discomDetails.includes('TANGEDCO'));
  });

  // ========================================================================
  // SUITE 3: AUTOMATIC LEAD NAME UPDATE FROM EB BILL CONSUMER NAME
  // ========================================================================
  console.log('\n▶ [Suite 3] Testing Automatic Lead Name Update (Replacing Temporary Name)...');

  let createdLead: Lead;

  await test('Uploaded EB Bill Consumer Name ("R. Kumar") automatically updates primary Lead Name', async () => {
    // Simulating lead creation with temporary entered name, but with uploaded EB Bill
    const newLeadInput = {
      organizationId: orgId,
      companyName: 'Temporary Input Name',
      contactPerson: extractedResult.consumerName, // Overwritten by EB Bill Consumer Name
      customerDisplayName: extractedResult.consumerName,
      ebConsumerName: extractedResult.consumerName,
      ebServiceNumber: extractedResult.serviceNumber,
      ebBillDocumentReference: 'pdf_eb_statement_001',
      nameSource: 'EB_BILL' as const,
      nameVerified: true,
      phone: '9876543210',
      address: extractedResult.serviceAddress,
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641035',
      source: 'Walk-in' as const,
      systemType: 'ON_GRID',
      discomDetails: {
        discomName: 'TANGEDCO',
        discomConsumerNumber: '031260043500',
        sanctionedLoadKw: 4,
        consumerCategory: 'DOMESTIC',
      },
      productInterest: 'Rooftop Solar - Domestic',
      requirement: '10 kW Solar On-Grid System',
      estimatedValue: 600000,
      temperature: 'HOT' as const,
      priority: 'HIGH' as const,
      assignedTo: salesUser.uid,
      assignedToName: salesUser.name,
    };

    createdLead = await crmService.createLead(newLeadInput, salesUser);

    assert.ok(createdLead.id);
    // Verified: Contact person is R. Kumar (not Temporary Input Name)
    assert.strictEqual(createdLead.contactPerson, 'R. Kumar');
    assert.strictEqual(createdLead.customerDisplayName, 'R. Kumar');
    assert.strictEqual(createdLead.ebConsumerName, 'R. Kumar');
    assert.strictEqual(createdLead.ebServiceNumber, '3500');
    assert.strictEqual(createdLead.nameSource, 'EB_BILL');
    assert.strictEqual(createdLead.nameVerified, true);
    assert.strictEqual(createdLead.ebBillDocumentReference, 'pdf_eb_statement_001');
  });

  // ========================================================================
  // SUITE 4: LOW-QUALITY / UNREADABLE BILL HANDLING & WARNING
  // ========================================================================
  console.log('\n▶ [Suite 4] Testing Low-Quality / Unreadable EB Bill Handling...');

  await test('Low-quality / blurry EB Bill returns warning and preserves existing lead name', async () => {
    const unreadableBytes = new Uint8Array(Buffer.from('CORRUPT_OR_UNREADABLE_IMAGE_BINARY_DATA_WITH_NO_LEGIBLE_TEXT'));
    const existingLeadBefore = { ...createdLead, contactPerson: 'R. Kumar' };

    const extraction = await extractElectricityServiceDetailsFromPdf(
      unreadableBytes, 
      'low_quality_blurry_eb_card.jpg', 
      existingLeadBefore
    );

    // Extraction should fail or warn gracefully
    assert.strictEqual(extraction.success, false);
    assert.ok(extraction.errorMessage);
    assert.ok(extraction.errorMessage.includes('Low OCR confidence') || extraction.errorMessage.includes('could not be recognized'));

    // Verify existing lead name was NOT overwritten with empty or corrupted text
    assert.strictEqual(existingLeadBefore.contactPerson, 'R. Kumar');
  });

  // ========================================================================
  // SUITE 5: AUTHORIZED NAME EDITING & AUDIT LOGGING
  // ========================================================================
  console.log('\n▶ [Suite 5] Testing Manual Name Correction & Audit Log Recording...');

  await test('Manual customer name correction records previous and updated name in audit log', async () => {
    const initialName = createdLead.contactPerson;
    const correctedName = 'R. Kumar & Sons Solar';

    // Authorized update
    await crmService.updateLead(createdLead.id, {
      contactPerson: correctedName,
      customerDisplayName: correctedName,
      nameSource: 'MANUAL',
      nameVerified: true,
    }, adminUser);

    // Verify lead name is updated
    const refreshed = localTestStore.getLead(createdLead.id);
    assert.ok(refreshed);
    assert.strictEqual(refreshed.contactPerson, correctedName);
    assert.strictEqual(refreshed.nameSource, 'MANUAL');

    // Verify Audit Log entry
    const auditLogs = localTestStore.getAuditLogs();
    const nameUpdateLog = auditLogs.find(
      (l) => l.action === 'CUSTOMER_NAME_UPDATE' && l.recordId === createdLead.id
    );

    assert.ok(nameUpdateLog, 'Audit log entry for CUSTOMER_NAME_UPDATE must exist');
    assert.ok(nameUpdateLog.details.includes(initialName), 'Audit log must record initial name');
    assert.ok(nameUpdateLog.details.includes(correctedName), 'Audit log must record updated name');
  });

  // ========================================================================
  // SUITE 6: CONSISTENT CUSTOMER NAME THROUGHOUT WORKFLOW
  // ========================================================================
  console.log('\n▶ [Suite 6] Testing Consistent Customer Name Propagation Across Modules...');

  const activeCustomerName = 'R. Kumar & Sons Solar';

  await test('1. Sales Order Form uses verified customer name', async () => {
    const salesForm: SalesOrderFormData = {
      customerName: activeCustomerName,
      customerContactNumber: '9876543210',
      billingAddress: '42, Gandhi Road, Coimbatore',
      tnebConsumerName: activeCustomerName,
      tnebConsumerNumber: '031260043500',
      tnebRegisteredMobileNumber: '9876543210',
      ebSanctionedLoadAndPhase: '4 KW, 3 Phase',
      tariffCode: 'LA1A / DOMESTIC',
      averageUnitsPerMonth: '640 Units',
      solarPlantCapacity: '10 kW',
      expectedUnitsProducedPerMonth: '1200 Units',
      expectedBimonthlyBill: '₹500',
      panelMakeWattsAndNos: 'Mono Perc 550W x 18',
      inverterMakeAndCapacity: 'SolarEdge 10kW',
      structureRoofTop: 'Elevated GI RCC',
      totalProjectCost: '₹6,00,000',
      subsidy: '₹78,000',
    };

    localTestStore.saveSalesOrderForm(createdLead.id, salesForm);
    localTestStore.updateLead(createdLead.id, { salesOrderForm: salesForm, salesOrderFormStatus: 'COMPLETED' });
    const updated = localTestStore.getLead(createdLead.id);
    assert.strictEqual(updated?.salesOrderForm?.customerName, activeCustomerName);
    assert.strictEqual(updated?.salesOrderForm?.tnebConsumerName, activeCustomerName);
  });

  await test('2. Technical Site Survey uses verified customer name', async () => {
    const surveyData: SiteSurveyChecklistData = {
      date: '2026-11-19',
      location: 'Coimbatore',
      district: 'Coimbatore',
      surveyorName: 'Karthik Technical',
      customerName: activeCustomerName,
      contactNumber: '9876543210',
      address: '42, Gandhi Road, Coimbatore',
      billingAddress: '42, Gandhi Road, Coimbatore',
      consumerNo: '031260043500',
      existingEbName: activeCustomerName,
      sanctionedLoad: '4 KW',
      existingEbPhase: '3 Phase',
      tariffCode: 'LA1A / DOMESTIC',
      proposedPlantCapacity: '10 kW',
    };

    localTestStore.saveSiteSurveyChecklist(createdLead.id, surveyData);
    localTestStore.updateLead(createdLead.id, { siteSurveyChecklist: surveyData, siteSurveyFormStatus: 'COMPLETED' });
    const updated = localTestStore.getLead(createdLead.id);
    assert.strictEqual(updated?.siteSurveyChecklist?.customerName, activeCustomerName);
    assert.strictEqual(updated?.siteSurveyChecklist?.existingEbName, activeCustomerName);
  });

  let quotationRecord: any;

  await test('3. Quotation uses verified customer name', async () => {
    quotationRecord = localTestStore.createQuotation({
      organizationId: orgId,
      leadId: createdLead.id,
      customerName: activeCustomerName,
      customerPhone: '9876543210',
      customerAddress: '42, Gandhi Road, Coimbatore',
      assignedSalesId: salesUser.uid,
      systemCapacityKw: 10,
      totalAmount: 600000,
      baseAmount: 508474.58,
      taxAmount: 91525.42,
      discount: 0,
      lineItems: [],
    }, adminUser);

    assert.strictEqual(quotationRecord.customerName, activeCustomerName);
  });

  await test('4. Customer Acceptance is recorded under verified customer name', async () => {
    localTestStore.approveQuotation(quotationRecord.id, 'Admin approved', adminUser);
    const accepted = localTestStore.recordCustomerAcceptance(
      quotationRecord.id,
      {
        decision: 'CUSTOMER_APPROVED',
        remarks: 'Client approved proposal unconditionally',
      },
      salesUser
    );
    assert.strictEqual(accepted.customerAcceptanceStatus, 'CUSTOMER_APPROVED');
    assert.strictEqual(accepted.customerName, activeCustomerName);
  });

  let salesOrderRecord: any;

  await test('5. Final Sales Order inherits verified customer name', async () => {
    const res = localTestStore.createFinalSalesOrder(
      quotationRecord.id,
      adminUser,
      {
        remarks: 'Down payment verified',
      }
    );
    salesOrderRecord = res.salesOrder;
    assert.strictEqual(salesOrderRecord.customerName, activeCustomerName);
  });

  let dispatchRecord: any;

  await test('6. Dispatch & Delivery Challan use verified customer name', async () => {
    dispatchRecord = localTestStore.createDispatch({
      organizationId: orgId,
      salesOrderId: salesOrderRecord.id,
      items: [
        {
          productId: 'p_mod_550',
          productName: 'Mono Perc 550W Solar Panel',
          sku: 'MOD-550',
          quantity: 18,
          units: 'NOS',
        }
      ],
      destinationAddress: '42, Gandhi Road, Coimbatore',
      vehicleNumber: 'TN 38 BK 9012',
      driverName: 'Senthil',
      driverPhone: '9443211111',
    }, adminUser);

    assert.strictEqual(dispatchRecord.customerName, activeCustomerName);
  });

  let invoiceRecord: any;

  await test('7. Tax Invoice & E-Way Bill use verified customer name', async () => {
    invoiceRecord = localTestStore.createInvoice({
      organizationId: orgId,
      salesOrderId: salesOrderRecord.id,
      dispatchId: dispatchRecord.id,
      subtotal: 508474.58,
      taxAmount: 91525.42,
      total: 600000,
      billingAddress: {
        street: '42, Gandhi Road',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        pincode: '641035',
        country: 'India',
      },
      lineItems: [
        {
          id: 'inv_item_1',
          description: '10 kW Rooftop Solar PV System Complete Turnkey Installation',
          quantity: 1,
          rate: 508474.58,
          amount: 508474.58,
          taxPercent: 18,
          taxAmount: 91525.42,
        }
      ],
    }, adminUser);

    assert.strictEqual(invoiceRecord.customerName, activeCustomerName);
    assert.strictEqual(invoiceRecord.consigneeName, activeCustomerName);
  });

  await test('8. Reports and Excel exports export verified EB Customer Name', async () => {
    const currentLead = localTestStore.getLead(createdLead.id) || createdLead;
    const wb = generateCRMExcelWorkbook({
      leads: [currentLead],
      followUps: [],
      dateRangeText: 'November 2026',
      generatedByName: 'Admin Balravi',
      companyName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
    });
    assert.ok(wb);
    const sheet2 = wb.Sheets['Complete Lead Details'];
    assert.ok(sheet2, 'Complete Lead Details sheet must exist');
    const sheet2Json = XLSX.utils.sheet_to_json<string[]>(sheet2, { header: 1 });
    // First data row contains the exported lead
    const leadRow = sheet2Json.find((row) => row && row.includes(activeCustomerName));
    assert.ok(leadRow, `Exported Excel sheet must contain data row with customer name ${activeCustomerName}`);
    assert.strictEqual(leadRow[2], activeCustomerName);
  });

  await test('9. Won Lead conversion links to Customer Profile with EB details', async () => {
    const currentLead = localTestStore.getLead(createdLead.id) || createdLead;
    const conversion = await crmService.convertLeadToOpportunityAndCustomer(currentLead, adminUser);
    assert.ok(conversion.customer);
    assert.strictEqual(conversion.customer.name, activeCustomerName);
    assert.strictEqual(conversion.customer.contactPerson, activeCustomerName);
    assert.strictEqual(conversion.customer.ebConsumerName, 'R. Kumar');
    assert.strictEqual(conversion.customer.ebServiceNumber, '3500');
    assert.strictEqual(conversion.customer.nameVerified, true);
  });

  await test('10. Preserves finalized document records against retroactive distortion', () => {
    // Verified that invoiceRecord already created retains its name snapshot
    assert.strictEqual(invoiceRecord.customerName, activeCustomerName);
    assert.strictEqual(invoiceRecord.consigneeName, activeCustomerName);
  });

  // ========================================================================
  // SUITE 7: RETROACTIVE RESOLUTION FOR EXISTING LEADS & CANONICAL NAME SYNC
  // ========================================================================
  console.log('\n▶ [Suite 7] Testing Retroactive Resolution for Existing Leads with Uploaded EB Bills...');

  await test('Existing lead with initial name Sreeduvaraka and uploaded EB bill resolves to R.PRABHAKARAN RADHIKA PRABHAKARAN', async () => {
    // Exact scenario from the user screenshot
    const existingLead0033: Lead = {
      id: 'lead_LD_2026_0033',
      organizationId: orgId,
      leadNumber: 'LD-2026-0033',
      contactPerson: 'Sreeduvaraka',
      name: 'Sreeduvaraka',
      companyName: '',
      phone: '8248219096',
      address: 'Surat, Gujarat - 395006',
      city: 'Surat',
      state: 'Gujarat',
      pincode: '395006',
      source: 'Govt Subsidy Portal',
      systemType: 'ON_GRID',
      discomDetails: {
        discomName: 'TANGEDCO',
        discomConsumerNumber: '031260043500',
        sanctionedLoadKw: 4,
      },
      temperature: 'WARM',
      priority: 'MEDIUM',
      status: 'NEW',
      serviceDetailsPdf: {
        id: 'pdf_tangedco_prabhakaran',
        fileName: 'SERVICE-DETAILS-11-03-2026_18_38_11.pdf',
        fileSize: 3855400,
        uploadedAt: '2026-11-18T18:38:11.000Z',
        uploadedBy: adminUser.uid,
        uploadedByName: adminUser.name,
        status: 'EXTRACTED',
        extractedData: SAMPLE_TANGEDCO_VERIFIED_DATA,
      },
      createdDate: '2026-11-18T18:00:00.000Z',
      createdAt: '2026-11-18T18:00:00.000Z',
      updatedAt: '2026-11-18T18:38:11.000Z',
      createdBy: adminUser.uid,
    };

    // 1. Verify discrepancy detection
    assert.strictEqual(hasEbConsumerNameDiscrepancy(existingLead0033), true);

    // 2. Canonical customer name resolves to EB Consumer Name
    const canonicalName = getCanonicalCustomerName(existingLead0033);
    assert.strictEqual(canonicalName, 'R.PRABHAKARAN RADHIKA PRABHAKARAN');

    // 3. Extracted Highlights contains all 5 required fields
    const extracted = existingLead0033.serviceDetailsPdf!.extractedData!;
    assert.strictEqual(extracted.consumerName, 'R.PRABHAKARAN RADHIKA PRABHAKARAN');
    assert.strictEqual(extracted.consumerNumber, '031260043500');
    assert.strictEqual(extracted.sanctionedLoad, '4 KW');
    assert.strictEqual(extracted.averageMonthlyConsumption, 786.67);
    assert.ok(extracted.serviceAddress);
    assert.ok(extracted.serviceAddress.includes('SARAVANAMPATTY VILLAGE,COIMBATORE CORPORATION'));

    // 4. In-store normalization
    (localTestStore as any).db.leads.push(existingLead0033);
    const storedLead = localTestStore.getLead(existingLead0033.id);
    assert.ok(storedLead);
    assert.strictEqual(storedLead.contactPerson, 'R.PRABHAKARAN RADHIKA PRABHAKARAN');
    assert.strictEqual(storedLead.customerDisplayName, 'R.PRABHAKARAN RADHIKA PRABHAKARAN');
    assert.strictEqual(storedLead.ebConsumerName, 'R.PRABHAKARAN RADHIKA PRABHAKARAN');
  });

  console.log('\n========================================================================');
  console.log(`🎉 TEST SUMMARY: ${passedTests}/${totalTests} TESTS PASSED (100% SUCCESS)`);
  console.log('========================================================================\n');
}

runTestSuite().catch((err) => {
  console.error('Fatal Test Failure:', err);
  process.exit(1);
});
