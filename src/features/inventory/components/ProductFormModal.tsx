import React, { useState, useEffect } from 'react';
import { 
  X, 
  Package, 
  Check, 
  AlertCircle,
  Trash2
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { inventoryService, CreateProductInput } from '@/services/inventoryService';
import { Product, Location, ProductUnit } from '@/types';

interface ProductFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (product: Product) => void;
  productToEdit?: Product | null;
  locations: Location[];
}

export const ProductFormModal: React.FC<ProductFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  productToEdit,
  locations,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const isAdmin = profile?.role === 'ADMIN';
  const canManageInventory =
    isAdmin || profile?.role === 'INVENTORY' || profile?.role === 'MANAGER';

  const [name, setName] = useState('');
  const [sku, setSku] = useState('');
  const [description, setDescription] = useState('');
  const [unit, setUnit] = useState<ProductUnit>('NOS');
  const [purchasePrice, setPurchasePrice] = useState<string>('0');
  const [sellingPrice, setSellingPrice] = useState<string>('0');
  const [taxRate, setTaxRate] = useState<string>('18');
  const [minStock, setMinStock] = useState<string>('5');
  const [reorderLevel, setReorderLevel] = useState<string>('10');
  const [active, setActive] = useState<boolean>(true);
  const [imageUrl, setImageUrl] = useState<string>('');

  // Stock fields (opening stock on add; physical stock adjustment on edit)
  const [initialStock, setInitialStock] = useState<string>('0');
  const [initialLocationId, setInitialLocationId] = useState<string>('');
  const [physicalStockEdit, setPhysicalStockEdit] = useState<string>('0');
  const [adjustmentReason, setAdjustmentReason] = useState<string>('');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (productToEdit) {
      setName(productToEdit.name);
      setSku(productToEdit.sku);
      setDescription(productToEdit.description || '');
      setUnit(productToEdit.unit || 'NOS');
      setPurchasePrice(String(productToEdit.purchasePrice || 0));
      setSellingPrice(String(productToEdit.sellingPrice || 0));
      setTaxRate(String(productToEdit.taxRate || 18));
      setMinStock(String(productToEdit.minStock || 5));
      setReorderLevel(String(productToEdit.reorderLevel || 10));
      setActive(productToEdit.active !== false);
      setImageUrl(productToEdit.imageUrl || '');
      setInitialStock('0');
      setInitialLocationId(locations[0]?.id || `loc_main_${orgId}`);
      setPhysicalStockEdit(String(Number(productToEdit.totalPhysicalStock ?? 0)));
      setAdjustmentReason('');
    } else {
      setName('');
      setSku(`SOL-${Date.now().toString(36).toUpperCase()}`);
      setTaxRate('18');
      setDescription('');
      setUnit('NOS');
      setPurchasePrice('0');
      setSellingPrice('0');
      setMinStock('5');
      setReorderLevel('10');
      setActive(true);
      setImageUrl('');
      setInitialStock('0');
      setInitialLocationId(locations[0]?.id || `loc_main_${orgId}`);
      setPhysicalStockEdit('0');
      setAdjustmentReason('');
    }
    setError(null);
  }, [isOpen, productToEdit, locations]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setError(null);

    if (!name.trim()) {
      setError('Product Name is required.');
      return;
    }
    if (!sku.trim()) {
      setError('SKU is required.');
      return;
    }

    const parsedOpeningStock = Math.max(0, parseInt(initialStock, 10) || 0);
    if (!productToEdit && parsedOpeningStock > 0 && !initialLocationId.trim()) {
      setError('Please select a receiving warehouse location for opening stock.');
      return;
    }

    setLoading(true);
    try {
      if (productToEdit) {
        const actor = { uid: user?.uid || 'user_1', name: profile?.name || user?.displayName || 'Admin' };
        let updated = await inventoryService.updateProduct(
          productToEdit.id,
          {
            name: name.trim(),
            sku: sku.trim().toUpperCase(),
            ...(productToEdit.category ? { category: productToEdit.category } : {}),
            ...(productToEdit.categoryId ? { categoryId: productToEdit.categoryId } : {}),
            description: description.trim(),
            unit,
            purchasePrice: Math.max(0, parseFloat(purchasePrice) || 0),
            sellingPrice: Math.max(0, parseFloat(sellingPrice) || 0),
            taxRate: Math.max(0, parseFloat(taxRate) || 0),
            minStock: Math.max(0, parseInt(minStock) || 0),
            reorderLevel: Math.max(0, parseInt(reorderLevel) || 0),
            active,
            imageUrl: imageUrl.trim() || undefined,
          },
          actor
        );

        const prevPhysical = Number(productToEdit.totalPhysicalStock ?? 0);
        const parsedNewPhysical = Math.floor(Number(physicalStockEdit));
        if (!Number.isFinite(parsedNewPhysical) || parsedNewPhysical < 0) {
          setError('Physical Stock must be a valid non-negative number.');
          setLoading(false);
          return;
        }
        if (parsedNewPhysical !== prevPhysical) {
          if (!canManageInventory) {
            setError('You do not have permission to adjust physical stock quantities.');
            setLoading(false);
            return;
          }
          if (!adjustmentReason.trim()) {
            setError('Please enter a mandatory Stock Adjustment Reason.');
            setLoading(false);
            return;
          }
          updated = await inventoryService.adjustPhysicalStockAbsolute({
            organizationId: orgId,
            productId: productToEdit.id,
            locationId: initialLocationId || locations[0]?.id || `loc_main_${orgId}`,
            newPhysicalStock: parsedNewPhysical,
            reason: adjustmentReason.trim(),
            user: actor,
          });
        }

        onSuccess(updated);
        onClose();
      } else {
        const input: CreateProductInput = {
          organizationId: orgId,
          sku: sku.trim().toUpperCase(),
          name: name.trim(),
          description: description.trim(),
          unit,
          purchasePrice: Math.max(0, parseFloat(purchasePrice) || 0),
          sellingPrice: Math.max(0, parseFloat(sellingPrice) || 0),
          taxRate: Math.max(0, parseFloat(taxRate) || 0),
          minStock: Math.max(0, parseInt(minStock) || 0),
          reorderLevel: Math.max(0, parseInt(reorderLevel) || 0),
          active,
          imageUrl: imageUrl.trim() || undefined,
          initialStock: parsedOpeningStock,
          initialLocationId: parsedOpeningStock > 0 ? initialLocationId : undefined,
        };

        const created = await inventoryService.createProduct(input, {
          uid: user?.uid || 'user_1',
          name: user?.displayName || 'Admin',
        });
        onSuccess(created);
        onClose();
      }
    } catch (err: any) {
      console.error('Failed to save product:', err);
      const code = err?.code || '';
      const msg = err?.message || '';
      if (code === 'permission-denied' || msg.toLowerCase().includes('permission')) {
        setError('Permission denied: Your account does not have permission to save inventory products.');
      } else if (code === 'unavailable' || msg.toLowerCase().includes('network') || msg.toLowerCase().includes('offline')) {
        setError('Network error: Unable to reach Firebase. Please check your internet connection and retry.');
      } else {
        setError(msg || 'Failed to save product to inventory.');
      }
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-2xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600">
              <Package className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {productToEdit ? `Edit Product: ${productToEdit.name}` : 'Create New Inventory Product'}
              </h2>
              <p className="text-xs text-slate-500">
                Manage solar PV modules, inverters, structures, balance of system and accessories.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div className="md:col-span-2">
              <label className="block text-muted-foreground font-medium mb-1">
                Product Name *
              </label>
              <input
                type="text"
                required
                placeholder="e.g. Waaree 550W Mono PERC Bifacial Solar PV Module"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                SKU / Part Number *
              </label>
              <input
                type="text"
                required
                placeholder="SOL-PNL-550-BIF"
                value={sku}
                onChange={(e) => setSku(e.target.value.toUpperCase())}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none uppercase"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Standard Unit *
              </label>
              <select
                value={unit}
                onChange={(e) => setUnit(e.target.value as ProductUnit)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              >
                <option value="NOS">Numbers (NOS)</option>
                <option value="SET">Sets (SET)</option>
                <option value="MTR">Meters (MTR)</option>
                <option value="KG">Kilograms (KG)</option>
                <option value="PKT">Packets (PKT)</option>
                <option value="LOT">Lot (LOT)</option>
                <option value="JOB">Job (JOB)</option>
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                GST Tax Rate (%) *
              </label>
              <input
                type="number"
                step="any"
                required
                value={taxRate}
                onChange={(e) => setTaxRate(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Product Description & Technical Specifications
            </label>
            <textarea
              rows={2}
              placeholder="Module dimensions, cell type, efficiency, MPPT channels, inverter warranties..."
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none text-xs"
            />
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-lg border border-border bg-secondary/20">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Purchase Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={purchasePrice}
                onChange={(e) => setPurchasePrice(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Selling Price (₹)
              </label>
              <input
                type="number"
                min="0"
                step="any"
                value={sellingPrice}
                onChange={(e) => setSellingPrice(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Min Stock Level
              </label>
              <input
                type="number"
                min="0"
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Reorder Level (Alert)
              </label>
              <input
                type="number"
                min="0"
                value={reorderLevel}
                onChange={(e) => setReorderLevel(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>
          </div>

          {/* Physical Stock row (Opening stock on add; auditable adjustment on edit) */}
          {!productToEdit ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 p-3 rounded-lg border border-solar-500/20 bg-solar-500/5">
              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Physical Stock ({unit})
                </label>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={initialStock}
                  onChange={(e) => setInitialStock(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none"
                  placeholder="0"
                />
              </div>

              <div>
                <label className="block text-slate-700 font-semibold mb-1">
                  Receiving Warehouse Location
                </label>
                <select
                  value={initialLocationId}
                  onChange={(e) => setInitialLocationId(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                >
                  {locations.length === 0 ? (
                    <option value={`loc_main_${orgId}`}>Main Central Warehouse</option>
                  ) : (
                    locations.map((loc) => (
                      <option key={loc.id} value={loc.id}>
                        {loc.name} ({loc.code})
                      </option>
                    ))
                  )}
                </select>
              </div>
            </div>
          ) : (
            <div className="p-3 rounded-lg border border-amber-200 bg-amber-50/60 space-y-2.5">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-end">
                <div>
                  <label className="block text-slate-700 font-semibold mb-1">
                    Physical Stock ({unit})
                  </label>
                  <input
                    type="number"
                    min="0"
                    step="1"
                    disabled={!canManageInventory}
                    value={physicalStockEdit}
                    onChange={(e) => setPhysicalStockEdit(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 font-mono focus:ring-1 focus:ring-amber-500 outline-none disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 font-medium mb-1">
                    Warehouse for Adjustment
                  </label>
                  <select
                    disabled={!canManageInventory}
                    value={initialLocationId}
                    onChange={(e) => setInitialLocationId(e.target.value)}
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:ring-1 focus:ring-amber-500 outline-none disabled:bg-slate-100"
                  >
                    {locations.length === 0 ? (
                      <option value={`loc_main_${orgId}`}>Main Central Warehouse</option>
                    ) : (
                      locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.code})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="text-[11px] font-mono bg-white border border-slate-200 rounded px-2.5 py-1.5">
                  <div className="text-slate-500">Reserved: <strong className="text-amber-700">{Number(productToEdit.totalReservedStock ?? 0)} {unit}</strong></div>
                  <div className="text-slate-700">Available: <strong className="text-emerald-700">{(parseInt(physicalStockEdit, 10) || 0) - Number(productToEdit.totalReservedStock ?? 0)} {unit}</strong></div>
                </div>
              </div>

              {canManageInventory && Number(physicalStockEdit) !== Number(productToEdit.totalPhysicalStock ?? 0) && (
                <div>
                  <label className="block text-slate-700 font-medium mb-1">
                    Stock Adjustment Reason (Mandatory Auditable Movement) *
                  </label>
                  <input
                    type="text"
                    required
                    value={adjustmentReason}
                    onChange={(e) => setAdjustmentReason(e.target.value)}
                    placeholder="e.g. Physical warehouse count reconciliation"
                    className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded text-slate-900 focus:ring-1 focus:ring-amber-500 outline-none"
                  />
                </div>
              )}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 items-center">
            <div className="md:col-span-2">
              <label className="block text-muted-foreground font-medium mb-1">
                Product Image URL (Optional)
              </label>
              <input
                type="url"
                placeholder="https://domain.com/solar-module-waaree.png"
                value={imageUrl}
                onChange={(e) => setImageUrl(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
              />
            </div>

            <div className="flex items-center gap-2 pt-4">
              <input
                type="checkbox"
                id="productActiveToggle"
                checked={active}
                onChange={(e) => setActive(e.target.checked)}
                className="h-4 w-4 rounded border-input text-solar-500 focus:ring-solar-500"
              />
              <label htmlFor="productActiveToggle" className="font-medium text-foreground cursor-pointer">
                Product Active in Catalog
              </label>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-4 border-t border-slate-200">
            <div>
              {productToEdit && isAdmin && (
                <button
                  type="button"
                  disabled={loading}
                  onClick={async () => {
                    if (
                      !window.confirm(
                        `Archive/Delete product "${productToEdit.name}" (${productToEdit.sku})? Historical sales orders, invoices, and stock movements will remain intact.`
                      )
                    ) {
                      return;
                    }
                    setLoading(true);
                    try {
                      await inventoryService.archiveProduct(orgId, productToEdit.id, {
                        uid: user?.uid || 'admin',
                        name: profile?.name || 'Admin',
                      });
                      onSuccess({ ...productToEdit, active: false, isArchived: true });
                      onClose();
                    } catch (err: any) {
                      setError(err?.message || 'Failed to archive product.');
                    } finally {
                      setLoading(false);
                    }
                  }}
                  className="px-3.5 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 hover:bg-rose-600 hover:text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Delete Product</span>
                </button>
              )}
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 font-semibold text-xs shadow-2xs transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={loading}
                className="px-5 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                {loading ? (
                  <span>Saving Product...</span>
                ) : (
                  <>
                    <Check className="h-4 w-4" />
                    <span>{productToEdit ? 'Save Changes' : 'Create Product'}</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
