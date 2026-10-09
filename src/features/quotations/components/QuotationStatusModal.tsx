import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  XCircle, 
  Send, 
  Clock, 
  Ban, 
  ShoppingBag, 
  AlertTriangle, 
  Info 
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { Quotation, QuotationStatus, SalesOrder } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';

interface QuotationStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation;
  onStatusUpdated: (updatedQuotation: Quotation, createdSalesOrder?: SalesOrder) => void;
}

export const QuotationStatusModal: React.FC<QuotationStatusModalProps> = ({
  isOpen,
  onClose,
  quotation,
  onStatusUpdated,
}) => {
  const { user } = useAuthStore();
  const [selectedStatus, setSelectedStatus] = useState<QuotationStatus>(quotation.status);
  const [rejectionReason, setRejectionReason] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleUpdate = async () => {
    setError(null);
    if (selectedStatus === 'REJECTED' && !rejectionReason.trim()) {
      setError('Please provide a reason for rejecting the quotation.');
      return;
    }

    setLoading(true);
    try {
      const result = await quotationService.updateQuotationStatus(
        quotation.id,
        selectedStatus,
        { uid: user?.uid || 'user_1', name: user?.displayName || 'User' },
        rejectionReason.trim() || undefined
      );

      onStatusUpdated(result.quotation, result.salesOrder);
      onClose();
    } catch (err: any) {
      console.error('Failed to update status:', err);
      setError(err.message || 'Failed to update quotation status.');
    } finally {
      setLoading(false);
    }
  };

  const isConvertingToSalesOrder = selectedStatus === 'ACCEPTED' && quotation.status !== 'ACCEPTED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-lg overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
          <div>
            <h2 className="text-base font-bold text-foreground">
              Update Quotation Status
            </h2>
            <p className="text-xs text-muted-foreground font-mono">
              {quotation.quotationNumber} • {quotation.customerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Status Badge */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-secondary/40 border border-border">
            <span className="text-muted-foreground">Current Status:</span>
            <span className="font-semibold text-foreground px-2.5 py-0.5 rounded-full bg-secondary border border-border">
              {quotation.status}
            </span>
          </div>

          {/* Status Selection Cards */}
          <div className="space-y-1.5">
            <label className="block text-muted-foreground font-medium mb-1">
              Select Target Status
            </label>

            <div className="grid grid-cols-2 gap-2">
              {/* DRAFT */}
              <button
                type="button"
                onClick={() => setSelectedStatus('DRAFT')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'DRAFT'
                    ? 'border-slate-400 bg-slate-500/10 text-foreground font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <Clock className="h-4 w-4 text-slate-400" />
                <span>DRAFT</span>
              </button>

              {/* SENT */}
              <button
                type="button"
                onClick={() => setSelectedStatus('SENT')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'SENT'
                    ? 'border-blue-500 bg-blue-500/10 text-blue-400 font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <Send className="h-4 w-4 text-blue-400" />
                <span>SENT</span>
              </button>

              {/* UNDER_REVIEW */}
              <button
                type="button"
                onClick={() => setSelectedStatus('UNDER_REVIEW')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'UNDER_REVIEW'
                    ? 'border-amber-500 bg-amber-500/10 text-amber-400 font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <Clock className="h-4 w-4 text-amber-400" />
                <span>UNDER_REVIEW</span>
              </button>

              {/* ACCEPTED (Converts to Sales Order) */}
              <button
                type="button"
                onClick={() => setSelectedStatus('ACCEPTED')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'ACCEPTED'
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-400 font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                <span>ACCEPTED (Book SO)</span>
              </button>

              {/* REJECTED */}
              <button
                type="button"
                onClick={() => setSelectedStatus('REJECTED')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'REJECTED'
                    ? 'border-red-500 bg-red-500/10 text-red-400 font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <XCircle className="h-4 w-4 text-red-400" />
                <span>REJECTED</span>
              </button>

              {/* CANCELLED */}
              <button
                type="button"
                onClick={() => setSelectedStatus('CANCELLED')}
                className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all ${
                  selectedStatus === 'CANCELLED'
                    ? 'border-zinc-500 bg-zinc-500/10 text-zinc-400 font-semibold'
                    : 'border-border bg-card hover:bg-secondary/40 text-muted-foreground'
                }`}
              >
                <Ban className="h-4 w-4 text-zinc-400" />
                <span>CANCELLED</span>
              </button>
            </div>
          </div>

          {/* Notice when transitioning to ACCEPTED */}
          {isConvertingToSalesOrder && (
            <div className="p-3 bg-emerald-500/10 border border-emerald-500/30 rounded-xl space-y-2">
              <div className="flex items-center gap-2 text-emerald-400 font-semibold">
                <ShoppingBag className="h-4 w-4 shrink-0" />
                <span>Automatic Sales Order Creation</span>
              </div>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                Accepting this quotation will automatically generate a new <strong className="text-foreground">Sales Order</strong> for{' '}
                <strong className="text-emerald-400 font-mono">{formatCurrencyINR(quotation.grandTotal)}</strong>.
                Duplicate conversion is strictly prevented by the server.
              </p>
              <div className="flex items-center gap-1.5 text-[10px] text-muted-foreground bg-background/50 p-2 rounded border border-emerald-500/20">
                <Info className="h-3.5 w-3.5 text-solar-400 shrink-0" />
                <span>Note: Stock check will be executed in Phase 5. No warehouse inventory is deducted in this step.</span>
              </div>
            </div>
          )}

          {/* Rejection Reason Input */}
          {selectedStatus === 'REJECTED' && (
            <div className="space-y-1.5 animate-in fade-in duration-150">
              <label className="block text-red-400 font-medium">
                Reason for Rejection *
              </label>
              <textarea
                rows={3}
                required
                placeholder="e.g. Budget constraints, competitor offered alternate panel brand, project deferred to next fiscal..."
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-red-500 outline-none text-xs"
              />
            </div>
          )}

          {/* Already converted notice */}
          {quotation.salesOrderId && (
            <div className="p-3 rounded-lg bg-secondary/50 border border-border flex items-center justify-between">
              <span className="text-muted-foreground">Linked Sales Order:</span>
              <span className="font-mono font-bold text-solar-400">{quotation.salesOrderId}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 p-4 border-t border-border bg-secondary/20">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-secondary text-muted-foreground hover:text-foreground font-medium text-xs transition-colors"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleUpdate}
            disabled={loading || selectedStatus === quotation.status}
            className={`px-4 py-1.5 rounded-lg font-bold text-xs shadow-md transition-all flex items-center gap-1.5 disabled:opacity-50 ${
              selectedStatus === 'ACCEPTED'
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-600/20'
                : 'bg-solar-500 hover:bg-solar-400 text-slate-950 shadow-solar-500/20'
            }`}
          >
            {loading ? (
              <span>Updating...</span>
            ) : selectedStatus === 'ACCEPTED' ? (
              <>
                <ShoppingBag className="h-4 w-4" />
                <span>Confirm & Generate Sales Order</span>
              </>
            ) : (
              <span>Update Status</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
