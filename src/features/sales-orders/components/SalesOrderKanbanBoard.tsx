import React, { useState, useMemo } from 'react';
import { 
  SalesOrder, 
  SalesOrderStatus, 
  Location, 
  StockShortageItem 
} from '@/types';
import { 
  Calendar, 
  IndianRupee, 
  AlertCircle, 
  Sparkles, 
  Loader2, 
  FolderOpen,
  GripVertical,
  Truck,
  Boxes,
  PackageX,
  MapPin,
  Flag,
  CheckCircle2,
  User,
  MoreVertical,
  Eye
} from 'lucide-react';
import { quotationService } from '@/services/quotationService';
import { inventoryService, ShortageError } from '@/services/inventoryService';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrencyINR } from '@/lib/utils';

export type SOStage = 
  | 'CONFIRMED'
  | 'STOCK_CHECK'
  | 'SHORTAGE'
  | 'RESERVED'
  | 'PROCESSING'
  | 'PARTIALLY_DISPATCHED'
  | 'DISPATCHED'
  | 'COMPLETED'
  | 'CANCELLED';

export interface SOKanbanColumnDef {
  stage: SOStage;
  label: string;
  description: string;
  colorClass: {
    bg: string;
    border: string;
    badge: string;
    headerBg: string;
    accent: string;
  };
}

export const SO_KANBAN_COLUMNS: SOKanbanColumnDef[] = [
  {
    stage: 'CONFIRMED',
    label: 'Confirmed',
    description: 'Order confirmed & queued',
    colorClass: {
      bg: 'bg-blue-500/5',
      border: 'border-blue-500/20',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      headerBg: 'bg-blue-950/40',
      accent: 'text-blue-400',
    },
  },
  {
    stage: 'STOCK_CHECK',
    label: 'Stock Check',
    description: 'Verifying warehouse availability',
    colorClass: {
      bg: 'bg-cyan-500/5',
      border: 'border-cyan-500/20',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      headerBg: 'bg-cyan-950/40',
      accent: 'text-cyan-400',
    },
  },
  {
    stage: 'SHORTAGE',
    label: 'Stock Shortage',
    description: 'Insufficient warehouse stock',
    colorClass: {
      bg: 'bg-rose-500/5',
      border: 'border-rose-500/20',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      headerBg: 'bg-rose-950/40',
      accent: 'text-rose-400',
    },
  },
  {
    stage: 'RESERVED',
    label: 'Stock Reserved',
    description: 'Inventory locked for order',
    colorClass: {
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/20',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      headerBg: 'bg-amber-950/40',
      accent: 'text-amber-400',
    },
  },
  {
    stage: 'PROCESSING',
    label: 'Processing',
    description: 'Kitting, packaging & staging',
    colorClass: {
      bg: 'bg-indigo-500/5',
      border: 'border-indigo-500/20',
      badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      headerBg: 'bg-indigo-950/40',
      accent: 'text-indigo-400',
    },
  },
  {
    stage: 'PARTIALLY_DISPATCHED',
    label: 'Partial Dispatch',
    description: 'Part consignment in transit',
    colorClass: {
      bg: 'bg-purple-500/5',
      border: 'border-purple-500/20',
      badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      headerBg: 'bg-purple-950/40',
      accent: 'text-purple-400',
    },
  },
  {
    stage: 'DISPATCHED',
    label: 'Dispatched',
    description: 'Consignment out for delivery',
    colorClass: {
      bg: 'bg-solar-500/10',
      border: 'border-solar-500/30',
      badge: 'bg-solar-500/25 text-solar-300 border-solar-500/40',
      headerBg: 'bg-solar-950/50',
      accent: 'text-solar-400',
    },
  },
  {
    stage: 'COMPLETED',
    label: 'Completed',
    description: 'Delivered & installation closed',
    colorClass: {
      bg: 'bg-emerald-500/5',
      border: 'border-emerald-500/20',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      headerBg: 'bg-emerald-950/40',
      accent: 'text-emerald-400',
    },
  },
  {
    stage: 'CANCELLED',
    label: 'Cancelled',
    description: 'Order cancelled & stock released',
    colorClass: {
      bg: 'bg-zinc-500/5',
      border: 'border-zinc-500/20',
      badge: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
      headerBg: 'bg-zinc-950/40',
      accent: 'text-zinc-400',
    },
  },
];

