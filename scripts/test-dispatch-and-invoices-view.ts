import assert from 'node:assert';
import { localTestStore } from '../src/services/localTestStore.ts';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — DISPATCH & INVOICES RECREATION ACCEPTANCE');
console.log('    SCREENSHOT 1 (DISPATCH) & SCREENSHOT 2 (INVOICES & RECEIVABLES)');
console.log('========================================================================\n');

async function runAcceptanceTests() {
  const orgId = 'org_videep_local_test';
  const testUser = { uid: 'usr_admin', name: 'Logistics & Finance Lead' };

  // 1. Reset localTestStore to ensure pristine baseline matching reference screenshots
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Local test mode must be active');

  console.log('TEST 1: SCREENSHOT 1 — DISPATCH & LOGISTICS OPERATIONS BASELINE');
  const initialDispatches = localTestStore.getDispatches();
  console.log(`-> Dispatches in store: ${initialDispatches.length}`);
  assert.strictEqual(initialDispatches.length, 0, 'Screenshot 1 requires initial 0 manifests');

  const totalManifests = initialDispatches.length;
  const inTransitCount = initialDispatches.filter(d => d.status === 'DISPATCHED').length;
  const deliveredCount = initialDispatches.filter(d => d.status === 'DELIVERED').length;
  const stagedCount = initialDispatches.filter(d => d.status === 'PREPARED' || d.status === 'READY').length;

  console.log(`-> Total Manifests: ${totalManifests}`);
  console.log(`-> In Transit (Dispatched): ${inTransitCount}`);
  console.log(`-> Successfully Delivered: ${deliveredCount}`);
  console.log(`-> Pending / Staged: ${stagedCount}`);

  assert.strictEqual(totalManifests, 0, 'Total Manifests KPI must be 0');
  assert.strictEqual(inTransitCount, 0, 'In Transit KPI must be 0');
  assert.strictEqual(deliveredCount, 0, 'Successfully Delivered KPI must be 0');
  assert.strictEqual(stagedCount, 0, 'Pending / Staged KPI must be 0');
  console.log('✅ TEST 1 PASSED: Dispatch KPI cards and baseline match Screenshot 1!\n');

  console.log('TEST 2: SCREENSHOT 2 — INVOICES, RECEIVABLES & AGING BREAKDOWN BASELINE');
  const initialInvoices = localTestStore.getInvoices();
  console.log(`-> Total Invoices loaded: ${initialInvoices.length}`);
  assert.strictEqual(initialInvoices.length, 4, 'Screenshot 2 requires exactly 4 baseline invoices');

  const totalBilled = initialInvoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0);
  const totalCollected = initialInvoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0);
  const totalOutstanding = initialInvoices.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);
  
  const today = new Date().toISOString().split('T')[0];
  const overdueInvoices = initialInvoices.filter(i => {
    const outstanding = i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0));
    return (i.paymentStatus === 'OVERDUE' || (i.dueDate && i.dueDate < today)) && outstanding > 0;
  });
  const totalOverdueAmount = overdueInvoices.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);

  console.log(`-> Total Invoiced: ₹${totalBilled.toLocaleString('en-IN')}.00 (Expected: ₹66,20,000.00)`);
  console.log(`-> Total Collections: ₹${totalCollected.toLocaleString('en-IN')}.00 (Expected: ₹21,40,000.00)`);
  console.log(`-> Total Outstanding: ₹${totalOutstanding.toLocaleString('en-IN')}.00 (Expected: ₹44,80,000.00)`);
  console.log(`-> Overdue Receivables: ₹${totalOverdueAmount.toLocaleString('en-IN')}.00 (Expected: ₹28,50,000.00)`);

  assert.strictEqual(totalBilled, 6620000, 'Total Invoiced must be exactly ₹66,20,000.00');
  assert.strictEqual(totalCollected, 2140000, 'Total Collections must be exactly ₹21,40,000.00');
  assert.strictEqual(totalOutstanding, 4480000, 'Total Outstanding must be exactly ₹44,80,000.00');
  assert.strictEqual(totalOverdueAmount, 2850000, 'Overdue Receivables must be exactly ₹28,50,000.00');

  // Verify Tab 1 Rows
  const inv1 = initialInvoices.find(i => i.invoiceNumber === 'INV-2026-TEST01');
  const inv2 = initialInvoices.find(i => i.invoiceNumber === 'INV-2026-TEST02');
  const inv3 = initialInvoices.find(i => i.invoiceNumber === 'INV-2026-TEST03');
  const inv4 = initialInvoices.find(i => i.invoiceNumber === 'INV-2026-TEST04');

  assert.ok(inv1, 'INV-2026-TEST01 must exist');
  assert.strictEqual(inv1.grandTotal, 540000);
  assert.strictEqual(inv1.paidAmount, 540000);
  assert.strictEqual(inv1.outstandingAmount, 0);
  assert.strictEqual(inv1.paymentStatus, 'PAID');

  assert.ok(inv2, 'INV-2026-TEST02 must exist');
  assert.strictEqual(inv2.grandTotal, 1250000);
  assert.strictEqual(inv2.paidAmount, 600000);
  assert.strictEqual(inv2.outstandingAmount, 650000);
  assert.strictEqual(inv2.paymentStatus, 'PARTIALLY_PAID');

  assert.ok(inv3, 'INV-2026-TEST03 must exist');
  assert.strictEqual(inv3.grandTotal, 3850000);
  assert.strictEqual(inv3.paidAmount, 1000000);
  assert.strictEqual(inv3.outstandingAmount, 2850000);
  assert.strictEqual(inv3.paymentStatus, 'OVERDUE');

  assert.ok(inv4, 'INV-2026-TEST04 must exist');
  assert.strictEqual(inv4.grandTotal, 980000);
  assert.strictEqual(inv4.paidAmount, 0);
  assert.strictEqual(inv4.outstandingAmount, 980000);
  assert.strictEqual(inv4.paymentStatus, 'UNPAID');

  // Verify Tab 2: Customer Outstanding & Aging Breakdown Count
  const debtors = initialInvoices.filter(i => (i.outstandingAmount ?? 0) > 0);
  const uniqueDebtors = new Set(debtors.map(i => i.customerName));
  console.log(`-> Debtors with outstanding balance: ${uniqueDebtors.size}`);
  assert.strictEqual(uniqueDebtors.size, 3, 'Aging breakdown tab must have exactly 3 debtor customers');
  console.log('✅ TEST 2 PASSED: Invoices KPI cards, individual rows, and debtor count match Screenshot 2!\n');

  console.log('TEST 3: ATOMIC STOCK DEDUCTION UPON DISPATCH CONFIRMATION');
  // Get an order with reserved stock
  const allOrders = localTestStore.getSalesOrders();
  const targetOrder = allOrders.find(o => o.id === 'so_test_001');
  assert.ok(targetOrder, 'Target sales order so_test_001 must exist');
  
  // Get product stock before dispatch
  const prodBefore = localTestStore.getProduct('prod_001');
  assert.ok(prodBefore, 'prod_001 must exist');
  const physBefore = prodBefore.totalPhysicalStock || prodBefore.currentStock || 0;
  const resBefore = prodBefore.totalReservedStock || 0;
  console.log(`-> Before Dispatch - Physical Stock: ${physBefore}, Reserved Stock: ${resBefore}`);

  // Create and confirm a dispatch manifest
  const createdDispatch = localTestStore.createDispatch({
    organizationId: orgId,
    salesOrderId: targetOrder.id,
    salesOrderNumber: targetOrder.salesOrderNumber,
    locationId: 'loc_central_wh',
    locationName: 'Central Warehouse Ahmedabad',
    customerId: targetOrder.customerId,
    customerName: targetOrder.customerName,
    dispatchDate: today,
    deliveryAddress: 'Green Valley Society, Ring Road, Bhavnagar',
    items: [
      {
        productId: 'prod_001',
        productName: 'Waaree 550W Mono PERC Solar Panel',
        orderedQuantity: 18,
        alreadyDispatchedQuantity: 0,
        dispatchQuantity: 10,
      }
    ],
    transportDetails: {
      transporterName: 'V-Trans Logistics',
      vehicleNumber: 'GJ-01-AB-9876',
      driverName: 'Suresh Bhai',
      driverPhone: '+91 98765 43210',
    },
    notes: 'Outward transport delivery test consignment',
  }, testUser);

  assert.strictEqual(createdDispatch.status, 'PREPARED', 'Newly created dispatch must be PREPARED / STAGED');
  console.log(`-> Created Dispatch Manifest: ${createdDispatch.dispatchNumber}`);

  // Confirm Dispatch
  const confirmedDispatch = localTestStore.confirmDispatch(createdDispatch.id, testUser);
  assert.strictEqual(confirmedDispatch.status, 'DISPATCHED', 'Confirmed dispatch must have status DISPATCHED');

  const prodAfter = localTestStore.getProduct('prod_001');
  assert.ok(prodAfter, 'prod_001 must exist after dispatch');
  console.log(`-> After Dispatch - Physical Stock: ${prodAfter.totalPhysicalStock}, Reserved Stock: ${prodAfter.totalReservedStock}`);

  assert.strictEqual(prodAfter.totalPhysicalStock, physBefore - 10, 'Physical stock must decrease by dispatched quantity');
  assert.strictEqual(prodAfter.totalReservedStock, resBefore - 10, 'Reserved stock must decrease by dispatched quantity');
  console.log('✅ TEST 3 PASSED: Physical stock deducted & reservation released atomically!\n');

  console.log('TEST 4: PAYMENT RECORDING & STRICT OVERPAYMENT REJECTION');
  // Attempt to overpay invoice INV-2026-TEST02 (outstanding: 650000)
  assert.throws(() => {
    localTestStore.recordPayment({
      organizationId: orgId,
      invoiceId: 'inv_test_002',
      invoiceNumber: 'INV-2026-TEST02',
      amount: 700000, // 7L exceeds 6.5L outstanding!
      paymentMode: 'BANK_TRANSFER',
    });
  }, /Overpayment rejected/, 'Store must strictly reject payments exceeding outstanding balance');
  console.log('-> Overpayment of ₹7,00,000 against ₹6,50,000 outstanding successfully rejected!');

  // Legitimate partial payment of ₹2,50,000 against INV-2026-TEST02
  const paymentReceipt = localTestStore.recordPayment({
    organizationId: orgId,
    invoiceId: 'inv_test_002',
    invoiceNumber: 'INV-2026-TEST02',
    amount: 250000,
    paymentMode: 'BANK_TRANSFER',
    referenceNumber: 'NEFT-AXIS-998822',
  });
  assert.ok(paymentReceipt.receiptNumber, 'Receipt number must be generated');

  const updatedInv2 = localTestStore.getInvoices().find(i => i.id === 'inv_test_002');
  assert.ok(updatedInv2, 'Invoice 2 must exist');
  assert.strictEqual(updatedInv2.paidAmount, 850000, 'Paid amount must increase by 2.5L to 8.5L');
  assert.strictEqual(updatedInv2.outstandingAmount, 400000, 'Outstanding must decrease by 2.5L to 4.0L');
  assert.strictEqual(updatedInv2.paymentStatus, 'PARTIALLY_PAID');
  console.log(`-> Recorded payment of ₹2,50,000. New outstanding: ₹${updatedInv2.outstandingAmount.toLocaleString('en-IN')}`);
  console.log('✅ TEST 4 PASSED: Payment recorded atomically & overpayment prevented!\n');

  console.log('========================================================================');
  console.log('🎉 ALL DISPATCH & INVOICE RECREATION ACCEPTANCE TESTS PASSED!');
  console.log('========================================================================');
}

runAcceptanceTests().catch(err => {
  console.error('❌ Acceptance Test Failed:', err);
  process.exit(1);
});
