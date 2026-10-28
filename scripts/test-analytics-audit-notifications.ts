/**
 * Comprehensive Integration Test Suite for:
 * 1. Executive Dashboard live metrics & charts calculation
 * 2. All 24 enterprise reports across CRM, Sales, Inventory & Billing
 * 3. Immutable audit logging across the complete business lifecycle
 * 4. Real-time in-app notifications and Notification Center operations
 * 
 * Run with: npx tsx scripts/test-analytics-audit-notifications.ts
 */

import { crmService } from '../src/services/crmService';
import { quotationService } from '../src/services/quotationService';
import { inventoryService } from '../src/services/inventoryService';
import { dispatchService } from '../src/services/dispatchService';
import { billingService } from '../src/services/billingService';
import { auditService } from '../src/services/auditService';
import { notificationService } from '../src/services/notificationService';
import { analyticsService } from '../src/services/analyticsService';
import { reportService } from '../src/services/reportService';

import { auth, db } from '../src/lib/firebase';
import { 
  createUserWithEmailAndPassword, 
  signInWithEmailAndPassword 
} from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

const timestamp = Date.now();
const TEST_ORG_ID = `org_analytics_test_${timestamp}`;
const TEST_EMAIL = `analytics_tester_${timestamp}@videepsolar.com`;
const TEST_PASSWORD = `VideepAnalytics@${timestamp}`;

let TEST_USER = { uid: 'usr_director_001', name: 'Director Kumar', role: 'ADMIN' };
let TEST_SALES_REP = { uid: 'usr_rep_anita', name: 'Anita Sharma', role: 'SALES' };

