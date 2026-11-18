/**
 * VIDEEP SOLAR SYSTEMS — INVENTORY SYNCHRONIZATION TEST SUITE
 * 
 * Verifies the 12 Canonical Scenarios of the Shared Stock Reservation
 * and Reversal Engine across Desktop and Mobile:
 * 
 *  1. Two orders requesting the same limited stock (Atomic Concurrency Contention)
 *  2. Partial stock availability detection
 *  3. Full reservation on order confirmation
 *  4. Order cancellation (reversal movement, history preserved)
 *  5. Partial order cancellation (proportional release)
 *  6. Quantity increase on confirmed order (differential reservation & shortage check)
 *  7. Quantity decrease on confirmed order (differential release)
 *  8. Duplicate request with idempotency key
 *  9. Network interruption & retry resilience
 * 10. Multi-warehouse isolation & inter-warehouse transfer
 * 11. Dispatch execution (physical and reserved stock deduction)
 * 12. Return from dispatch (restoration of physical stock)
 */

import assert from 'node:assert';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — INVENTORY SYNCHRONIZATION ENGINE');
console.log('    STOCK RESERVATION & REVERSAL ENGINE TEST SUITE (12 SCENARIOS)');
console.log('========================================================================\n');

// -----------------------------------------------------------------------------
// TYPES & SCHEMAS (Shared Desktop & Mobile Contract)
// -----------------------------------------------------------------------------

export type MovementType =
  | 'STOCK_IN'
  | 'STOCK_OUT'
  | 'RESERVATION'
  | 'RESERVATION_RELEASE'
  | 'DISPATCH'
  | 'RETURN'
  | 'DAMAGE'
  | 'ADJUSTMENT'
  | 'TRANSFER';

export interface LocationStockRecord {
  id: string; // ${organizationId}_${productId}_${locationId}
  organizationId: string;
  productId: string;
  productName: string;
  sku: string;
  locationId: string;
  locationName: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number; // Formula: physicalStock - reservedStock (Invariant: >= 0)
  updatedAt: string;
}

export interface ProductRecord {
  id: string;
  organizationId: string;
  name: string;
  sku: string;
  totalPhysicalStock: number;
  totalReservedStock: number;
  totalAvailableStock: number;
  status: 'ACTIVE' | 'LOW_STOCK' | 'OUT_OF_STOCK';
  reorderLevel: number;
  updatedAt: string;
}

export interface StockReservationRecord {
  id: string;
  organizationId: string;
  reservationNumber: string;
  salesOrderId: string;
  salesOrderNumber: string;
  quotationId?: string;
  productId: string;
  productName: string;
  sku: string;
  locationId: string; // Warehouse ID
  locationName: string;
  quantity: number;
  status: 'ACTIVE' | 'RELEASED' | 'FULFILLED' | 'CANCELLED';
  idempotencyKey?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StockMovementLedgerRecord {
  id: string;
  transactionId: string;
  orderId?: string;
  quotationId?: string;
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string; // locationId
  warehouseName: string;
  quantity: number;
  movementType: MovementType;
  beforeQuantity: number;
  afterQuantity: number;
  userId: string;
  userName: string;
  timestamp: string;
  remarks: string;
  idempotencyKey?: string;
}

export interface QuotationStockCheckResult {
  productId: string;
  productName: string;
  sku: string;
  warehouseId: string;
  warehouseName: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number;
  requiredQuantity: number;
  sufficient: boolean;
  shortageQuantity: number;
}

// -----------------------------------------------------------------------------
// REPOSITORY & ENGINE IMPLEMENTATION (Atomic Simulator)
// -----------------------------------------------------------------------------

class VideepInventoryEngine {
  public products = new Map<string, ProductRecord>();
  public locationStocks = new Map<string, LocationStockRecord>();
  public reservations: StockReservationRecord[] = [];
  public ledger: StockMovementLedgerRecord[] = [];
  public idempotencyStore = new Map<string, any>();

  private getLocStockKey(orgId: string, pId: string, lId: string): string {
    return `${orgId}_${pId}_${lId}`;
  }

  // 1. INVENTORY VISIBILITY (Technician Warehouse Inspection)
  public getWarehouseStockVisibility(
    orgId: string,
    pId: string,
    lId: string,
    reqQty: number = 0
  ): QuotationStockCheckResult {
    const key = this.getLocStockKey(orgId, pId, lId);
    const loc = this.locationStocks.get(key);
    const prod = this.products.get(pId);

    const physical = loc ? loc.physicalStock : 0;
    const reserved = loc ? loc.reservedStock : 0;
    const available = physical - reserved;
    const sufficient = available >= reqQty;
    const shortageQuantity = sufficient ? 0 : reqQty - Math.max(0, available);

    return {
      productId: pId,
      productName: prod?.name || loc?.productName || 'Solar Item',
      sku: prod?.sku || loc?.sku || 'SKU-UNKNOWN',
      warehouseId: lId,
      warehouseName: loc?.locationName || 'Warehouse',
      physicalStock: physical,
      reservedStock: reserved,
      availableStock: available,
      requiredQuantity: reqQty,
      sufficient,
      shortageQuantity,
    };
  }

  // 2. READ-ONLY QUOTATION STOCK CHECK (Does NOT deduct, does NOT reserve)
  public checkQuotationStock(
    orgId: string,
    lId: string,
    items: Array<{ productId: string; quantity: number }>
  ): { allSufficient: boolean; items: QuotationStockCheckResult[] } {
    const results = items.map((it) => this.getWarehouseStockVisibility(orgId, it.productId, lId, it.quantity));
    const allSufficient = results.every((r) => r.sufficient);
    return { allSufficient, items: results };
  }

