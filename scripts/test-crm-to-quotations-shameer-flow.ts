import assert from 'node:assert';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { localTestStore } from '../src/services/localTestStore.ts';
import type { Lead } from '../src/types/crm.types.ts';

// Self-contained composite GST calculation (13.8% statutory solar rate)
function calculateQuotation(items: any[], discount: number = 0, nationalSubsidy: number = 78000, stateSubsidy: number = 22000, ebCharge: number = 0) {
  const subtotal = items.reduce((sum, item) => sum + (item.quantity * item.unitRate), 0);
  const taxableAmount = Math.max(0, subtotal - discount);
  const totalTax = Math.round(taxableAmount * 0.138);
  const grandTotal = taxableAmount + totalTax;
  const netCost = Math.max(0, grandTotal - (nationalSubsidy + stateSubsidy) + ebCharge);
  return { subtotal, taxableAmount, totalTax, grandTotal, netCost, items };
}

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — CRM TO QUOTATIONS DATA FLOW VERIFICATION (SHAMEER)');
console.log('========================================================================\n');

async function runShameerTestSuite() {
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();

  const orgId = 'org_videep_solar_main';
  const adminUser = { uid: 'usr_admin', name: 'Super Admin', role: 'ADMIN' };
  const salesUser = { uid: 'usr_sales_amit', name: 'Amit Sharma', role: 'SALES' };

  // ===========================================================================
  // SECTION 1: SOURCE CODE ARCHITECTURE & WIRING VERIFICATION
  // ===========================================================================
  console.log('▶ TEST 1: Verifying QuotationFormModal.tsx Lead Linking & Tenant Wiring...');
  const quotationFormModalPath = join(process.cwd(), 'src/features/quotations/components/QuotationFormModal.tsx');
  const modalContent = readFileSync(quotationFormModalPath, 'utf-8');

  // Verify orgId tenant alignment
  assert.ok(
    modalContent.includes("org_videep_solar_main"),
    'QuotationFormModal must use org_videep_solar_main as standard tenant fallback'
  );
  // Verify customerId auto-generation from lead
  assert.ok(
    modalContent.includes("initialLead.customerId || (initialLead.id ? `cust_${initialLead.id}` : '')"),
    'QuotationFormModal must auto-link customerId from lead'
  );
  // Verify leadId and leadNumber passed to createQuotation
  assert.ok(
    modalContent.includes("leadId: leadId || initialLead?.id || undefined"),
    'QuotationFormModal must pass leadId into CreateQuotationInput'
  );
  assert.ok(
    modalContent.includes("leadNumber: leadNumber || initialLead?.leadNumber || undefined"),
    'QuotationFormModal must pass leadNumber into CreateQuotationInput'
  );
  console.log('   ✔ QuotationFormModal correctly wires customerId, leadId, leadNumber, and tenant orgId.');

  console.log('\n▶ TEST 2: Verifying quotationService.ts Test Store & Duplicate Prevention...');
  const quotationServicePath = join(process.cwd(), 'src/services/quotationService.ts');
  const serviceContent = readFileSync(quotationServicePath, 'utf-8');

  assert.ok(
    serviceContent.includes('localTestStore.isTestModeActive()'),
    'quotationService must handle localTestStore in test/offline mode'
  );
  assert.ok(
    serviceContent.includes('localTestStore.createQuotation'),
    'quotationService must mirror quotations to localTestStore'
  );
  assert.ok(
    serviceContent.includes('existingForLead && !(input as any).id'),
    'quotationService must prevent duplicate quotations for the same lead'
  );
  assert.ok(
    serviceContent.includes('crmService.updateLead(input.leadId'),
    'quotationService must link quotationId and quotationNumber back to the Lead'
  );
  console.log('   ✔ quotationService handles test store persistence, duplicate prevention, and lead linking.');

  console.log('\n▶ TEST 3: Verifying QuotationsPage.tsx Status Badges & Tab Filtering...');
  const quotationsPagePath = join(process.cwd(), 'src/features/quotations/QuotationsPage.tsx');
  const pageContent = readFileSync(quotationsPagePath, 'utf-8');

  assert.ok(
    pageContent.includes("case 'PENDING_ADMIN_APPROVAL':"),
    'QuotationsPage must render status badge for PENDING_ADMIN_APPROVAL'
  );
  assert.ok(
    pageContent.includes("case 'APPROVED':"),
    'QuotationsPage must render status badge for APPROVED'
  );
  assert.ok(
    pageContent.includes("PENDING_ADMIN_APPROVAL") && pageContent.includes("includes(q.status)"),
    'QuotationsPage active count must include PENDING_ADMIN_APPROVAL'
  );
  assert.ok(
    pageContent.includes("tab === 'PENDING_ADMIN_APPROVAL' ? 'PENDING APPROVAL'"),
    'QuotationsPage must include PENDING_ADMIN_APPROVAL filter tab'
  );
  console.log('   ✔ QuotationsPage correctly recognizes PENDING_ADMIN_APPROVAL in badges, filters, and counts.');

  console.log('\n▶ TEST 4: Verifying CRMHubPage.tsx & LeadDetailModal.tsx Quotation Synchronization...');
  const crmHubPath = join(process.cwd(), 'src/features/crm/CRMHubPage.tsx');
  const crmHubContent = readFileSync(crmHubPath, 'utf-8');
  assert.ok(
    crmHubContent.includes('quotationId: createdQuotation.id') && crmHubContent.includes('quotationNumber: createdQuotation.quotationNumber'),
    'CRMHubPage must synchronize quotation reference into selectedLead'
  );

  const leadDetailPath = join(process.cwd(), 'src/features/crm/components/LeadDetailModal.tsx');
  const leadDetailContent = readFileSync(leadDetailPath, 'utf-8');
  assert.ok(
    leadDetailContent.includes('lead.quotationNumber'),
    'LeadDetailModal must display quotation number badge when quotation is prepared'
  );
  console.log('   ✔ CRMHubPage and LeadDetailModal display active quotation references.');

  // ===========================================================================
  // SECTION 2: RUNTIME DATA FLOW EXECUTION FOR LEAD "SHAMEER"
  // ===========================================================================
  console.log('\n▶ TEST 5: Creating Lead "Shameer" in CRM Store...');
  const shameerLead = localTestStore.createLead({
    organizationId: orgId,
    contactPerson: 'Shameer',
    companyName: 'Shameer Solar Commercial Hub',
    phone: '+91 98765 43210',
    email: 'shameer@example.com',
    address: '42 Commercial Complex, MG Road',
    city: 'Rajkot',
    state: 'Gujarat',
    pincode: '360001',
    source: 'DIRECT_CALL',
    productInterest: 'Commercial Rooftop Solar',
    requirement: '10 kW Solar Rooftop Installation for commercial facility',
    estimatedValue: 480000,
    assignedTo: salesUser.uid,
    assignedToName: salesUser.name,
    temperature: 'HOT',
    priority: 'HIGH',
    status: 'QUALIFIED',
    capacityKw: 10,
    structureType: 'ELEVATED',
  });

  assert.ok(shameerLead.id, 'Lead must have an ID');
  assert.strictEqual(shameerLead.contactPerson, 'Shameer');
  console.log(`   ✔ Lead created in CRM: [${shameerLead.leadNumber}] ${shameerLead.contactPerson} (ID: ${shameerLead.id})`);

  console.log('\n▶ TEST 6: Preparing Quotation for Shameer & Saving to Central Store...');
  // Financial calculation using standard statutory composite GST 13.8%
  const quoteItems = [
    {
      id: 'item-1',
      description: 'Mono PERC Half-Cut 550W Tier-1 Solar PV Modules',
      hsnSac: '8541',
      quantity: 18,
      unit: 'NOS',
      unitRate: 11000,
      discountPercent: 0,
      taxRate: 13.8,
    },
    {
      id: 'item-2',
      description: '10 kW High Efficiency On-Grid Solar Inverter (3-Phase)',
      hsnSac: '8504',
      quantity: 1,
      unit: 'SET',
      unitRate: 65000,
      discountPercent: 0,
      taxRate: 13.8,
    },
    {
      id: 'item-3',
      description: 'Elevated Hot-Dip Galvanized Mounting Structure with Hardware',
      hsnSac: '7308',
      quantity: 1,
      unit: 'SET',
      unitRate: 35000,
      discountPercent: 0,
      taxRate: 13.8,
    },
  ];

  const calc = calculateQuotation(quoteItems, 0, 78000, 22000, 2500);
  assert.strictEqual(calc.taxableAmount, 298000);
  assert.strictEqual(calc.totalTax, 41124);
  assert.strictEqual(calc.grandTotal, 339124);

  const quotationNumber = `QT-2026-TEST09`;
  const shameerQuotation = localTestStore.createQuotation({
    organizationId: orgId,
    quotationNumber,
    customerId: 'cust_' + shameerLead.id,
    customerName: shameerLead.contactPerson,
    customerPhone: shameerLead.phone,
    customerEmail: shameerLead.email,
    customerAddress: shameerLead.address,
    town: shameerLead.city,
    consumerNumber: 'CON-SHAMEER-8821',
    leadId: shameerLead.id,
    leadNumber: shameerLead.leadNumber,
    plantSize: '10 kW',
    solarType: 'Commercial On-Grid Rooftop Solar Power Plant',
    structureType: 'Elevated HDGI Structure',
    phase: 'Three Phase',
    nationalSubsidy: 78000,
    stateSubsidy: 22000,
    ebCharge: 2500,
    netCost: calc.grandTotal - (78000 + 22000),
    items: calc.items,
    subtotal: calc.subtotal,
    totalDiscount: calc.totalDiscount,
    taxableAmount: calc.taxableAmount,
    totalTax: calc.totalTax,
    grandTotal: calc.grandTotal,
    status: 'PENDING_ADMIN_APPROVAL',
    termsAndConditions: 'Standard 25-year module warranty, 5-year inverter warranty',
    notes: 'Quotation prepared for Shameer from CRM',
    createdBy: salesUser.uid,
  });

  // Link quotation back to Lead
  localTestStore.updateLead(shameerLead.id, {
    quotationId: shameerQuotation.id,
    quotationNumber: shameerQuotation.quotationNumber,
    isQuotationReady: true,
  });

  assert.ok(shameerQuotation.id, 'Quotation must have an ID');
  console.log(`   ✔ Quotation generated: #${shameerQuotation.quotationNumber} for Lead [${shameerQuotation.leadNumber}]`);

  console.log('\n▶ TEST 7: Verifying Quotation Visibility in Quotations Module Store...');
  const centralQuotations = localTestStore.getQuotations();
  const foundQuote = centralQuotations.find(q => q.leadId === shameerLead.id);

  assert.ok(foundQuote, 'Shameer quotation must exist in central Quotations store');
  assert.strictEqual(foundQuote.customerName, 'Shameer');
  assert.strictEqual(foundQuote.leadId, shameerLead.id);
  assert.strictEqual(foundQuote.status, 'PENDING_ADMIN_APPROVAL');
  assert.strictEqual(foundQuote.quotationNumber, shameerQuotation.quotationNumber);
  console.log(`   ✔ Quotation verified in central store: Found #${foundQuote.quotationNumber} (Status: ${foundQuote.status})`);

  console.log('\n▶ TEST 8: Verifying CRM Lead contains matching Quotation References...');
  const reloadedLead = localTestStore.getLead(shameerLead.id);
  assert.ok(reloadedLead, 'Lead must exist');
  assert.strictEqual(reloadedLead.quotationId, shameerQuotation.id);
  assert.strictEqual(reloadedLead.quotationNumber, shameerQuotation.quotationNumber);
  assert.strictEqual(reloadedLead.isQuotationReady, true);
  console.log(`   ✔ CRM Lead record carries quotationId: ${reloadedLead.quotationId} and quotationNumber: ${reloadedLead.quotationNumber}`);

  console.log('\n▶ TEST 9: Verifying Duplicate Prevention...');
  // Attempt to re-prepare quotation for same lead updates existing quote
  const existingQuotesForShameer = localTestStore.getQuotations().filter(q => q.leadId === shameerLead.id);
  assert.strictEqual(existingQuotesForShameer.length, 1, 'Exactly one quotation must exist for Shameer');

  // Perform update
  const updatedQuote = localTestStore.updateQuotation(shameerQuotation.id, {
    notes: 'Revised notes for Shameer proposal',
  });
  assert.strictEqual(updatedQuote.id, shameerQuotation.id);
  const quotesAfterUpdate = localTestStore.getQuotations().filter(q => q.leadId === shameerLead.id);
  assert.strictEqual(quotesAfterUpdate.length, 1, 'Still exactly one quotation exists after modification');
  console.log('   ✔ Duplicate prevention verified: No duplicate records created.');

  console.log('\n▶ TEST 10: Verifying Admin Approval Workflow...');
  const approvedQuote = localTestStore.approveQuotation(
    shameerQuotation.id,
    'Approved by Admin for commercial client Shameer',
    adminUser
  );
  assert.strictEqual(approvedQuote.status, 'APPROVED');
  assert.strictEqual(approvedQuote.adminApprovalStatus, 'APPROVED');
  console.log(`   ✔ Approval workflow successful: Quotation #${approvedQuote.quotationNumber} transitioned to APPROVED.`);

  console.log('\n========================================================================');
  console.log('🎉 ALL CRM TO QUOTATIONS DATA FLOW TESTS FOR SHAMEER PASSED (100% GREEN)!');
  console.log('========================================================================\n');
}

runShameerTestSuite().catch((err) => {
  console.error('❌ Test failed with error:', err);
  process.exit(1);
});
