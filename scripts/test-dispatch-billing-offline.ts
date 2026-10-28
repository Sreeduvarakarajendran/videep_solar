import assert from 'node:assert';
import type { 
  SalesOrder, 
  Dispatch, 
  Invoice, 
  PaymentReceipt, 
  InvoiceType, 
  InvoiceStatus, 
  PaymentStatus, 
  PaymentMode, 
  CustomerOutstandingItem, 
  CustomerAccountLedger, 
  PaymentAuditEntry 
} from '../src/types/billing.types.ts';
import type { Product, Location, LocationStock, StockMovement } from '../src/types/inventory.types.ts';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — DISPATCH, BILLING & PAYMENT VERIFICATION');
console.log('    ATOMIC STOCK REDUCTION, CONTROLLED INVOICING & PAYMENT INTEGRITY');
console.log('========================================================================\n');

const orgId = 'org_videep_solar_main';
const userAdmin = { uid: 'usr_admin', name: 'Logistics & Finance Lead' };

// In-Memory Database Store simulating Firestore collections
const store = {
  products: new Map<string, Product>(),
  locationStocks: new Map<string, LocationStock>(),
  salesOrders: new Map<string, SalesOrder>(),
  dispatches: new Map<string, Dispatch>(),
  invoices: new Map<string, Invoice>(),
  payments: new Map<string, PaymentReceipt>(),
  stockMovements: [] as StockMovement[],
  paymentAudits: [] as PaymentAuditEntry[],
  invoiceSequences: new Map<string, number>(), // Prefix -> Current Sequence Counter
};

function getLocStockKey(pId: string, lId: string): string {
  return `${orgId}_${pId}_${lId}`;
}

// Atomic controlled numbering engine
function generateControlledDocNumber(prefix: 'INV' | 'DSP' | 'RCT' | 'CRN' | 'DBN', year = 2026): string {
  const key = `${prefix}-${year}`;
  const current = store.invoiceSequences.get(key) || 0;
  const next = current + 1;
  store.invoiceSequences.set(key, next);
  return `${prefix}-${year}-${String(next).padStart(5, '0')}`;
}

// -----------------------------------------------------------------------------
// ENGINE FUNCTIONS (Simulating Backend Transactions)
// -----------------------------------------------------------------------------

