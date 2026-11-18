import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { 
  CreditCard, 
  Plus, 
  Search, 
  RefreshCw, 
  Printer, 
  CheckCircle2, 
  Building2, 
  Zap, 
  Coins, 
  X,
  FileText
} from 'lucide-react';
import { PaymentReceipt, Invoice } from '@/types';
import { billingService } from '@/services/billingService';
import { localTestStore } from '@/services/localTestStore';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';
import { useDebounce } from '@/lib/useDebounce';
import { RecordPaymentModal } from './components/RecordPaymentModal';
import { PaymentReceiptModal } from './components/PaymentReceiptModal';
import { Button } from '@/components/ui/Button';

export const PaymentsPage: React.FC = () => {
  const { profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';
  const canRecordPayment = profile?.role === 'ADMIN' || profile?.role === 'ACCOUNTS' || profile?.role === 'MANAGER';

  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  // Filters
  const [searchQuery, setSearchQuery] = useState<string>('');
  const debouncedSearchQuery = useDebounce(searchQuery, 200);
  const [selectedMode, setSelectedMode] = useState<string>('ALL');

  // Modals
  const [selectedPaymentForVoucher, setSelectedPaymentForVoucher] = useState<PaymentReceipt | null>(null);
  const [isRecordPaymentModalOpen, setIsRecordPaymentModalOpen] = useState<boolean>(false);
  const [notification, setNotification] = useState<{ message: string; type: 'success' | 'info' } | null>(null);

  const showNotification = useCallback((message: string, type: 'success' | 'info' = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 5000);
  }, []);

  const loadPaymentData = useCallback(async () => {
    setLoading(true);
    try {
      const [fetchedPayments, fetchedInvoices] = await Promise.all([
        billingService.getPayments(orgId).catch(() => []),
        billingService.getInvoices(orgId).catch(() => []),
      ]);

      if (fetchedPayments.length > 0) {
        setPayments(fetchedPayments);
      } else if (localTestStore.isTestModeActive()) {
        setPayments(localTestStore.getPayments());
      } else {
        setPayments([]);
      }

      if (fetchedInvoices.length > 0) {
        setInvoices(fetchedInvoices);
      } else if (localTestStore.isTestModeActive()) {
        setInvoices(localTestStore.getInvoices());
      } else {
        setInvoices([]);
      }
    } catch (err) {
      console.error('Error fetching payments data:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadPaymentData();
  }, [loadPaymentData]);

  // Derived KPI metrics
  const totalCollections = useMemo(() => {
    return payments.reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const neftRtgsTotal = useMemo(() => {
    return payments
      .filter(p => p.paymentMode === 'NEFT' || p.paymentMode === 'RTGS' || p.paymentMode === 'BANK_TRANSFER')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const upiTotal = useMemo(() => {
    return payments
      .filter(p => p.paymentMode === 'UPI')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  const cashAndCounterTotal = useMemo(() => {
    return payments
      .filter(p => p.paymentMode === 'CASH' || p.paymentMode === 'CHEQUE' || p.paymentMode === 'DEMAND_DRAFT')
      .reduce((sum, p) => sum + (p.amount || 0), 0);
  }, [payments]);

  // Filtered Payments
  const filteredPayments = useMemo(() => {
    return payments.filter(p => {
      // Payment mode filter
      if (selectedMode !== 'ALL') {
        if (selectedMode === 'BANK_TRANSFER') {
          if (!['BANK_TRANSFER', 'NEFT', 'RTGS'].includes(p.paymentMode)) return false;
        } else if (p.paymentMode !== selectedMode) {
          return false;
        }
      }

      // Search query filter
      if (searchQuery.trim()) {
        const query = debouncedSearchQuery.toLowerCase();
        const matchesReceipt = p.receiptNumber?.toLowerCase().includes(query);
        const matchesInvoice = p.invoiceNumber?.toLowerCase().includes(query);
        const matchesCust = p.customerName?.toLowerCase().includes(query);
        const matchesRef = p.referenceNumber?.toLowerCase().includes(query);
        if (!matchesReceipt && !matchesInvoice && !matchesCust && !matchesRef) return false;
      }

      return true;
    });
  }, [payments, selectedMode, debouncedSearchQuery]);

  const getModeBadge = (mode: string) => {
    switch (mode) {
      case 'NEFT':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            NEFT
          </span>
        );
      case 'RTGS':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
            RTGS
          </span>
        );
      case 'BANK_TRANSFER':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
            BANK_TRANSFER
          </span>
        );
      case 'CHEQUE':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
            CHEQUE
          </span>
        );
      case 'UPI':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
            UPI
          </span>
        );
      case 'CASH':
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200">
            CASH
          </span>
        );
      default:
        return (
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            {mode}
          </span>
        );
    }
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
            <CreditCard className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Payment Receipts & Bank Clearance
            </h1>
            <p className="text-xs text-slate-500 flex items-center gap-1.5 mt-0.5">
              <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0" />
              <span>Every payment creates an immutable audit trail and automatically adjusts invoice balances.</span>
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="secondary"
            onClick={loadPaymentData}
            icon={<RefreshCw className={`h-4 w-4 text-amber-500 ${loading ? 'animate-spin' : ''}`} />}
          >
            Sync Payments
          </Button>

          {canRecordPayment && (
            <Button
              variant="primary"
              onClick={() => setIsRecordPaymentModalOpen(true)}
              icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
            >
              Record Payment
            </Button>
          )}
        </div>
      </div>

      {/* 3. 4 Equal-Width KPI Cards in 1 Row */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5">
        {/* Card 1: Total Collections */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Total Collections</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-500" />
          </div>
          <div className="text-2xl font-bold text-[#000000] font-mono">
            {formatCurrencyINR(totalCollections)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">{payments.length} vouchers cleared</div>
        </div>

        {/* Card 2: NEFT / RTGS Bank */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">NEFT / RTGS Bank</span>
            <Building2 className="h-4 w-4 text-blue-500" />
          </div>
          <div className="text-2xl font-bold text-[#000000] font-mono">
            {formatCurrencyINR(neftRtgsTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Bank wire transfers</div>
        </div>

        {/* Card 3: UPI Collections */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">UPI Collections</span>
            <Zap className="h-4 w-4 text-amber-500" />
          </div>
          <div className="text-2xl font-bold text-[#000000] font-mono">
            {formatCurrencyINR(upiTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Instant UPI QR settlements</div>
        </div>

        {/* Card 4: Cash / Counter */}
        <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center justify-between text-slate-500 mb-1">
            <span className="text-xs font-medium">Cash / Counter</span>
            <Coins className="h-4 w-4 text-purple-500" />
          </div>
          <div className="text-2xl font-bold text-[#000000] font-mono">
            {formatCurrencyINR(cashAndCounterTotal)}
          </div>
          <div className="text-[11px] text-slate-400 mt-1">Cheque & cash instruments</div>
        </div>
      </div>

      {/* 4. Search and Mode Filter Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div className="relative w-full sm:w-96">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
          <input
            type="text"
            placeholder="Search receipt #, invoice #, customer, UTR..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={selectedMode}
            onChange={(e) => setSelectedMode(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-700 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
          >
            <option value="ALL">All Payment Modes</option>
            <option value="NEFT">NEFT (Bank Transfer)</option>
            <option value="RTGS">RTGS (High Value)</option>
            <option value="CHEQUE">Cheque Clearance</option>
            <option value="UPI">UPI Digital Payment</option>
            <option value="CASH">Counter Cash</option>
          </select>
        </div>
      </div>

      {/* 5. 8-Column Payment Receipts Table */}
      <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Receipt # / Date</th>
                <th className="py-3 px-4">Invoice Reference</th>
                <th className="py-3 px-4">Customer Details</th>
                <th className="py-3 px-4">Payment Mode</th>
                <th className="py-3 px-4">Reference / UTR #</th>
                <th className="py-3 px-4 text-right">Amount Received</th>
                <th className="py-3 px-4">Received By</th>
                <th className="py-3 px-4 text-center">Print Voucher</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && payments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                    <span>Loading payment vouchers...</span>
                  </td>
                </tr>
              ) : filteredPayments.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-16 text-center text-xs text-slate-400 font-normal">
                    No payment receipts found. Click "+ Record Payment" to issue a receipt voucher.
                  </td>
                </tr>
              ) : (
                filteredPayments.map((pay) => (
                  <tr key={pay.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-mono">
                      <div className="font-bold text-slate-900">{pay.receiptNumber}</div>
                      <div className="text-[11px] text-slate-400 font-sans mt-0.5">{pay.paymentDate}</div>
                    </td>
                    <td className="py-3.5 px-4 font-mono">
                      <div className="font-bold text-amber-600 flex items-center gap-1">
                        <FileText className="h-3 w-3 text-amber-500" />
                        <span>{pay.invoiceNumber || 'Direct Payment'}</span>
                      </div>
                      <div className="text-[10px] text-slate-400 font-sans mt-0.5">Tax Invoice</div>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-semibold text-slate-900">{pay.customerName || 'Direct Customer'}</div>
                      <div className="text-[11px] text-slate-400 font-mono mt-0.5">{pay.customerId || '-'}</div>
                    </td>
                    <td className="py-3.5 px-4">
                      {getModeBadge(pay.paymentMode)}
                    </td>
                    <td className="py-3.5 px-4 font-mono text-slate-600 text-xs">
                      {pay.referenceNumber || 'N/A'}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-bold text-[#000000] text-sm">
                      {formatCurrencyINR(pay.amount)}
                    </td>
                    <td className="py-3.5 px-4 text-slate-700">
                      <div className="font-medium text-slate-900">{pay.receivedByName || pay.receivedBy || 'Finance Desk'}</div>
                      <div className="text-[10px] text-slate-400">Authorized Cashier</div>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <button
                        onClick={() => setSelectedPaymentForVoucher(pay)}
                        className="p-1 rounded-md bg-white hover:bg-slate-100 text-slate-600 border border-slate-200/90 shadow-2xs transition-colors cursor-pointer"
                        title="Print Payment Voucher"
                      >
                        <Printer className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Printable Payment Voucher Modal */}
      {selectedPaymentForVoucher && (
        <PaymentReceiptModal
          isOpen={!!selectedPaymentForVoucher}
          onClose={() => setSelectedPaymentForVoucher(null)}
          payment={selectedPaymentForVoucher}
        />
      )}

      {/* Record Payment Receipt Modal */}
      {isRecordPaymentModalOpen && (
        <RecordPaymentModal
          isOpen={isRecordPaymentModalOpen}
          onClose={() => setIsRecordPaymentModalOpen(false)}
          invoice={null}
          invoices={invoices.filter(i => (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))) > 0)}
          onSuccess={({ payment: newPayment, invoice: updatedInvoice }) => {
            setPayments(prev => [newPayment, ...prev]);
            setInvoices(prev => prev.map(inv => inv.id === updatedInvoice.id ? updatedInvoice : inv));
            setIsRecordPaymentModalOpen(false);
            showNotification(
              `Receipt ${newPayment.receiptNumber} recorded for ₹${formatCurrencyINR(newPayment.amount)}. Invoice ${updatedInvoice.invoiceNumber} balance updated.`
            );
          }}
        />
      )}
    </div>
  );
};
