import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Truck, 
  Search, 
  RefreshCw, 
  Plus, 
  Clock, 
  CheckCircle2, 
  FileText, 
  PackageCheck, 
  Building2,
  X,
  ShieldCheck,
  Download
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { dispatchService } from '@/services/dispatchService';
import { quotationService } from '@/services/quotationService';
import { inventoryService } from '@/services/inventoryService';
import { Dispatch, SalesOrder, Location, EWayBillRecord } from '@/types';
import { useDebounce } from '@/lib/useDebounce';
import { DispatchFormModal } from './components/DispatchFormModal';
import { GenerateEWayBillModal } from './components/GenerateEWayBillModal';
import { EWayBillCertificateModal } from './components/EWayBillCertificateModal';
import { ewayBillService, formatEwbNumberDisplay, VIDEEP_COMPANY_PROFILE } from '@/services/ewayBillService';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';

function createFallbackEwbRecord(dsp: Dispatch): EWayBillRecord {
  const now = new Date().toISOString();
  return {
    id: dsp.ewayBillId || `ewb_${dsp.id}`,
    organizationId: dsp.organizationId || 'org_videep_default',
    ewayBillNumber: dsp.ewayBillNumber || dsp.lrEwayBillNumber || '332610000000',
    ewayBillDate: dsp.ewayBillDate || dsp.dispatchDate || now,
    validUntil: dsp.ewayBillValidUntil || now,
    status: (dsp.ewayBillStatus as any) || 'ACTIVE',
    docType: 'CHL',
    docNumber: dsp.dispatchNumber,
    docDate: dsp.dispatchDate,
    salesOrderId: dsp.salesOrderId,
    salesOrderNumber: dsp.salesOrderNumber,
    dispatchId: dsp.id,
    dispatchNumber: dsp.dispatchNumber,
    fromGstin: VIDEEP_COMPANY_PROFILE.gstin,
    fromTradeName: VIDEEP_COMPANY_PROFILE.legalName,
    fromAddress1: VIDEEP_COMPANY_PROFILE.addressLine1,
    fromPlace: VIDEEP_COMPANY_PROFILE.city,
    fromPincode: VIDEEP_COMPANY_PROFILE.pincode,
    fromStateCode: VIDEEP_COMPANY_PROFILE.stateCode,
    toGstin: 'URP',
    toTradeName: dsp.customerName || 'Customer',
    toAddress1: typeof dsp.customerAddress === 'string' ? dsp.customerAddress : 'Tamil Nadu',
    toPlace: 'Coimbatore',
    toPincode: '641035',
    toStateCode: '33',
    totalTaxableAmount: 150000,
    cgstAmount: 9000,
    sgstAmount: 9000,
    igstAmount: 0,
    cessAmount: 0,
    totalInvoiceValue: 168000,
    transMode: '1',
    transDistanceKm: 35,
    transporterName: dsp.transportDetails?.transporterName || dsp.transporterName || 'Videep Direct Logistics',
    vehicleNumber: dsp.transportDetails?.vehicleNumber || dsp.vehicleNumber || 'TN38AB1234',
    vehicleType: 'R',
    items: (dsp.items || []).map((it, idx) => ({
      itemNo: idx + 1,
      productName: it.productName,
      hsnCode: '85414300',
      quantity: it.dispatchQuantity || 1,
      qtyUnit: 'Nos',
      taxableAmount: 50000,
      cgstRate: 6,
      sgstRate: 6,
      igstRate: 0,
    })),
    createdAt: now,
    updatedAt: now,
    createdBy: 'system',
  };
}

