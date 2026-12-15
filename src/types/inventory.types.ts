import { Address } from './auth.types';

export type ProductUnit = 'NOS' | 'MTR' | 'SET' | 'KG' | 'PKT' | 'LOT' | 'JOB';

export type LocationType = 'WAREHOUSE' | 'BRANCH' | 'DEPOT' | 'TRANSIT_VEHICLE' | 'CUSTOMER_SITE' | 'DEFECTIVE_BAY';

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

export type ProductStatus = 'ACTIVE' | 'DISCONTINUED' | 'LOW_STOCK' | 'OUT_OF_STOCK';

export interface Category {
  id: string;
  organizationId: string;
  name: string; // "Solar Panels", "Solar Inverters", "Structures", "Balance of System", "Batteries"
  code: string;
  description?: string;
  defaultHsnCode: string;
  defaultGstRate: number; // 12% or 18%
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Location {
  id: string;
  organizationId: string;
  name: string; // e.g. "Main Warehouse", "Coimbatore Hub", "Chennai Depot", "Branch 1", "Branch 2"
  code: string;
  type: LocationType;
  address: Address | string;
  city?: string;
  state?: string;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  organizationId: string;
  sku: string; // e.g. "SOL-PNL-550-MONO"
  name: string;
  category?: string; // Optional Category Name (preserved for legacy products)
  categoryId?: string;
  description: string;
  unit: ProductUnit;
  purchasePrice: number;
  sellingPrice: number;
  taxRate: number; // GST rate percentage (e.g. 12 or 18)
  minStock: number; // Minimum stock threshold
  reorderLevel: number; // Reorder level trigger
  currentStock?: number;
  reservedStock?: number;
  active: boolean; // Product active status
  isArchived?: boolean;
  archivedAt?: string;
  archivedBy?: string;
  imageUrl?: string;
  status: ProductStatus;

  // Specific Solar Hardware Metrics (Optional)
  brand?: string;
  model?: string;
  hsnCode?: string;
  hasSerialNumbers?: boolean;
  solarSpecifications?: {
    wattage?: number;
    voltage?: number;
    capacityKw?: number;
    efficiencyPercent?: number;
    phase?: 'SINGLE_PHASE' | 'THREE_PHASE';
  };

  // Aggregated Stock across all company locations
  totalPhysicalStock: number;
  totalReservedStock: number;
  totalAvailableStock: number; // totalPhysicalStock - totalReservedStock
  totalDamagedStock: number;
  totalInTransitStock: number;

  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface LocationStock {
  id: string; // Natural ID: `${organizationId}_${productId}_${locationId}`
  organizationId: string;
  productId: string;
  productName?: string;
  sku?: string;
  locationId: string;
  locationName?: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number; // physicalStock - reservedStock (Never allow < 0)
  damagedStock: number;
  inTransitStock: number;
  lastStockMovementAt?: string;
  updatedAt: string;
}

export interface StockMovement {
  id: string;
  organizationId: string;
  movementNumber: string; // MOV-2024-XXXX
  productId: string;
  productName: string;
  sku: string;
  locationId: string;
  locationName: string;
  toLocationId?: string | null;
  toLocationName?: string | null;
  quantity: number; // Quantity moved (positive number)
  beforeQuantity: number; // Stock quantity before movement
  afterQuantity: number; // Stock quantity after movement
  movementType: MovementType;
  referenceDocument: {
    type: 'PURCHASE_RECEIPT' | 'SALES_ORDER' | 'STOCK_TRANSFER' | 'PHYSICAL_AUDIT' | 'MANUAL_ADJUSTMENT' | 'DAMAGE_REPORT' | 'RETURN';
    id: string;
    documentNumber: string;
  };
  userId: string;
  userName: string;
  timestamp: string; // ISO 8601
  remarks: string;
  createdAt: string;
}

export interface StockReservation {
  id: string;
  organizationId: string;
  reservationNumber: string; // RES-2024-XXXX
  salesOrderId: string;
  salesOrderNumber: string;
  productId: string;
  productName: string;
  sku: string;
  locationId: string;
  locationName: string;
  quantity: number;
  status: 'ACTIVE' | 'RELEASED' | 'FULFILLED' | 'CANCELLED';
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StockTransfer {
  id: string;
  organizationId: string;
  transferNumber: string; // TRF-2024-XXXX
  sourceLocationId: string;
  sourceLocationName: string;
  destinationLocationId: string;
  destinationLocationName: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  status: 'PENDING' | 'IN_TRANSIT' | 'COMPLETED' | 'CANCELLED';
  createdBy: string;
  createdByName: string;
  userName?: string;
  approvedBy?: string;
  approvedByName?: string;
  date: string;
  remarks?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InventoryDashboardStats {
  totalProducts: number;
  totalPhysicalStock: number;
  totalReservedStock: number;
  totalAvailableStock: number;
  totalDamagedStock: number;
  totalStockValue: number;
  lowStockCount: number;
  outOfStockCount: number;
  locationWiseStock: Array<{
    locationId: string;
    locationName: string;
    locationCode: string;
    physicalStock: number;
    reservedStock: number;
    availableStock: number;
    damagedStock: number;
    productCount: number;
    stockValue: number;
  }>;
  recentMovements: StockMovement[];
}

export interface StockShortageItem {
  productId: string;
  productName: string;
  sku: string;
  requestedQty: number;
  physicalQty: number;
  reservedQty: number;
  availableQty: number;
  shortageQty: number;
}
