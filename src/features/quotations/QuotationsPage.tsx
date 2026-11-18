import React, { useState, useEffect, useMemo, useCallback } from 'react';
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
  TrendingUp,
  Download
} from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { crmService } from '@/services/crmService';
import { Quotation, QuotationStatus, QuotationTemplate, SalesOrder, Lead } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';
import { useDebounce } from '@/lib/useDebounce';
import { downloadQuotationPDF } from '@/services/quotationPdfService';
import { QuotationFormModal } from './components/QuotationFormModal';
import { QuotationPreviewModal } from './components/QuotationPreviewModal';
import { QuotationTemplatesModal } from './components/QuotationTemplatesModal';
import { QuotationStatusModal } from './components/QuotationStatusModal';
import { SendWhatsAppModal } from './components/SendWhatsAppModal';
import { CreateFinalSalesOrderModal } from './components/CreateFinalSalesOrderModal';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';

export const QuotationsPage: React.FC = () => {
  const { profile, hasPermission } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_solar_main';
  const currentUser = {
    uid: profile?.uid || 'usr_admin',
    name: profile?.name || profile?.displayName || profile?.email?.split('@')[0] || 'User',
    role: profile?.role,
  };
  const canApprove = profile?.role === 'ADMIN' || profile?.role === 'MANAGER';
  const canCreateFinalSo = profile?.role === 'TELECALLING' || profile?.role === 'ADMIN';

  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [leadsById, setLeadsById] = useState<Record<string, Lead>>({});
  const [templates, setTemplates] = useState<QuotationTemplate[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearchQuery = useDebounce(searchQuery, 200);
  const [activeTab, setActiveTab] = useState<'ALL' | 'CUSTOMER_APPROVED_SO_PENDING' | QuotationStatus>('ALL');

  // Modals state
  const [isFormOpen, setIsFormOpen] = useState<boolean>(false);
  const [editingQuotation, setEditingQuotation] = useState<Quotation | null>(null);

  const [previewingQuotation, setPreviewingQuotation] = useState<Quotation | null>(null);
  const [isTemplatesModalOpen, setIsTemplatesModalOpen] = useState<boolean>(false);

  const [statusTargetQuotation, setStatusTargetQuotation] = useState<Quotation | null>(null);
  const [whatsappTargetQuotation, setWhatsappTargetQuotation] = useState<Quotation | null>(null);
  const [finalSoTargetQuotation, setFinalSoTargetQuotation] = useState<Quotation | null>(null);
  const [downloadingQuoteId, setDownloadingQuoteId] = useState<string | null>(null);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const handleDirectDownloadPDF = async (quote: Quotation) => {
    try {
      setDownloadingQuoteId(quote.id);
      await downloadQuotationPDF(quote);
    } catch (err) {
      console.error('Failed to download quotation PDF:', err);
    } finally {
      setDownloadingQuoteId(null);
    }
  };

  const loadData = useCallback(async () => {
    setLoading(true);
    try {
      const [quotes, tmpls, orgLeads] = await Promise.all([
        quotationService.getQuotations(orgId),
        quotationService.getTemplates(orgId),
        crmService.getLeads(orgId),
      ]);
      const leadMap: Record<string, Lead> = {};
      orgLeads.forEach(l => {
        leadMap[l.id] = l;
      });
      setQuotations(quotes);
      setTemplates(tmpls);
      setLeadsById(leadMap);
    } catch (err: any) {
      console.error('Failed to load quotations:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  // Real-Time Synchronization with Mobile App Ecosystem
  useEffect(() => {
    if (!orgId) return;
    let unsub: (() => void) | undefined;
    try {
      const quotesRef = collection(db, 'quotations');
      const qQuotes = query(quotesRef, where('organizationId', '==', orgId));
      unsub = onSnapshot(
        qQuotes,
        (snapshot) => {
          const liveQuotes = snapshot.docs
            .map((d) => ({ id: d.id, ...d.data() } as Quotation))
            .filter((q) => !q.isDeleted);
          liveQuotes.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
          setQuotations(liveQuotes);
        },
        (err) => {
          console.warn('Real-time quotations snapshot warning in QuotationsPage:', err.message);
        }
      );
    } catch (err: any) {
      console.warn('Quotations live sync setup note:', err?.message);
    }
    return () => {
      if (unsub) unsub();
    };
  }, [orgId]);

  const handleStatusUpdated = useCallback((updated: Quotation, createdSalesOrder?: SalesOrder) => {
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
  }, []);

  const handleFormSuccess = useCallback((savedQuotation: Quotation) => {
    loadData();
    setNotification({
      message: `Quotation #${savedQuotation.quotationNumber} saved successfully.`,
      type: 'success',
    });
    setTimeout(() => setNotification(null), 5000);
  }, [loadData]);

  // Memoized KPIs
  const { totalCount, activeCount, acceptedQuotations, acceptedValue, conversionRate } = useMemo(() => {
    const total = quotations.length;
    const active = quotations.filter(q => ['DRAFT', 'PENDING_ADMIN_APPROVAL', 'APPROVED', 'SENT', 'UNDER_REVIEW'].includes(q.status)).length;
    const accepted = quotations.filter(q => q.status === 'ACCEPTED');
    const val = accepted.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
    const rate = total > 0 ? Math.round((accepted.length / total) * 100) : 0;
    return { totalCount: total, activeCount: active, acceptedQuotations: accepted, acceptedValue: val, conversionRate: rate };
  }, [quotations]);

  // Memoized Filtered List
  const filteredQuotations = useMemo(() => {
    const query = debouncedSearchQuery.trim().toLowerCase();
    return quotations.filter(q => {
      const matchesTab =
        activeTab === 'ALL'
          ? true
          : activeTab === 'CUSTOMER_APPROVED_SO_PENDING'
            ? q.customerAcceptanceStatus === 'CUSTOMER_APPROVED' && !q.salesOrderId && q.isCurrentVersion !== false
            : q.status === activeTab;
      if (!matchesTab) return false;
      if (!query) return true;
      return (
        q.quotationNumber.toLowerCase().includes(query) ||
        q.customerName.toLowerCase().includes(query) ||
        (q.assignedSalespersonName && q.assignedSalespersonName.toLowerCase().includes(query))
      );
    });
  }, [quotations, activeTab, debouncedSearchQuery]);

  const getStatusBadge = (status: QuotationStatus) => {
    const baseBadge = "inline-flex items-center justify-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold tracking-wide uppercase min-w-[135px] text-center shadow-2xs whitespace-nowrap";
    switch (status) {
      case 'DRAFT':
        return (
          <span className={`${baseBadge} bg-slate-100 text-slate-700 border border-slate-200`}>
            DRAFT
          </span>
        );
      case 'PENDING_ADMIN_APPROVAL':
        return (
          <span className={`${baseBadge} bg-amber-50 text-amber-700 border border-amber-200`}>
            <Clock className="h-3 w-3 text-amber-600 shrink-0" />
            <span>PENDING APPROVAL</span>
          </span>
        );
      case 'APPROVED':
        return (
          <span className={`${baseBadge} bg-emerald-50 text-emerald-700 border border-emerald-200`}>
            <CheckCircle2 className="h-3 w-3 text-emerald-600 shrink-0" />
            <span>APPROVED</span>
          </span>
        );
      case 'CHANGES_REQUESTED':
        return (
          <span className={`${baseBadge} bg-rose-50 text-rose-700 border border-rose-200`}>
            <XCircle className="h-3 w-3 text-rose-600 shrink-0" />
            <span>CHANGES REQUESTED</span>
          </span>
        );
      case 'SENT':
        return (
          <span className={`${baseBadge} bg-blue-50 text-blue-700 border border-blue-200`}>
            SENT
          </span>
        );
      case 'UNDER_REVIEW':
        return (
          <span className={`${baseBadge} bg-amber-50 text-amber-700 border border-amber-200`}>
            <Clock className="h-3 w-3 text-amber-600 shrink-0" />
            <span>UNDER REVIEW</span>
          </span>
        );
      case 'ACCEPTED':
        return (
          <span className={`${baseBadge} bg-emerald-600 text-white border border-emerald-700`}>
            <CheckCircle2 className="h-3 w-3 text-white shrink-0" />
            <span>ACCEPTED</span>
          </span>
        );
      case 'REJECTED':
        return (
          <span className={`${baseBadge} bg-rose-50 text-rose-700 border border-rose-200`}>
            <XCircle className="h-3 w-3 text-rose-600 shrink-0" />
            <span>REJECTED</span>
          </span>
        );
      case 'EXPIRED':
        return (
          <span className={`${baseBadge} bg-purple-50 text-purple-700 border border-purple-200`}>
            EXPIRED
          </span>
        );
      case 'CANCELLED':
        return (
          <span className={`${baseBadge} bg-slate-100 text-slate-600 border border-slate-200`}>
            CANCELLED
          </span>
        );
      default:
        return (
          <span className={`${baseBadge} bg-slate-100 text-slate-700 border border-slate-200`}>
            {status}
          </span>
        );
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* Toast Notification */}
      {notification && (
        <div className={`p-3.5 rounded-xl border flex items-center justify-between text-xs shadow-md transition-all ${notification.type === 'success'
            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
            : 'bg-blue-50 border-blue-200 text-blue-800'
          }`}>
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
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
            <FileText className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Solar Engineering Quotations (CPQ)
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure, Price & Quote: Multi-item BOM, 18% GST, brand templates, verified calculations, and PDF generation.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {/* Templates CTA */}
          <Button
            variant="secondary"
            onClick={() => setIsTemplatesModalOpen(true)}
            icon={<Layers className="h-4 w-4 text-amber-500" />}
          >
            Quotation Templates
          </Button>

          {/* New Quotation CTA (visible only if user has QUOTATION_CREATE) */}
          {hasPermission('QUOTATION_CREATE') && (
            <Button
              variant="primary"
              onClick={() => {
                setEditingQuotation(null);
                setIsFormOpen(true);
              }}
              icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
            >
              New Quotation / BOM
            </Button>
          )}
        </div>
      </div>

      {/* 3. KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Total Quotations</span>
            <FileSpreadsheet className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-black text-slate-900 font-mono">
            <CountingNumber number={totalCount} inView />
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">All time commercial proposals</div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Active Pipeline</span>
            <Clock className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-black text-amber-600 font-mono">
            <CountingNumber number={activeCount} inView />
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Draft, Sent & Under Review</div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Accepted Order Value</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-xl font-black text-emerald-600 font-mono">
            <CountingNumber number={acceptedValue} prefix="₹" decimalPlaces={2} currency inView />
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">{acceptedQuotations.length} quotes converted</div>
        </div>

        <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-400 mb-1">
            <span className="text-[11px] font-bold uppercase tracking-wider">Conversion Rate</span>
            <CheckCircle2 className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-xl font-black text-slate-900 font-mono">
            <CountingNumber number={conversionRate} suffix="%" inView />
          </div>
          <div className="text-[10px] text-slate-400 mt-0.5">Quotation to Sales Order conversion</div>
        </div>
      </div>

      {/* 4. Main Table Card */}
      <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        {/* Controls Bar */}
        <div className="p-3.5 border-b border-slate-200 flex flex-col md:flex-row md:items-center justify-between gap-3 bg-white">
          <div className="flex items-center gap-2 flex-1 max-w-md">
            <div className="relative w-full">
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="text"
                placeholder="Search by quote #, customer, or salesperson..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-4 py-1.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500 shadow-2xs"
              />
            </div>
            <Button
              variant="icon"
              onClick={loadData}
              title="Refresh"
              icon={<RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />}
            />
          </div>

          <div className="flex items-center gap-2.5">
            <div className="hidden sm:flex items-center gap-1.5 text-xs text-slate-500">
              <Calculator className="h-3.5 w-3.5 text-amber-500" />
              <span>Standard Solar GST (18%)</span>
            </div>
          </div>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex items-center gap-1 px-4 py-2 border-b border-slate-200 bg-slate-50/70 overflow-x-auto text-xs">
          {(['ALL', 'PENDING_ADMIN_APPROVAL', 'APPROVED', 'CHANGES_REQUESTED', 'REJECTED', 'CUSTOMER_APPROVED_SO_PENDING', 'ACCEPTED', 'DRAFT', 'SENT'] as const).map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-3 py-1 rounded-md transition-colors whitespace-nowrap font-medium text-[11px] cursor-pointer ${activeTab === tab
                  ? 'bg-white text-slate-900 font-bold border border-slate-200 shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-white/60'
                }`}
            >
              {tab === 'PENDING_ADMIN_APPROVAL'
                ? 'PENDING APPROVAL'
                : tab === 'CUSTOMER_APPROVED_SO_PENDING'
                  ? 'CUSTOMER APPROVED (SO PENDING)'
                  : tab.replace(/_/g, ' ')}
            </button>
          ))}
        </div>

        {/* Table Body */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Quotation #</th>
                <th className="py-3 px-4">Customer & Installation</th>
                <th className="py-3 px-4">Sales & Tech Survey</th>
                <th className="py-3 px-4">Customer Response</th>
                <th className="py-3 px-4 text-right">Grand Total</th>
                <th className="py-3 px-4 text-center">Admin Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && quotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                    <span>Loading quotations...</span>
                  </td>
                </tr>
              ) : filteredQuotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <FileText className="h-8 w-8 mx-auto mb-2 opacity-40 text-amber-500" />
                    <p className="text-sm font-semibold text-slate-800">No quotations found</p>
                    <p className="text-xs text-slate-400 mt-1">
                      {searchQuery ? 'Try matching another search query' : 'Quotations matching this filter will appear here'}
                    </p>
                  </td>
                </tr>
              ) : (
                filteredQuotations.map((q) => {
                  const linkedLead = q.leadId ? leadsById[q.leadId] : undefined;
                  const techName = linkedLead?.technicalEngineerName || linkedLead?.assignedTechnicalName;
                  const surveyStatus = linkedLead?.siteSurveyFormStatus || 'NOT_STARTED';
                  const custResponse = q.customerAcceptanceStatus || 'AWAITING_CUSTOMER_RESPONSE';
                  const isEligibleForFinalSo =
                    (canCreateFinalSo || canApprove || profile?.role === 'SALES') &&
                    (q.adminApprovalStatus === 'APPROVED' || q.status === 'APPROVED') &&
                    q.isCurrentVersion !== false &&
                    !q.salesOrderId;
                  const canActionStatus =
                    !q.salesOrderId &&
                    (canApprove ||
                      ((profile?.role === 'SALES' ||
                        (profile?.role === 'TELECALLING' &&
                          Boolean(linkedLead?.telecallingDetails?.selfHandled && linkedLead?.assignedTo === currentUser.uid))) &&
                        (q.adminApprovalStatus === 'APPROVED' || q.status === 'APPROVED' || q.status === 'SENT')));

                  return (
                    <tr key={q.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4 font-mono font-bold text-amber-600">
                        <div className="flex items-center gap-1.5">
                          <span>{q.quotationNumber}</span>
                          <span className="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 border border-slate-200">
                            v{q.quotationVersion || q.version || 1}
                          </span>
                        </div>
                        {q.salesOrderId && (
                          <div className="flex items-center gap-1 text-[10px] text-emerald-600 mt-0.5 font-sans font-semibold">
                            <ShoppingBag className="h-3 w-3" />
                            <span>SO Linked</span>
                          </div>
                        )}
                        {q.validUntil && (
                          <div className="text-[10px] text-slate-400 font-normal mt-0.5">
                            Valid: {q.validUntil}
                          </div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{q.customerName}</div>
                        <div className="text-[11px] text-slate-500 font-mono">{q.customerPhone}</div>
                        {q.plantSize && (
                          <div className="text-[10px] text-slate-500">{q.plantSize}</div>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        <div className="text-slate-800 font-medium">{q.assignedSalespersonName || 'Unassigned'}</div>
                        <div className="text-[10px] text-slate-500 mt-0.5">
                          Tech: {techName || 'Not Assigned'} • Survey:{' '}
                          <span className={`font-semibold ${surveyStatus === 'COMPLETED' ? 'text-emerald-600' : 'text-amber-600'}`}>
                            {surveyStatus.replace(/_/g, ' ')}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className={`inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border ${custResponse === 'CUSTOMER_APPROVED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : custResponse === 'CUSTOMER_REJECTED'
                              ? 'bg-rose-50 text-rose-700 border-rose-200'
                              : custResponse === 'REVISION_REQUESTED'
                                ? 'bg-amber-50 text-amber-700 border-amber-200'
                                : 'bg-slate-100 text-slate-600 border-slate-200'
                          }`}>
                          {custResponse.replace(/_/g, ' ')}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono font-bold text-slate-900">
                        {formatCurrencyINR(q.grandTotal)}
                        <div className="text-[10px] font-normal text-slate-400">
                          GST {formatCurrencyINR(q.totalTax)}
                        </div>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {getStatusBadge(q.status)}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          {/* Preview / Print Modal CTA */}
                          <button
                            onClick={() => setPreviewingQuotation(q)}
                            title="Preview & Print Quotation"
                            className="p-1.5 rounded bg-slate-100 hover:bg-amber-500 hover:text-white text-slate-700 transition-colors cursor-pointer shadow-2xs"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {/* Direct Download PDF CTA */}
                          <button
                            onClick={() => handleDirectDownloadPDF(q)}
                            disabled={downloadingQuoteId === q.id}
                            title="Download Quotation PDF"
                            className="p-1.5 rounded bg-slate-100 hover:bg-emerald-600 hover:text-white text-slate-700 transition-colors cursor-pointer shadow-2xs disabled:opacity-50"
                          >
                            <Download className="h-3.5 w-3.5" />
                          </button>

                          {/* Edit / Revise Quote CTA */}
                          {hasPermission('QUOTATION_CREATE') && !q.salesOrderId && (
                            <button
                              onClick={() => {
                                setEditingQuotation(q);
                                setIsFormOpen(true);
                              }}
                              title={q.status === 'APPROVED' ? "Revise / Edit Quote (Requires Admin Approval)" : "Edit Quotation"}
                              className="p-1.5 rounded bg-slate-100 hover:bg-amber-500 hover:text-white text-slate-700 transition-colors cursor-pointer shadow-2xs"
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                            </button>
                          )}

                          {/* Status / Approval / Customer Acceptance CTA (Role-gated) */}
                          {canActionStatus && (
                            <button
                              onClick={() => setStatusTargetQuotation(q)}
                              className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] border border-slate-200 transition-colors cursor-pointer"
                            >
                              {canApprove && q.status === 'PENDING_ADMIN_APPROVAL' ? 'Review' : 'Response'}
                            </button>
                          )}

                          {/* Accept & Prepare Sales Order CTA */}
                          {isEligibleForFinalSo && (
                            <button
                              onClick={() => setFinalSoTargetQuotation(q)}
                              title="Customer Accepted: Prepare Final Sales Order"
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs flex items-center gap-1 cursor-pointer transition-colors"
                            >
                              <ShoppingBag className="h-3 w-3" />
                              <span>Accept & Prepare SO</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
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
          onSendWhatsApp={(q) => {
            setPreviewingQuotation(null);
            setWhatsappTargetQuotation(q);
          }}
          canApprove={profile?.role === 'ADMIN' || (profile?.role as any) === 'MANAGER'}
          onApproveClick={async (q) => {
            try {
              const res = await quotationService.updateQuotationStatus(
                q.id,
                'APPROVED',
                { uid: profile?.uid || 'usr_admin', name: profile?.name || 'Admin' }
              );
              handleStatusUpdated(res.quotation);
              setPreviewingQuotation(res.quotation);
            } catch (err: any) {
              alert(`Failed to approve quotation: ${err?.message || 'Error'}`);
            }
          }}
          onRequestChangesClick={(q) => {
            setPreviewingQuotation(null);
            setStatusTargetQuotation(q);
          }}
        />
      )}

      {/* WhatsApp Dispatch Modal */}
      {whatsappTargetQuotation && (
        <SendWhatsAppModal
          isOpen={Boolean(whatsappTargetQuotation)}
          onClose={() => setWhatsappTargetQuotation(null)}
          quotation={whatsappTargetQuotation}
          currentUser={{ uid: profile?.uid || 'usr_ops', name: profile?.name || 'Operations' }}
          onSuccess={(updated) => {
            handleStatusUpdated(updated);
            setWhatsappTargetQuotation(null);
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
          lead={statusTargetQuotation.leadId ? leadsById[statusTargetQuotation.leadId] : undefined}
          onStatusUpdated={(updated, createdSo) => {
            handleStatusUpdated(updated, createdSo);
            loadData();
          }}
        />
      )}

      {/* Final Sales Order Creation Modal (Telecalling / Admin) */}
      {finalSoTargetQuotation && (
        <CreateFinalSalesOrderModal
          isOpen={Boolean(finalSoTargetQuotation)}
          onClose={() => setFinalSoTargetQuotation(null)}
          quotation={finalSoTargetQuotation}
          lead={finalSoTargetQuotation.leadId ? leadsById[finalSoTargetQuotation.leadId] : undefined}
          currentUser={currentUser}
          onSuccess={(res) => {
            handleStatusUpdated(res.quotation, res.salesOrder);
            loadData();
          }}
        />
      )}
    </div>
  );
};