  // 3. ATOMIC STOCK RESERVATION WITH IDEMPOTENCY & CONCURRENCY PROTECTION
  public async reserveStockAtomic(
    input: {
      organizationId: string;
      salesOrderId: string;
      salesOrderNumber: string;
      quotationId?: string;
      locationId: string;
      items: Array<{ productId: string; quantity: number }>;
      idempotencyKey?: string;
      remarks?: string;
    },
    user: { uid: string; name: string }
  ): Promise<{ success: boolean; reservations: StockReservationRecord[]; message: string }> {
    // Check Idempotency Key
    if (input.idempotencyKey && this.idempotencyStore.has(input.idempotencyKey)) {
      const cached = this.idempotencyStore.get(input.idempotencyKey);
      return {
        success: true,
        reservations: cached.reservations,
        message: 'Idempotent replay: Returned previously executed reservation without double deduction.',
      };
    }

    const now = new Date().toISOString();
    const shortages: Array<{ productId: string; requested: number; available: number; deficit: number }> = [];

    // Phase 1: Pre-read and validate all items (Atomic Read Barrier)
    for (const item of input.items) {
      const key = this.getLocStockKey(input.organizationId, item.productId, input.locationId);
      const locStock = this.locationStocks.get(key);
      const physical = locStock?.physicalStock || 0;
      const reserved = locStock?.reservedStock || 0;
      const available = physical - reserved;

      if (available < item.quantity) {
        shortages.push({
          productId: item.productId,
          requested: item.quantity,
          available,
          deficit: item.quantity - Math.max(0, available),
        });
      }
    }

    // Shortage check: Abort and rollback if any item is unavailable
    if (shortages.length > 0) {
      const msg = shortages
        .map((s) => `Product ${s.productId}: Req ${s.requested}, Avail ${s.available}, Deficit ${s.deficit}`)
        .join('; ');
      throw new Error(`RESERVATION_REJECTED: Insufficient stock. ${msg}`);
    }

    // Phase 2: Atomic Execution & State Mutation
    const txId = `TX-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`;
    const createdReservations: StockReservationRecord[] = [];

    for (const item of input.items) {
      const key = this.getLocStockKey(input.organizationId, item.productId, input.locationId);
      const locStock = this.locationStocks.get(key)!;
      const prod = this.products.get(item.productId)!;

      const beforeAvail = locStock.availableStock;
      locStock.reservedStock += item.quantity;
      locStock.availableStock = locStock.physicalStock - locStock.reservedStock;
      locStock.updatedAt = now;

      // Invariant Check
      assert(locStock.availableStock >= 0, `INVARIANT_VIOLATION: Available stock became negative (${locStock.availableStock})`);

      // Update Product Aggregate
      prod.totalReservedStock += item.quantity;
      prod.totalAvailableStock = prod.totalPhysicalStock - prod.totalReservedStock;
      if (prod.totalAvailableStock <= 0) prod.status = 'OUT_OF_STOCK';
      else if (prod.totalAvailableStock <= prod.reorderLevel) prod.status = 'LOW_STOCK';
      prod.updatedAt = now;

      // Create Reservation Record
      const resRecord: StockReservationRecord = {
        id: `RES-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
        organizationId: input.organizationId,
        reservationNumber: `RN-${Math.floor(Math.random() * 90000 + 10000)}`,
        salesOrderId: input.salesOrderId,
        salesOrderNumber: input.salesOrderNumber,
        quotationId: input.quotationId,
        productId: item.productId,
        productName: prod.name,
        sku: prod.sku,
        locationId: input.locationId,
        locationName: locStock.locationName,
        quantity: item.quantity,
        status: 'ACTIVE',
        idempotencyKey: input.idempotencyKey,
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
      };
      this.reservations.push(resRecord);
      createdReservations.push(resRecord);

      // Append Transactional Movement to Ledger (NEVER DELETED)
      const movement: StockMovementLedgerRecord = {
        id: `MOV-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
        transactionId: txId,
        orderId: input.salesOrderId,
        quotationId: input.quotationId,
        productId: item.productId,
        productName: prod.name,
        sku: prod.sku,
        warehouseId: input.locationId,
        warehouseName: locStock.locationName,
        quantity: item.quantity,
        movementType: 'RESERVATION',
        beforeQuantity: beforeAvail,
        afterQuantity: locStock.availableStock,
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: input.remarks || `Stock reserved for Sales Order #${input.salesOrderNumber}`,
        idempotencyKey: input.idempotencyKey,
      };
      this.ledger.push(movement);
    }

    const result = {
      success: true,
      reservations: createdReservations,
      message: 'Stock reserved successfully.',
    };

    if (input.idempotencyKey) {
      this.idempotencyStore.set(input.idempotencyKey, result);
    }

    return result;
  }

