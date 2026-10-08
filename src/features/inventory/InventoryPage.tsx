import React, { useState } from 'react';
import { 
  Boxes, 
  Plus, 
  Search, 
  ArrowRightLeft, 
  ShieldCheck, 
  AlertTriangle, 
  Barcode
} from 'lucide-react';
import { Product } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';

export const InventoryPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Sample seed inventory data
  const mockProducts: Product[] = [
    {
      id: 'prod_1',
      organizationId: 'org_1',
      sku: 'SOL-PNL-WAA-540-BIF',
      name: 'Waaree 540W Mono PERC Bifacial Solar Panel',
      categoryId: 'cat_panels',
      brand: 'Waaree',
      unit: 'NOS',
      hsnCode: '85414011',
      gstRate: 12,
      purchasePrice: 11500,
      sellingPrice: 13800,
      minStockThreshold: 50,
      hasSerialNumbers: true,
      warrantyMonths: 300, // 25 years
      totalPhysicalStock: 320,
      totalReservedStock: 148,
      totalAvailableStock: 172, // 320 - 148
      isActive: true,
      createdAt: '2024-01-01',
      updatedAt: '2024-10-01',
      createdBy: 'admin',
    },
    {
      id: 'prod_2',
      organizationId: 'org_1',
      sku: 'SOL-INV-GRO-15K-3PH',
      name: 'Growatt 15kW On-Grid 3-Phase Inverter',
      categoryId: 'cat_inverters',
      brand: 'Growatt',
      unit: 'NOS',
      hsnCode: '85044090',
      gstRate: 12,
      purchasePrice: 62000,
      sellingPrice: 74500,
      minStockThreshold: 5,
      hasSerialNumbers: true,
      warrantyMonths: 120, // 10 years
      totalPhysicalStock: 18,
      totalReservedStock: 14,
      totalAvailableStock: 4, // 18 - 14
      isActive: true,
      createdAt: '2024-01-01',
      updatedAt: '2024-10-01',
      createdBy: 'admin',
    },
    {
      id: 'prod_3',
      organizationId: 'org_1',
      sku: 'BOS-STR-HDGI-ELEVATED',
      name: 'Elevated High-Rise HDGI Mounting Structure (per kW)',
      categoryId: 'cat_structures',
      brand: 'Videep Engineering',
      unit: 'SET',
      hsnCode: '73089090',
      gstRate: 18,
      purchasePrice: 4200,
      sellingPrice: 5500,
      minStockThreshold: 20,
      hasSerialNumbers: false,
      totalPhysicalStock: 80,
      totalReservedStock: 35,
      totalAvailableStock: 45,
      isActive: true,
      createdAt: '2024-01-01',
      updatedAt: '2024-10-01',
      createdBy: 'admin',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Boxes className="h-6 w-6 text-solar-500" />
            Solar Hardware Inventory & Stock
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Real-time stock ledger: Available = Physical - Reserved. Multi-location warehousing & serial tracking.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 border border-border">
            <ArrowRightLeft className="h-4 w-4" />
            <span>Stock Transfer</span>
          </button>
          <button className="flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 text-xs font-semibold hover:from-amber-400 hover:to-amber-500 shadow-md shadow-amber-500/20">
            <Plus className="h-4 w-4" />
            <span>Add Product / GRN</span>
          </button>
        </div>
      </div>

      {/* Warehouse Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-xs text-muted-foreground">Total Physical Units on Shelves</span>
          <p className="text-2xl font-bold text-white mt-1">418 Units</p>
          <span className="text-[11px] text-emerald-400 mt-1 block">Central Warehouse + Site Depots</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-xs text-muted-foreground">Committed / Reserved for Active Orders</span>
          <p className="text-2xl font-bold text-amber-400 mt-1">197 Units</p>
          <span className="text-[11px] text-muted-foreground mt-1 block">Locked via Firestore Transactions</span>
        </div>
        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <span className="text-xs text-muted-foreground">Free Available for New Quotations</span>
          <p className="text-2xl font-bold text-emerald-400 mt-1">221 Units</p>
          <span className="text-[11px] text-muted-foreground mt-1 block">Immediate dispatch capability</span>
        </div>
      </div>

      {/* Search and Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <div className="relative w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search by SKU, brand, or model..."
              className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
            />
          </div>
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-emerald-400" />
            <span>ACID Concurrency Locking Protected</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">SKU / Product</th>
                <th className="py-3 px-4 font-medium">HSN & Tax</th>
                <th className="py-3 px-4 font-medium">Selling Rate</th>
                <th className="py-3 px-4 font-medium">Physical Stock</th>
                <th className="py-3 px-4 font-medium">Reserved Stock</th>
                <th className="py-3 px-4 font-medium">Available Stock</th>
                <th className="py-3 px-4 font-medium">Tracking</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {mockProducts.map((p) => {
                const isLow = p.totalAvailableStock <= p.minStockThreshold;
                return (
                  <tr key={p.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">{p.name}</div>
                      <div className="text-[11px] font-mono text-solar-400 mt-0.5">{p.sku}</div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-mono text-muted-foreground">{p.hsnCode}</div>
                      <div className="text-[11px] text-muted-foreground">{p.gstRate}% GST</div>
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">
                      {formatCurrencyINR(p.sellingPrice)}
                    </td>
                    <td className="py-3 px-4 font-medium text-foreground">
                      {p.totalPhysicalStock} {p.unit}
                    </td>
                    <td className="py-3 px-4 font-medium text-amber-400">
                      {p.totalReservedStock} {p.unit}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex items-center gap-1 font-bold ${
                        isLow ? 'text-rose-400' : 'text-emerald-400'
                      }`}>
                        {p.totalAvailableStock} {p.unit}
                        {isLow && <AlertTriangle className="h-3 w-3 text-rose-400" />}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      {p.hasSerialNumbers ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
                          <Barcode className="h-3 w-3" />
                          Barcode/Serials
                        </span>
                      ) : (
                        <span className="text-[10px] text-muted-foreground">Bulk Batch</span>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button className="px-2.5 py-1 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 font-medium text-xs transition-colors">
                        Adjust
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
