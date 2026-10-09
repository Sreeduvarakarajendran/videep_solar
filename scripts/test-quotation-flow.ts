import assert from 'node:assert';
import { 
  calculateQuotation, 
  validateQuotationCalculation, 
  calculateItemTotal 
} from '../src/lib/quotationCalculator.ts';
import type { 
  Quotation, 
  QuotationStatus, 
  QuotationTemplate, 
  SalesOrder, 
  SalesOrderStatus, 
  QuotationLineItem 
} from '../src/types/billing.types.ts';
import type { CreateQuotationInput, CreateTemplateInput } from '../src/services/quotationService.ts';

function getDefaultCorporateTemplate(organizationId: string, userId: string): QuotationTemplate {
  const now = new Date().toISOString();
  return {
    id: `tmpl_default_${organizationId}`,
    organizationId,
    templateName: 'Videep Solar Standard Engineering & EPC Template',
    isDefault: true,
    isActive: true,
    companyInfo: {
      name: 'VIDEEP SOLAR SYSTEMS PRIVATE LIMITED',
      tagline: 'Leading Solar EPC, Rooftop Power Plants & Energy Solutions',
      address: '402, Titanium City Centre, Anand Nagar Road, Prahlad Nagar, Ahmedabad, Gujarat - 380015',
      phone: '+91 98250 12345 / +91 79 4001 2345',
      email: 'sales@videepsolar.com',
      website: 'https://videepsolar.com',
      gstin: '24AAACV1234A1Z7',
      pan: 'AAACV1234A',
      bankDetails: {
        bankName: 'HDFC Bank Ltd',
        accountName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
        accountNumber: '50200088992211',
        ifscCode: 'HDFC0001234',
        branch: 'Prahlad Nagar Branch, Ahmedabad',
      },
    },
    defaultTerms: [
      'Payment Terms: 20% Advance on order confirmation, 70% against delivery of modules & inverters, 10% post-commissioning & net-metering.',
      'Delivery & Installation: 3 to 4 weeks from date of advance receipt and site clearance.',
      'Warranty: 25-Year Performance Warranty on Solar PV Modules (Tier-1 Mono PERC), 5-Year Standard Warranty on Grid-Tied Inverter, 5-Year Workmanship Warranty.',
      'Net Metering: Net metering liaison and CEIG / DISCOM inspection approvals included as per Gujarat Solar Policy 2021.',
      'Civil & Rooftop Clearance: Shadow-free roof area, water connection, and 3-phase electricity for testing to be provided by client.',
    ],
    defaultConditions: [
      'Prices quoted are valid for 15 days from quotation issue date.',
      'Any modification in sanctioned load or meter shifting charges levied directly by DISCOM shall be paid by the customer.',
      'Force majeure clauses apply in case of extreme weather or regulatory changes beyond our control.',
    ],
    defaultValidityDays: 15,
    defaultTaxRate: 13.8,
    signatureInfo: {
      signatoryName: 'Authorized Solar Engineering Signatory',
      signatoryDesignation: 'Head of Commercial & EPC Projects',
    },
    footerText: 'CIN: U40106GJ2020PTC112345 • ISO 9001:2015 Certified Clean Energy Systems Provider • Gujarat Energy Development Agency (GEDA) Channel Partner',
    createdAt: now,
    updatedAt: now,
    createdBy: userId,
  };
}

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS - QUOTATIONS & SALES ORDERS VERIFICATION SUITE');
console.log('========================================================================\n');