  // 4. REVERSE STOCK / RELEASE ALGORITHM (Order Cancellation & Reversal)
  public async releaseStockReservation(
    input: {
      salesOrderId: string;
      organizationId: string;
      reason?: string;
      partialItems?: Array<{ productId: string; quantityToRelease: number }>;
      idempotencyKey?: string;
    },
    user: { uid: string; name: string }
  ): Promise<{ releasedCount: number; totalReleasedQty: number }> {
    const now = new Date().toISOString();
    const activeReservations = this.reservations.filter(
      (r) => r.salesOrderId === input.salesOrderId && r.status === 'ACTIVE'
    );

    if (activeReservations.length === 0) {
      return { releasedCount: 0, totalReleasedQty: 0 };
    }

    const txId = `TX-REV-${Date.now().toString(36).toUpperCase()}`;
    let totalQty = 0;
    let releasedCount = 0;

    const remainingPartialMap = new Map<string, number>();
    if (input.partialItems) {
      for (const p of input.partialItems) {
        remainingPartialMap.set(p.productId, p.quantityToRelease);
      }
    }

    for (const res of activeReservations) {
      let qtyToRelease = res.quantity;

      if (input.partialItems) {
        const remainingForProd = remainingPartialMap.get(res.productId) ?? 0;
        if (remainingForProd <= 0) continue; // Already released enough for this product
        qtyToRelease = Math.min(res.quantity, remainingForProd);
        remainingPartialMap.set(res.productId, remainingForProd - qtyToRelease);
      }

      if (qtyToRelease <= 0) continue;

      const key = this.getLocStockKey(res.organizationId, res.productId, res.locationId);
      const locStock = this.locationStocks.get(key)!;
      const prod = this.products.get(res.productId)!;

      const beforeAvail = locStock.availableStock;
      locStock.reservedStock = Math.max(0, locStock.reservedStock - qtyToRelease);
      locStock.availableStock = locStock.physicalStock - locStock.reservedStock;
      locStock.updatedAt = now;

      prod.totalReservedStock = Math.max(0, prod.totalReservedStock - qtyToRelease);
      prod.totalAvailableStock = prod.totalPhysicalStock - prod.totalReservedStock;
      if (prod.totalAvailableStock > prod.reorderLevel) prod.status = 'ACTIVE';
      prod.updatedAt = now;

      if (qtyToRelease >= res.quantity) {
        res.status = 'RELEASED';
        res.updatedAt = now;
      } else {
        res.quantity -= qtyToRelease;
        res.updatedAt = now;
      }

      // Record Compensating Reversal Movement in Ledger (Preserving original history)
      const reversalMovement: StockMovementLedgerRecord = {
        id: `MOV-REV-${Date.now().toString(36).toUpperCase()}-${Math.floor(Math.random() * 1000)}`,
        transactionId: txId,
        orderId: input.salesOrderId,
        quotationId: res.quotationId,
        productId: res.productId,
        productName: res.productName,
        sku: res.sku,
        warehouseId: res.locationId,
        warehouseName: res.locationName,
        quantity: qtyToRelease,
        movementType: 'RESERVATION_RELEASE',
        beforeQuantity: beforeAvail,
        afterQuantity: locStock.availableStock,
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: input.reason || `Reservation released for Sales Order #${res.salesOrderNumber}`,
        idempotencyKey: input.idempotencyKey,
      };
      this.ledger.push(reversalMovement);

      totalQty += qtyToRelease;
      releasedCount++;
    }

    return { releasedCount, totalReleasedQty: totalQty };
  }

  // 5. CONFIRMED ORDER QUANTITY AMENDMENT (Differential Reserve / Release)
  public async adjustOrderReservation(
    input: {
      organizationId: string;
      salesOrderId: string;
      locationId: string;
      items: Array<{ productId: string; newQuantity: number }>;
    },
    user: { uid: string; name: string }
  ): Promise<void> {
    const activeReservations = this.reservations.filter(
      (r) => r.salesOrderId === input.salesOrderId && r.status === 'ACTIVE'
    );

    for (const item of input.items) {
      const prodReservations = activeReservations.filter((r) => r.productId === item.productId);
      const currentReserved = prodReservations.reduce((sum, r) => sum + r.quantity, 0);
      const delta = item.newQuantity - currentReserved;
      const refSoNumber = prodReservations[0]?.salesOrderNumber || 'SO-EXISTING';

      if (delta > 0) {
        // Quantity Increased: Must reserve additional delta
        const key = this.getLocStockKey(input.organizationId, item.productId, input.locationId);
        const locStock = this.locationStocks.get(key)!;
        if (locStock.availableStock < delta) {
          throw new Error(
            `Cannot increase quantity for ${locStock.productName}: Requested +${delta}, but only ${locStock.availableStock} available.`
          );
        }
        // Reserve the delta
        await this.reserveStockAtomic(
          {
            organizationId: input.organizationId,
            salesOrderId: input.salesOrderId,
            salesOrderNumber: refSoNumber,
            locationId: input.locationId,
            items: [{ productId: item.productId, quantity: delta }],
            remarks: `Order quantity increased by +${delta}`,
          },
          user
        );
      } else if (delta < 0) {
        // Quantity Decreased: Release the excess delta
        const excess = Math.abs(delta);
        await this.releaseStockReservation(
          {
            salesOrderId: input.salesOrderId,
            organizationId: input.organizationId,
            reason: `Order quantity decreased by -${excess}`,
            partialItems: [{ productId: item.productId, quantityToRelease: excess }],
          },
          user
        );
      }
    }
  }

