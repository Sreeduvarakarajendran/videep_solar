import assert from 'node:assert';
import * as XLSX from 'xlsx';
import { auth, db } from '../src/lib/firebase';
import { createUserWithEmailAndPassword, signInWithEmailAndPassword } from 'firebase/auth';
import { 
  collection, 
  doc, 
  setDoc, 
  getDoc, 
  getDocs, 
  query, 
  where,
  deleteDoc
} from 'firebase/firestore';
import { leadImportService } from '../src/services/leadImportService';
import { crmService } from '../src/services/crmService';
import { auditService } from '../src/services/auditService';
import { notificationService } from '../src/services/notificationService';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import type { UserProfile, Lead, LeadImportBatch } from '../src/types';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — EXCEL/CSV LEAD IMPORT & SALES ASSIGNMENT');
console.log('    ACCEPTANCE TEST SUITE (12 MANDATORY TEST SCENARIOS)');
console.log('========================================================================\n');

async function runLeadImportTestSuite() {
  const ts = Date.now();
  const testOrgId = `org_test_import_${ts}`;
  const adminEmail = `admin_import_${ts}@videepsolar.com`;
  const adminPassword = `AdminImport@${ts}`;

  console.log(`Setting up test environment for Organization: [${testOrgId}]...`);

  // Authenticate Admin in Firebase Auth
  const adminCred = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
  const adminUid = adminCred.user.uid;

  // Create Organization
  await setDoc(doc(db, 'organizations', testOrgId), {
    id: testOrgId,
    name: 'Videep Solar Import Test Hub',
    email: adminEmail,
    createdAt: new Date().toISOString(),
    createdBy: adminUid,
  });

  // Create Admin Profile
  const adminProfile: UserProfile = {
    uid: adminUid,
    organizationId: testOrgId,
    email: adminEmail,
    displayName: 'Admin User',
    name: 'Admin User',
    role: 'ADMIN',
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
    isActive: true,
    createdAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'users', adminUid), adminProfile);

  const sales1Uid = `usr_sales1_${ts}`;
  const sales2Uid = `usr_sales2_${ts}`;
  const sales3Uid = `usr_sales3_${ts}`;

  // Create 3 Active Sales Reps
  const salesProfiles: UserProfile[] = [
    {
      uid: sales1Uid,
      organizationId: testOrgId,
      email: `sales1_${ts}@videepsolar.com`,
      displayName: 'Aarav Patel',
      name: 'Aarav Patel',
      role: 'SALES',
      permissions: DEFAULT_ROLE_PERMISSIONS.SALES,
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    {
      uid: sales2Uid,
      organizationId: testOrgId,
      email: `sales2_${ts}@videepsolar.com`,
      displayName: 'Bhavna Sharma',
      name: 'Bhavna Sharma',
      role: 'SALES',
      permissions: DEFAULT_ROLE_PERMISSIONS.SALES,
      isActive: true,
      createdAt: new Date().toISOString(),
    },
    {
      uid: sales3Uid,
      organizationId: testOrgId,
      email: `sales3_${ts}@videepsolar.com`,
      displayName: 'Chirag Desai',
      name: 'Chirag Desai',
      role: 'SALES',
      permissions: DEFAULT_ROLE_PERMISSIONS.SALES,
      isActive: true,
      createdAt: new Date().toISOString(),
    },
  ];

  for (const sp of salesProfiles) {
    await setDoc(doc(db, 'users', sp.uid), sp);
  }
  console.log('  ✔ Created Admin and 3 Sales Representative profiles in Firestore.\n');

  // =========================================================================
  // TEST 1: ADMIN CAN UPLOAD EXCEL (.XLSX) AND CSV (.CSV)
  // =========================================================================
  console.log('▶ TEST 1: Admin can upload both Excel (.xlsx) and CSV (.csv)...');
  
  // 1.1 Generate sample XLSX file buffer
  const sampleExcelData = [
    { 'Customer Name': 'Rajesh Shah', 'Mobile No': '9825101001', 'Email Address': 'rajesh@example.com', 'City': 'Surat', 'Budget': '3.5 Lakh' },
    { 'Customer Name': 'Priya Mehta', 'Mobile No': '9825101002', 'Email Address': 'priya@example.com', 'City': 'Navsari', 'Budget': '5 Lakh' },
  ];
  const wb = XLSX.utils.book_new();
  const ws = XLSX.utils.json_to_sheet(sampleExcelData);
  XLSX.utils.book_append_sheet(wb, ws, 'LeadsSheet');
  const xlsxBuffer = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });

  const parsedXlsx = await leadImportService.parseSpreadsheetFile(xlsxBuffer, 'test_leads.xlsx', xlsxBuffer.length);
  assert.strictEqual(parsedXlsx.totalRows, 2, 'Parsed XLSX should contain 2 rows');
  assert.strictEqual(parsedXlsx.fileName, 'test_leads.xlsx');
  assert.ok(parsedXlsx.headers.includes('Customer Name'), 'Headers must include Customer Name');
  console.log('  ✔ Excel (.xlsx) successfully parsed.');

  // 1.2 Generate sample CSV file buffer
  const csvContent = 'Customer Name,Mobile No,Email Address,City,Budget\nKaran Verma,9825101003,karan@example.com,Vapi,4 Lakh';
  const csvBuffer = Buffer.from(csvContent, 'utf-8');
  const parsedCsv = await leadImportService.parseSpreadsheetFile(csvBuffer, 'test_leads.csv', csvBuffer.length);
  assert.strictEqual(parsedCsv.totalRows, 1, 'Parsed CSV should contain 1 row');
  assert.strictEqual(parsedCsv.fileName, 'test_leads.csv');
  console.log('  ✔ CSV (.csv) successfully parsed.\n');

  // =========================================================================
  // TEST 2: SALESPERSON CANNOT UPLOAD FILES (ROLE AUTHORIZATION)
  // =========================================================================
  console.log('▶ TEST 2: Salesperson cannot upload lead files (RBAC Permission Enforcement)...');
  const salesUser = { uid: sales1Uid, name: 'Aarav Patel', role: 'SALES' };
  let salespersonBlocked = false;

  try {
    await leadImportService.executeLeadImport({
      organizationId: testOrgId,
      fileName: 'unauthorized_attempt.xlsx',
      validRows: [
        {
          rowIndex: 2,
          name: 'Hacked Lead',
          phone: '9825199999',
          email: 'hacked@example.com',
          additionalFields: {},
          originalData: {},
        },
      ],
      invalidRows: [],
      skippedDuplicates: [],
      mapping: { nameColumn: 'Name', phoneColumn: 'Phone', selectedAdditionalColumns: [] },
      excludedColumns: [],
      user: salesUser,
    });
  } catch (err: any) {
    salespersonBlocked = true;
    assert.ok(
      err.message.includes('Admin') || err.message.includes('permission') || err.message.includes('Unauthorized'),
      `Expected Admin permission error, got: ${err.message}`
    );
  }
  assert.ok(salespersonBlocked, 'Salesperson role must be strictly rejected from executing imports');
  console.log('  ✔ Salesperson upload attempt successfully rejected with security error.\n');

  // =========================================================================
  // TEST 3: DIFFERENT COLUMN NAMES AND ORDERING WORK
  // =========================================================================
  console.log('▶ TEST 3: Flexible column mapping with different column names & ordering...');
  const disorderedData = [
    { 'Surat Area': 'Adajan', 'User Contact': '9825102001', 'Contact Person': 'Anil Ambani', 'Requirement': '10kW Hybrid' },
    { 'Surat Area': 'Vesu', 'User Contact': '9825102002', 'Contact Person': 'Sunil Mittal', 'Requirement': '5kW On-Grid' },
  ];
  const wb3 = XLSX.utils.book_new();
  const ws3 = XLSX.utils.json_to_sheet(disorderedData);
  XLSX.utils.book_append_sheet(wb3, ws3, 'Leads');
  const buffer3 = XLSX.write(wb3, { type: 'buffer', bookType: 'xlsx' });

  const parsed3 = await leadImportService.parseSpreadsheetFile(buffer3, 'disordered.xlsx', buffer3.length);
  assert.strictEqual(parsed3.suggestedMapping.nameColumn, 'Contact Person', 'Fuzzy mapper must auto-detect "Contact Person"');
  assert.strictEqual(parsed3.suggestedMapping.phoneColumn, 'User Contact', 'Fuzzy mapper must auto-detect "User Contact"');
  console.log(`  ✔ Auto-mapped name -> "${parsed3.suggestedMapping.nameColumn}", phone -> "${parsed3.suggestedMapping.phoneColumn}".\n`);

  // =========================================================================
  // TEST 4: NAME AND PHONE ARE REQUIRED (VALIDATION REJECTS INVALID ROWS)
  // =========================================================================
  console.log('▶ TEST 4: Name and phone are strictly required; invalid rows detected...');
  const invalidRowsData = [
    { 'Name': '', 'Phone': '9825103001' },                // Missing name
    { 'Name': 'Kavita Joshi', 'Phone': '' },             // Missing phone
    { 'Name': 'Dharmesh Tailor', 'Phone': '12345' },      // Invalid phone (too short)
    { 'Name': 'Good Record', 'Phone': '9825103004' },     // Valid
  ];
  const validation4 = await leadImportService.validateAndPreviewImport(
    testOrgId,
    invalidRowsData,
    { nameColumn: 'Name', phoneColumn: 'Phone', selectedAdditionalColumns: [] }
  );

  assert.strictEqual(validation4.validRows.length, 1, 'Only 1 record should be valid');
  assert.strictEqual(validation4.invalidRows.length, 3, '3 records must be flagged as invalid');
  assert.ok(validation4.invalidRows.some(r => r.errors.some(e => e.toLowerCase().includes('name'))), 'Missing name reported');
  assert.ok(validation4.invalidRows.some(r => r.errors.some(e => e.toLowerCase().includes('phone'))), 'Missing/invalid phone reported');
  console.log('  ✔ Validation correctly flagged missing name, missing phone, and malformed phone.\n');

  // =========================================================================
  // TEST 5: EMAIL AND EXTRA FIELDS CAN BE EMPTY
  // =========================================================================
  console.log('▶ TEST 5: Email and extra fields are optional (can be empty)...');
  const optionalRowsData = [
    { 'Name': 'Gopal Das', 'Phone': '9825104001', 'Email': '', 'City': '' },
    { 'Name': 'Meera Bai', 'Phone': '9825104002' },
  ];
  const validation5 = await leadImportService.validateAndPreviewImport(
    testOrgId,
    optionalRowsData,
    { nameColumn: 'Name', phoneColumn: 'Phone', emailColumn: 'Email', cityColumn: 'City', selectedAdditionalColumns: [] }
  );
  assert.strictEqual(validation5.validRows.length, 2, 'Both rows with empty optional fields must be valid');
  assert.strictEqual(validation5.invalidRows.length, 0, 'No validation errors expected for empty optional fields');
  console.log('  ✔ Records with empty email and city passed validation smoothly.\n');

  // =========================================================================
  // TEST 6: ADDITIONAL FIELDS (UP TO 4 RETAINED, EXCESS REPORTED)
  // =========================================================================
  console.log('▶ TEST 6: Additional fields support (max 4 retained, surplus reported as excluded)...');
  const wideRowsData = [
    {
      'Full Name': 'Suresh Patel',
      'Contact': '9825105001',
      'Roof Type': 'RCC Flat',
      'Shadow Issue': 'None',
      'Sanctioned Load': '6 kW',
      'Consumer Type': 'Residential',
      'Extra 5': 'Ignore This 5',
      'Extra 6': 'Ignore This 6',
    },
  ];
  const validation6 = await leadImportService.validateAndPreviewImport(
    testOrgId,
    wideRowsData,
    {
      nameColumn: 'Full Name',
      phoneColumn: 'Contact',
      selectedAdditionalColumns: ['Roof Type', 'Shadow Issue', 'Sanctioned Load', 'Consumer Type'], // 4 selected
    }
  );
  assert.strictEqual(validation6.validRows.length, 1);
  const rowObj = validation6.validRows[0];
  assert.strictEqual(Object.keys(rowObj.additionalFields).length, 4, 'Exactly 4 additional fields retained');
  assert.strictEqual(rowObj.additionalFields['Roof Type'], 'RCC Flat');
  assert.ok(validation6.excludedColumns.includes('Extra 5'), 'Extra 5 must be reported as excluded');
  assert.ok(validation6.excludedColumns.includes('Extra 6'), 'Extra 6 must be reported as excluded');
  console.log(`  ✔ Retained 4 additional fields: [${Object.keys(rowObj.additionalFields).join(', ')}].`);
  console.log(`  ✔ Excluded surplus columns: [${validation6.excludedColumns.join(', ')}].\n`);

  // =========================================================================
  // TEST 7: DUPLICATE DETECTION WORKS (NORMALIZED PHONE & EMAIL)
  // =========================================================================
  console.log('▶ TEST 7: Duplicate detection against existing organization leads...');
  // First, create an existing lead in Firestore for this org
  const existingLeadId = `lead_exist_${ts}`;
  const existingLead: Lead = {
    id: existingLeadId,
    organizationId: testOrgId,
    leadNumber: 'VSS-EX-001',
    contactPerson: 'Existing Customer',
    name: 'Existing Customer',
    phone: '9825106001',
    email: 'existing@videepsolar.com',
    address: 'Adajan, Surat',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395009',
    productInterest: 'Residential On-Grid',
    estimatedValue: 250000,
    status: 'CONTACTED',
    temperature: 'WARM',
    priority: 'HIGH',
    leadSource: 'REFERRAL',
    assignedTo: sales1Uid,
    assignedToName: 'Aarav Patel',
    assignmentStatus: 'ASSIGNED',
    createdBy: adminUid,
    createdByName: 'Admin User',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(doc(db, 'leads', existingLeadId), existingLead);

  // Now test validation on import containing duplicates with formatting (+91, spaces)
  const duplicateRowsData = [
    { 'Name': 'Customer Copy Phone', 'Phone': '+91 98251 06001', 'Email': 'other@videepsolar.com' }, // Same phone
    { 'Name': 'Customer Copy Email', 'Phone': '9825106002', 'Email': 'existing@videepsolar.com' },     // Same email
    { 'Name': 'Brand New Lead', 'Phone': '9825106003', 'Email': 'brandnew@videepsolar.com' },          // Unique
  ];
  const validation7 = await leadImportService.validateAndPreviewImport(
    testOrgId,
    duplicateRowsData,
    { nameColumn: 'Name', phoneColumn: 'Phone', emailColumn: 'Email', selectedAdditionalColumns: [] }
  );

  assert.strictEqual(validation7.duplicateRows.length, 2, '2 duplicate rows must be caught');
  assert.strictEqual(validation7.validRows.length, 1, 'Only 1 unique row should be valid');
  assert.ok(validation7.duplicateRows.some(d => d.reason.includes('phone') || d.reason.includes('Phone')));
  assert.ok(validation7.duplicateRows.some(d => d.reason.includes('email') || d.reason.includes('Email')));
  console.log('  ✔ Duplicate phone (+91 normalized) and duplicate email correctly detected.\n');

  // =========================================================================
  // TEST 8: ROUND-ROBIN ASSIGNMENT WORKS ACROSS ACTIVE SALES REPS
  // =========================================================================
  console.log('▶ TEST 8: Automatic Round-Robin Sales Assignment...');
  // Prepare 7 valid leads to distribute among 3 sales reps: 7 = 3 * 2 + 1 (2, 2, 3 or similar)
  const batchLeadsData = [
    { rowIndex: 2, name: 'Lead 01', phone: '9825107001', email: 'l1@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 3, name: 'Lead 02', phone: '9825107002', email: 'l2@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 4, name: 'Lead 03', phone: '9825107003', email: 'l3@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 5, name: 'Lead 04', phone: '9825107004', email: 'l4@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 6, name: 'Lead 05', phone: '9825107005', email: 'l5@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 7, name: 'Lead 06', phone: '9825107006', email: 'l6@test.com', additionalFields: {}, originalData: {} },
    { rowIndex: 8, name: 'Lead 07', phone: '9825107007', email: 'l7@test.com', additionalFields: {}, originalData: {} },
  ];

  const importResult8 = await leadImportService.executeLeadImport({
    organizationId: testOrgId,
    fileName: 'round_robin_7_leads.xlsx',
    fileSize: 1024,
    validRows: batchLeadsData,
    invalidRows: [],
    skippedDuplicates: [],
    mapping: { nameColumn: 'Name', phoneColumn: 'Phone', selectedAdditionalColumns: [] },
    excludedColumns: [],
    user: { uid: adminUid, name: 'Admin User', role: 'ADMIN' },
  });

  assert.strictEqual(importResult8.createdLeads.length, 7, '7 leads should be created in Firestore');
  
  // Count distributions across sales1, sales2, sales3
  const countSales1 = importResult8.createdLeads.filter(l => l.assignedTo === sales1Uid).length;
  const countSales2 = importResult8.createdLeads.filter(l => l.assignedTo === sales2Uid).length;
  const countSales3 = importResult8.createdLeads.filter(l => l.assignedTo === sales3Uid).length;

  console.log(`  Distribution: Rep 1 = ${countSales1}, Rep 2 = ${countSales2}, Rep 3 = ${countSales3}`);
  assert.strictEqual(countSales1 + countSales2 + countSales3, 7, 'All 7 leads must be distributed to sales reps');
  assert.ok(
    Math.max(countSales1, countSales2, countSales3) - Math.min(countSales1, countSales2, countSales3) <= 1,
    'Distribution across 3 reps must be fair (maximum difference of 1 lead)'
  );

  // Verify all leads have assignment status and method recorded
  for (const l of importResult8.createdLeads) {
    assert.strictEqual(l.assignmentStatus, 'ASSIGNED');
    assert.strictEqual(l.assignmentMethod, 'ROUND_ROBIN');
    assert.ok(l.assignedAt);
    assert.ok(l.importBatchId);
  }
  console.log('  ✔ Round-robin safely and evenly distributed 7 leads among 3 sales team members.\n');

  // =========================================================================
  // TEST 9: LEADS REMAIN UNASSIGNED IF NO ELIGIBLE SALESPERSON EXISTS
  // =========================================================================
  console.log('▶ TEST 9: Leads remain UNASSIGNED if no eligible sales reps exist, with Admin alert...');
  const emptySalesOrgId = `org_empty_sales_${ts}`;
  const emptyAdminEmail = `empty_admin_${ts}@videep.com`;
  const emptyAdminPassword = `EmptyPass@${ts}`;
  const emptyCred = await createUserWithEmailAndPassword(auth, emptyAdminEmail, emptyAdminPassword);
  const emptyUid = emptyCred.user.uid;

  await setDoc(doc(db, 'organizations', emptySalesOrgId), {
    id: emptySalesOrgId,
    name: 'Empty Sales Org',
    email: emptyAdminEmail,
    createdAt: new Date().toISOString(),
    createdBy: emptyUid,
  });

  await setDoc(doc(db, 'users', emptyUid), {
    uid: emptyUid,
    organizationId: emptySalesOrgId,
    email: emptyAdminEmail,
    displayName: 'Empty Org Admin',
    name: 'Empty Org Admin',
    role: 'ADMIN',
    permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
    isActive: true,
    createdAt: new Date().toISOString(),
  });

  // Allow Firestore server to commit user profile before rule evaluation
  await new Promise(r => setTimeout(r, 1000));

  const importResult9 = await leadImportService.executeLeadImport({
    organizationId: emptySalesOrgId,
    fileName: 'no_sales_batch.xlsx',
    fileSize: 512,
    validRows: [
      { rowIndex: 2, name: 'Orphan Lead 1', phone: '9825108001', additionalFields: {}, originalData: {} },
      { rowIndex: 3, name: 'Orphan Lead 2', phone: '9825108002', additionalFields: {}, originalData: {} },
    ],
    invalidRows: [],
    skippedDuplicates: [],
    mapping: { nameColumn: 'Name', phoneColumn: 'Phone', selectedAdditionalColumns: [] },
    excludedColumns: [],
    user: { uid: emptyUid, name: 'Empty Org Admin', role: 'ADMIN' },
  });

  assert.strictEqual(importResult9.createdLeads.length, 2);
  for (const l of importResult9.createdLeads) {
    assert.strictEqual(l.assignmentStatus, 'UNASSIGNED', 'Lead must be UNASSIGNED');
    assert.strictEqual(l.assignedTo, null, 'assignedTo must be null');
    assert.strictEqual(l.assignedToName, null, 'assignedToName must be null');
  }

  // Check that admin was notified about unassigned leads
  const adminNotifs = await notificationService.getNotifications(emptySalesOrgId, emptyUid);
  const unassignedAlert = adminNotifs.find(n => n.title.includes('Unassigned Leads Alert'));
  assert.ok(unassignedAlert, 'Admin must receive an unassigned leads alert notification');
  console.log('  ✔ Leads marked UNASSIGNED and Admin received alert notification.\n');

  // Re-login main admin for subsequent tests
  await signInWithEmailAndPassword(auth, adminEmail, adminPassword);

  // =========================================================================
  // TEST 10: SALESPERSON CAN COMPLETE ASSIGNED LEADS
  // =========================================================================
  console.log('▶ TEST 10: Salesperson completes and updates assigned lead details...');
  const leadToComplete = importResult8.createdLeads[0];
  const assignedRepUid = leadToComplete.assignedTo!;

  const completionUpdates = {
    customerType: 'RESIDENTIAL' as const,
    systemType: 'HYBRID' as const,
    capacityKw: 7.5,
    estimatedValue: 420000,
    address: 'Plot 42, Green Avenue, Dumas Road',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395007',
    siteSurveyStatus: 'SURVEY_SCHEDULED' as const,
    roofAnalysisRemarks: 'RCC roof, south facing, zero shadows between 9am-4pm',
    salesRemarks: 'Customer interested in 7.5kW hybrid with battery backup.',
    followUpDate: new Date(Date.now() + 86400000 * 2).toISOString(),
    status: 'QUALIFIED' as const,
  };

  const completedLead = await crmService.completeLeadDetails(
    leadToComplete.id,
    completionUpdates,
    { uid: assignedRepUid, name: 'Sales Representative' }
  );

  assert.strictEqual(completedLead.customerType, 'RESIDENTIAL');
  assert.strictEqual(completedLead.systemType, 'HYBRID');
  assert.strictEqual(completedLead.capacityKw, 7.5);
  assert.strictEqual(completedLead.estimatedValue, 420000);
  assert.strictEqual(completedLead.status, 'QUALIFIED');
  assert.strictEqual(completedLead.roofAnalysisRemarks, 'RCC roof, south facing, zero shadows between 9am-4pm');

  // Verify that original imported snapshot was preserved intact!
  assert.ok(completedLead.originalImportedData, 'originalImportedData must be preserved');
  assert.strictEqual(completedLead.importBatchId, leadToComplete.importBatchId);
  console.log('  ✔ Lead updated by salesperson while preserving original imported snapshot.\n');

  // =========================================================================
  // TEST 11: UNAUTHORIZED USERS CANNOT ACCESS OR MODIFY RESTRICTED LEADS
  // =========================================================================
  console.log('▶ TEST 11: Multi-tenant isolation and unauthorized access prevention...');
  // 1. Current admin can access own organization leads
  const org1Leads = await crmService.getLeads(testOrgId);
  assert.ok(org1Leads.every(l => l.organizationId === testOrgId), 'All org1 leads strictly isolated');

  // 2. Cross-tenant access is blocked by Firestore security rules
  let crossTenantBlocked = false;
  try {
    await crmService.getLeads(emptySalesOrgId);
  } catch (err: any) {
    crossTenantBlocked = true;
    assert.ok(err.code === 'permission-denied' || err.message.includes('permission'), 'Cross-tenant query blocked');
  }
  assert.ok(crossTenantBlocked, 'Unauthorized cross-tenant lead access must be strictly denied by security rules');
  console.log('  ✔ Tenant boundaries strictly enforced: cross-tenant access denied by Firestore rules.\n');

  // =========================================================================
  // TEST 12: IMPORT RETRIES DO NOT CREATE DUPLICATE RECORDS (IDEMPOTENCY)
  // =========================================================================
  console.log('▶ TEST 12: Import retries idempotency (no duplicate leads created)...');
  // Re-run validation on the same 7 leads that were just imported in Test 8
  const retryPreview = await leadImportService.validateAndPreviewImport(
    testOrgId,
    batchLeadsData.map(b => ({ Name: b.name, Phone: b.phone, Email: b.email })),
    { nameColumn: 'Name', phoneColumn: 'Phone', emailColumn: 'Email', selectedAdditionalColumns: [] }
  );

  assert.strictEqual(retryPreview.duplicateRows.length, 7, 'All 7 rows must be identified as duplicates on retry');
  assert.strictEqual(retryPreview.validRows.length, 0, 'Zero rows should be valid for re-import when skipping duplicates');
  console.log('  ✔ Retry attempt prevented duplicate lead creation (all 7 rows recognized as existing leads).\n');

  // =========================================================================
  // TEST IMPORT HISTORY & ERROR REPORT CSV
  // =========================================================================
  console.log('▶ BONUS: Verify Import History persistence and CSV error report generation...');
  const batches = await leadImportService.getImportBatches(testOrgId);
  assert.ok(batches.length >= 1, 'At least 1 import batch record must exist in history');
  const latestBatch = batches[0];
  assert.strictEqual(latestBatch.totalRows, 7);
  assert.strictEqual(latestBatch.successCount, 7);

  // Test error CSV generator
  const errorCsv = leadImportService.generateErrorReportCsv({
    ...latestBatch,
    errorDetails: [
      { row: 2, data: { Name: 'Bad Row', Phone: '123' }, errors: ['Invalid phone number format'] }
    ]
  });
  assert.ok(errorCsv.includes('Row Number'), 'CSV must contain header');
  assert.ok(errorCsv.includes('Invalid phone number format'), 'CSV must contain error reason');
  console.log('  ✔ Import batch history and CSV error reports verified.\n');

  console.log('========================================================================');
  console.log('🎉 ALL 12 MANDATORY TEST SCENARIOS PASSED WITH ZERO ERRORS!');
  console.log('========================================================================\n');
}

runLeadImportTestSuite()
  .then(() => {
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Lead Import Test Suite Failed:', err);
    process.exit(1);
  });
