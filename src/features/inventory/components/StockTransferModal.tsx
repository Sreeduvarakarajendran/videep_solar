import React, { useState } from 'react';
import { 
  X, 
  ArrowRightLeft, 
  Check, 
  AlertCircle, 
  Building2, 
  Package,
  Layers
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { inventoryService, ShortageError } from '@/services/inventoryService';
import { Product, Location } from '@/types';

interface StockTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: Product[];
  locations: Location[];
  selectedProductId?: string;
}

export const StockTransferModal: React.FC<StockTransferModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  products,
  locations,
  selectedProductId,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [productId, setProductId] = useState(selectedProductId || (products[0]?.id || ''));
  const [sourceLocationId, setSourceLocationId] = useState(locations[0]?.id || '');
  const [destinationLocationId, setDestinationLocationId] = useState(locations[1]?.id || locations[0]?.id || '');
  const [quantity, setQuantity] = useState('5');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const selectedProduct = products.find(p => p.id === productId);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(quantity, 10);
    if (!productId) {
      setError('Please select a product to transfer.');
      return;
    }
    if (!sourceLocationId) {
      setError('Please select the origin dispatch warehouse.');
      return;
    }
    if (!destinationLocationId) {
      setError('Please select the destination receiving warehouse.');
      return;
    }
    if (sourceLocationId === destinationLocationId) {
      setError('Origin and destination warehouses cannot be the same.');
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('Transfer quantity must be greater than zero.');
      return;
    }

    setLoading(true);
    try {
      await inventoryService.transferStock({
        organizationId: orgId,
        sourceLocationId,
        destinationLocationId,
        productId,
        quantity: qty,
        remarks: remarks.trim() || undefined,
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Logistics Coordinator',
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to transfer stock:', err);
      if (err instanceof ShortageError) {
        const deficit = err.shortages[0];
        setError(`Insufficient Stock at Origin: Available is only ${deficit?.availableQty ?? 0} ${selectedProduct?.unit || 'units'} (Requested ${qty}).`);
      } else {
        setError(err.message || 'Failed to complete inter-warehouse stock transfer.');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-lg bg-card border border-border rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-lg bg-blue-50 text-blue-600 border border-blue-200">
              <ArrowRightLeft className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">Inter-Warehouse Stock Transfer</h2>
              <p className="text-xs text-slate-500">
                Atomic relocation of solar equipment between depots
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {error && (
            <div className="p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* Product Select */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Select Product *
            </label>
            <div className="relative">
              <Package className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <select
                value={productId}
                onChange={(e) => setProductId(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              >
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} ({p.sku}) — Available: {p.totalAvailableStock} {p.unit}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Origin Location */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Source Location (Dispatch) *
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-rose-400" />
                <select
                  value={sourceLocationId}
                  onChange={(e) => setSourceLocationId(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Destination Location */}
            <div>
              <label className="block text-xs font-medium text-foreground mb-1">
                Destination (Receiving) *
              </label>
              <div className="relative">
                <Building2 className="absolute left-3 top-2.5 h-4 w-4 text-emerald-400" />
                <select
                  value={destinationLocationId}
                  onChange={(e) => setDestinationLocationId(e.target.value)}
                  required
                  className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                >
                  {locations.map((loc) => (
                    <option key={loc.id} value={loc.id}>
                      {loc.name} ({loc.code})
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Transfer Quantity */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Transfer Quantity ({selectedProduct?.unit || 'NOS'}) *
            </label>
            <div className="relative">
              <Layers className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                required
                className="w-full pl-9 pr-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
                placeholder="e.g. 5"
              />
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Source warehouse stock will be verified atomically before transfer is logged.
            </p>
          </div>

          {/* Remarks */}
          <div>
            <label className="block text-xs font-medium text-foreground mb-1">
              Transfer Remarks / Waybill / Gate Pass
            </label>
            <textarea
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              rows={2}
              className="w-full p-2.5 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-primary"
              placeholder="e.g. Dispatched via Logistics Van TN-38-AB-1234 for project site installation"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-200">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold transition-colors shadow-xs disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Executing Transfer...</span>
              ) : (
                <>
                  <Check className="w-4 h-4" />
                  <span>Execute Inter-Warehouse Transfer</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