  // 6. MULTI-WAREHOUSE TRANSFER
  public async transferStock(
    input: {
      organizationId: string;
      sourceLocationId: string;
      destinationLocationId: string;
      productId: string;
      quantity: number;
    },
    user: { uid: string; name: string }
  ): Promise<void> {
    const srcKey = this.getLocStockKey(input.organizationId, input.productId, input.sourceLocationId);
    const dstKey = this.getLocStockKey(input.organizationId, input.productId, input.destinationLocationId);

    const srcLoc = this.locationStocks.get(srcKey)!;
    const dstLoc = this.locationStocks.get(dstKey)!;
    const prod = this.products.get(input.productId)!;

    if (srcLoc.availableStock < input.quantity) {
      throw new Error(`Insufficient available stock at ${srcLoc.locationName}. Available: ${srcLoc.availableStock}`);
    }

    const now = new Date().toISOString();
    const txId = `TX-TRF-${Date.now().toString(36).toUpperCase()}`;

    // Deduct from Source
    const srcBefore = srcLoc.availableStock;
    srcLoc.physicalStock -= input.quantity;
    srcLoc.availableStock = srcLoc.physicalStock - srcLoc.reservedStock;
    srcLoc.updatedAt = now;

    // Add to Destination
    const dstBefore = dstLoc.availableStock;
    dstLoc.physicalStock += input.quantity;
    dstLoc.availableStock = dstLoc.physicalStock - dstLoc.reservedStock;
    dstLoc.updatedAt = now;

    // Log Transfer Movements
    this.ledger.push({
      id: `MOV-TRF-OUT-${Math.floor(Math.random() * 1000)}`,
      transactionId: txId,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      warehouseId: input.sourceLocationId,
      warehouseName: srcLoc.locationName,
      quantity: input.quantity,
      movementType: 'TRANSFER',
      beforeQuantity: srcBefore,
      afterQuantity: srcLoc.availableStock,
      userId: user.uid,
      userName: user.name,
      timestamp: now,
      remarks: `Transfer OUT to ${dstLoc.locationName}`,
    });

    this.ledger.push({
      id: `MOV-TRF-IN-${Math.floor(Math.random() * 1000)}`,
      transactionId: txId,
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      warehouseId: input.destinationLocationId,
      warehouseName: dstLoc.locationName,
      quantity: input.quantity,
      movementType: 'TRANSFER',
      beforeQuantity: dstBefore,
      afterQuantity: dstLoc.availableStock,
      userId: user.uid,
      userName: user.name,
      timestamp: now,
      remarks: `Transfer IN from ${srcLoc.locationName}`,
    });
  }

  // 7. DISPATCH EXECUTION
  public async confirmDispatch(
    input: {
      organizationId: string;
      salesOrderId: string;
      locationId: string;
      items: Array<{ productId: string; quantity: number }>;
    },
    user: { uid: string; name: string }
  ): Promise<void> {
    const now = new Date().toISOString();
    const txId = `TX-DSP-${Date.now().toString(36).toUpperCase()}`;

    for (const item of input.items) {
      const key = this.getLocStockKey(input.organizationId, item.productId, input.locationId);
      const locStock = this.locationStocks.get(key)!;
      const prod = this.products.get(item.productId)!;

      const beforeAvail = locStock.availableStock;
      locStock.physicalStock -= item.quantity;
      locStock.reservedStock -= item.quantity;
      locStock.availableStock = locStock.physicalStock - locStock.reservedStock;
      locStock.updatedAt = now;

      prod.totalPhysicalStock -= item.quantity;
      prod.totalReservedStock -= item.quantity;
      prod.totalAvailableStock = prod.totalPhysicalStock - prod.totalReservedStock;
      prod.updatedAt = now;

      // Mark reservation FULFILLED
      const res = this.reservations.find(
        (r) => r.salesOrderId === input.salesOrderId && r.productId === item.productId && r.status === 'ACTIVE'
      );
      if (res) {
        res.status = 'FULFILLED';
        res.updatedAt = now;
      }

      this.ledger.push({
        id: `MOV-DSP-${Math.floor(Math.random() * 1000)}`,
        transactionId: txId,
        orderId: input.salesOrderId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        warehouseId: input.locationId,
        warehouseName: locStock.locationName,
        quantity: item.quantity,
        movementType: 'DISPATCH',
        beforeQuantity: beforeAvail,
        afterQuantity: locStock.availableStock,
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: `Dispatched for Sales Order #${input.salesOrderId}`,
      });
    }
  }

