export interface Product {
  id: string;
  organizationId: string;
  sku: string;
  name: string;
  category: string;
  categoryId?: string;
  unit: string;
  purchasePrice: number;
  sellingPrice: number;
  taxRate: number;
  minStock: number;
  reorderLevel: number;
  active: boolean;
  
  // Stock aggregates
  totalPhysicalStock: number;
  totalReservedStock: number;
  totalAvailableStock: number;
  
  solarSpecifications?: {
    wattage?: number;
    capacityKw?: number;
    phase?: 'SINGLE_PHASE' | 'THREE_PHASE';
  };
}

export interface LocationStock {
  id: string; // `${organizationId}_${productId}_${locationId}`
  organizationId: string;
  productId: string;
  locationId: string;
  physicalStock: number;
  reservedStock: number;
  availableStock: number;
}
