import React, { useState } from 'react';
import { 
  X, 
  ArrowDownToLine, 
  Check, 
  AlertCircle
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { inventoryService } from '@/services/inventoryService';
import { Product, Location } from '@/types';

interface StockInwardModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  products: Product[];
  locations: Location[];
  selectedProductId?: string;
}

export const StockInwardModal: React.FC<StockInwardModalProps> = ({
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
  const [locationId, setLocationId] = useState(locations[0]?.id || '');
  const [quantity, setQuantity] = useState('10');
  const [referenceDoc, setReferenceDoc] = useState('');
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const qty = parseInt(quantity, 10);
    if (!productId) {
      setError('Please select a product.');
      return;
    }
    if (!locationId) {
      setError('Please select a receiving warehouse location.');
      return;
    }
    if (isNaN(qty) || qty <= 0) {
      setError('Inward quantity must be greater than zero.');
      return;
    }

    setLoading(true);
    try {
      await inventoryService.addStockInward({
        organizationId: orgId,
        productId,
        locationId,
        quantity: qty,
        referenceDocumentNumber: referenceDoc.trim() || undefined,
        remarks: remarks.trim() || undefined,
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Warehouse Supervisor',
      });

      onSuccess();
      onClose();
    } catch (err: any) {
      console.error('Failed to inward stock:', err);
      setError(err.message || 'Failed to complete stock inward.');
    } finally {
      setLoading(false);
    }
  };

  const selectedProdObj = products.find(p => p.id === productId);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <ArrowDownToLine className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Stock Inward / Goods Receipt
              </h2>
              <p className="text-xs text-slate-500">
                Receive new physical inventory into selected warehouse depot.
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
        <form onSubmit={handleSubmit} className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Select Product *
            </label>
            <select
              value={productId}
              onChange={(e) => setProductId(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none font-medium"
            >
              {products.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name} ({p.sku}) — Available: {p.totalAvailableStock} {p.unit}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Receiving Warehouse Location *
            </label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
            >
              {locations.map((loc) => (
                <option key={loc.id} value={loc.id}>
                  {loc.name} ({loc.code}) {loc.isPrimary ? '— Primary Hub' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Quantity Inward *
              </label>
              <input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono text-right focus:ring-1 focus:ring-solar-500 outline-none"
              />
              {selectedProdObj && (
                <div className="text-[10px] text-muted-foreground mt-1 text-right">
                  Unit: {selectedProdObj.unit}
                </div>
              )}
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Ref PO / Invoice / DC #
              </label>
              <input
                type="text"
                placeholder="PO-2024-00109"
                value={referenceDoc}
                onChange={(e) => setReferenceDoc(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono focus:ring-1 focus:ring-solar-500 outline-none uppercase"
              />
            </div>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Remarks & Inward Notes
            </label>
            <textarea
              rows={2}
              placeholder="e.g. Received from Waaree Gujarat Factory via SafeXpress Truck #GJ-01-AB-1234"
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none text-xs"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-4 border-t border-slate-200">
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
              className="px-5 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <span>Recording Inward...</span>
              ) : (
                <>
                  <Check className="h-4 w-4" />
                  <span>Receive Stock Inward</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
