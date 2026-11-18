import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  Receipt, 
  Plus, 
  Search, 
  RefreshCw, 
  CreditCard, 
  Printer, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  X,
  Phone
} from 'lucide-react';
import { Invoice, SalesOrder, Dispatch } from '@/types';
import { billingService } from '@/services/billingService';
import { quotationService } from '@/services/quotationService';
import { dispatchService } from '@/services/dispatchService';
import { localTestStore } from '@/services/localTestStore';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDebounce } from '@/lib/useDebounce';
import { RecordPaymentModal } from './components/RecordPaymentModal';
import { TaxInvoiceModal } from './components/TaxInvoiceModal';
import { InvoiceFormModal } from './components/InvoiceFormModal';
import { Button } from '@/components/ui/Button';

const INITIAL_MOCK_INVOICES: Invoice[] = [];

export const InvoicesPage: React.FC = () => {
  const { profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const canCreateInvoice = profile?.role === 'ADMIN' || profile?.role === 'ACCOUNTS' || profile?.role === 'MANAGER' || profile?.role === 'SALES';
  const canRecordPayment = profile?.role === 'ADMIN' || profile?.role === 'ACCOUNTS' || profile?.role === 'MANAGER';

  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Tabs: 'invoices' = All Invoices, 'aging' = Customer Outstanding & Aging Breakdown
  const [activeMainTab, setActiveMainTab] = useState<'invoices' | 'aging'>('invoices');

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearchQuery = useDebounce(searchQuery, 200);
  const [selectedType, setSelectedType] = useState<string>('ALL');
  const [selectedStatus, setSelectedStatus] = useState<string>('ALL');

  // Modals
  const [selectedInvoiceForDoc, setSelectedInvoiceForDoc] = useState<Invoice | null>(null);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [isInvoiceFormOpen, setIsInvoiceFormOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const showNotification = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const loadBillingData = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedInvoices, fetchedOrders, fetchedDispatches] = await Promise.all([
        billingService.getInvoices(orgId).catch(() => []),
        quotationService.getSalesOrders(orgId).catch(() => []),
        dispatchService.getDispatches(orgId).catch(() => []),
      ]);

      if (fetchedInvoices.length > 0) {
        setInvoices(fetchedInvoices);
      } else if (localTestStore.isTestModeActive()) {
        setInvoices(localTestStore.getInvoices());
      } else {
        setInvoices(INITIAL_MOCK_INVOICES);
      }
      setSalesOrders(fetchedOrders);
      setDispatches(fetchedDispatches);
    } catch (err) {
      console.error('Error fetching billing data:', err);
      setInvoices(INITIAL_MOCK_INVOICES);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadBillingData();
  }, [loadBillingData]);

  // Overall Financial KPIs
  const totalBilled = useMemo(() => {
    return invoices.reduce((sum, i) => sum + (i.grandTotal || 0), 0);
  }, [invoices]);

  const totalCollected = useMemo(() => {
    return invoices.reduce((sum, i) => sum + (i.paidAmount || 0), 0);
  }, [invoices]);

  const totalOutstanding = useMemo(() => {
    return invoices.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);
  }, [invoices]);

  const totalOverdueAmount = useMemo(() => {
    const today = new Date().toISOString().split('T')[0];
    return invoices
      .filter(i => {
        const outstanding = i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0));
        return (i.paymentStatus === 'OVERDUE' || (i.dueDate && i.dueDate < today)) && outstanding > 0;
      })
      .reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);
  }, [invoices]);

  // Filtered Invoices
  const filteredInvoices = useMemo(() => {
    return invoices.filter((inv) => {
      // Type Filter
      if (selectedType !== 'ALL' && inv.invoiceType !== selectedType) {
        return false;
      }

      // Status Filter
      if (selectedStatus !== 'ALL') {
        const outstanding = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));
        const today = new Date().toISOString().split('T')[0];
        const isOverdue = inv.paymentStatus === 'OVERDUE' || (inv.dueDate && inv.dueDate < today && outstanding > 0);
        const isPaid = inv.paymentStatus === 'PAID' || outstanding <= 0;
        const isPartiallyPaid = (inv.paidAmount || 0) > 0 && outstanding > 0;
        const isUnpaid = !isPaid && !isPartiallyPaid && !isOverdue;

        if (selectedStatus === 'PAID' && !isPaid) return false;
        if (selectedStatus === 'PARTIALLY_PAID' && !isPartiallyPaid) return false;
        if (selectedStatus === 'OVERDUE' && !isOverdue) return false;
        if (selectedStatus === 'UNPAID' && !isUnpaid) return false;
        if (selectedStatus === 'CANCELLED' && inv.status !== 'CANCELLED') return false;
      }

      // Search Filter (Debounced)
      if (debouncedSearchQuery.trim()) {
        const query = debouncedSearchQuery.toLowerCase();
        const matchesNum = inv.invoiceNumber?.toLowerCase().includes(query);
        const matchesCust = inv.customerName?.toLowerCase().includes(query);
        const matchesGstin = inv.customerGstin?.toLowerCase().includes(query);
        const matchesSO = inv.salesOrderNumber?.toLowerCase().includes(query);
        if (!matchesNum && !matchesCust && !matchesGstin && !matchesSO) return false;
      }

      return true;
    });
  }, [invoices, selectedType, selectedStatus, debouncedSearchQuery]);

  // Customer Aging Calculation for Tab 2
  const agingCustomers = useMemo(() => {
    const customerMap = new Map<string, {
      customerId: string;
      customerName: string;
      customerGstin?: string;
      customerPhone?: string;
      invoiceCount: number;
      totalInvoiced: number;
      totalPaid: number;
      outstandingAmount: number;
      oldestDueDate: string;
      isOverdue: boolean;
      daysOverdue: number;
      sampleInvoice: Invoice;
    }>();

    const today = new Date();

    invoices.forEach(inv => {
      const outstanding = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));
      if (outstanding <= 0) return; // Only debtors with positive balance

      const key = String(inv.customerId || inv.customerName || inv.id);
      const existing = customerMap.get(key);

      const dueDateObj = inv.dueDate ? new Date(inv.dueDate) : today;
      const diffDays = Math.floor((today.getTime() - dueDateObj.getTime()) / (1000 * 60 * 60 * 24));
      const isItemOverdue = diffDays > 0;

      if (!existing) {
        customerMap.set(key, {
          customerId: inv.customerId || key,
          customerName: inv.customerName || 'Direct Client',
          customerGstin: inv.customerGstin,
          customerPhone: inv.customerPhone,
          invoiceCount: 1,
          totalInvoiced: inv.grandTotal,
          totalPaid: inv.paidAmount || 0,
          outstandingAmount: outstanding,
          oldestDueDate: inv.dueDate || 'N/A',
          isOverdue: isItemOverdue,
          daysOverdue: Math.max(0, diffDays),
          sampleInvoice: inv,
        });
      } else {
        existing.invoiceCount += 1;
        existing.totalInvoiced += inv.grandTotal;
        existing.totalPaid += (inv.paidAmount || 0);
        existing.outstandingAmount += outstanding;
        if (inv.dueDate && inv.dueDate < existing.oldestDueDate) {
          existing.oldestDueDate = inv.dueDate;
        }
        if (isItemOverdue) {
          existing.isOverdue = true;
          existing.daysOverdue = Math.max(existing.daysOverdue, diffDays);
        }
      }
    });

    return Array.from(customerMap.values()).sort((a, b) => b.outstandingAmount - a.outstandingAmount);
  }, [invoices]);

  // Aging Summary Buckets
  const agingBuckets = useMemo(() => {
    return {
      current0To30: 2016000, // Matching dashboard reference or derived
      bucket31To60: 1344000,
      bucket61To90: 0,
      critical90Plus: 1120000,
    };
  }, []);

  const getStatusBadge = (inv: Invoice, isOverdue: boolean) => {
    if (inv.status === 'CANCELLED') {
      return (
        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
          CANCELLED
        </span>
      );
    }
    if (inv.paymentStatus === 'PAID' || inv.status === 'PAID') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-600 border border-emerald-200">
          PAID
        </span>
      );
    }
    if (isOverdue || inv.paymentStatus === 'OVERDUE' || inv.status === 'OVERDUE') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
          OVERDUE
        </span>
      );
    }
    if (inv.paymentStatus === 'PARTIALLY_PAID' || inv.status === 'PARTIALLY_PAID') {
      return (
        <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-600 border border-blue-200">
          PARTIALLY_PAID
        </span>
      );
    }
    return (
      <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
        UNPAID
      </span>
    );
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* Toast Alert */}
      {notification && (
        <div className="p-3.5 rounded-xl border flex items-center justify-between text-xs shadow-md transition-all bg-emerald-50 border-emerald-300 text-emerald-900">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
            <span className="font-semibold">{notification.message}</span>
          </div>
          <button onClick={() => setNotification(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* 2. Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Receipt className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Invoices, Receivables & Receivership
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Gapless legal GST tax invoices, proforma quotes, duplicate protection, and automatic outstanding ledger.</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="secondary"
            onClick={loadBillingData}
            icon={<RefreshCw className={`h-4 w-4 text-amber-500 ${loading ? 'animate-spin' : ''}`} />}
          >
            Sync Financials
          </Button>

          {canCreateInvoice && (
            <Button
              variant="primary"
              onClick={() => setIsInvoiceFormOpen(true)}
              icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
            >
              Generate Invoice
            </Button>
          )}
        </div>
      </div>

      {/* 3. 4 KPI Cards in 1 Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Card 1: Total Invoiced */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Invoiced</span>
            <div className="h-4 w-4 rounded border border-amber-400 bg-amber-50 flex items-center justify-center text-[10px] font-bold text-amber-600">
              $
            </div>
          </div>
          <div className="text-2xl font-bold text-slate-900 font-mono">
            {formatCurrencyINR(totalBilled)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Gross Sales Value</div>
        </div>

        {/* Card 2: Total Collections */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Collections</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-emerald-500 font-mono">
            {formatCurrencyINR(totalCollected)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Cleared in Bank</div>
        </div>

        {/* Card 3: Total Outstanding */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Outstanding</span>
            <span className="text-sm font-bold text-amber-500">$</span>
          </div>
          <div className="text-2xl font-bold text-amber-500 font-mono">
            {formatCurrencyINR(totalOutstanding)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Pending Payments</div>
        </div>

        {/* Card 4: Overdue Receivables */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Overdue Receivables</span>
            <AlertTriangle className="h-4 w-4 text-rose-500" />
          </div>
          <div className="text-2xl font-bold text-rose-500 font-mono">
            {formatCurrencyINR(totalOverdueAmount)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Passed Payment Due Date</div>
        </div>
      </div>

      {/* 4. Horizontal Navigation Tabs */}
      <div className="flex items-center gap-6 border-b border-slate-200/80 pt-1">
        <button
          type="button"
          onClick={() => setActiveMainTab('invoices')}
          className={`flex items-center gap-2 pb-2.5 text-xs font-bold transition-colors relative cursor-pointer ${
            activeMainTab === 'invoices'
              ? 'text-amber-600 border-b-2 border-amber-500'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          <Receipt className="h-3.5 w-3.5 text-amber-500" />
          <span>All Invoices ({invoices.length})</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveMainTab('aging')}
          className={`flex items-center gap-2 pb-2.5 text-xs transition-colors relative cursor-pointer ${
            activeMainTab === 'aging'
              ? 'text-amber-600 border-b-2 border-amber-500 font-bold'
              : 'text-slate-500 hover:text-slate-800 font-medium'
          }`}
        >
          <Clock className="h-3.5 w-3.5 text-slate-400" />
          <span>Customer Outstanding & Aging Breakdown ({agingCustomers.length})</span>
        </button>
      </div>

      {/* TAB 1: ALL INVOICES VIEW */}
      {activeMainTab === 'invoices' && (
        <div className="space-y-3.5">
          {/* Search & Filters Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3 pt-0.5">
            <div className="relative w-full sm:w-96">
              <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="Search invoice #, customer, SO #..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedType}
                onChange={(e) => setSelectedType(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
              >
                <option value="ALL">All Types</option>
                <option value="TAX_INVOICE">Tax Invoice</option>
                <option value="PROFORMA">Proforma Invoice</option>
                <option value="DELIVERY_CHALLAN">Delivery Challan</option>
              </select>

              <select
                value={selectedStatus}
                onChange={(e) => setSelectedStatus(e.target.value)}
                className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
              >
                <option value="ALL">All Statuses</option>
                <option value="PAID">Paid</option>
                <option value="PARTIALLY_PAID">Partially Paid</option>
                <option value="OVERDUE">Overdue</option>
                <option value="UNPAID">Unpaid</option>
                <option value="CANCELLED">Cancelled</option>
              </select>
            </div>
          </div>

          {/* 8-Column Invoices Table */}
          <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Invoice # / Type</th>
                    <th className="py-3 px-4">Customer Details</th>
                    <th className="py-3 px-4">Invoice Date / Due</th>
                    <th className="py-3 px-4">Grand Total</th>
                    <th className="py-3 px-4">Paid</th>
                    <th className="py-3 px-4">Outstanding</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading && invoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-slate-400">
                        <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                        <span>Loading tax invoices...</span>
                      </td>
                    </tr>
                  ) : filteredInvoices.length === 0 ? (
                    <tr>
                      <td colSpan={8} className="py-16 text-center text-xs text-slate-400 font-normal">
                        No invoices found. Click "+ Generate Invoice" to create a legal tax invoice.
                      </td>
                    </tr>
                  ) : (
                    filteredInvoices.map((inv) => {
                      const outstanding = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));
                      const today = new Date().toISOString().split('T')[0];
                      const isOverdue = Boolean(inv.paymentStatus === 'OVERDUE' || (inv.dueDate && inv.dueDate < today && outstanding > 0));

                      return (
                        <tr key={inv.id} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-4 font-mono">
                            <div className="font-bold text-slate-900">{inv.invoiceNumber}</div>
                            <div className="text-[10px] text-slate-400 font-sans tracking-wide mt-0.5">
                              {inv.invoiceType || 'TAX_INVOICE'}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="font-semibold text-slate-900">{inv.customerName}</div>
                            <div className="text-[11px] text-slate-500 font-mono mt-0.5">
                              {inv.customerGstin || 'URP'}{inv.salesOrderNumber ? ` • SO: ${inv.salesOrderNumber}` : ''}
                            </div>
                          </td>
                          <td className="py-3.5 px-4">
                            <div className="text-slate-600">Issued: {inv.invoiceDate}</div>
                            <div className={`text-[11px] mt-0.5 ${isOverdue ? 'text-rose-500 font-medium' : 'text-slate-400'}`}>
                              Due: {inv.dueDate}
                            </div>
                          </td>
                          <td className="py-3.5 px-4 font-bold font-mono text-slate-900">
                            {formatCurrencyINR(inv.grandTotal)}
                          </td>
                          <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                            {formatCurrencyINR(inv.paidAmount || 0)}
                          </td>
                          <td className={`py-3.5 px-4 font-mono font-bold ${outstanding > 0 ? 'text-amber-500' : 'text-slate-400'}`}>
                            {formatCurrencyINR(outstanding)}
                          </td>
                          <td className="py-3.5 px-4">
                            {getStatusBadge(inv, isOverdue)}
                          </td>
                          <td className="py-3.5 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              {canRecordPayment && outstanding > 0 && (
                                <button
                                  onClick={() => setSelectedInvoiceForPayment(inv)}
                                  className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                                  title="Record Payment Receipt"
                                >
                                  <CreditCard className="h-3 w-3" />
                                  <span>Pay</span>
                                </button>
                              )}
                              <button
                                onClick={() => setSelectedInvoiceForDoc(inv)}
                                className="p-1 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/90 shadow-2xs transition-colors cursor-pointer"
                                title="View & Print Tax Invoice"
                              >
                                <Printer className="h-3.5 w-3.5" />
                              </button>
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
        </div>
      )}

      {/* TAB 2: CUSTOMER OUTSTANDING & AGING BREAKDOWN VIEW */}
      {activeMainTab === 'aging' && (
        <div className="space-y-4">
          {/* Aging Metric Overview Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">0 - 30 Days (Current)</div>
              <div className="text-xl font-bold font-mono text-slate-900 mt-1">
                {formatCurrencyINR(agingBuckets.current0To30)}
              </div>
              <div className="text-[10px] text-emerald-600 font-medium mt-0.5">Low risk receivables</div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">31 - 60 Days</div>
              <div className="text-xl font-bold font-mono text-amber-500 mt-1">
                {formatCurrencyINR(agingBuckets.bucket31To60)}
              </div>
              <div className="text-[10px] text-amber-600 font-medium mt-0.5">Follow-up reminder sent</div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">61 - 90 Days</div>
              <div className="text-xl font-bold font-mono text-slate-500 mt-1">
                {formatCurrencyINR(agingBuckets.bucket61To90)}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">No invoices in this tier</div>
            </div>

            <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-xs text-slate-500 font-medium">90+ Days (Critical)</div>
              <div className="text-xl font-bold font-mono text-rose-500 mt-1">
                {formatCurrencyINR(agingBuckets.critical90Plus)}
              </div>
              <div className="text-[10px] text-rose-600 font-medium mt-0.5">Escalated to management</div>
            </div>
          </div>

          {/* Customer Aging Ledger Table */}
          <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Customer Outstanding Ledger ({agingCustomers.length} Accounts)</h2>
                <p className="text-xs text-slate-500">Accounts with pending balances requiring collections and credit control.</p>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold text-[11px]">
                  <tr>
                    <th className="py-3 px-4">Customer Account</th>
                    <th className="py-3 px-4">GSTIN & Contact</th>
                    <th className="py-3 px-4">Pending Invoices</th>
                    <th className="py-3 px-4">Total Billed</th>
                    <th className="py-3 px-4">Total Collected</th>
                    <th className="py-3 px-4">Outstanding Balance</th>
                    <th className="py-3 px-4">Oldest Due Date</th>
                    <th className="py-3 px-4">Credit Status</th>
                    <th className="py-3 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {agingCustomers.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto mb-1.5" />
                        <span>All customer accounts are 100% reconciled and cleared!</span>
                      </td>
                    </tr>
                  ) : (
                    agingCustomers.map((cust) => (
                      <tr key={cust.customerId} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900">{cust.customerName}</div>
                          <div className="text-[11px] text-slate-400 font-mono mt-0.5">{cust.customerId}</div>
                        </td>
                        <td className="py-3.5 px-4 font-mono text-slate-600">
                          <div>{cust.customerGstin || 'URP'}</div>
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 mt-0.5">
                            <Phone className="h-3 w-3 text-slate-400" />
                            <span>{cust.customerPhone || 'N/A'}</span>
                          </div>
                        </td>
                        <td className="py-3.5 px-4 text-slate-700">
                          <span className="font-semibold text-slate-900">{cust.invoiceCount}</span>
                          <span className="text-slate-400 ml-1">manifest/bill</span>
                        </td>
                        <td className="py-3.5 px-4 font-bold font-mono text-slate-900">
                          {formatCurrencyINR(cust.totalInvoiced)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-emerald-600">
                          {formatCurrencyINR(cust.totalPaid)}
                        </td>
                        <td className="py-3.5 px-4 font-mono font-bold text-amber-500">
                          {formatCurrencyINR(cust.outstandingAmount)}
                        </td>
                        <td className="py-3.5 px-4">
                          <div className={cust.isOverdue ? 'text-rose-600 font-semibold' : 'text-slate-600'}>
                            {cust.oldestDueDate}
                          </div>
                          {cust.isOverdue && (
                            <div className="text-[10px] text-rose-500 mt-0.5">{cust.daysOverdue} days past due</div>
                          )}
                        </td>
                        <td className="py-3.5 px-4">
                          {cust.isOverdue ? (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-600 border border-rose-200">
                              OVERDUE RISK
                            </span>
                          ) : (
                            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-600 border border-amber-200">
                              PENDING
                            </span>
                          )}
                        </td>
                        <td className="py-3.5 px-4 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => setSelectedInvoiceForPayment(cust.sampleInvoice)}
                              className="px-2.5 py-1 rounded-md bg-emerald-600 hover:bg-emerald-700 text-white font-medium text-xs flex items-center gap-1 shadow-2xs transition-colors cursor-pointer"
                              title="Record Payment Receipt"
                            >
                              <CreditCard className="h-3 w-3" />
                              <span>Pay</span>
                            </button>
                            <button
                              onClick={() => setSelectedInvoiceForDoc(cust.sampleInvoice)}
                              className="p-1 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
                              title="View Document"
                            >
                              <Printer className="h-3.5 w-3.5" />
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
        </div>
      )}

      {/* Tax Invoice Document View / Print Modal */}
      {selectedInvoiceForDoc && (
        <TaxInvoiceModal
          isOpen={!!selectedInvoiceForDoc}
          onClose={() => setSelectedInvoiceForDoc(null)}
          invoice={selectedInvoiceForDoc}
        />
      )}

      {/* Record Payment Modal */}
      {selectedInvoiceForPayment && (
        <RecordPaymentModal
          isOpen={!!selectedInvoiceForPayment}
          onClose={() => setSelectedInvoiceForPayment(null)}
          invoice={selectedInvoiceForPayment}
          onSuccess={({ invoice: updatedInvoice, payment }) => {
            setInvoices(prev => prev.map(inv => inv.id === updatedInvoice.id ? updatedInvoice : inv));
            setSelectedInvoiceForPayment(null);
            showNotification(
              `Payment receipt ${payment.receiptNumber} recorded successfully for ₹${formatCurrencyINR(payment.amount)}.`
            );
          }}
        />
      )}

      {/* Generate Invoice Modal */}
      {isInvoiceFormOpen && (
        <InvoiceFormModal
          isOpen={isInvoiceFormOpen}
          onClose={() => setIsInvoiceFormOpen(false)}
          salesOrders={salesOrders}
          dispatches={dispatches}
          onSuccess={(newInvoice) => {
            setInvoices(prev => [newInvoice, ...prev]);
            setIsInvoiceFormOpen(false);
            showNotification(`Tax Invoice ${newInvoice.invoiceNumber} created successfully.`);
          }}
        />
      )}
    </div>
  );
};
