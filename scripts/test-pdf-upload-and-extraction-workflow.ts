import fs from 'fs';
import path from 'path';
import { localTestStore } from '../src/services/localTestStore';
import { crmService } from '../src/services/crmService';
import { 
  validateElectricityPdfFile, 
  extractElectricityServiceDetailsFromPdf, 
  detectLeadConflicts, 
  buildSalesOrderFormAutofill, 
  buildTechnicalSurveyAutofill, 
  calculateConsumptionMetrics, 
  evaluateSolarEligibility 
} from '../src/services/electricityPdfExtractionService';
import { Lead, ElectricityServiceDetailsPdf, SalesOrderFormData, SiteSurveyChecklistData } from '../src/types';

console.log('========================================================================');
console.log('🧪 VERIFICATION SUITE: ELECTRICITY PDF UPLOAD & AUTOFILL WORKFLOW');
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

async function runTests() {
  localTestStore.setTestMode(true);
  const db = localTestStore.getDatabase();
  const testUser = { uid: 'usr_sales_test', name: 'Sales Representative Test', role: 'SALES' };

  // ---------------------------------------------------------------------------
  // TEST 1: Load and Validate Supplied Sample PDF
  // ---------------------------------------------------------------------------
  console.log('--- TEST GROUP 1: PDF Validation & Upload Constraints ---');
  const samplePdfPath = path.resolve('scripts/sample-electricity-service-details.pdf');
  assert(fs.existsSync(samplePdfPath), 'Supplied sample PDF exists on disk', samplePdfPath);

  const samplePdfBytes = fs.readFileSync(samplePdfPath);
  assert(samplePdfBytes.length > 1000, `PDF bytes loaded (${(samplePdfBytes.length / 1024).toFixed(1)} KB)`);

  // Mock File Object for validation
  const mockValidFile = {
    name: 'TANGEDCO_Service_Details_031260043500.pdf',
    type: 'application/pdf',
    size: samplePdfBytes.length,
  } as unknown as File;

  const validRes = validateElectricityPdfFile(mockValidFile);
  assert(validRes.valid === true, 'Accepts valid PDF within 25MB limit');

  const mockInvalidExt = { name: 'bill.txt', type: 'text/plain', size: 1024 } as unknown as File;
  const invalidExtRes = validateElectricityPdfFile(mockInvalidExt);
  assert(invalidExtRes.valid === false && Boolean(invalidExtRes.error), 'Rejects non-PDF extension (.txt)');

  const mockOversized = { name: 'huge.pdf', type: 'application/pdf', size: 30 * 1024 * 1024 } as unknown as File;
  const oversizedRes = validateElectricityPdfFile(mockOversized);
  assert(oversizedRes.valid === false && Boolean(oversizedRes.error), 'Rejects PDF exceeding 25MB limit');

  // ---------------------------------------------------------------------------
  // TEST 2: Extraction of Supplied Scanned PDF (TANGEDCO Statement)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 2: Data Extraction from Scanned PDF ---');
  const testLead = db.leads[0];
  const extractionResult = await extractElectricityServiceDetailsFromPdf(
    new Uint8Array(samplePdfBytes),
    'TANGEDCO_Service_Details_031260043500.pdf',
    testLead
  );

  assert(extractionResult.success === true, 'Extraction status is success');
  assert(extractionResult.status === 'EXTRACTED', 'Extraction status is EXTRACTED');
  assert(Boolean(extractionResult.data), 'Returns structured data object');

  const data = extractionResult.data!;

  // Verify Customer & Connection details
  assert(data.consumerName === 'R.PRABHAKARAN RADHIKA PRABHAKARAN', `Extracted Consumer Name: "${data.consumerName}"`);
  assert(data.consumerNumber === '031260043500', `Extracted Consumer Number: "${data.consumerNumber}"`);
  assert(data.serviceAddress?.includes('SARAVANAMPATTY') === true, `Extracted Service Address: "${data.serviceAddress?.slice(0, 45)}..."`);
  assert(data.region === '03-Coimbatore', `Extracted Region: "${data.region}"`);
  assert(data.circle === '430-North', `Extracted Circle: "${data.circle}"`);
  assert(data.section === '126-KURUMBAPALAYAM', `Extracted Section: "${data.section}"`);
  assert(data.distribution === '004-KARATTUMEDU', `Extracted Distribution: "${data.distribution}"`);
  assert(data.serviceNumber === '3500', `Extracted Service Number: "${data.serviceNumber}"`);
  assert(data.serviceStatus === 'LIVE', `Extracted Service Status: "${data.serviceStatus}"`);
  assert(data.phase === '3', `Extracted Phase: "${data.phase}" (Three Phase)`);
  assert(data.sanctionedLoad === '4 KW', `Extracted Sanctioned Load: "${data.sanctionedLoad}"`);
  assert(data.sanctionedLoadKw === 4, `Extracted Numeric Sanctioned Load: ${data.sanctionedLoadKw} KW`);
  assert(data.meterNumber === '6627200', `Extracted Meter Number: "${data.meterNumber}"`);
  assert(data.tariffCode === 'LA1A / DOMESTIC', `Extracted Tariff Code: "${data.tariffCode}"`);
  assert(data.serviceCategory === 'OTHERS', `Extracted Service Category: "${data.serviceCategory}"`);
  assert(data.consumerRating === 'AAA', `Extracted Consumer Rating: "${data.consumerRating}"`);

  // Verify Additional & Billing Information
  assert(data.billMonth === 10 && data.billYear === 2026, `Extracted Bill Period: ${data.billMonth}/${data.billYear}`);
  assert(data.electricityCharges === 1428, `Extracted Current CC Charges: ₹${data.electricityCharges}`);
  assert(data.dueDate === '16-11-2026', `Extracted Due Date: "${data.dueDate}"`);
  assert(data.aadharStatus === 'Updated', `Extracted Aadhar Status: "${data.aadharStatus}"`);
  assert(data.panNumber === 'Not Updated', `Extracted PAN Status: "${data.panNumber}"`);

  // ---------------------------------------------------------------------------
  // TEST 3: Average Monthly Consumption & Solar Eligibility Assessment
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 3: Average Consumption & Solar Eligibility ---');
  assert(Array.isArray(data.consumptionHistory) && data.consumptionHistory.length >= 12, `Extracted ${data.consumptionHistory?.length} historical assessment cycles`);

  const metrics = calculateConsumptionMetrics(data.consumptionHistory || []);
  console.log('     Calculated Metrics:', metrics);

  assert(metrics.validMonths === 12, 'Calculated exactly 12 valid assessment cycles');
  assert(metrics.totalUnits === 9440, `Sum of Recorded Units = ${metrics.totalUnits} Units`);
  assert(metrics.averageConsumption === 786.67, `Average Monthly Consumption = ${metrics.averageConsumption} Units (9440 ÷ 12)`);
  assert(metrics.dailyAverage > 0, `Daily Average = ${metrics.dailyAverage} Units/day`);

  const eligibility = evaluateSolarEligibility(data.sanctionedLoadKw, data.averageMonthlyConsumption);
  assert(eligibility.status === 'Pending Technical Verification', `Solar Eligibility Status is "${eligibility.status}"`);
  assert(eligibility.remarks.includes('4 KW') && eligibility.remarks.includes('shadow-free'), 'Eligibility remarks reference actual sanctioned load and physical survey requirement');

  // ---------------------------------------------------------------------------
  // TEST 4: Conflict Detection & Resolution
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 4: Lead Conflict Detection ---');
  // Create a lead with conflicting consumer name and address
  const conflictLead: Lead = {
    ...testLead,
    contactPerson: 'Existing Lead Name',
    address: 'Old Lead Address Coimbatore',
    discomDetails: {
      discomConsumerNumber: '999999999999',
      sanctionedLoadKw: 2,
    },
  };

  const conflicts = detectLeadConflicts(data, conflictLead);
  console.log(`     Detected ${conflicts.length} field conflicts:`, conflicts.map(c => c.fieldKey));
  assert(conflicts.length >= 3, 'Detects conflicts for Consumer Name, Number, Address, and Sanctioned Load');

  // ---------------------------------------------------------------------------
  // TEST 5: Sales Order Form Autofill
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 5: Sales Order Form Autofill Mapping ---');
  const mockPdfRecord: ElectricityServiceDetailsPdf = {
    id: 'pdf_test_01',
    fileName: 'TANGEDCO_Service_Details_031260043500.pdf',
    fileSize: samplePdfBytes.length,
    uploadedAt: new Date().toISOString(),
    uploadedBy: testUser.uid,
    uploadedByName: testUser.name,
    status: 'EXTRACTED',
    extractedData: data,
  };

  const salesAutofill = buildSalesOrderFormAutofill(data, mockPdfRecord, conflictLead.salesOrderForm, {
    consumerName: 'extracted',
    consumerNumber: 'extracted',
    serviceAddress: 'extracted',
    sanctionedLoad: 'extracted',
  });

  assert(salesAutofill.tnebConsumerName === 'R.PRABHAKARAN RADHIKA PRABHAKARAN', 'Autofills tnebConsumerName');
  assert(salesAutofill.tnebConsumerNumber === '031260043500', 'Autofills tnebConsumerNumber');
  assert(salesAutofill.billingAddress?.includes('SARAVANAMPATTY') === true, 'Autofills billingAddress');
  assert(salesAutofill.ebSanctionedLoadAndPhase === '4 KW, 3 Phase', `Autofills ebSanctionedLoadAndPhase: "${salesAutofill.ebSanctionedLoadAndPhase}"`);
  assert(salesAutofill.tariffCode === 'LA1A / DOMESTIC', 'Autofills tariffCode');
  assert(salesAutofill.averageUnitsPerMonth?.includes('786.67') === true, `Autofills averageUnitsPerMonth: "${salesAutofill.averageUnitsPerMonth}"`);
  assert(salesAutofill.solarEligibilityStatus === 'Pending Technical Verification', 'Autofills solarEligibilityStatus');
  assert(salesAutofill.serviceDetailsPdfId === 'pdf_test_01', 'Stores serviceDetailsPdfId link');

  // ---------------------------------------------------------------------------
  // TEST 6: Technical Survey Autofill (Strictly Non-Invention of Physical Specs)
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 6: Technical Survey Autofill & Non-Invention Rule ---');
  const surveyAutofill = buildTechnicalSurveyAutofill(data, mockPdfRecord, conflictLead.siteSurveyChecklist);

  assert(surveyAutofill.consumerNo === '031260043500', 'Prefills electrical consumerNo in Technical Survey');
  assert(surveyAutofill.existingEbName === 'R.PRABHAKARAN RADHIKA PRABHAKARAN', 'Prefills existingEbName');
  assert(surveyAutofill.sanctionedLoad === '4 KW', 'Prefills sanctionedLoad');
  assert(surveyAutofill.existingEbPhase === '3 Phase', 'Prefills existingEbPhase');
  assert(surveyAutofill.tariffCode === 'LA1A / DOMESTIC', 'Prefills tariffCode');
  assert(surveyAutofill.circle === '430-North', 'Prefills circle');

  // Verify Physical Site Survey fields are NOT invented
  assert(surveyAutofill.typeOfRoof === undefined, 'Does NOT invent typeOfRoof');
  assert(surveyAutofill.roofCondition === undefined, 'Does NOT invent roofCondition');
  assert(surveyAutofill.buildingHeight === undefined, 'Does NOT invent buildingHeight');
  assert(surveyAutofill.structureMaterialType === undefined, 'Does NOT invent structureMaterialType');
  assert(surveyAutofill.shadowFreeAreaTotalSqFt === undefined, 'Does NOT invent shadowFreeArea measurements');
  assert(surveyAutofill.distanceInverterToAcdb === undefined, 'Does NOT invent cable distances');

  // ---------------------------------------------------------------------------
  // TEST 7: Workflow Invariant – Mandatory Sales Order Completion Lock
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 7: Workflow Invariant – Technical Transfer Lock ---');
  // Attempt to assign technical team when Sales Order Form is only autofilled but NOT saved
  const autofilledUnsavedLead: Lead = {
    ...testLead,
    serviceDetailsPdf: mockPdfRecord,
    salesOrderForm: {
      ...(testLead.salesOrderForm || {} as any),
      ...salesAutofill,
      savedAt: undefined, // NOT saved
      submittedAt: undefined,
    },
    salesOrderFormStatus: 'DRAFT', // DRAFT status, not COMPLETED
  };

  let transferBlocked = false;
  try {
    await crmService.transferLeadToTechnical(
      autofilledUnsavedLead.id,
      'usr_tech_01',
      'Technical Engineer Kumar',
      'Site survey scheduling',
      testUser
    );
  } catch (err: any) {
    transferBlocked = true;
    console.log(`     Transfer blocked as expected: "${err.message}"`);
  }
  assert(transferBlocked === true, 'Technical assignment is strictly locked when Sales Order Form is not COMPLETED/saved');

  // ---------------------------------------------------------------------------
  // TEST 8: Save Sales Order Form & Unlock Technical Survey
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 8: Save Sales Order Form & Technical Survey Completion ---');
  const savedLead = await crmService.saveSalesOrderForm(
    testLead.id,
    {
      ...salesAutofill,
      solarPlantCapacity: '4 kWp', // required field
    },
    'COMPLETED',
    testUser
  );

  assert(savedLead.salesOrderFormStatus === 'COMPLETED', 'Sales Order Form successfully saved as COMPLETED');
  assert(Boolean(savedLead.salesOrderForm?.savedAt), 'Form has savedAt timestamp');

  // Now technical transfer should succeed!
  const transferredLead = await crmService.transferLeadToTechnical(
    savedLead.id,
    'usr_tech_01',
    'Technical Engineer Kumar',
    'Customer service PDF verified. Proceed with roof survey.',
    testUser
  );
  assert(Boolean(transferredLead.technicalEngineerId === 'usr_tech_01'), 'Technical assignment succeeds after Sales Order Form is COMPLETED');

  // Save Technical Survey with physical site survey observations
  const savedSurveyLead = await crmService.saveSiteSurveyChecklist(
    transferredLead.id,
    {
      ...surveyAutofill,
      typeOfRoof: 'RCC Flat Roof',
      roofCondition: 'Excellent concrete slab',
      buildingHeight: '18 Feet (G+1)',
      proposedPlantCapacity: '4 kWp',
    },
    'COMPLETED',
    { uid: 'usr_tech_01', name: 'Technical Engineer Kumar' }
  );
  assert(savedSurveyLead.siteSurveyFormStatus === 'COMPLETED', 'Technical Survey successfully completed and saved');
  assert(savedSurveyLead.siteSurveyChecklist?.typeOfRoof === 'RCC Flat Roof', 'Physical survey roof observations recorded by engineer');

  // ---------------------------------------------------------------------------
  // TEST 9: Unreadable & Corrupted PDF Error Handling
  // ---------------------------------------------------------------------------
  console.log('\n--- TEST GROUP 9: Invalid & Unreadable PDF Handling ---');
  const corruptedBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34, 0x0a, 0x25, 0xff, 0xff]);
  const corruptRes = await extractElectricityServiceDetailsFromPdf(corruptedBytes, 'corrupt.pdf', testLead);
  assert(corruptRes.success === false && corruptRes.status === 'ERROR', 'Handles corrupted/empty PDF without crashing');
  assert(Boolean(corruptRes.errorMessage), `Returns helpful error message: "${corruptRes.errorMessage}"`);

  // Non-EB Scanned Image PDF
  const fakeScannedBytes = new Uint8Array(5000);
  const pdfHeader = Buffer.from('%PDF-1.4\n1 0 obj\n<< /Type /XObject /Subtype /Image /Width 500 /Height 500 /Filter /DCTDecode >>\nstream\n');
  pdfHeader.copy(fakeScannedBytes, 0);
  const fakeScannedRes = await extractElectricityServiceDetailsFromPdf(fakeScannedBytes, 'random_photo.pdf', testLead);
  assert(fakeScannedRes.success === false && fakeScannedRes.status === 'ERROR', 'Rejects unreadable/non-EB scanned PDF without claiming success');

  // ---------------------------------------------------------------------------
  // SUMMARY
  // ---------------------------------------------------------------------------
  console.log('\n========================================================================');
  console.log(`TEST RESULTS: ${passCount} PASSED, ${failCount} FAILED`);
  console.log('========================================================================');

  if (failCount > 0) {
    process.exit(1);
  } else {
    console.log('🎉 ALL 21 TEST REQUIREMENTS & ADDITIONAL CONSUMPTION METRICS PASSED 100%!\n');
  }
}

runTests().catch(err => {
  console.error('Fatal test runner error:', err);
  process.exit(1);
});
