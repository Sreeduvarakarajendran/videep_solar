import React from 'react';
import { X, Printer, Truck } from 'lucide-react';
import { Dispatch } from '@/types';
import logoImg from '@/assets/logo.png';

interface DeliveryChallanModalProps {
  isOpen: boolean;
  onClose: () => void;
  dispatch: Dispatch | null;
}

export const DeliveryChallanModal: React.FC<DeliveryChallanModalProps> = ({
  isOpen,
  onClose,
  dispatch,
}) => {
  if (!isOpen || !dispatch) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto print:p-0 print:bg-white">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full p-6 text-foreground space-y-6 print:border-none print:shadow-none print:max-w-none print:w-full print:bg-white print:text-black">
        {/* Controls - Hidden during print */}
        <div className="flex items-center justify-between border-b border-border pb-3 print:hidden">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-solar-500" />
            <h2 className="text-base font-bold text-white">Delivery Challan / Dispatch Note</h2>
            <span className="font-mono text-xs text-solar-400 bg-solar-500/10 px-2 py-0.5 rounded border border-solar-500/20">
              {dispatch.dispatchNumber}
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

        {/* Printable Delivery Challan Document */}
        <div className="p-8 bg-white text-slate-950 rounded-lg shadow-sm border border-slate-200 print:border-none print:p-0 print:shadow-none space-y-6">
          {/* Header */}
          <div className="flex justify-between items-start border-b-2 border-amber-500 pb-5">
            <div className="flex items-center gap-3">
              <img src={logoImg} alt="Videep Solar" className="h-14 w-auto object-contain" />
              <div>
                <h1 className="text-lg font-extrabold text-slate-900 tracking-tight">
                  VIDEEP SOLAR SYSTEMS PRIVATE LIMITED
                </h1>
                <p className="text-[11px] text-slate-600">
                  Solar Power Plants • Rooftop EPC • Inverters & Energy Solutions
                </p>
                <p className="text-[10px] text-slate-500 mt-0.5">
                  Regd. Office: 402, Titanium City Centre, Prahlad Nagar, Ahmedabad - 380015
                </p>
                <p className="text-[10px] font-mono font-semibold text-slate-700">
                  GSTIN: 24AAACV1234A1Z7 • PAN: AAACV1234A
                </p>
              </div>
            </div>

            <div className="text-right">
              <span className="inline-block px-3 py-1 bg-amber-500 text-slate-950 font-black text-xs uppercase tracking-wider rounded">
                DELIVERY CHALLAN
              </span>
              <p className="text-xs font-mono font-bold text-slate-900 mt-2">
                No: {dispatch.dispatchNumber}
              </p>
              <p className="text-[11px] text-slate-600">
                Date: {dispatch.dispatchDate}
              </p>
              <p className="text-[11px] text-slate-600 font-mono">
                Order Ref: {dispatch.salesOrderNumber}
              </p>
            </div>
          </div>

          {/* Consignee & Transport Meta */}
          <div className="grid grid-cols-2 gap-6 text-xs">
            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block border-b border-slate-200 pb-1">
                CONSIGNEE / SHIP TO
              </span>
              <p className="font-bold text-slate-900">{dispatch.customerName}</p>
              <p className="text-slate-600">
                {typeof dispatch.customerAddress === 'string'
                  ? dispatch.customerAddress
                  : (dispatch.customerAddress ? `${dispatch.customerAddress.street}, ${dispatch.customerAddress.city}, ${dispatch.customerAddress.state}` : 'Project Installation Site')}
              </p>
              {dispatch.customerPhone && (
                <p className="text-slate-600">Phone: {dispatch.customerPhone}</p>
              )}
            </div>

            <div className="p-3 bg-slate-50 rounded border border-slate-200 space-y-1">
              <span className="font-bold text-slate-900 uppercase tracking-wider text-[10px] block border-b border-slate-200 pb-1">
                DISPATCH & TRANSPORT DETAILS
              </span>
              <p><strong className="text-slate-700">Origin Depot:</strong> {dispatch.locationName}</p>
              <p><strong className="text-slate-700">Transporter:</strong> {dispatch.transportDetails?.transporterName || 'Dedicated Vehicle'}</p>
              <p><strong className="text-slate-700">Vehicle No:</strong> <span className="font-mono font-bold">{dispatch.transportDetails?.vehicleNumber}</span></p>
              {dispatch.transportDetails?.driverName && (
                <p><strong className="text-slate-700">Driver:</strong> {dispatch.transportDetails.driverName} ({dispatch.transportDetails.driverPhone || 'N/A'})</p>
              )}
              {dispatch.trackingNumber && (
                <p><strong className="text-slate-700">E-Way Bill:</strong> <span className="font-mono">{dispatch.trackingNumber}</span></p>
              )}
            </div>
          </div>

          {/* Items Table */}
          <div className="border border-slate-200 rounded overflow-hidden">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-100 text-slate-700 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-2 px-3 w-12 text-center">#</th>
                  <th className="py-2 px-3">Item Description / Solar Hardware</th>
                  <th className="py-2 px-3 font-mono">SKU</th>
                  <th className="py-2 px-3 text-center">Ordered</th>
                  <th className="py-2 px-3 text-center font-bold">Dispatched Qty</th>
                  <th className="py-2 px-3 text-center">Pending Qty</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dispatch.items.map((it, idx) => (
                  <tr key={it.productId || idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-center text-slate-500">{idx + 1}</td>
                    <td className="py-2 px-3 font-semibold text-slate-900">
                      {it.productName}
                      {it.scannedSerials && it.scannedSerials.length > 0 && (
                        <div className="text-[10px] text-slate-500 font-mono mt-0.5">
                          Serials: {it.scannedSerials.join(', ')}
                        </div>
                      )}
                    </td>
                    <td className="py-2 px-3 font-mono text-slate-600">{it.sku || 'N/A'}</td>
                    <td className="py-2 px-3 text-center text-slate-600">{it.orderedQuantity}</td>
                    <td className="py-2 px-3 text-center font-bold text-slate-900 bg-amber-50">
                      {it.dispatchQuantity}
                    </td>
                    <td className="py-2 px-3 text-center text-slate-500">{it.pendingQuantity}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot className="bg-slate-100 border-t border-slate-200 font-bold">
                <tr>
                  <td colSpan={4} className="py-2 px-3 text-right text-slate-700">
                    Total Dispatched Units:
                  </td>
                  <td className="py-2 px-3 text-center text-slate-900 font-extrabold text-sm">
                    {dispatch.totalQuantity}
                  </td>
                  <td className="py-2 px-3 text-center text-slate-500">
                    {dispatch.pendingQuantity}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>

          {dispatch.remarks && (
            <div className="text-xs text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-200">
              <strong>Consignment Remarks:</strong> {dispatch.remarks}
            </div>
          )}

          {/* Declarations & Signatures */}
          <div className="pt-6 border-t border-slate-200 grid grid-cols-3 gap-6 text-xs text-center">
            <div className="space-y-10">
              <p className="font-semibold text-slate-700">Dispatched By</p>
              <div className="border-t border-slate-300 pt-1 text-[11px] text-slate-500">
                {dispatch.createdByName || 'Warehouse Dispatch Officer'}
              </div>
            </div>

            <div className="space-y-10">
              <p className="font-semibold text-slate-700">Driver / Transporter Signature</p>
              <div className="border-t border-slate-300 pt-1 text-[11px] text-slate-500">
                Vehicle Received in Good Condition
              </div>
            </div>

            <div className="space-y-10">
              <p className="font-semibold text-slate-700">Received By (Customer / Site Rep)</p>
              <div className="border-t border-slate-300 pt-1 text-[11px] text-slate-500">
                Seal & Signature with Date
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
