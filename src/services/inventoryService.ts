import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  onSnapshot,
  limit, 
  runTransaction
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { auditService } from './auditService';
import { localTestStore } from './localTestStore';
import type { 
  Product, 
  Category, 
  Location, 
  LocationStock, 
  StockMovement, 
  StockReservation, 
  StockTransfer, 
  InventoryDashboardStats, 
  StockShortageItem,
  ProductStatus
} from '../types';

/**
 * Strips undefined properties recursively so Firestore does not reject documents
 */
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

export interface CreateProductInput {
  organizationId: string;
  sku?: string;
  name: string;
  category?: string;
  categoryId?: string;
  description?: string;
  unit: Product['unit'];
  purchasePrice: number;
  sellingPrice: number;
  taxRate: number;
  minStock?: number;
  reorderLevel?: number;
  active?: boolean;
  imageUrl?: string;
  initialLocationId?: string;
  initialStock?: number;
}

export interface ReserveStockInput {
  organizationId: string;
  salesOrderId: string;
  salesOrderNumber: string;
  locationId: string;
  items: Array<{
    productId: string;
    productName?: string;
    quantity: number;
  }>;
}

export interface TransferStockInput {
  organizationId: string;
  sourceLocationId: string;
  destinationLocationId: string;
  productId: string;
  quantity: number;
  remarks?: string;
}

export interface StockAdjustmentInput {
  organizationId: string;
  locationId: string;
  productId: string;
  quantityChange: number; // positive for addition, negative for reduction
  movementType: 'ADJUSTMENT' | 'DAMAGE' | 'RETURN' | 'STOCK_IN' | 'STOCK_OUT';
  remarks: string;
}

export class ShortageError extends Error {
  public shortages: StockShortageItem[];
  constructor(message: string, shortages: StockShortageItem[]) {
    super(message);
    this.name = 'ShortageError';
    this.shortages = shortages;
  }
}