async function runTestSuite() {
  console.log('================================================================');
  console.log('VIDEEP SOLAR SYSTEMS: ANALYTICS, REPORTS, AUDIT & NOTIFICATIONS');
  console.log(`Tenant Org ID: ${TEST_ORG_ID}`);
  console.log('================================================================\n');

  console.log('▶ STEP 0: Firebase Authentication & Admin Tenant Provisioning...');
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(auth, TEST_EMAIL, TEST_PASSWORD);
  } catch {
    userCred = await signInWithEmailAndPassword(auth, TEST_EMAIL, TEST_PASSWORD);
  }

  TEST_USER = {
    uid: userCred.user.uid,
    name: 'Director Kumar',
    role: 'ADMIN',
  };
  TEST_SALES_REP = {
    uid: userCred.user.uid,
    name: 'Anita Sharma',
    role: 'SALES',
  };

  // Seed organization & user profile document to satisfy firestore.rules
  await setDoc(doc(db, 'organizations', TEST_ORG_ID), {
    id: TEST_ORG_ID,
    name: 'Videep Solar Systems Pvt Ltd',
    legalName: 'Videep Solar Systems Private Limited',
    gstin: '33AAACV9876Q1Z2',
    pan: 'AAACV9876Q',
    email: TEST_EMAIL,
    phone: '+91 98421 00011',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    createdBy: TEST_USER.uid,
  });

  await setDoc(doc(db, 'users', TEST_USER.uid), {
    uid: TEST_USER.uid,
    organizationId: TEST_ORG_ID,
    email: TEST_EMAIL,
    name: TEST_USER.name,
    role: 'ADMIN',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  console.log(`  ✔ Authenticated as Admin (UID: ${TEST_USER.uid}) and tenant provisioned.\n`);

  // STEP 1: SEED DEPOT & CATEGORY
  console.log('▶ STEP 1: Seeding Multi-Depot Locations and Catalog...');
  const [locMain, locCoimbatore] = await inventoryService.seedDefaultLocations(TEST_ORG_ID);
  const categories = await inventoryService.seedDefaultCategories(TEST_ORG_ID);
  const panelCat = categories.find(c => c.name.includes('Panel')) || categories[0];
  const inverterCat = categories.find(c => c.name.includes('Inverter')) || categories[1];

  const panelProd = await inventoryService.createProduct({
    organizationId: TEST_ORG_ID,
    sku: `PANEL-550W-${Date.now().toString().slice(-4)}`,
    name: 'Waaree 550W Mono PERC Bifacial Solar Panel',
    categoryId: panelCat.id,
    category: panelCat.name,
    unit: 'NOS',
    purchasePrice: 11000,
    sellingPrice: 14500,
    taxRate: 12,
    minStock: 10,
    reorderLevel: 25,
    active: true,
  }, TEST_USER);

  const inverterProd = await inventoryService.createProduct({
    organizationId: TEST_ORG_ID,
    sku: `INV-10KW-${Date.now().toString().slice(-4)}`,
    name: 'Growatt 10kW On-Grid 3-Phase Solar Inverter',
    categoryId: inverterCat.id,
    category: inverterCat.name,
    unit: 'NOS',
    purchasePrice: 48000,
    sellingPrice: 65000,
    taxRate: 12,
    minStock: 2,
    reorderLevel: 5,
    active: true,
  }, TEST_USER);

  // Inward physical inventory
  await inventoryService.addStockInward({
    organizationId: TEST_ORG_ID,
    productId: panelProd.id,
    locationId: locMain.id,
    quantity: 100,
    remarks: 'GRN from Waaree Factory (@ ₹11000)',
  }, TEST_USER);

  await inventoryService.addStockInward({
    organizationId: TEST_ORG_ID,
    productId: inverterProd.id,
    locationId: locMain.id,
    quantity: 15,
    remarks: 'GRN from Growatt Logistics (@ ₹48000)',
  }, TEST_USER);
  console.log('  ✔ Products created and physical inventory stocked in Main Depot.\n');

  // STEP 2: CRM & LEAD WORKFLOW WITH AUDIT & NOTIFICATIONS
  console.log('▶ STEP 2: Creating CRM Leads & Assigning Representative...');
  const lead = await crmService.createLead({
    organizationId: TEST_ORG_ID,
    companyName: 'Apex Textiles Mills Ltd',
    contactPerson: 'Mr. Ramesh Chandran',
    phone: '9842100011',
    address: 'Avinashi Road',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641018',
    source: 'Website',
    productInterest: 'Commercial Rooftop 50kWp',
    requirement: '50kWp grid tied solar for textile processing unit',
    estimatedValue: 2400000,
    temperature: 'HOT',
    priority: 'HIGH',
    assignedTo: TEST_SALES_REP.uid,
    assignedToName: TEST_SALES_REP.name,
    remarks: 'Client has 4000 sqft shadow free roof.',
  }, TEST_USER);

  // Follow-up
  await crmService.createFollowUp({
    organizationId: TEST_ORG_ID,
    leadId: lead.id,
    leadName: lead.contactPerson,
    assignedTo: TEST_SALES_REP.uid,
    assignedToName: TEST_SALES_REP.name,
    type: 'Site Visit',
    scheduledAt: new Date().toISOString(),
    remarks: 'Site shading analysis & 3-phase LT meter inspection',
  }, TEST_SALES_REP);

  // Re-assign lead
  await crmService.assignLead(lead.id, TEST_SALES_REP.uid, TEST_SALES_REP.name, TEST_USER);

  // Transition Lead to WON -> provisions Customer & Opportunity
  const wonResult = await crmService.updateLeadStatus(lead.id, 'WON', TEST_SALES_REP);
  const customer = wonResult.customer!;
  console.log(`  ✔ Lead ${lead.leadNumber} created, assigned, and transitioned to WON.`);
  console.log(`  ✔ Customer Account ${customer.customerNumber} created.\n`);

  // STEP 3: QUOTATION & SALES ORDER WITH AUDIT & NOTIFICATIONS
  console.log('▶ STEP 3: Issuing Solar Quotation & Converting to Sales Order...');
  const quotation = await quotationService.createQuotation({
    organizationId: TEST_ORG_ID,
    customerId: customer.id,
    customerName: customer.name,
    customerPhone: customer.phone,
    customerAddress: customer.billingAddress.street,
    customerGstin: customer.gstin || '33AAACV9876Q1Z2',
    leadId: lead.id,
    leadNumber: lead.leadNumber,
    assignedSalespersonId: TEST_SALES_REP.uid,
    assignedSalespersonName: TEST_SALES_REP.name,
    validUntil: '2026-12-31',
    items: [
      {
        productId: panelProd.id,
        productName: panelProd.name,
        quantity: 50,
        unitPrice: 14500,
        discount: 0,
        taxRate: 12,
      },
      {
        productId: inverterProd.id,
        productName: inverterProd.name,
        quantity: 2,
        unitPrice: 65000,
        discount: 0,
        taxRate: 12,
      }
    ],
    termsAndConditions: 'Standard 25 years warranty on panels, 5 years on inverter.',
  }, TEST_SALES_REP);

  // Customer accepts quotation -> converts to Sales Order
  const conversion = await quotationService.acceptQuotationAndCreateSalesOrder(quotation.id, TEST_USER);
  const salesOrder = conversion.salesOrder;
  console.log(`  ✔ Quotation ${quotation.quotationNumber} issued and converted to Sales Order ${salesOrder.salesOrderNumber}.\n`);

  // STEP 4: STOCK RESERVATION
  console.log('▶ STEP 4: Atomic Stock Reservation for Sales Order...');
  await inventoryService.reserveStockForSalesOrder({
    organizationId: TEST_ORG_ID,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    locationId: locMain.id,
    items: [
      {
        productId: panelProd.id,
        quantity: 50,
      },
      {
        productId: inverterProd.id,
        quantity: 2,
      }
    ]
  }, TEST_USER);
  console.log(`  ✔ Stock locked atomically for Sales Order ${salesOrder.salesOrderNumber}.\n`);

  // STEP 5: DISPATCH EXECUTION
  console.log('▶ STEP 5: Creating and Confirming Dispatch...');
  const dispatch = await dispatchService.createDispatch({
    organizationId: TEST_ORG_ID,
    salesOrderId: salesOrder.id,
    locationId: locMain.id,
    dispatchDate: new Date().toISOString().slice(0, 10),
    transportDetails: {
      transporterName: 'VRL Solar Logistics',
      vehicleNumber: 'TN 38 BX 5432',
      driverName: 'Murugan K',
      driverPhone: '9842199887',
      lrNumber: 'LR-2026-9081',
    },
    items: [
      { productId: panelProd.id, dispatchQuantity: 50 },
      { productId: inverterProd.id, dispatchQuantity: 2 },
    ],
    remarks: 'Heavy consignment dispatched with protective foam packing.',
  }, TEST_USER, true); // autoConfirm = true
  console.log(`  ✔ Consignment ${dispatch.dispatchNumber} confirmed and stock deducted.\n`);

  // STEP 6: INVOICE & PAYMENT
  console.log('▶ STEP 6: Generating Tax Invoice and Recording Payment...');
  const invoice = await billingService.createInvoice({
    organizationId: TEST_ORG_ID,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    dispatchId: dispatch.id,
    customerId: customer.id,
    customerName: customer.name,
    invoiceType: 'TAX_INVOICE',
    invoiceDate: new Date().toISOString().slice(0, 10),
    dueDate: new Date(Date.now() + 15 * 86400000).toISOString().slice(0, 10),
    items: [
      {
        productId: panelProd.id,
        productName: panelProd.name,
        quantity: 50,
        unitPrice: 14500,
        taxRate: 12,
      },
      {
        productId: inverterProd.id,
        productName: inverterProd.name,
        quantity: 2,
        unitPrice: 65000,
        taxRate: 12,
      }
    ]
  }, TEST_USER);

  // Partial Payment (50%)
  const partialAmount = Math.round(invoice.grandTotal / 2);
  const payResult = await billingService.recordPayment({
    organizationId: TEST_ORG_ID,
    invoiceId: invoice.id,
    amount: partialAmount,
    paymentMode: 'BANK_TRANSFER',
    referenceNumber: 'NEFT-SBIN260019283',
    remarks: 'Advance remittance 50%',
  }, TEST_USER);
  console.log(`  ✔ Invoice ${invoice.invoiceNumber} (₹${invoice.grandTotal.toLocaleString('en-IN')}) billed.`);
  console.log(`  ✔ Payment Receipt ${payResult.payment.receiptNumber} (₹${partialAmount.toLocaleString('en-IN')}) recorded.\n`);

  // STEP 7: VERIFY AUDIT LOGS
  console.log('▶ STEP 7: Verifying Enterprise Audit Trail...');
  const auditLogs = await auditService.getAuditLogs(TEST_ORG_ID);
  console.log(`  Total audit entries captured: ${auditLogs.length}`);

  const requiredActions = [
    'LEAD_CREATE',
    'LEAD_ASSIGN',
    'LEAD_STATUS_CHANGE',
    'CUSTOMER_CREATE',
    'QUOTATION_CREATE',
    'QUOTATION_ACCEPT',
    'SALES_ORDER_CREATE',
    'STOCK_INWARD',
    'STOCK_RESERVE',
    'DISPATCH_CREATE',
    'DISPATCH_CONFIRM',
    'INVOICE_CREATE',
    'PAYMENT_RECEIVED'
  ];

  const loggedActions = new Set(auditLogs.map(l => l.action));
  for (const act of requiredActions) {
    if (!loggedActions.has(act)) {
      throw new Error(`Audit action missing: ${act}`);
    }
  }
  console.log('  ✔ All business lifecycle events recorded in immutable audit log.');

  // Test Audit filtering
  const crmLogs = await auditService.getAuditLogs(TEST_ORG_ID, { module: 'CRM' });
  const billingLogs = await auditService.getAuditLogs(TEST_ORG_ID, { module: 'BILLING' });
  if (crmLogs.length === 0 || billingLogs.length === 0) {
    throw new Error('Audit log multi-parameter filtering failed.');
  }
  console.log(`  ✔ Filtered module logs verified (CRM: ${crmLogs.length}, Billing: ${billingLogs.length}).\n`);

  // STEP 8: VERIFY IN-APP NOTIFICATIONS & NOTIFICATION CENTER
  console.log('▶ STEP 8: Verifying Notification Center & Event Dispatchers...');
  const notifications = await notificationService.getNotifications(TEST_ORG_ID, TEST_USER.uid);
  console.log(`  Total notifications generated: ${notifications.length}`);

  const notifTypes = new Set(notifications.map(n => n.type));
  console.log('  Triggered notification types:', Array.from(notifTypes));

  if (!notifTypes.has('LEAD_ASSIGNED') || !notifTypes.has('QUOTATION_ACCEPTED') || !notifTypes.has('DISPATCH_COMPLETED') || !notifTypes.has('PAYMENT_RECEIVED')) {
    throw new Error('Key business notification events not emitted.');
  }

  // Test mark single as read
  const unreadNotif = notifications.find(n => !n.isRead);
  if (unreadNotif) {
    await notificationService.markAsRead(unreadNotif.id);
    const refreshed = await notificationService.getNotifications(TEST_ORG_ID, TEST_USER.uid);
    const updatedNotif = refreshed.find(n => n.id === unreadNotif.id);
    if (!updatedNotif?.isRead) throw new Error('markAsRead did not update state.');
  }

  // Test mark all as read
  await notificationService.markAllAsRead(TEST_ORG_ID, TEST_USER.uid);
  const remainingUnread = await notificationService.getNotifications(TEST_ORG_ID, TEST_USER.uid, true);
  if (remainingUnread.length !== 0) {
    throw new Error('markAllAsRead failed; unread items still exist.');
  }
  console.log('  ✔ Notification creation, mark-as-read, and mark-all-read verified.\n');

  // STEP 9: VERIFY EXECUTIVE DASHBOARD TELEMETRY (LIVE FIRESTORE DATA)
  console.log('▶ STEP 9: Computing Live Executive Dashboard Telemetry...');
  const dashMetrics = await analyticsService.getExecutiveDashboardMetrics(TEST_ORG_ID);

  console.log('  CRM Telemetry:');
  console.log(`    Total Leads: ${dashMetrics.crm.totalLeads}`);
  console.log(`    Won Leads: ${dashMetrics.crm.wonLeads}`);
  console.log(`    Conversion Rate: ${dashMetrics.crm.conversionRate}%`);
  console.log(`    Follow-ups Today: ${dashMetrics.crm.followUpsToday}`);

  console.log('  Sales Telemetry:');
  console.log(`    Quotation Value: ₹${dashMetrics.sales.quotationValue.toLocaleString('en-IN')}`);
  console.log(`    Sales Order Value: ₹${dashMetrics.sales.salesOrderValue.toLocaleString('en-IN')}`);
  console.log(`    Monthly Sales: ₹${dashMetrics.sales.monthlySales.toLocaleString('en-IN')}`);

  console.log('  Inventory Telemetry:');
  console.log(`    Total Products: ${dashMetrics.inventory.totalProducts}`);
  console.log(`    Stock Asset Valuation: ₹${dashMetrics.inventory.stockValue.toLocaleString('en-IN')}`);

  console.log('  Billing Telemetry:');
  console.log(`    Total Invoiced: ₹${dashMetrics.billing.totalInvoiceValue.toLocaleString('en-IN')}`);
  console.log(`    Total Paid: ₹${dashMetrics.billing.paidAmount.toLocaleString('en-IN')}`);
  console.log(`    Outstanding Balance: ₹${dashMetrics.billing.outstanding.toLocaleString('en-IN')}`);

  // Assertions against hardcoded mock numbers
  if (dashMetrics.crm.totalLeads < 1 || dashMetrics.sales.salesOrderValue <= 0 || dashMetrics.billing.paidAmount <= 0) {
    throw new Error('Executive dashboard telemetry failed to calculate real business values.');
  }

  // Charts Verification
  if (!dashMetrics.charts.leadPipeline.length || !dashMetrics.charts.monthlySales.length || !dashMetrics.charts.topProducts.length) {
    throw new Error('Chart datasets missing or empty.');
  }
  console.log('  ✔ Dashboard charts data successfully aggregated from live collections.\n');

  // STEP 10: VERIFY ALL 24 ENTERPRISE REPORTS
  console.log('▶ STEP 10: Verifying All 24 Reports with Real Firestore Data...');

  // 1. CRM Reports
  const rLead = await reportService.getLeadReport(TEST_ORG_ID);
  const rLeadSrc = await reportService.getLeadSourceReport(TEST_ORG_ID);
  const rLeadConv = await reportService.getLeadConversionReport(TEST_ORG_ID);
  const rSpPerf = await reportService.getSalespersonPerformance(TEST_ORG_ID);
  const rFollow = await reportService.getFollowUpReport(TEST_ORG_ID);
  const rOpp = await reportService.getOpportunityReport(TEST_ORG_ID);
  console.log(`  ✔ CRM Reports (6/6) generated. Lead rows: ${rLead.rows.length}, SP rows: ${rSpPerf.rows.length}`);

  // 2. Sales Reports
  const rQuote = await reportService.getQuotationReport(TEST_ORG_ID);
  const rSo = await reportService.getSalesOrderReport(TEST_ORG_ID);
  const rSales = await reportService.getSalesReport(TEST_ORG_ID);
  const rProdSales = await reportService.getProductSalesReport(TEST_ORG_ID);
  const rCustSales = await reportService.getCustomerSalesReport(TEST_ORG_ID);
  console.log(`  ✔ Sales Reports (5/5) generated. Quotation rows: ${rQuote.rows.length}, SO rows: ${rSo.rows.length}`);

  // 3. Inventory Reports
  const rCurrStock = await reportService.getCurrentStockReport(TEST_ORG_ID);
  const rLowStock = await reportService.getLowStockReport(TEST_ORG_ID);
  const rStockMov = await reportService.getStockMovementReport(TEST_ORG_ID);
  const rStockVal = await reportService.getStockValuationReport(TEST_ORG_ID);
  const rLocStock = await reportService.getLocationWiseStockReport(TEST_ORG_ID);
  const rResStock = await reportService.getReservedStockReport(TEST_ORG_ID);
  const rDamStock = await reportService.getDamagedStockReport(TEST_ORG_ID);
  const rTrfStock = await reportService.getStockTransferReport(TEST_ORG_ID);
  console.log(`  ✔ Inventory Reports (8/8) generated. Current stock SKUs: ${rCurrStock.rows.length}, Valuation: ${rStockVal.summaryCards[0].value}`);

  // 4. Billing Reports
  const rInv = await reportService.getInvoiceReport(TEST_ORG_ID);
  const rPay = await reportService.getPaymentReport(TEST_ORG_ID);
  const rOut = await reportService.getOutstandingReport(TEST_ORG_ID);
  const rOverdue = await reportService.getOverdueReport(TEST_ORG_ID);
  const rGst = await reportService.getTaxGstReport(TEST_ORG_ID);
  console.log(`  ✔ Billing Reports (5/5) generated. Invoices: ${rInv.rows.length}, GST Taxable: ${rGst.summaryCards[0].value}`);

  console.log('\n================================================================');
  console.log('🎉 ALL INTEGRATION TESTS PASSED SUCCESSFULLY! (EXIT CODE 0)');
  console.log('================================================================');
}

runTestSuite().catch(err => {
  console.error('\n❌ TEST SUITE RUNTIME FAILURE:', err);
  process.exit(1);
});
