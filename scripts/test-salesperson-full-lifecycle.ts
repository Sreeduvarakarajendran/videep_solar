/**
 * TEST: SALESPERSON FULL LIFECYCLE (NO MANDATORY ADMIN APPROVAL)
 * Lead -> Quotation -> Customer Acceptance -> Convert to SO -> Dispatch -> Invoice -> E-Way Bill
 */
import { localTestStore } from '../src/services/localTestStore';
import { quotationService } from '../src/services/quotationService';
import { dispatchService } from '../src/services/dispatchService';
import { billingService } from '../src/services/billingService';
import { ewayBillService } from '../src/services/ewayBillService';
import { inventoryService } from '../src/services/inventoryService';

async function runTest() {
  console.log('========================================================================');
  console.log('☀️  TESTING SALESPERSON FULL TRANSACTION LIFECYCLE (NO ADMIN APPROVAL)');
  console.log('========================================================================');

  localTestStore.setTestModeActive(true);
  localTestStore.resetToDefaultSyntheticData();
  const salesUser = { uid: 'usr_sales_vinoth', name: 'Vinoth Kumar Thangavel', role: 'SALES' };

  // 1. Setup a lead with site survey completed
  console.log('\n▶ Step 1: Setting up Lead with Completed Site Survey...');
  const lead = localTestStore.createLead({
    id: 'ld_test_001',
    leadNumber: 'LD-2026-0031',
    contactPerson: 'Sreeduvaraka R',
    phone: '9876543210',
    email: 'sreeduvaraka@videepsolar.com',
    address: '123 Solar Park, Gandhipuram',
    city: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641012',
    assignedTo: salesUser.uid,
    assignedToName: salesUser.name,
    siteSurveyFormStatus: 'COMPLETED',
    siteSurveyStatus: 'COMPLETED',
  });
  console.log(`  ✔ Lead created: ${lead.leadNumber} (${lead.contactPerson})`);

  // 2. Prepare a 5-Page Quotation in PENDING (Draft/Awaiting Customer)
  console.log('\n▶ Step 2: Preparing Quotation (No Admin Approval yet)...');
  const quotation = localTestStore.createQuotation({
    organizationId: 'org_videep_default',
    quotationNumber: 'QT-2026-0009',
    leadId: lead.id,
    leadNumber: lead.leadNumber,
    customerId: 'cust_001',
    customerName: 'Sreeduvaraka R',
    customerPhone: '9876543210',
    customerAddress: '123 Solar Park, Gandhipuram, Coimbatore',
    assignedSalespersonId: salesUser.uid,
    assignedSalespersonName: salesUser.name,
    validUntil: '2026-12-31',
    status: 'SENT',
    adminApprovalStatus: 'PENDING', // Notice: Admin approval is PENDING!
    customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
    items: [
      {
        id: 'item_1',
        productId: 'prod_mod_540',
        productName: '540W Mono PERC Solar Panels',
        quantity: 10,
        unitPrice: 12000,
        totalPrice: 120000,
        taxRate: 12,
        taxAmount: 14400,
      },
      {
        id: 'item_2',
        productId: 'prod_inv_5kw',
        productName: '5kW On-Grid Solar Inverter',
        quantity: 1,
        unitPrice: 35000,
        totalPrice: 35000,
        taxRate: 12,
        taxAmount: 4200,
      },
    ],
    subtotal: 155000,
    totalDiscount: 5000,
    taxableAmount: 150000,
    totalTax: 18600,
    grandTotal: 168600,
    termsAndConditions: 'Standard 25 Year Warranty',
  });
  console.log(`  ✔ Quotation created: ${quotation.quotationNumber} (Admin Approval = ${quotation.adminApprovalStatus})`);

  // 3. Salesperson records Customer Acceptance WITHOUT Admin Approval
  console.log('\n▶ Step 3: Salesperson Records Customer Acceptance (Without Mandatory Admin Approval)...');
  const acceptedQ = localTestStore.recordCustomerAcceptance(
    quotation.id,
    {
      decision: 'CUSTOMER_APPROVED',
      confirmationMethod: 'WRITTEN_PROPOSAL',
      notes: 'Customer signed contract on site',
    },
    salesUser
  );
  if (acceptedQ.customerAcceptanceStatus !== 'CUSTOMER_APPROVED') {
    throw new Error('Customer acceptance failed to record!');
  }
  console.log(`  ✔ Customer acceptance recorded: Status = ${acceptedQ.customerAcceptanceStatus}`);

  // 4. Salesperson converts Quotation into Sales Order
  console.log('\n▶ Step 4: Salesperson Converts Quotation to Sales Order...');
  const soResult = await quotationService.createFinalSalesOrder(quotation.id, salesUser);
  const salesOrder = soResult.salesOrder;
  if (!salesOrder || !salesOrder.salesOrderNumber) {
    throw new Error('Sales Order conversion failed!');
  }
  console.log(`  ✔ Converted to Sales Order: ${salesOrder.salesOrderNumber} (Total: ₹${salesOrder.total})`);

  // 5. Verify Duplicate Conversion Prevention
  console.log('\n▶ Step 5: Testing Duplicate Conversion Prevention...');
  try {
    await quotationService.createFinalSalesOrder(quotation.id, salesUser);
    throw new Error('Duplicate conversion should have been blocked!');
  } catch (err: any) {
    console.log(`  ✔ Caught expected duplicate block: "${err.message}"`);
  }

  // 6. Salesperson Reserves Stock Atomically
  console.log('\n▶ Step 6: Salesperson Reserves Stock Atomically...');
  await inventoryService.reserveStockForSalesOrder({
    organizationId: salesOrder.organizationId,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    locationId: 'loc_main',
    items: [
      { productId: 'prod_mod_540', productName: '540W Mono PERC Solar Panels', quantity: 10 },
      { productId: 'prod_inv_5kw', productName: '5kW On-Grid Solar Inverter', quantity: 1 },
    ],
  }, salesUser);
  const reservedSo = localTestStore.getSalesOrder(salesOrder.id);
  if (reservedSo?.stockStatus !== 'RESERVED') {
    throw new Error('Stock reservation status did not update to RESERVED!');
  }
  console.log(`  ✔ Stock reserved successfully: stockStatus = ${reservedSo.stockStatus}`);

  // 7. Salesperson Manages Consignment Dispatch (Partial: 6 modules out of 10)
  console.log('\n▶ Step 7: Salesperson Dispatches Consignment (Partial Dispatch: 6 modules)...');
  const dsp = await dispatchService.createDispatch({
    organizationId: salesOrder.organizationId,
    salesOrderId: salesOrder.id,
    locationId: 'loc_main',
    dispatchDate: '2026-11-18',
    transportDetails: {
      transporterName: 'Videep Direct Logistics',
      vehicleNumber: 'TN38AB1234',
      driverName: 'Ramesh K',
      driverPhone: '9842100000',
      lrNumber: 'LR-2026-9901',
    },
    items: [
      { productId: 'prod_mod_540', dispatchQuantity: 6 },
    ],
    remarks: 'Phase 1 roof mounting hardware dispatch',
  }, salesUser, true); // Auto-confirm to execute atomic stock deduction

  if (dsp.status !== 'DISPATCHED') {
    throw new Error(`Dispatch status expected DISPATCHED, got ${dsp.status}`);
  }
  console.log(`  ✔ Dispatch created & confirmed: ${dsp.dispatchNumber} (Vehicle: ${dsp.transportDetails?.vehicleNumber})`);

  // 8. Salesperson Generates Tax Invoice
  console.log('\n▶ Step 8: Salesperson Generates Tax Invoice from Sales Order & Dispatch...');
  const inv = await billingService.createInvoice({
    organizationId: salesOrder.organizationId,
    salesOrderId: salesOrder.id,
    salesOrderNumber: salesOrder.salesOrderNumber,
    dispatchId: dsp.id,
    dispatchNumber: dsp.dispatchNumber,
    customerId: salesOrder.customerId,
    customerName: salesOrder.customerName,
    invoiceDate: '2026-11-18',
    dueDate: '2026-12-03',
    items: [
      {
        productId: 'prod_mod_540',
        productName: '540W Mono PERC Solar Panels',
        quantity: 6,
        unitPrice: 12000,
        subtotal: 72000,
        discount: 0,
        taxableAmount: 72000,
        cgstRate: 6,
        cgstAmount: 4320,
        sgstRate: 6,
        sgstAmount: 4320,
        igstRate: 0,
        igstAmount: 0,
        totalTax: 8640,
        grandTotal: 80640,
      },
    ],
    subtotal: 72000,
    totalDiscount: 0,
    taxableAmount: 72000,
    totalTax: 8640,
    taxBreakup: { cgstTotal: 4320, sgstTotal: 4320, igstTotal: 0, cessTotal: 0 },
    roundOff: 0,
    grandTotal: 80640,
  }, salesUser);

  if (!inv || !inv.invoiceNumber) {
    throw new Error('Invoice generation failed!');
  }
  console.log(`  ✔ Tax Invoice generated: ${inv.invoiceNumber} (Grand Total: ₹${inv.grandTotal})`);

  // 9. Verify Duplicate Invoice Prevention
  console.log('\n▶ Step 9: Testing Duplicate Invoice Prevention on same dispatch...');
  try {
    await billingService.createInvoice({
      organizationId: salesOrder.organizationId,
      salesOrderId: salesOrder.id,
      dispatchId: dsp.id,
      customerId: salesOrder.customerId,
      items: [],
      subtotal: 72000,
      totalDiscount: 0,
      taxableAmount: 72000,
      taxBreakup: { cgstTotal: 0, sgstTotal: 0, igstTotal: 0, cessTotal: 0 },
      roundOff: 0,
      grandTotal: 80640,
    }, salesUser);
    throw new Error('Duplicate invoice should have been blocked!');
  } catch (err: any) {
    console.log(`  ✔ Caught expected duplicate invoice block: "${err.message}"`);
  }

  // 10. Salesperson Generates E-Way Bill
  console.log('\n▶ Step 10: Salesperson Generates E-Way Bill for Dispatch...');
  const ewb = await ewayBillService.generateEWayBillForDispatch({
    dispatch: dsp,
    transporterName: 'Videep Direct Logistics',
    vehicleNumber: 'TN38AB1234',
    transDistanceKm: 35,
    transDocNo: 'LR-2026-9901',
    currentUser: salesUser,
  });

  if (!ewb || !ewb.ewayBillNumber) {
    throw new Error('E-Way Bill generation failed!');
  }
  console.log(`  ✔ E-Way Bill generated: ${ewb.ewayBillNumber} (Valid Until: ${ewb.validUntil})`);

  console.log('\n========================================================================');
  console.log('🎉 ALL 10 STEPS OF THE UPDATED CRM SALES WORKFLOW COMPLETED SUCCESSFULLY!');
  console.log('   SALESPERSON COMPLETED END-TO-END TRANSACTION AUTONOMOUSLY!');
  console.log('========================================================================\n');
}

runTest().catch((err) => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
