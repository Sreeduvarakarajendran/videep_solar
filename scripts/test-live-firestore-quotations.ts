import assert from 'node:assert';
import { auth, db } from '../src/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc, 
  collection, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { quotationService, CreateQuotationInput, CreateTemplateInput } from '../src/services/quotationService';
import { crmService } from '../src/services/crmService';
import { calculateQuotation, validateQuotationCalculation } from '../src/lib/quotationCalculator';
import type { Quotation, QuotationTemplate, SalesOrder, UserProfile } from '../src/types';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — REAL FIRESTORE END-TO-END VERIFICATION SUITE');
console.log('========================================================================\n');

async function runLiveFirestoreTests() {
  const timestamp = Date.now();
  const testEmail = `automation_tester_${timestamp}@videepsolar.com`;
  const testPassword = `VideepTestPass@${timestamp}`;
  const orgId = `org_videep_main_${timestamp}`;

  console.log('--- Step 0: Real Firebase Authentication Setup ---');
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Created and authenticated live Firebase test user: ${userCred.user.email} (UID: ${userCred.user.uid})`);
  } catch (err: any) {
    console.log(`User creation error: ${err.message}. Trying sign-in...`);
    userCred = await signInWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Signed in as ${userCred.user.email}`);
  }

  const currentUser = {
    uid: userCred.user.uid,
    name: 'Automation Engineer (Admin)',
  };

  // Seed organization & user profile document to satisfy RBAC in firestore.rules
  console.log('\n--- Step 0.1: Provisioning Tenant & Admin Profile in Real Firestore ---');
  const orgDocRef = doc(db, 'organizations', orgId);
  await setDoc(orgDocRef, {
    id: orgId,
    name: 'Videep Solar Systems Pvt Ltd',
    legalName: 'Videep Solar Systems Private Limited',
    gstin: '24AAACV1234A1Z7',
    pan: 'AAACV1234A',
    email: testEmail,
    phone: '+91 98250 12345',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: currentUser.uid,
  });

  const userDocRef = doc(db, 'users', currentUser.uid);
  const userProfile: UserProfile = {
    uid: currentUser.uid,
    id: currentUser.uid,
    organizationId: orgId,
    name: currentUser.name,
    displayName: currentUser.name,
    email: testEmail,
    phone: '+91 98250 12345',
    phoneNumber: '+91 98250 12345',
    roleId: 'role_admin',
    role: 'ADMIN',
    active: true,
    status: 'ACTIVE',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  await setDoc(userDocRef, userProfile);
  console.log(`✔ User profile & organization written to Firestore at /users/${currentUser.uid} and /organizations/${orgId}`);

  // =========================================================================
  // 1. QUOTATION TEMPLATES IN REAL FIRESTORE
  // =========================================================================
  console.log('\n========================================================================');
  console.log('1. QUOTATION TEMPLATES IN REAL FIRESTORE');
  console.log('========================================================================');

  // 1.1 Create Template
  console.log('Creating quotation template in Firestore...');
  const templateInput: CreateTemplateInput = {
    organizationId: orgId,
    templateName: 'Videep Solar Commercial EPC Standard Template',
    isDefault: true,
    companyLogoUrl: 'https://videepsolar.com/assets/logo.png',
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
      '20% Advance on order confirmation',
      '70% against delivery of modules & inverters',
      '10% post-commissioning & net-metering synchronization',
    ],
    defaultConditions: [
      'Quotation prices are valid for 15 days from issue date.',
      'DISCOM net metering sanction & meter fees included as per Gujarat Solar Policy.',
    ],
    defaultValidityDays: 15,
    defaultTaxRate: 13.8, // Indian solar EPC composite GST
    signatureInfo: {
      signatoryName: 'Authorized Solar Engineering Signatory',
      signatoryDesignation: 'Head of Commercial EPC Projects',
    },
    footerText: 'CIN: U40106GJ2020PTC112345 • ISO 9001:2015 Certified Clean Energy Systems Provider',
  };

  const createdTemplate = await quotationService.createTemplate(templateInput, currentUser);
  assert(createdTemplate.id, 'Template ID must be generated');
  assert.strictEqual(createdTemplate.isDefault, true);
  console.log(`✔ Template created in Firestore with ID: ${createdTemplate.id}`);

  // 1.2 Read Templates back from Firestore
  const fetchedTemplates = await quotationService.getTemplates(orgId);
  assert(fetchedTemplates.length >= 1, 'Should find at least 1 template');
  const foundTemplate = fetchedTemplates.find(t => t.id === createdTemplate.id);
  assert(foundTemplate, 'Created template must exist in Firestore query');
  assert.strictEqual(foundTemplate.companyInfo.gstin, '24AAACV1234A1Z7');
  console.log(`✔ Retrieved ${fetchedTemplates.length} template(s) from Firestore. Branding validated.`);

  // 1.3 Edit Template in Firestore
  console.log('Editing template in Firestore...');
  await quotationService.updateTemplate(
    createdTemplate.id,
    { templateName: 'Videep Solar Commercial EPC Premium Template (Updated)' },
    orgId
  );
  const updatedTmpl = (await quotationService.getTemplates(orgId)).find(t => t.id === createdTemplate.id);
  assert.strictEqual(updatedTmpl?.templateName, 'Videep Solar Commercial EPC Premium Template (Updated)');
  console.log('✔ Template edit verified in Firestore.');

  // 1.4 Toggle Active/Deactivate in Firestore
  await quotationService.toggleTemplateStatus(createdTemplate.id, false);
  let checkedTmpl = (await quotationService.getTemplates(orgId)).find(t => t.id === createdTemplate.id);
  assert.strictEqual(checkedTmpl?.isActive, false, 'Template should be deactivated');
  await quotationService.toggleTemplateStatus(createdTemplate.id, true);
  checkedTmpl = (await quotationService.getTemplates(orgId)).find(t => t.id === createdTemplate.id);
  assert.strictEqual(checkedTmpl?.isActive, true, 'Template should be active again');
  console.log('✔ Template activate / deactivate toggle verified in Firestore.');

  // =========================================================================
  // 2. LEAD ➔ OPPORTUNITY ➔ QUOTATION IN REAL FIRESTORE
  // =========================================================================
  console.log('\n========================================================================');
  console.log('2. LEAD ➔ OPPORTUNITY ➔ QUOTATION IN REAL FIRESTORE');
  console.log('========================================================================');

  // 2.1 Create Lead in Firestore
  console.log('Creating Lead in Firestore...');
  const lead = await crmService.createLead({
    organizationId: orgId,
    companyName: 'Surat Diamond Park Hub',
    contactPerson: 'Bhavesh Shah',
    phone: '+91 98251 00111',
    altPhone: '+91 98251 00222',
    email: 'bhavesh@suratdiamond.in',
    address: 'Block B, Khajod Diamond Bourse, Surat',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395007',
    source: 'Govt Subsidy Portal',
    productInterest: '100kW Commercial Solar Power Plant',
    requirement: '100kW On-Grid Rooftop Solar Plant with DGVCL 3-Phase Net Metering',
    estimatedValue: 4200000,
    temperature: 'HOT',
    priority: 'HIGH',
    assignedTo: currentUser.uid,
    assignedToName: currentUser.name,
    remarks: 'Surat industrial diamond factory terrace survey completed',
  }, currentUser);
  assert(lead.id, 'Lead must have Firestore ID');
  console.log(`✔ Lead created in Firestore: ${lead.leadNumber} (${lead.companyName})`);

  // 2.2 Qualify and Convert Lead ➔ Customer & Opportunity in Firestore
  const conversionResult = await crmService.convertLeadToOpportunityAndCustomer(lead, currentUser);
  const customer = conversionResult.customer;
  const opportunity = conversionResult.opportunity;
  assert(customer.id, 'Customer must be created in Firestore');
  assert(opportunity.id, 'Opportunity must be created in Firestore');
  console.log(`✔ Customer created: ${customer.customerNumber} (${customer.companyName})`);
  console.log(`✔ Opportunity created: ${opportunity.opportunityNumber} (Value: ₹${opportunity.estimatedValue.toLocaleString('en-IN')})`);

  // 2.3 Create CPQ Quotation with Calculations in Firestore
  console.log('\nCreating CPQ Quotation in real Firestore...');
  const quotationInput: CreateQuotationInput = {
    organizationId: orgId,
    templateId: createdTemplate.id,
    customerId: customer.id,
    customerName: customer.companyName || customer.name,
    customerPhone: customer.phone,
    customerEmail: customer.email,
    customerAddress: customer.billingAddress ? `${customer.billingAddress.street}, ${customer.billingAddress.city}, ${customer.billingAddress.state} - ${customer.billingAddress.pincode}` : 'Surat Site',
    customerGstin: customer.gstin || '24AAACD9988G1Z2',
    opportunityId: opportunity.id,
    opportunityNumber: opportunity.opportunityNumber,
    leadId: lead.id,
    leadNumber: lead.leadNumber,
    assignedSalespersonId: currentUser.uid,
    assignedSalespersonName: currentUser.name,
    validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    items: [
      {
        productName: 'Tier-1 Mono PERC Solar PV Modules (550Wp)',
        description: 'Bifacial Half-Cut 144-Cell Tier-1 Solar PV Modules with 25-Year Performance Warranty',
        hsnSacCode: '85414300',
        quantity: 180,
        unitPrice: 13500,
        discount: 2, // 2% volume discount
        taxRate: 13.8, // Composite EPC GST
      },
      {
        productName: 'Grid-Tied Commercial Solar Inverter (100kW)',
        description: 'Multi-MPPT High Efficiency Commercial Solar Inverter with Wi-Fi Remote Monitoring',
        hsnSacCode: '85044090',
        quantity: 1,
        unitPrice: 420000,
        discount: 5, // 5% discount
        taxRate: 13.8,
      },
      {
        productName: 'Turnkey Civil & Electrical EPC Installation Works',
        description: 'HDG Structures, BOS AC/DC cables, Chemical Earthing, CEIG Liaison & Net-Metering',
        hsnSacCode: '995423',
        quantity: 1,
        unitPrice: 350000,
        discount: 0,
        taxRate: 18,
      },
    ],
    termsAndConditions: '20% Advance, 70% against delivery of modules & inverters, 10% post-commissioning & net metering.',
    notes: 'Surat commercial rooftop proposal',
  };

  const createdQuotation = await quotationService.createQuotation(quotationInput, currentUser);
  assert(createdQuotation.id, 'Quotation must have Firestore ID');
  assert(createdQuotation.quotationNumber.startsWith('QT-'), 'Quotation number must have QT- prefix');
  assert.strictEqual(createdQuotation.status, 'DRAFT');

  console.log(`✔ Quotation created in Firestore: ${createdQuotation.quotationNumber}`);
  console.log(`  Subtotal: ₹${createdQuotation.subtotal.toLocaleString('en-IN')}`);
  console.log(`  Discount: ₹${createdQuotation.totalDiscount.toLocaleString('en-IN')}`);
  console.log(`  Taxable:  ₹${createdQuotation.taxableAmount.toLocaleString('en-IN')}`);
  console.log(`  GST Tax:  ₹${createdQuotation.totalTax.toLocaleString('en-IN')}`);
  console.log(`  Grand Total: ₹${createdQuotation.grandTotal.toLocaleString('en-IN')}`);

  // Verify Mathematical Invariant against the calculation engine
  const mathCheck = validateQuotationCalculation(
    createdQuotation.items,
    createdQuotation.subtotal,
    createdQuotation.totalDiscount,
    createdQuotation.taxableAmount,
    createdQuotation.totalTax,
    createdQuotation.grandTotal
  );
  assert.strictEqual(mathCheck.isValid, true, 'Quotation calculation must pass backend mathematical validation');
  console.log('✔ Mathematical calculation invariant verified on real Firestore document.');

  // =========================================================================
  // 3. QUOTATION STATUS LIFECYCLE IN REAL FIRESTORE
  // =========================================================================
  console.log('\n========================================================================');
  console.log('3. QUOTATION STATUS LIFECYCLE IN REAL FIRESTORE');
  console.log('========================================================================');

  // 3.1 DRAFT ➔ SENT
  console.log('Transitioning Quotation to SENT in Firestore...');
  const sentRes = await quotationService.updateQuotationStatus(createdQuotation.id, 'SENT', currentUser);
  assert.strictEqual(sentRes.quotation.status, 'SENT');
  console.log('✔ Status updated: DRAFT ➔ SENT');

  // 3.2 SENT ➔ UNDER_REVIEW
  console.log('Transitioning Quotation to UNDER_REVIEW in Firestore...');
  const reviewRes = await quotationService.updateQuotationStatus(createdQuotation.id, 'UNDER_REVIEW', currentUser);
  assert.strictEqual(reviewRes.quotation.status, 'UNDER_REVIEW');
  console.log('✔ Status updated: SENT ➔ UNDER_REVIEW');

  // =========================================================================
  // 4. ACCEPT QUOTATION ➔ SALES ORDER (IN REAL FIRESTORE)
  // =========================================================================
  console.log('\n========================================================================');
  console.log('4. ACCEPT QUOTATION ➔ SALES ORDER CREATION (IN REAL FIRESTORE)');
  console.log('========================================================================');

  console.log('Accepting Quotation and creating Sales Order in Firestore...');
  const acceptResult = await quotationService.updateQuotationStatus(createdQuotation.id, 'ACCEPTED', currentUser);
  const acceptedQuotation = acceptResult.quotation;
  const createdSalesOrder = acceptResult.salesOrder;

  assert(createdSalesOrder, 'Sales order must be returned upon acceptance');
  assert(createdSalesOrder.id, 'Sales order must have Firestore ID');
  assert(createdSalesOrder.salesOrderNumber.startsWith('SO-'), 'Sales Order must have SO- prefix');
  assert.strictEqual(acceptedQuotation.status, 'ACCEPTED');
  assert.strictEqual(acceptedQuotation.salesOrderId, createdSalesOrder.id, 'Quotation must point to Sales Order ID');
  assert.strictEqual(createdSalesOrder.quotationId, acceptedQuotation.id, 'Sales Order must point to Quotation ID');
  assert.strictEqual(createdSalesOrder.quotationNumber, acceptedQuotation.quotationNumber);
  assert.strictEqual(createdSalesOrder.total, acceptedQuotation.grandTotal);
  assert.strictEqual(createdSalesOrder.customerName, acceptedQuotation.customerName);
  assert.strictEqual(createdSalesOrder.status, 'CONFIRMED');

  // IMPORTANT: Verify Stock Invariant for Phase 4
  assert.strictEqual(createdSalesOrder.stockStatus, 'UNCHECKED', 'Stock handling must be UNCHECKED in Phase 4');
  console.log(`✔ Quotation #${acceptedQuotation.quotationNumber} ACCEPTED!`);
  console.log(`✔ Sales Order #${createdSalesOrder.salesOrderNumber} generated in Firestore!`);
  console.log(`  Customer: ${createdSalesOrder.customerName}`);
  console.log(`  Total: ₹${createdSalesOrder.total.toLocaleString('en-IN')}`);
  console.log(`  Delivery Site: ${createdSalesOrder.deliveryAddress}`);
  console.log(`  Exp. Delivery: ${createdSalesOrder.expectedDeliveryDate}`);
  console.log(`  Status: ${createdSalesOrder.status}`);
  console.log(`  Stock Status: ${createdSalesOrder.stockStatus} (Confirmed: Stock deduction is deferred to Phase 5)`);

  // Fetch Sales Orders from Firestore to verify persistence
  const allOrders = await quotationService.getSalesOrders(orgId);
  const orderInDb = allOrders.find(so => so.id === createdSalesOrder.id);
  assert(orderInDb, 'Sales Order must be retrieved from Firestore query');
  assert.strictEqual(orderInDb.salesOrderNumber, createdSalesOrder.salesOrderNumber);
  console.log(`✔ Retrieved Sales Order #${orderInDb.salesOrderNumber} directly from Firestore query.`);

  // =========================================================================
  // 5. DUPLICATE CONVERSION PREVENTION TEST (REAL FIRESTORE)
  // =========================================================================
  console.log('\n========================================================================');
  console.log('5. DUPLICATE CONVERSION PREVENTION IN REAL FIRESTORE');
  console.log('========================================================================');

  console.log('Attempting duplicate conversion of already-accepted quotation...');
  let duplicateCaught = false;
  try {
    await quotationService.acceptQuotationAndCreateSalesOrder(createdQuotation.id, currentUser);
  } catch (err: any) {
    duplicateCaught = true;
    console.log(`✔ Server correctly blocked duplicate conversion: "${err.message}"`);
  }
  assert.strictEqual(duplicateCaught, true, 'Backend MUST reject duplicate conversion attempt!');
  console.log('✔ Duplicate Sales Order prevention verified on real Firestore database.');

  // =========================================================================
  // 6. QUOTATION REJECTION FLOW (QUOTATION ➔ REJECTED ➔ CLOSED)
  // =========================================================================
  console.log('\n========================================================================');
  console.log('6. QUOTATION REJECTION FLOW (QUOTATION ➔ REJECTED ➔ CLOSED)');
  console.log('========================================================================');

  // Create second quotation to test rejection flow
  console.log('Creating second quotation for rejection test in Firestore...');
  const rejectQuoteInput: CreateQuotationInput = {
    ...quotationInput,
    notes: 'Secondary quotation to test rejection flow',
  };
  const quoteToReject = await quotationService.createQuotation(rejectQuoteInput, currentUser);
  console.log(`✔ Created Quotation #${quoteToReject.quotationNumber}`);

  // Transition to SENT
  await quotationService.updateQuotationStatus(quoteToReject.id, 'SENT', currentUser);

  // Transition to REJECTED with rejection reason
  const rejectionReason = 'Customer opted to defer solar EPC installation to next fiscal year.';
  const rejectedResult = await quotationService.updateQuotationStatus(
    quoteToReject.id, 
    'REJECTED', 
    currentUser, 
    rejectionReason
  );
  assert.strictEqual(rejectedResult.quotation.status, 'REJECTED');
  assert.strictEqual(rejectedResult.quotation.rejectionReason, rejectionReason);
  assert.strictEqual(rejectedResult.salesOrder, undefined, 'Rejected quotation must not generate any sales order');
  console.log(`✔ Quotation #${quoteToReject.quotationNumber} marked REJECTED with reason: "${rejectionReason}"`);

  // Transition to CANCELLED / CLOSED
  const cancelledResult = await quotationService.updateQuotationStatus(quoteToReject.id, 'CANCELLED', currentUser);
  assert.strictEqual(cancelledResult.quotation.status, 'CANCELLED');
  console.log(`✔ Quotation #${quoteToReject.quotationNumber} marked CANCELLED/CLOSED.`);

  // Verify rejection and no sales orders exist for this quote in Firestore
  const rejectedInDb = await quotationService.getQuotationById(quoteToReject.id);
  assert.strictEqual(rejectedInDb?.status, 'CANCELLED');
  assert.strictEqual(rejectedInDb?.salesOrderId, undefined, 'No sales order should be linked to rejected quote');
  console.log('✔ Rejection and closing lifecycle verified in real Firestore.');

  // =========================================================================
  // 7. SALES ORDER STATUS TRANSITIONS IN REAL FIRESTORE
  // =========================================================================
  console.log('\n========================================================================');
  console.log('7. SALES ORDER STATUS TRANSITIONS IN REAL FIRESTORE');
  console.log('========================================================================');

  const transitions = [
    'PROCESSING',
    'PARTIALLY_DISPATCHED',
    'DISPATCHED',
    'COMPLETED',
  ] as const;

  for (const nextStatus of transitions) {
    const updated = await quotationService.updateSalesOrderStatus(createdSalesOrder.id, nextStatus, currentUser);
    assert.strictEqual(updated.status, nextStatus);
    const reloaded = await quotationService.getSalesOrderById(createdSalesOrder.id);
    assert.strictEqual(reloaded?.status, nextStatus);
    console.log(`✔ Sales Order #${createdSalesOrder.salesOrderNumber} transitioned to: ${nextStatus} (Verified in Firestore)`);
  }

  console.log('\n========================================================================');
  console.log('🎉 ALL REAL FIRESTORE TESTS PASSED WITH 100% SUCCESS!');
  console.log('========================================================================\n');
}

runLiveFirestoreTests()
  .then(() => {
    console.log('✔ Verification completed successfully.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('❌ Verification failed:', err);
    process.exit(1);
  });