interface SalesOrderKanbanBoardProps {
  orders: SalesOrder[];
  locations: Location[];
  selectedLocationId: string;
  loading?: boolean;
  onSelectOrder: (order: SalesOrder) => void;
  onOrderUpdated: (order: SalesOrder) => void;
  onShowShortageModal: (shortages: StockShortageItem[]) => void;
}

export const SalesOrderKanbanBoard: React.FC<SalesOrderKanbanBoardProps> = ({
  orders,
  locations,
  selectedLocationId,
  loading = false,
  onSelectOrder,
  onOrderUpdated,
  onShowShortageModal,
}) => {
  const { hasPermission, role, profile, user } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const canEdit = 
    hasPermission('SALES_ORDER_CREATE') || 
    role === 'ADMIN' || 
    role === 'SALES' || 
    role === 'INVENTORY' ||
    profile?.role === 'ADMIN';

  // Dragging State
  const [draggedOrder, setDraggedOrder] = useState<SalesOrder | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<SOStage | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [updatingOrderId, setUpdatingOrderId] = useState<string | null>(null);

  // Helper to map SalesOrder into appropriate SOKanban stage
  const getOrderStage = (so: SalesOrder): SOStage => {
    if (so.status === 'CANCELLED') return 'CANCELLED';
    if (so.status === 'COMPLETED') return 'COMPLETED';
    if (so.status === 'DISPATCHED') return 'DISPATCHED';
    if (so.status === 'PARTIALLY_DISPATCHED') return 'PARTIALLY_DISPATCHED';

    // Before dispatch: check stock reservation & check status
    if (so.stockStatus === 'SHORTAGE') return 'SHORTAGE';
    if (so.stockStatus === 'RESERVED' || so.stockStatus === 'FULFILLED') {
      if (so.status === 'PROCESSING') return 'PROCESSING';
      return 'RESERVED';
    }
    if (so.status === 'PROCESSING') return 'STOCK_CHECK';
    return 'CONFIRMED';
  };

  // Group orders into columns
  const columnData = useMemo(() => {
    const map = new Map<SOStage, SalesOrder[]>();
    SO_KANBAN_COLUMNS.forEach((col) => {
      map.set(col.stage, []);
    });

    orders.forEach((so) => {
      const stage = getOrderStage(so);
      const list = map.get(stage);
      if (list) {
        list.push(so);
      } else {
        map.get('CONFIRMED')?.push(so);
      }
    });

    return map;
  }, [orders]);

  // Compute total value per column
  const columnValues = useMemo(() => {
    const map = new Map<SOStage, number>();
    SO_KANBAN_COLUMNS.forEach((col) => {
      const items = columnData.get(col.stage) || [];
      const total = items.reduce((sum, item) => sum + (Number(item.totalAmount) || 0), 0);
      map.set(col.stage, total);
    });
    return map;
  }, [columnData]);

  // Top KPI metrics modeled from design reference:
  // Confirmed, Shortage, Reserved | Dispatched, Completed, Total Amount
  const metrics = useMemo(() => {
    let confirmed = 0;
    let shortage = 0;
    let reserved = 0;
    let dispatched = 0;
    let completed = 0;
    let totalValue = 0;

    orders.forEach((so) => {
      totalValue += Number(so.totalAmount) || 0;
      const stage = getOrderStage(so);
      if (stage === 'CONFIRMED') confirmed++;
      else if (stage === 'SHORTAGE') shortage++;
      else if (stage === 'RESERVED') reserved++;
      else if (stage === 'DISPATCHED') dispatched++;
      else if (stage === 'COMPLETED') completed++;
    });

    return {
      confirmed,
      shortage,
      reserved,
      dispatched,
      completed,
      total: orders.length,
      totalValue,
    };
  }, [orders]);

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Not set';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Drag Event Handlers
  const handleDragStart = (e: React.DragEvent, order: SalesOrder) => {
    if (!canEdit) {
      e.preventDefault();
      setTransitionError('Permission denied: Sales or Warehouse permission required.');
      return;
    }
    setDraggedOrder(order);
    setTransitionError(null);
    e.dataTransfer.setData('text/plain', order.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedOrder(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colStage: SOStage) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStage) {
      setDragOverColumn(colStage);
    }
  };

  const handleDragLeave = (_e: React.DragEvent, colStage: SOStage) => {
    if (dragOverColumn === colStage) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStage: SOStage) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverColumn(null);

    const order = draggedOrder;
    setDraggedOrder(null);

    if (!order) return;
    const currentStage = getOrderStage(order);
    if (currentStage === targetStage) return;

    if (!canEdit) {
      setTransitionError('Permission denied: Sales or Inventory permission required.');
      return;
    }

    // STRICT VALIDATION GUARD: Do NOT allow dispatch/completed without warehouse stock reservation!
    if (['DISPATCHED', 'COMPLETED'].includes(targetStage)) {
      if (order.stockStatus !== 'RESERVED' && order.stockStatus !== 'FULFILLED') {
        setTransitionError(
          `Validation Block: Cannot dispatch Sales Order ${order.salesOrderNumber}. Warehouse stock has not been reserved yet! Reserve stock first.`
        );
        return;
      }
    }

    // Handle Reservation Stage Transition
    if (targetStage === 'RESERVED') {
      if (order.stockStatus === 'RESERVED' || order.stockStatus === 'FULFILLED') {
        return;
      }
      await executeReserveStock(order);
      return;
    }

    // Handle Cancelled: Release reservations
    if (targetStage === 'CANCELLED') {
      await executeCancelOrder(order);
      return;
    }

    // Standard Status Move: CONFIRMED, PROCESSING, PARTIALLY_DISPATCHED, DISPATCHED, COMPLETED
    let newStatus: SalesOrderStatus = 'CONFIRMED';
    if (targetStage === 'PROCESSING') newStatus = 'PROCESSING';
    else if (targetStage === 'PARTIALLY_DISPATCHED') newStatus = 'PARTIALLY_DISPATCHED';
    else if (targetStage === 'DISPATCHED') newStatus = 'DISPATCHED';
    else if (targetStage === 'COMPLETED') newStatus = 'COMPLETED';

    await executeStatusUpdate(order, newStatus);
  };

  // Execute direct status update
  const executeStatusUpdate = async (order: SalesOrder, newStatus: SalesOrderStatus) => {
    setUpdatingOrderId(order.id);
    setTransitionError(null);

    try {
      const updated = await quotationService.updateSalesOrderStatus(
        order.id,
        newStatus,
        { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Rep' }
      );
      onOrderUpdated(updated);
    } catch (err: unknown) {
      console.error('Failed to update sales order status:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update order status.';
      setTransitionError(msg);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Execute Stock Reservation for Order
  const executeReserveStock = async (order: SalesOrder) => {
    const locId = selectedLocationId || locations[0]?.id;
    if (!locId) {
      setTransitionError('No warehouse location configured for stock allocation.');
      return;
    }

    setUpdatingOrderId(order.id);
    setTransitionError(null);

    try {
      const reservationItems = (order.items || [])
        .filter((item): item is typeof item & { productId: string } => Boolean(item.productId))
        .map(item => ({
          productId: item.productId,
          productName: item.productName,
          quantity: item.quantity,
        }));

      await inventoryService.reserveStockForSalesOrder({
        organizationId: orgId,
        salesOrderId: order.id,
        salesOrderNumber: order.salesOrderNumber,
        locationId: locId,
        items: reservationItems,
      }, {
        uid: user?.uid || 'usr_ops',
        name: profile?.name || 'Sales Operations',
      });

      const updated: SalesOrder = {
        ...order,
        stockStatus: 'RESERVED',
      };
      onOrderUpdated(updated);
    } catch (err: unknown) {
      console.error('Reservation error:', err);
      if (err instanceof ShortageError) {
        onShowShortageModal(err.shortages);
        const updated: SalesOrder = {
          ...order,
          stockStatus: 'SHORTAGE',
        };
        onOrderUpdated(updated);
        setTransitionError(`Stock shortage detected! Cannot reserve items.`);
      } else {
        const msg = err instanceof Error ? err.message : 'Failed to complete stock reservation.';
        setTransitionError(msg);
      }
    } finally {
      setUpdatingOrderId(null);
    }
  };

  // Execute Cancel Order and release stock
  const executeCancelOrder = async (order: SalesOrder) => {
    setUpdatingOrderId(order.id);
    setTransitionError(null);

    try {
      if (order.stockStatus === 'RESERVED') {
        await inventoryService.releaseStockReservation(
          order.id,
          { uid: user?.uid || 'usr_ops', name: profile?.name || 'Operations' },
          orgId
        );
      }
      const updated = await quotationService.updateSalesOrderStatus(
        order.id,
        'CANCELLED',
        { uid: user?.uid || 'usr_ops', name: profile?.name || 'Operations' }
      );
      onOrderUpdated({ ...updated, stockStatus: 'UNCHECKED' });
    } catch (err: unknown) {
      console.error('Error cancelling order:', err);
      const msg = err instanceof Error ? err.message : 'Failed to cancel sales order.';
      setTransitionError(msg);
    } finally {
      setUpdatingOrderId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Top Metrics Row — Adapted from Design Reference KPI Layout */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* 1. Confirmed Orders */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Flag className="h-3.5 w-3.5 text-blue-400 fill-blue-400/20" />
            <span>Confirmed</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.confirmed}</div>
        </div>

        {/* 2. Stock Shortage */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-rose-300 font-medium mb-1">
            <PackageX className="h-3.5 w-3.5 text-rose-400" />
            <span>Stock Shortage</span>
          </div>
          <div className="text-2xl font-bold font-mono text-rose-400 tracking-tight">{metrics.shortage}</div>
        </div>

        {/* 3. Stock Reserved */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Boxes className="h-3.5 w-3.5 text-amber-400" />
            <span>Stock Reserved</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.reserved}</div>
        </div>

        {/* 4. Dispatched In-Transit */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Truck className="h-3.5 w-3.5 text-solar-400" />
            <span>Dispatched</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.dispatched}</div>
        </div>

        {/* 5. Completed Orders */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Completed</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.completed}</div>
        </div>

        {/* 6. Total SO Value */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <IndianRupee className="h-3.5 w-3.5 text-emerald-400" />
            <span>Total Value</span>
          </div>
          <div className="text-xl font-bold font-mono text-solar-400 tracking-tight">
            {formatCurrencyINR(metrics.totalValue)}
          </div>
        </div>
      </div>

      {/* Top Banner: Drag and Drop Instructions & Live Sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-card/60 border border-border/80 text-xs backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <GripVertical className="h-4 w-4" />
          </div>
          <div>
            <span className="font-bold text-white">Sales Order Fulfillment Pipeline: </span>
            <span className="text-muted-foreground">
              Track orders from confirmation through stock reservation to dispatch. Stock MUST be reserved before dispatching!
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {loading && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-solar-500/15 border border-solar-500/30 text-solar-300 font-semibold text-[11px] animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin text-solar-400" />
              <span>Syncing orders...</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground font-medium">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> Valid Flow
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-400"></span> Reserved Guard
            </span>
          </div>
        </div>
      </div>

      {/* Error / Conflict Alert Banner */}
      {transitionError && (
        <div className="p-3.5 rounded-xl bg-destructive/15 border border-destructive/30 text-xs text-rose-300 flex items-start justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">Order Stage Validation Alert</p>
              <p className="text-[11px] text-rose-300/90 mt-0.5">{transitionError}</p>
            </div>
          </div>
          <button
            onClick={() => setTransitionError(null)}
            className="text-[11px] font-semibold text-rose-400 hover:text-white px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Kanban Board Horizontal Scroll Container */}
      <div className="overflow-x-auto pb-4 pt-1 custom-scrollbar">
        <div className="flex items-start gap-3.5 min-w-[2100px] px-0.5">
          {SO_KANBAN_COLUMNS.map((column) => {
            const columnOrders = columnData.get(column.stage) || [];
            const totalValue = columnValues.get(column.stage) || 0;
            const isTargeted = dragOverColumn === column.stage;

            return (
              <div
                key={column.stage}
                onDragOver={(e) => handleDragOver(e, column.stage)}
                onDragLeave={(e) => handleDragLeave(e, column.stage)}
                onDrop={(e) => handleDrop(e, column.stage)}
                className={`w-[290px] shrink-0 rounded-2xl border transition-all duration-200 flex flex-col max-h-[calc(100vh-230px)] shadow-lg backdrop-blur-md ${
                  column.colorClass.border
                } ${
                  isTargeted
                    ? 'border-solar-400 ring-2 ring-solar-400/40 bg-solar-500/10 scale-[1.01]'
                    : 'bg-card/70'
                }`}
              >
                {/* Column Header — Pill style modeled from reference */}
                <div className={`p-3 rounded-t-2xl border-b border-border/80 ${column.colorClass.headerBg} flex flex-col gap-1.5`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="h-2.5 w-2.5 rounded-full bg-current opacity-80" />
                      <span className="font-bold text-xs text-white tracking-wide">
                        {column.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${column.colorClass.badge}`}>
                        {columnOrders.length}
                      </span>
                    </div>

                    <div className="text-[11px] font-bold text-solar-400 font-mono">
                      {formatCurrencyINR(totalValue)}
                    </div>
                  </div>

                  <p className="text-[10px] text-muted-foreground truncate">
                    {column.description}
                  </p>
                </div>

                {/* Column Cards Container */}
                <div 
                  onDragOver={(e) => handleDragOver(e, column.stage)}
                  onDrop={(e) => handleDrop(e, column.stage)}
                  className="p-2.5 overflow-y-auto space-y-2.5 flex-1 min-h-[300px]"
                >
                  {/* Active Drop Target Area */}
                  {isTargeted && (
                    <div className="p-3 border-2 border-dashed border-solar-400 bg-solar-500/20 text-solar-300 rounded-xl flex items-center justify-center gap-2 text-xs font-bold animate-pulse shadow-md">
                      <Sparkles className="h-4 w-4 text-solar-400" />
                      <span>Drop order into {column.label}</span>
                    </div>
                  )}

                  {columnOrders.length === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center text-center p-4 border border-dashed border-border/60 rounded-xl bg-secondary/10">
                      <FolderOpen className="h-6 w-6 text-muted-foreground/40 mb-1.5" />
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        No orders in {column.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                        Drag here to advance
                      </p>
                    </div>
                  ) : (
                    columnOrders.map((order) => {
                      const isUpdating = updatingOrderId === order.id;

                      const assigneeInitials = (order.assignedSalespersonName || 'Sales')
                        .split(' ')
                        .map(n => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase();

                      return (
                        <div
                          key={order.id}
                          draggable={canEdit && !isUpdating}
                          onDragStart={(e) => handleDragStart(e, order)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onSelectOrder(order)}
                          id={`sales-order-card-${order.id}`}
                          className={`group relative rounded-xl border border-border/80 bg-card/90 hover:bg-card p-3.5 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer ${
                            canEdit ? 'cursor-grab active:cursor-grabbing hover:border-amber-500/50' : 'cursor-pointer'
                          } ${
                            draggedOrder?.id === order.id ? 'opacity-40 ring-2 ring-amber-400 scale-95' : ''
                          } ${
                            isUpdating ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {/* Updating Overlay Spinner */}
                          {isUpdating && (
                            <div className="absolute inset-0 bg-background/80 backdrop-blur-xs rounded-xl flex items-center justify-center z-10">
                              <Loader2 className="h-5 w-5 text-amber-500 animate-spin" />
                            </div>
                          )}

                          {/* 1. Header: Customer Name & Order ID (Matching Design Reference Top Row) */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                {canEdit && (
                                  <div 
                                    className="p-0.5 -ml-1 text-muted-foreground/60 group-hover:text-amber-400 rounded cursor-grab active:cursor-grabbing transition-colors"
                                    title="Drag order between stages"
                                  >
                                    <GripVertical className="h-3.5 w-3.5" />
                                  </div>
                                )}
                                <h4 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                                  {order.customerName}
                                </h4>
                              </div>
                              <div className="flex items-center gap-1.5 pl-3 mt-0.5">
                                <span className="font-mono text-[10px] font-bold text-solar-400">
                                  {order.salesOrderNumber}
                                </span>
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSelectOrder(order);
                              }}
                              className="text-muted-foreground hover:text-white p-1 rounded-md hover:bg-secondary/60 transition-colors"
                              title="Order Details & Dispatch"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* 2. Structured Meta Rows (Stock Status, Assignee, Location, Delivery Date) */}
                          <div className="space-y-1.5 text-xs py-1">
                            {/* Row: Stock Reservation Status */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Boxes className="h-3 w-3 text-muted-foreground" />
                                <span>Stock Status</span>
                              </span>
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                                order.stockStatus === 'RESERVED' || order.stockStatus === 'FULFILLED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30'
                                  : order.stockStatus === 'SHORTAGE'
                                  ? 'bg-rose-500/20 text-rose-300 border-rose-500/30'
                                  : 'bg-amber-500/20 text-amber-300 border-amber-500/30'
                              }`}>
                                {order.stockStatus ? order.stockStatus.replace('_', ' ') : 'PENDING'}
                              </span>
                            </div>

                            {/* Row: Assignee */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <User className="h-3 w-3 text-muted-foreground" />
                                <span>Assignee</span>
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="h-5 w-5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[9px] flex items-center justify-center border border-blue-500/30">
                                  {assigneeInitials}
                                </span>
                                <span className="font-medium text-slate-200 text-[11px] truncate max-w-[120px]">
                                  {order.assignedSalespersonName || 'Unassigned'}
                                </span>
                              </div>
                            </div>

                            {/* Row: Warehouse Location */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <MapPin className="h-3 w-3 text-muted-foreground" />
                                <span>Location</span>
                              </span>
                              <span className="font-medium text-slate-200 text-[11px] truncate max-w-[130px]">
                                {locations.find(l => l.id === (order as any).locationId)?.name || (order as any).locationName || 'Central Warehouse'}
                              </span>
                            </div>

                            {/* Row: Expected Delivery Date */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                <span>Delivery Due</span>
                              </span>
                              <span className="font-mono text-[11px] text-slate-300">
                                {formatDate(order.expectedDeliveryDate || order.createdAt)}
                              </span>
                            </div>
                          </div>

                          {/* Items Summary & Financial Value */}
                          <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-border/40 mb-1">
                            <span className="text-[10px] text-muted-foreground">
                              {order.items?.length || 0} BOM Items
                            </span>

                            <div className="flex items-center gap-0.5 font-mono text-xs font-bold text-solar-400">
                              <span>{formatCurrencyINR(order.total || order.totalAmount || 0)}</span>
                            </div>
                          </div>

                          {/* Card Footer: Quick Accessible Stage Mover & Details */}
                          <div 
                            className="pt-2 border-t border-border/40 flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <span className="text-[10px] font-bold text-muted-foreground">
                              Status: <span className="text-white">{order.status}</span>
                            </span>

                            <button
                              type="button"
                              onClick={() => onSelectOrder(order)}
                              className="text-[10px] font-bold text-solar-400 hover:text-solar-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                            >
                              <Eye className="h-3 w-3" />
                              <span>View Order</span>
                            </button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
