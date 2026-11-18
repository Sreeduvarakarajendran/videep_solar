import React, { useState, useEffect } from 'react';
import { X, Receipt, AlertCircle, Check } from 'lucide-react';
import { Invoice, InvoiceType, SalesOrder, Dispatch } from '@/types';
import { billingService } from '@/services/billingService';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';

interface InvoiceFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (invoice: Invoice) => void;
  salesOrders: SalesOrder[];
  dispatches: Dispatch[];
  preselectedSalesOrder?: SalesOrder | null;
  preselectedDispatch?: Dispatch | null;
}

export const InvoiceFormModal: React.FC<InvoiceFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  salesOrders,
  dispatches,
  preselectedSalesOrder,
  preselectedDispatch,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [invoiceType, setInvoiceType] = useState<InvoiceType>('TAX_INVOICE');
  const [sourceType, setSourceType] = useState<'DISPATCH' | 'SALES_ORDER'>('DISPATCH');
  const [selectedDispatchId, setSelectedDispatchId] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [invoiceDate, setInvoiceDate] = useState(new Date().toISOString().split('T')[0]);
  const [dueDate, setDueDate] = useState(
    new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]
  );
  const [isInterState, setIsInterState] = useState(false);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    if (preselectedDispatch) {
      setSourceType('DISPATCH');
      setSelectedDispatchId(preselectedDispatch.id);
      setSelectedOrderId(preselectedDispatch.salesOrderId);
    } else if (preselectedSalesOrder) {
      setSourceType('SALES_ORDER');
      setSelectedOrderId(preselectedSalesOrder.id);
      const matchingDsp = dispatches.find(d => d.salesOrderId === preselectedSalesOrder.id);
      if (matchingDsp) setSelectedDispatchId(matchingDsp.id);
    } else if (dispatches.length > 0) {
      setSourceType('DISPATCH');
      setSelectedDispatchId(dispatches[0].id);
      setSelectedOrderId(dispatches[0].salesOrderId);
    } else if (salesOrders.length > 0) {
      setSourceType('SALES_ORDER');
      setSelectedOrderId(salesOrders[0].id);
    }

    setInvoiceType('TAX_INVOICE');
    setInvoiceDate(new Date().toISOString().split('T')[0]);
    setDueDate(new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0]);
    setIsInterState(false);
    setNotes('');
    setError(null);
  }, [isOpen, preselectedDispatch, preselectedSalesOrder, dispatches, salesOrders]);

  const activeDispatch = dispatches.find(d => d.id === selectedDispatchId);
  const activeOrder = salesOrders.find(so => so.id === (activeDispatch ? activeDispatch.salesOrderId : selectedOrderId));

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) {
      setError('Please select an active Sales Order or Dispatch.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      // Determine line items
      let items: Array<{
        productId?: string;
        productName: string;
        description?: string;
        hsnSacCode?: string;
        quantity: number;
        unitPrice: number;
        discount?: number;
        taxRate?: number;
      }> = [];

      if (sourceType === 'DISPATCH' && activeDispatch) {
        items = activeDispatch.items.map(it => {
          const soLineItem = (activeOrder.items || []).find(i => i.productId === it.productId);
          return {
            productId: it.productId,
            productName: it.productName,
            description: soLineItem?.description || '',
            hsnSacCode: soLineItem?.hsnSacCode || '85413090',
            unit: soLineItem?.unit || 'NOS',
            quantity: it.dispatchQuantity,
            unitPrice: soLineItem?.unitPrice || 0,
            discount: soLineItem?.discount || 0,
            taxRate: soLineItem?.taxRate !== undefined ? soLineItem.taxRate : 18,
          };
        });
      } else {
        items = (activeOrder.items || []).map(it => ({
          productId: it.productId,
          productName: it.productName,
          description: it.description || '',
          hsnSacCode: it.hsnSacCode || '85413090',
          unit: it.unit || 'NOS',
          quantity: it.quantity,
          unitPrice: it.unitPrice,
          discount: it.discount || 0,
          taxRate: it.taxRate !== undefined ? it.taxRate : 18,
        }));
      }

      const inv = await billingService.createInvoice({
        organizationId: orgId,
        invoiceType,
        salesOrderId: activeOrder.id,
        salesOrderNumber: activeOrder.salesOrderNumber,
        dispatchId: sourceType === 'DISPATCH' && activeDispatch ? activeDispatch.id : undefined,
        dispatchNumber: sourceType === 'DISPATCH' && activeDispatch ? activeDispatch.dispatchNumber : undefined,
        customerId: activeOrder.customerId,
        customerName: activeOrder.customerName,
        customerGstin: activeOrder.customerGstin,
        customerPhone: activeOrder.customerPhone,
        customerEmail: activeOrder.customerEmail,
        billingAddress: activeOrder.deliveryAddress,
        shippingAddress: activeOrder.deliveryAddress,
        consigneeName: activeOrder.customerName,
        consigneeAddress: activeOrder.deliveryAddress,
        consigneeState: 'Tamil Nadu',
        consigneeStateCode: '33',
        consigneeGstin: activeOrder.customerGstin || 'URP',
        despatchedThrough: activeDispatch?.transportDetails?.vehicleNumber 
          ? `${activeDispatch.transportDetails.vehicleNumber} (${activeDispatch.transportDetails.transporterName || 'Road Transport'})` 
          : 'TN44B0123 / Surface Road',
        destination: typeof activeOrder.deliveryAddress === 'string' ? activeOrder.deliveryAddress.split(',')[0] : 'COVAI',
        termsOfDelivery: 'Door Delivery / Site Unloading',
        modeOfPayment: 'Bank Transfer / Immediate',
        deliveryNote: activeDispatch?.dispatchNumber || 'DEL-NOTE-001',
        buyersOrderNo: activeOrder.orderNumber || activeOrder.salesOrderNumber || '1',
        buyersOrderDate: activeOrder.orderDate || invoiceDate,
        despatchDocumentNo: activeDispatch?.dispatchNumber || 'DSP-DOC-001',
        despatchDate: invoiceDate,
        invoiceDate,
        dueDate,
        isInterState,
        items,
        notes: notes.trim(),
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Billing Officer',
      });

      onSuccess(inv);
      onClose();
    } catch (err: any) {
      console.error('Invoice creation error:', err);
      setError(err.message || 'Failed to generate invoice.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-xl w-full p-6 text-foreground space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-solar-500" />
            <h2 className="text-base font-bold text-slate-900">Generate Commercial / Tax Invoice</h2>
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

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Invoice Classification / Type *
              </label>
              <select
                value={invoiceType}
                onChange={(e) => setInvoiceType(e.target.value as InvoiceType)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500 font-medium"
              >
                <option value="TAX_INVOICE">Tax Invoice (Final GST Legal)</option>
                <option value="PROFORMA">Proforma Invoice (PI)</option>
                <option value="CREDIT_NOTE">Credit Note (CN)</option>
                <option value="DEBIT_NOTE">Debit Note (DN)</option>
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Source Document *
              </label>
              <select
                value={sourceType}
                onChange={(e) => setSourceType(e.target.value as any)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              >
                <option value="DISPATCH">From Verified Dispatch Note</option>
                <option value="SALES_ORDER">From Confirmed Sales Order</option>
              </select>
            </div>
          </div>

          {sourceType === 'DISPATCH' ? (
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Select Dispatch Consignment *
              </label>
              <select
                value={selectedDispatchId}
                onChange={(e) => setSelectedDispatchId(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
              >
                {dispatches.length === 0 ? (
                  <option value="">No dispatches found</option>
                ) : (
                  dispatches.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.dispatchNumber} • {d.customerName} ({d.totalQuantity} units, Veh: {d.transportDetails?.vehicleNumber})
                    </option>
                  ))
                )}
              </select>
            </div>
          ) : (
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Select Sales Order *
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
              >
                {salesOrders.map((so) => (
                  <option key={so.id} value={so.id}>
                    {so.salesOrderNumber} • {so.customerName} ({formatCurrencyINR(so.total)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Invoice Date *
              </label>
              <input
                type="date"
                value={invoiceDate}
                onChange={(e) => setInvoiceDate(e.target.value)}
                required
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
              />
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Payment Due Date *
              </label>
              <input
                type="date"
                value={dueDate}
                onChange={(e) => setDueDate(e.target.value)}
                required
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground"
              />
            </div>
          </div>

          <div className="flex items-center gap-2 p-3 bg-secondary/30 rounded-lg border border-border/60">
            <input
              type="checkbox"
              id="isInterState"
              checked={isInterState}
              onChange={(e) => setIsInterState(e.target.checked)}
              className="rounded border-input text-solar-500 focus:ring-solar-500 h-4 w-4"
            />
            <label htmlFor="isInterState" className="text-xs text-foreground cursor-pointer">
              <strong>Inter-State Supply (IGST):</strong> Check if customer is located outside Gujarat (applies full IGST rate).
            </label>
          </div>

          <div>
            <label className="block text-muted-foreground font-medium mb-1">
              Customer Notes / Terms Reference
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Milestone payment as per EPC contract clause 4.2"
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
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold hover:from-amber-400 hover:to-amber-500 shadow-md shadow-amber-500/20 transition-all"
            >
              <Check className="h-4 w-4" />
              <span>{loading ? 'Generating Invoice...' : 'Generate Invoice'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
