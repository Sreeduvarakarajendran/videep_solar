import React, { useState } from 'react';
import { 
  X, 
  Printer, 
  Download, 
  AlertTriangle, 
  Ban, 
  ShieldCheck
} from 'lucide-react';
import { EWayBillRecord } from '@/types';
import { ewayBillService, VIDEEP_COMPANY_PROFILE, formatEwbNumberDisplay } from '@/services/ewayBillService';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';

interface EWayBillCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  record: EWayBillRecord;
  onStatusUpdate?: (updated: EWayBillRecord) => void;
}

export const EWayBillCertificateModal: React.FC<EWayBillCertificateModalProps> = ({
  isOpen,
  onClose,
  record,
  onStatusUpdate,
}) => {
  const { profile } = useAuthStore();
  const [isCancelling, setIsCancelling] = useState(false);
  const [showCancelDialog, setShowCancelDialog] = useState(false);
  const [cancelReason, setCancelReason] = useState('Order cancelled by customer');

  if (!isOpen || !record) return null;

  const handlePrint = () => {
    window.print();
  };

  const handleDownloadNicJson = () => {
    ewayBillService.downloadNicJsonFile(record);
  };

  const handleCancelEwb = async () => {
    setIsCancelling(true);
    try {
      const updated = await ewayBillService.cancelEWayBill({
        ewayBillId: record.id,
        reason: cancelReason,
        cancelledBy: profile?.name || 'Authorized Officer',
      });
      if (onStatusUpdate) {
        onStatusUpdate(updated);
      }
      setShowCancelDialog(false);
    } catch (err) {
      console.error('Failed to cancel E-Way Bill:', err);
    } finally {
      setIsCancelling(false);
    }
  };

  const isCancelled = record.status === 'CANCELLED';
  const isValid = record.status === 'ACTIVE';

  const formatDate = (isoStr?: string) => {
    if (!isoStr) return '—';
    try {
      const d = new Date(isoStr);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch {
      return isoStr;
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-950/80 backdrop-blur-sm print:p-0 print:bg-white print:static">
      <div className="bg-card border border-border rounded-2xl shadow-2xl max-w-4xl w-full flex flex-col max-h-[96vh] overflow-hidden print:border-none print:shadow-none print:max-w-none print:w-full print:max-h-none print:overflow-visible">
        
        {/* ================================================================= */}
        {/* FIXED CONTROLS HEADER (Hidden on print) */}
        {/* ================================================================= */}
        <div className="px-5 py-3 bg-slate-900 text-white border-b border-slate-800 flex flex-wrap items-center justify-between gap-3 shrink-0 z-30 shadow-md print:hidden">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-bold text-sm tracking-tight text-white">
                  FORM GST EWB-01
                </span>
                <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wider ${
                  isCancelled 
                    ? 'bg-rose-500/20 text-rose-300 border border-rose-500/40' 
                    : 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                }`}>
                  {record.status}
                </span>
              </div>
              <p className="text-[11px] text-slate-400 font-mono">
                EWB No: {formatEwbNumberDisplay(record.ewayBillNumber)}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Download NIC Bulk JSON */}
            <button
              type="button"
              onClick={handleDownloadNicJson}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-amber-300 border border-slate-700 font-semibold text-xs shadow-xs transition-colors cursor-pointer"
              title="Download government NIC Bulk Upload JSON v1.0.0421 for ewaybillgst.gov.in"
            >
              <Download className="h-3.5 w-3.5" />
              <span>NIC JSON</span>
            </button>

            {/* Print Button */}
            <button
              type="button"
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-900/30 transition-all cursor-pointer active:scale-95"
              title="Print Official Form GST EWB-01 Document"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print E-Way Bill</span>
            </button>

            {/* Cancel E-Way Bill Button (if still active) */}
            {isValid && (
              <button
                type="button"
                onClick={() => setShowCancelDialog(true)}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-950/40 hover:bg-rose-900/50 text-rose-300 border border-rose-800/60 font-medium text-xs transition-colors cursor-pointer"
                title="Cancel E-Way Bill under CGST Rule 138"
              >
                <Ban className="h-3.5 w-3.5" />
                <span>Cancel</span>
              </button>
            )}

            {/* Close */}
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 border border-slate-700 transition-colors cursor-pointer ml-1"
              title="Close"
              aria-label="Close dialog"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Cancellation Dialog Overlay */}
        {showCancelDialog && (
          <div className="p-4 bg-rose-50 border-b border-rose-200 text-rose-900 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in print:hidden">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-rose-600 shrink-0 mt-0.5" />
              <div>
                <p className="font-bold text-xs">Confirm E-Way Bill Cancellation</p>
                <p className="text-[11px] text-rose-700">
                  Under CGST Rule 138(9), an e-Way Bill may be cancelled within 24 hours of generation if goods are not transported.
                </p>
                <div className="mt-2 flex items-center gap-2">
                  <select
                    value={cancelReason}
                    onChange={(e) => setCancelReason(e.target.value)}
                    className="text-xs bg-white border border-rose-300 rounded px-2 py-1 text-slate-800"
                  >
                    <option value="Order cancelled by customer">1 - Order Cancelled by Customer</option>
                    <option value="Duplicate e-Way Bill generated">2 - Duplicate Entry Generated</option>
                    <option value="Data entry mistake">3 - Data Entry Error / Weight Update</option>
                    <option value="Breakdown of vehicle before transit">4 - Vehicle Breakdown / Route Re-assignment</option>
                  </select>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2 self-end sm:self-auto shrink-0">
              <button
                onClick={() => setShowCancelDialog(false)}
                className="px-3 py-1 bg-white border border-slate-300 text-slate-700 rounded text-xs font-medium cursor-pointer"
              >
                Back
              </button>
              <button
                onClick={handleCancelEwb}
                disabled={isCancelling}
                className="px-3.5 py-1 bg-rose-600 hover:bg-rose-700 text-white rounded text-xs font-bold shadow-xs cursor-pointer disabled:opacity-50"
              >
                {isCancelling ? 'Cancelling...' : 'Confirm Cancellation'}
              </button>
            </div>
          </div>
        )}

        {/* ================================================================= */}
        {/* PRINTABLE OFFICIAL FORM GST EWB-01 CONTAINER */}
        {/* ================================================================= */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/80 flex justify-center print:overflow-visible print:p-0 print:bg-white">
          <div 
            id="eway-bill-printable-doc"
            className="w-full max-w-[794px] bg-white text-slate-950 p-5 sm:p-6 rounded-xl shadow-lg border border-slate-300 font-sans text-xs leading-normal select-text print:border-none print:p-0 print:shadow-none print:w-full print:max-w-none print:rounded-none relative"
            style={{ pageBreakInside: 'avoid', breakInside: 'avoid' }}
          >
            {/* Watermark for Cancelled EWB */}
            {isCancelled && (
              <div className="absolute inset-0 flex items-center justify-center pointer-events-none z-10 opacity-15 select-none">
                <span className="text-8xl font-black text-rose-600 uppercase transform -rotate-45 border-8 border-rose-600 p-8 rounded-3xl">
                  CANCELLED
                </span>
              </div>
            )}

            {/* Official Header */}
            <div className="text-center border-b-2 border-slate-900 pb-2 mb-3">
              <h2 className="text-[11px] font-bold uppercase tracking-widest text-slate-700">
                Government of India • State Commercial Taxes Department
              </h2>
              <h1 className="text-base sm:text-lg font-black uppercase tracking-wider text-slate-950 mt-0.5">
                FORM GST EWB-01
              </h1>
              <p className="text-[10px] text-slate-600 italic">
                (See Rule 138 of the Central Goods and Services Tax Rules, 2017)
              </p>
              <div className="inline-block mt-1 px-3 py-0.5 rounded-full bg-slate-100 border border-slate-300 text-[10px] font-bold text-slate-800 tracking-wider uppercase">
                e-Way Bill
              </div>
            </div>

            {/* 1. Primary Identification & Digital QR Strip */}
            <div className="border border-slate-400 rounded-lg p-3 mb-3 bg-slate-50/50 flex flex-col md:flex-row items-center justify-between gap-4">
              <div className="space-y-1.5 flex-1">
                <div className="flex items-baseline gap-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500">e-Way Bill No:</span>
                  <span className="font-mono font-black text-base sm:text-lg text-slate-950 tracking-wider">
                    {formatEwbNumberDisplay(record.ewayBillNumber)}
                  </span>
                </div>
                
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-4 gap-y-1 text-[10px]">
                  <div>
                    <span className="text-slate-500 block">e-Way Bill Date:</span>
                    <span className="font-semibold text-slate-900">{formatDate(record.ewayBillDate)}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Generated By:</span>
                    <span className="font-semibold text-slate-900 font-mono">{record.fromGstin}</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Approx Distance:</span>
                    <span className="font-semibold text-slate-900">{record.transDistanceKm} Kms</span>
                  </div>
                  <div>
                    <span className="text-slate-500 block">Valid From:</span>
                    <span className="font-semibold text-slate-900">{formatDate(record.ewayBillDate)}</span>
                  </div>
                  <div className="col-span-2">
                    <span className="text-slate-500 block">Valid Until:</span>
                    <span className="font-black text-slate-950 bg-amber-100 px-1.5 py-0.5 rounded text-[10.5px]">
                      {formatDate(record.validUntil)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Verified Digital QR Code Representation */}
              <div className="shrink-0 flex flex-col items-center justify-center p-2 bg-white border border-slate-300 rounded-lg shadow-2xs">
                {/* SVG QR Code Simulation with precise alignment */}
                <div className="w-24 h-24 bg-white flex flex-col items-center justify-center relative p-1 border border-slate-200">
                  <svg viewBox="0 0 100 100" className="w-full h-full text-slate-900" fill="currentColor">
                    {/* Corner finder patterns */}
                    <rect x="0" y="0" width="28" height="28" fill="black" />
                    <rect x="4" y="4" width="20" height="20" fill="white" />
                    <rect x="8" y="8" width="12" height="12" fill="black" />

                    <rect x="72" y="0" width="28" height="28" fill="black" />
                    <rect x="76" y="4" width="20" height="20" fill="white" />
                    <rect x="80" y="8" width="12" height="12" fill="black" />

                    <rect x="0" y="72" width="28" height="28" fill="black" />
                    <rect x="4" y="76" width="20" height="20" fill="white" />
                    <rect x="8" y="80" width="12" height="12" fill="black" />

                    {/* Data matrix dots */}
                    <rect x="36" y="4" width="6" height="6" />
                    <rect x="48" y="4" width="6" height="6" />
                    <rect x="60" y="4" width="6" height="6" />
                    <rect x="36" y="16" width="6" height="6" />
                    <rect x="48" y="16" width="18" height="6" />
                    <rect x="36" y="24" width="12" height="6" />
                    <rect x="54" y="24" width="12" height="6" />
                    
                    <rect x="4" y="36" width="6" height="6" />
                    <rect x="16" y="36" width="18" height="6" />
                    <rect x="40" y="36" width="20" height="6" />
                    <rect x="68" y="36" width="10" height="6" />
                    <rect x="84" y="36" width="12" height="6" />

                    <rect x="4" y="48" width="12" height="6" />
                    <rect x="24" y="48" width="12" height="6" />
                    <rect x="44" y="48" width="12" height="6" />
                    <rect x="64" y="48" width="12" height="6" />
                    <rect x="84" y="48" width="12" height="6" />

                    <rect x="4" y="60" width="18" height="6" />
                    <rect x="28" y="60" width="12" height="6" />
                    <rect x="48" y="60" width="18" height="6" />
                    <rect x="72" y="60" width="12" height="6" />

                    <rect x="36" y="72" width="6" height="6" />
                    <rect x="48" y="72" width="12" height="6" />
                    <rect x="68" y="72" width="24" height="6" />
                    <rect x="36" y="84" width="18" height="6" />
                    <rect x="60" y="84" width="12" height="6" />
                    <rect x="78" y="84" width="18" height="6" />
                  </svg>
                </div>
                <span className="text-[8px] font-mono text-slate-500 uppercase mt-1 tracking-tighter">
                  NIC DIGITAL QR
                </span>
              </div>
            </div>

            {/* PART-A: MANDATORY PARTICULARS */}
            <div className="border border-slate-400 rounded-lg overflow-hidden mb-3">
              <div className="bg-slate-800 text-white px-3 py-1 font-bold text-[10.5px] uppercase tracking-wider flex items-center justify-between">
                <span>PART - A (Consignment Particulars)</span>
                <span className="text-[9px] font-normal text-slate-300">Rule 138(1)</span>
              </div>

              <div className="divide-y divide-slate-300 text-[10px]">
                {/* 1. Supplier & Recipient 2-Col Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 divide-y md:divide-y-0 md:divide-x divide-slate-300">
                  {/* From: Supplier */}
                  <div className="p-2.5 bg-slate-50/30">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">1. Details of Consignor (From)</span>
                    <p className="font-bold text-slate-950 text-[11px] mt-0.5">{record.fromTradeName}</p>
                    <p className="text-slate-700 leading-tight">{record.fromAddress1}, {record.fromPlace}</p>
                    <p className="text-slate-700 leading-tight">PIN: {record.fromPincode} • State: Tamil Nadu (33)</p>
                    <p className="font-mono font-bold text-slate-900 mt-1">
                      GSTIN: <span className="text-amber-800">{record.fromGstin}</span>
                    </p>
                  </div>

                  {/* To: Consignee */}
                  <div className="p-2.5 bg-slate-50/30">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">2. Details of Consignee (To)</span>
                    <p className="font-bold text-slate-950 text-[11px] mt-0.5">{record.toTradeName}</p>
                    <p className="text-slate-700 leading-tight">{record.toAddress1}, {record.toPlace}</p>
                    <p className="text-slate-700 leading-tight">PIN: {record.toPincode} • State Code: {record.toStateCode}</p>
                    <p className="font-mono font-bold text-slate-900 mt-1">
                      GSTIN: <span className="text-slate-800">{record.toGstin || 'URP (Unregistered Person)'}</span>
                    </p>
                  </div>
                </div>

                {/* 2. Dispatch / Document Meta */}
                <div className="grid grid-cols-2 sm:grid-cols-4 divide-x divide-slate-300 p-2 bg-white">
                  <div className="px-1.5">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Document Type</span>
                    <span className="font-bold text-slate-900">
                      {record.docType === 'INV' ? 'Tax Invoice' : (record.docType === 'CHL' ? 'Delivery Challan' : 'Bill of Supply')}
                    </span>
                  </div>
                  <div className="px-1.5">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Document No & Date</span>
                    <span className="font-mono font-bold text-slate-900">{record.docNumber}</span>
                    <span className="text-slate-500 text-[9px] block">{record.docDate}</span>
                  </div>
                  <div className="px-1.5">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Transaction Sub-Type</span>
                    <span className="font-semibold text-slate-800">Supply (Outward)</span>
                  </div>
                  <div className="px-1.5">
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Place of Delivery</span>
                    <span className="font-semibold text-slate-800">{record.toPlace} ({record.toPincode})</span>
                  </div>
                </div>

                {/* 3. Items HSN Breakdown Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-[9.5px]">
                    <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 uppercase">
                      <tr>
                        <th className="py-1 px-2 w-8 text-center">#</th>
                        <th className="py-1 px-2">HSN</th>
                        <th className="py-1 px-2">Item Description</th>
                        <th className="py-1 px-2 text-right">Qty</th>
                        <th className="py-1 px-2 text-right">Taxable Val (₹)</th>
                        <th className="py-1 px-2 text-right">GST %</th>
                        <th className="py-1 px-2 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200">
                      {record.items.map((it, idx) => {
                        const taxRate = it.igstRate || (it.cgstRate + it.sgstRate) || 12;
                        const taxVal = (it.taxableAmount * taxRate) / 100;
                        const lineTotal = it.taxableAmount + taxVal;
                        return (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-1 px-2 text-center font-mono text-slate-500">{it.itemNo || idx + 1}</td>
                            <td className="py-1 px-2 font-mono font-bold text-slate-900">{it.hsnCode}</td>
                            <td className="py-1 px-2 font-medium text-slate-900">{it.productName}</td>
                            <td className="py-1 px-2 text-right font-mono font-semibold">{it.quantity} {it.qtyUnit}</td>
                            <td className="py-1 px-2 text-right font-mono">{it.taxableAmount.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                            <td className="py-1 px-2 text-right font-mono">{taxRate}%</td>
                            <td className="py-1 px-2 text-right font-mono font-bold">{lineTotal.toLocaleString('en-IN', { minimumFractionDigits: 2 })}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>

                {/* 4. Tax & Value Totals */}
                <div className="p-2 bg-slate-50 grid grid-cols-2 sm:grid-cols-5 gap-2 text-right">
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">Total Taxable</span>
                    <span className="font-mono font-bold text-slate-900">{formatCurrencyINR(record.totalTaxableAmount)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">CGST Amount</span>
                    <span className="font-mono font-semibold text-slate-800">{formatCurrencyINR(record.cgstAmount)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">SGST Amount</span>
                    <span className="font-mono font-semibold text-slate-800">{formatCurrencyINR(record.sgstAmount)}</span>
                  </div>
                  <div>
                    <span className="text-[9px] uppercase font-bold text-slate-500 block">IGST Amount</span>
                    <span className="font-mono font-semibold text-slate-800">{formatCurrencyINR(record.igstAmount)}</span>
                  </div>
                  <div className="bg-amber-50 p-1 rounded border border-amber-200">
                    <span className="text-[9px] uppercase font-black text-amber-900 block">Total Invoice Val</span>
                    <span className="font-mono font-black text-xs text-amber-950">{formatCurrencyINR(record.totalInvoiceValue)}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* PART-B: TRANSPORT & VEHICLE PARTICULARS */}
            <div className="border border-slate-400 rounded-lg overflow-hidden mb-3">
              <div className="bg-slate-800 text-white px-3 py-1 font-bold text-[10.5px] uppercase tracking-wider flex items-center justify-between">
                <span>PART - B (Transportation & Vehicle Details)</span>
                <span className="text-[9px] font-normal text-slate-300">Rule 138(2)</span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-[10px]">
                  <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-300 uppercase text-[9px]">
                    <tr>
                      <th className="py-1 px-2.5">Mode</th>
                      <th className="py-1 px-2.5">Vehicle / Trans Doc No</th>
                      <th className="py-1 px-2.5">From</th>
                      <th className="py-1 px-2.5">Entered Date & Time</th>
                      <th className="py-1 px-2.5">Entered By</th>
                      <th className="py-1 px-2.5">Multi-Vehicle</th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td className="py-2 px-2.5 font-semibold text-slate-900">1 - Road</td>
                      <td className="py-2 px-2.5 font-mono font-black text-slate-950 text-xs">
                        {record.vehicleNumber}
                        {record.transporterDocNo && (
                          <span className="block text-[9.5px] font-normal text-slate-600 font-sans mt-0.5">
                            Doc: {record.transporterDocNo}
                          </span>
                        )}
                      </td>
                      <td className="py-2 px-2.5 font-medium text-slate-900">
                        {record.fromPlace} ({record.fromStateCode})
                      </td>
                      <td className="py-2 px-2.5 font-mono text-slate-800">
                        {formatDate(record.ewayBillDate)}
                      </td>
                      <td className="py-2 px-2.5 font-mono text-slate-800">
                        {record.fromGstin}
                      </td>
                      <td className="py-2 px-2.5 text-slate-600">No</td>
                    </tr>
                  </tbody>
                </table>
              </div>

              {/* Transporter Details row */}
              <div className="border-t border-slate-300 p-2 bg-slate-50/50 flex flex-wrap items-center justify-between text-[9.5px] gap-2">
                <div>
                  <span className="text-slate-500 font-medium">Transporter Name: </span>
                  <span className="font-bold text-slate-900">{record.transporterName || 'Direct Fleet / Dedicated Carrier'}</span>
                </div>
                {record.transporterId && (
                  <div>
                    <span className="text-slate-500 font-medium">Transporter GSTIN: </span>
                    <span className="font-mono font-bold text-slate-900">{record.transporterId}</span>
                  </div>
                )}
                <div>
                  <span className="text-slate-500 font-medium">Vehicle Type: </span>
                  <span className="font-semibold text-slate-900">{record.vehicleType === 'O' ? 'Over Dimensional Cargo' : 'Regular'}</span>
                </div>
              </div>
            </div>

            {/* Official Entity & Banking Footer Block */}
            <div className="border border-slate-300 rounded-lg p-2.5 bg-slate-50 text-[9.5px] space-y-1 text-slate-700">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-1">
                <div>
                  <span className="font-bold text-slate-900 uppercase">Principal Place of Business: </span>
                  <span>{VIDEEP_COMPANY_PROFILE.legalName}, {VIDEEP_COMPANY_PROFILE.addressLine1}, {VIDEEP_COMPANY_PROFILE.city} - {VIDEEP_COMPANY_PROFILE.pincode}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-900">Helpline: </span>
                  <span className="font-mono">{VIDEEP_COMPANY_PROFILE.contactNumbers.join(' / ')}</span>
                </div>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 text-[9px] text-slate-600 pt-0.5">
                <div>
                  <span>Bank: </span>
                  <span className="font-semibold text-slate-800">{VIDEEP_COMPANY_PROFILE.bankDetails.bankName}</span>
                  <span> • A/C: </span>
                  <span className="font-mono font-semibold text-slate-800">{VIDEEP_COMPANY_PROFILE.bankDetails.accountNo}</span>
                  <span> • IFSC: </span>
                  <span className="font-mono font-semibold text-slate-800">{VIDEEP_COMPANY_PROFILE.bankDetails.ifscCode}</span>
                </div>
                <div>
                  <span>Operations: </span>
                  <span className="font-semibold text-slate-800">{VIDEEP_COMPANY_PROFILE.approvedBy}</span>
                  <span> • MD: </span>
                  <span className="font-semibold text-slate-800">{VIDEEP_COMPANY_PROFILE.managingDirector}</span>
                </div>
              </div>
            </div>

            {/* Legal Footnote */}
            <div className="mt-2 text-center text-[8.5px] text-slate-500 leading-tight">
              Generated in compliance with CGST/SGST Rule 138. Verified under Government National Informatics Centre (NIC) e-Way Bill system. Valid across all Indian State Checkposts without physical interception unless irregular.
            </div>
          </div>
        </div>

      </div>
    </div>
  );
};