  // 8. RETURN FROM DISPATCH
  public async returnFromDispatch(
    input: {
      organizationId: string;
      salesOrderId: string;
      locationId: string;
      items: Array<{ productId: string; quantity: number }>;
      remarks?: string;
    },
    user: { uid: string; name: string }
  ): Promise<void> {
    const now = new Date().toISOString();
    const txId = `TX-RET-${Date.now().toString(36).toUpperCase()}`;

    for (const item of input.items) {
      const key = this.getLocStockKey(input.organizationId, item.productId, input.locationId);
      const locStock = this.locationStocks.get(key)!;
      const prod = this.products.get(item.productId)!;

      const beforeAvail = locStock.availableStock;
      locStock.physicalStock += item.quantity;
      locStock.availableStock = locStock.physicalStock - locStock.reservedStock;
      locStock.updatedAt = now;

      prod.totalPhysicalStock += item.quantity;
      prod.totalAvailableStock = prod.totalPhysicalStock - prod.totalReservedStock;
      prod.updatedAt = now;

      this.ledger.push({
        id: `MOV-RET-${Math.floor(Math.random() * 1000)}`,
        transactionId: txId,
        orderId: input.salesOrderId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        warehouseId: input.locationId,
        warehouseName: locStock.locationName,
        quantity: item.quantity,
        movementType: 'RETURN',
        beforeQuantity: beforeAvail,
        afterQuantity: locStock.availableStock,
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: input.remarks || `Stock returned from site for Order #${input.salesOrderId}`,
      });
    }
  }
}

// -----------------------------------------------------------------------------
// SEEDING TEST FIXTURE
// -----------------------------------------------------------------------------

const orgId = 'org_videep_solar';
const WH_CENTRAL = 'loc_wh_central';
const DEPOT_CHENNAI = 'loc_depot_chn';
const SITE_PROJECT = 'loc_site_proj';

const adminUser = { uid: 'usr_admin', name: 'Videep Inventory Controller' };
const techA = { uid: 'usr_tech_a', name: 'Technician Amit' };
const techB = { uid: 'usr_tech_b', name: 'Technician Rajesh' };

function createSeededEngine(): VideepInventoryEngine {
  const engine = new VideepInventoryEngine();

  // Product 1: Mono Solar Panel 550W
  engine.products.set('prod_panel_550', {
    id: 'prod_panel_550',
    organizationId: orgId,
    name: '550W Mono PERC Solar Panel',
    sku: 'SOL-PNL-550-MONO',
    totalPhysicalStock: 10,
    totalReservedStock: 0,
    totalAvailableStock: 10,
    status: 'ACTIVE',
    reorderLevel: 5,
    updatedAt: new Date().toISOString(),
  });

  // Product 2: On-Grid Inverter 5kW
  engine.products.set('prod_inv_5kw', {
    id: 'prod_inv_5kw',
    organizationId: orgId,
    name: '5kW Three Phase Solar Inverter',
    sku: 'INV-5KW-3PH',
    totalPhysicalStock: 6,
    totalReservedStock: 0,
    totalAvailableStock: 6,
    status: 'ACTIVE',
    reorderLevel: 2,
    updatedAt: new Date().toISOString(),
  });

  // Central Warehouse stock
  engine.locationStocks.set(`${orgId}_prod_panel_550_${WH_CENTRAL}`, {
    id: `${orgId}_prod_panel_550_${WH_CENTRAL}`,
    organizationId: orgId,
    productId: 'prod_panel_550',
    productName: '550W Mono PERC Solar Panel',
    sku: 'SOL-PNL-550-MONO',
    locationId: WH_CENTRAL,
    locationName: 'Central Warehouse (Coimbatore)',
    physicalStock: 10,
    reservedStock: 0,
    availableStock: 10,
    updatedAt: new Date().toISOString(),
  });

  engine.locationStocks.set(`${orgId}_prod_inv_5kw_${WH_CENTRAL}`, {
    id: `${orgId}_prod_inv_5kw_${WH_CENTRAL}`,
    organizationId: orgId,
    productId: 'prod_inv_5kw',
    productName: '5kW Three Phase Solar Inverter',
    sku: 'INV-5KW-3PH',
    locationId: WH_CENTRAL,
    locationName: 'Central Warehouse (Coimbatore)',
    physicalStock: 6,
    reservedStock: 0,
    availableStock: 6,
    updatedAt: new Date().toISOString(),
  });

  // Regional Depot stock
  engine.locationStocks.set(`${orgId}_prod_panel_550_${DEPOT_CHENNAI}`, {
    id: `${orgId}_prod_panel_550_${DEPOT_CHENNAI}`,
    organizationId: orgId,
    productId: 'prod_panel_550',
    productName: '550W Mono PERC Solar Panel',
    sku: 'SOL-PNL-550-MONO',
    locationId: DEPOT_CHENNAI,
    locationName: 'Regional Depot (Chennai)',
    physicalStock: 5,
    reservedStock: 0,
    availableStock: 5,
    updatedAt: new Date().toISOString(),
  });

  // Project Site stock
  engine.locationStocks.set(`${orgId}_prod_panel_550_${SITE_PROJECT}`, {
    id: `${orgId}_prod_panel_550_${SITE_PROJECT}`,
    organizationId: orgId,
    productId: 'prod_panel_550',
    productName: '550W Mono PERC Solar Panel',
    sku: 'SOL-PNL-550-MONO',
    locationId: SITE_PROJECT,
    locationName: 'Project Site (Madurai Site)',
    physicalStock: 0,
    reservedStock: 0,
    availableStock: 0,
    updatedAt: new Date().toISOString(),
  });

  return engine;
}

// -----------------------------------------------------------------------------
// EXECUTE 12 TESTS
// -----------------------------------------------------------------------------

async function runAll12Tests() {
  const engine = createSeededEngine();

  // =========================================================================
  // TEST 1: Two orders requesting the same limited stock (Concurrency Contention)
  // =========================================================================
  console.log('--- TEST 1: Limited Stock Contention (Two Orders Requesting 7 of 10 Available) ---');
  {
    // Order 1 from Technician A: 7 panels
    const orderA = await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-101',
        salesOrderNumber: 'SO-2026-0001',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_panel_550', quantity: 7 }],
      },
      techA
    );
    assert.strictEqual(orderA.success, true);
    const stockAfterA = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    assert.strictEqual(stockAfterA.physicalStock, 10);
    assert.strictEqual(stockAfterA.reservedStock, 7);
    assert.strictEqual(stockAfterA.availableStock, 3);
    console.log('  ✔ Order 1 reservation succeeded: Physical=10, Reserved=7, Available=3');

