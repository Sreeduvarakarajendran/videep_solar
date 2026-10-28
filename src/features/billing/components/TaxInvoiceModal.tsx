import React from 'react';
import { X, Printer, Receipt } from 'lucide-react';
import { Invoice } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import logoImg from '@/assets/logo.png';

interface TaxInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}

export const TaxInvoiceModal: React.FC<TaxInvoiceModalProps> = ({
  isOpen,
  onClose,
  invoice,
}) => {
  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const isPaid = invoice.paymentStatus === 'PAID';
  const isCancelled = invoice.status === 'CANCELLED';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full p-6 text-foreground space-y-6 print:border-none print:shadow-none print:max-w-none print:w-full print:bg-white print:text-black">
        {/* Controls - Hidden during print */}
        <div className="flex items-center justify-between border-b border-border pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <Receipt className="h-5 w-5 text-solar-500" />
            <h2 className="text-base font-bold text-white">Tax Invoice Document</h2>
            <span className="font-mono text-xs text-solar-400 bg-solar-500/10 px-2 py-0.5 rounded border border-solar-500/20">
              {invoice.invoiceNumber}
            </span>
            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
              isCancelled 
                ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                : isPaid 
                  ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                  : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
            }`}>
              {invoice.paymentStatus}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-solar-500 hover:bg-solar-400 text-slate-950 font-bold text-xs shadow-md transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print / Save PDF</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Tax Invoice Document */}
        <div className="p-8 bg-white text-slate-950 rounded-lg shadow-sm border border-slate-200 print:border-none print:p-0 print:shadow-none space-y-6">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-amber-500 pb-5">
            <div className="flex items-center gap-3">
              <img src={logoImg} alt="Videep Solar" className="h-16 w-auto object-contain" />
              <div>
                <h1 className="text-xl font-extrabold text-slate-900 tracking-tight">
                  VIDEEP SOLAR SYSTEMS PRIVATE LIMITED
                </h1>
                <p className="text-xs text-slate-600 font-medium">
                  Leading Solar EPC, Rooftop Power Plants & Energy Storage Solutions
                </p>
                <p className="text-[11px] text-slate-500 mt-0.5">
                  Corporate Office: 402, Titanium City Centre, Anand Nagar Road, Prahlad Nagar, Ahmedabad, Gujarat - 380015
                </p>
                <p className="text-[11px] font-mono font-bold text-slate-700">
                  GSTIN: 24AAACV1234A1Z7 • PAN: AAACV1234A • CIN: U40106GJ2020PTC115201
                </p>
                <p className="text-[10px] text-slate-500">
                  Email: billing@videepsolar.com • Helpline: +91 98250 12345
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded">
                {invoice.invoiceType === 'PROFORMA' ? 'PROFORMA INVOICE' : 'TAX INVOICE'}
              </span>
              <p className="text-sm font-mono font-bold text-slate-900 mt-2">
                {invoice.invoiceNumber}
              </p>
              <p className="text-xs text-slate-600">
                Date: {invoice.invoiceDate}
              </p>
              <p className="text-xs text-rose-600 font-semibold">
                Due Date: {invoice.dueDate}
              </p>
              {invoice.dispatchNumber && (
                <p className="text-[11px] font-mono text-slate-600">
                  Dispatch Ref: {invoice.dispatchNumber}
                </p>
              )}
              {invoice.salesOrderNumber && (
                <p className="text-[11px] font-mono text-slate-600">
                  SO Ref: {invoice.salesOrderNumber}
                </p>
              )}
            </div>
          </div>

          {/* Bill To & Ship To */}
          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="p-3.5 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block border-b border-slate-200 pb-1">
                BILLED TO (CUSTOMER DETAILS)
              </span>
              <p className="font-bold text-sm text-slate-900">{invoice.customerName}</p>
              <p className="text-slate-600">
                {typeof invoice.billingAddress === 'string' 
                  ? invoice.billingAddress 
                  : (invoice.billingAddress ? `${invoice.billingAddress.street}, ${invoice.billingAddress.city}, ${invoice.billingAddress.state}` : 'Corporate Address')}
              </p>
              <p className="font-mono font-semibold text-slate-800">
                GSTIN: {invoice.customerGstin || 'URP (Unregistered Dealer)'}
              </p>
              {invoice.customerPhone && (
                <p className="text-slate-600">Contact: {invoice.customerPhone}</p>
              )}
              {invoice.customerEmail && (
                <p className="text-slate-600">Email: {invoice.customerEmail}</p>
              )}
            </div>

            <div className="p-3.5 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block border-b border-slate-200 pb-1">
                PLACE OF SUPPLY & BANK DETAILS
              </span>
              <p><strong className="text-slate-700">Place of Supply:</strong> Gujarat (24)</p>
              <p><strong className="text-slate-700">Reverse Charge:</strong> No</p>
              <div className="mt-2 pt-2 border-t border-slate-200 text-[11px] font-mono">
                <p className="font-bold text-slate-900">NEFT / RTGS Bank Coordinates:</p>
                <p className="text-slate-700">Bank: HDFC Bank Ltd • Branch: Prahlad Nagar</p>
                <p className="text-slate-700">A/C: 50200067891234 • IFSC: HDFC0001234</p>
              </div>
            </div>
          </div>

          {/* Invoice Line Items */}
          <div className="border border-slate-200 rounded overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-800 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2.5 px-3 w-10 text-center">#</th>
                  <th className="py-2.5 px-3">Item Description</th>
                  <th className="py-2.5 px-3 font-mono">HSN/SAC</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Rate</th>
                  <th className="py-2.5 px-3 text-right">Taxable</th>
                  <th className="py-2.5 px-3 text-center">GST</th>
                  <th className="py-2.5 px-3 text-right">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {invoice.items.map((it, idx) => (
                  <tr key={it.id || idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-center text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">
                      {it.productName}
                      {it.description && <span className="block text-[10px] text-slate-500 font-normal">{it.description}</span>}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{it.hsnSacCode || '85414300'}</td>
                    <td className="py-2 px-3 text-center font-bold text-slate-800">{it.quantity}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-700">{formatCurrencyINR(it.unitPrice)}</td>
                    <td className="py-2 px-3 text-right font-mono text-slate-800">{formatCurrencyINR(it.taxableAmount)}</td>
                    <td className="py-2 px-3 text-center text-slate-600">{it.taxRate}%</td>
                    <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">{formatCurrencyINR(it.total)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Subtotal, Tax Breakdown and Grand Total */}
          <div className="grid grid-cols-2 gap-6 text-xs pt-2">
            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1.5">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block border-b border-slate-200 pb-1">
                GST TAX COMPUTATION BREAKDOWN
              </span>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-600">CGST Amount:</span>
                <span className="font-mono font-semibold">{formatCurrencyINR(invoice.taxBreakup?.cgst || 0)}</span>
              </div>
              <div className="flex justify-between py-0.5">
                <span className="text-slate-600">SGST Amount:</span>
                <span className="font-mono font-semibold">{formatCurrencyINR(invoice.taxBreakup?.sgst || 0)}</span>
              </div>
              {invoice.taxBreakup?.igst > 0 && (
                <div className="flex justify-between py-0.5">
                  <span className="text-slate-600">IGST Amount:</span>
                  <span className="font-mono font-semibold">{formatCurrencyINR(invoice.taxBreakup.igst)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-slate-200 pt-1 font-bold text-slate-900">
                <span>Total Tax Component:</span>
                <span className="font-mono">{formatCurrencyINR(invoice.tax || invoice.taxBreakup?.totalTax || 0)}</span>
              </div>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-2">
              <div className="flex justify-between text-slate-700">
                <span>Taxable Subtotal:</span>
                <span className="font-mono font-semibold">{formatCurrencyINR(invoice.taxableAmount)}</span>
              </div>
              {(invoice.discount || 0) > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Trade Discount:</span>
                  <span className="font-mono font-semibold">-{formatCurrencyINR(invoice.discount || 0)}</span>
                </div>
              )}
              <div className="flex justify-between text-slate-700">
                <span>Total GST:</span>
                <span className="font-mono font-semibold">{formatCurrencyINR(invoice.tax || 0)}</span>
              </div>
              {invoice.roundOff !== 0 && (
                <div className="flex justify-between text-slate-500 text-[11px]">
                  <span>Round Off:</span>
                  <span className="font-mono">{invoice.roundOff > 0 ? `+${invoice.roundOff}` : invoice.roundOff}</span>
                </div>
              )}
              <div className="flex justify-between border-t-2 border-slate-300 pt-1 text-sm font-black text-slate-950">
                <span>Grand Total:</span>
                <span className="font-mono text-base text-amber-600">{formatCurrencyINR(invoice.grandTotal)}</span>
              </div>
              <div className="flex justify-between text-xs pt-1 border-t border-slate-200 font-semibold text-emerald-700">
                <span>Paid Amount:</span>
                <span className="font-mono">{formatCurrencyINR(invoice.paidAmount)}</span>
              </div>
              <div className="flex justify-between text-xs font-bold text-rose-700">
                <span>Current Outstanding:</span>
                <span className="font-mono">{formatCurrencyINR(invoice.outstandingAmount)}</span>
              </div>
            </div>
          </div>

          {/* Terms & Signature */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 text-xs">
            <div className="space-y-1 text-slate-600">
              <p className="font-bold text-slate-900 text-[10px] uppercase">Terms & Conditions:</p>
              <p>1. Payment is strictly due by {invoice.dueDate}.</p>
              <p>2. Delayed payments attract interest @ 18% p.a. as per MSMED Act.</p>
              <p>3. Subject to Ahmedabad jurisdiction.</p>
            </div>

            <div className="text-right space-y-12">
              <div>
                <p className="font-bold text-slate-900">For VIDEEP SOLAR SYSTEMS PVT LTD</p>
                <p className="text-[10px] text-slate-500">Authorized Signatory</p>
              </div>
              <div className="border-t border-slate-300 pt-1 text-[10px] text-slate-500">
                This is a computer-generated tax invoice.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