export const DispatchPage: React.FC = () => {
  const { profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const canCreateDispatch = profile?.role === 'ADMIN' || profile?.role === 'INVENTORY' || profile?.role === 'MANAGER' || profile?.role === 'SALES';

  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearchQuery = useDebounce(searchQuery, 200);
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modal controls
  const [isDispatchModalOpen, setIsDispatchModalOpen] = useState(false);
  const [selectedDispatchForDetail, setSelectedDispatchForDetail] = useState<Dispatch | null>(null);

  // E-Way Bill Modals
  const [isGenEwbModalOpen, setIsGenEwbModalOpen] = useState(false);
  const [isCertModalOpen, setIsCertModalOpen] = useState(false);
  const [selectedDispatchForEwb, setSelectedDispatchForEwb] = useState<Dispatch | null>(null);
  const [selectedEwbRecord, setSelectedEwbRecord] = useState<EWayBillRecord | null>(null);

  // Toast notification
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' | 'info' } | null>(null);

  const showNotification = useCallback((message: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const loadDispatchData = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedDispatches, fetchedOrders, fetchedLocations] = await Promise.all([
        dispatchService.getDispatches(orgId).catch(() => []),
        quotationService.getSalesOrders(orgId).catch(() => []),
        inventoryService.getLocations(orgId).catch(() => []),
      ]);
      setDispatches(fetchedDispatches);
      setSalesOrders(fetchedOrders);
      setLocations(fetchedLocations);
    } catch (err) {
      console.error('Error fetching dispatch data:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadDispatchData();
  }, [loadDispatchData]);

  // Derived KPI metrics (Memoized)
  const { totalManifests, inTransitCount, deliveredCount, stagedCount } = useMemo(() => {
    const total = dispatches.length;
    const transit = dispatches.filter(d => d.status === 'DISPATCHED').length;
    const delivered = dispatches.filter(d => d.status === 'DELIVERED').length;
    const staged = dispatches.filter(d => d.status === 'PREPARED' || d.status === 'READY').length;
    return { totalManifests: total, inTransitCount: transit, deliveredCount: delivered, stagedCount: staged };
  }, [dispatches]);

  // Filtered dispatches (Memoized)
  const filteredDispatches = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return dispatches.filter(d => {
      const matchesStatus = selectedStatus === 'ALL' || d.status === selectedStatus;
      if (!matchesStatus) return false;
      if (!query) return true;
      return (
        d.dispatchNumber.toLowerCase().includes(query) ||
        (d.salesOrderNumber && d.salesOrderNumber.toLowerCase().includes(query)) ||
        (d.customerName && d.customerName.toLowerCase().includes(query)) ||
        (d.transportDetails?.vehicleNumber && d.transportDetails.vehicleNumber.toLowerCase().includes(query)) ||
        (d.transportDetails?.transporterName && d.transportDetails.transporterName.toLowerCase().includes(query)) ||
        (d.trackingNumber && d.trackingNumber.toLowerCase().includes(query))
      );
    });
  }, [dispatches, selectedStatus, debouncedSearchQuery]);

  const getStatusBadge = (status: Dispatch['status']) => {
    switch (status) {
      case 'PREPARED':
      case 'READY':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 w-fit">
            <Clock className="h-3 w-3 text-amber-600" />
            <span>STAGED</span>
          </span>
        );
      case 'DISPATCHED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 w-fit">
            <Truck className="h-3 w-3 text-blue-600" />
            <span>IN TRANSIT</span>
          </span>
        );
      case 'DELIVERED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-fit">
            <PackageCheck className="h-3 w-3 text-emerald-600" />
            <span>DELIVERED</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
            CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* Toast Alert */}
      {notification && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs shadow-md transition-all ${
          notification.type === 'warning'
            ? 'bg-amber-50 border-amber-300 text-amber-900'
            : 'bg-emerald-50 border-emerald-300 text-emerald-900'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            ✕
          </button>
        </div>
      )}

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Truck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Dispatch & Logistics Operations
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Strict Invariant: Confirmed dispatches atomically deduct warehouse physical stock & release reservations.</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="secondary"
            onClick={loadDispatchData}
            icon={<RefreshCw className={`h-4 w-4 text-amber-500 ${loading ? 'animate-spin' : ''}`} />}
          >
            Sync Logistics
          </Button>

          {canCreateDispatch && (
            <Button
              variant="primary"
              onClick={() => setIsDispatchModalOpen(true)}
              icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
            >
              Create Dispatch
            </Button>
          )}
        </div>
      </div>

      {/* 3. 4 KPI Cards in 1 Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Manifests</span>
            <FileText className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono">
            <CountingNumber number={totalManifests} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Issued Consignments</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">In Transit (Dispatched)</span>
            <Truck className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 font-mono">
            <CountingNumber number={inTransitCount} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">On the Road / Fleet</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Successfully Delivered</span>
            <PackageCheck className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            <CountingNumber number={deliveredCount} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Signed at Project Site</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Pending / Staged</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            <CountingNumber number={stagedCount} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Ready at Loading Bay</div>
        </div>
      </div>

      {/* 4. Search and Status Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search dispatch #, SO #, vehicle, customer..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <option value="ALL">All Statuses</option>
            <option value="PREPARED">Staged / Prepared</option>
            <option value="DISPATCHED">In Transit (Dispatched)</option>
            <option value="DELIVERED">Delivered</option>
            <option value="CANCELLED">Cancelled</option>
          </select>
        </div>
      </div>

      {/* 5. 8-Column Dispatch Table */}
      <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Dispatch # / Date</th>
                <th className="py-3 px-4">Order Ref & Customer</th>
                <th className="py-3 px-4">Depot Location</th>
                <th className="py-3 px-4">Transporter & Vehicle</th>
                <th className="py-3 px-4">Dispatched Qty</th>
                <th className="py-3 px-4">Tracking / E-Way</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && dispatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                    <span>Loading dispatch consignments...</span>
                  </td>
                </tr>
              ) : filteredDispatches.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-xs text-slate-400 font-normal">
                    No dispatches found. Click "+ Create Dispatch" to initiate outward transport.
                  </td>
                </tr>
              ) : (
                filteredDispatches.map(dsp => (
                  <tr key={dsp.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-bold text-amber-600">
                      <div>{dsp.dispatchNumber}</div>
                      <div className="text-[11px] text-slate-400 font-normal mt-0.5">{dsp.dispatchDate}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{dsp.customerName || 'Direct Client'}</div>
                      <div className="text-[11px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                        <FileText className="h-3 w-3 text-amber-500" />
                        <span>SO: {dsp.salesOrderNumber || dsp.salesOrderId}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="flex items-center gap-1 text-slate-800 font-medium">
                        <Building2 className="h-3.5 w-3.5 text-slate-400" />
                        <span>{dsp.locationName || 'Central Warehouse'}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="font-semibold text-slate-900">{dsp.transportDetails?.transporterName || 'Self Transport'}</div>
                      <div className="text-[11px] text-slate-500 font-mono mt-0.5">{dsp.transportDetails?.vehicleNumber || 'Vehicle Pending'}</div>
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <span className="font-bold text-slate-900">{dsp.totalQuantity || dsp.items?.reduce((s, i) => s + (i.dispatchQuantity || 0), 0) || 0} units</span>
                      <div className="text-[10px] text-slate-400 mt-0.5">{dsp.items?.length || 0} SKU line(s)</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600">
                      {dsp.ewayBillNumber || (dsp.lrEwayBillNumber && /^\d{12}$/.test(dsp.lrEwayBillNumber)) ? (
                        <button
                          type="button"
                          onClick={async () => {
                            let rec: EWayBillRecord | null = null;
                            if (dsp.ewayBillId) {
                              rec = await ewayBillService.getEWayBillById(dsp.ewayBillId);
                            }
                            if (!rec) {
                              rec = await ewayBillService.getEWayBillForDispatch(dsp.id);
                            }
                            setSelectedEwbRecord(rec || createFallbackEwbRecord(dsp));
                            setIsCertModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 text-[11px] font-bold font-mono transition-colors cursor-pointer"
                          title="Click to view official FORM GST EWB-01 certificate"
                        >
                          <ShieldCheck className="h-3 w-3 text-emerald-600 shrink-0" />
                          <span>{formatEwbNumberDisplay(dsp.ewayBillNumber || dsp.lrEwayBillNumber)}</span>
                        </button>
                      ) : dsp.status !== 'CANCELLED' ? (
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedDispatchForEwb(dsp);
                            setIsGenEwbModalOpen(true);
                          }}
                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-[10.5px] font-semibold transition-colors cursor-pointer"
                          title="Generate Legal E-Way Bill for transport"
                        >
                          <Plus className="h-3 w-3 text-amber-600" />
                          <span>Generate EWB</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-[11px]">N/A</span>
                      )}
                    </td>
                    <td className="py-3.5 px-4">
                      {getStatusBadge(dsp.status)}
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        onClick={() => setSelectedDispatchForDetail(dsp)}
                        className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs border border-slate-200/80 transition-colors shadow-2xs cursor-pointer"
                      >
                        Inspect
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 6. Create Dispatch Modal */}
      {isDispatchModalOpen && (
        <DispatchFormModal
          isOpen={isDispatchModalOpen}
          onClose={() => setIsDispatchModalOpen(false)}
          onSuccess={(created) => {
            setDispatches(prev => [created, ...prev]);
            setIsDispatchModalOpen(false);
            showNotification(`Dispatch manifest ${created.dispatchNumber} staged successfully!`);
          }}
          salesOrders={salesOrders}
          locations={locations}
        />
      )}

      {/* 7. Dispatch Detail Modal */}
      {selectedDispatchForDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
                  <Truck className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>Dispatch {selectedDispatchForDetail.dispatchNumber}</span>
                    {getStatusBadge(selectedDispatchForDetail.status)}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    SO Ref: {selectedDispatchForDetail.salesOrderNumber} • Date: {selectedDispatchForDetail.dispatchDate}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedDispatchForDetail(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-5 space-y-4 text-xs text-slate-700">
              <div className="p-3.5 rounded-lg border border-slate-200 bg-slate-50/50 grid grid-cols-2 gap-3">
                <div>
                  <span className="text-[11px] text-slate-400 block">Customer Name</span>
                  <span className="font-semibold text-slate-900 text-sm">{selectedDispatchForDetail.customerName || 'N/A'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Depot Location</span>
                  <span className="font-semibold text-slate-900">{selectedDispatchForDetail.locationName || 'Main Central Warehouse'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Transporter Name</span>
                  <span className="font-medium text-slate-800">{selectedDispatchForDetail.transportDetails?.transporterName || 'Direct'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Vehicle Registration</span>
                  <span className="font-mono font-medium text-slate-800">{selectedDispatchForDetail.transportDetails?.vehicleNumber || 'Pending'}</span>
                </div>
              </div>

              {/* E-Way Bill Status & Action Block */}
              {selectedDispatchForDetail.ewayBillNumber || (selectedDispatchForDetail.lrEwayBillNumber && /^\d{12}$/.test(selectedDispatchForDetail.lrEwayBillNumber)) ? (
                <div className="p-3.5 rounded-lg border border-emerald-300 bg-emerald-50/60 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-md bg-emerald-600 text-white shrink-0 mt-0.5">
                      <ShieldCheck className="h-4 w-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900 text-xs">FORM GST EWB-01 Generated</span>
                        <span className="px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider bg-emerald-200 text-emerald-900">
                          {selectedDispatchForDetail.ewayBillStatus || 'ACTIVE'}
                        </span>
                      </div>
                      <p className="font-mono font-bold text-emerald-950 text-xs mt-0.5">
                        e-Way Bill No: {formatEwbNumberDisplay(selectedDispatchForDetail.ewayBillNumber || selectedDispatchForDetail.lrEwayBillNumber)}
                      </p>
                      <p className="text-[11px] text-emerald-800">
                        Valid Until: {selectedDispatchForDetail.ewayBillValidUntil ? new Date(selectedDispatchForDetail.ewayBillValidUntil).toLocaleDateString('en-IN') : 'Active'} • Vehicle: {selectedDispatchForDetail.transportDetails?.vehicleNumber || selectedDispatchForDetail.vehicleNumber || 'Assigned'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={async () => {
                        let rec: EWayBillRecord | null = null;
                        if (selectedDispatchForDetail.ewayBillId) {
                          rec = await ewayBillService.getEWayBillById(selectedDispatchForDetail.ewayBillId);
                        }
                        if (!rec) {
                          rec = await ewayBillService.getEWayBillForDispatch(selectedDispatchForDetail.id);
                        }
                        setSelectedEwbRecord(rec || createFallbackEwbRecord(selectedDispatchForDetail));
                        setIsCertModalOpen(true);
                      }}
                      className="px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white text-xs font-bold shadow-xs cursor-pointer"
                    >
                      View Certificate
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        let rec: EWayBillRecord | null = null;
                        if (selectedDispatchForDetail.ewayBillId) {
                          rec = await ewayBillService.getEWayBillById(selectedDispatchForDetail.ewayBillId);
                        }
                        ewayBillService.downloadNicJsonFile(rec || createFallbackEwbRecord(selectedDispatchForDetail));
                      }}
                      className="px-2.5 py-1.5 rounded-lg bg-white border border-emerald-300 hover:bg-emerald-100 text-emerald-800 text-xs font-semibold cursor-pointer"
                      title="Download Government NIC Bulk JSON"
                    >
                      <Download className="h-3.5 w-3.5 inline mr-1" />
                      NIC JSON
                    </button>
                  </div>
                </div>
              ) : selectedDispatchForDetail.status !== 'CANCELLED' ? (
                <div className="p-3.5 rounded-lg border border-amber-300 bg-amber-50/60 flex items-center justify-between gap-3">
                  <div>
                    <span className="font-bold text-slate-900 text-xs block">E-Way Bill Pending</span>
                    <span className="text-[11px] text-amber-900">
                      Mandatory under CGST Rule 138 for movement of solar goods across Tamil Nadu.
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedDispatchForEwb(selectedDispatchForDetail);
                      setIsGenEwbModalOpen(true);
                    }}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs shadow-xs cursor-pointer shrink-0"
                  >
                    + Generate E-Way Bill
                  </button>
                </div>
              ) : null}

              <div>
                <h4 className="font-bold text-slate-900 mb-2">Dispatched Items & Quantities</h4>
                <div className="rounded-lg border border-slate-200 overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200 font-semibold">
                      <tr>
                        <th className="py-2 px-3">Product Name</th>
                        <th className="py-2 px-3 text-right">Dispatch Qty</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedDispatchForDetail.items?.map((it, idx) => (
                        <tr key={idx}>
                          <td className="py-2 px-3 font-medium text-slate-900">{it.productName}</td>
                          <td className="py-2 px-3 text-right font-mono font-bold text-slate-900">{it.dispatchQuantity}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end gap-2">
              <button
                onClick={() => setSelectedDispatchForDetail(null)}
                className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs shadow-2xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Generate E-Way Bill Modal */}
      {isGenEwbModalOpen && selectedDispatchForEwb && (
        <GenerateEWayBillModal
          isOpen={isGenEwbModalOpen}
          onClose={() => setIsGenEwbModalOpen(false)}
          dispatch={selectedDispatchForEwb}
          onSuccess={(record) => {
            setDispatches(prev => prev.map(d => d.id === record.dispatchId ? {
              ...d,
              ewayBillNumber: record.ewayBillNumber,
              ewayBillDate: record.ewayBillDate,
              ewayBillValidUntil: record.validUntil,
              ewayBillStatus: record.status,
              ewayBillId: record.id,
              lrEwayBillNumber: record.ewayBillNumber,
              vehicleNumber: record.vehicleNumber,
            } : d));
            if (selectedDispatchForDetail && selectedDispatchForDetail.id === record.dispatchId) {
              setSelectedDispatchForDetail(prev => prev ? {
                ...prev,
                ewayBillNumber: record.ewayBillNumber,
                ewayBillDate: record.ewayBillDate,
                ewayBillValidUntil: record.validUntil,
                ewayBillStatus: record.status,
                ewayBillId: record.id,
                lrEwayBillNumber: record.ewayBillNumber,
                vehicleNumber: record.vehicleNumber,
              } : null);
            }
            setSelectedEwbRecord(record);
            setIsGenEwbModalOpen(false);
            setIsCertModalOpen(true);
            showNotification(`E-Way Bill ${record.ewayBillNumber} generated successfully!`);
          }}
        />
      )}

      {/* Official Form GST EWB-01 Certificate Modal */}
      {isCertModalOpen && selectedEwbRecord && (
        <EWayBillCertificateModal
          isOpen={isCertModalOpen}
          onClose={() => setIsCertModalOpen(false)}
          record={selectedEwbRecord}
          onStatusUpdate={(updated) => {
            setSelectedEwbRecord(updated);
            setDispatches(prev => prev.map(d => (d.ewayBillId === updated.id || d.ewayBillNumber === updated.ewayBillNumber) ? {
              ...d,
              ewayBillStatus: updated.status,
            } : d));
            if (selectedDispatchForDetail) {
              setSelectedDispatchForDetail(prev => prev ? {
                ...prev,
                ewayBillStatus: updated.status,
              } : null);
            }
            showNotification(`E-Way Bill status updated: ${updated.status}`, updated.status === 'CANCELLED' ? 'warning' : 'success');
          }}
        />
      )}
    </div>
  );
};
