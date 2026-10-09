import React, { useState, useEffect } from 'react';
import { 
  FileText, 
  Plus, 
  Search, 
  Calculator, 
  Eye, 
  Edit3, 
  Layers, 
  CheckCircle2, 
  Clock, 
  XCircle, 
  FileSpreadsheet, 
  RefreshCw,
  ShoppingBag,
  TrendingUp
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { Quotation, QuotationStatus, QuotationTemplate, SalesOrder } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { QuotationFormModal } from './components/QuotationFormModal';
import { QuotationPreviewModal } from './components/QuotationPreviewModal';
import { QuotationTemplatesModal } from './components/QuotationTemplatesModal';
import { QuotationStatusModal } from './components/QuotationStatusModal';

export const QuotationsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [templates, setTemplates] = useState<QuotationTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'ALL' | QuotationStatus>('ALL');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);

  const [previewingQuotation, setPreviewingQuotation] = useState<Quotation | null>(null);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState<boolean>(false);

  const [statusTargetQuotation, setStatusTargetQuotation] = useState<Quotation | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [quotes, tmpls] = await Promise.all([
        quotationService.getQuotations(orgId),
        quotationService.getTemplates(orgId),
      ]);
      setQuotations(quotes);
      setTemplates(tmpls);
    } catch (err: any) {
      console.error('Failed to load quotations:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [orgId]);

  const handleStatusUpdated = (updated: Quotation, createdSalesOrder?: SalesOrder) => {
    setQuotations(prev => prev.map(q => q.id === updated.id ? updated : q));
    if (createdSalesOrder) {
      setNotification({
        message: `Quotation #${updated.quotationNumber} accepted! Sales Order #${createdSalesOrder.salesOrderNumber} created successfully.`,
        type: 'success',
      });
    } else {
      setNotification({
        message: `Quotation #${updated.quotationNumber} status updated to ${updated.status}.`,
        type: 'info',
      });
    }
    setTimeout(() => setNotification(null), 6000);
  };

  const handleFormSuccess = (savedQuotation: Quotation) => {
    loadData();
    setNotification({
      message: `Quotation #${savedQuotation.quotationNumber} saved successfully.`,
      type: 'success',
    });
    setTimeout(() => setNotification(null), 5000);
  };

  // KPIs
  const totalCount = quotations.length;
  const activeCount = quotations.filter(q => ['DRAFT', 'SENT', 'UNDER_REVIEW'].includes(q.status)).length;
  const acceptedQuotations = quotations.filter(q => q.status === 'ACCEPTED');
  const acceptedValue = acceptedQuotations.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
  const conversionRate = totalCount > 0 ? Math.round((acceptedQuotations.length / totalCount) * 100) : 0;

  // Filtered
  const filteredQuotations = quotations.filter(q => {
    const matchesTab = activeTab === 'ALL' || q.status === activeTab;
    const matchesSearch = 
      q.quotationNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      q.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (q.assignedSalespersonName && q.assignedSalespersonName.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesTab && matchesSearch;
  });

  const getStatusBadge = (status: QuotationStatus) => {
    switch (status) {
      case 'DRAFT':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-slate-500/10 text-slate-400 border border-slate-500/20">
            DRAFT
          </span>
        );
      case 'SENT':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-blue-500/10 text-blue-400 border border-blue-500/20">
            SENT
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-amber-500/10 text-amber-400 border border-amber-500/20">
            UNDER REVIEW
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 flex items-center gap-1 w-fit">
            <CheckCircle2 className="h-3 w-3" />
            <span>ACCEPTED</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-red-500/10 text-red-400 border border-red-500/20 flex items-center gap-1 w-fit">
            <XCircle className="h-3 w-3" />
            <span>REJECTED</span>
          </span>
        );
      case 'EXPIRED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-500/10 text-purple-400 border border-purple-500/20">
            EXPIRED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-zinc-500/10 text-zinc-400 border border-zinc-500/20">
            CANCELLED
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-3 rounded-lg border flex items-center justify-between text-xs animate-in slide-in-from-top-2 duration-200 ${
          notification.type === 'success' 
            ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-400' 
            : 'bg-blue-500/10 border-blue-500/30 text-blue-400'
        }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4" />
            <span className="font-medium">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="opacity-70 hover:opacity-100">
            ✕
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="h-6 w-6 text-solar-500" />
            Solar Engineering Quotations (CPQ)
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Configure, Price & Quote: Multi-item BOM, composite GST (13.8%), brand templates, verified calculations, and PDF generation.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Templates CTA */}
          <button
            onClick={() => setIsTemplatesModalOpen(true)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-xs border border-border transition-colors"
          >
            <Layers className="h-4 w-4 text-solar-400" />
            <span>Quotation Templates</span>
          </button>

          {/* New Quotation CTA */}
          <button
            onClick={() => {
              setEditingQuotation(null);
              setIsFormOpen(true);
            }}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-all"
          >
            <Plus className="h-4 w-4" />
            <span>New Quotation / BOM</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Total Quotations</span>
            <FileSpreadsheet className="h-4 w-4 text-solar-400" />
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">{totalCount}</div>
          <div className="text-[10px] text-muted-foreground mt-1">All time commercial proposals</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Active Pipeline</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <div className="text-2xl font-bold text-amber-400 font-mono">{activeCount}</div>
          <div className="text-[10px] text-muted-foreground mt-1">Draft, Sent & Under Review</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Accepted Order Value</span>
            <TrendingUp className="h-4 w-4 text-emerald-400" />
          </div>
          <div className="text-2xl font-bold text-emerald-400 font-mono">
            {formatCurrencyINR(acceptedValue)}
          </div>
          <div className="text-[10px] text-muted-foreground mt-1">{acceptedQuotations.length} quotes converted</div>
        </div>

        <div className="p-4 rounded-xl border border-border bg-card/60 backdrop-blur-md">
          <div className="flex items-center justify-between text-muted-foreground mb-1">
            <span className="text-xs">Conversion Rate</span>
            <CheckCircle2 className="h-4 w-4 text-solar-500" />
          </div>
          <div className="text-2xl font-bold text-foreground font-mono">{conversionRate}%</div>
          <div className="text-[10px] text-muted-foreground mt-1">Quotation to Sales Order conversion</div>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        {/* Controls Bar */}
        <div className="p-4 border-b border-border flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
              <input
                type="text"
                placeholder="Search by quote #, customer, or salesperson..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
              />
            </div>
            <button
              onClick={loadData}
              title="Refresh"
              className="p-2 rounded-md bg-secondary text-muted-foreground hover:text-foreground transition-colors"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>

          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calculator className="h-3.5 w-3.5 text-solar-400" />
            <span>Standard Composite Supply (13.8% GST)</span>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-border/60 bg-secondary/30 overflow-x-auto text-xs">
          {(['ALL', 'DRAFT', 'SENT', 'UNDER_REVIEW', 'ACCEPTED', 'REJECTED', 'EXPIRED', 'CANCELLED'] as const).map(tab => (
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

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-semibold">Quotation #</th>
                <th className="py-3 px-4 font-semibold">Customer & Installation</th>
                <th className="py-3 px-4 font-semibold">Salesperson</th>
                <th className="py-3 px-4 font-semibold">Valid Until</th>
                <th className="py-3 px-4 font-semibold text-right">Subtotal</th>
                <th className="py-3 px-4 font-semibold text-right">Tax (GST)</th>
                <th className="py-3 px-4 font-semibold text-right">Grand Total</th>
                <th className="py-3 px-4 font-semibold">Status</th>
                <th className="py-3 px-4 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {loading && quotations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-muted-foreground">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-solar-500" />
                    <span>Loading quotations from Firestore...</span>
                  </td>
                </tr>
              ) : filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-12 text-center text-muted-foreground">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40 text-solar-400" />
                    <p className="text-sm font-medium text-foreground">No quotations found</p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {searchQuery ? 'Try matching another search query' : 'Create your first quotation using the button above'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((q) => (
                  <tr key={q.id} className="hover:bg-secondary/40 transition-colors">
                    <td className="py-3 px-4 font-mono font-bold text-solar-400">
                      {q.quotationNumber}
                      {q.salesOrderId && (
                        <div className="flex items-center gap-1 text-[10px] text-emerald-400 mt-0.5 font-sans">
                          <ShoppingBag className="h-3 w-3" />
                          <span>SO Linked</span>
                        </div>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-semibold text-foreground">{q.customerName}</div>
                      <div className="text-[11px] text-muted-foreground font-mono">{q.customerPhone}</div>
                    </td>
                    <td className="py-3 px-4 text-muted-foreground">
                      {q.assignedSalespersonName}
                    </td>
                    <td className="py-3 px-4 font-mono text-muted-foreground">
                      {q.validUntil}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                      {formatCurrencyINR(q.subtotal)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-muted-foreground">
                      {formatCurrencyINR(q.totalTax)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-bold text-solar-400">
                      {formatCurrencyINR(q.grandTotal)}
                    </td>
                    <td className="py-3 px-4">
                      {getStatusBadge(q.status)}
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="flex items-center justify-end gap-1.5">
                        {/* Preview / PDF CTA */}
                        <button
                          onClick={() => setPreviewingQuotation(q)}
                          title="Preview & Print PDF"
                          className="p-1.5 rounded bg-secondary hover:bg-solar-500 hover:text-slate-950 text-foreground transition-colors"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>

                        {/* Edit CTA (Draft or Under Review) */}
                        {['DRAFT', 'UNDER_REVIEW'].includes(q.status) && (
                          <button
                            onClick={() => {
                              setEditingQuotation(q);
                              setIsFormOpen(true);
                            }}
                            title="Edit Quotation"
                            className="p-1.5 rounded bg-secondary hover:bg-amber-500 hover:text-slate-950 text-foreground transition-colors"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                          </button>
                        )}

                        {/* Status Change CTA */}
                        <button
                          onClick={() => setStatusTargetQuotation(q)}
                          className="px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-foreground font-medium text-[11px] border border-border transition-colors"
                        >
                          Status
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Quotation Form Modal */}
      {isFormOpen && (
        <QuotationFormModal
          isOpen={isFormOpen}
          onClose={() => {
            setIsFormOpen(false);
            setEditingQuotation(null);
          }}
          onSuccess={handleFormSuccess}
          quotationToEdit={editingQuotation}
        />
      )}

      {/* PDF Document Preview Modal */}
      {previewingQuotation && (
        <QuotationPreviewModal
          isOpen={Boolean(previewingQuotation)}
          onClose={() => setPreviewingQuotation(null)}
          quotation={previewingQuotation}
          template={templates.find(t => t.id === previewingQuotation.templateId) || templates[0]}
          onAcceptClick={() => {
            const target = previewingQuotation;
            setPreviewingQuotation(null);
            setStatusTargetQuotation(target);
          }}
        />
      )}

      {/* Quotation Templates Management Modal */}
      {isTemplatesModalOpen && (
        <QuotationTemplatesModal
          isOpen={isTemplatesModalOpen}
          onClose={() => {
            setIsTemplatesModalOpen(false);
            loadData();
          }}
        />
      )}

      {/* Status Update Modal */}
      {statusTargetQuotation && (
        <QuotationStatusModal
          isOpen={Boolean(statusTargetQuotation)}
          onClose={() => setStatusTargetQuotation(null)}
          quotation={statusTargetQuotation}
          onStatusUpdated={handleStatusUpdated}
        />
      )}
    </div>
  );
};
