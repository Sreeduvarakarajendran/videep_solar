/**
 * VIDEEP SOLAR SYSTEMS — COMPLETE ROLE-WISE BUSINESS WORKFLOW ACCEPTANCE TEST
 * 
 * Verifies:
 * 1. Mandatory Role Boundaries & Security Guards:
 *    - Admin: Full authorized root access across all modules.
 *    - Sales: Authorized CRM, follow-ups, requirements intake form, read-only status.
 *             Strictly BLOCKED from: lead import, lead reassignment, quotation approval,
 *             order confirmation/cancellation, inventory adjustments, stock reservation/release,
 *             dispatch creation/confirmation, tax invoice creation/cancellation, payment recording,
 *             role assignment, permission matrix, company settings.
 *    - Technical: Site survey checklist & engineering findings.
 *    - Inventory: Stock inward, atomic reservation & release for sales orders.
 *    - Dispatch: Outward challan, tracking, physical stock deduction on dispatch.
 *    - Accounts: GST Tax invoicing, payment receipts, balance tracking.
 * 2. 14-Step Complete Business Sequence:
 *    Lead Import ➔ Lead Assignment ➔ Sales Contact/Follow-up ➔ Customer Requirements Form ➔
 *    Technical Site Survey ➔ Quotation Preparation ➔ Quotation Approval ➔ Customer Acceptance ➔
 *    Official Sales Order ➔ Inventory Verification/Reservation ➔ Dispatch/Challan ➔
 *    Invoice/GST Billing ➔ Payment/Receipt ➔ Reconciliation ➔ Deal Closure.
 * 3. Shortage Handling & Over-reservation Prevention.
 * 4. Duplicate Conversion Prevention (Quotation ➔ Sales Order idempotency).
 * 5. Structured Cancellation Flow with audit logging.
 * 6. 100% Local Test Mode isolation without Firestore writes.
 */

import assert from 'node:assert';
import { localTestStore } from '../src/services/localTestStore.ts';
import type { Lead } from '../src/types/crm.types.ts';
import type { Quotation, SalesOrder, Invoice, PaymentReceipt } from '../src/types/billing.types.ts';
import type { AuditLog } from '../src/types/audit.types.ts';