// 1. Dispatch Creation & Atomic Stock Reduction
function executeDispatchWithStockReduction(
  soId: string,
  locationId: string,
  items: Array<{ productId: string; dispatchQuantity: number }>,
  transport: { transporterName: string; vehicleNumber: string; trackingNumber: string }
): Dispatch {
  const so = store.salesOrders.get(soId);
  if (!so) throw new Error('Sales Order not found');

  const dispatchNumber = generateControlledDocNumber('DSP');
  const dispatchItems: Dispatch['items'] = [];
  let totalDispatched = 0;

  for (const it of items) {
    const prod = store.products.get(it.productId);
    if (!prod) throw new Error(`Product ${it.productId} not found`);

    const locStockKey = getLocStockKey(it.productId, locationId);
    const locStock = store.locationStocks.get(locStockKey);
    if (!locStock) throw new Error('Location stock not found');

    if (locStock.physicalStock < it.dispatchQuantity) {
      throw new Error(`Insufficient physical stock for ${prod.name}. Available on hand: ${locStock.physicalStock}`);
    }

    // Atomic Stock Reduction Formula:
    // Physical stock reduces by dispatchQuantity
    // Reserved stock reduces by dispatchQuantity
    // Available stock = newPhysical - newReserved
    const beforePhysical = locStock.physicalStock;
    const newPhysical = locStock.physicalStock - it.dispatchQuantity;
    const newReserved = Math.max(0, locStock.reservedStock - it.dispatchQuantity);
    const newAvailable = newPhysical - newReserved;

    if (newAvailable < 0) {
      throw new Error('Critical Invariant Violation: Available stock cannot be negative');
    }

    locStock.physicalStock = newPhysical;
    locStock.reservedStock = newReserved;
    locStock.availableStock = newAvailable;
    locStock.updatedAt = new Date().toISOString();

    // Update aggregated product stock
    prod.totalPhysicalStock -= it.dispatchQuantity;
    prod.totalReservedStock = Math.max(0, prod.totalReservedStock - it.dispatchQuantity);
    prod.totalAvailableStock = prod.totalPhysicalStock - prod.totalReservedStock;

    // Record Stock Movement
    store.stockMovements.push({
      id: `mov_${Date.now()}_${it.productId}`,
      organizationId: orgId,
      movementNumber: `MOV-${Date.now().toString().slice(-6)}`,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      locationId,
      locationName: 'Main Warehouse',
      quantity: it.dispatchQuantity,
      beforeQuantity: beforePhysical,
      afterQuantity: newPhysical,
      movementType: 'DISPATCH',
      referenceDocument: {
        type: 'SALES_ORDER',
        id: so.id,
        documentNumber: so.salesOrderNumber,
      },
      userId: userAdmin.uid,
      userName: userAdmin.name,
      timestamp: new Date().toISOString(),
      remarks: `Stock dispatched for order ${so.salesOrderNumber}`,
      createdAt: new Date().toISOString(),
    });

    const orderedItem = so.items.find(i => (i.productId || i.id) === it.productId);
    const orderedQty = orderedItem ? orderedItem.quantity : it.dispatchQuantity;

    dispatchItems.push({
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      orderedQuantity: orderedQty,
      dispatchQuantity: it.dispatchQuantity,
      deliveredQuantity: 0,
      pendingQuantity: Math.max(0, orderedQty - it.dispatchQuantity),
    });

    totalDispatched += it.dispatchQuantity;
  }

  const isPartial = totalDispatched < so.quantity;
  so.status = isPartial ? 'PARTIALLY_DISPATCHED' : 'DISPATCHED';
  so.stockStatus = isPartial ? 'PARTIALLY_RESERVED' : 'FULFILLED';
  so.updatedAt = new Date().toISOString();

  const dispatchRecord: Dispatch = {
    id: `dsp_${Date.now()}`,
    organizationId: orgId,
    dispatchNumber,
    salesOrderId: so.id,
    salesOrderNumber: so.salesOrderNumber,
    customerId: so.customerId,
    customerName: so.customerName,
    locationId,
    locationName: 'Main Warehouse',
    dispatchDate: new Date().toISOString().split('T')[0],
    transporterName: transport.transporterName,
    vehicleNumber: transport.vehicleNumber,
    trackingNumber: transport.trackingNumber,
    items: dispatchItems,
    totalQuantity: totalDispatched,
    deliveredQuantity: 0,
    pendingQuantity: Math.max(0, so.quantity - totalDispatched),
    remarks: isPartial ? 'Consignment Tranche 1 - Partial Dispatch' : 'Complete Consignment Dispatched',
    status: 'DISPATCHED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: userAdmin.uid,
    createdByName: userAdmin.name,
  };

  store.dispatches.set(dispatchRecord.id, dispatchRecord);
  return dispatchRecord;
}