export const inventoryService = {
  /**
   * Atomic sequence numbering (e.g. MOV-2024-0001, TRF-2024-0001)
   */
  async generateSequenceNumber(organizationId: string, prefix: 'PRD' | 'MOV' | 'RES' | 'TRF'): Promise<string> {
    const year = new Date().getFullYear();
    const seqDocId = `${organizationId}_${prefix}_${year}`;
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
          prefix,
          year,
          currentSequence: updated,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        return updated;
      });

      return `${prefix}-${year}-${String(nextNumber).padStart(4, '0')}`;
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `${prefix}-${year}-${rand}`;
    }
  },

  // =========================================================================
  // 1. LOCATIONS MANAGEMENT
  // =========================================================================

  async getLocations(organizationId: string): Promise<Location[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getLocations();
    }

    try {
      const locRef = collection(db, 'locations');
      const q = query(locRef, where('organizationId', '==', organizationId));
      const snap = await getDocs(q);

      if (snap.empty) {
        return await this.seedDefaultLocations(organizationId);
      }

      const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Location));
      return list.sort((a, b) => (b.isPrimary ? 1 : 0) - (a.isPrimary ? 1 : 0));
    } catch (err) {
      console.warn('[InventoryService]: Unable to fetch locations from Firestore:', err);
      return [];
    }
  },

  async seedDefaultLocations(organizationId: string): Promise<Location[]> {
    const now = new Date().toISOString();
    const defaults: Location[] = [
      {
        id: `loc_main_${organizationId}`,
        organizationId,
        name: 'Main Central Warehouse',
        code: 'WH-MAIN',
        type: 'WAREHOUSE',
        address: 'Titanium City Centre, Prahlad Nagar, Ahmedabad, Gujarat',
        city: 'Ahmedabad',
        state: 'Gujarat',
        isPrimary: true,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `loc_coimbatore_${organizationId}`,
        organizationId,
        name: 'Coimbatore Distribution Hub',
        code: 'WH-CBE',
        type: 'BRANCH',
        address: 'Trichy Road, Singanallur, Coimbatore, Tamil Nadu',
        city: 'Coimbatore',
        state: 'Tamil Nadu',
        isPrimary: false,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `loc_chennai_${organizationId}`,
        organizationId,
        name: 'Chennai Logistics Depot',
        code: 'WH-MAA',
        type: 'DEPOT',
        address: 'Guindy Industrial Estate, Chennai, Tamil Nadu',
        city: 'Chennai',
        state: 'Tamil Nadu',
        isPrimary: false,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `loc_branch1_${organizationId}`,
        organizationId,
        name: 'Branch 1 - Ahmedabad Solar Yard',
        code: 'WH-BR1',
        type: 'BRANCH',
        address: 'Changodar GIDC Industrial Area, Ahmedabad, Gujarat',
        city: 'Ahmedabad',
        state: 'Gujarat',
        isPrimary: false,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
      {
        id: `loc_branch2_${organizationId}`,
        organizationId,
        name: 'Branch 2 - Surat Diamond City Bay',
        code: 'WH-BR2',
        type: 'BRANCH',
        address: 'Khajod Diamond Bourse, Surat, Gujarat',
        city: 'Surat',
        state: 'Gujarat',
        isPrimary: false,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      },
    ];

    for (const loc of defaults) {
      try {
        await setDoc(doc(db, 'locations', loc.id), sanitizeData(loc));
      } catch (err) {
        console.error('Failed to seed location:', loc.name, err);
      }
    }

    return defaults;
  },

  async createLocation(
    input: { organizationId: string; name: string; code: string; type: Location['type']; address: string; city?: string; state?: string; isPrimary?: boolean },
    _user?: { uid: string; name: string }
  ): Promise<Location> {
    const locRef = doc(collection(db, 'locations'));
    const now = new Date().toISOString();

    const loc: Location = {
      id: locRef.id,
      organizationId: input.organizationId,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      type: input.type,
      address: input.address,
      city: input.city,
      state: input.state,
      isPrimary: Boolean(input.isPrimary),
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(locRef, sanitizeData(loc));
    return loc;
  },

  // =========================================================================
  // 2. CATEGORIES MANAGEMENT
  // =========================================================================

  async getCategories(organizationId: string): Promise<Category[]> {
    try {
      const catRef = collection(db, 'categories');
      const q = query(catRef, where('organizationId', '==', organizationId));
      const snap = await getDocs(q);

      if (snap.empty) {
        return await this.seedDefaultCategories(organizationId);
      }

      return snap.docs.map(d => ({ id: d.id, ...d.data() } as Category));
    } catch (err) {
      console.warn('[InventoryService]: Unable to fetch categories from Firestore:', err);
      return [];
    }
  },

  async seedDefaultCategories(organizationId: string): Promise<Category[]> {
    const now = new Date().toISOString();
    const defaults = [
      { name: 'Solar Panels', code: 'CAT-PNL', defaultHsnCode: '85414300', defaultGstRate: 12 },
      { name: 'Solar Inverters', code: 'CAT-INV', defaultHsnCode: '85044090', defaultGstRate: 12 },
      { name: 'Mounting Structures', code: 'CAT-STR', defaultHsnCode: '73089090', defaultGstRate: 18 },
      { name: 'Balance of System (BOS)', code: 'CAT-BOS', defaultHsnCode: '85371000', defaultGstRate: 18 },
      { name: 'Energy Storage Batteries', code: 'CAT-BAT', defaultHsnCode: '85076000', defaultGstRate: 18 },
      { name: 'Solar Turnkey EPC & Services', code: 'CAT-EPC', defaultHsnCode: '995423', defaultGstRate: 18 },
    ];

    const result: Category[] = [];
    for (const c of defaults) {
      const id = `cat_${c.code.toLowerCase().replace('-', '_')}_${organizationId}`;
      const cat: Category = {
        id,
        organizationId,
        name: c.name,
        code: c.code,
        defaultHsnCode: c.defaultHsnCode,
        defaultGstRate: c.defaultGstRate,
        isActive: true,
        createdAt: now,
        updatedAt: now,
      };
      try {
        await setDoc(doc(db, 'categories', id), sanitizeData(cat));
        result.push(cat);
      } catch (err) {
        console.error('Failed to seed category:', c.name, err);
      }
    }
    return result;
  },

  async createCategory(
    input: { organizationId: string; name: string; code: string; defaultHsnCode: string; defaultGstRate: number },
    _user?: { uid: string; name: string }
  ): Promise<Category> {
    const catRef = doc(collection(db, 'categories'));
    const now = new Date().toISOString();

    const cat: Category = {
      id: catRef.id,
      organizationId: input.organizationId,
      name: input.name.trim(),
      code: input.code.trim().toUpperCase(),
      defaultHsnCode: input.defaultHsnCode.trim(),
      defaultGstRate: Number(input.defaultGstRate) || 12,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(catRef, sanitizeData(cat));
    return cat;
  },

  // =========================================================================
  // 3. PRODUCT MANAGEMENT
  // =========================================================================

  async getProducts(organizationId: string): Promise<Product[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getProducts();
    }

    const prodRef = collection(db, 'products');
    const q = query(prodRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const hasMissingStock = snap.docs.some((d) => {
      const raw = d.data();
      return (
        raw.totalPhysicalStock === undefined &&
        raw.physicalStock === undefined &&
        raw.currentStock === undefined
      );
    });

    const locTotalsByProduct = new Map<string, { physical: number; reserved: number }>();
    if (hasMissingStock) {
      const locSnap = await getDocs(
        query(collection(db, 'locationStock'), where('organizationId', '==', organizationId))
      ).catch(() => null);
      if (locSnap) {
        locSnap.forEach((ld) => {
          const l = ld.data();
          const pid = l.productId;
          if (!pid) return;
          const prev = locTotalsByProduct.get(pid) || { physical: 0, reserved: 0 };
          prev.physical += Number(l.physicalStock ?? 0);
          prev.reserved += Number(l.reservedStock ?? 0);
          locTotalsByProduct.set(pid, prev);
        });
      }
    }

    const list = snap.docs
      .filter((d) => d.data().isArchived !== true)
      .map((d) => {
      const raw = d.data();
      const locAgg = locTotalsByProduct.get(d.id);
      const physical = Number(
        raw.totalPhysicalStock ?? raw.physicalStock ?? raw.currentStock ?? locAgg?.physical ?? 0
      );
      const reserved = Number(
        raw.totalReservedStock ?? raw.reservedStock ?? locAgg?.reserved ?? 0
      );
      const safePhysical = Number.isFinite(physical) ? physical : 0;
      const safeReserved = Number.isFinite(reserved) ? reserved : 0;
      const available = safePhysical - safeReserved;
      return {
        ...raw,
        id: d.id,
        unit: raw.unit || 'NOS',
        purchasePrice: Number(raw.purchasePrice ?? 0),
        sellingPrice: Number(raw.sellingPrice ?? 0),
        taxRate: Number(raw.taxRate ?? 18),
        minStock: Number(raw.minStock ?? 5),
        reorderLevel: Number(raw.reorderLevel ?? 10),
        totalPhysicalStock: safePhysical,
        totalReservedStock: safeReserved,
        totalAvailableStock: available,
        totalDamagedStock: Number(raw.totalDamagedStock ?? 0),
        totalInTransitStock: Number(raw.totalInTransitStock ?? 0),
      } as Product;
    });
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  subscribeToProducts(
    organizationId: string,
    onUpdate: (products: Product[]) => void,
    onError?: (err: Error) => void
  ): () => void {
    if (localTestStore.isTestModeActive()) {
      onUpdate(localTestStore.getProducts());
      return () => {};
    }

    const prodRef = collection(db, 'products');
    const q = query(prodRef, where('organizationId', '==', organizationId));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs
      .filter((d) => d.data().isArchived !== true)
      .map((d) => {
          const raw = d.data();
          const physical = Number(raw.totalPhysicalStock ?? raw.physicalStock ?? raw.currentStock ?? 0);
          const reserved = Number(raw.totalReservedStock ?? raw.reservedStock ?? 0);
          const safePhysical = Number.isFinite(physical) ? physical : 0;
          const safeReserved = Number.isFinite(reserved) ? reserved : 0;
          return {
            ...raw,
            id: d.id,
            unit: raw.unit || 'NOS',
            purchasePrice: Number(raw.purchasePrice ?? 0),
            sellingPrice: Number(raw.sellingPrice ?? 0),
            taxRate: Number(raw.taxRate ?? 18),
            minStock: Number(raw.minStock ?? 5),
            reorderLevel: Number(raw.reorderLevel ?? 10),
            totalPhysicalStock: safePhysical,
            totalReservedStock: safeReserved,
            totalAvailableStock: safePhysical - safeReserved,
            totalDamagedStock: Number(raw.totalDamagedStock ?? 0),
            totalInTransitStock: Number(raw.totalInTransitStock ?? 0),
          } as Product;
        });
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(list);
      },
      (err) => {
        console.error('[InventoryService]: Products real-time listener error:', err);
        if (onError) onError(err);
      }
    );
  },

  async getProductById(productId: string): Promise<Product | null> {
    const snap = await getDoc(doc(db, 'products', productId));
    if (!snap.exists()) return null;
    const raw = snap.data();
    const physical = Number(raw.totalPhysicalStock ?? raw.physicalStock ?? raw.currentStock ?? 0);
    const reserved = Number(raw.totalReservedStock ?? raw.reservedStock ?? 0);
    const safePhysical = Number.isFinite(physical) ? physical : 0;
    const safeReserved = Number.isFinite(reserved) ? reserved : 0;
    return {
      ...raw,
      id: snap.id,
      unit: raw.unit || 'NOS',
      totalPhysicalStock: safePhysical,
      totalReservedStock: safeReserved,
      totalAvailableStock: safePhysical - safeReserved,
    } as Product;
  },

  async createProduct(
    input: CreateProductInput, 
    user: { uid: string; name: string }
  ): Promise<Product> {
    const prodRef = doc(collection(db, 'products'));
    const now = new Date().toISOString();

    // Auto-generate SKU if omitted
    const sku = input.sku?.trim().toUpperCase() || `SKU-${Date.now().toString(36).toUpperCase()}`;
    const minStock = Number(input.minStock) || 5;
    const reorderLevel = Number(input.reorderLevel) || 10;
    const purchasePrice = Number(input.purchasePrice) || 0;
    const sellingPrice = Number(input.sellingPrice) || 0;
    const taxRate = Number(input.taxRate) || 18;

    const initialStock = Math.max(0, Number(input.initialStock) || 0);
    if (initialStock > 0 && !input.initialLocationId?.trim()) {
      throw new Error('A valid receiving warehouse location is required when opening stock is greater than zero.');
    }

    const cleanCategory = input.category?.trim();
    const cleanCategoryId = input.categoryId?.trim();

    const product: Product = {
      id: prodRef.id,
      organizationId: input.organizationId,
      sku,
      name: input.name.trim(),
      ...(cleanCategory ? { category: cleanCategory } : {}),
      ...(cleanCategoryId ? { categoryId: cleanCategoryId } : {}),
      description: input.description?.trim() || '',
      unit: input.unit || 'NOS',
      purchasePrice,
      sellingPrice,
      taxRate,
      minStock,
      reorderLevel,
      active: input.active !== false,
      imageUrl: input.imageUrl?.trim() || '',
      status: initialStock > 0 ? (initialStock <= reorderLevel ? 'LOW_STOCK' : 'ACTIVE') : 'OUT_OF_STOCK',
      totalPhysicalStock: initialStock,
      totalReservedStock: 0,
      totalAvailableStock: initialStock, // Formula: Physical - Reserved
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    // Save product
    await setDoc(prodRef, sanitizeData(product));

    // If initial stock provided and location specified, create locationStock & movement ledger
    if (initialStock > 0 && input.initialLocationId) {
      let locName = 'Initial Location Stock';
      try {
        const locSnap = await getDoc(doc(db, 'locations', input.initialLocationId));
        if (locSnap.exists()) {
          locName = (locSnap.data() as Location).name || locName;
        }
      } catch {
        // Fallback to default label if locations collection is restricted
      }

      const locStockDocId = `${input.organizationId}_${product.id}_${input.initialLocationId}`;
      const locStockRef = doc(db, 'locationStock', locStockDocId);

      const locStock: LocationStock = {
        id: locStockDocId,
        organizationId: input.organizationId,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        locationId: input.initialLocationId,
        locationName: locName,
        physicalStock: initialStock,
        reservedStock: 0,
        availableStock: initialStock,
        damagedStock: 0,
        inTransitStock: 0,
        updatedAt: now,
      };
      await setDoc(locStockRef, sanitizeData(locStock));

      // Append movement record
      const movNumber = await this.generateSequenceNumber(input.organizationId, 'MOV');
      const movDoc = doc(collection(db, 'stockMovements'));
      const movement: StockMovement = {
        id: movDoc.id,
        organizationId: input.organizationId,
        movementNumber: movNumber,
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        locationId: input.initialLocationId,
        locationName: locName,
        quantity: initialStock,
        beforeQuantity: 0,
        afterQuantity: initialStock,
        movementType: 'STOCK_IN',
        referenceDocument: {
          type: 'PURCHASE_RECEIPT',
          id: product.id,
          documentNumber: 'OPENING-STOCK',
        },
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: 'Opening inventory stock receipt',
        createdAt: now,
      };
      await setDoc(movDoc, sanitizeData(movement));
    }

    return product;
  },

  /**
   * Adjust total physical stock to an explicit target quantity inside an atomic transaction.
   * Preserves all existing reservations, updates Available = Physical - Reserved, and logs
   * an immutable MANUAL_ADJUSTMENT stockMovement.
   */
  async adjustPhysicalStockAbsolute(input: {
    organizationId: string;
    productId: string;
    locationId: string;
    newPhysicalStock: number;
    reason: string;
    user: { uid: string; name: string };
  }): Promise<Product> {
    const targetPhysical = Math.max(0, Math.floor(Number(input.newPhysicalStock)));
    if (!Number.isFinite(targetPhysical) || targetPhysical < 0) {
      throw new Error('Physical stock must be a valid non-negative number.');
    }

    const now = new Date().toISOString();
    const locId = input.locationId || `loc_main_${input.organizationId}`;
    const locStockId = `${locId}_${input.productId}`;
    const prodRef = doc(db, 'products', input.productId);
    const locStockRef = doc(db, 'locationStock', locStockId);
    const locRef = doc(db, 'locations', locId);
    const movNumber = await this.generateSequenceNumber(input.organizationId, 'MOV');
    const movDocRef = doc(collection(db, 'stockMovements'));

    return await runTransaction(db, async (transaction) => {
      const prodSnap = await transaction.get(prodRef);
      if (!prodSnap.exists()) throw new Error('Product does not exist.');
      const prodData = prodSnap.data() as Product;

      const prevTotalPhysical = Number(
        prodData.totalPhysicalStock ?? (prodData as any).physicalStock ?? (prodData as any).currentStock ?? 0
      );
      const prevTotalReserved = Number(
        prodData.totalReservedStock ?? (prodData as any).reservedStock ?? 0
      );
      if (targetPhysical < prevTotalReserved) {
        throw new Error(
          `Cannot set physical stock (${targetPhysical}) below existing reserved stock (${prevTotalReserved}). Available stock cannot be negative.`
        );
      }
      const delta = targetPhysical - prevTotalPhysical;
      if (delta === 0) {
        return {
          ...prodData,
          id: prodSnap.id,
          totalPhysicalStock: prevTotalPhysical,
          totalReservedStock: prevTotalReserved,
          totalAvailableStock: prevTotalPhysical - prevTotalReserved,
        };
      }

      let locName = 'Main Warehouse';
      try {
        const locSnap = await transaction.get(locRef);
        if (locSnap.exists()) {
          locName = (locSnap.data() as Location).name || locName;
        }
      } catch {
        // Fallback label if location doc does not exist yet
      }

      const locStockSnap = await transaction.get(locStockRef);
      const locData = locStockSnap.exists() ? (locStockSnap.data() as LocationStock) : null;
      const curLocPhysical = Number(locData?.physicalStock ?? 0);
      const curLocReserved = Number(locData?.reservedStock ?? 0);
      const newLocPhysical = Math.max(0, curLocPhysical + delta);
      const newLocAvailable = newLocPhysical - curLocReserved;

      const updatedLocStock: LocationStock = {
        id: locStockId,
        organizationId: input.organizationId,
        productId: prodSnap.id,
        productName: prodData.name,
        sku: prodData.sku,
        locationId: locId,
        locationName: locName,
        physicalStock: newLocPhysical,
        reservedStock: curLocReserved,
        availableStock: newLocAvailable,
        damagedStock: Number(locData?.damagedStock ?? 0),
        inTransitStock: Number(locData?.inTransitStock ?? 0),
        lastStockMovementAt: now,
        updatedAt: now,
      };
      transaction.set(locStockRef, sanitizeData(updatedLocStock), { merge: true });

      const newTotalAvailable = targetPhysical - prevTotalReserved;
      let newStatus: ProductStatus = prodData.status;
      if (newTotalAvailable <= 0) {
        newStatus = 'OUT_OF_STOCK';
      } else if (newTotalAvailable <= (prodData.reorderLevel ?? 10)) {
        newStatus = 'LOW_STOCK';
      } else {
        newStatus = 'ACTIVE';
      }

      transaction.update(prodRef, {
        totalPhysicalStock: targetPhysical,
        totalReservedStock: prevTotalReserved,
        totalAvailableStock: newTotalAvailable,
        status: newStatus,
        updatedAt: now,
      });

      const movement: StockMovement = {
        id: movDocRef.id,
        organizationId: input.organizationId,
        movementNumber: movNumber,
        productId: prodSnap.id,
        productName: prodData.name,
        sku: prodData.sku,
        locationId: locId,
        locationName: locName,
        quantity: Math.abs(delta),
        beforeQuantity: prevTotalPhysical,
        afterQuantity: targetPhysical,
        movementType: 'ADJUSTMENT',
        referenceDocument: {
          type: 'MANUAL_ADJUSTMENT',
          id: prodSnap.id,
          documentNumber: movNumber,
        },
        userId: input.user.uid,
        userName: input.user.name,
        timestamp: now,
        remarks: input.reason.trim() || `Physical stock adjusted from ${prevTotalPhysical} to ${targetPhysical}`,
        createdAt: now,
      };
      transaction.set(movDocRef, sanitizeData(movement));

      return {
        ...prodData,
        id: prodSnap.id,
        totalPhysicalStock: targetPhysical,
        totalReservedStock: prevTotalReserved,
        totalAvailableStock: newTotalAvailable,
        status: newStatus,
        updatedAt: now,
      };
    });
  },

  async updateProduct(
    productId: string, 
    updates: Partial<Product>, 
    _user?: { uid: string; name: string }
  ): Promise<Product> {
    const current = await this.getProductById(productId);
    if (!current) throw new Error('Product not found');

    const now = new Date().toISOString();
    const updatedPayload: Partial<Product> = {
      ...updates,
      updatedAt: now,
    };

    // Recalculate status if reorder thresholds changed
    if (updates.reorderLevel !== undefined || updates.minStock !== undefined) {
      const reorder = updates.reorderLevel ?? current.reorderLevel;
      if (current.totalAvailableStock <= 0) {
        updatedPayload.status = 'OUT_OF_STOCK';
      } else if (current.totalAvailableStock <= reorder) {
        updatedPayload.status = 'LOW_STOCK';
      } else {
        updatedPayload.status = 'ACTIVE';
      }
    }

    await updateDoc(doc(db, 'products', productId), sanitizeData(updatedPayload));
    return { ...current, ...updatedPayload };
  },

  /**
   * Admin-only soft delete / archive product.
   * Preserves all historical sales orders, invoices, stock movements, and reports.
   */
  async archiveProduct(
    organizationId: string,
    productId: string,
    actor: { uid: string; name: string }
  ): Promise<{ archived: boolean; hasHistoricalReferences: boolean }> {
    const prodRef = doc(db, 'products', productId);
    const snap = await getDoc(prodRef);
    if (!snap.exists()) {
      throw new Error('Product not found.');
    }

    const movSnap = await getDocs(
      query(
        collection(db, 'stockMovements'),
        where('organizationId', '==', organizationId),
        where('productId', '==', productId)
      )
    ).catch(() => null);
    const hasHistoricalReferences = Boolean(movSnap && !movSnap.empty);

    const now = new Date().toISOString();
    await updateDoc(prodRef, {
      active: false,
      isArchived: true,
      archivedAt: now,
      archivedBy: actor.uid,
      updatedAt: now,
    });

    return { archived: true, hasHistoricalReferences };
  },

  // =========================================================================
  // 4. MULTI-LOCATION STOCK TRACKING
  // =========================================================================

  /**
   * Natural compound ID: `${organizationId}_${productId}_${locationId}`
   */
  getLocationStockDocId(organizationId: string, productId: string, locationId: string): string {
    return `${organizationId}_${productId}_${locationId}`;
  },

  async getLocationStock(organizationId: string, productId: string, locationId: string): Promise<LocationStock | null> {
    const docId = this.getLocationStockDocId(organizationId, productId, locationId);
    const snap = await getDoc(doc(db, 'locationStock', docId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as LocationStock;
  },

  async getAllLocationStocks(organizationId: string): Promise<LocationStock[]> {
    const stRef = collection(db, 'locationStock');
    const q = query(stRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as LocationStock));
  },

  async getProductStockAllLocations(organizationId: string, productId: string): Promise<LocationStock[]> {
    const stRef = collection(db, 'locationStock');
    const q = query(
      stRef, 
      where('organizationId', '==', organizationId),
      where('productId', '==', productId)
    );
    const snap = await getDocs(q);
    return snap.docs.map(d => ({ id: d.id, ...d.data() } as LocationStock));
  },

  // =========================================================================
  // 5. ATOMIC STOCK MOVEMENTS & TRANSACTIONS
  // =========================================================================

  /**
   * Add stock inward (Goods Receipt / Purchase Inward) via Firestore Transaction
   */
  async addStockInward(
    input: {
      organizationId: string;
      productId: string;
      locationId: string;
      quantity: number;
      referenceDocumentNumber?: string;
      remarks?: string;
    },
    user: { uid: string; name: string }
  ): Promise<{ product: Product; locationStock: LocationStock; movement: StockMovement }> {
    const qty = Math.max(1, Number(input.quantity) || 0);
    const now = new Date().toISOString();
    const locStockId = this.getLocationStockDocId(input.organizationId, input.productId, input.locationId);

    const prodRef = doc(db, 'products', input.productId);
    const locStockRef = doc(db, 'locationStock', locStockId);
    const locRef = doc(db, 'locations', input.locationId);
    const movNumber = await this.generateSequenceNumber(input.organizationId, 'MOV');
    const movDocRef = doc(collection(db, 'stockMovements'));

    return await runTransaction(db, async (transaction) => {
      const prodSnap = await transaction.get(prodRef);
      if (!prodSnap.exists()) throw new Error('Product does not exist');
      const prodData = prodSnap.data() as Product;

      const locSnap = await transaction.get(locRef);
      const locName = locSnap.exists() ? (locSnap.data() as Location).name : 'Warehouse Location';

      const locStockSnap = await transaction.get(locStockRef);
      let currentPhysical = 0;
      let currentReserved = 0;
      let currentDamaged = 0;
      let currentInTransit = 0;

      if (locStockSnap.exists()) {
        const d = locStockSnap.data() as LocationStock;
        currentPhysical = d.physicalStock || 0;
        currentReserved = d.reservedStock || 0;
        currentDamaged = d.damagedStock || 0;
        currentInTransit = d.inTransitStock || 0;
      }

      const beforeAvailable = currentPhysical - currentReserved;
      const newPhysical = currentPhysical + qty;
      const newAvailable = newPhysical - currentReserved; // Formula: Available = Physical - Reserved

      // Update locationStock
      const updatedLocStock: LocationStock = {
        id: locStockId,
        organizationId: input.organizationId,
        productId: prodData.id,
        productName: prodData.name,
        sku: prodData.sku,
        locationId: input.locationId,
        locationName: locName,
        physicalStock: newPhysical,
        reservedStock: currentReserved,
        availableStock: newAvailable,
        damagedStock: currentDamaged,
        inTransitStock: currentInTransit,
        lastStockMovementAt: now,
        updatedAt: now,
      };
      transaction.set(locStockRef, sanitizeData(updatedLocStock), { merge: true });

      // Update Product aggregated stock
      const prodNewPhysical = (prodData.totalPhysicalStock || 0) + qty;
      const prodNewReserved = prodData.totalReservedStock || 0;
      const prodNewAvailable = prodNewPhysical - prodNewReserved;

      let newStatus: ProductStatus = prodData.status;
      if (prodNewAvailable <= 0) {
        newStatus = 'OUT_OF_STOCK';
      } else if (prodNewAvailable <= prodData.reorderLevel) {
        newStatus = 'LOW_STOCK';
      } else {
        newStatus = 'ACTIVE';
      }

      transaction.update(prodRef, {
        totalPhysicalStock: prodNewPhysical,
        totalAvailableStock: prodNewAvailable,
        status: newStatus,
        updatedAt: now,
      });

      // Append Movement Record
      const movement: StockMovement = {
        id: movDocRef.id,
        organizationId: input.organizationId,
        movementNumber: movNumber,
        productId: prodData.id,
        productName: prodData.name,
        sku: prodData.sku,
        locationId: input.locationId,
        locationName: locName,
        quantity: qty,
        beforeQuantity: beforeAvailable,
        afterQuantity: newAvailable,
        movementType: 'STOCK_IN',
        referenceDocument: {
          type: 'PURCHASE_RECEIPT',
          id: input.referenceDocumentNumber || 'GRN-INWARD',
          documentNumber: input.referenceDocumentNumber || movNumber,
        },
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: input.remarks || 'Stock receipt into warehouse',
        createdAt: now,
      };
      transaction.set(movDocRef, sanitizeData(movement));

      return {
        product: { ...prodData, totalPhysicalStock: prodNewPhysical, totalAvailableStock: prodNewAvailable, status: newStatus },
        locationStock: updatedLocStock,
        movement,
      };
    });
  },

  // =========================================================================
  // 6. ATOMIC STOCK RESERVATION (CRITICAL INVARIANT RULE)
  // =========================================================================

  /**
   * Atomically checks available stock and locks reservations for a Sales Order.
   * INVARIANT: Never allow Available Stock < 0!
   * If any requested item is unavailable, throws ShortageError with detailed deficit.
   */
  async reserveStockForSalesOrder(
    input: ReserveStockInput, 
    user: { uid: string; name: string; role?: string }
  ): Promise<{ reservations: StockReservation[]; salesOrderStatus: string }> {
    if (localTestStore.isTestModeActive()) {
      try {
        return localTestStore.reserveStockForSalesOrder(input, user);
      } catch (err: any) {
        if (err.shortages) {
          throw new ShortageError(err.message, err.shortages);
        }
        throw err;
      }
    }

    if (!input.items || input.items.length === 0) {
      throw new Error('No items specified for stock reservation.');
    }

    const now = new Date().toISOString();
    const locRef = doc(db, 'locations', input.locationId);
    const soRef = doc(db, 'salesOrders', input.salesOrderId);

    try {
      const result = await runTransaction(db, async (transaction) => {
      // 1. Verify Sales Order exists
      const soSnap = await transaction.get(soRef);
      if (!soSnap.exists()) {
        throw new Error(`Sales Order ${input.salesOrderNumber} not found.`);
      }

      const locSnap = await transaction.get(locRef);
      const locName = locSnap.exists() ? (locSnap.data() as Location).name : 'Specified Warehouse';

      // 2. Pre-read and validate all requested items atomically
      const itemsToReserve: Array<{
        productId: string;
        productName: string;
        sku: string;
        requestedQty: number;
        currentPhysical: number;
        currentReserved: number;
        currentAvailable: number;
        prodSnapData: Product;
        locStockRef: any;
      }> = [];

      const shortages: StockShortageItem[] = [];

      for (const item of input.items) {
        const prodRef = doc(db, 'products', item.productId);
        const locStockId = this.getLocationStockDocId(input.organizationId, item.productId, input.locationId);
        const locStockRef = doc(db, 'locationStock', locStockId);

        const prodSnap = await transaction.get(prodRef);
        if (!prodSnap.exists()) {
          throw new Error(`Product ${item.productId} not found.`);
        }
        const prodData = prodSnap.data() as Product;

        const locStockSnap = await transaction.get(locStockRef);
        let physical = 0;
        let reserved = 0;

        if (locStockSnap.exists()) {
          const locStockData = locStockSnap.data() as LocationStock;
          physical = locStockData.physicalStock || 0;
          reserved = locStockData.reservedStock || 0;
        }

        const available = physical - reserved; // Formula: Available = Physical - Reserved

        if (available < item.quantity) {
          shortages.push({
            productId: item.productId,
            productName: prodData.name,
            sku: prodData.sku,
            requestedQty: item.quantity,
            physicalQty: physical,
            reservedQty: reserved,
            availableQty: available,
            shortageQty: item.quantity - Math.max(0, available),
          });
        }

        itemsToReserve.push({
          productId: item.productId,
          productName: prodData.name,
          sku: prodData.sku,
          requestedQty: item.quantity,
          currentPhysical: physical,
          currentReserved: reserved,
          currentAvailable: available,
          prodSnapData: prodData,
          locStockRef,
        });
      }

      // If any shortage exists, STRICTLY REJECT RESERVATION!
      if (shortages.length > 0) {
        // Record Shortage info on Sales Order so dashboard displays pending procurement
        transaction.update(soRef, {
          stockStatus: 'SHORTAGE', // Cannot fulfill reservation
          remarks: `Stock Shortage Detected for order ${input.salesOrderNumber}. Deficit on ${shortages.length} product(s).`,
          updatedAt: now,
        });

        const errorMsg = shortages
          .map(s => `${s.productName} (Req: ${s.requestedQty}, Available: ${s.availableQty}, Shortage: ${s.shortageQty})`)
          .join('; ');
        throw new ShortageError(`Stock reservation failed due to shortages: ${errorMsg}`, shortages);
      }

      // 3. All items available! Execute atomic reservation mutations
      const createdReservations: StockReservation[] = [];

      for (const item of itemsToReserve) {
        const newReserved = item.currentReserved + item.requestedQty;
        const newAvailable = item.currentPhysical - newReserved;

        // CRITICAL INVARIANT ASSERTION: Never allow Available Stock < 0
        if (newAvailable < 0) {
          throw new Error(`CRITICAL INVARIANT VIOLATION: Available stock for ${item.productName} would become negative (${newAvailable}). Reservation aborted.`);
        }

        // Update Location Stock
        transaction.set(item.locStockRef, sanitizeData({
          organizationId: input.organizationId,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          locationId: input.locationId,
          locationName: locName,
          physicalStock: item.currentPhysical,
          reservedStock: newReserved,
          availableStock: newAvailable,
          updatedAt: now,
        }), { merge: true });

        // Update Product Aggregated Stock
        const prodRef = doc(db, 'products', item.productId);
        const prodNewReserved = (item.prodSnapData.totalReservedStock || 0) + item.requestedQty;
        const prodNewAvailable = (item.prodSnapData.totalPhysicalStock || 0) - prodNewReserved;
        
        let newStatus: ProductStatus = item.prodSnapData.status;
        if (prodNewAvailable <= 0) {
          newStatus = 'OUT_OF_STOCK';
        } else if (prodNewAvailable <= item.prodSnapData.reorderLevel) {
          newStatus = 'LOW_STOCK';
        }

        transaction.update(prodRef, {
          totalReservedStock: prodNewReserved,
          totalAvailableStock: prodNewAvailable,
          status: newStatus,
          updatedAt: now,
        });

        // Create Stock Reservation Record
        const resDocRef = doc(collection(db, 'stockReservations'));
        const reservation: StockReservation = {
          id: resDocRef.id,
          organizationId: input.organizationId,
          reservationNumber: `RES-${Date.now().toString(36).toUpperCase()}`,
          salesOrderId: input.salesOrderId,
          salesOrderNumber: input.salesOrderNumber,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          locationId: input.locationId,
          locationName: locName,
          quantity: item.requestedQty,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
          createdBy: user.uid,
        };
        transaction.set(resDocRef, sanitizeData(reservation));
        createdReservations.push(reservation);

        // Append Movement Ledger Record
        const movDocRef = doc(collection(db, 'stockMovements'));
        const movement: StockMovement = {
          id: movDocRef.id,
          organizationId: input.organizationId,
          movementNumber: `MOV-${Date.now().toString(36).toUpperCase()}`,
          productId: item.productId,
          productName: item.productName,
          sku: item.sku,
          locationId: input.locationId,
          locationName: locName,
          quantity: item.requestedQty,
          beforeQuantity: item.currentAvailable,
          afterQuantity: newAvailable,
          movementType: 'RESERVATION',
          referenceDocument: {
            type: 'SALES_ORDER',
            id: input.salesOrderId,
            documentNumber: input.salesOrderNumber,
          },
          userId: user.uid,
          userName: user.name,
          timestamp: now,
          remarks: `Stock reserved for Sales Order #${input.salesOrderNumber}`,
          createdAt: now,
        };
        transaction.set(movDocRef, sanitizeData(movement));
      }

      // 4. Update Sales Order status to RESERVED
      transaction.update(soRef, {
        stockStatus: 'RESERVED',
        remarks: `Stock successfully locked in ${locName} for order fulfillment.`,
        updatedAt: now,
      });

      return {
        reservations: createdReservations,
        salesOrderStatus: 'RESERVED',
      };
    });

    try {
      for (const res of result.reservations) {
        await auditService.logAction({
          organizationId: input.organizationId,
          userId: user.uid,
          userName: user.name,
          action: 'STOCK_RESERVE',
          module: 'INVENTORY',
          recordId: res.id,
          recordNumber: res.reservationNumber,
          details: `Reserved ${res.quantity} units of ${res.productName} for order #${input.salesOrderNumber}`,
        });
      }
    } catch {
      // Non-blocking audit logging
    }

    return result;
    } catch (err) {
      if (err instanceof ShortageError) {
        try {
          await updateDoc(soRef, {
            stockStatus: 'SHORTAGE',
            remarks: `Stock Shortage Detected for order ${input.salesOrderNumber}. Deficit on ${err.shortages.length} product(s).`,
            updatedAt: new Date().toISOString(),
          });
        } catch (updateErr) {
          console.warn('Could not update Sales Order with SHORTAGE status:', updateErr);
        }
      }
      throw err;
    }
  },

  /**
   * Release stock reservation (e.g. order cancelled or items replaced)
   */
  async releaseStockReservation(
    salesOrderId: string, 
    user: { uid: string; name: string; role?: string },
    organizationId: string
  ): Promise<void> {
    if (localTestStore.isTestModeActive()) {
      localTestStore.releaseStockReservation(salesOrderId, user);
      return;
    }

    const resRef = collection(db, 'stockReservations');
    const q = query(
      resRef, 
      where('organizationId', '==', organizationId),
      where('salesOrderId', '==', salesOrderId),
      where('status', '==', 'ACTIVE')
    );
    const snap = await getDocs(q);
    if (snap.empty) return;

    const now = new Date().toISOString();

    for (const resDoc of snap.docs) {
      const resData = resDoc.data() as StockReservation;
      const locStockId = this.getLocationStockDocId(organizationId, resData.productId, resData.locationId);

      await runTransaction(db, async (transaction) => {
        const locStockRef = doc(db, 'locationStock', locStockId);
        const prodRef = doc(db, 'products', resData.productId);

        const locStockSnap = await transaction.get(locStockRef);
        const prodSnap = await transaction.get(prodRef);

        if (locStockSnap.exists()) {
          const ls = locStockSnap.data() as LocationStock;
          const newReserved = Math.max(0, (ls.reservedStock || 0) - resData.quantity);
          const newAvailable = (ls.physicalStock || 0) - newReserved;

          transaction.update(locStockRef, {
            reservedStock: newReserved,
            availableStock: newAvailable,
            updatedAt: now,
          });
        }

        if (prodSnap.exists()) {
          const ps = prodSnap.data() as Product;
          const prodNewReserved = Math.max(0, (ps.totalReservedStock || 0) - resData.quantity);
          const prodNewAvailable = (ps.totalPhysicalStock || 0) - prodNewReserved;

          transaction.update(prodRef, {
            totalReservedStock: prodNewReserved,
            totalAvailableStock: prodNewAvailable,
            updatedAt: now,
          });
        }

        // Mark reservation released
        transaction.update(resDoc.ref, {
          status: 'RELEASED',
          updatedAt: now,
        });

        // Add movement ledger entry
        const movDocRef = doc(collection(db, 'stockMovements'));
        const movement: StockMovement = {
          id: movDocRef.id,
          organizationId,
          movementNumber: `MOV-${Date.now().toString(36).toUpperCase()}`,
          productId: resData.productId,
          productName: resData.productName,
          sku: resData.sku,
          locationId: resData.locationId,
          locationName: resData.locationName,
          quantity: resData.quantity,
          beforeQuantity: locStockSnap.exists() ? (locStockSnap.data() as LocationStock).availableStock : 0,
          afterQuantity: locStockSnap.exists() ? (locStockSnap.data() as LocationStock).physicalStock - Math.max(0, (locStockSnap.data() as LocationStock).reservedStock - resData.quantity) : 0,
          movementType: 'RESERVATION_RELEASE',
          referenceDocument: {
            type: 'SALES_ORDER',
            id: salesOrderId,
            documentNumber: resData.salesOrderNumber,
          },
          userId: user.uid,
          userName: user.name,
          timestamp: now,
          remarks: `Reservation released for Sales Order #${resData.salesOrderNumber}`,
          createdAt: now,
        };
        transaction.set(movDocRef, sanitizeData(movement));
      });
    }

    // Update Sales Order pointer
    const soRef = doc(db, 'salesOrders', salesOrderId);
    try {
      await updateDoc(soRef, {
        stockStatus: 'UNCHECKED',
        updatedAt: now,
      });
    } catch {
      // ignore if SO doc missing
    }
  },

  // =========================================================================
  // 7. INTER-LOCATION STOCK TRANSFERS
  // =========================================================================

  /**
   * Transfer stock from Location A to Location B atomically via Firestore Transaction
   */
  async transferStock(
    input: TransferStockInput, 
    user: { uid: string; name: string }
  ): Promise<StockTransfer> {
    if (input.sourceLocationId === input.destinationLocationId) {
      throw new Error('Source and destination locations cannot be identical.');
    }
    const qty = Math.max(1, Number(input.quantity) || 0);
    const now = new Date().toISOString();

    const srcLocStockId = this.getLocationStockDocId(input.organizationId, input.productId, input.sourceLocationId);
    const dstLocStockId = this.getLocationStockDocId(input.organizationId, input.productId, input.destinationLocationId);

    const srcLocRef = doc(db, 'locations', input.sourceLocationId);
    const dstLocRef = doc(db, 'locations', input.destinationLocationId);
    const prodRef = doc(db, 'products', input.productId);
    const trfDocRef = doc(collection(db, 'stockTransfers'));
    const trfNumber = await this.generateSequenceNumber(input.organizationId, 'TRF');

    return await runTransaction(db, async (transaction) => {
      const srcLocSnap = await transaction.get(srcLocRef);
      const dstLocSnap = await transaction.get(dstLocRef);
      const prodSnap = await transaction.get(prodRef);

      if (!prodSnap.exists()) throw new Error('Product not found.');
      const prod = prodSnap.data() as Product;

      const srcLocName = srcLocSnap.exists() ? (srcLocSnap.data() as Location).name : 'Source Warehouse';
      const dstLocName = dstLocSnap.exists() ? (dstLocSnap.data() as Location).name : 'Destination Warehouse';

      const srcStockRef = doc(db, 'locationStock', srcLocStockId);
      const dstStockRef = doc(db, 'locationStock', dstLocStockId);

      const srcStockSnap = await transaction.get(srcStockRef);
      const dstStockSnap = await transaction.get(dstStockRef);

      let srcPhysical = 0;
      let srcReserved = 0;
      if (srcStockSnap.exists()) {
        const sd = srcStockSnap.data() as LocationStock;
        srcPhysical = sd.physicalStock || 0;
        srcReserved = sd.reservedStock || 0;
      }

      const srcAvailable = srcPhysical - srcReserved;
      if (srcAvailable < qty) {
        throw new Error(`Insufficient available stock at ${srcLocName}. Available: ${srcAvailable}, Requested: ${qty}`);
      }

      let dstPhysical = 0;
      let dstReserved = 0;
      if (dstStockSnap.exists()) {
        const dd = dstStockSnap.data() as LocationStock;
        dstPhysical = dd.physicalStock || 0;
        dstReserved = dd.reservedStock || 0;
      }

      // Deduct from Source
      const newSrcPhysical = srcPhysical - qty;
      const newSrcAvailable = newSrcPhysical - srcReserved;
      transaction.set(srcStockRef, sanitizeData({
        organizationId: input.organizationId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        locationId: input.sourceLocationId,
        locationName: srcLocName,
        physicalStock: newSrcPhysical,
        reservedStock: srcReserved,
        availableStock: newSrcAvailable,
        updatedAt: now,
      }), { merge: true });

      // Add to Destination
      const newDstPhysical = dstPhysical + qty;
      const newDstAvailable = newDstPhysical - dstReserved;
      transaction.set(dstStockRef, sanitizeData({
        organizationId: input.organizationId,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        locationId: input.destinationLocationId,
        locationName: dstLocName,
        physicalStock: newDstPhysical,
        reservedStock: dstReserved,
        availableStock: newDstAvailable,
        updatedAt: now,
      }), { merge: true });

      // Create Stock Transfer Record
      const transferRecord: StockTransfer = {
        id: trfDocRef.id,
        organizationId: input.organizationId,
        transferNumber: trfNumber,
        sourceLocationId: input.sourceLocationId,
        sourceLocationName: srcLocName,
        destinationLocationId: input.destinationLocationId,
        destinationLocationName: dstLocName,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        quantity: qty,
        status: 'COMPLETED',
        createdBy: user.uid,
        createdByName: user.name,
        approvedBy: user.uid,
        approvedByName: user.name,
        date: now.split('T')[0],
        remarks: input.remarks || `Inter-warehouse transfer from ${srcLocName} to ${dstLocName}`,
        createdAt: now,
        updatedAt: now,
      };
      transaction.set(trfDocRef, sanitizeData(transferRecord));

      // Append Movement records: 1 out from Source, 1 in to Destination
      const movOutRef = doc(collection(db, 'stockMovements'));
      const movOut: StockMovement = {
        id: movOutRef.id,
        organizationId: input.organizationId,
        movementNumber: `MOV-${Date.now().toString(36).toUpperCase()}-OUT`,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        locationId: input.sourceLocationId,
        locationName: srcLocName,
        toLocationId: input.destinationLocationId,
        toLocationName: dstLocName,
        quantity: qty,
        beforeQuantity: srcAvailable,
        afterQuantity: newSrcAvailable,
        movementType: 'TRANSFER',
        referenceDocument: {
          type: 'STOCK_TRANSFER',
          id: trfDocRef.id,
          documentNumber: trfNumber,
        },
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: `Transferred OUT to ${dstLocName}`,
        createdAt: now,
      };
      transaction.set(movOutRef, sanitizeData(movOut));

      const movInRef = doc(collection(db, 'stockMovements'));
      const movIn: StockMovement = {
        id: movInRef.id,
        organizationId: input.organizationId,
        movementNumber: `MOV-${Date.now().toString(36).toUpperCase()}-IN`,
        productId: prod.id,
        productName: prod.name,
        sku: prod.sku,
        locationId: input.destinationLocationId,
        locationName: dstLocName,
        toLocationId: null,
        toLocationName: null,
        quantity: qty,
        beforeQuantity: dstPhysical - dstReserved,
        afterQuantity: newDstAvailable,
        movementType: 'TRANSFER',
        referenceDocument: {
          type: 'STOCK_TRANSFER',
          id: trfDocRef.id,
          documentNumber: trfNumber,
        },
        userId: user.uid,
        userName: user.name,
        timestamp: now,
        remarks: `Transferred IN from ${srcLocName}`,
        createdAt: now,
      };
      transaction.set(movInRef, sanitizeData(movIn));

      return transferRecord;
    });
  },

  async getTransfers(organizationId: string): Promise<StockTransfer[]> {
    const trfRef = collection(db, 'stockTransfers');
    const q = query(trfRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as StockTransfer));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  // =========================================================================
  // 8. STOCK MOVEMENTS LEDGER
  // =========================================================================

  async getStockMovements(organizationId: string, limitCount = 50): Promise<StockMovement[]> {
    const movRef = collection(db, 'stockMovements');
    const q = query(
      movRef, 
      where('organizationId', '==', organizationId),
      limit(limitCount)
    );
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as StockMovement));
    return list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
  },

  // =========================================================================
  // 9. INVENTORY DASHBOARD STATS
  // =========================================================================

  async getInventoryDashboardStats(organizationId: string): Promise<InventoryDashboardStats> {
    const [products, locations, locationStocks, recentMovements] = await Promise.all([
      this.getProducts(organizationId),
      this.getLocations(organizationId),
      this.getAllLocationStocks(organizationId),
      this.getStockMovements(organizationId, 15),
    ]);

    let totalPhysicalStock = 0;
    let totalReservedStock = 0;
    let totalDamagedStock = 0;
    let totalStockValue = 0;
    let lowStockCount = 0;
    let outOfStockCount = 0;

    for (const p of products) {
      totalPhysicalStock += p.totalPhysicalStock || 0;
      totalReservedStock += p.totalReservedStock || 0;
      totalDamagedStock += p.totalDamagedStock || 0;
      totalStockValue += (p.totalPhysicalStock || 0) * (p.purchasePrice || 0);

      const available = (p.totalPhysicalStock || 0) - (p.totalReservedStock || 0);
      if (available <= 0) {
        outOfStockCount++;
      } else if (available <= (p.reorderLevel || 10)) {
        lowStockCount++;
      }
    }

    const totalAvailableStock = Math.max(0, totalPhysicalStock - totalReservedStock);

    // Location-wise breakdown
    const locationWiseStock = locations.map(loc => {
      const stocksInLoc = locationStocks.filter(ls => ls.locationId === loc.id);
      let locPhys = 0;
      let locRes = 0;
      let locDam = 0;
      let locVal = 0;

      for (const ls of stocksInLoc) {
        locPhys += ls.physicalStock || 0;
        locRes += ls.reservedStock || 0;
        locDam += ls.damagedStock || 0;

        const prod = products.find(p => p.id === ls.productId);
        if (prod) {
          locVal += (ls.physicalStock || 0) * (prod.purchasePrice || 0);
        }
      }

      return {
        locationId: loc.id,
        locationName: loc.name,
        locationCode: loc.code,
        physicalStock: locPhys,
        reservedStock: locRes,
        availableStock: Math.max(0, locPhys - locRes),
        damagedStock: locDam,
        productCount: stocksInLoc.length,
        stockValue: locVal,
      };
    });

    return {
      totalProducts: products.length,
      totalPhysicalStock,
      totalReservedStock,
      totalAvailableStock,
      totalDamagedStock,
      totalStockValue,
      lowStockCount,
      outOfStockCount,
      locationWiseStock,
      recentMovements,
    };
  }
};
