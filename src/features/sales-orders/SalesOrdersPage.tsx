import React, { useState, useEffect } from 'react';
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
  PackageX
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { inventoryService, ShortageError } from '@/services/inventoryService';
import { SalesOrder, SalesOrderStatus, Location, StockShortageItem } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { StockShortageModal } from '../inventory/components/StockShortageModal';

export const SalesOrdersPage: React.FC = () => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [selectedLocationId, setSelectedLocationId] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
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

  const showNotification = (message: string, type: 'success' | 'warning' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  };

  const loadOrdersAndLocations = async () => {
    setLoading(true);
    try {
      const [orders, locs] = await Promise.all([
        quotationService.getSalesOrders(orgId),
        inventoryService.getLocations(orgId),
      ]);
      setSalesOrders(orders);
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
  };

  useEffect(() => {
    loadOrdersAndLocations();
  }, [orgId]);

  const handleUpdateStatus = async (newStatus: SalesOrderStatus) => {
    if (!selectedOrder) return;
    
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
        { uid: user?.uid || 'user_1', name: user?.displayName || 'User' }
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
        name: user?.displayName || 'Sales Operations',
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
      if (err instanceof ShortageError) {
        setCurrentShortages(err.shortages);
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
    setReservationLoading(true);
    setStatusError(null);

    try {
      await inventoryService.releaseStockReservation(
        selectedOrder.id,
        { uid: user?.uid || 'user_1', name: user?.displayName || 'Sales Operations' },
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

  // KPIs
  const totalOrders = salesOrders.length;
  const confirmedCount = salesOrders.filter(so => so.status === 'CONFIRMED').length;
  const inProcessingCount = salesOrders.filter(so => ['PROCESSING', 'PARTIALLY_DISPATCHED'].includes(so.status)).length;
  const totalBookedValue = salesOrders
    .filter(so => so.status !== 'CANCELLED')
    .reduce((sum, so) => sum + (so.total || 0), 0);

  // Filtered
  const filteredOrders = salesOrders.filter(so => {
    const matchesTab = activeTab === 'ALL' || so.status === activeTab;
    const matchesSearch = 
      so.salesOrderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      so.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      so.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (so.assignedSalespersonName && so.assignedSalespersonName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status: SalesOrderStatus) => {
    switch (status) {
      case 'DRAFT':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-500/10 text-slate-400 border border-slate-500/20">
            DRAFT
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20 flex items-center gap-1 w-fit">
            <CheckCircle2 className="h-3 w-3" />
            <span>CONFIRMED</span>
          </span>
        );
      case 'PROCESSING':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1 w-fit">
            <Clock className="h-3 w-3" />
            <span>PROCESSING</span>
          </span>
        );
      case 'PARTIALLY_DISPATCHED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-indigo-500/10 text-indigo-400 border border-indigo-500/20 flex items-center gap-1 w-fit">
            <Truck className="h-3 w-3" />
            <span>PARTIALLY DISPATCHED</span>
          </span>
        );
      case 'DISPATCHED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1 w-fit">
            <Truck className="h-3 w-3" />
            <span>DISPATCHED</span>
          </span>
        );
      case 'COMPLETED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 w-fit">
            <PackageCheck className="h-3 w-3" />
            <span>COMPLETED</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/20">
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
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 w-fit">
            <ShieldCheck className="h-3 w-3" />
            <span>RESERVED</span>
          </span>
        );
      case 'SHORTAGE':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-500/10 text-rose-400 border border-rose-500/20 flex items-center gap-1 w-fit animate-pulse">
            <PackageX className="h-3 w-3" />
            <span>SHORTAGE</span>
          </span>
        );
      case 'FULFILLED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/10 text-purple-400 border border-purple-500/20 flex items-center gap-1 w-fit">
            <CheckCircle2 className="h-3 w-3" />
            <span>FULFILLED</span>
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20 flex items-center gap-1 w-fit">
            <AlertTriangle className="h-3 w-3" />
            <span>UNCHECKED</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast */}
      {notification && (
        <div className={`p-4 rounded-xl border flex items-center justify-between text-xs animate-in slide-in-from-top-4 duration-300 shadow-lg ${
          notification.type === 'warning'
            ? 'bg-amber-500/15 border-amber-500/30 text-amber-300'
            : 'bg-emerald-500/15 border-emerald-500/30 text-emerald-300'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-muted-foreground hover:text-foreground">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-solar-500" />
            Sales Orders & Booking Pipeline
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Confirmed client contracts, project execution booking, and warehouse stock reservation.
          </p>
        </div>

        <button
          onClick={loadOrdersAndLocations}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs hover:bg-secondary/80 border border-border transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Orders</span>
        </button>
      </div>

      {/* Phase 5 Inventory Active Banner */}
      <div className="p-3 bg-solar-500/10 border border-solar-500/30 rounded-xl flex items-start gap-2.5 text-xs">
        <ShieldCheck className="h-4 w-4 text-solar-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-semibold text-solar-400">
            Phase 5 Inventory System Live: Atomic Stock Reservation Protected
          </div>
          <p className="text-muted-foreground text-[11px] leading-relaxed">
            Every sales order must undergo atomic warehouse verification before dispatch. Available stock cannot fall below 0. Check & Reserve stock from the order details pane.
          </p>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Total Sales Orders</span>
            <Boxes className="h-4 w-4 text-solar-400" />
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">{totalOrders}</div>
          <div className="text-[10px] text-muted-foreground mt-1">From accepted CPQ quotations</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Confirmed Orders</span>
            <CheckCircle2 className="h-4 w-4 text-blue-400" />
          </div>
          <div className="text-2xl font-bold text-blue-400 font-mono">{confirmedCount}</div>
          <div className="text-[10px] text-muted-foreground mt-1">Ready for procurement / stock check</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">In Fulfillment</span>
            <Truck className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">{inProcessingCount}</div>
          <div className="text-[10px] text-muted-foreground mt-1">Processing & Dispatched</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Booked Revenue</span>
            <DollarSign className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {formatCurrencyINR(totalBookedValue)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-1">Active client value</div>
        </div>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-border pb-3">
        <div className="flex flex-wrap gap-1">
          {(['ALL', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all ${
                activeTab === tab
                  ? 'bg-solar-500 text-slate-950 shadow-sm shadow-solar-500/20'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Search Input */}
        <div className="relative w-full sm:w-72">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search order #, customer, quotation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-secondary/50 border border-border text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
          />
        </div>
      </div>

      {/* Orders Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Sales Order #</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Quotation Ref</th>
                <th className="py-3 px-4 font-semibold">Products & Qty</th>
                <th className="py-3 px-4 font-semibold">Order Total</th>
                <th className="py-3 px-4 font-semibold">Stock Status</th>
                <th className="py-3 px-4 font-semibold">Order Status</th>
                <th className="py-3 px-4 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {loading && salesOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-solar-500" />
                    <span>Loading sales orders from Firestore...</span>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-muted-foreground">
                    <ShoppingBag className="h-8 w-8 mx-auto mb-2 opacity-40 text-solar-400" />
                    <p className="text-sm font-medium text-foreground">No sales orders found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      Sales orders are created automatically when a customer quotation is Accepted.
                    </p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map(so => (
                  <tr key={so.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-solar-400">
                      {so.salesOrderNumber}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">{so.customerName}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{so.customerPhone || 'N/A'}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      <div className="flex items-center gap-1">
                        <FileText className="h-3 w-3 text-solar-400" />
                        <span>{so.quotationNumber}</span>
                      </div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      <span className="font-medium text-foreground">{so.items?.length || 0} items</span>
                      <span className="text-[11px] ml-1">({so.quantity} total qty)</span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-foreground">
                      {formatCurrencyINR(so.total)}
                    </td>
                    <td className="py-3 px-4">
                      {getStockStatusBadge(so.stockStatus)}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(so.status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(so)}
                        className="px-2.5 py-1 rounded bg-secondary hover:bg-solar-500 hover:text-slate-950 text-foreground font-medium text-xs transition-colors"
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

      {/* Order Detail Modal */}
      {selectedOrder && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden">
            {/* Header */}
            <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
              <div className="flex items-center gap-3">
                <div className="h-10 w-10 rounded-lg bg-solar-500/10 border border-solar-500/30 flex items-center justify-center text-solar-500">
                  <ShoppingBag className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                    <span>Sales Order {selectedOrder.salesOrderNumber}</span>
                    {getStatusBadge(selectedOrder.status)}
                    {getStockStatusBadge(selectedOrder.stockStatus)}
                  </h2>
                  <p className="text-xs text-muted-foreground font-mono">
                    Ref Quotation: {selectedOrder.quotationNumber} • Created: {new Date(selectedOrder.createdAt).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedOrder(null)}
                className="p-1 rounded text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Content */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {statusError && (
                <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{statusError}</span>
                </div>
              )}

              {/* Warehouse Stock Reservation Panel */}
              <div className="p-4 rounded-xl border border-solar-500/30 bg-solar-500/5 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="h-5 w-5 text-solar-400" />
                    <div>
                      <h3 className="font-bold text-foreground text-xs">
                        Warehouse Stock Allocation & Reservation
                      </h3>
                      <p className="text-[11px] text-muted-foreground">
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
                    <label className="block text-[11px] font-medium text-foreground mb-1">
                      Source Warehouse / Hub:
                    </label>
                    <select
                      value={selectedLocationId}
                      onChange={(e) => setSelectedLocationId(e.target.value)}
                      disabled={selectedOrder.stockStatus === 'RESERVED'}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    >
                      {locations.map((loc) => (
                        <option key={loc.id} value={loc.id}>
                          {loc.name} ({loc.code})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="w-full sm:w-1/2 flex items-end gap-2 pt-4 sm:pt-0">
                    {selectedOrder.stockStatus !== 'RESERVED' ? (
                      <button
                        type="button"
                        onClick={handleReserveStock}
                        disabled={reservationLoading}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-solar-500 hover:bg-solar-400 text-slate-950 font-bold text-xs transition-colors shadow-md shadow-solar-500/20 disabled:opacity-50"
                      >
                        <ShieldCheck className="h-4 w-4" />
                        <span>{reservationLoading ? 'Verifying Stock...' : 'Check & Reserve Stock'}</span>
                      </button>
                    ) : (
                      <button
                        type="button"
                        onClick={handleReleaseStock}
                        disabled={reservationLoading}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg bg-rose-600 hover:bg-rose-500 text-white font-medium text-xs transition-colors disabled:opacity-50"
                      >
                        <PackageX className="h-4 w-4" />
                        <span>{reservationLoading ? 'Releasing...' : 'Release Stock Reservation'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {selectedOrder.stockStatus === 'RESERVED' && (
                  <div className="p-2.5 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-[11px] flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 shrink-0" />
                    <span>Hardware locked successfully in warehouse ledger. Order is approved for dispatch staging.</span>
                  </div>
                )}
              </div>

              {/* Customer & Delivery Details */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 p-4 rounded-xl border border-border bg-secondary/20">
                <div className="space-y-2">
                  <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                    <User className="h-3.5 w-3.5 text-solar-400" />
                    <span>Customer Information</span>
                  </div>
                  <div className="text-sm font-bold text-white">{selectedOrder.customerName}</div>
                  <div className="text-muted-foreground font-mono">Phone: {selectedOrder.customerPhone || 'N/A'}</div>
                  {selectedOrder.customerEmail && <div className="text-muted-foreground">Email: {selectedOrder.customerEmail}</div>}
                  {selectedOrder.customerGstin && <div className="text-muted-foreground font-mono">GSTIN: {selectedOrder.customerGstin}</div>}
                </div>

                <div className="space-y-2">
                  <div className="font-semibold text-foreground flex items-center gap-1.5 text-xs">
                    <MapPin className="h-3.5 w-3.5 text-solar-400" />
                    <span>Site & Delivery Schedule</span>
                  </div>
                  <div className="text-muted-foreground leading-relaxed">
                    {selectedOrder.deliveryAddress}
                  </div>
                  <div className="flex items-center gap-1.5 text-foreground font-mono pt-1">
                    <Calendar className="h-3.5 w-3.5 text-solar-400" />
                    <span>Exp. Delivery: {selectedOrder.expectedDeliveryDate || 'TBD'}</span>
                  </div>
                  <div className="text-muted-foreground">
                    Assigned Rep: <span className="text-foreground font-medium">{selectedOrder.assignedSalespersonName}</span>
                  </div>
                </div>
              </div>

              {/* Items Table */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <h3 className="font-bold text-foreground text-xs">Order Bill of Materials (BOM)</h3>
                  <span className="text-muted-foreground text-[11px] font-mono">
                    Total Quantity: {selectedOrder.quantity}
                  </span>
                </div>

                <div className="rounded-lg border border-border overflow-hidden">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-secondary/60 text-muted-foreground border-b border-border">
                      <tr>
                        <th className="py-2 px-3">Product Name</th>
                        <th className="py-2 px-3 w-20 text-center">HSN/SAC</th>
                        <th className="py-2 px-3 w-16 text-right">Qty</th>
                        <th className="py-2 px-3 w-24 text-right">Unit Price</th>
                        <th className="py-2 px-3 w-20 text-right">Tax %</th>
                        <th className="py-2 px-3 w-28 text-right">Total (₹)</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/60">
                      {selectedOrder.items?.map((item, idx) => (
                        <tr key={idx} className="hover:bg-secondary/20">
                          <td className="py-2 px-3">
                            <div className="font-medium text-foreground">{item.productName}</div>
                            {item.description && (
                              <div className="text-[10px] text-muted-foreground truncate max-w-sm">{item.description}</div>
                            )}
                          </td>
                          <td className="py-2 px-3 font-mono text-center text-muted-foreground">{item.hsnSacCode || '-'}</td>
                          <td className="py-2 px-3 font-mono text-right text-foreground">{item.quantity}</td>
                          <td className="py-2 px-3 font-mono text-right text-muted-foreground">{formatCurrencyINR(item.unitPrice)}</td>
                          <td className="py-2 px-3 font-mono text-right text-muted-foreground">{item.taxRate}%</td>
                          <td className="py-2 px-3 font-mono text-right font-medium text-foreground">{formatCurrencyINR(item.total)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Financial Totals */}
              <div className="rounded-xl border border-border bg-card p-3 space-y-1.5 text-xs max-w-sm ml-auto">
                <div className="flex justify-between text-muted-foreground">
                  <span>Subtotal:</span>
                  <span className="font-mono text-foreground">{formatCurrencyINR(selectedOrder.subtotal)}</span>
                </div>
                {selectedOrder.totalDiscount > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Discount:</span>
                    <span className="font-mono text-amber-400">-{formatCurrencyINR(selectedOrder.totalDiscount)}</span>
                  </div>
                )}
                <div className="flex justify-between text-muted-foreground">
                  <span>Taxable Amount:</span>
                  <span className="font-mono text-foreground">{formatCurrencyINR(selectedOrder.taxableAmount)}</span>
                </div>
                <div className="flex justify-between text-muted-foreground">
                  <span>GST Total:</span>
                  <span className="font-mono text-foreground">{formatCurrencyINR(selectedOrder.totalTax)}</span>
                </div>
                <div className="flex justify-between pt-1.5 border-t border-border font-bold text-foreground text-sm">
                  <span>Grand Total:</span>
                  <span className="font-mono text-solar-400">{formatCurrencyINR(selectedOrder.total)}</span>
                </div>
              </div>

              {/* Status Transition Control */}
              <div className="p-4 rounded-xl border border-border bg-secondary/30 space-y-3">
                <div className="font-semibold text-foreground text-xs flex items-center justify-between">
                  <span>Update Order Status:</span>
                  <span className="text-[10px] text-muted-foreground">Current: {selectedOrder.status}</span>
                </div>

                {selectedOrder.stockStatus !== 'RESERVED' && selectedOrder.stockStatus !== 'FULFILLED' && (
                  <div className="p-2.5 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400 text-[11px] flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 shrink-0" />
                    <span>Critical Rule: Stock must be reserved before dispatch can be initiated.</span>
                  </div>
                )}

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
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all disabled:opacity-40 disabled:cursor-not-allowed ${
                          selectedOrder.status === st
                            ? 'bg-solar-500 text-slate-950 border-solar-500 shadow-md shadow-solar-500/20'
                            : 'bg-card border-border hover:bg-secondary text-foreground'
                        }`}
                      >
                        {st.replace('_', ' ')}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Footer */}
            <div className="p-4 border-t border-border flex justify-end">
              <button
                onClick={() => setSelectedOrder(null)}
                className="px-4 py-1.5 rounded-lg bg-secondary text-foreground hover:bg-secondary/80 font-medium text-xs transition-colors"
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
