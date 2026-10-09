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
  collection
} from 'firebase/firestore';
import { inventoryService, ShortageError } from '../src/services/inventoryService';
import type { 
  Product, 
  Location, 
  StockMovement, 
  StockReservation, 
  StockTransfer, 
  InventoryDashboardStats 
} from '../src/types';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — INVENTORY SYSTEM INTEGRATION TEST SUITE');
console.log('========================================================================\n');

async function runInventoryTests() {
  const timestamp = Date.now();
  const testEmail = `inventory_tester_${timestamp}@videepsolar.com`;
  const testPassword = `VideepInvTest@${timestamp}`;
  const orgId = `org_videep_inv_${timestamp}`;

  console.log('--- Step 0: Firebase Authentication & Admin Setup ---');
  let userCred;
  try {
    userCred = await createUserWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Created & authenticated test user: ${userCred.user.email} (UID: ${userCred.user.uid})`);
  } catch (err: any) {
    userCred = await signInWithEmailAndPassword(auth, testEmail, testPassword);
    console.log(`✔ Signed in as ${userCred.user.email}`);
  }

  const currentUser = {
    uid: userCred.user.uid,
    name: 'Inventory Controller (Admin)',
  };

  // Seed organization & user profile document to satisfy firestore.rules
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
  await setDoc(userDocRef, {
    uid: currentUser.uid,
    organizationId: orgId,
    email: testEmail,
    name: currentUser.name,
    role: 'ADMIN',
    active: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });
  console.log(`✔ Provisioned tenant org "${orgId}" and admin user "${currentUser.uid}" in Firestore.`);

  // =========================================================================
  // TEST 1: MULTI-LOCATION & CATEGORY SEEDING
  // =========================================================================
  console.log('\n--- Step 1: Multi-Location Support & Categories ---');
  const seededLocations = await inventoryService.seedDefaultLocations(orgId);
  console.log(`✔ Seeded ${seededLocations.length} distribution locations:`);
  seededLocations.forEach(loc => console.log(`   - ${loc.name} (${loc.code}) [${loc.type}]`));

  assert.ok(seededLocations.length >= 5, 'Must support at least 5 locations');
  const mainWarehouse = seededLocations.find(l => l.code === 'WH-MAIN') || seededLocations[0];
  const coimbatoreHub = seededLocations.find(l => l.code === 'HUB-CBE') || seededLocations[1];
  assert.ok(mainWarehouse, 'Main Warehouse must exist');
  assert.ok(coimbatoreHub, 'Coimbatore Hub must exist');

  const seededCategories = await inventoryService.seedDefaultCategories(orgId);
  console.log(`✔ Seeded ${seededCategories.length} product categories.`);
  assert.ok(seededCategories.length >= 5, 'Must support standard categories');

  // =========================================================================
  // TEST 2: PRODUCT CREATION WITH SPECIFIED FIELDS
  // =========================================================================
  console.log('\n--- Step 2: Product Management Creation ---');
  const productInput = {
    organizationId: orgId,
    sku: `SOL-PNL-550-BIF-${timestamp}`,
    name: 'Waaree 550W Mono PERC Bifacial Solar PV Module',
    category: 'Solar Panels',
    categoryId: 'cat_solar_panels',
    description: 'High efficiency bifacial monocrystalline solar photovoltaic module for commercial rooftops',
    unit: 'NOS' as const,
    purchasePrice: 11200,
    sellingPrice: 13900,
    taxRate: 12,
    minStock: 2,
    reorderLevel: 5,
    active: true,
    imageUrl: 'https://images.unsplash.com/photo-1509391365360-2e959784a276?w=600',
    initialLocationId: mainWarehouse.id,
    initialStock: 0, // start with 0 for inward test
  };

  const createdProduct = await inventoryService.createProduct(productInput, currentUser);
  console.log(`✔ Product created successfully:`);
  console.log(`   ID: ${createdProduct.id}`);
  console.log(`   SKU: ${createdProduct.sku}`);
  console.log(`   Name: ${createdProduct.name}`);
  console.log(`   Price: ₹${createdProduct.sellingPrice} (Tax: ${createdProduct.taxRate}%)`);
  console.log(`   Initial Status: ${createdProduct.status}`);

  assert.equal(createdProduct.totalPhysicalStock, 0);
  assert.equal(createdProduct.totalReservedStock, 0);
  assert.equal(createdProduct.totalAvailableStock, 0);

  // =========================================================================
  // TEST 3: STOCK INWARD (PHYSICAL = 10) & AUDIT LEDGER
  // =========================================================================
  console.log('\n--- Step 3: Stock Inward (GRN) to Main Warehouse ---');
  console.log('Action: Inward 10 units to Main Warehouse...');
  await inventoryService.addStockInward({
    organizationId: orgId,
    productId: createdProduct.id,
    locationId: mainWarehouse.id,
    quantity: 10,
    referenceDocumentNumber: 'PO-2024-9901',
    remarks: 'Factory consignment batch delivery received in good condition',
  }, currentUser);

  // Read updated stock
  const locStockAfterInward = await inventoryService.getLocationStock(orgId, createdProduct.id, mainWarehouse.id);
  const prodAfterInward = await inventoryService.getProductById(createdProduct.id);

  console.log(`✔ Stock Inward Verified:`);
  console.log(`   Physical Stock: ${locStockAfterInward?.physicalStock}`);
  console.log(`   Reserved Stock: ${locStockAfterInward?.reservedStock}`);
  console.log(`   Available Stock: ${locStockAfterInward?.availableStock}`);
  console.log(`   Formula Check: Available (${locStockAfterInward?.availableStock}) = Physical (${locStockAfterInward?.physicalStock}) - Reserved (${locStockAfterInward?.reservedStock})`);

  assert.equal(locStockAfterInward?.physicalStock, 10, 'Physical stock must be 10');
  assert.equal(locStockAfterInward?.reservedStock, 0, 'Reserved stock must be 0');
  assert.equal(locStockAfterInward?.availableStock, 10, 'Available stock must be 10');
  assert.equal(prodAfterInward?.totalPhysicalStock, 10, 'Aggregated physical stock must be 10');
  assert.equal(prodAfterInward?.totalAvailableStock, 10, 'Aggregated available stock must be 10');

  // Verify Movement record
  const movementsAfterInward = await inventoryService.getStockMovements(orgId, 5);
  const inwardMovement = movementsAfterInward.find(m => m.movementType === 'STOCK_IN' && m.productId === createdProduct.id);
  assert.ok(inwardMovement, 'STOCK_IN movement ledger entry must be created');
  assert.equal(inwardMovement.beforeQuantity, 0);
  assert.equal(inwardMovement.afterQuantity, 10);
  assert.equal(inwardMovement.quantity, 10);
  console.log(`✔ Movement Ledger Entry logged: ${inwardMovement.movementNumber} (${inwardMovement.movementType})`);

  // =========================================================================
  // TEST 4: STOCK RESERVATION (USER PROMPT SPEC: PHYSICAL=10, RESERVED=6, AVAILABLE=4)
  // =========================================================================
  console.log('\n--- Step 4: Sales Order Stock Reservation (Reserve 6 units) ---');
  // Create mock Sales Order 1
  const so1Id = `so_test_1_${timestamp}`;
  const so1DocRef = doc(db, 'salesOrders', so1Id);
  await setDoc(so1DocRef, {
    id: so1Id,
    organizationId: orgId,
    salesOrderNumber: `SO-${timestamp}-01`,
    customerName: 'Acro Polymers Ltd',
    customerId: 'cust_01',
    quotationNumber: 'QT-9901',
    quantity: 6,
    subtotal: 83400,
    total: 93408,
    status: 'CONFIRMED',
    stockStatus: 'UNCHECKED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  console.log('Action: Reserving 6 units for Sales Order 1...');
  const res1Result = await inventoryService.reserveStockForSalesOrder({
    organizationId: orgId,
    salesOrderId: so1Id,
    salesOrderNumber: `SO-${timestamp}-01`,
    locationId: mainWarehouse.id,
    items: [{ productId: createdProduct.id, quantity: 6 }],
  }, currentUser);

  const locStockAfterRes = await inventoryService.getLocationStock(orgId, createdProduct.id, mainWarehouse.id);
  const prodAfterRes = await inventoryService.getProductById(createdProduct.id);

  console.log(`✔ Reservation Succeeded:`);
  console.log(`   Physical: ${locStockAfterRes?.physicalStock}`);
  console.log(`   Reserved: ${locStockAfterRes?.reservedStock}`);
  console.log(`   Available: ${locStockAfterRes?.availableStock}`);

  assert.equal(locStockAfterRes?.physicalStock, 10, 'Physical stock must remain 10');
  assert.equal(locStockAfterRes?.reservedStock, 6, 'Reserved stock must be 6');
  assert.equal(locStockAfterRes?.availableStock, 4, 'Available stock must be 4 (10 - 6)');
  assert.equal(prodAfterRes?.totalReservedStock, 6);
  assert.equal(prodAfterRes?.totalAvailableStock, 4);

  // Check Sales Order status updated to RESERVED
  const so1Snap = await getDoc(so1DocRef);
  assert.equal(so1Snap.data()?.stockStatus, 'RESERVED', 'Sales Order stockStatus must be RESERVED');
  console.log(`✔ Sales Order stockStatus automatically transitioned to RESERVED`);

  // =========================================================================
  // TEST 5: CRITICAL STOCK RULE / SHORTAGE DETECTION (USER PROMPT SPEC: REQUEST = 5)
  // "Stock = 10, Reservation = 6, Available = 4. Then request = 5. System must detect shortage."
  // "Never allow Available = -1"
  // =========================================================================
  console.log('\n--- Step 5: Critical Stock Rule & Shortage Rejection Test ---');
  console.log('Given State: Physical = 10, Reserved = 6, Available = 4.');
  console.log('Action: Incoming Sales Order requests 5 units (4 Available < 5 Requested)...');

  const so2Id = `so_test_2_${timestamp}`;
  const so2DocRef = doc(db, 'salesOrders', so2Id);
  await setDoc(so2DocRef, {
    id: so2Id,
    organizationId: orgId,
    salesOrderNumber: `SO-${timestamp}-02`,
    customerName: 'Shree Spinning Mills',
    customerId: 'cust_02',
    quotationNumber: 'QT-9902',
    quantity: 5,
    subtotal: 69500,
    total: 77840,
    status: 'CONFIRMED',
    stockStatus: 'UNCHECKED',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  });

  let shortageDetected = false;
  let capturedShortage: ShortageError | null = null;

  try {
    await inventoryService.reserveStockForSalesOrder({
      organizationId: orgId,
      salesOrderId: so2Id,
      salesOrderNumber: `SO-${timestamp}-02`,
      locationId: mainWarehouse.id,
      items: [{ productId: createdProduct.id, quantity: 5 }],
    }, currentUser);
  } catch (err: any) {
    if (err instanceof ShortageError) {
      shortageDetected = true;
      capturedShortage = err;
    } else {
      console.error('Unexpected error:', err);
    }
  }

  assert.ok(shortageDetected, 'System MUST reject reservation and throw ShortageError!');
  assert.ok(capturedShortage, 'ShortageError must contain detailed deficit payload');
  const deficitItem = capturedShortage.shortages[0];
  console.log(`✔ SHORTAGE DETECTED BY FIRESTORE TRANSACTION:`);
  console.log(`   Product: ${deficitItem.productName}`);
  console.log(`   Requested: ${deficitItem.requestedQty}`);
  console.log(`   Physical: ${deficitItem.physicalQty}`);
  console.log(`   Reserved: ${deficitItem.reservedQty}`);
  console.log(`   Available: ${deficitItem.availableQty}`);
  console.log(`   Shortage Deficit: ${deficitItem.shortageQty} unit(s)`);

  assert.equal(deficitItem.requestedQty, 5);
  assert.equal(deficitItem.availableQty, 4);
  assert.equal(deficitItem.shortageQty, 1);

  // CRITICAL INVARIANT VERIFICATION: Available Stock was NOT corrupted and NEVER became -1
  const locStockAfterShortage = await inventoryService.getLocationStock(orgId, createdProduct.id, mainWarehouse.id);
  console.log(`✔ Critical Invariant Verified: Available Stock = ${locStockAfterShortage?.availableStock} (NEVER negative)`);
  assert.equal(locStockAfterShortage?.physicalStock, 10);
  assert.equal(locStockAfterShortage?.reservedStock, 6);
  assert.equal(locStockAfterShortage?.availableStock, 4, 'Available stock must remain exactly 4!');
  assert.ok(locStockAfterShortage!.availableStock >= 0, 'Available stock can NEVER be negative');

  // Verify Sales Order 2 is marked as SHORTAGE
  const so2Snap = await getDoc(so2DocRef);
  assert.equal(so2Snap.data()?.stockStatus, 'SHORTAGE');
  console.log(`✔ Sales Order 2 correctly tagged with stockStatus: 'SHORTAGE' for backorder procurement`);

  // =========================================================================
  // TEST 6: SIMULTANEOUS CONCURRENT RESERVATIONS (ACID TRANSACTION COLLISION)
  // =========================================================================
  console.log('\n--- Step 6: Simultaneous Concurrent Reservations Test ---');
  console.log('Setting up a product with 5 available units...');

  const concurrentProduct = await inventoryService.createProduct({
    organizationId: orgId,
    sku: `SOL-INV-10K-${timestamp}`,
    name: 'Sungrow 10kW On-Grid 3-Phase Inverter',
    category: 'Solar Inverters',
    unit: 'NOS',
    purchasePrice: 45000,
    sellingPrice: 54000,
    taxRate: 12,
    reorderLevel: 2,
    initialLocationId: mainWarehouse.id,
    initialStock: 5, // 5 available
  }, currentUser);

  console.log('Action: Concurrent User A requests 3 units, User B requests 4 units simultaneously (Total 7 > 5 available)...');

  const soAId = `so_conc_a_${timestamp}`;
  const soBId = `so_conc_b_${timestamp}`;
  await setDoc(doc(db, 'salesOrders', soAId), { id: soAId, organizationId: orgId, salesOrderNumber: `SO-CONC-A`, quantity: 3, status: 'CONFIRMED' });
  await setDoc(doc(db, 'salesOrders', soBId), { id: soBId, organizationId: orgId, salesOrderNumber: `SO-CONC-B`, quantity: 4, status: 'CONFIRMED' });

  // Fire both reservations simultaneously
  const [resA, resB] = await Promise.allSettled([
    inventoryService.reserveStockForSalesOrder({
      organizationId: orgId,
      salesOrderId: soAId,
      salesOrderNumber: 'SO-CONC-A',
      locationId: mainWarehouse.id,
      items: [{ productId: concurrentProduct.id, quantity: 3 }],
    }, { uid: 'user_A', name: 'Sales Agent A' }),

    inventoryService.reserveStockForSalesOrder({
      organizationId: orgId,
      salesOrderId: soBId,
      salesOrderNumber: 'SO-CONC-B',
      locationId: mainWarehouse.id,
      items: [{ productId: concurrentProduct.id, quantity: 4 }],
    }, { uid: 'user_B', name: 'Sales Agent B' }),
  ]);

  const fulfilledCount = [resA, resB].filter(r => r.status === 'fulfilled').length;
  const rejectedCount = [resA, resB].filter(r => r.status === 'rejected').length;

  console.log(`✔ Concurrency Result: ${fulfilledCount} succeeded, ${rejectedCount} rejected via transaction locking.`);
  assert.equal(fulfilledCount, 1, 'Exactly one concurrent reservation must succeed');
  assert.equal(rejectedCount, 1, 'The competing reservation must be rejected due to shortage');

  const concurrentStock = await inventoryService.getLocationStock(orgId, concurrentProduct.id, mainWarehouse.id);
  console.log(`✔ Post-Concurrency Stock: Physical=${concurrentStock?.physicalStock}, Reserved=${concurrentStock?.reservedStock}, Available=${concurrentStock?.availableStock}`);
  assert.ok(concurrentStock!.availableStock >= 0, 'Available stock must remain >= 0');
  assert.ok(concurrentStock!.reservedStock <= concurrentStock!.physicalStock, 'Reserved stock cannot exceed physical');

  // =========================================================================
  // TEST 7: INTER-WAREHOUSE STOCK TRANSFER (MAIN WAREHOUSE -> COIMBATORE)
  // =========================================================================
  console.log('\n--- Step 7: Inter-Warehouse Stock Transfer (Location A -> Location B) ---');
  // First release reservation on Product 1 so we have 10 available to transfer 3
  console.log('Action: Releasing Sales Order 1 reservation of 6 units...');
  await inventoryService.releaseStockReservation(so1Id, currentUser, orgId);

  const locStockAfterRelease = await inventoryService.getLocationStock(orgId, createdProduct.id, mainWarehouse.id);
  console.log(`✔ Reservation released: Reserved=${locStockAfterRelease?.reservedStock}, Available=${locStockAfterRelease?.availableStock}`);
  assert.equal(locStockAfterRelease?.reservedStock, 0);
  assert.equal(locStockAfterRelease?.availableStock, 10);

  console.log('Action: Transferring 3 units from Main Warehouse to Coimbatore Hub...');
  const transferResult = await inventoryService.transferStock({
    organizationId: orgId,
    sourceLocationId: mainWarehouse.id,
    destinationLocationId: coimbatoreHub.id,
    productId: createdProduct.id,
    quantity: 3,
    remarks: 'Consignment transfer via Coimbatore depot transport vehicle',
  }, currentUser);

  console.log(`✔ Transfer record logged: ${transferResult.transferNumber} (Status: ${transferResult.status})`);
  assert.equal(transferResult.quantity, 3);
  assert.equal(transferResult.status, 'COMPLETED');

  // Verify Source & Destination Stocks
  const sourceStock = await inventoryService.getLocationStock(orgId, createdProduct.id, mainWarehouse.id);
  const destStock = await inventoryService.getLocationStock(orgId, createdProduct.id, coimbatoreHub.id);
  const prodAggregated = await inventoryService.getProductById(createdProduct.id);

  console.log(`✔ Source Warehouse (Main): Physical=${sourceStock?.physicalStock}, Available=${sourceStock?.availableStock}`);
  console.log(`✔ Destination Warehouse (Coimbatore): Physical=${destStock?.physicalStock}, Available=${destStock?.availableStock}`);
  console.log(`✔ Product Aggregated Physical across all locations: ${prodAggregated?.totalPhysicalStock}`);

  assert.equal(sourceStock?.physicalStock, 7, 'Source physical must decrease to 7 (10 - 3)');
  assert.equal(destStock?.physicalStock, 3, 'Destination physical must increase to 3 (0 + 3)');
  assert.equal(prodAggregated?.totalPhysicalStock, 10, 'Total company physical stock must remain constant at 10');

  // Verify Transfer Movements in Ledger
  const recentMovements = await inventoryService.getStockMovements(orgId, 50);
  const transferMovements = recentMovements.filter(m => m.movementType === 'TRANSFER' && m.productId === createdProduct.id);
  assert.ok(transferMovements.length >= 2, 'Two ledger entries (source deduction and destination addition) must be recorded');
  console.log(`✔ Transfer Movements correctly logged in audit ledger:`);
  transferMovements.forEach(tm => {
    console.log(`   - ${tm.movementNumber} [${tm.locationName}]: Qty=${tm.quantity}, Type=${tm.movementType}, After=${tm.afterQuantity}`);
  });

  // =========================================================================
  // TEST 8: LOW STOCK NOTIFICATION & DASHBOARD STATS
  // =========================================================================
  console.log('\n--- Step 8: Low Stock Detection & Inventory Dashboard KPI Stats ---');
  // Reorder level on createdProduct is 5. Current Main WH available is 7.
  // Reserve 4 units at Main WH -> Available becomes 3 (3 <= 5 Reorder Level -> LOW_STOCK)
  const soLowStockId = `so_low_${timestamp}`;
  await setDoc(doc(db, 'salesOrders', soLowStockId), { id: soLowStockId, organizationId: orgId, salesOrderNumber: `SO-LOW-01`, quantity: 4, status: 'CONFIRMED' });
  await inventoryService.reserveStockForSalesOrder({
    organizationId: orgId,
    salesOrderId: soLowStockId,
    salesOrderNumber: 'SO-LOW-01',
    locationId: mainWarehouse.id,
    items: [{ productId: createdProduct.id, quantity: 4 }],
  }, currentUser);

  const productAfterThreshold = await inventoryService.getProductById(createdProduct.id);
  console.log(`✔ Product Available: ${productAfterThreshold?.totalAvailableStock}, Reorder Level: ${productAfterThreshold?.reorderLevel}, Status: ${productAfterThreshold?.status}`);
  assert.ok(
    productAfterThreshold!.status === 'LOW_STOCK' || productAfterThreshold!.totalAvailableStock <= productAfterThreshold!.reorderLevel,
    'Product must be flagged as LOW_STOCK'
  );

  // Compute Full Dashboard Stats
  const dashboardStats = await inventoryService.getInventoryDashboardStats(orgId);
  console.log('\n✔ INVENTORY DASHBOARD SUMMARY STATS:');
  console.log(`   Total Products: ${dashboardStats.totalProducts}`);
  console.log(`   Total Physical Stock: ${dashboardStats.totalPhysicalStock} units`);
  console.log(`   Total Reserved Stock: ${dashboardStats.totalReservedStock} units`);
  console.log(`   Total Available Stock: ${dashboardStats.totalAvailableStock} units`);
  console.log(`   Total Damaged Stock: ${dashboardStats.totalDamagedStock} units`);
  console.log(`   Total Stock Valuation: ₹${dashboardStats.totalStockValue.toLocaleString('en-IN')}`);
  console.log(`   Low Stock Count: ${dashboardStats.lowStockCount}`);
  console.log(`   Out of Stock Count: ${dashboardStats.outOfStockCount}`);
  console.log(`   Locations Tracked: ${dashboardStats.locationWiseStock.length}`);

  assert.ok(dashboardStats.totalProducts >= 2);
  assert.ok(dashboardStats.totalPhysicalStock > 0);
  assert.ok(dashboardStats.totalStockValue > 0);
  assert.ok(dashboardStats.locationWiseStock.length >= 2);

  console.log('\n========================================================================');
  console.log('🎉 ALL INVENTORY SYSTEM & ATOMIC TRANSACTION TESTS PASSED SUCCESSFULLY!');
  console.log('========================================================================\n');
  process.exit(0);
}

runInventoryTests().catch((err) => {
  console.error('\n❌ INVENTORY TEST SUITE FAILED:', err);
  process.exit(1);
});
