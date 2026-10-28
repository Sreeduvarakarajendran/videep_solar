import assert from 'node:assert';
import { auth, db } from '../src/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc 
} from 'firebase/firestore';
import { inventoryService } from '../src/services/inventoryService';
import { dispatchService, DispatchError } from '../src/services/dispatchService';
import { 
  billingService, 
  DuplicateInvoiceError, 
  OverpaymentError, 
  BillingError 
} from '../src/services/billingService';
import type { 
  Product, 
  Location, 
  SalesOrder, 
  Dispatch, 
  Invoice, 
  PaymentReceipt 
} from '../src/types';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — DISPATCH, INVOICE, PAYMENT & OUTSTANDING');
console.log('    INTEGRATION & TRANSACTION INTEGRITY TEST SUITE');
console.log('========================================================================\n');

async function runDispatchAndBillingTests() {
  const timestamp = Date.now();
  const testEmail = `billing_tester_${timestamp}@videepsolar.com`;
  const testPassword = `VideepBilling@${timestamp}`;
  const orgId = `org_videep_bill_${timestamp}`;

  console.log('--- Step 0: Firebase Authentication & Tenant Provisioning ---');
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Created & authenticated test user: ${userCred.user.email} (UID: ${userCred.user.uid})`);
  } catch {
    userCred = await signInWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Signed in as ${userCred.user.email}`);
  }

  const currentUser = {
    uid: userCred.user.uid,
    name: 'Logistics & Finance Controller',
  };

  // Seed organization & user profile document to satisfy firestore.rules
  await setDoc(doc(db, 'organizations', orgId), {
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

  await setDoc(doc(db, 'users', currentUser.uid), {
    uid: currentUser.uid,
    organizationId: orgId,
    email: testEmail,
    name: currentUser.name,
    role: 'ADMIN',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  console.log(`✔ Provisioned tenant org "${orgId}" and admin user in Firestore.`);

  // Setup Location and Customer
  const seededLocations = await inventoryService.seedDefaultLocations(orgId);
  const mainWarehouse = seededLocations.find(l => l.code === 'WH-MAIN') || seededLocations[0];

  const customerId = `cust_${timestamp}`;
  await setDoc(doc(db, 'customers', customerId), {
    id: customerId,
    organizationId: orgId,
    customerNumber: `CUST-${timestamp}`,
    name: 'Gujarat Solar Greenfields EPC Ltd',
    companyName: 'Gujarat Solar Greenfields EPC Private Limited',
    phone: '+91 98250 99887',
    email: 'epc@gujaratsolar.com',
    gstin: '24AABCG1234F1Z9',
    billingAddress: {
      street: '404, Adani Corporate House',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '382421',
      country: 'India',
    },
    totalSales: 0,
    totalInvoiced: 0,
    totalPaid: 0,
    totalOutstanding: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  // =========================================================================
  // TEST 1: INVENTORY SETUP & STOCK INWARD (100 PANELS)
  // =========================================================================
  console.log('\n--- Step 1: Inventory Setup & Stock Inward (100 Units) ---');
  const solarPanel = await inventoryService.createProduct({
    organizationId: orgId,
    sku: `SOL-PNL-550-TEST-${timestamp}`,
    name: 'Videep TopCon 550W Bifacial Solar PV Module',
    category: 'Solar Panels',
    unit: 'NOS',
    purchasePrice: 10500,
    sellingPrice: 13000,
    taxRate: 12,
    minStock: 10,
    reorderLevel: 25,
    initialLocationId: mainWarehouse.id,
    initialStock: 100,
  }, currentUser);

  console.log(`✔ Product Created: ${solarPanel.name} (SKU: ${solarPanel.sku})`);
  console.log(`   Initial Physical Stock: ${solarPanel.totalPhysicalStock}, Available: ${solarPanel.totalAvailableStock}`);
  assert.equal(solarPanel.totalPhysicalStock, 100);
  assert.equal(solarPanel.totalAvailableStock, 100);
  assert.equal(solarPanel.totalReservedStock, 0);

  // =========================================================================
  // TEST 2: SALES ORDER CREATION & ATOMIC RESERVATION (20 UNITS)
  // =========================================================================
  console.log('\n--- Step 2: Sales Order Creation & Stock Reservation (20 Units) ---');
  const soId = `so_bill_test_${timestamp}`;
  const soNumber = `SO-${timestamp}-01`;
  const soDocRef = doc(db, 'salesOrders', soId);

  const unitPrice = 13000;
  const qty = 20;
  const subtotal = qty * unitPrice; // 260,000
  const taxAmount = (subtotal * 12) / 100; // 31,200
  const grandTotal = subtotal + taxAmount; // 291,200

  await setDoc(soDocRef, {
    id: soId,
    organizationId: orgId,
    salesOrderNumber: soNumber,
    customerId,
    customerName: 'Gujarat Solar Greenfields EPC Ltd',
    customerPhone: '+91 98250 99887',
    customerGstin: '24AABCG1234F1Z9',
    quotationId: `qt_${timestamp}`,
    quotationNumber: `QT-${timestamp}-01`,
    items: [{
      id: 'item_1',
      productId: solarPanel.id,
      productName: solarPanel.name,
      quantity: qty,
      unitPrice,
      discount: 0,
      discountAmount: 0,
      taxRate: 12,
      taxableAmount: subtotal,
      taxAmount,
      total: grandTotal,
    }],
    quantity: qty,
    subtotal,
    totalDiscount: 0,
    taxableAmount: subtotal,
    totalTax: taxAmount,
    total: grandTotal,
    deliveryAddress: 'GIDC Sanand Phase II, Ahmedabad, Gujarat',
    expectedDeliveryDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
    assignedSalespersonId: currentUser.uid,
    assignedSalespersonName: currentUser.name,
    status: 'CONFIRMED',
    stockStatus: 'UNCHECKED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: currentUser.uid,
  });

  // Reserve stock atomically
  await inventoryService.reserveStockForSalesOrder({
    organizationId: orgId,
    salesOrderId: soId,
    salesOrderNumber: soNumber,
    locationId: mainWarehouse.id,
    items: [{ productId: solarPanel.id, quantity: qty }],
  }, currentUser);

  const locStockAfterRes = await inventoryService.getLocationStock(orgId, solarPanel.id, mainWarehouse.id);
  console.log(`✔ Stock Reserved: Physical=${locStockAfterRes?.physicalStock}, Reserved=${locStockAfterRes?.reservedStock}, Available=${locStockAfterRes?.availableStock}`);
  assert.equal(locStockAfterRes?.physicalStock, 100);
  assert.equal(locStockAfterRes?.reservedStock, 20);
  assert.equal(locStockAfterRes?.availableStock, 80);

  // =========================================================================
  // TEST 3: PARTIAL DISPATCH (DISPATCH 12 OF 20 UNITS)
  // =========================================================================
  console.log('\n--- Step 3: Partial Dispatch (Dispatch 12 of 20 Units) ---');
  const dispatch1 = await dispatchService.createDispatch({
    organizationId: orgId,
    salesOrderId: soId,
    locationId: mainWarehouse.id,
    dispatchDate: new Date().toISOString().split('T')[0],
    transportDetails: {
      transporterName: 'VRL Solar Logistics Express',
      vehicleNumber: 'GJ-01-AB-9876',
      driverName: 'Ramesh Patel',
      driverPhone: '+91 98980 11223',
      lrNumber: 'VRL-BL-4455',
    },
    trackingNumber: 'EWB-2426-88990011',
    items: [{
      productId: solarPanel.id,
      dispatchQuantity: 12, // 12 of 20 dispatched
    }],
    remarks: 'Consignment Phase 1 - 12 Modules Dispatched',
  }, currentUser, true); // autoConfirm = true -> triggers atomic stock reduction!

  console.log(`✔ Dispatch Created & Confirmed: ${dispatch1.dispatchNumber} (Status: ${dispatch1.status})`);
  console.log(`   Dispatched: ${dispatch1.totalQuantity}, Pending for Order: ${dispatch1.pendingQuantity}`);
  assert.equal(dispatch1.totalQuantity, 12);
  assert.equal(dispatch1.pendingQuantity, 8); // 20 - 12 = 8 remaining

  // Verify Atomic Stock Reduction:
  // Initial: Physical = 100, Reserved = 20, Available = 80
  // Dispatched: 12
  // After: Physical = 88 (100 - 12), Reserved = 8 (20 - 12), Available = 80 (88 - 8)
  const locStockAfterDsp1 = await inventoryService.getLocationStock(orgId, solarPanel.id, mainWarehouse.id);
  const prodAfterDsp1 = await inventoryService.getProductById(solarPanel.id);
  console.log(`✔ Atomic Stock Reduction Verified:`);
  console.log(`   Physical Stock: ${locStockAfterDsp1?.physicalStock} (Reduced from 100 to 88)`);
  console.log(`   Reserved Stock: ${locStockAfterDsp1?.reservedStock} (Reduced from 20 to 8)`);
  console.log(`   Available Stock: ${locStockAfterDsp1?.availableStock} (Available = Physical - Reserved = 80)`);

  assert.equal(locStockAfterDsp1?.physicalStock, 88);
  assert.equal(locStockAfterDsp1?.reservedStock, 8);
  assert.equal(locStockAfterDsp1?.availableStock, 80);
  assert.equal(prodAfterDsp1?.totalPhysicalStock, 88);
  assert.equal(prodAfterDsp1?.totalReservedStock, 8);
  assert.equal(prodAfterDsp1?.totalAvailableStock, 80);

  // Check Sales Order status is PARTIALLY_DISPATCHED
  const soSnapAfterDsp1 = await getDoc(soDocRef);
  console.log(`✔ Sales Order Status: ${soSnapAfterDsp1.data()?.status}, Stock Status: ${soSnapAfterDsp1.data()?.stockStatus}`);
  assert.equal(soSnapAfterDsp1.data()?.status, 'PARTIALLY_DISPATCHED');
  assert.equal(soSnapAfterDsp1.data()?.stockStatus, 'PARTIALLY_RESERVED');

  // Verify Audit Ledger has DISPATCH movement
  const movements = await inventoryService.getStockMovements(orgId, 5);
  const dspMovement = movements.find(m => m.movementType === 'DISPATCH' && m.productId === solarPanel.id);
  assert.ok(dspMovement, 'Audit ledger must log DISPATCH movement');
  console.log(`✔ Audit Ledger Movement: ${dspMovement.movementNumber} (Type: ${dspMovement.movementType}, Qty: ${dspMovement.quantity})`);
  assert.equal(dspMovement.quantity, 12);
  assert.equal(dspMovement.beforeQuantity, 100);
  assert.equal(dspMovement.afterQuantity, 88);

  // =========================================================================
  // TEST 4: TAX INVOICE CREATION FOR DISPATCH 1
  // =========================================================================
  console.log('\n--- Step 4: Tax Invoice Creation for Dispatch 1 (12 Units) ---');
  const dsp1Subtotal = 12 * unitPrice; // 156,000
  const dsp1Tax = (dsp1Subtotal * 12) / 100; // 18,720
  const dsp1GrandTotal = dsp1Subtotal + dsp1Tax; // 174,720

  const invoice1 = await billingService.createInvoice({
    organizationId: orgId,
    invoiceType: 'TAX_INVOICE',
    salesOrderId: soId,
    salesOrderNumber: soNumber,
    dispatchId: dispatch1.id,
    dispatchNumber: dispatch1.dispatchNumber,
    customerId,
    customerName: 'Gujarat Solar Greenfields EPC Ltd',
    customerGstin: '24AABCG1234F1Z9',
    billingAddress: '404, Adani Corporate House, Ahmedabad',
    items: [{
      productId: solarPanel.id,
      productName: solarPanel.name,
      hsnSacCode: '85414300',
      quantity: 12,
      unitPrice,
      taxRate: 12,
    }],
  }, currentUser);

  console.log(`✔ Tax Invoice Created: ${invoice1.invoiceNumber}`);
  console.log(`   Type: ${invoice1.invoiceType}`);
  console.log(`   Subtotal: ₹${invoice1.subtotal}, Tax: ₹${invoice1.tax}, Grand Total: ₹${invoice1.grandTotal}`);
  console.log(`   Initial Paid: ₹${invoice1.paidAmount}, Outstanding: ₹${invoice1.outstandingAmount}`);
  console.log(`   Payment Status: ${invoice1.paymentStatus}`);

  assert.equal(invoice1.grandTotal, dsp1GrandTotal);
  assert.equal(invoice1.paidAmount, 0);
  assert.equal(invoice1.outstandingAmount, dsp1GrandTotal);
  assert.equal(invoice1.paymentStatus, 'UNPAID');
  assert.ok(invoice1.invoiceNumber.startsWith('INV-'));

  // =========================================================================
  // TEST 5: PREVENT DUPLICATE INVOICE CREATION
  // =========================================================================
  console.log('\n--- Step 5: Duplicate Invoice Creation Rejection Test ---');
  let duplicateBlocked = false;
  try {
    await billingService.createInvoice({
      organizationId: orgId,
      invoiceType: 'TAX_INVOICE',
      salesOrderId: soId,
      salesOrderNumber: soNumber,
      dispatchId: dispatch1.id, // SAME DISPATCH!
      dispatchNumber: dispatch1.dispatchNumber,
      customerId,
      customerName: 'Gujarat Solar Greenfields EPC Ltd',
      items: [{
        productId: solarPanel.id,
        productName: solarPanel.name,
        quantity: 12,
        unitPrice,
        taxRate: 12,
      }],
    }, currentUser);
  } catch (err: any) {
    if (err instanceof DuplicateInvoiceError) {
      duplicateBlocked = true;
      console.log(`✔ Duplicate invoice successfully rejected by backend logic:`);
      console.log(`   Reason: "${err.message}"`);
    } else {
      console.error('Unexpected error:', err);
    }
  }
  assert.ok(duplicateBlocked, 'System MUST reject duplicate tax invoice generation for same dispatch');

  // =========================================================================
  // TEST 6: PARTIAL PAYMENT (₹74,720 OF ₹174,720)
  // =========================================================================
  console.log('\n--- Step 6: Partial Payment Recording (₹74,720) ---');
  const partPayment = await billingService.recordPayment({
    organizationId: orgId,
    invoiceId: invoice1.id,
    amount: 74720,
    paymentMode: 'BANK_TRANSFER',
    referenceNumber: 'HDFC-NEFT-99887766',
    remarks: 'Advance tranche payment via HDFC Bank NEFT',
  }, currentUser);

  console.log(`✔ Payment 1 Recorded: ${partPayment.payment.receiptNumber}`);
  console.log(`   Amount: ₹${partPayment.payment.amount} (${partPayment.payment.paymentMode})`);
  console.log(`   Invoice Paid Amount: ₹${partPayment.invoice.paidAmount}`);
  console.log(`   Invoice Outstanding: ₹${partPayment.invoice.outstandingAmount}`);
  console.log(`   Invoice Status: ${partPayment.invoice.status}, Payment Status: ${partPayment.invoice.paymentStatus}`);

  assert.equal(partPayment.invoice.paidAmount, 74720);
  assert.equal(partPayment.invoice.outstandingAmount, 100000); // 174,720 - 74,720 = 100,000
  assert.equal(partPayment.invoice.status, 'PARTIALLY_PAID');
  assert.equal(partPayment.invoice.paymentStatus, 'PARTIALLY_PAID');

  // Verify Audit Log entry created
  assert.equal(partPayment.audit.amount, 74720);
  assert.equal(partPayment.audit.previousOutstanding, 174720);
  assert.equal(partPayment.audit.newOutstanding, 100000);
  console.log(`✔ Payment Audit Log Verified: previousOutstanding=₹${partPayment.audit.previousOutstanding} -> newOutstanding=₹${partPayment.audit.newOutstanding}`);

  // =========================================================================
  // TEST 7: OVERPAYMENT REJECTION (TRY PAYING ₹150,000 WHEN OUTSTANDING IS ₹100,000)
  // =========================================================================
  console.log('\n--- Step 7: Overpayment Rejection Test (Attempt ₹150,000 vs ₹100,000 Outstanding) ---');
  let overpaymentBlocked = false;
  try {
    await billingService.recordPayment({
      organizationId: orgId,
      invoiceId: invoice1.id,
      amount: 150000, // Exceeds 100,000
      paymentMode: 'UPI',
      referenceNumber: 'UPI-TXN-112233',
    }, currentUser);
  } catch (err: any) {
    if (err instanceof OverpaymentError) {
      overpaymentBlocked = true;
      console.log(`✔ Overpayment successfully rejected by transaction assertion:`);
      console.log(`   Reason: "${err.message}"`);
    } else {
      console.error('Unexpected error:', err);
    }
  }
  assert.ok(overpaymentBlocked, 'System MUST reject overpayment exceeding invoice outstanding balance');

  // =========================================================================
  // TEST 8: FULL PAYMENT (REMAINING ₹100,000) -> STATUS BECOMES 'PAID'
  // =========================================================================
  console.log('\n--- Step 8: Full Balance Payment (Remaining ₹100,000) ---');
  const fullPayment = await billingService.recordPayment({
    organizationId: orgId,
    invoiceId: invoice1.id,
    amount: 100000,
    paymentMode: 'NEFT_RTGS',
    referenceNumber: 'SBI-RTGS-55443322',
    remarks: 'Final balance clearance',
  }, currentUser);

  console.log(`✔ Payment 2 Recorded: ${fullPayment.payment.receiptNumber}`);
  console.log(`   Invoice Paid Amount: ₹${fullPayment.invoice.paidAmount}`);
  console.log(`   Invoice Outstanding: ₹${fullPayment.invoice.outstandingAmount}`);
  console.log(`   Invoice Status: ${fullPayment.invoice.status}, Payment Status: ${fullPayment.invoice.paymentStatus}`);

  assert.equal(fullPayment.invoice.paidAmount, 174720);
  assert.equal(fullPayment.invoice.outstandingAmount, 0);
  assert.equal(fullPayment.invoice.status, 'PAID');
  assert.equal(fullPayment.invoice.paymentStatus, 'PAID');

  // =========================================================================
  // TEST 9: CUSTOMER OUTSTANDING VIEW & ACCOUNT LEDGER
  // =========================================================================
  console.log('\n--- Step 9: Customer Outstanding View & Account Ledger Verification ---');
  const outstandingSummary = await billingService.getCustomerOutstanding(orgId, customerId);
  console.log(`✔ Outstanding Summary:`);
  console.log(`   Total Invoiced: ₹${outstandingSummary.totalInvoiced}`);
  console.log(`   Total Paid: ₹${outstandingSummary.totalPaid}`);
  console.log(`   Total Outstanding: ₹${outstandingSummary.totalOutstanding}`);
  assert.equal(outstandingSummary.totalInvoiced, 174720);
  assert.equal(outstandingSummary.totalPaid, 174720);
  assert.equal(outstandingSummary.totalOutstanding, 0);

  const accountLedger = await billingService.getCustomerAccountLedger(orgId, customerId);
  console.log(`✔ Customer Account Ledger:`);
  console.log(`   Customer: ${accountLedger.customerName}`);
  console.log(`   Invoices Count: ${accountLedger.invoicesCount}`);
  console.log(`   Dispatches Count: ${accountLedger.dispatchesCount}`);
  console.log(`   Payments Count: ${accountLedger.paymentsCount}`);
  assert.equal(accountLedger.invoicesCount, 1);
  assert.equal(accountLedger.dispatchesCount, 1);
  assert.equal(accountLedger.paymentsCount, 2);

  // =========================================================================
  // TEST 10: CANCELLED INVOICE HANDLING & RULES
  // =========================================================================
  console.log('\n--- Step 10: Cancelled Invoice Handling & Guards ---');
  // Attempting to cancel invoice1 (which has payments recorded) must fail
  let paidCancelBlocked = false;
  try {
    await billingService.cancelInvoice(invoice1.id, 'Customer requested cancellation', currentUser);
  } catch (err: any) {
    if (err instanceof BillingError) {
      paidCancelBlocked = true;
      console.log(`✔ Paid invoice cancellation correctly blocked (requires Credit Note):`);
      console.log(`   "${err.message}"`);
    }
  }
  assert.ok(paidCancelBlocked, 'Cannot cancel an invoice with recorded payments');

  // Create an unpaid proforma/tax invoice and cancel it cleanly
  const unpaidInv = await billingService.createInvoice({
    organizationId: orgId,
    invoiceType: 'PROFORMA',
    salesOrderId: soId,
    salesOrderNumber: soNumber,
    customerId,
    customerName: 'Gujarat Solar Greenfields EPC Ltd',
    items: [{
      productName: 'Solar Mounting Hardware Pack',
      quantity: 5,
      unitPrice: 2000,
      taxRate: 18,
    }],
  }, currentUser);

  const cancelledInv = await billingService.cancelInvoice(unpaidInv.id, 'Proforma replaced with updated quotation', currentUser);
  console.log(`✔ Unpaid Invoice cancelled successfully: ${cancelledInv.invoiceNumber} (Status: ${cancelledInv.status})`);
  assert.equal(cancelledInv.status, 'CANCELLED');
  assert.equal(cancelledInv.paymentStatus, 'CANCELLED');
  assert.equal(cancelledInv.outstandingAmount, 0);

  // Attempting to record payment on a cancelled invoice must fail
  let paymentOnCancelledBlocked = false;
  try {
    await billingService.recordPayment({
      organizationId: orgId,
      invoiceId: cancelledInv.id,
      amount: 1000,
      paymentMode: 'CASH',
      referenceNumber: 'CASH-001',
    }, currentUser);
  } catch (err: any) {
    if (err instanceof BillingError) {
      paymentOnCancelledBlocked = true;
      console.log(`✔ Payment on cancelled invoice correctly blocked: "${err.message}"`);
    }
  }
  assert.ok(paymentOnCancelledBlocked, 'Cannot record payment on a CANCELLED invoice');

  // =========================================================================
  // TEST 11: DISPATCH DELIVERY STATUS TRANSITION
  // =========================================================================
  console.log('\n--- Step 11: Dispatch Mark as Delivered ---');
  const deliveredDsp = await dispatchService.markDelivered(dispatch1.id, currentUser);
  console.log(`✔ Dispatch Delivered: ${deliveredDsp.dispatchNumber} (Status: ${deliveredDsp.status})`);
  assert.equal(deliveredDsp.status, 'DELIVERED');
  assert.equal(deliveredDsp.deliveredQuantity, 12);

  console.log('\n========================================================================');
  console.log('🎉 ALL DISPATCH, INVOICE, PAYMENT & OUTSTANDING TESTS PASSED!');
  console.log('========================================================================\n');
  process.exit(0);
}

runDispatchAndBillingTests().catch((err) => {
  console.error('\n❌ TEST SUITE FAILED:', err);
  process.exit(1);
});
