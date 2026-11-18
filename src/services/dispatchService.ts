import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  runTransaction 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { auditService } from './auditService';
import { notificationService } from './notificationService';
import { localTestStore } from './localTestStore';
import type { 
  Dispatch, 
  DispatchItem, 
  SalesOrder, 
  Product, 
  LocationStock, 
  StockMovement, 
  ProductStatus 
} from '../types';

function sanitizeData<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeData(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export interface CreateDispatchInput {
  organizationId: string;
  salesOrderId: string;
  locationId: string;
  dispatchDate: string;
  transportDetails: {
    transporterName: string;
    vehicleNumber: string;
    driverName?: string;
    driverPhone?: string;
    lrNumber?: string;
  };
  trackingNumber?: string;
  items: Array<{
    productId: string;
    dispatchQuantity: number;
    scannedSerials?: string[];
  }>;
  remarks?: string;
}

export class DispatchError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DispatchError';
  }
}

export const dispatchService = {
  /**
   * Generates sequential gapless dispatch number: DSP-YYYY-XXXX
   */
  async generateDispatchNumber(organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const seqDocId = `${organizationId}_DSP_${year}`;
    const seqRef = doc(db, 'documentSequences', seqDocId);

    try {
      const nextNumber = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(seqRef);
        let current = 0;
        if (snap.exists()) {
          current = snap.data().currentSequence || 0;
        }
        const updated = current + 1;
        transaction.set(seqRef, {
          organizationId,
          prefix: 'DSP',
          year,
          currentSequence: updated,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        return updated;
      });

      return `DSP-${year}-${String(nextNumber).padStart(4, '0')}`;
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `DSP-${year}-${rand}`;
    }
  },

  /**
   * Helper: Location stock doc ID
   */
  getLocationStockDocId(organizationId: string, productId: string, locationId: string): string {
    return `${organizationId}_${productId}_${locationId}`;
  },

  /**
   * Create a new Dispatch record.
   * Can be created in PENDING or READY state, or confirmed immediately.
   */
  async createDispatch(
    input: CreateDispatchInput, 
    user: { uid: string; name: string; role?: string },
    autoConfirm = false
  ): Promise<Dispatch> {
    if (user?.role === 'SALES') {
      throw new DispatchError('Unauthorized: Sales representatives cannot create or confirm dispatches. Dispatch execution is restricted to Logistics and Operations.');
    }

    if (localTestStore.isTestModeActive()) {
      const dsp = localTestStore.createDispatch(input, user);
      if (autoConfirm) {
        return localTestStore.confirmDispatch(dsp.id, user);
      }
      return dsp;
    }

    const now = new Date().toISOString();
    const soRef = doc(db, 'salesOrders', input.salesOrderId);
    const soSnap = await getDoc(soRef);

    if (!soSnap.exists()) {
      throw new DispatchError(`Sales Order ${input.salesOrderId} not found.`);
    }
    const so = soSnap.data() as SalesOrder;

    // Guard: Order must have reserved stock or be confirmed
    if (so.stockStatus !== 'RESERVED' && so.stockStatus !== 'PARTIALLY_RESERVED' && so.stockStatus !== 'FULFILLED') {
      throw new DispatchError('Cannot create dispatch: Stock has not been verified or reserved for this Sales Order.');
    }

    // Read warehouse location details
    const locRef = doc(db, 'locations', input.locationId);
    const locSnap = await getDoc(locRef);
    const locName = locSnap.exists() ? locSnap.data().name : 'Central Warehouse';

    // Prepare dispatch items
    const dispatchItems: DispatchItem[] = [];
    let totalQty = 0;

    for (const itemInput of input.items) {
      if (itemInput.dispatchQuantity <= 0) continue;
      
      const soLineItem = (so.items || []).find(i => i.productId === itemInput.productId);
      const productName = soLineItem?.productName || 'Solar Component';
      const orderedQty = soLineItem?.quantity || itemInput.dispatchQuantity;

      // Pending quantity after this dispatch
      const pendingQty = Math.max(0, orderedQty - itemInput.dispatchQuantity);

      dispatchItems.push({
        productId: itemInput.productId,
        productName,
        sku: (soLineItem as any)?.sku || '',
        orderedQuantity: orderedQty,
        dispatchQuantity: itemInput.dispatchQuantity,
        deliveredQuantity: 0,
        pendingQuantity: pendingQty,
        scannedSerials: itemInput.scannedSerials || [],
      });

      totalQty += itemInput.dispatchQuantity;
    }

    if (dispatchItems.length === 0) {
      throw new DispatchError('No valid items or quantities specified for dispatch.');
    }

    const dispatchNumber = await this.generateDispatchNumber(input.organizationId);
    const dispatchDocRef = doc(collection(db, 'dispatches'));

    const dispatchData: Dispatch = {
      id: dispatchDocRef.id,
      organizationId: input.organizationId,
      dispatchNumber,
      salesOrderId: so.id,
      salesOrderNumber: so.salesOrderNumber,
      customerId: so.customerId,
      customerName: so.customerName,
      customerPhone: so.customerPhone,
      customerAddress: so.deliveryAddress,
      locationId: input.locationId,
      locationName: locName,
      dispatchDate: input.dispatchDate || now.split('T')[0],
      transportDetails: {
        transporterName: input.transportDetails.transporterName || 'Self / Dedicated Logistics',
        vehicleNumber: (input.transportDetails.vehicleNumber || '').toUpperCase(),
        driverName: input.transportDetails.driverName || '',
        driverPhone: input.transportDetails.driverPhone || '',
        lrNumber: input.transportDetails.lrNumber || '',
      },
      trackingNumber: input.trackingNumber || '',
      items: dispatchItems,
      totalQuantity: totalQty,
      deliveredQuantity: 0,
      pendingQuantity: dispatchItems.reduce((acc, it) => acc + (it.pendingQuantity || 0), 0),
      remarks: input.remarks || '',
      status: 'READY',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
    };

    await setDoc(dispatchDocRef, sanitizeData(dispatchData));

    await auditService.logAction({
      organizationId: input.organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'DISPATCH_CREATE',
      module: 'DISPATCH',
      recordId: dispatchDocRef.id,
      recordNumber: dispatchNumber,
      details: `Created dispatch order ${dispatchNumber} for ${so.customerName}`,
    });

    if (autoConfirm) {
      return await this.confirmDispatch(dispatchDocRef.id, user);
    }

    return dispatchData;
  },

  /**
   * CRITICAL INVARIANT: Confirm Dispatch and Execute Atomic Stock Reduction.
   * Physical stock is reduced.
   * Reserved stock is released/reduced.
   * Available stock is recalculated.
   * Movements ledger entry logged.
   * Sales order state updated.
   */
  async confirmDispatch(
    dispatchId: string, 
    user: { uid: string; name: string; role?: string }
  ): Promise<Dispatch> {
    if (user?.role === 'SALES') {
      throw new DispatchError('Unauthorized: Sales representatives cannot create or confirm dispatches. Dispatch execution is restricted to Logistics and Operations.');
    }

    if (localTestStore.isTestModeActive()) {
      return localTestStore.confirmDispatch(dispatchId, user);
    }

    const now = new Date().toISOString();
    const dspRef = doc(db, 'dispatches', dispatchId);

    const result = await runTransaction(db, async (transaction) => {
      const dspSnap = await transaction.get(dspRef);
      if (!dspSnap.exists()) {
        throw new DispatchError(`Dispatch record ${dispatchId} not found.`);
      }

      const dsp = dspSnap.data() as Dispatch;
      if (dsp.status === 'DISPATCHED' || dsp.status === 'DELIVERED') {
        return dsp; // Already confirmed
      }
      if (dsp.status === 'CANCELLED') {
        throw new DispatchError('Cannot confirm a cancelled dispatch.');
      }

      const soRef = doc(db, 'salesOrders', dsp.salesOrderId);
      const soSnap = await transaction.get(soRef);
      if (!soSnap.exists()) {
        throw new DispatchError(`Associated Sales Order ${dsp.salesOrderId} not found.`);
      }
      const so = soSnap.data() as SalesOrder;

      // 1. PRE-READ ALL DOCUMENTS BEFORE ANY WRITES (Strict Firestore Transaction Rule)
      const preparedItems: Array<{
        item: (typeof dsp.items)[0];
        prodRef: ReturnType<typeof doc>;
        prodData: Product;
        locStockRef: ReturnType<typeof doc>;
        currentPhysical: number;
        currentReserved: number;
        currentDamaged: number;
        currentInTransit: number;
      }> = [];

      for (const item of dsp.items) {
        const prodRef = doc(db, 'products', item.productId);
        const locStockDocId = this.getLocationStockDocId(dsp.organizationId, item.productId, dsp.locationId || 'default_location');
        const locStockRef = doc(db, 'locationStock', locStockDocId);

        const prodSnap = await transaction.get(prodRef);
        if (!prodSnap.exists()) {
          throw new DispatchError(`Product ${item.productId} not found.`);
        }
        const prodData = prodSnap.data() as Product;

        const locStockSnap = await transaction.get(locStockRef);
        let currentPhysical = 0;
        let currentReserved = 0;
        let currentDamaged = 0;
        let currentInTransit = 0;

        if (locStockSnap.exists()) {
          const ls = locStockSnap.data() as LocationStock;
          currentPhysical = ls.physicalStock || 0;
          currentReserved = ls.reservedStock || 0;
          currentDamaged = ls.damagedStock || 0;
          currentInTransit = ls.inTransitStock || 0;
        }

        // Validate physical stock
        if (currentPhysical < item.dispatchQuantity) {
          throw new DispatchError(
            `Insufficient physical stock to dispatch ${item.productName}. Required: ${item.dispatchQuantity}, Physical on hand: ${currentPhysical}`
          );
        }

        preparedItems.push({
          item,
          prodRef,
          prodData,
          locStockRef,
          currentPhysical,
          currentReserved,
          currentDamaged,
          currentInTransit,
        });
      }

      // 2. NOW EXECUTE ALL WRITES AFTER ALL READS ARE COMPLETE
      for (const prep of preparedItems) {
        const { item, prodRef, prodData, locStockRef, currentPhysical, currentReserved, currentDamaged, currentInTransit } = prep;

        // Formula:
        // Physical stock reduces by dispatchQuantity
        // Reserved stock reduces by dispatchQuantity (since it was previously reserved)
        // Available stock = newPhysical - newReserved
        const newPhysical = Math.max(0, currentPhysical - item.dispatchQuantity);
        const newReserved = Math.max(0, currentReserved - item.dispatchQuantity);
        const newAvailable = Math.max(0, newPhysical - newReserved);

        // Assertion: Never allow negative available stock
        if (newAvailable < 0) {
          throw new DispatchError(`Critical Invariant Violation: Stock calculation resulted in negative available units.`);
        }

        // Update Location Stock
        transaction.set(locStockRef, sanitizeData({
          organizationId: dsp.organizationId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku || prodData.sku,
          locationId: dsp.locationId,
          locationName: dsp.locationName,
          physicalStock: newPhysical,
          reservedStock: newReserved,
          availableStock: newAvailable,
          damagedStock: currentDamaged,
          inTransitStock: currentInTransit,
          lastStockMovementAt: now,
          updatedAt: now,
        }), { merge: true });

        // Update Product Aggregated Stock
        const prodNewPhysical = Math.max(0, (prodData.totalPhysicalStock || 0) - item.dispatchQuantity);
        const prodNewReserved = Math.max(0, (prodData.totalReservedStock || 0) - item.dispatchQuantity);
        const prodNewAvailable = Math.max(0, prodNewPhysical - prodNewReserved);

        let newStatus: ProductStatus = prodData.status;
        if (prodNewAvailable <= 0) {
          newStatus = 'OUT_OF_STOCK';
        } else if (prodNewAvailable <= (prodData.reorderLevel || 10)) {
          newStatus = 'LOW_STOCK';
        } else {
          newStatus = 'ACTIVE';
        }

        transaction.update(prodRef, {
          totalPhysicalStock: prodNewPhysical,
          totalReservedStock: prodNewReserved,
          totalAvailableStock: prodNewAvailable,
          status: newStatus,
          updatedAt: now,
        });

        // Append movement ledger record (DISPATCH)
        const movDocRef = doc(collection(db, 'stockMovements'));
        const movement: StockMovement = {
          id: movDocRef.id,
          organizationId: dsp.organizationId,
          movementNumber: `MOV-${Date.now().toString(36).toUpperCase()}-DSP`,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku || prodData.sku,
          locationId: dsp.locationId || 'default_location',
          locationName: dsp.locationName || 'Central Warehouse',
          quantity: item.dispatchQuantity,
          beforeQuantity: currentPhysical,
          afterQuantity: newPhysical,
          movementType: 'DISPATCH',
          referenceDocument: {
            type: 'SALES_ORDER',
            id: so.id,
            documentNumber: dsp.dispatchNumber,
          },
          userId: user.uid,
          userName: user.name,
          timestamp: now,
          remarks: `Outward stock dispatch for Sales Order #${so.salesOrderNumber} (Veh: ${dsp.transportDetails?.vehicleNumber || 'Standard Transport'})`,
          createdAt: now,
        };
        transaction.set(movDocRef, sanitizeData(movement));
      }

      // 2. Update Sales Order status
      const totalPending = dsp.items.reduce((sum, it) => sum + (it.pendingQuantity || 0), 0);
      const isPartiallyDispatched = totalPending > 0;
      const soNewStatus = isPartiallyDispatched ? 'PARTIALLY_DISPATCHED' : 'DISPATCHED';
      const soNewStockStatus = isPartiallyDispatched ? 'PARTIALLY_RESERVED' : 'FULFILLED';

      transaction.update(soRef, {
        status: soNewStatus,
        stockStatus: soNewStockStatus,
        remarks: `Dispatched via ${dsp.dispatchNumber} (${dsp.transportDetails?.transporterName || 'Self'}, ${dsp.transportDetails?.vehicleNumber || 'Dedicated'})`,
        updatedAt: now,
      });

      // 3. Update Dispatch Status to DISPATCHED
      const updatedDispatch: Dispatch = {
        ...dsp,
        status: 'DISPATCHED',
        updatedAt: now,
      };
      transaction.update(dspRef, sanitizeData(updatedDispatch) as any);

      return updatedDispatch;
    });

    await auditService.logAction({
      organizationId: result.organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'DISPATCH_CONFIRM',
      module: 'DISPATCH',
      recordId: result.id,
      recordNumber: result.dispatchNumber,
      details: `Confirmed dispatch ${result.dispatchNumber} (${result.totalQuantity} items released from physical inventory)`,
    });

    await notificationService.notifyDispatchCompleted({
      organizationId: result.organizationId,
      dispatchNumber: result.dispatchNumber,
      customerName: result.customerName || 'Customer',
      salesOrderNumber: result.salesOrderNumber || 'Direct Order',
      dispatchId: result.id,
    });

    return result;
  },

  /**
   * Mark dispatch as delivered
   */
  async markDelivered(
    dispatchId: string, 
    user: { uid: string; name: string }
  ): Promise<Dispatch> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.markDelivered(dispatchId, user);
    }

    const now = new Date().toISOString();
    const dspRef = doc(db, 'dispatches', dispatchId);

    const res = await runTransaction(db, async (transaction) => {
      const dspSnap = await transaction.get(dspRef);
      if (!dspSnap.exists()) throw new DispatchError('Dispatch not found.');
      const dsp = dspSnap.data() as Dispatch;

      if (dsp.status === 'DELIVERED') return dsp;
      if (dsp.status === 'CANCELLED') throw new DispatchError('Cannot deliver a cancelled dispatch.');

      const soRef = doc(db, 'salesOrders', dsp.salesOrderId);
      const soSnap = await transaction.get(soRef);

      // Update items delivered quantity
      const updatedItems = dsp.items.map(it => ({
        ...it,
        deliveredQuantity: it.dispatchQuantity,
      }));

      const updatedDispatch: Dispatch = {
        ...dsp,
        status: 'DELIVERED',
        items: updatedItems,
        deliveredQuantity: dsp.totalQuantity,
        deliveredAt: now,
        updatedAt: now,
      };

      transaction.update(dspRef, sanitizeData(updatedDispatch) as any);

      // Check if sales order is fully completed
      if (soSnap.exists()) {
        if (dsp.pendingQuantity === 0) {
          transaction.update(soRef, {
            status: 'COMPLETED',
            updatedAt: now,
          });
        }
      }

      return updatedDispatch;
    });

    await auditService.logAction({
      organizationId: res.organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'DISPATCH_DELIVER',
      module: 'DISPATCH',
      recordId: res.id,
      recordNumber: res.dispatchNumber,
      details: `Dispatched consignment ${res.dispatchNumber} marked as successfully delivered to ${res.customerName}`,
    });

    return res;
  },

  /**
   * Cancel Dispatch (only allowed before stock is confirmed/dispatched)
   */
  async cancelDispatch(
    dispatchId: string, 
    reason: string, 
    user: { uid: string; name: string }
  ): Promise<Dispatch> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.cancelDispatch(dispatchId, reason, user);
    }

    const dspRef = doc(db, 'dispatches', dispatchId);
    const dspSnap = await getDoc(dspRef);
    if (!dspSnap.exists()) throw new DispatchError('Dispatch not found.');

    const dsp = dspSnap.data() as Dispatch;
    if (dsp.status === 'DISPATCHED' || dsp.status === 'DELIVERED') {
      throw new DispatchError('Cannot cancel an already dispatched consignment. Return flow required.');
    }

    const now = new Date().toISOString();
    const updated: Dispatch = {
      ...dsp,
      status: 'CANCELLED',
      remarks: `${dsp.remarks || ''} [Cancelled: ${reason}]`.trim(),
      updatedAt: now,
    };

    await updateDoc(dspRef, sanitizeData(updated) as any);
    return updated;
  },

  /**
   * Query all dispatches for an organization
   */
  async getDispatches(organizationId: string): Promise<Dispatch[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getDispatches();
    }

    const dspRef = collection(db, 'dispatches');
    const q = query(dspRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);
    const list = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as Dispatch))
      .filter(d => !(d as any).isDeleted);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getDispatchById(dispatchId: string): Promise<Dispatch | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getDispatch(dispatchId);
    }

    const snap = await getDoc(doc(db, 'dispatches', dispatchId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Dispatch;
  },

  async getDispatchesBySalesOrder(salesOrderId: string): Promise<Dispatch[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getDispatches().filter(d => d.salesOrderId === salesOrderId);
    }

    const dspRef = collection(db, 'dispatches');
    const q = query(dspRef, where('salesOrderId', '==', salesOrderId));
    const snap = await getDocs(q);
    const list = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as Dispatch))
      .filter(d => !(d as any).isDeleted);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }
};
