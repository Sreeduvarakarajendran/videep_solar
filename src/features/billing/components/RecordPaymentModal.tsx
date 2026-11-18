import React, { useState, useEffect } from 'react';
import { X, CreditCard, AlertCircle, Check } from 'lucide-react';
import { Invoice, PaymentMode, PaymentReceipt } from '@/types';
import { billingService } from '@/services/billingService';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';

interface RecordPaymentModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (result: { payment: PaymentReceipt; invoice: Invoice }) => void;
  invoice: Invoice | null;
  invoices?: Invoice[];
}

export const RecordPaymentModal: React.FC<RecordPaymentModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  invoice,
  invoices = [],
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [selectedInvoiceId, setSelectedInvoiceId] = useState<string>('');
  const [amount, setAmount] = useState<string>('');
  const [paymentMode, setPaymentMode] = useState<PaymentMode>('BANK_TRANSFER');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [paymentDate, setPaymentDate] = useState(new Date().toISOString().split('T')[0]);
  const [remarks, setRemarks] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Derive active invoice
  const activeInvoice = invoice || invoices.find(i => i.id === selectedInvoiceId) || invoices.find(i => (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))) > 0) || null;

  useEffect(() => {
    if (!isOpen) return;

    if (invoice) {
      setSelectedInvoiceId(invoice.id);
      const outstanding = invoice.outstandingAmount ?? (invoice.grandTotal - (invoice.paidAmount || 0));
      setAmount(String(outstanding));
    } else if (invoices.length > 0) {
      const firstWithOutstanding = invoices.find(i => (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))) > 0) || invoices[0];
      setSelectedInvoiceId(firstWithOutstanding.id);
      const outstanding = firstWithOutstanding.outstandingAmount ?? (firstWithOutstanding.grandTotal - (firstWithOutstanding.paidAmount || 0));
      setAmount(String(outstanding));
    }

    setPaymentMode('BANK_TRANSFER');
    setReferenceNumber('');
    setPaymentDate(new Date().toISOString().split('T')[0]);
    setRemarks('');
    setError(null);
  }, [isOpen, invoice, invoices]);

  useEffect(() => {
    if (!invoice && selectedInvoiceId && invoices.length > 0) {
      const target = invoices.find(i => i.id === selectedInvoiceId);
      if (target) {
        const outstanding = target.outstandingAmount ?? (target.grandTotal - (target.paidAmount || 0));
        setAmount(String(outstanding));
      }
    }
  }, [selectedInvoiceId, invoice, invoices]);

  if (!isOpen || (!invoice && invoices.length === 0)) return null;

  const currentOutstanding = activeInvoice ? (activeInvoice.outstandingAmount ?? (activeInvoice.grandTotal - (activeInvoice.paidAmount || 0))) : 0;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!activeInvoice) {
      setError('Please select an invoice to record payment against.');
      return;
    }

    const numAmount = parseFloat(amount);
    if (isNaN(numAmount) || numAmount <= 0) {
      setError('Please enter a valid payment amount greater than zero.');
      return;
    }

    if (numAmount > currentOutstanding) {
      setError(
        `Overpayment blocked! Payment amount of ₹${numAmount.toLocaleString('en-IN')} exceeds current outstanding balance of ₹${currentOutstanding.toLocaleString('en-IN')}.`
      );
      return;
    }

    if (paymentMode !== 'CASH' && !referenceNumber.trim()) {
      setError('Please provide a bank transaction reference (UTR / Cheque # / UPI ID).');
      return;
    }

    setLoading(true);
    try {
      const res = await billingService.recordPayment({
        organizationId: orgId,
        invoiceId: activeInvoice.id,
        amount: numAmount,
        paymentMode,
        referenceNumber: referenceNumber.trim() || 'CASH-RECEIPT',
        paymentDate,
        remarks: remarks.trim(),
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Cashier / Finance',
      });

      onSuccess(res);
      onClose();
    } catch (err: any) {
      console.error('Payment record error:', err);
      setError(err.message || 'Failed to record payment.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-md w-full p-6 text-foreground space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-600" />
            <h2 className="text-base font-bold text-slate-900">Record Invoice Payment</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 border border-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {error && (
          <div className="p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Invoice Selector if not preselected */}
        {!invoice && invoices.length > 0 && (
          <div>
            <label className="block text-slate-700 font-semibold mb-1 text-xs">
              Select Invoice to Settle *
            </label>
            <select
              value={selectedInvoiceId}
              onChange={(e) => setSelectedInvoiceId(e.target.value)}
              className="w-full px-3 py-1.5 bg-white border border-slate-300 rounded-md text-slate-900 font-medium text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              {invoices.map(inv => {
                const bal = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));
                return (
                  <option key={inv.id} value={inv.id}>
                    {inv.invoiceNumber} — {inv.customerName} (Bal: {formatCurrencyINR(bal)})
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {/* Invoice Summary Card */}
        {activeInvoice && (
          <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200 text-xs space-y-1.5">
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Invoice Reference:</span>
              <span className="font-mono font-bold text-amber-600">{activeInvoice.invoiceNumber}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-500">Customer:</span>
              <span className="font-semibold text-slate-900">{activeInvoice.customerName}</span>
            </div>
            <div className="flex justify-between items-center pt-1 border-t border-slate-200">
              <span className="text-slate-500">Invoice Grand Total:</span>
              <span className="font-mono font-semibold text-slate-900">{formatCurrencyINR(activeInvoice.grandTotal)}</span>
            </div>
            <div className="flex justify-between items-center">
              <span className="text-slate-600 font-medium">Paid So Far:</span>
              <span className="font-mono text-[#000000] font-semibold">{formatCurrencyINR(activeInvoice.paidAmount)}</span>
            </div>
            <div className="flex justify-between items-center font-bold text-slate-800 pt-1 border-t border-slate-200 text-sm">
              <span>Current Outstanding:</span>
              <span className="font-mono text-[#000000]">{formatCurrencyINR(currentOutstanding)}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Payment Amount (₹ INR) *
            </label>
            <input
              type="number"
              step="0.01"
              min="0.01"
              max={currentOutstanding}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-mono font-bold text-base focus:outline-none focus:ring-1 focus:ring-emerald-500"
            />
            <div className="flex justify-between items-center mt-1 text-[11px]">
              <span className="text-muted-foreground">Max payable: {formatCurrencyINR(currentOutstanding)}</span>
              <button
                type="button"
                onClick={() => setAmount(String(currentOutstanding))}
                className="text-emerald-400 hover:underline font-semibold"
              >
                Pay Full Balance
              </button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Payment Mode *
              </label>
              <select
                value={paymentMode}
                onChange={(e) => setPaymentMode(e.target.value as PaymentMode)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-emerald-500"
              >
                <option value="BANK_TRANSFER">Bank Transfer (NEFT/RTGS)</option>
                <option value="UPI">UPI (Google Pay / PhonePe)</option>
                <option value="CHEQUE">Cheque</option>
                <option value="CASH">Cash</option>
                <option value="DEMAND_DRAFT">Demand Draft (DD)</option>
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Receipt Date *
              </label>
              <input
                type="date"
                value={paymentDate}
                onChange={(e) => setPaymentDate(e.target.value)}
                required
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
              />
            </div>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Transaction Ref / UTR / Cheque # *
            </label>
            <input
              type="text"
              value={referenceNumber}
              onChange={(e) => setReferenceNumber(e.target.value)}
              placeholder="e.g. UTR-HDFC-99887766, Cheque No 001234"
              className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground font-mono"
            />
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Remarks & Accounting Notes
            </label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Cleared into primary company current account"
              className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
            />
          </div>

          <div className="flex items-center justify-end gap-2 border-t border-border pt-3">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-3.5 py-1.5 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold shadow-md shadow-emerald-600/20 transition-all"
            >
              <Check className="h-4 w-4" />
              <span>{loading ? 'Recording Payment...' : 'Confirm Payment'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