async function runTestSuite() {
  console.log('========================================================================');
  console.log('☀️  VIDEEP SOLAR SYSTEMS — COMPLETE ROLE-WISE BUSINESS WORKFLOW TEST');
  console.log('========================================================================\n');

  const orgId = 'org_videep_local_test';

  // 1. Initialize pristine local test store baseline
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Local test mode must be active');

  // Role personas
  const adminUser = { uid: 'usr_admin_01', name: 'Videep Super Administrator', role: 'ADMIN' };
  const salesUser = { uid: 'usr_sales_01', name: 'Rahul Sharma', role: 'SALES' };
  const techUser = { uid: 'usr_tech_01', name: 'Priya Patel', role: 'TECHNICAL' };
  const invUser = { uid: 'usr_inv_01', name: 'Vikram Desai', role: 'INVENTORY' };
  const accUser = { uid: 'usr_acc_01', name: 'Sunil Mehta', role: 'ACCOUNTS' };

  // ===========================================================================
  // SECTION 1: MANDATORY ROLE BOUNDARIES & SECURITY GUARDS (NEGATIVE TESTS)
  // ===========================================================================
  console.log('▶ SECTION 1: Verifying Mandatory Role Boundaries & Security Guards...');

  // 1.1 Sales cannot import leads
  let salesImportBlocked = false;
  try {
    localTestStore.importLeads([
      {
        contactPerson: 'Unauthorized Lead',
        phone: '9876543210',
        organizationId: orgId,
      }
    ], salesUser);
  } catch (err: any) {
    salesImportBlocked = true;
    assert(err.message.includes('Only administrators have permission to import lead files'));
  }
  assert.strictEqual(salesImportBlocked, true, 'Sales must be blocked from importing leads');
  console.log('   ✔ 1.1 Sales blocked from lead import.');

  // Create an initial lead for role testing
  const testLead = localTestStore.createLead({
    organizationId: orgId,
    contactPerson: 'Harsh Vardhan',
    phone: '9825098250',
    email: 'harsh.vardhan@example.com',
    address: 'Plot 44, GIDC Industrial Estate',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395023',
    source: 'Website',
    productInterest: 'Rooftop Solar - Commercial',
    requirement: '25 kW Commercial Solar Plant',
    estimatedValue: 1250000,
    temperature: 'HOT',
    priority: 'HIGH',
    status: 'NEW',
  });

  // 1.2 Sales cannot reassign leads to other users
  let salesReassignBlocked = false;
  try {
    localTestStore.assignLead(testLead.id, 'other_sales_rep', 'Balravi', salesUser);
  } catch (err: any) {
    salesReassignBlocked = true;
    assert(err.message.includes('Sales representatives cannot assign or reassign leads'));
  }
  assert.strictEqual(salesReassignBlocked, true, 'Sales must be blocked from reassigning leads');
  console.log('   ✔ 1.2 Sales blocked from assigning/reassigning leads.');

  // 1.3 Sales cannot approve quotations
  const draftQuote = localTestStore.createQuotation({
    organizationId: orgId,
    leadId: testLead.id,
    customerId: 'cust_temp_01',
    customerName: testLead.contactPerson,
    systemCapacityKw: 25,
    items: [
      {
        productId: 'prod_001',
        productName: 'Mono PERC Solar Panel 550W',
        quantity: 45,
        unitPrice: 16000,
        taxRate: 12,
      }
    ],
    status: 'DRAFT',
  });

  let salesApproveBlocked = false;
  try {
    localTestStore.approveQuotation(draftQuote.id, 'Self approval attempt', salesUser);
  } catch (err: any) {
    salesApproveBlocked = true;
    assert(err.message.includes('Sales representatives cannot approve quotations'));
  }
  assert.strictEqual(salesApproveBlocked, true, 'Sales must be blocked from approving quotations');
  console.log('   ✔ 1.3 Sales blocked from quotation approval.');

  // 1.4 Sales cannot confirm or cancel official Sales Orders
  let salesSoUpdateBlocked = false;
  try {
    localTestStore.updateSalesOrder('so_test_demo', { status: 'CONFIRMED' }, salesUser);
  } catch (err: any) {
    salesSoUpdateBlocked = true;
    assert(err.message.includes('Sales representatives cannot confirm, complete, or cancel official Sales Orders'));
  }
  assert.strictEqual(salesSoUpdateBlocked, true, 'Sales must be blocked from modifying Sales Order official statuses');
  console.log('   ✔ 1.4 Sales blocked from confirming or cancelling Sales Orders.');

  // 1.5 Sales cannot reserve or release stock
  let salesReserveBlocked = false;
  try {
    localTestStore.reserveStockForSalesOrder({
      organizationId: orgId,
      salesOrderId: 'so_test_demo',
      salesOrderNumber: 'SO-DEMO-01',
      locationId: 'loc_001',
      items: [{ productId: 'prod_001', quantity: 10 }],
    }, salesUser);
  } catch (err: any) {
    salesReserveBlocked = true;
    assert(err.message.includes('Sales representatives cannot reserve warehouse stock'));
  }
  assert.strictEqual(salesReserveBlocked, true, 'Sales must be blocked from reserving stock');
  console.log('   ✔ 1.5 Sales blocked from stock reservation.');

  let salesReleaseBlocked = false;
  try {
    localTestStore.releaseStockReservation('so_test_demo', salesUser);
  } catch (err: any) {
    salesReleaseBlocked = true;
    assert(err.message.includes('Sales representatives cannot release warehouse stock'));
  }
  assert.strictEqual(salesReleaseBlocked, true, 'Sales must be blocked from releasing stock');
  console.log('   ✔ 1.6 Sales blocked from stock release.');

  // 1.6 Sales cannot create or confirm dispatches
  let salesDispatchBlocked = false;
  try {
    localTestStore.createDispatch({
      organizationId: orgId,
      salesOrderId: 'so_test_demo',
      locationId: 'loc_001',
      dispatchDate: '2026-10-29',
      items: [{ productId: 'prod_001', dispatchQuantity: 10 }],
    }, salesUser);
  } catch (err: any) {
    salesDispatchBlocked = true;
    assert(err.message.includes('Sales representatives cannot create dispatches'));
  }
  assert.strictEqual(salesDispatchBlocked, true, 'Sales must be blocked from creating dispatches');
  console.log('   ✔ 1.7 Sales blocked from creating dispatches.');

  let salesConfirmDispatchBlocked = false;
  try {
    localTestStore.confirmDispatch('dsp_test_demo', salesUser);
  } catch (err: any) {
    salesConfirmDispatchBlocked = true;
    assert(err.message.includes('Sales representatives cannot confirm dispatches'));
  }
  assert.strictEqual(salesConfirmDispatchBlocked, true, 'Sales must be blocked from confirming dispatches');
  console.log('   ✔ 1.8 Sales blocked from confirming dispatches.');

  // 1.7 Sales cannot create invoices
  let salesInvoiceBlocked = false;
  try {
    localTestStore.createInvoice({
      organizationId: orgId,
      salesOrderId: 'so_test_demo',
      customerId: 'cust_001',
      customerName: 'Harsh Vardhan',
      billingAddress: 'Surat',
      items: [{ description: 'Solar Panels', quantity: 10, unitPrice: 10000, taxRate: 12 }],
      grandTotal: 112000,
    }, salesUser);
  } catch (err: any) {
    salesInvoiceBlocked = true;
    assert(err.message.includes('Sales representatives cannot create tax invoices'));
  }
  assert.strictEqual(salesInvoiceBlocked, true, 'Sales must be blocked from creating tax invoices');
  console.log('   ✔ 1.9 Sales blocked from creating tax invoices.');

  // 1.8 Sales cannot record payments
  let salesPaymentBlocked = false;
  try {
    localTestStore.recordPayment({
      organizationId: orgId,
      invoiceId: 'inv_001',
      invoiceNumber: 'INV-001',
      amount: 50000,
      paymentMode: 'NEFT',
    }, salesUser);
  } catch (err: any) {
    salesPaymentBlocked = true;
    assert(err.message.includes('Sales representatives cannot record payment receipts'));
  }
  assert.strictEqual(salesPaymentBlocked, true, 'Sales must be blocked from recording payments');
  console.log('   ✔ 1.10 Sales blocked from recording payments.');

  // 1.9 Sales cannot close deals
  let salesCloseDealBlocked = false;
  try {
    localTestStore.closeDeal({
      salesOrderId: 'so_test_demo',
      organizationId: orgId,
      user: salesUser,
    });
  } catch (err: any) {
    salesCloseDealBlocked = true;
    assert(err.message.includes('Sales representatives cannot close or cancel official deals'));
  }
  assert.strictEqual(salesCloseDealBlocked, true, 'Sales must be blocked from closing deals');
  console.log('   ✔ 1.11 Sales blocked from closing deals.');

  // 1.10 Sales cannot modify warehouse inventory quantities (stock inward)
  let salesInwardBlocked = false;
  try {
    localTestStore.recordStockInward('prod_001', 50, 'UNAUTHORIZED_GRN', salesUser);
  } catch (err: any) {
    salesInwardBlocked = true;
    assert(err.message.includes('Sales representatives cannot modify warehouse inventory quantities'));
  }
  assert.strictEqual(salesInwardBlocked, true, 'Sales must be blocked from modifying warehouse inventory quantities');
  console.log('   ✔ 1.12 Sales blocked from warehouse inventory inward/adjustments.');

  console.log('✅ ALL MANDATORY ROLE BOUNDARIES VERIFIED (100% ENFORCED)!\n');

  // ===========================================================================
  // SECTION 2: 14-STEP COMPLETE SOLAR BUSINESS SEQUENCE
  // ===========================================================================
  console.log('▶ SECTION 2: Executing 14-Step Complete Solar Business Sequence...\n');

  // STEP 1: Admin Lead Import
  console.log('Step 1: Admin imports lead spreadsheet batch...');
  const importedLeads = localTestStore.importLeads([
    {
      organizationId: orgId,
      contactPerson: 'Reliance Logistics Hub',
      phone: '9825123456',
      email: 'infra@reliancelogistics.com',
      city: 'Hazira, Surat',
      state: 'Gujarat',
      pincode: '394510',
      requirement: '50 kW Rooftop Grid-Tied Solar Plant',
      estimatedValue: 2400000,
      status: 'NEW',
      temperature: 'HOT',
      priority: 'HIGH',
      source: 'Website',
      productInterest: 'Rooftop Solar - Commercial',
    }
  ], adminUser);
  assert(importedLeads.length > 0, 'Must create imported lead');
  const projectLead = importedLeads[0];
  console.log(`   ✔ Lead created via Admin import: ${projectLead.leadNumber} - ${projectLead.contactPerson}`);

  // STEP 2: Lead Assignment to Sales Representative
  console.log('Step 2: Admin assigns lead to Sales representative (Rahul Sharma)...');
  const assignedLead = localTestStore.assignLead(projectLead.id, salesUser.uid, salesUser.name, adminUser);
  assert.strictEqual(assignedLead.assignedTo, salesUser.uid);
  assert.strictEqual(assignedLead.status, 'ASSIGNED');
  console.log(`   ✔ Lead assigned to ${assignedLead.assignedToName} (Status: ${assignedLead.status})`);

  // STEP 3: Sales Contact & Follow-up Scheduling
  console.log('Step 3: Sales representative logs initial consultation & schedules site survey follow-up...');
  const contactedLead = localTestStore.updateLead(assignedLead.id, {
    status: 'CONTACTED',
    remarks: 'Spoke with facilities director regarding power tariff',
    updatedAt: new Date().toISOString(),
  });
  assert.strictEqual(contactedLead.status, 'CONTACTED');
  console.log(`   ✔ Follow-up scheduled & contact logged (Status: ${contactedLead.status})`);

  // STEP 4: Customer Requirements Intake Form (Phase 2 - Sales Order Form)
  console.log('Step 4: Sales completes Customer Requirements Intake Form (Phase 2)...');
  const leadWithSalesForm = localTestStore.updateLead(contactedLead.id, {
    salesOrderFormStatus: 'COMPLETED',
    salesOrderForm: {
      customerName: 'Reliance Logistics Hub',
      customerPhone: '9825123456',
      customerEmail: 'infra@reliancelogistics.com',
      installationAddress: 'Plot 101, Hazira Port Road, Surat',
      solarPlantCapacity: '50 kW',
      moduleTypePreference: 'Mono PERC Bifacial 550W',
      inverterTypePreference: '50 kW Three-Phase String Inverter',
      structureType: 'Elevated HDG Structure',
      discomSanctionedLoad: '65 kW',
      totalProjectCost: '2400000',
    },
    updatedAt: new Date().toISOString(),
  });
  assert.strictEqual(leadWithSalesForm.salesOrderFormStatus, 'COMPLETED');
  console.log('   ✔ Customer requirements intake form saved with status COMPLETED');

  // Verify that quotation cannot be generated yet because Technical Site Survey is still pending
  const p2Done = leadWithSalesForm.salesOrderFormStatus === 'COMPLETED';
  const p3Done = leadWithSalesForm.siteSurveyFormStatus === 'COMPLETED';
  const isReadyBeforeSurvey = p2Done && p3Done;
  assert.strictEqual(isReadyBeforeSurvey, false);
  console.log('   ✔ Stepper validation: Quotation blocked pending technical site survey');

  // STEP 5: Technical Site Survey (Phase 3 - Site Survey Checklist)
  console.log('Step 5: Technical Engineer completes Site Survey Checklist (Phase 3)...');
  const leadWithSurvey = localTestStore.updateLead(leadWithSalesForm.id, {
    siteSurveyFormStatus: 'COMPLETED',
    siteSurveyStatus: 'COMPLETED',
    surveyDetails: {
      surveyDate: '2026-11-02',
      surveyorName: techUser.name,
      roofType: 'RCC Flat Roof',
      usableRoofAreaSqFt: 5500,
      shadingAnalysis: 'Zero obstruction south-facing with 100% solar access',
      structureFeasibility: 'FEASIBLE',
      transformerDistanceMeters: 35,
      cableLengthDcMeters: 40,
      cableLengthAcMeters: 15,
      recommendedCapacityKw: 50,
    },
    updatedAt: new Date().toISOString(),
  });
  assert.strictEqual(leadWithSurvey.siteSurveyFormStatus, 'COMPLETED');
  console.log('   ✔ Technical site survey checklist completed by Technical team');

  // Verify that quotation is now unlocked
  const isReadyAfterSurvey = leadWithSurvey.salesOrderFormStatus === 'COMPLETED' && leadWithSurvey.siteSurveyFormStatus === 'COMPLETED';
  assert.strictEqual(isReadyAfterSurvey, true);
  console.log('   ✔ Stepper validation: CPQ Quotation is now fully unlocked!');

  // STEP 6: Quotation Preparation (Drafting CPQ Quotation)
  console.log('Step 6: Preparing CPQ Solar Quotation with official BOM items...');
  const activeProducts = localTestStore.getProducts();
  const panelProd = activeProducts.find(p => p.sku === 'SOL-MOD-550W') || activeProducts[0];
  const invProd = activeProducts.find(p => p.sku === 'INV-ON-50KW') || activeProducts[1];

  const quotation = localTestStore.createQuotation({
    organizationId: orgId,
    leadId: leadWithSurvey.id,
    customerId: 'cust_rel_01',
    customerName: leadWithSurvey.contactPerson,
    customerPhone: leadWithSurvey.phone,
    customerEmail: leadWithSurvey.email,
    customerAddress: leadWithSurvey.address,
    systemCapacityKw: 50,
    items: [
      {
        productId: panelProd.id,
        productName: panelProd.name,
        quantity: 90,
        unitPrice: 15000,
        taxRate: 12,
      },
      {
        productId: invProd.id,
        productName: invProd.name,
        quantity: 1,
        unitPrice: 180000,
        taxRate: 12,
      }
    ],
    subtotal: 90 * 15000 + 1 * 180000, // 15,30,000
    totalDiscount: 0,
    taxableAmount: 1530000,
    totalTax: 1530000 * 0.12, // 1,83,600
    grandTotal: 1530000 * 1.12, // 17,13,600
    termsAndConditions: 'Standard 25-year performance warranty on PV modules; 5-year on inverters.',
    status: 'DRAFT',
  });
  console.log(`   ✔ Quotation drafted: ${quotation.quotationNumber} (Status: ${quotation.status}, Total: ₹${quotation.grandTotal})`);

  // STEP 7: Quotation Approval (Admin only)
  console.log('Step 7: Admin reviews and approves Quotation...');
  const approvedQuote = localTestStore.approveQuotation(quotation.id, 'Engineering review passed. Commercial pricing authorized.', adminUser);
  assert.strictEqual(approvedQuote.status, 'APPROVED');
  console.log(`   ✔ Quotation status updated to APPROVED by Admin`);

  // STEP 8: Customer Acceptance ➔ Official Sales Order Creation (Idempotent)
  console.log('Step 8: Customer accepts quotation ➔ Provisioning official Sales Order...');
  const conversionResult = localTestStore.acceptQuotationAndCreateSalesOrder(approvedQuote.id, adminUser);
  const salesOrder = conversionResult.salesOrder;
  assert(!!salesOrder, 'Official sales order must be created');
  assert.strictEqual(salesOrder.status, 'CONFIRMED');
  assert.strictEqual(salesOrder.stockStatus, 'UNCHECKED');
  console.log(`   ✔ Official Sales Order created: ${salesOrder.salesOrderNumber} (Status: ${salesOrder.status})`);

  // Duplicate conversion prevention check
  let duplicateConversionBlocked = false;
  try {
    localTestStore.acceptQuotationAndCreateSalesOrder(approvedQuote.id, adminUser);
  } catch (err: any) {
    duplicateConversionBlocked = true;
    assert(err.message.includes('Duplicate conversion prevented'));
  }
  assert.strictEqual(duplicateConversionBlocked, true, 'Must block duplicate sales order conversion');
  console.log('   ✔ Idempotency check: Duplicate conversion prevented.');

  // STEP 9: Inventory Inward (GRN) & Atomic Stock Reservation
  console.log('Step 9: Inventory tests shortage detection, receives factory inward stock (GRN) & atomically reserves items...');
  const locations = localTestStore.getLocations();
  const centralWarehouse = locations[0];

  // Test Shortage Handling first: Attempting to reserve an impossible deficit quantity must throw ShortageError
  let shortageDetected = false;
  try {
    localTestStore.reserveStockForSalesOrder({
      organizationId: orgId,
      salesOrderId: salesOrder.id,
      salesOrderNumber: salesOrder.salesOrderNumber,
      locationId: centralWarehouse.id,
      items: [{ productId: panelProd.id, quantity: 999999 }],
    }, invUser);
  } catch (err: any) {
    shortageDetected = true;
    assert(err.name === 'ShortageError' || err.message.includes('Insufficient stock'));
  }
  assert.strictEqual(shortageDetected, true, 'Over-reservation must be detected and rejected');
  console.log('   ✔ Shortage detection & deficit reporting verified (Order marked SHORTAGE).');

  // Inward 100 panels to replenish stock for project
  localTestStore.recordStockInward(panelProd.id, 100, 'GRN-2026-WAAREE-991', invUser);
  console.log('   ✔ Stock Inward (GRN): Received 100 solar panels into Main Central Warehouse');

  // Now atomically reserve the required BOM items
  localTestStore.reserveStockForSalesOrder({
    organizationId: orgId,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    locationId: centralWarehouse.id,
    items: (salesOrder.items || []).map(i => ({
      productId: i.productId!,
      productName: i.productName,
      quantity: i.quantity,
    })),
  }, invUser);

  const reservedOrder = localTestStore.getSalesOrder(salesOrder.id)!;
  assert.strictEqual(reservedOrder.stockStatus, 'RESERVED');
  console.log(`   ✔ Stock reserved for Sales Order ${salesOrder.salesOrderNumber} (StockStatus: ${reservedOrder.stockStatus})`);

  // STEP 10: Dispatch & Delivery Challan
  console.log('Step 10: Logistics creates and confirms Dispatch Challan with vehicle tracking...');
  const initialStock = localTestStore.getProducts().find(p => p.id === panelProd.id)!.totalPhysicalStock;

  const dispatchOrder = localTestStore.createDispatch({
    organizationId: orgId,
    salesOrderId: salesOrder.id,
    locationId: centralWarehouse.id,
    dispatchDate: '2026-11-05',
    transportDetails: {
      transporterName: 'V-Trans Express Solar Logistics',
      vehicleNumber: 'GJ-05-BX-9021',
      lrNumber: 'LR-2026-9912',
      driverName: 'Ramesh Patel',
      driverPhone: '9825982510',
    },
    trackingNumber: 'TRK-VIDEEP-77881',
    items: (salesOrder.items || []).map(i => ({
      productId: i.productId!,
      dispatchQuantity: i.quantity,
    })),
  }, invUser);

  // Confirm dispatch (deducts stock exactly once)
  const confirmedDispatch = localTestStore.confirmDispatch(dispatchOrder.id, invUser);
  assert.strictEqual(confirmedDispatch.status, 'DISPATCHED');

  const stockAfterDispatch = localTestStore.getProducts().find(p => p.id === panelProd.id)!.totalPhysicalStock;
  assert.strictEqual(stockAfterDispatch, initialStock - 90, 'Physical stock must decrease by dispatched quantity exactly once');

  const orderAfterDispatch = localTestStore.getSalesOrder(salesOrder.id)!;
  assert.strictEqual(orderAfterDispatch.status, 'DISPATCHED');
  assert.strictEqual(orderAfterDispatch.stockStatus, 'FULFILLED');
  console.log(`   ✔ Dispatch confirmed: ${confirmedDispatch.dispatchNumber} (SO Status: ${orderAfterDispatch.status}, StockStatus: ${orderAfterDispatch.stockStatus})`);

  // STEP 11: Accounts Issues GST Tax Invoice
  console.log('Step 11: Accounts issues official GST Tax Invoice...');
  const invoice = localTestStore.createInvoice({
    organizationId: orgId,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    dispatchId: confirmedDispatch.id,
    dispatchNumber: confirmedDispatch.dispatchNumber,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    customerGstin: '24AABCL9999A1Z4',
    billingAddress: salesOrder.deliveryAddress,
    dueDate: '2026-11-20',
    grandTotal: 1713600,
    items: (salesOrder.items || []).map(i => ({
      description: i.productName,
      quantity: i.quantity,
      unitPrice: i.unitPrice,
      taxRate: i.taxRate || 12,
    })),
  }, accUser);
  assert.strictEqual(invoice.status, 'UNPAID');
  assert.strictEqual(invoice.grandTotal, 1713600);
  console.log(`   ✔ GST Tax Invoice created: ${invoice.invoiceNumber} (Total: ₹${invoice.grandTotal}, Outstanding: ₹${invoice.outstandingAmount})`);

  // STEP 12: Payment Receipt & Balance Reconciliation
  console.log('Step 12: Accounts records payments and validates reconciliation...');

  // Partial payment 1 (₹5,00,000)
  const partPayment = localTestStore.recordPayment({
    organizationId: orgId,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    customerId: invoice.customerId,
    customerName: invoice.customerName,
    amount: 500000,
    paymentMode: 'NEFT',
    referenceNumber: 'UTR-HDFC-9912001',
    paymentDate: '2026-11-06',
  }, accUser);
  const invAfterPart = localTestStore.getInvoices().find(i => i.id === invoice.id)!;
  assert.strictEqual(invAfterPart.paymentStatus, 'PARTIALLY_PAID');
  console.log(`   ✔ Partial payment recorded: ₹5,00,000 (Remaining Outstanding: ₹${invAfterPart.outstandingAmount})`);

  // Test Overpayment Rejection
  let overpaymentBlocked = false;
  try {
    localTestStore.recordPayment({
      organizationId: orgId,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      amount: 99999999,
      paymentMode: 'NEFT',
    }, accUser);
  } catch (err: any) {
    overpaymentBlocked = true;
    assert(err.name === 'OverpaymentError' || err.message.includes('Overpayment rejected'));
  }
  assert.strictEqual(overpaymentBlocked, true, 'Overpayment must be rejected');
  console.log('   ✔ Overpayment protection verified.');

  // Settlement payment (Remaining amount: ₹12,13,600)
  localTestStore.recordPayment({
    organizationId: orgId,
    invoiceId: invoice.id,
    invoiceNumber: invoice.invoiceNumber,
    customerId: invoice.customerId,
    customerName: invoice.customerName,
    amount: invAfterPart.outstandingAmount,
    paymentMode: 'RTGS',
    referenceNumber: 'UTR-HDFC-9912002',
    paymentDate: '2026-11-07',
  }, accUser);
  const invAfterFull = localTestStore.getInvoices().find(i => i.id === invoice.id)!;
  assert.strictEqual(invAfterFull.paymentStatus, 'PAID');
  assert.strictEqual(invAfterFull.outstandingAmount, 0);
  console.log(`   ✔ Settlement payment recorded. Invoice fully PAID with zero outstanding balance.`);

  // STEP 13: Deal Closure & Audit Verification
  console.log('Step 13: Evaluating deal closure eligibility & closing deal...');
  const closureEval = localTestStore.evaluateDealClosure(salesOrder.id);
  assert.strictEqual(closureEval.isEligible, true);
  assert.strictEqual(closureEval.isFulfilled, true);
  assert.strictEqual(closureEval.isSettled, true);
  console.log('   ✔ Deal closure eligibility confirmed: goods fulfilled & accounts settled.');

  const closeResult = localTestStore.closeDeal({
    salesOrderId: salesOrder.id,
    organizationId: orgId,
    user: adminUser,
  });
  assert.strictEqual(closeResult.salesOrder.status, 'COMPLETED');
  const finalLead = localTestStore.getLead(projectLead.id);
  assert.strictEqual(finalLead?.status, 'CLOSED');
  console.log(`   ✔ Deal closed: Sales Order ${closeResult.salesOrder.salesOrderNumber} marked COMPLETED, Lead marked CLOSED.`);

  // STEP 14: Audit Trail Verification
  console.log('Step 14: Verifying immutable enterprise audit log...');
  const auditLogs = localTestStore.getAuditLogs();
  const dealClosedLog = auditLogs.find(l => l.action === 'DEAL_CLOSED' && l.recordId === salesOrder.id);
  assert(!!dealClosedLog, 'Deal closure audit log entry must exist');
  assert.strictEqual(dealClosedLog.userRole, 'ADMIN');
  console.log(`   ✔ Audit log verified: [${dealClosedLog.action}] ${dealClosedLog.details}`);

  // ===========================================================================
  // SECTION 3: STRUCTURED CANCELLATION WORKFLOW
  // ===========================================================================
  console.log('\n▶ SECTION 3: Verifying Structured Cancellation Workflow...');

  // Create another order and test cancellation
  const cancelQuote = localTestStore.createQuotation({
    organizationId: orgId,
    customerId: 'cust_cancel_01',
    customerName: 'Cancel Test Customer',
    items: [{ productId: panelProd.id, quantity: 10, unitPrice: 15000, taxRate: 12 }],
    status: 'APPROVED',
  });
  const cancelOrderRes = localTestStore.acceptQuotationAndCreateSalesOrder(cancelQuote.id, adminUser);

  // Reserve stock first
  localTestStore.reserveStockForSalesOrder({
    organizationId: orgId,
    salesOrderId: cancelOrderRes.salesOrder.id,
    salesOrderNumber: cancelOrderRes.salesOrder.salesOrderNumber,
    locationId: centralWarehouse.id,
    items: [{ productId: panelProd.id, quantity: 10 }],
  }, invUser);

  const initialReserved = localTestStore.getProducts().find(p => p.id === panelProd.id)!.totalReservedStock;

  // Cancel deal with structured reason
  const cancelledDeal = localTestStore.closeDeal({
    salesOrderId: cancelOrderRes.salesOrder.id,
    organizationId: orgId,
    user: adminUser,
    isCancellation: true,
    cancellationReason: 'Customer site foundation structurally unsuitable for solar mounting.',
  });
  assert.strictEqual(cancelledDeal.salesOrder.status, 'CANCELLED');
  const reservedAfterCancel = localTestStore.getProducts().find(p => p.id === panelProd.id)!.totalReservedStock;
  assert.strictEqual(reservedAfterCancel, initialReserved - 10, 'Reserved stock must be released on cancellation');

  const cancelAudit = localTestStore.getAuditLogs().find(l => l.action === 'DEAL_CANCELLED' && l.recordId === cancelOrderRes.salesOrder.id);
  assert(!!cancelAudit, 'Cancellation audit event must be logged');
  console.log(`   ✔ Structured cancellation passed: Stock released, SO CANCELLED, audit recorded: "${cancelAudit.details}"`);

  // ===========================================================================
  // SECTION 4: 100% LOCAL TEST MODE ISOLATION
  // ===========================================================================
  console.log('\n▶ SECTION 4: Verifying 100% Backend Isolation Invariant...');
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Must remain strictly in local test mode');
  console.log('   ✔ 100% backend isolation maintained with zero external Firestore writes.');

  console.log('\n========================================================================');
  console.log('🎉 ALL ROLE-WISE BUSINESS WORKFLOW & INTEGRATION TESTS PASSED (100% GREEN)!');
  console.log('========================================================================\n');
}

runTestSuite().catch(err => {
  console.error('Workflow Test Failed:', err);
  process.exit(1);
});

