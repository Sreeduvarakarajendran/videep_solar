import { collection, getDocs, query, where, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { db } from '../config/firebase';
import { Product } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';

export const inventoryService = {
  /**
   * Fetch live inventory stock across warehouses
   * Calculates Available = Physical - Reserved
   */
  async getInventoryProducts(organizationId: string = DEFAULT_ORGANIZATION_ID): Promise<Product[]> {
    const q = query(
      collection(db, 'products'),
      where('organizationId', '==', organizationId)
    );
    const snap = await getDocs(q);
    return snap.docs
      .filter(d => d.data().isArchived !== true)
      .map(d => {
      const data = d.data();
      const physical = Number(data.totalPhysicalStock ?? data.physicalStock ?? data.currentStock ?? 0);
      const reserved = Number(data.totalReservedStock ?? data.reservedStock ?? 0);
      const available = physical - reserved;

      return {
        id: d.id,
        organizationId: data.organizationId || organizationId,
        sku: data.sku || d.id,
        name: data.name || 'Solar Product',
        category: data.category || 'Solar Equipment',
        unit: data.unit || 'NOS',
        purchasePrice: Number(data.purchasePrice || 0),
        sellingPrice: Number(data.sellingPrice || 0),
        taxRate: Number(data.taxRate || 12),
        minStock: Number(data.minStock || 5),
        reorderLevel: Number(data.reorderLevel || 10),
        active: data.active !== false,
        totalPhysicalStock: physical,
        totalReservedStock: reserved,
        totalAvailableStock: available,
        solarSpecifications: data.solarSpecifications,
      };
    });
  },

  /**
   * Real-Time Synchronization: Real-time authorized inventory visibility
   */
  subscribeToInventory(
    organizationId: string = DEFAULT_ORGANIZATION_ID,
    onUpdate: (products: Product[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const q = query(
      collection(db, 'products'),
      where('organizationId', '==', organizationId)
    );
    return onSnapshot(
      q,
      (snap) => {
        const products = snap.docs
          .filter((d) => d.data().isArchived !== true)
          .map((d) => {
          const data = d.data();
          const physical = Number(data.totalPhysicalStock || data.currentStock || 0);
          const reserved = Number(data.totalReservedStock || data.reservedStock || 0);
          const available = physical - reserved;

          return {
            id: d.id,
            organizationId: data.organizationId || organizationId,
            sku: data.sku || d.id,
            name: data.name || 'Solar Product',
            category: data.category || 'Solar Equipment',
            unit: data.unit || 'NOS',
            purchasePrice: Number(data.purchasePrice || 0),
            sellingPrice: Number(data.sellingPrice || 0),
            taxRate: Number(data.taxRate || 12),
            minStock: Number(data.minStock || 5),
            reorderLevel: Number(data.reorderLevel || 10),
            active: data.active !== false,
            totalPhysicalStock: physical,
            totalReservedStock: reserved,
            totalAvailableStock: available,
            solarSpecifications: data.solarSpecifications,
          };
        });
        onUpdate(products);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  }
};
