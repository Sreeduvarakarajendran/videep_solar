import React, { useState, useMemo } from 'react';
import { X, Printer, Download, Receipt, Loader2, CheckCircle2, AlertTriangle, Truck } from 'lucide-react';
import { Invoice, BillingLineItem, EWayBillRecord } from '@/types';
import { numberToIndianRupeesWords } from '@/lib/numberToWords';
import { downloadInvoicePDF } from '@/services/invoicePdfService';
import { ewayBillService, formatEwbNumberDisplay, VIDEEP_COMPANY_PROFILE } from '@/services/ewayBillService';
import { GenerateEWayBillModal } from '@/features/dispatch/components/GenerateEWayBillModal';
import { EWayBillCertificateModal } from '@/features/dispatch/components/EWayBillCertificateModal';
import logoImg from '@/assets/logo.png';

interface TaxInvoiceModalProps {
  isOpen: boolean;
  onClose: () => void;
  invoice: Invoice | null;
}

export const TaxInvoiceModal: React.FC<TaxInvoiceModalProps> = ({
  isOpen,
  onClose,
  invoice: initialInvoice,
}) => {
  const [invoice, setInvoice] = useState<Invoice | null>(initialInvoice);
  const [isDownloading, setIsDownloading] = useState(false);
  const [copyType, setCopyType] = useState<'ORIGINAL' | 'DUPLICATE' | 'TRIPLICATE'>('ORIGINAL');

  // E-Way Bill Modals state
  const [isGenEwbModalOpen, setIsGenEwbModalOpen] = useState(false);
  const [isEwbCertModalOpen, setIsEwbCertModalOpen] = useState(false);
  const [ewbRecord, setEwbRecord] = useState<EWayBillRecord | null>(null);

  // Sync internal state if prop changes
  React.useEffect(() => {
    setInvoice(initialInvoice);
  }, [initialInvoice]);

  // Compute HSN/SAC tax breakdown groups
  const hsnSummary = useMemo(() => {
    if (!invoice || !invoice.items) return [];

    const groupMap = new Map<string, {
      hsnCode: string;
      taxableValue: number;
      taxRate: number;
      centralTaxRate: number;
      centralTaxAmount: number;
      stateTaxRate: number;
      stateTaxAmount: number;
      integratedTaxRate: number;
      integratedTaxAmount: number;
      totalTax: number;
    }>();

    const isInterState = Boolean(invoice.taxBreakup?.igst && invoice.taxBreakup.igst > 0);

    invoice.items.forEach((item: BillingLineItem) => {
      const hsn = item.hsnSacCode || '85413090';
      const key = `${hsn}_${item.taxRate}`;
      const taxable = item.taxableAmount || 0;
      const rate = item.taxRate || 0;
      const taxAmt = item.taxAmount || 0;

      if (!groupMap.has(key)) {
        groupMap.set(key, {
          hsnCode: hsn,
          taxableValue: 0,
          taxRate: rate,
          centralTaxRate: isInterState ? 0 : rate / 2,
          centralTaxAmount: 0,
          stateTaxRate: isInterState ? 0 : rate / 2,
          stateTaxAmount: 0,
          integratedTaxRate: isInterState ? rate : 0,
          integratedTaxAmount: 0,
          totalTax: 0,
        });
      }

      const grp = groupMap.get(key)!;
      grp.taxableValue += taxable;
      grp.totalTax += taxAmt;

      if (isInterState) {
        grp.integratedTaxAmount += taxAmt;
      } else {
        grp.centralTaxAmount += taxAmt / 2;
        grp.stateTaxAmount += taxAmt / 2;
      }
    });

    return Array.from(groupMap.values());
  }, [invoice]);

  if (!isOpen || !invoice) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadPDF = async () => {
    setIsDownloading(true);
    try {
      await downloadInvoicePDF({
        elementId: 'tax-invoice-printable-doc',
        invoiceNumber: invoice.invoiceNumber,
      });
    } catch (err) {
      console.error('Failed to download invoice PDF:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const isPaid = invoice.paymentStatus === 'PAID';
  const isCancelled = invoice.status === 'CANCELLED';
  const isInterState = Boolean(invoice.taxBreakup?.igst && invoice.taxBreakup.igst > 0);

  // Total quantity across line items
  const totalQuantity = invoice.items.reduce((sum, it) => sum + (Number(it.quantity) || 0), 0);

  // Derive consignee address string
  const consigneeAddressStr = typeof invoice.consigneeAddress === 'string'
    ? invoice.consigneeAddress
    : (typeof invoice.billingAddress === 'string'
        ? invoice.billingAddress
        : (invoice.billingAddress ? `${invoice.billingAddress.street || ''}, ${invoice.billingAddress.city || ''}, ${invoice.billingAddress.state || ''}` : 'COVAI, Coimbatore, Tamil Nadu'));

  const consigneeNameStr = invoice.consigneeName || invoice.customerName || 'ABC CONST';
  const consigneeGstinStr = invoice.consigneeGstin || invoice.customerGstin || 'URP (Unregistered Dealer)';
  const consigneeStateStr = invoice.consigneeState || 'Tamil Nadu';
  const consigneeStateCodeStr = invoice.consigneeStateCode || '33';

  // Bank coordinates
  const bank = invoice.companyBankDetails || {
    bankName: 'KARUR VYSYA BANK',
    accountNo: '1748010000000750',
    branchAndIfsc: 'Saravanampatti, Coimbatore & KVBL0001748',
  };

  // Indian Rupees words
  const amountInWords = numberToIndianRupeesWords(invoice.grandTotal);
  const totalTaxAmount = invoice.tax || invoice.taxBreakup?.totalTax || 0;
  const taxAmountInWords = numberToIndianRupeesWords(totalTaxAmount);

  // Check if invoice exceeds supported single A4 page threshold (more than 10 products)
  const isLargeInvoice = (invoice.items?.length || 0) > 10;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-navy-950/85 backdrop-blur-sm print:p-0 print:bg-white print:static">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-5xl w-full flex flex-col max-h-[96vh] overflow-hidden print:border-none print:shadow-none print:max-w-none print:w-full print:max-h-none print:overflow-visible">
        
        {/* ================================================================= */}
        {/* FIXED CONTROLS HEADER - Always pinned at top, never cut off */}
        {/* ================================================================= */}
        <div className="px-5 py-3 bg-slate-900 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 z-30 shadow-md print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-500/20 text-amber-400 border border-amber-500/30 flex items-center justify-center shrink-0">
              <Receipt className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-sm font-bold text-white">Tax Invoice Preview</h2>
                <span className="font-mono text-xs text-amber-400 bg-amber-400/10 px-2 py-0.5 rounded border border-amber-400/20 font-bold">
                  #{invoice.invoiceNumber}
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                  isCancelled 
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/30'
                    : isPaid 
                      ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                      : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}>
                  {invoice.paymentStatus || 'UNPAID'}
                </span>

                {/* Single A4 Page Status Badge */}
                {!isLargeInvoice ? (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                    <CheckCircle2 className="h-3 w-3" />
                    <span>Single A4 Page</span>
                  </span>
                ) : (
                  <span className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/15 text-amber-300 border border-amber-500/30">
                    <AlertTriangle className="h-3 w-3" />
                    <span>{invoice.items.length} Items (Multi-page)</span>
                  </span>
                )}
              </div>
              <p className="text-[11px] text-slate-400">
                Customer: <span className="text-slate-200 font-semibold">{invoice.customerName}</span> • Date: <span className="text-slate-300">{invoice.invoiceDate}</span>
              </p>
            </div>
          </div>

          {/* Action CTAs */}
          <div className="flex items-center gap-2">
            {/* Copy Selector */}
            <div className="flex items-center bg-slate-800 p-0.5 rounded-lg border border-slate-700 text-xs">
              <button
                type="button"
                onClick={() => setCopyType('ORIGINAL')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  copyType === 'ORIGINAL' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Original
              </button>
              <button
                type="button"
                onClick={() => setCopyType('DUPLICATE')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  copyType === 'DUPLICATE' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Duplicate
              </button>
              <button
                type="button"
                onClick={() => setCopyType('TRIPLICATE')}
                className={`px-2.5 py-1 rounded-md font-semibold transition-all cursor-pointer ${
                  copyType === 'TRIPLICATE' ? 'bg-amber-500 text-slate-950 shadow-xs' : 'text-slate-300 hover:text-white'
                }`}
              >
                Triplicate
              </button>
            </div>

            {/* E-Way Bill Integration Action */}
            {invoice.ewayBillNumber ? (
              <button
                type="button"
                onClick={async () => {
                  if (!ewbRecord && invoice.ewayBillId) {
                    const fetched = await ewayBillService.getEWayBillById(invoice.ewayBillId);
                    if (fetched) setEwbRecord(fetched);
                  }
                  setIsEwbCertModalOpen(true);
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-950/60 hover:bg-emerald-900/70 text-emerald-300 border border-emerald-600/60 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                title="View Government FORM GST EWB-01 Certificate"
              >
                <Truck className="h-4 w-4 text-emerald-400" />
                <span>E-Way Bill: {formatEwbNumberDisplay(invoice.ewayBillNumber)}</span>
              </button>
            ) : invoice.grandTotal >= 50000 ? (
              <button
                type="button"
                onClick={() => setIsGenEwbModalOpen(true)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 border border-amber-500/50 font-bold text-xs shadow-xs transition-colors cursor-pointer"
                title="Mandatory for consignments > ₹50,000 under CGST Rule 138"
              >
                <Truck className="h-4 w-4 text-amber-400" />
                <span>+ Generate E-Way Bill</span>
              </button>
            ) : null}

            {/* Direct Download PDF Button */}
            <button
              type="button"
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/30 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
              title="Download 1-page A4 Tax Invoice PDF"
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Generating PDF...</span>
                </>
              ) : (
                <>
                  <Download className="h-4 w-4" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              title="Print Tax Invoice"
            >
              <Printer className="h-4 w-4" />
              <span>Print</span>
            </button>

            {/* Close Button (X) */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer ml-1"
              title="Close (Esc)"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* ================================================================= */}
        {/* SCROLLABLE VIEWPORT - Displays Exact 1-Page A4 Sheet */}
        {/* ================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/80 flex justify-center print:overflow-visible print:p-0 print:bg-white">
          <div 
            id="tax-invoice-printable-doc"
            className="w-full max-w-[794px] bg-white text-slate-950 p-4 sm:p-5 rounded-xl shadow-lg border border-slate-300 font-sans text-xs leading-normal select-text print:border-none print:p-0 print:shadow-none print:w-full print:max-w-none print:rounded-none"
            style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
          >
            {/* 1. Header: Document Title (No 'Original for Recipient' text) */}
            <div className="text-center border-b-2 border-slate-900 pb-1.5 mb-2">
              <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-950 leading-tight">
                TAX INVOICE
              </h1>
            </div>

            {/* 2. Top Two-Column Grid: Company (Seller) & Invoice / Dispatch Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 border border-slate-400 rounded-t-md overflow-hidden">
              
              {/* Left: Supplier Details */}
              <div className="p-2.5 border-b md:border-b-0 md:border-r border-slate-400 flex flex-col justify-between space-y-1.5">
                <div className="flex items-center gap-2.5">
                  <img src={logoImg} alt="Videep Solar" className="h-8 w-auto object-contain shrink-0" />
                  <div>
                    <h2 className="text-xs font-black text-slate-950 uppercase tracking-tight leading-tight">
                      VIDEEP SOLAR SYSTEMS
                    </h2>
                    <p className="text-[10px] text-slate-700 leading-tight">Saravanampatti</p>
                    <p className="text-[10px] text-slate-700 leading-tight">Coimbatore, Tamil Nadu - 641035</p>
                    <p className="text-[9.5px] text-slate-800 font-medium leading-tight mt-0.5">
                      Phone: 99244010555 / 7010024251 • E-Mail: balravi.operations@videepsolar.com
                    </p>
                  </div>
                </div>

                <div className="pt-1.5 border-t border-slate-200 text-[10px] space-y-0.5">
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">GSTIN/UIN:</span>
                    <span className="font-mono font-bold text-slate-950">{invoice.companyGstin || '33AWHPJ4746N1Z6'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">State Name & Code:</span>
                    <span className="font-semibold text-slate-950">Tamil Nadu, Code : 33</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="font-semibold text-slate-700">Company PAN:</span>
                    <span className="font-mono font-semibold text-slate-900">{invoice.companyPan || 'AWHPJ4746N'}</span>
                  </div>
                </div>
              </div>

              {/* Right: Invoice Reference & Dispatch Metadata (Compact 7-row Grid) */}
              <div className="text-[10px] divide-y divide-slate-300">
                {/* Row 1: Invoice No. & Dated */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Invoice No.</span>
                    <span className="font-mono font-black text-xs text-slate-950">{invoice.invoiceNumber}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Dated</span>
                    <span className="font-semibold text-slate-900">{invoice.invoiceDate}</span>
                  </div>
                </div>

                {/* Row 2: Delivery Note & Mode/Terms of Payment */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Delivery Note</span>
                    <span className="font-medium text-slate-800">{invoice.deliveryNote || '—'}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Mode/Terms of Payment</span>
                    <span className="font-medium text-slate-800 truncate block">{invoice.modeOfPayment || invoice.paymentTerms || 'Bank Transfer / Immediate'}</span>
                  </div>
                </div>

                {/* Row 3: Supplier's Ref & Other Reference(s) */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Supplier's Ref</span>
                    <span className="font-medium text-slate-800">{invoice.supplierRef || '—'}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Other Reference(s)</span>
                    <span className="font-medium text-slate-800">{invoice.otherReference || invoice.salesOrderNumber || '—'}</span>
                  </div>
                </div>

                {/* Row 4: Buyer's Order No. & Dated */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Buyer's Order No.</span>
                    <span className="font-semibold text-slate-900">{invoice.buyersOrderNo || invoice.salesOrderNumber || '1'}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Dated</span>
                    <span className="font-medium text-slate-800">{invoice.buyersOrderDate || invoice.invoiceDate}</span>
                  </div>
                </div>

                {/* Row 5: Despatch Document No. & Dated */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Despatch Document No.</span>
                    <span className="font-medium text-slate-800">{invoice.despatchDocumentNo || invoice.dispatchNumber || '—'}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Dated</span>
                    <span className="font-medium text-slate-800">{invoice.despatchDate || invoice.invoiceDate}</span>
                  </div>
                </div>

                {/* Row 6: Despatched through & Destination */}
                <div className="grid grid-cols-2 divide-x divide-slate-300">
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Despatched through</span>
                    <span className="font-semibold text-slate-900 truncate block">{invoice.despatchedThrough || 'TN44B0123'}</span>
                  </div>
                  <div className="py-1 px-2">
                    <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Destination</span>
                    <span className="font-semibold text-slate-900">{invoice.destination || 'COVAI'}</span>
                  </div>
                </div>

                {/* Row 7: Terms of Delivery */}
                <div className="py-1 px-2">
                  <span className="text-[9px] uppercase font-bold text-slate-600 block leading-tight">Terms of Delivery</span>
                  <span className="font-medium text-slate-800 truncate block">{invoice.termsOfDelivery || 'Door Delivery / Site Unloading'}</span>
                </div>

                {/* Row 8: e-Way Bill Details */}
                {invoice.ewayBillNumber && (
                  <div className="grid grid-cols-2 divide-x divide-slate-300 bg-amber-50/70 border-t border-slate-300">
                    <div className="py-1 px-2">
                      <span className="text-[9px] uppercase font-bold text-amber-900 block leading-tight">e-Way Bill No.</span>
                      <span className="font-mono font-black text-[10.5px] text-amber-950">
                        {formatEwbNumberDisplay(invoice.ewayBillNumber)}
                      </span>
                    </div>
                    <div className="py-1 px-2">
                      <span className="text-[9px] uppercase font-bold text-amber-900 block leading-tight">e-Way Bill Date / Valid</span>
                      <span className="font-semibold text-[9.5px] text-slate-800">
                        {invoice.ewayBillDate ? invoice.ewayBillDate.split('T')[0] : invoice.invoiceDate}
                      </span>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* 3. Consignee (Ship to) / Buyer (Bill to) Box */}
            <div className="border-x border-b border-slate-400 py-1.5 px-2.5 bg-slate-50/70">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block leading-none mb-0.5">
                    Consignee (Ship to)
                  </span>
                  <p className="font-extrabold text-xs text-slate-950 uppercase">{consigneeNameStr}</p>
                  <p className="text-slate-700 text-[10px] whitespace-pre-line leading-tight">{consigneeAddressStr}</p>
                </div>
                <div className="text-[10px] space-y-0.5 self-center">
                  <span className="text-[9px] font-bold text-slate-500 uppercase tracking-wider block leading-none mb-0.5">
                    Buyer (Bill to)
                  </span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">State Name:</span>
                    <span className="font-semibold text-slate-900">{consigneeStateStr}</span>
                    <span className="font-bold text-slate-700 ml-2">Code:</span>
                    <span className="font-mono font-bold text-slate-900">{consigneeStateCodeStr}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700">GSTIN/UIN:</span>
                    <span className="font-mono font-bold text-slate-950">{consigneeGstinStr}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* 4. Description of Goods Table (Full 9 Columns Perfectly Aligned) */}
            <div className="border-x border-b border-slate-400 overflow-hidden">
              <table className="w-full text-left text-[10px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-900 font-bold border-b border-slate-400 text-[9.5px]">
                    <th className="py-1 px-1.5 w-7 text-center border-r border-slate-300">SI<br/>No</th>
                    <th className="py-1 px-2 border-r border-slate-300">Description of Goods</th>
                    <th className="py-1 px-1.5 w-20 text-center font-mono border-r border-slate-300">HSN/SAC</th>
                    <th className="py-1 px-1.5 w-14 text-center border-r border-slate-300">GST Rate %</th>
                    <th className="py-1 px-1.5 w-12 text-center border-r border-slate-300">Quantity</th>
                    <th className="py-1 px-2 w-20 text-right border-r border-slate-300">Rate</th>
                    <th className="py-1 px-1 w-10 text-center border-r border-slate-300">per</th>
                    <th className="py-1 px-1.5 w-12 text-center border-r border-slate-300">Disc. %</th>
                    <th className="py-1 px-2 w-24 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {invoice.items.map((it: BillingLineItem, idx: number) => {
                    const rate = it.unitPrice || 0;
                    const unitStr = it.unit || 'NOS';
                    const discPct = it.discount || 0;
                    const itemAmount = (it.quantity * rate) - (it.discountAmount || 0);

                    return (
                      <tr key={it.id || idx} className="hover:bg-slate-50/50">
                        <td className="py-1 px-1.5 text-center font-semibold text-slate-600 border-r border-slate-300">
                          {idx + 1}
                        </td>
                        <td className="py-1 px-2 border-r border-slate-300">
                          <span className="font-extrabold text-slate-900 block uppercase leading-tight">
                            {it.productName}
                          </span>
                          {it.description && (
                            <span className="text-[9px] text-slate-600 block mt-0.5 leading-tight break-words">
                              {it.description}
                            </span>
                          )}
                        </td>
                        <td className="py-1 px-1.5 text-center font-mono text-slate-800 border-r border-slate-300">
                          {it.hsnSacCode || '85413090'}
                        </td>
                        <td className="py-1 px-1.5 text-center font-semibold text-slate-700 border-r border-slate-300">
                          {it.taxRate}%
                        </td>
                        <td className="py-1 px-1.5 text-center font-black text-slate-950 border-r border-slate-300">
                          {it.quantity}
                        </td>
                        <td className="py-1 px-2 text-right font-mono font-semibold text-slate-900 border-r border-slate-300">
                          {rate.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="py-1 px-1 text-center font-bold text-slate-700 uppercase border-r border-slate-300">
                          {unitStr}
                        </td>
                        <td className="py-1 px-1.5 text-center text-slate-600 border-r border-slate-300">
                          {discPct > 0 ? `${discPct}%` : '—'}
                        </td>
                        <td className="py-1 px-2 text-right font-mono font-bold text-slate-950">
                          {itemAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </tr>
                    );
                  })}

                  {/* Subtotal / Taxable Row */}
                  <tr className="bg-slate-50/80 font-bold border-t border-slate-300">
                    <td colSpan={3} className="border-r border-slate-300"></td>
                    <td colSpan={5} className="py-1 px-2 text-right text-slate-700 border-r border-slate-300">
                      Taxable Subtotal
                    </td>
                    <td className="py-1 px-2 text-right font-mono font-bold text-slate-950">
                      {invoice.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>

                  {/* Central Tax Row (CGST) */}
                  {!isInterState && (
                    <tr className="text-slate-800">
                      <td className="border-r border-slate-300"></td>
                      <td colSpan={2} className="py-0.75 px-2 font-bold text-slate-700 border-r border-slate-300">
                        CGST OUTPUT
                      </td>
                      <td className="py-0.75 px-1.5 text-center font-semibold text-slate-700 border-r border-slate-300">
                        {(hsnSummary[0]?.centralTaxRate || 2.5)}%
                      </td>
                      <td colSpan={4} className="border-r border-slate-300"></td>
                      <td className="py-0.75 px-2 text-right font-mono font-semibold text-slate-900">
                        {(invoice.taxBreakup?.cgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}

                  {/* State Tax Row (SGST) */}
                  {!isInterState && (
                    <tr className="text-slate-800">
                      <td className="border-r border-slate-300"></td>
                      <td colSpan={2} className="py-0.75 px-2 font-bold text-slate-700 border-r border-slate-300">
                        SGST OUTPUT
                      </td>
                      <td className="py-0.75 px-1.5 text-center font-semibold text-slate-700 border-r border-slate-300">
                        {(hsnSummary[0]?.stateTaxRate || 2.5)}%
                      </td>
                      <td colSpan={4} className="border-r border-slate-300"></td>
                      <td className="py-0.75 px-2 text-right font-mono font-semibold text-slate-900">
                        {(invoice.taxBreakup?.sgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}

                  {/* Inter-State Tax Row (IGST) */}
                  {isInterState && (
                    <tr className="text-slate-800">
                      <td className="border-r border-slate-300"></td>
                      <td colSpan={2} className="py-0.75 px-2 font-bold text-slate-700 border-r border-slate-300">
                        IGST OUTPUT
                      </td>
                      <td className="py-0.75 px-1.5 text-center font-semibold text-slate-700 border-r border-slate-300">
                        {(hsnSummary[0]?.integratedTaxRate || 5)}%
                      </td>
                      <td colSpan={4} className="border-r border-slate-300"></td>
                      <td className="py-0.75 px-2 text-right font-mono font-semibold text-slate-900">
                        {(invoice.taxBreakup?.igst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  )}

                  {/* Round Off Row */}
                  {invoice.roundOff !== 0 && (
                    <tr className="text-slate-700">
                      <td colSpan={3} className="border-r border-slate-300"></td>
                      <td colSpan={5} className="py-0.75 px-2 text-right font-medium border-r border-slate-300">
                        ROUND OFF
                      </td>
                      <td className="py-0.75 px-2 text-right font-mono text-slate-700">
                        {invoice.roundOff > 0 ? `+${invoice.roundOff.toFixed(2)}` : invoice.roundOff.toFixed(2)}
                      </td>
                    </tr>
                  )}

                  {/* Table Grand Total Row */}
                  <tr className="bg-slate-100/90 font-black text-slate-950 border-t-2 border-slate-400">
                    <td className="border-r border-slate-300"></td>
                    <td colSpan={3} className="py-1.5 px-2 text-center uppercase tracking-wider text-[10px] border-r border-slate-300 font-extrabold">
                      Total
                    </td>
                    <td className="py-1.5 px-1.5 text-center font-black text-xs border-r border-slate-300">
                      {totalQuantity}
                    </td>
                    <td colSpan={3} className="border-r border-slate-300"></td>
                    <td className="py-1.5 px-2 text-right font-mono text-xs font-black text-slate-950">
                      ₹ {invoice.grandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 5. Amount Chargeable in Words Box */}
            <div className="border-x border-b border-slate-400 py-1 px-2.5 bg-white flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 text-[10px]">
              <div>
                <span className="text-[9px] uppercase font-bold text-slate-500 block leading-tight">
                  Amount Chargeable (in words)
                </span>
                <p className="font-extrabold text-[10.5px] text-slate-950 tracking-tight leading-tight">
                  {amountInWords}
                </p>
              </div>
              <div className="text-[10px] font-bold text-slate-600 self-end sm:self-auto italic">
                E. & O. E.
              </div>
            </div>

            {/* 6. HSN/SAC Tax Summary Table */}
            <div className="border-x border-b border-slate-400">
              <table className="w-full text-left text-[9.5px] border-collapse">
                <thead>
                  <tr className="bg-slate-100 text-slate-800 font-bold border-b border-slate-300 text-[9px]">
                    <th rowSpan={2} className="py-0.75 px-2 border-r border-slate-300 align-middle">HSN/SAC</th>
                    <th rowSpan={2} className="py-0.75 px-2 text-right border-r border-slate-300 align-middle">Taxable Value</th>
                    {!isInterState ? (
                      <>
                        <th colSpan={2} className="py-0.5 px-1.5 text-center border-r border-slate-300">Central Tax</th>
                        <th colSpan={2} className="py-0.5 px-1.5 text-center border-r border-slate-300">State Tax</th>
                      </>
                    ) : (
                      <th colSpan={2} className="py-0.5 px-1.5 text-center border-r border-slate-300">Integrated Tax</th>
                    )}
                    <th rowSpan={2} className="py-0.75 px-2 text-right align-middle">Total Tax Amount</th>
                  </tr>
                  <tr className="bg-slate-50 text-slate-700 text-[8.5px] font-semibold border-b border-slate-300">
                    {!isInterState ? (
                      <>
                        <th className="py-0.5 px-1 text-center border-r border-slate-300">Rate %</th>
                        <th className="py-0.5 px-1.5 text-right border-r border-slate-300">Amount</th>
                        <th className="py-0.5 px-1 text-center border-r border-slate-300">Rate %</th>
                        <th className="py-0.5 px-1.5 text-right border-r border-slate-300">Amount</th>
                      </>
                    ) : (
                      <>
                        <th className="py-0.5 px-1 text-center border-r border-slate-300">Rate %</th>
                        <th className="py-0.5 px-1.5 text-right border-r border-slate-300">Amount</th>
                      </>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  {hsnSummary.map((grp, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/50">
                      <td className="py-0.75 px-2 font-mono font-semibold text-slate-900 border-r border-slate-300">
                        {grp.hsnCode}
                      </td>
                      <td className="py-0.75 px-2 text-right font-mono font-semibold text-slate-900 border-r border-slate-300">
                        {grp.taxableValue.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                      {!isInterState ? (
                        <>
                          <td className="py-0.75 px-1 text-center text-slate-700 border-r border-slate-300">
                            {grp.centralTaxRate}%
                          </td>
                          <td className="py-0.75 px-1.5 text-right font-mono text-slate-900 border-r border-slate-300">
                            {grp.centralTaxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                          <td className="py-0.75 px-1 text-center text-slate-700 border-r border-slate-300">
                            {grp.stateTaxRate}%
                          </td>
                          <td className="py-0.75 px-1.5 text-right font-mono text-slate-900 border-r border-slate-300">
                            {grp.stateTaxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="py-0.75 px-1 text-center text-slate-700 border-r border-slate-300">
                            {grp.integratedTaxRate}%
                          </td>
                          <td className="py-0.75 px-1.5 text-right font-mono text-slate-900 border-r border-slate-300">
                            {grp.integratedTaxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                          </td>
                        </>
                      )}
                      <td className="py-0.75 px-2 text-right font-mono font-bold text-slate-950">
                        {grp.totalTax.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                      </td>
                    </tr>
                  ))}

                  {/* Total Row */}
                  <tr className="bg-slate-100 font-bold border-t border-slate-300 text-[9.5px]">
                    <td className="py-1 px-2 uppercase text-slate-800 border-r border-slate-300">
                      Total
                    </td>
                    <td className="py-1 px-2 text-right font-mono font-bold text-slate-950 border-r border-slate-300">
                      {invoice.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                    {!isInterState ? (
                      <>
                        <td className="border-r border-slate-300 text-center text-slate-400">—</td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold text-slate-950 border-r border-slate-300">
                          {(invoice.taxBreakup?.cgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                        <td className="border-r border-slate-300 text-center text-slate-400">—</td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold text-slate-950 border-r border-slate-300">
                          {(invoice.taxBreakup?.sgst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </>
                    ) : (
                      <>
                        <td className="border-r border-slate-300 text-center text-slate-400">—</td>
                        <td className="py-1 px-1.5 text-right font-mono font-bold text-slate-950 border-r border-slate-300">
                          {(invoice.taxBreakup?.igst || 0).toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                        </td>
                      </>
                    )}
                    <td className="py-1 px-2 text-right font-mono font-bold text-slate-950">
                      {totalTaxAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* 7. Tax Amount in Words Box */}
            <div className="border-x border-b border-slate-400 py-1 px-2.5 bg-white text-[10px]">
              <span className="text-[9px] uppercase font-bold text-slate-500 block leading-tight">
                Tax Amount (in words)
              </span>
              <p className="font-extrabold text-[10.5px] text-slate-950 tracking-tight leading-tight">
                {taxAmountInWords}
              </p>
            </div>

            {/* 8. Declarations, Statutory, Bank Details & Signature Section (Kept Together on Same Page) */}
            <div className="grid grid-cols-1 md:grid-cols-2 border-x border-b border-slate-400 divide-y md:divide-y-0 md:divide-x divide-slate-400">
              
              {/* Left: Statutory & Declaration */}
              <div className="p-2.5 space-y-1.5 flex flex-col justify-between">
                <div className="space-y-0.5 text-[10px]">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 w-24">GSTIN/UIN:</span>
                    <span className="font-mono font-bold text-slate-950">{invoice.companyGstin || '33AWHPJ4746N1Z6'}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-700 w-24">Company's PAN:</span>
                    <span className="font-mono font-bold text-slate-950">{invoice.companyPan || 'AWHPJ4746N'}</span>
                  </div>
                </div>

                {/* Declaration Statement from Excel */}
                <div className="pt-1 border-t border-slate-200">
                  <span className="font-bold text-slate-900 uppercase text-[9px] block mb-0.5 leading-none">
                    Declaration
                  </span>
                  <p className="text-[9px] text-slate-700 italic leading-tight">
                    We declare that this invoice shows the actual price of the goods described and that all particulars are true and correct.
                  </p>
                </div>
              </div>

              {/* Right: Company's Bank Details & Authorization Signatory */}
              <div className="p-2.5 space-y-2 flex flex-col justify-between">
                {/* Bank Coordinates */}
                <div>
                  <span className="font-bold text-slate-900 uppercase text-[9px] block mb-0.5 leading-none">
                    Company's Bank Details
                  </span>
                  <div className="text-[10px] font-mono space-y-0.5 text-slate-800 leading-tight">
                    <p><span className="font-bold font-sans text-slate-700">Bank Name</span>: {bank.bankName || 'KARUR VYSYA BANK'}</p>
                    <p><span className="font-bold font-sans text-slate-700">A/C No.</span>: {bank.accountNo || '1748010000000750'}</p>
                    <p><span className="font-bold font-sans text-slate-700">Branch & IFS Code</span>: {bank.branchAndIfsc || 'Saravanampatti, Coimbatore & KVBL0001748'}</p>
                  </div>
                </div>

                {/* Signatory Block */}
                <div className="text-right pt-2">
                  <p className="font-black text-[10px] text-slate-950 uppercase leading-none">
                    For VIDEEP SOLAR SYSTEMS
                  </p>
                  <div className="h-6"></div>
                  <p className="text-[9.5px] font-bold text-slate-800 border-t border-slate-400 pt-0.5 inline-block min-w-[130px] text-center leading-none">
                    Authorised Signatory
                  </p>
                </div>
              </div>
            </div>

            {/* 9. Bottom Computer Generated Note */}
            <div className="text-center pt-1 text-[8.5px] text-slate-500 font-medium leading-none">
              This is a Computer Generated Invoice
            </div>
          </div>
        </div>

      </div>

      {/* Generate E-Way Bill Modal */}
      {isGenEwbModalOpen && invoice && (
        <GenerateEWayBillModal
          isOpen={isGenEwbModalOpen}
          onClose={() => setIsGenEwbModalOpen(false)}
          invoice={invoice}
          onSuccess={(record) => {
            setEwbRecord(record);
            setInvoice(prev => prev ? {
              ...prev,
              ewayBillNumber: record.ewayBillNumber,
              ewayBillDate: record.ewayBillDate,
              ewayBillValidUntil: record.validUntil,
              ewayBillStatus: record.status,
              ewayBillId: record.id,
            } : null);
            setIsGenEwbModalOpen(false);
            setIsEwbCertModalOpen(true);
          }}
        />
      )}

      {/* Official Form GST EWB-01 Certificate Modal */}
      {isEwbCertModalOpen && invoice && (
        <EWayBillCertificateModal
          isOpen={isEwbCertModalOpen}
          onClose={() => setIsEwbCertModalOpen(false)}
          record={ewbRecord || {
            id: invoice.ewayBillId || 'ewb_inv_' + invoice.id,
            organizationId: invoice.organizationId || 'org_videep_default',
            ewayBillNumber: invoice.ewayBillNumber || '332610000000',
            ewayBillDate: invoice.ewayBillDate || invoice.invoiceDate,
            validUntil: invoice.ewayBillValidUntil || invoice.invoiceDate,
            status: (invoice.ewayBillStatus as any) || 'ACTIVE',
            docType: 'INV',
            docNumber: invoice.invoiceNumber,
            docDate: invoice.invoiceDate,
            invoiceId: invoice.id,
            invoiceNumber: invoice.invoiceNumber,
            fromGstin: VIDEEP_COMPANY_PROFILE.gstin,
            fromTradeName: VIDEEP_COMPANY_PROFILE.legalName,
            fromAddress1: VIDEEP_COMPANY_PROFILE.addressLine1,
            fromPlace: VIDEEP_COMPANY_PROFILE.city,
            fromPincode: VIDEEP_COMPANY_PROFILE.pincode,
            fromStateCode: VIDEEP_COMPANY_PROFILE.stateCode,
            toGstin: invoice.consigneeGstin || invoice.customerGstin || 'URP',
            toTradeName: invoice.consigneeName || invoice.customerName || 'Customer',
            toAddress1: consigneeAddressStr,
            toPlace: invoice.destination || 'Coimbatore',
            toPincode: '641035',
            toStateCode: invoice.consigneeStateCode || '33',
            totalTaxableAmount: invoice.taxableAmount || (invoice.grandTotal - (invoice.tax || 0)),
            cgstAmount: invoice.taxBreakup?.cgst || ((invoice.tax || 0) / 2),
            sgstAmount: invoice.taxBreakup?.sgst || ((invoice.tax || 0) / 2),
            igstAmount: invoice.taxBreakup?.igst || 0,
            cessAmount: 0,
            totalInvoiceValue: invoice.grandTotal,
            transMode: '1',
            transDistanceKm: 35,
            vehicleNumber: invoice.despatchedThrough || 'TN38AB1234',
            vehicleType: 'R',
            items: invoice.items.map((it, idx) => ({
              itemNo: idx + 1,
              productName: it.productName,
              hsnCode: it.hsnSacCode || '85414300',
              quantity: it.quantity,
              qtyUnit: it.unit || 'Nos',
              taxableAmount: it.taxableAmount || (it.quantity * it.unitPrice),
              cgstRate: it.taxRate ? it.taxRate / 2 : 6,
              sgstRate: it.taxRate ? it.taxRate / 2 : 6,
              igstRate: 0,
            })),
            createdAt: invoice.createdAt || new Date().toISOString(),
            updatedAt: invoice.updatedAt || new Date().toISOString(),
            createdBy: invoice.createdBy || 'system',
          }}
          onStatusUpdate={(updated) => {
            setEwbRecord(updated);
            setInvoice(prev => prev ? {
              ...prev,
              ewayBillStatus: updated.status,
            } : null);
          }}
        />
      )}
    </div>
  );
};
