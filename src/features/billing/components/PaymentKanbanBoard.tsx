import React, { useState, useMemo } from 'react';
import { 
  Invoice 
} from '@/types';
import { 
  Receipt, 
  Calendar, 
  IndianRupee, 
  AlertCircle, 
  Loader2, 
  FolderOpen,
  GripVertical,
  Clock,
  CheckCircle2,
  AlertTriangle,
  User,
  MoreVertical,
  Eye,
  CreditCard,
  TrendingUp,
  Wallet
} from 'lucide-react';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';

export type PaymentKanbanStage = 'UNPAID' | 'PARTIALLY_PAID' | 'OVERDUE' | 'PAID';

interface KanbanColumnConfig {
  id: PaymentKanbanStage;
  title: string;
  dotColor: string;
  pillBg: string;
  pillText: string;
  borderColor: string;
  description: string;
}

const PAYMENT_KANBAN_COLUMNS: KanbanColumnConfig[] = [
  {
    id: 'UNPAID',
    title: 'Unpaid / Issued',
    dotColor: 'bg-amber-400',
    pillBg: 'bg-amber-500/10',
    pillText: 'text-amber-400',
    borderColor: 'border-amber-500/30',
    description: 'Fresh invoices pending client payment',
  },
  {
    id: 'PARTIALLY_PAID',
    title: 'Partially Paid',
    dotColor: 'bg-blue-400',
    pillBg: 'bg-blue-500/10',
    pillText: 'text-blue-400',
    borderColor: 'border-blue-500/30',
    description: 'Installments received, balance outstanding',
  },
  {
    id: 'OVERDUE',
    title: 'Overdue Follow-up',
    dotColor: 'bg-rose-500',
    pillBg: 'bg-rose-500/15',
    pillText: 'text-rose-400',
    borderColor: 'border-rose-500/40',
    description: 'Payment past credit due date requiring collection',
  },
  {
    id: 'PAID',
    title: 'Fully Paid & Cleared',
    dotColor: 'bg-emerald-400',
    pillBg: 'bg-emerald-500/10',
    pillText: 'text-emerald-400',
    borderColor: 'border-emerald-500/30',
    description: '100% reconciled in bank ledger',
  },
];

interface PaymentKanbanBoardProps {
  invoices: Invoice[];
  loading?: boolean;
  onSelectInvoice: (invoice: Invoice) => void;
  onRecordPayment: (invoice: Invoice) => void;
  onInvoiceUpdated: (updated: Invoice) => void;
}

