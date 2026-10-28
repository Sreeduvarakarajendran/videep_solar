import React from 'react';
import { X, Printer, CreditCard } from 'lucide-react';
import { PaymentReceipt } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import logoImg from '@/assets/logo.png';

interface PaymentReceiptModalProps {
  isOpen: boolean;
  onClose: () => void;
  payment: PaymentReceipt | null;
}

export const PaymentReceiptModal: React.FC<PaymentReceiptModalProps> = ({
  isOpen,
  onClose,
  payment,
}) => {
  if (!isOpen || !payment) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-2xl w-full p-6 text-foreground space-y-6 print:border-none print:shadow-none print:max-w-none print:w-full print:bg-white print:text-black">
        {/* Controls - Hidden during print */}
        <div className="flex items-center justify-between border-b border-border pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-emerald-400" />
            <h2 className="text-base font-bold text-white">Payment Receipt Voucher</h2>
            <span className="font-mono text-xs text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
              {payment.receiptNumber}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors"
            >
              <Printer className="h-4 w-4" />
              <span>Print Receipt</span>
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Printable Payment Voucher Document */}
        <div className="p-8 bg-white text-slate-950 rounded-lg shadow-sm border border-slate-200 print:border-none print:p-0 print:shadow-none space-y-6">
          <div className="flex justify-between items-start border-b-2 border-emerald-500 pb-4">
            <div className="flex items-center gap-3">
              <img src={logoImg} alt="Videep Solar" className="h-14 w-auto object-contain" />
              <div>
                <h1 className="text-base font-extrabold text-slate-900 tracking-tight">
                  VIDEEP SOLAR SYSTEMS PRIVATE LIMITED
                </h1>
                <p className="text-[10px] text-slate-500 font-mono">
                  GSTIN: 24AAACV1234A1Z7 • PAN: AAACV1234A
                </p>
                <p className="text-[10px] text-slate-500">
                  402, Titanium City Centre, Prahlad Nagar, Ahmedabad, Gujarat - 380015
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block px-2.5 py-1 bg-emerald-600 text-white font-bold text-[11px] uppercase tracking-wider rounded">
                PAYMENT RECEIPT
              </span>
              <p className="text-xs font-mono font-bold text-slate-900 mt-1">
                {payment.receiptNumber}
              </p>
              <p className="text-[11px] text-slate-600">
                Date: {payment.paymentDate}
              </p>
            </div>
          </div>

          <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-4 flex items-center justify-between">
            <div>
              <span className="text-[10px] font-bold text-emerald-800 uppercase tracking-wider">
                AMOUNT RECEIVED
              </span>
              <p className="text-2xl font-black text-emerald-700 font-mono mt-0.5">
                {formatCurrencyINR(payment.amount)}
              </p>
            </div>
            <div className="text-right text-xs">
              <span className="px-2 py-0.5 rounded font-bold bg-emerald-200 text-emerald-900">
                CLEARED & CREDITED
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 text-xs">
            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-700 text-[10px] uppercase">Received From:</span>
              <p className="font-bold text-slate-900">{payment.customerName}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-700 text-[10px] uppercase">Payment Mode & Ref:</span>
              <p className="font-bold text-slate-900">{payment.paymentMode}</p>
              <p className="text-slate-600 font-mono">Ref / UTR: {payment.referenceNumber || 'N/A'}</p>
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-700 text-[10px] uppercase">Adjusted Against Invoice:</span>
              <p className="font-mono font-bold text-slate-900">{payment.invoiceNumber}</p>
              {payment.salesOrderNumber && (
                <p className="text-[11px] text-slate-600 font-mono">Order: {payment.salesOrderNumber}</p>
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-700 text-[10px] uppercase">Authorized Receiver:</span>
              <p className="text-slate-900">{payment.receivedByName || 'Finance Accounts Department'}</p>
            </div>
          </div>

          {payment.remarks && (
            <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
              <strong>Remarks:</strong> {payment.remarks}
            </div>
          )}

          <div className="pt-6 border-t border-slate-200 grid grid-cols-2 gap-6 text-xs text-center">
            <div className="space-y-8">
              <p className="text-slate-500 text-[10px]">Official E-Receipt</p>
              <div className="border-t border-slate-300 pt-1 text-[10px] text-slate-400 font-mono">
                Generated by Videep Solar ERP System
              </div>
            </div>

            <div className="space-y-8">
              <p className="font-bold text-slate-800">For VIDEEP SOLAR SYSTEMS PVT LTD</p>
              <div className="border-t border-slate-300 pt-1 text-[10px] text-slate-500">
                Accounts & Cashier Signatory
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
