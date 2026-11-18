import React, { useState, useMemo } from 'react';
import { 
  Quotation, 
  QuotationStatus, 
  SalesOrder 
} from '@/types';
import { 
  Calendar, 
  AlertCircle, 
  Clock, 
  Sparkles, 
  ShieldAlert, 
  Loader2, 
  FolderOpen,
  GripVertical,
  Eye,
  Edit3,
  ShoppingBag,
  Flag,
  ListTodo,
  CheckCircle2,
  User,
  MoreVertical,
  FileCheck2
} from 'lucide-react';
import { quotationService } from '@/services/quotationService';
import { useAuthStore } from '@/stores/useAuthStore';
import { formatCurrencyINR } from '@/lib/utils';

export interface QuotationKanbanColumnDef {
  status: QuotationStatus;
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

export const QUOTATION_KANBAN_COLUMNS: QuotationKanbanColumnDef[] = [
  {
    status: 'DRAFT',
    label: 'Draft',
    description: 'BOM configuration & pricing',
    colorClass: {
      bg: 'bg-slate-500/5',
      border: 'border-slate-500/20',
      badge: 'bg-slate-500/20 text-slate-300 border-slate-500/30',
      headerBg: 'bg-slate-900/50',
      accent: 'text-slate-400',
    },
  },
  {
    status: 'SENT',
    label: 'Sent',
    description: 'Submitted to prospective customer',
    colorClass: {
      bg: 'bg-blue-500/5',
      border: 'border-blue-500/20',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      headerBg: 'bg-blue-950/40',
      accent: 'text-blue-400',
    },
  },
  {
    status: 'UNDER_REVIEW',
    label: 'Under Review',
    description: 'Technical negotiation & subsidy review',
    colorClass: {
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/20',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      headerBg: 'bg-amber-950/40',
      accent: 'text-amber-400',
    },
  },
  {
    status: 'ACCEPTED',
    label: 'Accepted',
    description: 'Confirmed order & SO converted',
    colorClass: {
      bg: 'bg-emerald-500/5',
      border: 'border-emerald-500/20',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      headerBg: 'bg-emerald-950/40',
      accent: 'text-emerald-400',
    },
  },
  {
    status: 'REJECTED',
    label: 'Rejected',
    description: 'Declined or dropped by client',
    colorClass: {
      bg: 'bg-rose-500/5',
      border: 'border-rose-500/20',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      headerBg: 'bg-rose-950/40',
      accent: 'text-rose-400',
    },
  },
  {
    status: 'EXPIRED',
    label: 'Expired',
    description: 'Quote pricing validity elapsed',
    colorClass: {
      bg: 'bg-purple-500/5',
      border: 'border-purple-500/20',
      badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      headerBg: 'bg-purple-950/40',
      accent: 'text-purple-400',
    },
  },
  {
    status: 'CANCELLED',
    label: 'Cancelled',
    description: 'Withdrawn proposal',
    colorClass: {
      bg: 'bg-zinc-500/5',
      border: 'border-zinc-500/20',
      badge: 'bg-zinc-500/20 text-zinc-300 border-zinc-500/30',
      headerBg: 'bg-zinc-950/40',
      accent: 'text-zinc-400',
    },
  },
];

export const PERMITTED_QUOTATION_TRANSITIONS: Record<QuotationStatus, QuotationStatus[]> = {
  DRAFT: ['SENT', 'PENDING_ADMIN_APPROVAL', 'CANCELLED'],
  PENDING_ADMIN_APPROVAL: ['APPROVED', 'CHANGES_REQUESTED', 'CANCELLED'],
  CHANGES_REQUESTED: ['DRAFT', 'PENDING_ADMIN_APPROVAL', 'CANCELLED'],
  APPROVED: ['SENT', 'CANCELLED'],
  SENT: ['UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
  UNDER_REVIEW: ['ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'],
  ACCEPTED: [], // Terminal — converts to Sales Order
  REJECTED: ['DRAFT'], // Allow re-opening / revision
  EXPIRED: ['DRAFT'], // Allow refresh
  CANCELLED: [],
};

interface QuotationKanbanBoardProps {
  quotations: Quotation[];
  loading?: boolean;
  onPreviewQuotation: (quotation: Quotation) => void;
  onEditQuotation: (quotation: Quotation) => void;
  onRequestStatusModal: (quotation: Quotation) => void;
  onStatusUpdated: (updated: Quotation, createdSalesOrder?: SalesOrder) => void;
}

export const QuotationKanbanBoard: React.FC<QuotationKanbanBoardProps> = ({
  quotations,
  loading = false,
  onPreviewQuotation,
  onEditQuotation,
  onRequestStatusModal,
  onStatusUpdated,
}) => {
  const { hasPermission, role, profile, user } = useAuthStore();
  const canEdit = 
    hasPermission('QUOTATION_CREATE') || 
    role === 'ADMIN' || 
    role === 'SALES' ||
    profile?.role === 'ADMIN';

  // Dragging State
  const [draggedQuote, setDraggedQuote] = useState<Quotation | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<QuotationStatus | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [updatingQuoteId, setUpdatingQuoteId] = useState<string | null>(null);

  // Group quotations by status into columns
  const columnData = useMemo(() => {
    const map = new Map<QuotationStatus, Quotation[]>();
    QUOTATION_KANBAN_COLUMNS.forEach((col) => {
      map.set(col.status, []);
    });

    quotations.forEach((q) => {
      const list = map.get(q.status);
      if (list) {
        list.push(q);
      } else {
        const defaultList = map.get('DRAFT');
        defaultList?.push(q);
      }
    });

    return map;
  }, [quotations]);

  // Compute total value per column
  const columnValues = useMemo(() => {
    const map = new Map<QuotationStatus, number>();
    QUOTATION_KANBAN_COLUMNS.forEach((col) => {
      const items = columnData.get(col.status) || [];
      const total = items.reduce((sum, item) => sum + (Number(item.grandTotal) || 0), 0);
      map.set(col.status, total);
    });
    return map;
  }, [columnData]);

  // Top KPI metrics modeled from design reference:
  // Low Value, Medium Value, High Value | Total Quotes, Accepted Orders, Under Review
  const metrics = useMemo(() => {
    let lowValue = 0; // < 1 Lakh
    let mediumValue = 0; // 1L - 5L
    let highValue = 0; // > 5 Lakhs
    let accepted = 0;
    let underReview = 0;

    quotations.forEach((q) => {
      const val = Number(q.grandTotal) || 0;
      if (val < 100000) lowValue++;
      else if (val <= 500000) mediumValue++;
      else highValue++;

      if (q.status === 'ACCEPTED') accepted++;
      if (q.status === 'UNDER_REVIEW') underReview++;
    });

    return {
      lowValue,
      mediumValue,
      highValue,
      total: quotations.length,
      accepted,
      underReview,
    };
  }, [quotations]);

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

  const isPermitted = (from: QuotationStatus, to: QuotationStatus): boolean => {
    if (from === to) return true;
    const allowed = PERMITTED_QUOTATION_TRANSITIONS[from];
    return allowed ? allowed.includes(to) : false;
  };

  // Drag Event Handlers
  const handleDragStart = (e: React.DragEvent, quote: Quotation) => {
    if (!canEdit) {
      e.preventDefault();
      setTransitionError('Permission denied: QUOTATION_CREATE permission required to move quotations.');
      return;
    }
    setDraggedQuote(quote);
    setTransitionError(null);
    e.dataTransfer.setData('text/plain', quote.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedQuote(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: QuotationStatus) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDragLeave = (_e: React.DragEvent, colStatus: QuotationStatus) => {
    if (dragOverColumn === colStatus) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: QuotationStatus) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverColumn(null);

    const quote = draggedQuote;
    setDraggedQuote(null);

    if (!quote) return;
    if (quote.status === targetStatus) return;

    if (!canEdit) {
      setTransitionError('Permission denied: Sales or Admin role required.');
      return;
    }

    if (!isPermitted(quote.status, targetStatus)) {
      const allowedNext = PERMITTED_QUOTATION_TRANSITIONS[quote.status] || [];
      setTransitionError(
        `Invalid Transition: Cannot move quote ${quote.quotationNumber} from "${quote.status}" to "${targetStatus}". Permitted stages: ${allowedNext.join(', ') || 'None (terminal)'}`
      );
      return;
    }

    // Modal workflows: ACCEPTED (triggers Sales Order creation) or REJECTED (requires reason)
    if (targetStatus === 'ACCEPTED' || targetStatus === 'REJECTED') {
      onRequestStatusModal(quote);
      return;
    }

    // Direct transition
    await executeQuotationTransition(quote, targetStatus);
  };

  const executeQuotationTransition = async (quote: Quotation, targetStatus: QuotationStatus) => {
    setUpdatingQuoteId(quote.id);
    setTransitionError(null);

    try {
      const result = await quotationService.updateQuotationStatus(
        quote.id,
        targetStatus,
        { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Rep' }
      );
      onStatusUpdated(result.quotation, result.salesOrder);
    } catch (err: unknown) {
      console.error('Error updating quotation stage:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update quotation stage.';
      setTransitionError(msg);
    } finally {
      setUpdatingQuoteId(null);
    }
  };

  const handleAccessibleMove = (quote: Quotation, targetStatus: QuotationStatus) => {
    if (!canEdit) {
      setTransitionError('Permission denied to update quotation status.');
      return;
    }

    if (quote.status === targetStatus) return;

    if (!isPermitted(quote.status, targetStatus)) {
      const allowedNext = PERMITTED_QUOTATION_TRANSITIONS[quote.status] || [];
      setTransitionError(
        `Invalid Transition: Cannot move quote ${quote.quotationNumber} to "${targetStatus}". Permitted: ${allowedNext.join(', ')}`
      );
      return;
    }

    if (targetStatus === 'ACCEPTED' || targetStatus === 'REJECTED') {
      onRequestStatusModal(quote);
      return;
    }

    executeQuotationTransition(quote, targetStatus);
  };

  return (
    <div className="space-y-4">
      {/* Top Metrics Row — Adapted from Design Reference KPI Layout */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* 1. Low Value (<1L) */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Flag className="h-3.5 w-3.5 text-emerald-400 fill-emerald-400/20" />
            <span>Under ₹1 Lakh</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.lowValue}</div>
        </div>

        {/* 2. Medium Value (1L - 5L) */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Flag className="h-3.5 w-3.5 text-amber-400 fill-amber-400/20" />
            <span>₹1L - ₹5 Lakhs</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.mediumValue}</div>
        </div>

        {/* 3. High Value (>5L) */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <Flag className="h-3.5 w-3.5 text-rose-400 fill-rose-400/20" />
            <span>Above ₹5 Lakhs</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.highValue}</div>
        </div>

        {/* 4. Total Proposals */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <ListTodo className="h-3.5 w-3.5 text-blue-400" />
            <span>Total Quotes</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.total}</div>
        </div>

        {/* 5. Accepted / Converted */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground font-medium mb-1">
            <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
            <span>Accepted (SO)</span>
          </div>
          <div className="text-2xl font-bold font-mono text-white tracking-tight">{metrics.accepted}</div>
        </div>

        {/* 6. Under Review */}
        <div className="p-3.5 rounded-xl border border-border/80 bg-card/70 backdrop-blur-md shadow-xs flex flex-col justify-between">
          <div className="flex items-center gap-1.5 text-xs text-amber-300 font-medium mb-1">
            <Clock className="h-3.5 w-3.5 text-amber-400" />
            <span>Under Review</span>
          </div>
          <div className="text-2xl font-bold font-mono text-amber-400 tracking-tight">{metrics.underReview}</div>
        </div>
      </div>

      {/* Top Banner: Drag and Drop Instructions & Live Sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-card/60 border border-border/80 text-xs backdrop-blur-md">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-amber-500/10 text-amber-400 border border-amber-500/20">
            <GripVertical className="h-4 w-4" />
          </div>
          <div>
            <span className="font-bold text-white">Commercial Quotations Pipeline: </span>
            <span className="text-muted-foreground">
              Drag quotation cards between status columns. Moving to "Accepted" triggers Sales Order creation.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {loading && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-solar-500/15 border border-solar-500/30 text-solar-300 font-semibold text-[11px] animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin text-solar-400" />
              <span>Syncing quotations...</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground font-medium">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> Permitted Move
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-400"></span> Restricted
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
              <p className="font-bold text-rose-200">Quotation Transition Notice</p>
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

      {/* Permission Info Header when user has read-only access */}
      {!canEdit && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Read-only view: QUOTATION_CREATE permission required to move quotations between stages.</span>
        </div>
      )}

      {/* Kanban Board Horizontal Scroll Container */}
      <div className="overflow-x-auto pb-4 pt-1 custom-scrollbar">
        <div className="flex items-start gap-3.5 min-w-[1750px] px-0.5">
          {QUOTATION_KANBAN_COLUMNS.map((column) => {
            const columnQuotes = columnData.get(column.status) || [];
            const totalValue = columnValues.get(column.status) || 0;
            const isTargeted = dragOverColumn === column.status;
            const isPermittedTarget = 
              draggedQuote && 
              draggedQuote.status !== column.status && 
              isPermitted(draggedQuote.status, column.status);
            const isDisallowedTarget = 
              draggedQuote && 
              draggedQuote.status !== column.status && 
              !isPermittedTarget;

            return (
              <div
                key={column.status}
                onDragOver={(e) => handleDragOver(e, column.status)}
                onDragLeave={(e) => handleDragLeave(e, column.status)}
                onDrop={(e) => handleDrop(e, column.status)}
                className={`w-[290px] shrink-0 rounded-2xl border transition-all duration-200 flex flex-col max-h-[calc(100vh-230px)] shadow-lg backdrop-blur-md ${
                  column.colorClass.border
                } ${
                  isTargeted && isPermittedTarget
                    ? 'border-solar-400 ring-2 ring-solar-400/40 bg-solar-500/10 scale-[1.01]'
                    : isTargeted && isDisallowedTarget
                    ? 'border-rose-500 ring-2 ring-rose-500/40 bg-rose-500/10'
                    : isPermittedTarget
                    ? 'border-solar-500/40 bg-solar-500/5'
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
                        {columnQuotes.length}
                      </span>
                    </div>

                    <div className="text-[11px] font-bold text-solar-400 font-mono">
                      {formatCurrencyINR(totalValue)}
                    </div>
                  </div>

                  <p className="text-[10px] text-muted-foreground truncate">
                    {column.description}
                  </p>

                  {/* Drag drop hint indicator */}
                  {isPermittedTarget && (
                    <div className="text-[9px] font-bold text-solar-400 bg-solar-500/15 border border-solar-500/30 rounded px-1.5 py-0.5 text-center flex items-center justify-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      <span>{column.status === 'ACCEPTED' ? 'Drop to convert to Sales Order' : 'Drop to move here'}</span>
                    </div>
                  )}
                  {isTargeted && isDisallowedTarget && (
                    <div className="text-[9px] font-bold text-rose-400 bg-rose-500/20 border border-rose-500/40 rounded px-1.5 py-0.5 text-center">
                      Invalid transition from {draggedQuote?.status}
                    </div>
                  )}
                </div>

                {/* Column Cards Container */}
                <div 
                  onDragOver={(e) => handleDragOver(e, column.status)}
                  onDrop={(e) => handleDrop(e, column.status)}
                  className="p-2.5 overflow-y-auto space-y-2.5 flex-1 min-h-[300px]"
                >
                  {/* Active Drop Target Area */}
                  {isTargeted && isPermittedTarget && (
                    <div className="p-3 border-2 border-dashed border-solar-400 bg-solar-500/20 text-solar-300 rounded-xl flex items-center justify-center gap-2 text-xs font-bold animate-pulse shadow-md">
                      <Sparkles className="h-4 w-4 text-solar-400" />
                      <span>Drop quote into {column.label}</span>
                    </div>
                  )}

                  {columnQuotes.length === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center text-center p-4 border border-dashed border-border/60 rounded-xl bg-secondary/10">
                      <FolderOpen className="h-6 w-6 text-muted-foreground/40 mb-1.5" />
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        No quotes in {column.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                        {isPermittedTarget ? 'Drag here to advance' : 'Stage is empty'}
                      </p>
                    </div>
                  ) : (
                    columnQuotes.map((quote) => {
                      const isUpdating = updatingQuoteId === quote.id;
                      const allowedTransitions = PERMITTED_QUOTATION_TRANSITIONS[quote.status] || [];
                      const isExpired = quote.validUntil && 
                        new Date(quote.validUntil) < new Date() && 
                        !['ACCEPTED', 'REJECTED', 'CANCELLED'].includes(quote.status);

                      const assigneeInitials = (quote.assignedSalespersonName || 'Unassigned')
                        .split(' ')
                        .map(n => n[0])
                        .slice(0, 2)
                        .join('')
                        .toUpperCase();

                      return (
                        <div
                          key={quote.id}
                          draggable={canEdit && !isUpdating}
                          onDragStart={(e) => handleDragStart(e, quote)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onPreviewQuotation(quote)}
                          id={`quotation-card-${quote.id}`}
                          className={`group relative rounded-xl border border-border/80 bg-card/90 hover:bg-card p-3.5 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer ${
                            canEdit ? 'cursor-grab active:cursor-grabbing hover:border-amber-500/50' : 'cursor-pointer'
                          } ${
                            draggedQuote?.id === quote.id ? 'opacity-40 ring-2 ring-amber-400 scale-95' : ''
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

                          {/* 1. Header: Customer Name & Quick Preview (Matching Design Reference Top Row) */}
                          <div className="flex items-start justify-between gap-2 mb-2">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-1.5">
                                {canEdit && (
                                  <div 
                                    className="p-0.5 -ml-1 text-muted-foreground/60 group-hover:text-amber-400 rounded cursor-grab active:cursor-grabbing transition-colors"
                                    title="Drag quote to move between stages"
                                  >
                                    <GripVertical className="h-3.5 w-3.5" />
                                  </div>
                                )}
                                <h4 className="text-xs font-bold text-white group-hover:text-amber-400 transition-colors truncate">
                                  {quote.customerName}
                                </h4>
                              </div>
                              <div className="flex items-center gap-1.5 pl-3 mt-0.5">
                                <span className="font-mono text-[10px] font-bold text-solar-400">
                                  {quote.quotationNumber}
                                </span>
                                {quote.salesOrderId && (
                                  <span className="px-1.5 py-0.2 rounded text-[8px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 flex items-center gap-0.5">
                                    <ShoppingBag className="h-2.5 w-2.5" />
                                    <span>SO Linked</span>
                                  </span>
                                )}
                              </div>
                            </div>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onRequestStatusModal(quote);
                              }}
                              className="text-muted-foreground hover:text-white p-1 rounded-md hover:bg-secondary/60 transition-colors"
                              title="Update Status / Convert to SO"
                            >
                              <MoreVertical className="h-3.5 w-3.5" />
                            </button>
                          </div>

                          {/* 2. Structured Meta Rows (Capacity/Items, Assignee, Valid Until) */}
                          <div className="space-y-1.5 text-xs py-1">
                            {/* Row: System Capacity / BOM items */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <FileCheck2 className="h-3 w-3 text-muted-foreground" />
                                <span>BOM Items</span>
                              </span>
                              <span className="font-medium text-slate-200 text-[11px]">
                                {quote.items?.length || 0} Components
                              </span>
                            </div>

                            {/* Row: Salesperson with Avatar Badge */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <User className="h-3 w-3 text-muted-foreground" />
                                <span>Salesperson</span>
                              </span>
                              <div className="flex items-center gap-1.5">
                                <span className="h-5 w-5 rounded-full bg-blue-500/20 text-blue-300 font-bold text-[9px] flex items-center justify-center border border-blue-500/30">
                                  {assigneeInitials}
                                </span>
                                <span className="font-medium text-slate-200 text-[11px] truncate max-w-[120px]">
                                  {quote.assignedSalespersonName || 'Unassigned'}
                                </span>
                              </div>
                            </div>

                            {/* Row: Valid Until Date */}
                            <div className="flex items-center justify-between text-[11px]">
                              <span className="flex items-center gap-1.5 text-muted-foreground">
                                <Calendar className="h-3 w-3 text-muted-foreground" />
                                <span>Valid Until</span>
                              </span>
                              <span className={`font-mono text-[11px] font-medium ${
                                isExpired 
                                  ? 'text-rose-400 font-bold flex items-center gap-1' 
                                  : 'text-slate-300'
                              }`}>
                                {isExpired && <AlertCircle className="h-2.5 w-2.5" />}
                                {formatDate(quote.validUntil)}
                              </span>
                            </div>
                          </div>

                          {/* Composite GST Indicator & Subtotal */}
                          <div className="flex items-center justify-between text-[10px] text-muted-foreground bg-secondary/40 px-2 py-1 rounded border border-border/50 my-1.5 font-mono">
                            <span>Subtotal: {formatCurrencyINR(quote.subtotal || 0)}</span>
                            <span>GST: {formatCurrencyINR(quote.totalTax || 0)}</span>
                          </div>

                          {/* Grand Total Financials */}
                          <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-border/40 mb-1">
                            <span className="text-[10px] text-muted-foreground font-medium">Grand Total</span>
                            <div className="flex items-center gap-0.5 font-mono text-xs font-bold text-solar-400">
                              <span>{formatCurrencyINR(quote.grandTotal || 0)}</span>
                            </div>
                          </div>

                          {/* Card Footer: Quick Accessible Stage Mover & Open Preview CTA */}
                          <div 
                            className="pt-2 border-t border-border/40 flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Accessible stage switcher dropdown */}
                            {canEdit && allowedTransitions.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] text-muted-foreground">Move:</span>
                                <select
                                  aria-label={`Move stage for quote ${quote.quotationNumber}`}
                                  value=""
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleAccessibleMove(quote, e.target.value as QuotationStatus);
                                    }
                                  }}
                                  className="text-[9px] font-semibold bg-secondary/80 hover:bg-secondary text-foreground rounded px-1.5 py-0.5 border border-border focus:outline-none focus:ring-1 focus:ring-solar-500 cursor-pointer"
                                >
                                  <option value="">Next stage...</option>
                                  {allowedTransitions.map((target) => (
                                    <option key={target} value={target}>
                                      ➔ {target}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <span className="text-[9px] text-muted-foreground italic">
                                {quote.status === 'ACCEPTED' ? 'Order Converted' : quote.status === 'CANCELLED' ? 'Withdrawn' : 'Terminal stage'}
                              </span>
                            )}

                            <div className="flex items-center gap-1">
                              {/* Edit Quotation (if Draft) */}
                              {quote.status === 'DRAFT' && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onEditQuotation(quote);
                                  }}
                                  className="p-1 rounded text-amber-400 hover:text-white hover:bg-amber-500/30 transition-colors"
                                  title="Edit Quotation / BOM"
                                >
                                  <Edit3 className="h-3 w-3" />
                                </button>
                              )}

                              {/* Preview / PDF */}
                              <button
                                type="button"
                                onClick={() => onPreviewQuotation(quote)}
                                className="text-[10px] font-bold text-solar-400 hover:text-solar-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform ml-1"
                              >
                                <Eye className="h-3 w-3" />
                                <span>Preview</span>
                              </button>
                            </div>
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