export const PaymentKanbanBoard: React.FC<PaymentKanbanBoardProps> = ({
  invoices,
  loading = false,
  onSelectInvoice,
  onRecordPayment,
  onInvoiceUpdated: _onInvoiceUpdated,
}) => {
  const { profile } = useAuthStore();
  const userRole = profile?.role || 'VIEWER';
  const canEdit = userRole === 'ADMIN' || userRole === 'ACCOUNTS' || userRole === 'MANAGER';

  const [draggedInvoice, setDraggedInvoice] = useState<Invoice | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<PaymentKanbanStage | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);

  // Helper to categorize invoice into appropriate Payment Kanban Stage
  const getInvoiceStage = (inv: Invoice): PaymentKanbanStage => {
    const isCancelled = inv.status === 'CANCELLED';
    if (isCancelled) return 'UNPAID';

    const isPaid = (inv.paymentStatus === 'PAID') || (inv.paidAmount >= inv.grandTotal && inv.grandTotal > 0);
    if (isPaid) return 'PAID';

    const isOverdue = inv.paymentStatus === 'OVERDUE' || (inv.dueDate && new Date(inv.dueDate) < new Date());
    if (isOverdue && (inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0))) > 0) {
      return 'OVERDUE';
    }

    if (inv.paidAmount > 0 && inv.paidAmount < inv.grandTotal) {
      return 'PARTIALLY_PAID';
    }

    return 'UNPAID';
  };

  // Group invoices into columns
  const columnData = useMemo(() => {
    const map: Record<PaymentKanbanStage, Invoice[]> = {
      UNPAID: [],
      PARTIALLY_PAID: [],
      OVERDUE: [],
      PAID: [],
    };

    invoices.forEach((inv) => {
      const stage = getInvoiceStage(inv);
      map[stage].push(inv);
    });

    return map;
  }, [invoices]);

  // Aggregate stats matching reference layout (2 clusters of top KPIs)
  const stats = useMemo(() => {
    let totalReceivables = 0;
    let totalCollected = 0;
    let totalOutstanding = 0;
    let unpaidCount = 0;
    let partiallyPaidCount = 0;
    let overdueCount = 0;

    invoices.forEach((inv) => {
      if (inv.status === 'CANCELLED') return;
      const grand = inv.grandTotal || 0;
      const paid = inv.paidAmount || 0;
      const outstanding = inv.outstandingAmount ?? Math.max(0, grand - paid);

      totalReceivables += grand;
      totalCollected += paid;
      totalOutstanding += outstanding;

      const stage = getInvoiceStage(inv);
      if (stage === 'UNPAID') unpaidCount++;
      else if (stage === 'PARTIALLY_PAID') partiallyPaidCount++;
      else if (stage === 'OVERDUE') overdueCount++;
    });

    return {
      totalReceivables,
      totalCollected,
      totalOutstanding,
      unpaidCount,
      partiallyPaidCount,
      overdueCount,
    };
  }, [invoices]);

  // Drag and Drop handlers
  const handleDragStart = (e: React.DragEvent, inv: Invoice) => {
    if (!canEdit) return;
    setDraggedInvoice(inv);
    setTransitionError(null);
    e.dataTransfer.setData('text/plain', inv.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedInvoice(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, columnId: PaymentKanbanStage) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== columnId) {
      setDragOverColumn(columnId);
    }
  };

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handleDrop = async (e: React.DragEvent, targetStage: PaymentKanbanStage) => {
    e.preventDefault();
    setDragOverColumn(null);

    const invoiceId = e.dataTransfer.getData('text/plain') || draggedInvoice?.id;
    if (!invoiceId) return;

    const invoice = invoices.find(i => i.id === invoiceId);
    if (!invoice) return;

    const currentStage = getInvoiceStage(invoice);
    if (currentStage === targetStage) return;

    // Moving to PAID or PARTIALLY_PAID requires registering a payment receipt!
    if (targetStage === 'PAID' || targetStage === 'PARTIALLY_PAID') {
      onRecordPayment(invoice);
      return;
    }

    // Moving between UNPAID and OVERDUE is purely a follow-up review note
    // Provide user feedback that full status syncs automatically from the payment ledger
    setTransitionError(`Invoices transition to PAID or PARTIALLY PAID when official receipts are recorded. Click "Record Payment" to reconcile ₹${formatCurrencyINR(invoice.outstandingAmount ?? invoice.grandTotal)}.`);
  };

  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'N/A';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    } catch {
      return dateStr;
    }
  };

  return (
    <div className="space-y-5">
      {/* 1. TOP METRICS ROW: Two Clusters matching the exact layout of the reference image */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Cluster 1: Financial Receivables & Collection Metrics */}
        <div className="rounded-xl border border-border/80 bg-card/80 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Wallet className="h-4 w-4 text-solar-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Receivables & Ledger Overview
            </h3>
          </div>
          <div className="grid grid-cols-3 divide-x divide-border/60">
            {/* Metric 1 */}
            <div className="pr-3">
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground mb-1">
                <Receipt className="h-3 w-3 text-slate-400" />
                <span>Billed Total</span>
              </div>
              <div className="text-lg font-bold text-white font-mono">
                {formatCurrencyINR(stats.totalReceivables)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Active Invoices</p>
            </div>

            {/* Metric 2 */}
            <div className="px-3">
              <div className="flex items-center gap-1.5 text-xs text-emerald-400 mb-1">
                <TrendingUp className="h-3 w-3 text-emerald-400" />
                <span>Collected</span>
              </div>
              <div className="text-lg font-bold text-emerald-400 font-mono">
                {formatCurrencyINR(stats.totalCollected)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Bank Reconciled</p>
            </div>

            {/* Metric 3 */}
            <div className="pl-3">
              <div className="flex items-center gap-1.5 text-xs text-amber-400 mb-1">
                <AlertCircle className="h-3 w-3 text-amber-400" />
                <span>Outstanding</span>
              </div>
              <div className="text-lg font-bold text-amber-400 font-mono">
                {formatCurrencyINR(stats.totalOutstanding)}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Due from Clients</p>
            </div>
          </div>
        </div>

        {/* Cluster 2: Follow-up Aging & Collection Pipeline */}
        <div className="rounded-xl border border-border/80 bg-card/80 backdrop-blur-md p-4 shadow-sm">
          <div className="flex items-center gap-2 mb-3">
            <Clock className="h-4 w-4 text-blue-400" />
            <h3 className="text-xs font-bold text-white uppercase tracking-wider">
              Aging & Follow-up Queue
            </h3>
          </div>
          <div className="grid grid-cols-3 divide-x divide-border/60">
            {/* Metric 4 */}
            <div className="pr-3">
              <div className="flex items-center gap-1.5 text-xs text-amber-400 mb-1">
                <Clock className="h-3 w-3 text-amber-400" />
                <span>Unpaid</span>
              </div>
              <div className="text-xl font-bold text-white font-mono">
                {stats.unpaidCount}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Pending Payment</p>
            </div>

            {/* Metric 5 */}
            <div className="px-3">
              <div className="flex items-center gap-1.5 text-xs text-blue-400 mb-1">
                <CreditCard className="h-3 w-3 text-blue-400" />
                <span>Partially Paid</span>
              </div>
              <div className="text-xl font-bold text-blue-400 font-mono">
                {stats.partiallyPaidCount}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Installments Active</p>
            </div>

            {/* Metric 6 */}
            <div className="pl-3">
              <div className="flex items-center gap-1.5 text-xs text-rose-400 mb-1">
                <AlertTriangle className="h-3 w-3 text-rose-400" />
                <span>Overdue</span>
              </div>
              <div className="text-xl font-bold text-rose-400 font-mono">
                {stats.overdueCount}
              </div>
              <p className="text-[10px] text-muted-foreground mt-0.5">Escalated Action</p>
            </div>
          </div>
        </div>
      </div>

      {/* Error / Alert banner */}
      {transitionError && (
        <div className="p-3 bg-amber-500/15 border border-amber-500/30 rounded-xl flex items-center justify-between text-xs text-amber-200">
          <div className="flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-amber-400 shrink-0" />
            <span>{transitionError}</span>
          </div>
          <button 
            onClick={() => setTransitionError(null)}
            className="text-muted-foreground hover:text-white px-2 py-0.5"
          >
            ✕
          </button>
        </div>
      )}

      {/* 2. KANBAN BOARD COLUMNS CONTAINER */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 items-start">
        {PAYMENT_KANBAN_COLUMNS.map((col) => {
          const columnInvoices = columnData[col.id] || [];
          const isOver = dragOverColumn === col.id;
          const columnTotalValue = columnInvoices.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);

          return (
            <div
              key={col.id}
              onDragOver={(e) => handleDragOver(e, col.id)}
              onDragLeave={handleDragLeave}
              onDrop={(e) => handleDrop(e, col.id)}
              className={`flex flex-col rounded-xl border transition-all duration-200 bg-secondary/20 min-h-[580px] ${
                isOver ? 'ring-2 ring-amber-400/80 bg-secondary/40 border-amber-400/60' : 'border-border/70'
              }`}
            >
              {/* Column Header: Rounded Pill Style from Design Reference */}
              <div className="p-3 border-b border-border/60 bg-secondary/30 rounded-t-xl">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className={`h-2.5 w-2.5 rounded-full ${col.dotColor}`} />
                    <span className="text-xs font-bold text-white tracking-wide">
                      {col.title}
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${col.pillBg} ${col.pillText} border ${col.borderColor}`}>
                    {columnInvoices.length}
                  </span>
                </div>

                {/* Column Outstanding Total */}
                <div className="flex items-center justify-between text-[11px] text-muted-foreground mt-2 pt-1.5 border-t border-border/40 font-mono">
                  <span>Balance:</span>
                  <span className="font-semibold text-slate-300">
                    {formatCurrencyINR(columnTotalValue)}
                  </span>
                </div>
              </div>

              {/* Column Body: Cards Stack */}
              <div className="flex-1 p-2.5 space-y-3 overflow-y-auto max-h-[calc(100vh-320px)]">
                {loading && columnInvoices.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-12 text-muted-foreground text-xs">
                    <Loader2 className="h-5 w-5 animate-spin text-amber-500 mb-2" />
                    <span>Loading invoices...</span>
                  </div>
                ) : columnInvoices.length === 0 ? (
                  <div className="flex flex-col items-center justify-center py-10 border border-dashed border-border/50 rounded-xl text-center px-3">
                    <FolderOpen className="h-6 w-6 text-muted-foreground/40 mb-1.5" />
                    <p className="text-[11px] text-muted-foreground font-medium">No invoices in this stage</p>
                    <p className="text-[10px] text-muted-foreground/60 mt-0.5">
                      Drag here or record payments
                    </p>
                  </div>
                ) : (
                  columnInvoices.map((inv) => {
                    const isOverdue = inv.paymentStatus === 'OVERDUE' || (inv.dueDate && new Date(inv.dueDate) < new Date() && (inv.outstandingAmount ?? inv.grandTotal) > 0);
                    const percentPaid = inv.grandTotal > 0 ? Math.min(100, Math.round(((inv.paidAmount || 0) / inv.grandTotal) * 100)) : 0;
                    
                    const customerInitials = (inv.customerName || 'Client')
                      .split(' ')
                      .map(n => n[0])
                      .slice(0, 2)
                      .join('')
                      .toUpperCase();

                    return (
                      <div
                        key={inv.id}
                        draggable={canEdit}
                        onDragStart={(e) => handleDragStart(e, inv)}
                        onDragEnd={handleDragEnd}
                        onClick={() => onSelectInvoice(inv)}
                        id={`invoice-card-${inv.id}`}
                        className={`group relative rounded-xl border border-border/80 bg-card/90 hover:bg-card p-3.5 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer ${
                          canEdit ? 'cursor-grab active:cursor-grabbing hover:border-amber-500/50' : 'cursor-pointer'
                        } ${
                          draggedInvoice?.id === inv.id ? 'opacity-40 ring-2 ring-amber-400 scale-95' : ''
                        }`}
                      >
                        {/* 1. Header: Customer Name + Options Menu */}
                        <div className="flex items-start justify-between gap-2 mb-2">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              {canEdit && (
                                <div 
                                  className="p-0.5 -ml-1 text-muted-foreground/60 group-hover:text-amber-400 rounded cursor-grab active:cursor-grabbing transition-colors"
                                  title="Drag invoice to move"
                                >
                                  <GripVertical className="h-3.5 w-3.5" />
                                </div>
                              )}
                              <h4 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                                {inv.customerName || 'Customer'}
                              </h4>
                            </div>
                            <div className="flex items-center gap-1.5 pl-3 mt-0.5">
                              <span className="font-mono text-[10px] font-bold text-solar-400">
                                {inv.invoiceNumber}
                              </span>
                              {inv.customerGstin && (
                                <span className="text-[9px] font-mono text-muted-foreground truncate max-w-[100px]">
                                  • {inv.customerGstin}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectInvoice(inv);
                            }}
                            className="text-muted-foreground hover:text-white p-1 rounded-md hover:bg-secondary/60 transition-colors"
                            title="Invoice Details"
                          >
                            <MoreVertical className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        {/* Progress Bar of Payment Received */}
                        <div className="mb-2">
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground mb-1">
                            <span>Collection Progress</span>
                            <span className="font-mono font-bold text-slate-300">{percentPaid}%</span>
                          </div>
                          <div className="h-1.5 w-full bg-secondary/80 rounded-full overflow-hidden">
                            <div 
                              className={`h-full rounded-full transition-all duration-300 ${
                                percentPaid === 100 
                                  ? 'bg-emerald-400' 
                                  : percentPaid > 0 
                                    ? 'bg-blue-400' 
                                    : 'bg-muted-foreground/40'
                              }`}
                              style={{ width: `${percentPaid}%` }}
                            />
                          </div>
                        </div>

                        {/* 2. Structured Meta Rows (Assignee/Customer, Due Date) */}
                        <div className="space-y-1.5 text-xs py-1">
                          {/* Row: Customer / Account Badge */}
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <User className="h-3 w-3 text-muted-foreground" />
                              <span>Client</span>
                            </span>
                            <div className="flex items-center gap-1.5">
                              <span className="h-5 w-5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[9px] flex items-center justify-center border border-blue-500/30">
                                {customerInitials}
                              </span>
                              <span className="font-medium text-slate-200 text-[11px] truncate max-w-[120px]">
                                {inv.customerName || 'Direct'}
                              </span>
                            </div>
                          </div>

                          {/* Row: Due Date with Overdue Indicator */}
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="flex items-center gap-1.5 text-muted-foreground">
                              <Calendar className="h-3 w-3 text-muted-foreground" />
                              <span>Due Date</span>
                            </span>
                            <span className={`font-mono text-[11px] font-medium flex items-center gap-1 ${
                              isOverdue ? 'text-rose-400 font-bold' : 'text-slate-300'
                            }`}>
                              {isOverdue && <AlertTriangle className="h-3 w-3 text-rose-400 shrink-0" />}
                              <span>{formatDate(inv.dueDate)}</span>
                            </span>
                          </div>
                        </div>

                        {/* Financial Amounts Breakdown (Total, Paid, Outstanding) */}
                        <div className="pt-2 border-t border-border/40 mt-1 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-muted-foreground">Grand Total:</span>
                            <span className="font-mono text-slate-200">{formatCurrencyINR(inv.grandTotal)}</span>
                          </div>
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="text-emerald-400">Paid Amount:</span>
                            <span className="font-mono text-emerald-400">{formatCurrencyINR(inv.paidAmount || 0)}</span>
                          </div>
                          <div className="flex items-center justify-between text-xs font-bold pt-1 border-t border-border/30">
                            <span className={inv.outstandingAmount > 0 ? 'text-amber-400' : 'text-slate-400'}>
                              Balance Due:
                            </span>
                            <span className="font-mono text-amber-400 flex items-center">
                              <IndianRupee className="h-3 w-3 -mr-0.5" />
                              <span>{formatCurrencyINR(inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0))).replace('₹', '')}</span>
                            </span>
                          </div>
                        </div>

                        {/* Card Action Buttons: Record Payment & View */}
                        <div className="flex items-center gap-1.5 pt-2.5 mt-2 border-t border-border/50">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              onSelectInvoice(inv);
                            }}
                            className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded bg-secondary/80 hover:bg-secondary text-slate-300 hover:text-white text-[11px] font-medium transition-colors"
                          >
                            <Eye className="h-3 w-3" />
                            <span>View</span>
                          </button>

                          {(inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0))) > 0 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRecordPayment(inv);
                              }}
                              className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-[11px] transition-colors shadow-xs"
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>Collect</span>
                            </button>
                          )}

                          {(inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0))) <= 0 && (
                            <div className="flex-1 flex items-center justify-center gap-1 py-1 px-2 rounded bg-emerald-500/10 text-emerald-400 text-[11px] font-semibold border border-emerald-500/20">
                              <CheckCircle2 className="h-3 w-3" />
                              <span>Cleared</span>
                            </div>
                          )}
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
  );
};
