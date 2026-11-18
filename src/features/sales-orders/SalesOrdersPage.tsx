import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  ShoppingBag, 
  Search, 
  RefreshCw, 
  Clock, 
  CheckCircle2, 
  Truck, 
  PackageCheck, 
  Boxes, 
  AlertCircle, 
  FileText, 
  X, 
  Calendar, 
  MapPin, 
  User, 
  DollarSign,
  ShieldCheck,
  AlertTriangle,
  PackageX,
  Table
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { inventoryService, ShortageError } from '@/services/inventoryService';
import { crmService } from '@/services/crmService';
import { SalesOrder, SalesOrderStatus, Location, StockShortageItem } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { useDebounce } from '@/lib/useDebounce';
import { StockShortageModal } from '../inventory/components/StockShortageModal';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';

export const SalesOrdersPage: React.FC = () => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const canManageInventory = profile?.role === 'ADMIN' || profile?.role === 'INVENTORY' || profile?.role === 'MANAGER';
  const isSalesUser = profile?.role === 'SALES';

  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearchQuery = useDebounce(searchQuery, 200);
  const [activeTab, setActiveTab] = useState<'ALL' | SalesOrderStatus>('ALL');

  // Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState<boolean>(false);
  const [reservationLoading, setReservationLoading] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  // Shortage Modal
  const [shortageModalOpen, setShortageModalOpen] = useState(false);
  const [currentShortages, setCurrentShortages] = useState<StockShortageItem[]>([]);

  // Toast
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'warning' | 'info' } | null>(null);

  const showNotification = useCallback((message: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const loadOrdersAndLocations = useCallback(async () => {
    setLoading(true);
    try {
      const [orders, locs] = await Promise.all([
        quotationService.getSalesOrders(orgId),
        inventoryService.getLocations(orgId),
      ]);
      setSalesOrders(orders.filter(so => !(so as any).isDeleted));
      setLocations(locs);
      if (locs.length > 0 && !selectedLocationId) {
        const primary = locs.find(l => l.isPrimary) || locs[0];
        setSelectedLocationId(primary.id);
      }
    } catch (err: any) {
      console.error('Failed to load sales orders & locations:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId, selectedLocationId]);

  useEffect(() => {
    loadOrdersAndLocations();
  }, [loadOrdersAndLocations]);

  const handleUpdateStatus = async (newStatus: SalesOrderStatus) => {
    if (!selectedOrder) return;
    if (isSalesUser) {
      setStatusError('Sales representatives cannot confirm, update, or cancel official Sales Orders.');
      return;
    }
    
    // Strict Guard: Do not allow dispatch without reservation
    if (['DISPATCHED', 'COMPLETED'].includes(newStatus)) {
      if (selectedOrder.stockStatus !== 'RESERVED' && selectedOrder.stockStatus !== 'FULFILLED') {
        setStatusError('Cannot dispatch order: Stock has not been reserved from the warehouse yet.');
        return;
      }
    }

    setStatusUpdateLoading(true);
    setStatusError(null);
    try {
      const updated = await quotationService.updateSalesOrderStatus(
        selectedOrder.id,
        newStatus,
        { uid: user?.uid || 'user_1', name: user?.displayName || 'User', role: profile?.role }
      );
      setSelectedOrder(updated);
      setSalesOrders(prev => prev.map(so => so.id === updated.id ? updated : so));
      showNotification(`Sales Order status updated to ${newStatus}`);
    } catch (err: any) {
      console.error('Failed to update sales order status:', err);
      setStatusError(err.message || 'Failed to update order status.');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  // Stock Reservation Action
  const handleReserveStock = async () => {
    if (!selectedOrder) return;
    if (!canManageInventory) {
      setStatusError('Stock reservation is restricted to Warehouse and Inventory personnel.');
      return;
    }
    if (!selectedLocationId) {
      setStatusError('Please select a warehouse location for stock allocation.');
      return;
    }

    setReservationLoading(true);
    setStatusError(null);

    try {
      const reservationItems = (selectedOrder.items || [])
        .filter((item): item is typeof item & { productId: string } => Boolean(item.productId))
        .map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
        }));

      await inventoryService.reserveStockForSalesOrder({
        organizationId: orgId,
        salesOrderId: selectedOrder.id,
        salesOrderNumber: selectedOrder.salesOrderNumber,
        locationId: selectedLocationId,
        items: reservationItems,
      }, {
        uid: user?.uid || 'user_1',
        name: user?.displayName || 'Operations',
        role: profile?.role,
      });

      // Update state locally
      const updatedOrder: SalesOrder = {
        ...selectedOrder,
        stockStatus: 'RESERVED',
      };
      setSelectedOrder(updatedOrder);
      setSalesOrders(prev => prev.map(so => so.id === selectedOrder.id ? updatedOrder : so));
      showNotification(`Stock successfully reserved for ${selectedOrder.salesOrderNumber}!`);
    } catch (err: any) {
      console.error('Reservation error:', err);
      if (err instanceof ShortageError || err.name === 'ShortageError') {
        setCurrentShortages(err.shortages || []);
        setShortageModalOpen(true);
        const updatedOrder: SalesOrder = {
          ...selectedOrder,
          stockStatus: 'SHORTAGE',
        };
        setSelectedOrder(updatedOrder);
        setSalesOrders(prev => prev.map(so => so.id === selectedOrder.id ? updatedOrder : so));
      } else {
        setStatusError(err.message || 'Failed to complete stock reservation.');
      }
    } finally {
      setReservationLoading(false);
    }
  };

  // Release Stock Reservation Action
  const handleReleaseStock = async () => {
    if (!selectedOrder) return;
    if (!canManageInventory) {
      setStatusError('Stock release is restricted to Warehouse and Inventory personnel.');
      return;
    }
    setReservationLoading(true);
    setStatusError(null);

    try {
      await inventoryService.releaseStockReservation(
        selectedOrder.id,
        { uid: user?.uid || 'user_1', name: user?.displayName || 'Operations', role: profile?.role },
        orgId
      );

      const updatedOrder: SalesOrder = {
        ...selectedOrder,
        stockStatus: 'UNCHECKED',
      };
      setSelectedOrder(updatedOrder);
      setSalesOrders(prev => prev.map(so => so.id === selectedOrder.id ? updatedOrder : so));
      showNotification(`Stock reservation released for ${selectedOrder.salesOrderNumber}.`);
    } catch (err: any) {
      console.error('Release reservation error:', err);
      setStatusError(err.message || 'Failed to release reservation.');
    } finally {
      setReservationLoading(false);
    }
  };

  // Deal Closure & Reconciliation Action
  const handleCloseDeal = async () => {
    if (!selectedOrder) return;
    if (isSalesUser) {
      setStatusError('Sales representatives cannot close official deals.');
      return;
    }
    setStatusUpdateLoading(true);
    setStatusError(null);

    try {
      const res = await crmService.closeDeal(
        selectedOrder.id,
        orgId,
        { uid: user?.uid || 'user_1', name: user?.displayName || 'Operations', role: profile?.role }
      );
      setSelectedOrder(res.salesOrder);
      setSalesOrders(prev => prev.map(so => so.id === res.salesOrder.id ? res.salesOrder : so));
      showNotification(`Deal successfully closed and reconciled for ${res.salesOrder.salesOrderNumber}!`);
    } catch (err: any) {
      console.error('Deal closure error:', err);
      setStatusError(err.message || 'Failed to close deal.');
    } finally {
      setStatusUpdateLoading(false);
    }
  };

  // Memoized KPIs
  const { totalOrders, confirmedCount, inProcessingCount, totalBookedValue } = useMemo(() => {
    const total = salesOrders.length;
    const confirmed = salesOrders.filter(so => so.status === 'CONFIRMED').length;
    const inProc = salesOrders.filter(so => ['PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED'].includes(so.status)).length;
    const booked = salesOrders
      .filter(so => so.status !== 'CANCELLED')
      .reduce((sum, so) => sum + (so.total || 0), 0);
    return { totalOrders: total, confirmedCount: confirmed, inProcessingCount: inProc, totalBookedValue: booked };
  }, [salesOrders]);

  // Memoized Filtered List
  const filteredOrders = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return salesOrders.filter(so => {
      const matchesTab = activeTab === 'ALL' || so.status === activeTab;
      if (!matchesTab) return false;
      if (!query) return true;
      return (
        so.salesOrderNumber.toLowerCase().includes(query) ||
        so.customerName.toLowerCase().includes(query) ||
        so.quotationNumber.toLowerCase().includes(query) ||
        (so.assignedSalespersonName && so.assignedSalespersonName.toLowerCase().includes(query))
      );
    });
  }, [salesOrders, activeTab, debouncedSearchQuery]);

  const getStatusBadge = (status: SalesOrderStatus) => {
    switch (status) {
      case 'CONFIRMED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1 w-fit">
            <CheckCircle2 className="h-3 w-3 text-blue-600" />
            <span>CONFIRMED</span>
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 w-fit">
            <Clock className="h-3 w-3 text-amber-600" />
            <span>PROCESSING</span>
          </span>
        );
      case 'PARTIALLY_DISPATCHED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1 w-fit">
            <Truck className="h-3 w-3 text-indigo-600" />
            <span>PARTIALLY DISPATCHED</span>
          </span>
        );
      case 'DISPATCHED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1 w-fit">
            <Truck className="h-3 w-3 text-purple-600" />
            <span>DISPATCHED</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-fit">
            <PackageCheck className="h-3 w-3 text-emerald-600" />
            <span>COMPLETED</span>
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

  const getStockStatusBadge = (stockStatus?: string) => {
    switch (stockStatus) {
      case 'RESERVED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1 w-fit">
            <ShieldCheck className="h-3 w-3 text-emerald-600" />
            <span>RESERVED</span>
          </span>
        );
      case 'SHORTAGE':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1 w-fit">
            <AlertTriangle className="h-3 w-3 text-rose-600" />
            <span>SHORTAGE</span>
          </span>
        );
      case 'FULFILLED':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1 w-fit">
            <CheckCircle2 className="h-3 w-3 text-purple-600" />
            <span>FULFILLED</span>
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-medium bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1 w-fit">
            <AlertTriangle className="h-3 w-3 text-amber-600" />
            <span>UNCHECKED</span>
          </span>
        );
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
            <ShoppingBag className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Sales Orders & Booking Pipeline
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Confirmed client contracts, project execution booking, and warehouse stock reservation.
            </p>
          </div>
        </div>

        <Button
          variant="secondary"
          onClick={loadOrdersAndLocations}
          icon={<RefreshCw className={`h-4 w-4 text-amber-500 ${loading ? 'animate-spin' : ''}`} />}
        >
          Refresh Orders
        </Button>
      </div>

      {/* 3. Phase 5 Inventory Safety Notice Banner */}
      <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-xl flex items-start gap-2.5 text-xs shadow-2xs">
        <ShieldCheck className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-bold text-amber-950 text-xs">
            Phase 5 Inventory System Live: Atomic Stock Reservation Protected
          </div>
          <p className="text-amber-900/80 text-[11px] leading-relaxed">
            Every sales order must undergo atomic warehouse verification before dispatch. Available stock cannot fall below 0. Check & Reserve stock from the order details pane.
          </p>
        </div>
      </div>

      {/* 4. KPI Cards (4 equal columns in 1 row) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Sales Orders</span>
            <Boxes className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono">
            <CountingNumber number={totalOrders} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">From accepted CPQ quotations</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Confirmed Orders</span>
            <CheckCircle2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-blue-600 font-mono">
            <CountingNumber number={confirmedCount} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Ready for procurement / stock check</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">In Fulfillment</span>
            <Truck className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            <CountingNumber number={inProcessingCount} inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Processing & Dispatched</div>
        </div>

        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Booked Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-600 font-mono">
            <CountingNumber number={totalBookedValue} prefix="₹" decimalPlaces={2} currency inView />
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Active client value</div>
        </div>
      </div>

      {/* 5. Filter Pills & Search Field */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="flex flex-wrap items-center gap-1">
          {(['ALL', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold uppercase transition-all cursor-pointer ${
                activeTab === tab
                  ? 'bg-amber-500 text-white shadow-xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 font-semibold'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          {/* Table View Badge Indicator */}
          <div className="flex items-center rounded-lg border border-slate-200/90 bg-white px-2.5 py-1 text-xs font-semibold text-slate-700 shadow-2xs">
            <Table className="h-3 w-3 mr-1.5 text-blue-600" />
            <span>Table View</span>
          </div>

          {/* Search Input */}
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search order #, customer, quotation..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>
        </div>
      </div>

      {/* 6. Main View: Orders Table */}
      <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold uppercase tracking-wider text-[11px]">
                <tr>
                  <th className="py-3 px-4">Sales Order #</th>
                  <th className="py-3 px-4">Customer</th>
                  <th className="py-3 px-4">Quotation Ref</th>
                  <th className="py-3 px-4">Products & Qty</th>
                  <th className="py-3 px-4">Order Total</th>
                  <th className="py-3 px-4">Stock Status</th>
                  <th className="py-3 px-4">Order Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading && salesOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                      <span>Loading sales orders...</span>
                    </td>
                  </tr>
                ) : filteredOrders.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="py-12 text-center text-slate-400">
                      <ShoppingBag className="h-8 w-8 mx-auto mb-2 opacity-30 text-amber-500" />
                      <p className="text-sm font-semibold text-slate-700">No sales orders found</p>
                      <p className="text-xs text-slate-400 mt-1">
                        Sales orders are created automatically when a customer quotation is Accepted.
                      </p>
                    </td>
                  </tr>
                ) : (
                  filteredOrders.map(so => (
                    <tr key={so.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-amber-600">
                        {so.salesOrderNumber}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-900">{so.customerName}</div>
                        <div className="text-[11px] text-slate-400 font-mono mt-0.5">{so.customerPhone || 'N/A'}</div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-slate-600">
                        <div className="flex items-center gap-1.5">
                          <FileText className="h-3.5 w-3.5 text-amber-500" />
                          <span>{so.quotationNumber}</span>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-700">
                        <span className="font-semibold text-slate-900">{so.items?.length || 0} items</span>
                        <span className="text-[11px] text-slate-400 ml-1">({so.quantity} total qty)</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {formatCurrencyINR(so.total)}
                      </td>
                      <td className="py-3.5 px-4">
                        {getStockStatusBadge(so.stockStatus)}
                      </td>
                      <td className="py-3.5 px-4">
                        {getStatusBadge(so.status)}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <button
                          onClick={() => setSelectedOrder(so)}
                          className="px-3 py-1.5 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-medium text-xs border border-slate-200/80 transition-colors shadow-2xs cursor-pointer"
                        >
                          Inspect & Reserve
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

      {/* 7. Order Detail & Reservation Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-slate-200 bg-slate-50/70">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-600 shadow-2xs">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
                    <span>Sales Order {selectedOrder.salesOrderNumber}</span>
                    {getStatusBadge(selectedOrder.status)}
                    {getStockStatusBadge(selectedOrder.stockStatus)}
                  </h2>
                  <p className="text-xs text-slate-500 font-mono mt-0.5">
                    Ref Quotation: {selectedOrder.quotationNumber} • Created: {new Date(selectedOrder.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs text-slate-700">
              {statusError && (
                <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0 text-rose-600" />
                  <span>{statusError}</span>
                </div>
              )}

              {/* Warehouse Stock Reservation Panel */}
              <div className="p-4 rounded-xl border border-amber-200/90 bg-amber-50/50 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-amber-600" />
                    <div>
                      <h3 className="font-bold text-slate-900 text-xs">
                        Warehouse Stock Allocation & Reservation
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Lock physical equipment via ACID Firestore Transactions before dispatch staging
                      </p>
                    </div>
                  </div>
                  <div>
                    {getStockStatusBadge(selectedOrder.stockStatus)}
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                  <div className="w-full sm:w-1/2">
                    <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                      Source Warehouse / Hub:
                    </label>
                    <select
                      value={selectedLocationId}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      disabled={selectedOrder.stockStatus === 'RESERVED'}
                      className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-md text-xs text-slate-800 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="w-full sm:w-1/2 flex items-end gap-2 pt-4 sm:pt-0">
                    {isSalesUser ? (
                      <div className="w-full p-2 rounded-lg bg-slate-100 border border-slate-200 text-slate-600 text-xs flex items-center gap-1.5" title="Managed by Inventory">
                        <ShieldCheck className="h-4 w-4 text-slate-400 shrink-0" />
                        <span className="text-[11px]">Reservation managed by Warehouse</span>
                      </div>
                    ) : selectedOrder.stockStatus !== 'RESERVED' ? (
                      <button
                        type="button"
                        onClick={handleReserveStock}
                        disabled={reservationLoading}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>{reservationLoading ? 'Verifying Stock...' : 'Check & Reserve Stock'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleReleaseStock}
                        disabled={reservationLoading}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        <PackageX className="h-4 w-4" />
                        <span>{reservationLoading ? 'Releasing...' : 'Release Stock Reservation'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {selectedOrder.stockStatus === 'RESERVED' && (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>Hardware locked successfully in warehouse ledger. Order is approved for dispatch staging.</span>
                  </div>
                )}
              </div>

              {/* Customer & Delivery Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-slate-200 bg-slate-50/50">
                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5 text-xs">
                    <User className="h-3.5 w-3.5 text-amber-500" />
                    <span>Customer Information</span>
                  </div>
                  <div className="text-sm font-bold text-slate-900">{selectedOrder.customerName}</div>
                  <div className="text-slate-500 font-mono">Phone: {selectedOrder.customerPhone || 'N/A'}</div>
                  {selectedOrder.customerEmail && <div className="text-slate-500">Email: {selectedOrder.customerEmail}</div>}
                  {selectedOrder.customerGstin && <div className="text-slate-500 font-mono">GSTIN: {selectedOrder.customerGstin}</div>}
                </div>

                <div className="space-y-1.5">
                  <div className="font-semibold text-slate-900 flex items-center gap-1.5 text-xs">
                    <MapPin className="h-3.5 w-3.5 text-amber-500" />
                    <span>Site & Delivery Schedule</span>
                  </div>
                  <div className="text-slate-600 leading-relaxed">
                    {selectedOrder.deliveryAddress}
                  </div>
                  <div className="flex items-center gap-1.5 text-slate-800 font-mono pt-1">
                    <Calendar className="h-3.5 w-3.5 text-amber-500" />
                    <span>Exp. Delivery: {selectedOrder.expectedDeliveryDate || 'TBD'}</span>
                  </div>
                  <div className="text-slate-500">
                    Assigned Rep: <span className="text-slate-800 font-medium">{selectedOrder.assignedSalespersonName}</span>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-slate-900 text-xs">Order Bill of Materials (BOM)</h3>
                  <span className="text-slate-500 text-[11px] font-mono">
                    Total Quantity: {selectedOrder.quantity}
                  </span>
                </div>

                <div className="rounded-lg border border-slate-200 overflow-hidden shadow-2xs">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200 font-semibold text-[11px]">
                      <tr>
                        <th className="py-2.5 px-3">Product Name</th>
                        <th className="py-2.5 px-3 w-20 text-center">HSN/SAC</th>
                        <th className="py-2.5 px-3 w-16 text-right">Qty</th>
                        <th className="py-2.5 px-3 w-24 text-right">Unit Price</th>
                        <th className="py-2.5 px-3 w-20 text-right">Tax %</th>
                        <th className="py-2.5 px-3 w-28 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedOrder.items && selectedOrder.items.length > 0 ? (
                        selectedOrder.items.map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50">
                            <td className="py-2.5 px-3">
                              <div className="font-semibold text-slate-900">{item.productName}</div>
                              {item.description && (
                                <div className="text-[10px] text-slate-400 truncate max-w-sm">{item.description}</div>
                              )}
                            </td>
                            <td className="py-2.5 px-3 font-mono text-center text-slate-500">{item.hsnSacCode || '-'}</td>
                            <td className="py-2.5 px-3 font-mono text-right text-slate-900 font-bold">{item.quantity}</td>
                            <td className="py-2.5 px-3 font-mono text-right text-slate-600">{formatCurrencyINR(item.unitPrice)}</td>
                            <td className="py-2.5 px-3 font-mono text-right text-slate-600">{item.taxRate}%</td>
                            <td className="py-2.5 px-3 font-mono text-right font-bold text-slate-900">{formatCurrencyINR(item.total)}</td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td colSpan={6} className="py-4 text-center text-slate-400">
                            No discrete line items in this order.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Totals */}
              <div className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-1.5 text-xs max-w-sm ml-auto shadow-2xs">
                <div className="flex justify-between text-slate-500">
                  <span>Subtotal:</span>
                  <span className="font-mono text-slate-800">{formatCurrencyINR(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.totalDiscount > 0 && (
                  <div className="flex justify-between text-slate-500">
                    <span>Discount:</span>
                    <span className="font-mono text-amber-600">-{formatCurrencyINR(selectedOrder.totalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-slate-500">
                  <span>Taxable Amount:</span>
                  <span className="font-mono text-slate-800">{formatCurrencyINR(selectedOrder.taxableAmount)}</span>
                </div>
                <div className="flex justify-between text-slate-500">
                  <span>GST Total:</span>
                  <span className="font-mono text-slate-800">{formatCurrencyINR(selectedOrder.totalTax)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-slate-200 font-bold text-slate-900 text-sm">
                  <span>Grand Total:</span>
                  <span className="font-mono text-amber-600">{formatCurrencyINR(selectedOrder.total)}</span>
                </div>
              </div>

              {/* Status Transition Control */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                <div className="font-semibold text-slate-900 text-xs flex items-center justify-between">
                  <span>Update Order Status:</span>
                  <span className="text-[10px] text-slate-500">Current: {selectedOrder.status}</span>
                </div>

                {selectedOrder.stockStatus !== 'RESERVED' && selectedOrder.stockStatus !== 'FULFILLED' && (
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                    <span>Critical Rule: Stock must be reserved before dispatch can be initiated.</span>
                  </div>
                )}

                {isSalesUser ? (
                  <div className="p-2.5 rounded-lg bg-slate-100 border border-slate-200 text-slate-700 text-xs flex items-center justify-between">
                    <span className="text-[11px] text-slate-500 font-medium">Order Execution Status:</span>
                    <span className="font-bold text-amber-600">{selectedOrder.status.replace('_', ' ')}</span>
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(['CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const).map(st => {
                      const isDispatchStatus = ['DISPATCHED', 'COMPLETED'].includes(st);
                      const isBlocked = isDispatchStatus && selectedOrder.stockStatus !== 'RESERVED' && selectedOrder.stockStatus !== 'FULFILLED';

                      return (
                        <button
                          key={st}
                          type="button"
                          disabled={statusUpdateLoading || selectedOrder.status === st || isBlocked}
                          onClick={() => handleUpdateStatus(st)}
                          title={isBlocked ? 'Stock must be reserved first' : undefined}
                          className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed ${
                            selectedOrder.status === st
                              ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                              : 'bg-white border-slate-200 hover:bg-slate-100 text-slate-700 shadow-2xs'
                          }`}
                        >
                          {st.replace('_', ' ')}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Deal Closure & Financial Reconciliation Section */}
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                <div className="font-semibold text-slate-900 text-xs flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <PackageCheck className="h-4 w-4 text-emerald-600" />
                    Deal Closure & Reconciliation
                  </span>
                  <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${
                    selectedOrder.status === 'COMPLETED' ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                  }`}>
                    {selectedOrder.status === 'COMPLETED' ? 'DEAL CLOSED' : 'IN RECONCILIATION'}
                  </span>
                </div>

                {selectedOrder.status === 'COMPLETED' ? (
                  <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
                    <span>This deal is fully fulfilled, invoiced, paid, and closed with immutable audit trail.</span>
                  </div>
                ) : !isSalesUser ? (
                  <div className="pt-1">
                    <button
                      type="button"
                      onClick={handleCloseDeal}
                      disabled={statusUpdateLoading}
                      className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs transition-colors shadow-2xs disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 className="h-4 w-4" />
                      <span>Reconcile & Close Deal</span>
                    </button>
                  </div>
                ) : (
                  <div className="text-[11px] text-slate-500">
                    Reconciliation and closure performed by Finance & Operations upon complete settlement.
                  </div>
                )}
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50/50 flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs shadow-2xs transition-colors cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Shortage Alert Modal */}
      {shortageModalOpen && (
        <StockShortageModal
          isOpen={shortageModalOpen}
          onClose={() => setShortageModalOpen(false)}
          shortages={currentShortages}
          orderNumber={selectedOrder?.salesOrderNumber}
          locationName={locations.find(l => l.id === selectedLocationId)?.name}
        />
      )}
    </div>
  );
};