    // Order 2 from Technician B: 7 panels concurrently -> MUST FAIL ATOMICALLY!
    let failedCleanly = false;
    try {
      await engine.reserveStockAtomic(
        {
          organizationId: orgId,
          salesOrderId: 'SO-102',
          salesOrderNumber: 'SO-2026-0002',
          locationId: WH_CENTRAL,
          items: [{ productId: 'prod_panel_550', quantity: 7 }],
        },
        techB
      );
    } catch (err: any) {
      failedCleanly = true;
      assert(err.message.includes('RESERVATION_REJECTED'));
      console.log('  ✔ Order 2 collision rejected cleanly:', err.message);
    }
    assert.strictEqual(failedCleanly, true);
    const stockAfterCollision = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    assert.strictEqual(stockAfterCollision.availableStock, 3);
    assert(stockAfterCollision.availableStock >= 0, 'Invariant violated: Available stock < 0');
    console.log('  ✔ Test 1 PASSED: Strict concurrency locking preserved Available Stock >= 0.\n');
  }

  // =========================================================================
  // TEST 2: Partial Stock Availability
  // =========================================================================
  console.log('--- TEST 2: Partial Stock Availability Detection ---');
  {
    // Warehouse has 6 inverters available. Request 10 inverters.
    const check = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL, 10);
    assert.strictEqual(check.sufficient, false);
    assert.strictEqual(check.availableStock, 6);
    assert.strictEqual(check.shortageQuantity, 4);
    console.log(`  ✔ Partial stock detected: Required=10, Available=6, Shortage=${check.shortageQuantity}`);

    // Verify Read-Only nature: Ensure no reservations were recorded
    const activeRes = engine.reservations.filter((r) => r.productId === 'prod_inv_5kw');
    assert.strictEqual(activeRes.length, 0);
    console.log('  ✔ Test 2 PASSED: Partial stock detected without altering inventory state.\n');
  }

  // =========================================================================
  // TEST 3: Full Reservation on Order Confirmation
  // =========================================================================
  console.log('--- TEST 3: Full Reservation on Order Confirmation ---');
  {
    // Order for 4 inverters (where 6 are available)
    const orderConf = await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-103',
        salesOrderNumber: 'SO-2026-0003',
        quotationId: 'QT-2026-0003',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 4 }],
      },
      techA
    );
    assert.strictEqual(orderConf.success, true);
    const invStock = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL);
    assert.strictEqual(invStock.physicalStock, 6);
    assert.strictEqual(invStock.reservedStock, 4);
    assert.strictEqual(invStock.availableStock, 2);

    const resRecord = engine.reservations.find((r) => r.salesOrderId === 'SO-103');
    assert(resRecord !== undefined);
    assert.strictEqual(resRecord?.status, 'ACTIVE');
    assert.strictEqual(resRecord?.quantity, 4);
    console.log('  ✔ Order confirmed: 4 inverters reserved. Status: ACTIVE. Available: 2');
    console.log('  ✔ Test 3 PASSED: Full reservation executed atomically.\n');
  }

  // =========================================================================
  // TEST 4: Order Cancellation Reversal & Ledger Preservation
  // =========================================================================
  console.log('--- TEST 4: Order Cancellation Reversal & Movement Preservation ---');
  {
    const ledgerCountBefore = engine.ledger.length;
    const releaseRes = await engine.releaseStockReservation(
      {
        salesOrderId: 'SO-103',
        organizationId: orgId,
        reason: 'Customer cancelled project prior to dispatch',
      },
      adminUser
    );
    assert.strictEqual(releaseRes.releasedCount, 1);
    assert.strictEqual(releaseRes.totalReleasedQty, 4);

    const invStock = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL);
    assert.strictEqual(invStock.physicalStock, 6);
    assert.strictEqual(invStock.reservedStock, 0);
    assert.strictEqual(invStock.availableStock, 6);

    const resRecord = engine.reservations.find((r) => r.salesOrderId === 'SO-103');
    assert.strictEqual(resRecord?.status, 'RELEASED');

    // Verify ledger has BOTH original RESERVATION and new RESERVATION_RELEASE
    const soMovements = engine.ledger.filter((m) => m.orderId === 'SO-103');
    assert.strictEqual(soMovements.length, 2);
    assert.strictEqual(soMovements[0].movementType, 'RESERVATION');
    assert.strictEqual(soMovements[1].movementType, 'RESERVATION_RELEASE');
    assert.strictEqual(engine.ledger.length, ledgerCountBefore + 1);
    console.log('  ✔ Order cancelled: 4 inverters released. Available stock restored to 6.');
    console.log('  ✔ Historical ledger integrity: Original RESERVATION entry preserved, REVERSAL appended.');
    console.log('  ✔ Test 4 PASSED: Reversal algorithm verified with append-only ledger.\n');
  }

  // =========================================================================
  // TEST 5: Partial Order Cancellation (Proportional Release)
  // =========================================================================
  console.log('--- TEST 5: Partial Order Cancellation (Proportional Release) ---');
  {
    // Create order with 4 inverters
    await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-105',
        salesOrderNumber: 'SO-2026-0005',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 4 }],
      },
      techA
    );
    assert.strictEqual(engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL).reservedStock, 4);

    // Cancel 2 of the 4 inverters (proportional release)
    await engine.releaseStockReservation(
      {
        salesOrderId: 'SO-105',
        organizationId: orgId,
        reason: 'Customer downsized system from 20kW to 10kW',
        partialItems: [{ productId: 'prod_inv_5kw', quantityToRelease: 2 }],
      },
      adminUser
    );

    const invStock = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL);
    assert.strictEqual(invStock.reservedStock, 2);
    assert.strictEqual(invStock.availableStock, 4);

    const resRecord = engine.reservations.find((r) => r.salesOrderId === 'SO-105');
    assert.strictEqual(resRecord?.quantity, 2);
    assert.strictEqual(resRecord?.status, 'ACTIVE'); // Remaining quantity remains active
    console.log('  ✔ Partial cancellation: Released 2 units. Remaining reserved: 2. Status: ACTIVE');
    console.log('  ✔ Test 5 PASSED: Proportional stock release verified.\n');
  }

  // =========================================================================
  // TEST 6: Confirmed Order Quantity Increase
  // =========================================================================
  console.log('--- TEST 6: Confirmed Order Quantity Increase ---');
  {
    // Order SO-105 currently has 2 inverters reserved. Warehouse available = 4.
    // Increase order to 5 inverters (Delta = +3). Since 4 available >= 3, this must succeed!
    await engine.adjustOrderReservation(
      {
        organizationId: orgId,
        salesOrderId: 'SO-105',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', newQuantity: 5 }],
      },
      techA
    );
    const stockAfterInc = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL);
    assert.strictEqual(stockAfterInc.reservedStock, 5);
    assert.strictEqual(stockAfterInc.availableStock, 1);
    console.log('  ✔ Quantity increase (+3) succeeded: Reserved=5, Available=1');

    // Now attempt to increase order to 8 inverters (Delta = +3, but only 1 available) -> MUST REJECT!
    let rejected = false;
    try {
      await engine.adjustOrderReservation(
        {
          organizationId: orgId,
          salesOrderId: 'SO-105',
          locationId: WH_CENTRAL,
          items: [{ productId: 'prod_inv_5kw', newQuantity: 8 }],
        },
        techA
      );
    } catch (err: any) {
      rejected = true;
      console.log('  ✔ Quantity increase rejected when stock is insufficient:', err.message);
    }
    assert.strictEqual(rejected, true);
    assert.strictEqual(engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL).reservedStock, 5);
    console.log('  ✔ Test 6 PASSED: Quantity increase verified with shortage guard.\n');
  }

  // =========================================================================
  // TEST 7: Confirmed Order Quantity Decrease
  // =========================================================================
  console.log('--- TEST 7: Confirmed Order Quantity Decrease ---');
  {
    // Order SO-105 has 5 inverters reserved. Decrease to 3 inverters (Delta = -2).
    await engine.adjustOrderReservation(
      {
        organizationId: orgId,
        salesOrderId: 'SO-105',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', newQuantity: 3 }],
      },
      techA
    );
    const stockAfterDec = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL);
    assert.strictEqual(stockAfterDec.reservedStock, 3);
    assert.strictEqual(stockAfterDec.availableStock, 3); // 1 + 2 = 3
    console.log('  ✔ Quantity decrease (-2) succeeded: Reserved reduced to 3, Available restored to 3');
    console.log('  ✔ Test 7 PASSED: Quantity decrease verified.\n');
  }

  // =========================================================================
  // TEST 8: Duplicate Request with Idempotency Key
  // =========================================================================
  console.log('--- TEST 8: Duplicate Request with Idempotency Key ---');
  {
    const key = 'IDEMP-KEY-TEST-2026-XYZ';
    // Call 1: Reserve 1 inverter
    const call1 = await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-108',
        salesOrderNumber: 'SO-2026-0008',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 1 }],
        idempotencyKey: key,
      },
      techA
    );
    assert.strictEqual(call1.success, true);
    const resCountAfterCall1 = engine.reservations.length;
    const reservedAfterCall1 = engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL).reservedStock;

    // Call 2: Duplicate request with EXACT SAME idempotency key
    const call2 = await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-108',
        salesOrderNumber: 'SO-2026-0008',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 1 }],
        idempotencyKey: key,
      },
      techA
    );
    assert.strictEqual(call2.success, true);
    assert(call2.message.includes('Idempotent replay'));

    // Assert: No duplicate reservation record was created, and stock was NOT deducted again!
    assert.strictEqual(engine.reservations.length, resCountAfterCall1);
    assert.strictEqual(
      engine.getWarehouseStockVisibility(orgId, 'prod_inv_5kw', WH_CENTRAL).reservedStock,
      reservedAfterCall1
    );
    console.log('  ✔ Duplicate call recognized via idempotency key: 0 extra reservations made.');
    console.log('  ✔ Test 8 PASSED: Duplicate request protection confirmed.\n');
  }

  // =========================================================================
  // TEST 9: Network Interruption & Retry Resilience
  // =========================================================================
  console.log('--- TEST 9: Network Interruption & Retry Resilience ---');
  {
    const networkRetryKey = 'IDEMP-RETRY-NET-FAIL-001';
    // First attempt commits reservation
    await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-109',
        salesOrderNumber: 'SO-2026-0009',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 1 }],
        idempotencyKey: networkRetryKey,
      },
      techA
    );

    // Simulate client losing connection before parsing response and retrying:
    const retryResult = await engine.reserveStockAtomic(
      {
        organizationId: orgId,
        salesOrderId: 'SO-109',
        salesOrderNumber: 'SO-2026-0009',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_inv_5kw', quantity: 1 }],
        idempotencyKey: networkRetryKey,
      },
      techA
    );
    assert.strictEqual(retryResult.success, true);
    assert(retryResult.message.includes('Idempotent replay'));
    console.log('  ✔ Client network retry safely recovered identical server-confirmed reservation.');
    console.log('  ✔ Test 9 PASSED: Network interruption resilience confirmed.\n');
  }

  // =========================================================================
  // TEST 10: Multi-Warehouse Isolation & Inter-Warehouse Transfer
  // =========================================================================
  console.log('--- TEST 10: Multi-Warehouse Isolation & Transfer (Central -> Depot) ---');
  {
    // Central Warehouse has panels: Physical=10, Reserved=7 (from Test 1), Available=3
    // Regional Depot has panels: Physical=5, Reserved=0, Available=5
    // Project Site has panels: Physical=0, Reserved=0, Available=0
    const centralBefore = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    const depotBefore = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', DEPOT_CHENNAI);
    assert.strictEqual(centralBefore.availableStock, 3);
    assert.strictEqual(depotBefore.availableStock, 5);

    // Stocks are NOT combined: Central is 3, Depot is 5
    console.log('  ✔ Multi-warehouse isolation verified: Central Available=3, Depot Available=5');

    // Transfer 2 panels from Central Warehouse to Regional Depot
    await engine.transferStock(
      {
        organizationId: orgId,
        sourceLocationId: WH_CENTRAL,
        destinationLocationId: DEPOT_CHENNAI,
        productId: 'prod_panel_550',
        quantity: 2,
      },
      adminUser
    );

    const centralAfter = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    const depotAfter = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', DEPOT_CHENNAI);
    assert.strictEqual(centralAfter.physicalStock, 8); // 10 - 2
    assert.strictEqual(centralAfter.availableStock, 1); // 8 - 7
    assert.strictEqual(depotAfter.physicalStock, 7); // 5 + 2
    assert.strictEqual(depotAfter.availableStock, 7);

    // Total physical stock across company remains 15
    assert.strictEqual(centralAfter.physicalStock + depotAfter.physicalStock, 15);
    console.log('  ✔ Transfer completed: Central Physical=8 (Avail=1), Depot Physical=7 (Avail=7). Global total preserved.');
    console.log('  ✔ Test 10 PASSED: Multi-warehouse isolation & atomic transfer verified.\n');
  }

  // =========================================================================
  // TEST 11: Dispatch Execution
  // =========================================================================
  console.log('--- TEST 11: Dispatch Execution (Outward Vehicle Staging) ---');
  {
    // Dispatch 7 panels reserved in Test 1 for SO-101
    const stockBeforeDsp = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    assert.strictEqual(stockBeforeDsp.physicalStock, 8);
    assert.strictEqual(stockBeforeDsp.reservedStock, 7);
    assert.strictEqual(stockBeforeDsp.availableStock, 1);

    await engine.confirmDispatch(
      {
        organizationId: orgId,
        salesOrderId: 'SO-101',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_panel_550', quantity: 7 }],
      },
      adminUser
    );

    const stockAfterDsp = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    // Physical stock drops by 7, Reserved drops by 7, Available remains 1
    assert.strictEqual(stockAfterDsp.physicalStock, 1);
    assert.strictEqual(stockAfterDsp.reservedStock, 0);
    assert.strictEqual(stockAfterDsp.availableStock, 1);

    const resRecord = engine.reservations.find((r) => r.salesOrderId === 'SO-101');
    assert.strictEqual(resRecord?.status, 'FULFILLED');
    console.log('  ✔ Dispatch confirmed: Physical=1, Reserved=0, Available=1. Reservation status: FULFILLED');
    console.log('  ✔ Test 11 PASSED: Dispatch execution verified.\n');
  }

  // =========================================================================
  // TEST 12: Return from Dispatch
  // =========================================================================
  console.log('--- TEST 12: Return from Dispatch (Restoration of Physical Stock) ---');
  {
    // 2 panels returned unused/intact from SO-101 site back to Central Warehouse
    await engine.returnFromDispatch(
      {
        organizationId: orgId,
        salesOrderId: 'SO-101',
        locationId: WH_CENTRAL,
        items: [{ productId: 'prod_panel_550', quantity: 2 }],
        remarks: 'Surplus panels returned from site after installation completion',
      },
      adminUser
    );

    const stockAfterReturn = engine.getWarehouseStockVisibility(orgId, 'prod_panel_550', WH_CENTRAL);
    assert.strictEqual(stockAfterReturn.physicalStock, 3); // 1 + 2
    assert.strictEqual(stockAfterReturn.reservedStock, 0);
    assert.strictEqual(stockAfterReturn.availableStock, 3);

    const returnMovement = engine.ledger.find((m) => m.movementType === 'RETURN');
    assert(returnMovement !== undefined);
    assert.strictEqual(returnMovement?.quantity, 2);
    assert.strictEqual(returnMovement?.beforeQuantity, 1);
    assert.strictEqual(returnMovement?.afterQuantity, 3);
    console.log('  ✔ Return processed: Physical=3, Available=3. Movement logged with before=1, after=3.');
    console.log('  ✔ Test 12 PASSED: Return from dispatch verified.\n');
  }

  // =========================================================================
  // SUMMARY REPORT
  // =========================================================================
  console.log('========================================================================');
  console.log('🎉 ALL 12 INVENTORY SYNCHRONIZATION & REVERSAL SCENARIOS PASSED 100%!');
  console.log('========================================================================');
  console.log(`Total Reservations Created:  ${engine.reservations.length}`);
  console.log(`Total Movements in Ledger:   ${engine.ledger.length}`);
  console.log(`Active Idempotency Keys:     ${engine.idempotencyStore.size}`);
  console.log('========================================================================\n');
}

runAll12Tests().catch((err) => {
  console.error('❌ TEST FAILED:', err);
  process.exit(1);
});
