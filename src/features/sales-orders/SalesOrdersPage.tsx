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
  Info,
  DollarSign
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { SalesOrder, SalesOrderStatus } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';

export const SalesOrdersPage: React.FC = () => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'ALL' | SalesOrderStatus>('ALL');

  // Detail Modal
  const [selectedOrder, setSelectedOrder] = useState<SalesOrder | null>(null);
  const [statusUpdateLoading, setStatusUpdateLoading] = useState<boolean>(false);
  const [statusError, setStatusError] = useState<string | null>(null);

  const loadOrders = async () => {
    setLoading(true);
    try {
      const orders = await quotationService.getSalesOrders(orgId);
      setSalesOrders(orders);
    } catch (err: any) {
      console.error('Failed to load sales orders:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [orgId]);

  const handleUpdateStatus = async (newStatus: SalesOrderStatus) => {
    if (!selectedOrder) return;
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
    } catch (err: any) {
      console.error('Failed to update sales order status:', err);
      setStatusError(err.message || 'Failed to update order status.');
    } finally {
      setStatusUpdateLoading(false);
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

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-solar-500" />
            Sales Orders & Booking Pipeline
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Confirmed client contracts, project execution booking, and dispatch staging.
          </p>
        </div>

        <button
          onClick={loadOrders}
          className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs hover:bg-secondary/80 border border-border transition-colors self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Refresh Orders</span>
        </button>
      </div>

      {/* Phase 5 Stock Notice */}
      <div className="p-3 bg-solar-500/10 border border-solar-500/30 rounded-xl flex items-start gap-2.5 text-xs">
        <Info className="h-4 w-4 text-solar-400 shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <div className="font-semibold text-solar-400">
            Phase 4 Sales Booking Active (Stock Deduction Reserved for Phase 5)
          </div>
          <p className="text-muted-foreground text-[11px] leading-relaxed">
            Sales orders booked here establish commercial obligations and delivery schedules. Warehouse inventory stock deduction and allocation will be handled in Phase 5 Inventory Management.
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
          <div className="text-[10px] text-muted-foreground mt-1">Ready for procurement / engineering</div>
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
          <div className="text-[10px] text-muted-foreground mt-1">Active customer contract value</div>
        </div>
      </div>

      {/* Orders Table Container */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        {/* Controls */}
        <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative w-full md:w-96">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search by SO #, customer, or quotation #..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
            />
          </div>

          <div className="text-xs text-muted-foreground flex items-center gap-1.5">
            <Boxes className="h-3.5 w-3.5 text-solar-400" />
            <span>Stock Status: UNCHECKED (Phase 5)</span>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-border/60 bg-secondary/30 overflow-x-auto text-xs">
          {(['ALL', 'DRAFT', 'CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap font-medium text-[11px] ${
                activeTab === tab
                  ? 'bg-solar-500 text-slate-950 font-bold'
                  : 'text-muted-foreground hover:text-foreground hover:bg-secondary/50'
              }`}
            >
              {tab.replace('_', ' ')}
            </button>
          ))}
        </div>

        {/* Table Content */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Sales Order #</th>
                <th className="py-3 px-4 font-semibold">Customer</th>
                <th className="py-3 px-4 font-semibold">Quotation Ref</th>
                <th className="py-3 px-4 font-semibold">Products & Qty</th>
                <th className="py-3 px-4 font-semibold">Exp. Delivery</th>
                <th className="py-3 px-4 font-semibold text-right">Order Total</th>
                <th className="py-3 px-4 font-semibold">Status</th>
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
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {so.expectedDeliveryDate || 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-foreground">
                      {formatCurrencyINR(so.total)}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(so.status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <button
                        onClick={() => setSelectedOrder(so)}
                        className="px-2.5 py-1 rounded bg-secondary hover:bg-solar-500 hover:text-slate-950 text-foreground font-medium text-xs transition-colors"
                      >
                        Details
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
                <div className="flex flex-wrap gap-2">
                  {(['CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'DISPATCHED', 'COMPLETED', 'CANCELLED'] as const).map(st => (
                    <button
                      key={st}
                      type="button"
                      disabled={statusUpdateLoading || selectedOrder.status === st}
                      onClick={() => handleUpdateStatus(st)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all disabled:opacity-50 ${
                        selectedOrder.status === st
                          ? 'bg-solar-500 text-slate-950 border-solar-500 shadow-md shadow-solar-500/20'
                          : 'bg-card border-border hover:bg-secondary text-foreground'
                      }`}
                    >
                      {st.replace('_', ' ')}
                    </button>
                  ))}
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
    </div>
  );
};
