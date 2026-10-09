import React from 'react';
import { 
  X, 
  AlertTriangle, 
  PackageX
} from 'lucide-react';
import { StockShortageItem } from '@/types';

interface StockShortageModalProps {
  isOpen: boolean;
  onClose: () => void;
  shortages: StockShortageItem[];
  orderNumber?: string;
  locationName?: string;
}

export const StockShortageModal: React.FC<StockShortageModalProps> = ({
  isOpen,
  onClose,
  shortages,
  orderNumber,
  locationName,
}) => {
  if (!isOpen || shortages.length === 0) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="relative w-full max-w-xl bg-card border border-rose-500/30 rounded-xl shadow-2xl overflow-hidden flex flex-col">
        {/* Header with High-Impact Danger Banner */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-rose-500/20 bg-rose-500/10">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-500/20 text-rose-400 border border-rose-500/30">
              <PackageX className="w-6 h-6" />
            </div>
            <div>
              <h2 className="text-base font-bold text-rose-400 flex items-center gap-2">
                Stock Reservation Blocked — Shortage Detected
              </h2>
              <p className="text-xs text-rose-300/80">
                Critical Invariant Rule Enforced: Available stock cannot fall below 0.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content */}
        <div className="p-6 space-y-4">
          <div className="p-3 rounded-lg bg-secondary/50 border border-border text-xs text-muted-foreground">
            {orderNumber && <span className="font-semibold text-foreground">Sales Order: {orderNumber} • </span>}
            {locationName && <span>Warehouse: <strong className="text-foreground">{locationName}</strong> • </span>}
            <span>Rule: <span className="font-mono text-amber-400">Available = Physical - Reserved</span></span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border bg-background">
            <table className="w-full text-left text-xs">
              <thead className="bg-secondary/60 text-muted-foreground border-b border-border">
                <tr>
                  <th className="py-2.5 px-3 font-semibold">SKU / Product</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Requested</th>
                  <th className="py-2.5 px-3 font-semibold text-center">Available</th>
                  <th className="py-2.5 px-3 font-semibold text-right text-rose-400">Shortage Deficit</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/50">
                {shortages.map((item, idx) => (
                  <tr key={item.productId || idx} className="hover:bg-rose-500/5">
                    <td className="py-3 px-3">
                      <div className="font-semibold text-foreground">{item.productName}</div>
                      <div className="text-[10px] font-mono text-muted-foreground">{item.sku}</div>
                      <div className="text-[10px] text-muted-foreground mt-0.5">
                        Physical: {item.physicalQty} | Reserved: {item.reservedQty}
                      </div>
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-foreground">
                      {item.requestedQty}
                    </td>
                    <td className="py-3 px-3 text-center font-bold text-amber-400">
                      {item.availableQty}
                    </td>
                    <td className="py-3 px-3 text-right">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded font-bold text-xs bg-rose-500/10 text-rose-400 border border-rose-500/20">
                        -{item.shortageQty}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex items-start gap-2.5 p-3 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-300 text-xs">
            <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-amber-200">Recommended Next Steps:</p>
              <ul className="list-disc list-inside mt-1 space-y-0.5 text-[11px] text-amber-300/90">
                <li>Create a Purchase Order (PO) to replenish depleted inventory.</li>
                <li>Transfer stock from another branch (e.g. Coimbatore Hub or Chennai Logistics Depot).</li>
                <li>Mark order as <strong>Backordered / Pending Replenishment</strong>.</li>
              </ul>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 text-xs font-medium transition-colors"
            >
              Acknowledge & Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