// 2. Invoice Generation with Duplicate Prevention & Controlled Numbering
function createInvoice(
  input: {
    invoiceType: InvoiceType;
    salesOrderId: string;
    dispatchId?: string;
    customerId: string;
    customerName: string;
    items: Array<{ productId: string; productName: string; quantity: number; unitPrice: number; taxRate: number }>;
  }
): Invoice {
  // DUPLICATE INVOICE CHECK
  if (input.dispatchId) {
    const existing = Array.from(store.invoices.values()).find(
      inv => inv.dispatchId === input.dispatchId && inv.status !== 'CANCELLED'
    );
    if (existing) {
      throw new Error(`DuplicateInvoiceError: Invoice ${existing.invoiceNumber} already exists for dispatch ${input.dispatchId}.`);
    }
  }

  let subtotal = 0;
  let totalTax = 0;
  const billingItems = input.items.map((it, idx) => {
    const lineSubtotal = it.quantity * it.unitPrice;
    const lineTax = (lineSubtotal * it.taxRate) / 100;
    const lineTotal = lineSubtotal + lineTax;
    subtotal += lineSubtotal;
    totalTax += lineTax;
    return {
      id: `item_${idx + 1}`,
      productId: it.productId,
      productName: it.productName,
      quantity: it.quantity,
      unitPrice: it.unitPrice,
      discount: 0,
      discountAmount: 0,
      taxRate: it.taxRate,
      taxableAmount: lineSubtotal,
      taxAmount: lineTax,
      total: lineTotal,
    };
  });

  const grandTotal = subtotal + totalTax;
  const prefix = input.invoiceType === 'CREDIT_NOTE' ? 'CRN' : input.invoiceType === 'DEBIT_NOTE' ? 'DBN' : 'INV';
  const invoiceNumber = generateControlledDocNumber(prefix);

  const invoice: Invoice = {
    id: `inv_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
    organizationId: orgId,
    invoiceNumber,
    invoiceType: input.invoiceType,
    salesOrderId: input.salesOrderId,
    dispatchId: input.dispatchId,
    customerId: input.customerId,
    customerName: input.customerName,
    invoiceDate: new Date().toISOString().split('T')[0],
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().split('T')[0],
    items: billingItems,
    subtotal,
    totalDiscount: 0,
    taxableAmount: subtotal,
    totalTax,
    taxBreakup: { cgst: totalTax / 2, sgst: totalTax / 2, igst: 0, totalTax },
    roundOff: 0,
    grandTotal,
    paidAmount: 0,
    outstandingAmount: grandTotal,
    paymentStatus: 'UNPAID',
    status: 'ISSUED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: userAdmin.uid,
    createdByName: userAdmin.name,
  };

  store.invoices.set(invoice.id, invoice);
  return invoice;
}

// 3. Payment Processing with Overpayment Prevention & Audit Logging
function recordPayment(input: {
  invoiceId: string;
  amount: number;
  paymentMode: PaymentMode;
  referenceNumber: string;
  remarks?: string;
}): { payment: PaymentReceipt; invoice: Invoice; audit: PaymentAuditEntry } {
  const inv = store.invoices.get(input.invoiceId);
  if (!inv) throw new Error('Invoice not found');
  if (inv.status === 'CANCELLED') throw new Error(`Cannot record payment on a CANCELLED invoice (${inv.invoiceNumber})`);

  if (input.amount <= 0) throw new Error('Payment amount must be greater than zero');

  // OVERPAYMENT REJECTION
  if (input.amount > inv.outstandingAmount) {
    throw new Error(`OverpaymentError: Payment amount ₹${input.amount} exceeds outstanding ₹${inv.outstandingAmount}.`);
  }

  const previousPaid = inv.paidAmount;
  const previousOutstanding = inv.outstandingAmount;

  const newPaidAmount = inv.paidAmount + input.amount;
  const newOutstanding = Math.max(0, inv.grandTotal - newPaidAmount);

  inv.paidAmount = newPaidAmount;
  inv.outstandingAmount = newOutstanding;
  inv.paymentStatus = newOutstanding === 0 ? 'PAID' : 'PARTIALLY_PAID';
  inv.status = newOutstanding === 0 ? 'PAID' : 'PARTIALLY_PAID';
  inv.updatedAt = new Date().toISOString();

  const receiptNumber = generateControlledDocNumber('RCT');
  const payment: PaymentReceipt = {
    id: `pay_${Date.now()}`,
    organizationId: orgId,
    receiptNumber,
    customerId: inv.customerId,
    customerName: inv.customerName,
    invoiceId: inv.id,
    invoiceNumber: inv.invoiceNumber,
    salesOrderId: inv.salesOrderId,
    amount: input.amount,
    paymentDate: new Date().toISOString().split('T')[0],
    paymentMode: input.paymentMode,
    referenceNumber: input.referenceNumber,
    remarks: input.remarks || '',
    receivedBy: userAdmin.uid,
    receivedByName: userAdmin.name,
    clearingStatus: 'CLEARED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: userAdmin.uid,
    createdByName: userAdmin.name,
  };
  store.payments.set(payment.id, payment);

  // Append Audit Record
  const audit: PaymentAuditEntry = {
    id: `audit_${Date.now()}`,
    paymentId: payment.id,
    receiptNumber: payment.receiptNumber,
    invoiceId: inv.id,
    invoiceNumber: inv.invoiceNumber,
    customerId: inv.customerId,
    customerName: inv.customerName,
    amount: input.amount,
    paymentMode: input.paymentMode,
    referenceNumber: input.referenceNumber,
    recordedBy: userAdmin.uid,
    recordedByName: userAdmin.name,
    recordedAt: new Date().toISOString(),
    previousPaidAmount: previousPaid,
    newPaidAmount,
    previousOutstanding,
    newOutstanding,
    status: inv.paymentStatus,
    timestamp: new Date().toISOString(),
  };
  store.paymentAudits.push(audit);

  return { payment, invoice: inv, audit };
}

// -----------------------------------------------------------------------------
// VERIFICATION TEST RUNNER
// -----------------------------------------------------------------------------
async function runTests() {
  console.log('--- Step 1: Inventory Setup & Sales Order with Reserved Stock ---');
  // Seed Product: 100 panels at Main Warehouse
  const solarPanel: Product = {
    id: 'prd_waaree_550',
    organizationId: orgId,
    sku: 'SOL-550-WAAREE',
    name: 'Waaree 550W Mono PERC Bifacial Solar Panel',
    category: 'Solar Panels',
    categoryId: 'cat_panels',
    description: 'High efficiency bifacial module',
    unit: 'NOS',
    purchasePrice: 10500,
    sellingPrice: 13000,
    taxRate: 12,
    minStock: 10,
    reorderLevel: 25,
    active: true,
    status: 'ACTIVE',
    totalPhysicalStock: 100,
    totalReservedStock: 20, // 20 units reserved for this Sales Order
    totalAvailableStock: 80,
    totalDamagedStock: 0,
    totalInTransitStock: 0,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: userAdmin.uid,
  };
  store.products.set(solarPanel.id, solarPanel);

  store.locationStocks.set(getLocStockKey(solarPanel.id, 'loc_wh_main'), {
    id: getLocStockKey(solarPanel.id, 'loc_wh_main'),
    organizationId: orgId,
    productId: solarPanel.id,
    productName: solarPanel.name,
    sku: solarPanel.sku,
    locationId: 'loc_wh_main',
    locationName: 'Main Warehouse',
    physicalStock: 100,
    reservedStock: 20,
    availableStock: 80,
    damagedStock: 0,
    inTransitStock: 0,
    updatedAt: new Date().toISOString(),
  });

  // Sales Order for 20 units
  const salesOrder: SalesOrder = {
    id: 'so_2026_001',
    organizationId: orgId,
    salesOrderNumber: 'SO-2026-00001',
    customerId: 'cust_greenfield',
    customerName: 'Gujarat Solar Greenfields EPC Ltd',
    customerPhone: '+91 98250 99887',
    customerGstin: '24AABCG1234F1Z9',
    quotationId: 'qt_001',
    quotationNumber: 'QT-2026-00001',
    items: [{
      productId: solarPanel.id,
      productName: solarPanel.name,
      quantity: 20,
      unitPrice: 13000,
      discountAmount: 0,
      taxRate: 12,
      taxableAmount: 260000,
      taxAmount: 31200,
      total: 291200,
    }],
    quantity: 20,
    subtotal: 260000,
    totalDiscount: 0,
    taxableAmount: 260000,
    totalTax: 31200,
    total: 291200,
    deliveryAddress: 'GIDC Sanand Phase II, Ahmedabad, Gujarat',
    expectedDeliveryDate: '2026-11-15',
    assignedSalespersonId: userAdmin.uid,
    assignedSalespersonName: userAdmin.name,
    status: 'CONFIRMED',
    stockStatus: 'RESERVED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: userAdmin.uid,
  };
  store.salesOrders.set(salesOrder.id, salesOrder);

  console.log(`✔ Step 1.1: Sales Order #SO-2026-00001 created for 20 units. Stock: Physical=100, Reserved=20, Available=80.`);

  // =========================================================================
  // TEST 2: PARTIAL DISPATCH (12 of 20 Units) & ATOMIC STOCK REDUCTION
  // =========================================================================
  console.log('\n--- Step 2: Partial Dispatch & Atomic Stock Reduction ---');
  const dispatch1 = executeDispatchWithStockReduction(
    salesOrder.id,
    'loc_wh_main',
    [{ productId: solarPanel.id, dispatchQuantity: 12 }],
    {
      transporterName: 'VRL Solar Logistics Express',
      vehicleNumber: 'GJ-01-AB-9876',
      trackingNumber: 'EWB-2026-88990011',
    }
  );

  assert.strictEqual(dispatch1.totalQuantity, 12);
  assert.strictEqual(dispatch1.pendingQuantity, 8, 'Pending quantity must be 8 (20 - 12)');
  assert.strictEqual(salesOrder.status, 'PARTIALLY_DISPATCHED');
  assert.strictEqual(salesOrder.stockStatus, 'PARTIALLY_RESERVED');

  const locStock = store.locationStocks.get(getLocStockKey(solarPanel.id, 'loc_wh_main'))!;
  console.log(`✔ Dispatch 1 Created: ${dispatch1.dispatchNumber} (Dispatched: 12, Pending: 8)`);
  console.log(`✔ Post-Dispatch Stock Verification:`);
  console.log(`   Physical Stock: ${locStock.physicalStock} (Reduced from 100 to 88)`);
  console.log(`   Reserved Stock: ${locStock.reservedStock} (Reduced from 20 to 8)`);
  console.log(`   Available Stock: ${locStock.availableStock} (Available = Physical - Reserved = 88 - 8 = 80)`);

  assert.strictEqual(locStock.physicalStock, 88);
  assert.strictEqual(locStock.reservedStock, 8);
  assert.strictEqual(locStock.availableStock, 80);
  assert(store.stockMovements.some(m => m.movementType === 'DISPATCH' && m.quantity === 12));

  // =========================================================================
  // TEST 3: TAX INVOICE GENERATION & CONTROLLED GAPLESS NUMBERING
  // =========================================================================
  console.log('\n--- Step 3: Tax Invoice Creation with Controlled Gapless Numbering ---');
  const invoice1 = createInvoice({
    invoiceType: 'TAX_INVOICE',
    salesOrderId: salesOrder.id,
    dispatchId: dispatch1.id,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    items: [{
      productId: solarPanel.id,
      productName: solarPanel.name,
      quantity: 12,
      unitPrice: 13000,
      taxRate: 12,
    }],
  });

  // Expected Grand Total: (12 * 13000) = 156,000 + 12% GST (18,720) = 174,720
  assert.strictEqual(invoice1.invoiceNumber, 'INV-2026-00001', 'Must match gapless controlled format');
  assert.strictEqual(invoice1.subtotal, 156000);
  assert.strictEqual(invoice1.totalTax, 18720);
  assert.strictEqual(invoice1.grandTotal, 174720);
  assert.strictEqual(invoice1.paidAmount, 0);
  assert.strictEqual(invoice1.outstandingAmount, 174720);
  assert.strictEqual(invoice1.paymentStatus, 'UNPAID');
  console.log(`✔ Tax Invoice Generated: ${invoice1.invoiceNumber} | Grand Total: ₹${invoice1.grandTotal.toLocaleString('en-IN')} | Status: ${invoice1.paymentStatus}`);

  // =========================================================================
  // TEST 4: DUPLICATE INVOICE PREVENTION
  // =========================================================================
  console.log('\n--- Step 4: Duplicate Invoice Prevention Test ---');
  let duplicateCaught = false;
  try {
    createInvoice({
      invoiceType: 'TAX_INVOICE',
      salesOrderId: salesOrder.id,
      dispatchId: dispatch1.id, // Trying to invoice the SAME dispatch again!
      customerId: salesOrder.customerId,
      customerName: salesOrder.customerName,
      items: [{ productId: solarPanel.id, productName: solarPanel.name, quantity: 12, unitPrice: 13000, taxRate: 12 }],
    });
  } catch (err: any) {
    if (err.message.includes('DuplicateInvoiceError')) {
      duplicateCaught = true;
      console.log(`✔ Caught expected duplicate rejection: "${err.message}"`);
    }
  }
  assert.strictEqual(duplicateCaught, true, 'Duplicate invoice creation MUST be strictly blocked');

  // =========================================================================
  // TEST 5: PARTIAL PAYMENT (₹74,720) & OUTSTANDING CALCULATION
  // =========================================================================
  console.log('\n--- Step 5: Partial Payment Processing & Outstanding Balance ---');
  const partPaymentRes = recordPayment({
    invoiceId: invoice1.id,
    amount: 74720,
    paymentMode: 'BANK_TRANSFER',
    referenceNumber: 'HDFC-NEFT-99887766',
    remarks: 'Advance tranche payment via NEFT',
  });

  assert.strictEqual(partPaymentRes.payment.receiptNumber, 'RCT-2026-00001');
  assert.strictEqual(partPaymentRes.invoice.paidAmount, 74720);
  assert.strictEqual(partPaymentRes.invoice.outstandingAmount, 100000, 'Outstanding must be 174,720 - 74,720 = 100,000');
  assert.strictEqual(partPaymentRes.invoice.paymentStatus, 'PARTIALLY_PAID');
  console.log(`✔ Partial Payment Recorded: ₹${partPaymentRes.payment.amount.toLocaleString('en-IN')} via ${partPaymentRes.payment.paymentMode}`);
  console.log(`   Invoice Paid: ₹${partPaymentRes.invoice.paidAmount.toLocaleString('en-IN')} | Outstanding: ₹${partPaymentRes.invoice.outstandingAmount.toLocaleString('en-IN')} | Status: ${partPaymentRes.invoice.paymentStatus}`);

  // Verify Payment Audit Entry
  assert.strictEqual(partPaymentRes.audit.amount, 74720);
  assert.strictEqual(partPaymentRes.audit.previousOutstanding, 174720);
  assert.strictEqual(partPaymentRes.audit.newOutstanding, 100000);
  console.log(`✔ Payment Audit Ledger entry verified.`);

  // =========================================================================
  // TEST 6: OVERPAYMENT REJECTION
  // =========================================================================
  console.log('\n--- Step 6: Overpayment Rejection Security Test ---');
  let overpaymentCaught = false;
  try {
    recordPayment({
      invoiceId: invoice1.id,
      amount: 150000, // Exceeds outstanding balance of 100,000!
      paymentMode: 'UPI',
      referenceNumber: 'UPI-TXN-112233',
    });
  } catch (err: any) {
    if (err.message.includes('OverpaymentError')) {
      overpaymentCaught = true;
      console.log(`✔ Caught expected overpayment rejection: "${err.message}"`);
    }
  }
  assert.strictEqual(overpaymentCaught, true, 'Payment exceeding outstanding balance MUST be rejected');

  // =========================================================================
  // TEST 7: FULL PAYMENT & AUTOMATIC STATUS CLOSURE
  // =========================================================================
  console.log('\n--- Step 7: Full Balance Payment (Remaining ₹100,000) ---');
  const fullPaymentRes = recordPayment({
    invoiceId: invoice1.id,
    amount: 100000,
    paymentMode: 'CHEQUE',
    referenceNumber: 'CHQ-554433',
    remarks: 'Final settlement cheque',
  });

  assert.strictEqual(fullPaymentRes.invoice.paidAmount, 174720);
  assert.strictEqual(fullPaymentRes.invoice.outstandingAmount, 0, 'Outstanding must be ₹0');
  assert.strictEqual(fullPaymentRes.invoice.paymentStatus, 'PAID');
  assert.strictEqual(fullPaymentRes.invoice.status, 'PAID');
  console.log(`✔ Full Payment Recorded: Outstanding = ₹${fullPaymentRes.invoice.outstandingAmount} | Status = ${fullPaymentRes.invoice.paymentStatus}`);

  // =========================================================================
  // TEST 8: INVOICE TYPES (PROFORMA, CREDIT NOTE, DEBIT NOTE, CANCELLED)
  // =========================================================================
  console.log('\n--- Step 8: Multi-Type Invoices (Proforma, Credit Note, Cancelled) ---');
  // 8.1 Proforma Invoice
  const proforma = createInvoice({
    invoiceType: 'PROFORMA_INVOICE',
    salesOrderId: salesOrder.id,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    items: [{ productId: solarPanel.id, productName: solarPanel.name, quantity: 8, unitPrice: 13000, taxRate: 12 }],
  });
  assert(proforma.invoiceNumber.startsWith('INV-'));
  assert.strictEqual(proforma.invoiceType, 'PROFORMA_INVOICE');
  console.log(`✔ Proforma Invoice Created: ${proforma.invoiceNumber} (${proforma.invoiceType})`);

  // 8.2 Credit Note
  const creditNote = createInvoice({
    invoiceType: 'CREDIT_NOTE',
    salesOrderId: salesOrder.id,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    items: [{ productId: solarPanel.id, productName: solarPanel.name, quantity: 1, unitPrice: 13000, taxRate: 12 }],
  });
  assert(creditNote.invoiceNumber.startsWith('CRN-'));
  assert.strictEqual(creditNote.invoiceType, 'CREDIT_NOTE');
  console.log(`✔ Credit Note Created: ${creditNote.invoiceNumber} (${creditNote.invoiceType})`);

  // 8.3 Cancelled Invoice Check
  proforma.status = 'CANCELLED';
  let paymentOnCancelledBlocked = false;
  try {
    recordPayment({
      invoiceId: proforma.id,
      amount: 10000,
      paymentMode: 'CASH',
      referenceNumber: 'CASH-001',
    });
  } catch (err: any) {
    paymentOnCancelledBlocked = true;
    console.log(`✔ Caught expected rejection on cancelled invoice: "${err.message}"`);
  }
  assert.strictEqual(paymentOnCancelledBlocked, true, 'Payment on CANCELLED invoice must be blocked');

  // =========================================================================
  // TEST 9: CUSTOMER OUTSTANDING VIEW & ACCOUNT LEDGER SUMMARY
  // =========================================================================
  console.log('\n--- Step 9: Customer Outstanding View & Account Ledger Telemetry ---');
  // Create another invoice that remains outstanding
  const invoice2 = createInvoice({
    invoiceType: 'TAX_INVOICE',
    salesOrderId: salesOrder.id,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    items: [{ productId: solarPanel.id, productName: solarPanel.name, quantity: 8, unitPrice: 13000, taxRate: 12 }],
  });
  // Invoice 2 grand total: (8 * 13000) = 104,000 + 12% = 116,480

  const customerInvoices = Array.from(store.invoices.values()).filter(
    i => i.customerId === salesOrder.customerId && i.invoiceType === 'TAX_INVOICE' && i.status !== 'CANCELLED'
  );
  const totalInvoiced = customerInvoices.reduce((sum, i) => sum + i.grandTotal, 0);
  const totalPaid = customerInvoices.reduce((sum, i) => sum + i.paidAmount, 0);
  const totalOutstanding = customerInvoices.reduce((sum, i) => sum + i.outstandingAmount, 0);

  console.log(`✔ Customer Account Ledger:`);
  console.log(`   Customer: ${salesOrder.customerName}`);
  console.log(`   Total Invoices: ${customerInvoices.length}`);
  console.log(`   Total Invoiced: ₹${totalInvoiced.toLocaleString('en-IN')}`);
  console.log(`   Total Paid: ₹${totalPaid.toLocaleString('en-IN')}`);
  console.log(`   Total Outstanding: ₹${totalOutstanding.toLocaleString('en-IN')}`);

  assert.strictEqual(totalOutstanding, 116480, 'Outstanding must match unpaid invoice 2 balance');
  assert.strictEqual(totalPaid, 174720, 'Total paid must match completed invoice 1');

  console.log('\n========================================================================');
  console.log('🎉 ALL DISPATCH, INVOICE, PAYMENT & OUTSTANDING TESTS PASSED 100%!');
  console.log('========================================================================\n');
}

runTests().catch(err => {
  console.error('Test Suite Failed:', err);
  process.exit(1);
});
