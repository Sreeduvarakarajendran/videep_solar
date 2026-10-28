import React, { useState, useEffect } from 'react';
import { X, Truck, AlertCircle, Check } from 'lucide-react';
import { SalesOrder, Location, Dispatch } from '@/types';
import { dispatchService } from '@/services/dispatchService';
import { useAuthStore } from '@/stores/useAuthStore';

interface DispatchFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (dispatch: Dispatch) => void;
  salesOrders: SalesOrder[];
  locations: Location[];
  preselectedSalesOrder?: SalesOrder | null;
}

export const DispatchFormModal: React.FC<DispatchFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  salesOrders,
  locations,
  preselectedSalesOrder,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [selectedOrderId, setSelectedOrderId] = useState('');
  const [selectedLocationId, setSelectedLocationId] = useState('');
  const [dispatchDate, setDispatchDate] = useState(new Date().toISOString().split('T')[0]);
  const [transporterName, setTransporterName] = useState('VRL Solar Logistics Express');
  const [vehicleNumber, setVehicleNumber] = useState('');
  const [driverName, setDriverName] = useState('');
  const [driverPhone, setDriverPhone] = useState('');
  const [lrNumber, setLrNumber] = useState('');
  const [trackingNumber, setTrackingNumber] = useState('');
  const [remarks, setRemarks] = useState('');
  const [confirmNow, setConfirmNow] = useState(true);

  // Line item quantities
  const [quantities, setQuantities] = useState<Record<string, number>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filter orders that have reserved stock
  const reservableOrders = salesOrders.filter(
    so => so.stockStatus === 'RESERVED' || so.stockStatus === 'PARTIALLY_RESERVED' || so.stockStatus === 'FULFILLED'
  );

  const activeOrder = salesOrders.find(so => so.id === selectedOrderId) || preselectedSalesOrder;

  useEffect(() => {
    if (!isOpen) return;

    if (preselectedSalesOrder) {
      setSelectedOrderId(preselectedSalesOrder.id);
    } else if (reservableOrders.length > 0) {
      setSelectedOrderId(reservableOrders[0].id);
    }

    if (locations.length > 0) {
      setSelectedLocationId(locations[0].id);
    }

    setDispatchDate(new Date().toISOString().split('T')[0]);
    setVehicleNumber('');
    setDriverName('');
    setDriverPhone('');
    setLrNumber('');
    setTrackingNumber('');
    setRemarks('');
    setError(null);
  }, [isOpen, preselectedSalesOrder, salesOrders, locations]);

  useEffect(() => {
    if (activeOrder && activeOrder.items) {
      const initialQtys: Record<string, number> = {};
      activeOrder.items.forEach(it => {
        if (it.productId) {
          initialQtys[it.productId] = it.quantity;
        }
      });
      setQuantities(initialQtys);
    }
  }, [activeOrder]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOrder) {
      setError('Please select an active Sales Order with reserved stock.');
      return;
    }
    if (!selectedLocationId) {
      setError('Please select origin warehouse depot.');
      return;
    }
    if (!vehicleNumber.trim()) {
      setError('Vehicle number is mandatory for logistics tracking.');
      return;
    }

    const itemsToDispatch = (activeOrder.items || [])
      .filter(it => Boolean(it.productId) && (quantities[it.productId!] || 0) > 0)
      .map(it => ({
        productId: it.productId!,
        dispatchQuantity: quantities[it.productId!] || 0,
      }));

    if (itemsToDispatch.length === 0) {
      setError('Please specify at least one item with quantity greater than 0.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const dsp = await dispatchService.createDispatch({
        organizationId: orgId,
        salesOrderId: activeOrder.id,
        locationId: selectedLocationId,
        dispatchDate,
        transportDetails: {
          transporterName: transporterName.trim(),
          vehicleNumber: vehicleNumber.trim().toUpperCase(),
          driverName: driverName.trim(),
          driverPhone: driverPhone.trim(),
          lrNumber: lrNumber.trim(),
        },
        trackingNumber: trackingNumber.trim(),
        items: itemsToDispatch,
        remarks: remarks.trim(),
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Logistics Officer',
      }, confirmNow);

      onSuccess(dsp);
      onClose();
    } catch (err: any) {
      console.error('Dispatch creation error:', err);
      setError(err.message || 'Failed to create dispatch.');
    } finally {
      setLoading(false);
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-2xl w-full p-6 text-foreground space-y-5">
        <div className="flex items-center justify-between border-b border-border pb-3">
          <div className="flex items-center gap-2">
            <Truck className="h-5 w-5 text-solar-500" />
            <h2 className="text-base font-bold text-slate-900">New Consignment Outward Dispatch</h2>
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
          {/* Sales Order Selection */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Select Sales Order (Stock Reserved) *
              </label>
              <select
                value={selectedOrderId}
                onChange={(e) => setSelectedOrderId(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              >
                {reservableOrders.length === 0 ? (
                  <option value="">No sales orders with reserved stock found</option>
                ) : (
                  reservableOrders.map((so) => (
                    <option key={so.id} value={so.id}>
                      {so.salesOrderNumber} • {so.customerName} ({so.quantity} units)
                    </option>
                  ))
                )}
              </select>
            </div>

            <div>
              <label className="block text-muted-foreground font-medium mb-1">
                Origin Warehouse Depot *
              </label>
              <select
                value={selectedLocationId}
                onChange={(e) => setSelectedLocationId(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              >
                {locations.map((loc) => (
                  <option key={loc.id} value={loc.id}>
                    {loc.name} ({loc.code})
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Transport Info */}
          <div className="p-3.5 bg-secondary/30 rounded-lg border border-border/60 space-y-3">
            <span className="font-bold text-solar-400 text-[10px] uppercase tracking-wider block">
              Logistics & Transport Manifest
            </span>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-muted-foreground mb-1">Transporter / Fleet</label>
                <input
                  type="text"
                  value={transporterName}
                  onChange={(e) => setTransporterName(e.target.value)}
                  placeholder="e.g. VRL Logistics, SafeXpress"
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">Vehicle Number *</label>
                <input
                  type="text"
                  value={vehicleNumber}
                  onChange={(e) => setVehicleNumber(e.target.value)}
                  placeholder="e.g. GJ-01-AB-1234"
                  required
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">Dispatch Date</label>
                <input
                  type="date"
                  value={dispatchDate}
                  onChange={(e) => setDispatchDate(e.target.value)}
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div>
                <label className="block text-muted-foreground mb-1">Driver Name</label>
                <input
                  type="text"
                  value={driverName}
                  onChange={(e) => setDriverName(e.target.value)}
                  placeholder="Driver full name"
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">Driver Phone</label>
                <input
                  type="text"
                  value={driverPhone}
                  onChange={(e) => setDriverPhone(e.target.value)}
                  placeholder="+91 98XXX XXXXX"
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground"
                />
              </div>

              <div>
                <label className="block text-muted-foreground mb-1">E-Way Bill / LR Bilty #</label>
                <input
                  type="text"
                  value={trackingNumber}
                  onChange={(e) => setTrackingNumber(e.target.value)}
                  placeholder="e.g. EWB-2425-998877"
                  className="w-full px-2.5 py-1.5 bg-background border border-input rounded text-foreground font-mono"
                />
              </div>
            </div>
          </div>

          {/* Line Items for Dispatch (Supports Partial Dispatch) */}
          {activeOrder && activeOrder.items && (
            <div className="space-y-2">
              <span className="font-bold text-foreground text-xs block">
                Items to Dispatch (Edit quantity for Partial Dispatch)
              </span>
              <div className="border border-border rounded-lg overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="py-2 px-3">Product Name</th>
                      <th className="py-2 px-3 text-center">Ordered Qty</th>
                      <th className="py-2 px-3 text-right">Dispatch Now</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/50">
                    {activeOrder.items.map((it) => (
                      <tr key={it.id || it.productId} className="hover:bg-secondary/30">
                        <td className="py-2 px-3 font-medium text-foreground">{it.productName}</td>
                        <td className="py-2 px-3 text-center font-bold text-muted-foreground">{it.quantity}</td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min="0"
                            max={it.quantity}
                            value={quantities[it.productId || ''] ?? it.quantity}
                            onChange={(e) => {
                              const val = Math.max(0, parseInt(e.target.value) || 0);
                              setQuantities(prev => ({
                                ...prev,
                                [it.productId || '']: val,
                              }));
                            }}
                            className="w-20 px-2 py-1 text-right bg-background border border-input rounded text-foreground font-bold"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div>
            <label className="block text-muted-foreground mb-1">Consignment Remarks</label>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Full module pallet delivery to site yard with physical challan copy"
              className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-foreground placeholder:text-muted-foreground"
            />
          </div>

          <div className="flex items-center gap-2 p-3 bg-solar-500/10 border border-solar-500/20 rounded-lg">
            <input
              type="checkbox"
              id="confirmNow"
              checked={confirmNow}
              onChange={(e) => setConfirmNow(e.target.checked)}
              className="rounded border-input text-solar-500 focus:ring-solar-500 h-4 w-4"
            />
            <label htmlFor="confirmNow" className="text-xs text-foreground font-medium cursor-pointer">
              <strong>Confirm & Execute Atomic Stock Reduction Immediately</strong> (Physical stock will be deducted from warehouse)
            </label>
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
              <span>{loading ? 'Processing Dispatch...' : 'Issue Dispatch Note'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