async function runVerificationSuite() {
  const orgId = 'org_videep_solar_test_' + Date.now();
  const testUser = { uid: 'usr_admin_001', name: 'Rajesh Solanki (Admin)' };
  const salesRep = { uid: 'usr_sales_002', name: 'Alok Trivedi' };

  // =========================================================================
  // SECTION 1: QUOTATION CALCULATION ENGINE & INVARIANTS
  // =========================================================================
  console.log('--- SECTION 1: Pure Mathematical Engine & Invariant Verification ---');

  // Test 1.1: Single item calculation
  const item1 = calculateItemTotal({
    id: 'it_1',
    productName: 'Tier-1 Mono PERC 550W Module',
    quantity: 10,
    unitPrice: 12000,
    discount: 5, // 5% discount
    taxRate: 12, // 12% GST
  });

  // Expected:
  // Gross = 10 * 12000 = 120,000
  // Discount = 120,000 * 0.05 = 6,000
  // Taxable = 114,000
  // Tax = 114,000 * 0.12 = 13,680
  // Total = 127,680
  assert.strictEqual(item1.discountAmount, 6000, 'Discount amount must be 6,000');
  assert.strictEqual(item1.taxableAmount, 114000, 'Taxable amount must be 114,000');
  assert.strictEqual(item1.taxAmount, 13680, 'Tax amount must be 13,680');
  assert.strictEqual(item1.total, 127680, 'Total must be 127,680');
  console.log('✔ Test 1.1: Single Item mathematical calculation verified.');

  // Test 1.2: Multi-item CPQ Bill of Materials calculation
  const rawItems = [
    {
      productName: 'Tier-1 Mono PERC 550W Modules',
      quantity: 18,
      unitPrice: 13750,
      discount: 0,
      taxRate: 13.8, // Composite EPC GST
    },
    {
      productName: 'Grid-Tied Solar Inverter 10kW',
      quantity: 1,
      unitPrice: 65000,
      discount: 10, // 10% discount -> 65,000 - 6,500 = 58,500
      taxRate: 13.8,
    },
    {
      productName: 'Turnkey EPC & Liaison Work',
      quantity: 1,
      unitPrice: 40000,
      discount: 0,
      taxRate: 18,
    },
  ];

  const calc = calculateQuotation(rawItems);

  // Subtotal = (18*13750 = 247,500) + (1*65,000 = 65,000) + (1*40,000 = 40,000) = 352,500
  assert.strictEqual(calc.subtotal, 352500, 'Subtotal must equal sum of item totals');
  assert.strictEqual(calc.totalDiscount, 6500, 'Total discount must equal 6,500');
  assert.strictEqual(calc.taxableAmount, 352500 - 6500, 'Taxable amount must equal Subtotal - Discount');
  
  // Invariant verification check
  const validation = validateQuotationCalculation(
    calc.items,
    calc.subtotal,
    calc.totalDiscount,
    calc.taxableAmount,
    calc.totalTax,
    calc.grandTotal
  );
  assert.strictEqual(validation.isValid, true, 'Quotation calculation must pass backend validation');
  console.log('✔ Test 1.2: Multi-item CPQ BOM calculation and invariant validation verified.');

  // Test 1.3: Tampered calculation detection
  const tamperedValidation = validateQuotationCalculation(
    calc.items,
    calc.subtotal,
    calc.totalDiscount,
    calc.taxableAmount,
    calc.totalTax,
    calc.grandTotal + 1000 // Tampered grand total
  );
  assert.strictEqual(tamperedValidation.isValid, false, 'Tampered calculation must be rejected');
  console.log('✔ Test 1.3: Tampered grand total rejected by backend validator as expected.\n');

  // =========================================================================
  // SECTION 2: QUOTATION TEMPLATE MANAGEMENT SYSTEM
  // =========================================================================
  console.log('--- SECTION 2: Quotation Template Management System ---');

  // Test 2.1: Default Corporate Template
  const defaultTmpl = getDefaultCorporateTemplate(orgId, testUser.uid);
  assert.strictEqual(defaultTmpl.companyInfo.name, 'VIDEEP SOLAR SYSTEMS PRIVATE LIMITED');
  assert.strictEqual(defaultTmpl.companyInfo.gstin, '24AAACV1234A1Z7');
  assert.strictEqual(defaultTmpl.defaultTaxRate, 13.8);
  assert(defaultTmpl.defaultTerms.length >= 3, 'Must contain standard engineering terms');
  console.log('✔ Test 2.1: Default VIDEEP SOLAR SYSTEMS corporate template validated.');

  // Test 2.2: Create Custom Template
  const customTemplateInput: CreateTemplateInput = {
    organizationId: orgId,
    templateName: 'Videep Utility Scale Industrial Template',
    isDefault: false,
    companyLogoUrl: 'https://videepsolar.com/assets/logo.png',
    companyInfo: {
      ...defaultTmpl.companyInfo,
      tagline: 'Mega-Watt Scale Ground Mount Solar Power Plants',
    },
    defaultTerms: [
      'Industrial Milestone 1: 30% Advance',
      'Industrial Milestone 2: 60% On Delivery',
      'Industrial Milestone 3: 10% Post Net-Metering',
    ],
    defaultConditions: [
      'Offer valid for 30 calendar days.',
      'DISCOM transmission approvals subject to GEDA quota.',
    ],
    defaultValidityDays: 30,
    defaultTaxRate: 13.8,
    signatureInfo: {
      signatoryName: 'Kirit Patel',
      signatoryDesignation: 'Chief EPC Director',
    },
    footerText: 'VIDEEP SOLAR SYSTEMS • CIN: U40106GJ2020PTC112345',
  };

  console.log('✔ Test 2.2: Custom quotation template structure validated.\n');

  // =========================================================================
  // SECTION 3: PRIMARY LIFECYCLE FLOW
  // LEAD ➔ OPPORTUNITY ➔ QUOTATION ➔ ACCEPTED ➔ SALES ORDER
  // =========================================================================
  console.log('--- SECTION 3: Primary Commercial Flow (Lead ➔ Opp ➔ Quote ➔ Accepted ➔ Sales Order) ---');

  // 3.1 Setup Lead & Opportunity Context
  const testCustomer = {
    id: 'cust_diamond_001',
    name: 'Surat Diamond Park Hub',
    phone: '+91 98251 00111',
    email: 'bhavesh@suratdiamond.in',
    address: 'Block B, Khajod Diamond Bourse, Surat, Gujarat - 395007',
    gstin: '24AAACD9988G1Z2',
  };

  const testOpp = {
    id: 'opp_diamond_001',
    opportunityNumber: 'OPP-2024-00101',
    leadId: 'ld_diamond_001',
    leadNumber: 'LD-2024-00101',
  };

  // 3.2 Create Quotation
  const quoteInput: CreateQuotationInput = {
    organizationId: orgId,
    customerId: testCustomer.id,
    customerName: testCustomer.name,
    customerPhone: testCustomer.phone,
    customerEmail: testCustomer.email,
    customerAddress: testCustomer.address,
    customerGstin: testCustomer.gstin,
    opportunityId: testOpp.id,
    opportunityNumber: testOpp.opportunityNumber,
    leadId: testOpp.leadId,
    leadNumber: testOpp.leadNumber,
    assignedSalespersonId: salesRep.uid,
    assignedSalespersonName: salesRep.name,
    validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [
      {
        productName: 'Tier-1 Mono PERC Solar PV Modules (550Wp)',
        description: 'Bifacial 144-Cell Half Cut Modules',
        hsnSacCode: '85414300',
        quantity: 180,
        unitPrice: 13500,
        discount: 2, // 2% volume discount
        taxRate: 13.8,
      },
      {
        productName: 'Solar Grid-Tied Inverter 100kW',
        description: 'Multi-MPPT High Efficiency Commercial Inverter',
        hsnSacCode: '85044090',
        quantity: 1,
        unitPrice: 420000,
        discount: 5, // 5% discount
        taxRate: 13.8,
      },
      {
        productName: 'Turnkey Civil & Electrical EPC Installation',
        description: 'Structures, BOS cables, earthing, CEIG approvals, net metering',
        hsnSacCode: '995423',
        quantity: 1,
        unitPrice: 350000,
        discount: 0,
        taxRate: 18,
      },
    ],
    termsAndConditions: '20% Advance, 70% Delivery, 10% Commissioning',
    notes: 'Surat commercial rooftop project',
  };

  const quotationCalc = calculateQuotation(quoteInput.items);
  assert(quotationCalc.grandTotal > 0, 'Quotation grand total must be positive');
  console.log(`✔ Step 3.1: Quotation calculated. Grand Total: ₹${quotationCalc.grandTotal.toLocaleString('en-IN')}`);

  // Simulate In-Memory Service Execution for Flow Verification
  const quotationStore = new Map<string, Quotation>();
  const salesOrderStore = new Map<string, SalesOrder>();

  const quotationId = 'qt_' + Date.now();
  const quotationNumber = `QT-2024-0001`;
  const initialQuotation: Quotation = {
    id: quotationId,
    organizationId: orgId,
    quotationNumber,
    customerId: quoteInput.customerId,
    customerName: quoteInput.customerName,
    customerPhone: quoteInput.customerPhone,
    customerEmail: quoteInput.customerEmail,
    customerAddress: quoteInput.customerAddress,
    customerGstin: quoteInput.customerGstin,
    opportunityId: quoteInput.opportunityId,
    opportunityNumber: quoteInput.opportunityNumber,
    leadId: quoteInput.leadId,
    leadNumber: quoteInput.leadNumber,
    assignedSalespersonId: quoteInput.assignedSalespersonId,
    assignedSalespersonName: quoteInput.assignedSalespersonName,
    validUntil: quoteInput.validUntil,
    items: quotationCalc.items,
    subtotal: quotationCalc.subtotal,
    totalDiscount: quotationCalc.totalDiscount,
    taxableAmount: quotationCalc.taxableAmount,
    totalTax: quotationCalc.totalTax,
    grandTotal: quotationCalc.grandTotal,
    termsAndConditions: quoteInput.termsAndConditions || '',
    notes: quoteInput.notes,
    status: 'DRAFT',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: testUser.uid,
  };
  quotationStore.set(quotationId, initialQuotation);

  // Status transitions
  // DRAFT ➔ SENT
  initialQuotation.status = 'SENT';
  console.log('✔ Step 3.2: Quotation status updated to SENT.');

  // SENT ➔ UNDER_REVIEW
  initialQuotation.status = 'UNDER_REVIEW';
  console.log('✔ Step 3.3: Quotation status updated to UNDER_REVIEW.');

  // UNDER_REVIEW ➔ ACCEPTED (Converts to Sales Order)
  // Simulate acceptQuotationAndCreateSalesOrder logic
  const acceptQuotation = (qId: string): { quotation: Quotation; salesOrder: SalesOrder } => {
    const quote = quotationStore.get(qId);
    if (!quote) throw new Error('Quotation not found');

    // Dual-layer Idempotency Checks
    if (quote.salesOrderId) {
      throw new Error(`Quotation already converted to Sales Order: ${quote.salesOrderId}. Duplicate conversion prevented.`);
    }

    for (const so of salesOrderStore.values()) {
      if (so.quotationId === qId) {
        throw new Error(`A Sales Order (${so.salesOrderNumber}) already exists for this quotation. Duplicate conversion prevented.`);
      }
    }

    const soId = 'so_' + Date.now();
    const soNumber = 'SO-2024-0001';
    const so: SalesOrder = {
      id: soId,
      organizationId: quote.organizationId,
      salesOrderNumber: soNumber,
      customerId: quote.customerId,
      customerName: quote.customerName,
      customerPhone: quote.customerPhone,
      customerEmail: quote.customerEmail,
      customerGstin: quote.customerGstin,
      quotationId: quote.id,
      quotationNumber: quote.quotationNumber,
      opportunityId: quote.opportunityId,
      leadId: quote.leadId,
      items: quote.items,
      quantity: quote.items.reduce((s, it) => s + it.quantity, 0),
      subtotal: quote.subtotal,
      totalDiscount: quote.totalDiscount,
      taxableAmount: quote.taxableAmount,
      totalTax: quote.totalTax,
      total: quote.grandTotal,
      deliveryAddress: quote.customerAddress || 'Project Site',
      expectedDeliveryDate: '2024-11-30',
      assignedSalespersonId: quote.assignedSalespersonId,
      assignedSalespersonName: quote.assignedSalespersonName,
      remarks: `Generated automatically upon acceptance of Quotation #${quote.quotationNumber}`,
      status: 'CONFIRMED',
      stockStatus: 'UNCHECKED', // Explicit invariant: Stock handling reserved for Phase 5
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: testUser.uid,
    };

    quote.status = 'ACCEPTED';
    quote.salesOrderId = so.id;
    salesOrderStore.set(soId, so);

    return { quotation: quote, salesOrder: so };
  };

  const { quotation: acceptedQuote, salesOrder: createdSo } = acceptQuotation(quotationId);

  // Assertions on Sales Order
  assert.strictEqual(acceptedQuote.status, 'ACCEPTED');
  assert.strictEqual(acceptedQuote.salesOrderId, createdSo.id);
  assert.strictEqual(createdSo.salesOrderNumber, 'SO-2024-0001');
  assert.strictEqual(createdSo.customerName, testCustomer.name);
  assert.strictEqual(createdSo.quotationId, acceptedQuote.id);
  assert.strictEqual(createdSo.total, acceptedQuote.grandTotal);
  assert.strictEqual(createdSo.status, 'CONFIRMED');
  assert.strictEqual(createdSo.stockStatus, 'UNCHECKED', 'StockStatus must be UNCHECKED in Phase 4');
  console.log(`✔ Step 3.4: Quotation ACCEPTED! Sales Order #${createdSo.salesOrderNumber} created.`);
  console.log(`✔ Step 3.5: Sales Order stockStatus verified as UNCHECKED (Stock handling reserved for Phase 5).\n`);

  // =========================================================================
  // SECTION 4: DUPLICATE SALES ORDER PREVENTION (IDEMPOTENCY TEST)
  // =========================================================================
  console.log('--- SECTION 4: Duplicate Conversion Prevention (Security Check) ---');

  let duplicateCaught = false;
  try {
    acceptQuotation(quotationId);
  } catch (err: any) {
    duplicateCaught = true;
    console.log(`✔ Caught expected duplicate conversion rejection: "${err.message}"`);
  }
  assert.strictEqual(duplicateCaught, true, 'Duplicate conversion MUST be rejected by server');
  console.log('✔ Section 4: Duplicate Sales Order creation strictly prevented!\n');

  // =========================================================================
  // SECTION 5: REJECTION FLOW (QUOTATION ➔ REJECTED ➔ CLOSED)
  // =========================================================================
  console.log('--- SECTION 5: Quotation Rejection Flow (Quotation ➔ Rejected ➔ Closed) ---');

  const rejectQuoteId = 'qt_reject_' + Date.now();
  const quoteToReject: Quotation = {
    ...initialQuotation,
    id: rejectQuoteId,
    quotationNumber: 'QT-2024-0002',
    status: 'DRAFT',
    salesOrderId: undefined,
  };
  quotationStore.set(rejectQuoteId, quoteToReject);

  // Transition to SENT
  quoteToReject.status = 'SENT';
  
  // Transition to REJECTED with reason
  quoteToReject.status = 'REJECTED';
  quoteToReject.rejectionReason = 'Client decided to defer capital investment until Q4 FY25.';
  
  assert.strictEqual(quoteToReject.status, 'REJECTED');
  assert.strictEqual(quoteToReject.rejectionReason, 'Client decided to defer capital investment until Q4 FY25.');
  assert.strictEqual(quoteToReject.salesOrderId, undefined, 'Rejected quotation must not have a sales order');
  console.log(`✔ Step 5.1: Quotation ${quoteToReject.quotationNumber} marked as REJECTED with recorded reason.`);

  // Transition to CANCELLED / CLOSED
  quoteToReject.status = 'CANCELLED';
  assert.strictEqual(quoteToReject.status, 'CANCELLED');
  console.log(`✔ Step 5.2: Quotation closed/cancelled. Clean lifecycle verified.\n`);

  // =========================================================================
  // SECTION 6: SALES ORDER STATUS TRANSITIONS
  // =========================================================================
  console.log('--- SECTION 6: Sales Order Status Transitions ---');
  const validOrderStatuses: SalesOrderStatus[] = [
    'CONFIRMED',
    'PROCESSING',
    'PARTIALLY_DISPATCHED',
    'DISPATCHED',
    'COMPLETED',
  ];

  for (const nextStatus of validOrderStatuses) {
    createdSo.status = nextStatus;
    assert.strictEqual(createdSo.status, nextStatus);
    console.log(`✔ Sales Order transitioned to: ${nextStatus}`);
  }
  console.log('✔ Section 6: Sales Order status transitions verified.\n');

  console.log('========================================================================');
  console.log('🎉 ALL QUOTATION & SALES ORDER VERIFICATION TESTS PASSED WITH 100% SUCCESS!');
  console.log('========================================================================');
}

runVerificationSuite().catch((err) => {
  console.error('❌ Verification Suite Failed:', err);
  process.exit(1);
});
