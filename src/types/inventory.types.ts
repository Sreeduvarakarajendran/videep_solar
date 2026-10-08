import { Address } from './auth.types';

export type ProductUnit = 'NOS' | 'MTR' | 'SET' | 'KG' | 'PKT';

export type LocationType = 'WAREHOUSE' | 'TRANSIT_VEHICLE' | 'CUSTOMER_SITE' | 'DEFECTIVE_BAY';

export type MovementType = 
  | 'PURCHASE_RECEIPT' 
  | 'SALES_DISPATCH' 
  | 'TRANSFER' 
  | 'DAMAGE_ADJUSTMENT' 
  | 'AUDIT_CORRECTION';

export interface Category {
  id: string;
  organizationId: string;
  name: string; // "Solar Panels", "Solar Inverters", "Structures", "Balance of System"
  code: string;
  defaultHsnCode: string;
  defaultGstRate: number; // 12% or 18%
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Location {
  id: string;
  organizationId: string;
  name: string; // e.g. "Central Hub Warehouse", "Field Vehicle #1"
  code: string;
  type: LocationType;
  address: Address;
  isPrimary: boolean;
  isActive: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Product {
  id: string;
  organizationId: string;
  sku: string; // e.g. "SOL-PNL-540-BIFACIAL"
  name: string;
  categoryId: string;
  brand: string;
  model?: string;
  unit: ProductUnit;
  hsnCode: string;
  gstRate: number; // e.g. 12 or 18
  purchasePrice: number;
  sellingPrice: number;
  minStockThreshold: number;
  hasSerialNumbers: boolean; // true for panels, inverters, batteries
  warrantyMonths?: number;
  
  // Specific Solar Hardware Metrics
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

  isActive: boolean;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface LocationStock {
  id: string; // Natural ID: `${productId}_${locationId}`
  organizationId: string;
  productId: string;
  locationId: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number; // physicalStock - reservedStock
  damagedStock: number;
  inTransitStock: number;
  lastStockMovementAt?: string;
  updatedAt: string;
}

export interface StockReservation {
  id: string;
  organizationId: string;
  reservationNumber: string;
  salesOrderId: string;
  productId: string;
  locationId: string;
  reservedQty: number;
  status: 'ACTIVE' | 'RELEASED' | 'CONSUMED';
  expiresAt?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface StockMovement {
  id: string;
  organizationId: string;
  movementNumber: string;
  productId: string;
  fromLocationId?: string | null;
  toLocationId?: string | null;
  quantity: number;
  movementType: MovementType;
  referenceType: 'PURCHASE_ORDER' | 'SALES_ORDER' | 'DISPATCH' | 'INTERNAL_TRANSFER' | 'PHYSICAL_AUDIT';
  referenceId: string;
  serialNumbers?: string[]; // Panel/Inverter serial numbers captured
  previousAvailableStock: number;
  newAvailableStock: number;
  notes?: string;
  createdAt: string;
  createdBy: string;
}
