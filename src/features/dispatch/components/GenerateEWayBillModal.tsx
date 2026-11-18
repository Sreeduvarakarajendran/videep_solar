import React, { useState } from 'react';
import { X, Truck, ShieldCheck, AlertCircle, CheckCircle2, Loader2 } from 'lucide-react';
import { Dispatch, Invoice } from '@/types';
import { ewayBillService, VIDEEP_COMPANY_PROFILE, EWayBillRecord } from '@/services/ewayBillService';
import { useAuthStore } from '@/stores/useAuthStore';

interface GenerateEWayBillModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (record: EWayBillRecord) => void;
  dispatch?: Dispatch | null;
  invoice?: Invoice | null;
}

export const GenerateEWayBillModal: React.FC<GenerateEWayBillModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  dispatch,
  invoice,
}) => {
  const { user, profile } = useAuthStore();
  const [vehicleNumber, setVehicleNumber] = useState(
    dispatch?.transportDetails?.vehicleNumber || dispatch?.vehicleNumber || ''
  );
  const [transporterName, setTransporterName] = useState(
    dispatch?.transportDetails?.transporterName || dispatch?.transporterName || 'Videep Direct Logistics'
  );
  const [transporterId, setTransporterId] = useState('');
  const [transDistanceKm, setTransDistanceKm] = useState('35');
  const [transDocNo, setTransDocNo] = useState(
    dispatch?.transportDetails?.lrNumber || `LR-${Date.now().toString().slice(-6)}`
  );

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen || (!dispatch && !invoice)) return null;

  const docNumber = dispatch?.dispatchNumber || invoice?.invoiceNumber || 'DOC-001';
  const customerName = dispatch?.customerName || invoice?.customerName || 'Customer';
  const customerAddress = typeof dispatch?.customerAddress === 'string'
    ? dispatch.customerAddress
    : (typeof invoice?.consigneeAddress === 'string'
        ? invoice.consigneeAddress
        : 'Coimbatore, Tamil Nadu');

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanVeh = vehicleNumber.trim().replace(/[^a-zA-Z0-9]/g, '');
    if (!cleanVeh || cleanVeh.length < 6) {
      setError('Please enter a valid vehicle registration number (e.g. TN38AB1234)');
      return;
    }

    const dist = parseInt(transDistanceKm, 10);
    if (isNaN(dist) || dist <= 0) {
      setError('Please enter a valid transport distance in kilometers');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const currentUser = {
        uid: user?.uid || profile?.uid || 'usr_admin',
        name: profile?.displayName || profile?.name || 'Videep Operations',
      };

      let record: EWayBillRecord;
      if (dispatch) {
        record = await ewayBillService.generateEWayBillForDispatch({
          dispatch,
          vehicleNumber: cleanVeh,
          transporterName: transporterName.trim(),
          transporterId: transporterId.trim(),
          transDistanceKm: dist,
          transDocNo: transDocNo.trim(),
          currentUser,
        });
      } else if (invoice) {
        record = await ewayBillService.generateEWayBillForInvoice({
          invoice,
          vehicleNumber: cleanVeh,
          transporterName: transporterName.trim(),
          transporterId: transporterId.trim(),
          transDistanceKm: dist,
          transDocNo: transDocNo.trim(),
          currentUser,
        });
      } else {
        throw new Error('Missing dispatch or invoice reference.');
      }

      onSuccess(record);
    } catch (err: any) {
      console.error('E-Way Bill generation failure:', err);
      setError(err?.message || 'Failed to generate E-Way Bill.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-xl max-h-[92vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/80">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 shadow-2xs">
              <Truck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <span>Generate E-Way Bill</span>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200">
                  FORM GST EWB-01
                </span>
              </h2>
              <p className="text-xs text-slate-500 font-mono mt-0.5">
                Ref: {docNumber} • Supplier GSTIN: {VIDEEP_COMPANY_PROFILE.gstin}
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleGenerate} className="flex-1 overflow-y-auto p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Supplier & Consignee Summary Card */}
          <div className="p-3.5 rounded-xl border border-purple-100 bg-purple-50/40 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-bold text-purple-950 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-purple-600" />
                <span>Supplier (Consignor)</span>
              </span>
              <span className="font-mono text-[11px] font-bold text-purple-700">GSTIN: {VIDEEP_COMPANY_PROFILE.gstin}</span>
            </div>
            <p className="text-slate-700 font-semibold">{VIDEEP_COMPANY_PROFILE.legalName}</p>
            <p className="text-slate-500 text-[11px]">
              {VIDEEP_COMPANY_PROFILE.addressLine1}, {VIDEEP_COMPANY_PROFILE.city} - {VIDEEP_COMPANY_PROFILE.pincode}, Tamil Nadu
            </p>

            <div className="pt-2 border-t border-purple-200/60 mt-2">
              <span className="font-bold text-slate-900 block mb-0.5">Recipient (Consignee)</span>
              <p className="text-slate-800 font-medium">{customerName}</p>
              <p className="text-slate-500 text-[11px] truncate">{customerAddress}</p>
            </div>
          </div>

          {/* Transportation Inputs (Part-B) */}
          <div className="space-y-3">
            <h4 className="font-bold text-slate-900 text-xs flex items-center gap-1.5">
              <Truck className="h-3.5 w-3.5 text-amber-600" />
              <span>Transportation & Vehicle Details (Part B)</span>
            </h4>

            <div>
              <label className="block text-[11px] font-bold text-slate-700 mb-1">
                Vehicle Registration Number <span className="text-rose-500">*</span>
              </label>
              <input
                type="text"
                required
                value={vehicleNumber}
                onChange={(e) => setVehicleNumber(e.target.value.toUpperCase())}
                placeholder="e.g. TN38AB1234 or TN 38 CD 4567"
                className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono font-bold text-slate-900 text-sm focus:ring-2 focus:ring-purple-500 focus:border-purple-500 uppercase"
              />
              <span className="text-[10px] text-slate-400 mt-0.5 block">Format: State Code + District Code + Letters + Digits</span>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Approximate Distance (in KM) <span className="text-rose-500">*</span>
                </label>
                <input
                  type="number"
                  min="1"
                  max="4000"
                  required
                  value={transDistanceKm}
                  onChange={(e) => setTransDistanceKm(e.target.value)}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 text-xs focus:ring-2 focus:ring-purple-500"
                />
                <span className="text-[10px] text-slate-400 mt-0.5 block">Rule 138: 1 day per 200 km</span>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Transporter LR / Doc No.
                </label>
                <input
                  type="text"
                  value={transDocNo}
                  onChange={(e) => setTransDocNo(e.target.value)}
                  placeholder="e.g. LR-948210"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Transporter Name
                </label>
                <input
                  type="text"
                  value={transporterName}
                  onChange={(e) => setTransporterName(e.target.value)}
                  placeholder="e.g. Videep Direct Logistics"
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 text-slate-900 text-xs focus:ring-2 focus:ring-purple-500"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Transporter GSTIN (Optional)
                </label>
                <input
                  type="text"
                  value={transporterId}
                  onChange={(e) => setTransporterId(e.target.value.toUpperCase())}
                  placeholder="15-digit GSTIN (if third-party)"
                  maxLength={15}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 font-mono text-slate-900 text-xs focus:ring-2 focus:ring-purple-500 uppercase"
                />
              </div>
            </div>
          </div>

          <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
            <span className="font-bold">Government NIC Compliance Note:</span> The E-Way Bill will be issued under supplier GSTIN <strong>{VIDEEP_COMPANY_PROFILE.gstin}</strong> for solar equipment movement. The generated 12-digit number and NIC bulk JSON file will be available immediately.
          </div>

          {/* Footer Buttons */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={loading}
              className="px-4 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 font-semibold hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex items-center gap-1.5 px-5 py-2 rounded-lg bg-purple-700 hover:bg-purple-800 text-white font-bold shadow-md shadow-purple-900/20 transition-all cursor-pointer disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Issuing E-Way Bill...</span>
                </>
              ) : (
                <>
                  <CheckCircle2 className="h-4 w-4" />
                  <span>Generate E-Way Bill</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
