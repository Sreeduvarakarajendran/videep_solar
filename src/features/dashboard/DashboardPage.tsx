import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { 
  Users, 
  Boxes, 
  Receipt, 
  TrendingUp, 
  CreditCard, 
  CalendarCheck, 
  FileSpreadsheet, 
  UserPlus, 
  FileText, 
  ShoppingBag, 
  Sparkles, 
  Download, 
  Plus, 
  IndianRupee,
  Activity,
  Clock,
  AlertTriangle,
  RotateCw,
  Truck,
  Calendar,
  Filter,
  ArrowRight,
  ClipboardList,
  X
} from 'lucide-react';
import { collection, query, where, onSnapshot } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { formatCurrencyINR } from '@/lib/utils';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';
import { useAuthStore } from '@/stores/useAuthStore';
import { crmService } from '@/services/crmService';
import { quotationService } from '@/services/quotationService';
import { billingService } from '@/services/billingService';
import { inventoryService } from '@/services/inventoryService';
import { dispatchService } from '@/services/dispatchService';
import { auditService } from '@/services/auditService';
import { LeadFormModal } from '@/features/crm/components/LeadFormModal';
import { QuotationFormModal } from '@/features/quotations/components/QuotationFormModal';
import { LeadImportModal } from '@/features/crm/components/LeadImportModal';
import { ExplainInsightModal, InsightDetail } from '@/components/layout/ExplainInsightModal';
import { getCanonicalCustomerName } from '@/features/crm/utils/leadUtils';
import type { 
  Lead, 
  FollowUp, 
  Quotation, 
  SalesOrder, 
  Product, 
  Invoice, 
  PaymentReceipt, 
  Dispatch 
} from '@/types';
import type { AuditLog } from '@/types/audit.types';

export type DateRangeOption = 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'THIS_YEAR' | 'CUSTOM';
export type SalesViewMode = 'DAILY' | 'WEEKLY' | 'MONTHLY' | 'YEARLY';

interface DateBounds {
  start: Date;
  end: Date;
}

function getDateBounds(option: DateRangeOption, customStart?: string, customEnd?: string): DateBounds {
  const now = new Date();
  const start = new Date(now);
  const end = new Date(now);

  switch (option) {
    case 'TODAY':
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'THIS_WEEK': {
      const day = now.getDay();
      const diff = now.getDate() - day + (day === 0 ? -6 : 1); // Monday as week start
      start.setDate(diff);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    }
    case 'THIS_MONTH':
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'THIS_YEAR':
      start.setMonth(0, 1);
      start.setHours(0, 0, 0, 0);
      end.setHours(23, 59, 59, 999);
      break;
    case 'CUSTOM':
      if (customStart) {
        const s = new Date(customStart);
        s.setHours(0, 0, 0, 0);
        start.setTime(s.getTime());
      } else {
        start.setDate(1);
        start.setHours(0, 0, 0, 0);
      }
      if (customEnd) {
        const e = new Date(customEnd);
        e.setHours(23, 59, 59, 999);
        end.setTime(e.getTime());
      } else {
        end.setHours(23, 59, 59, 999);
      }
      break;
  }
  return { start, end };
}

function isWithinRange(dateStr: string | undefined | null, bounds: DateBounds): boolean {
  if (!dateStr) return false;
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return false;
  return d >= bounds.start && d <= bounds.end;
}

function formatRelativeTime(timestamp: string): string {
  try {
    const diffMs = Date.now() - new Date(timestamp).getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));
    if (diffMins < 1) return 'Just now';
    if (diffMins < 60) return `${diffMins}m ago`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays < 7) return `${diffDays}d ago`;
    return new Date(timestamp).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
  } catch {
    return timestamp;
  }
}

export const DashboardPage: React.FC = () => {
  const { profile, organization, hasPermission, role } = useAuthStore();
  const navigate = useNavigate();

  // Organization & Identity
  const orgId = organization?.id || profile?.organizationId || 'org_videep_solar_main';
  const userName = profile?.name || profile?.displayName || profile?.email?.split('@')[0] || 'User';
  const userRole = role || profile?.role || 'ADMIN';
  const userId = profile?.uid || 'user_current';

  // Filters State
  const [dateRange, setDateRange] = useState<DateRangeOption>('THIS_MONTH');
  const [customStartDate, setCustomStartDate] = useState<string>(() => {
    const d = new Date();
    d.setDate(1);
    return d.toISOString().slice(0, 10);
  });
  const [customEndDate, setCustomEndDate] = useState<string>(() => new Date().toISOString().slice(0, 10));
  const [salesViewMode, setSalesViewMode] = useState<SalesViewMode>('MONTHLY');
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [lastRefreshedAt, setLastRefreshedAt] = useState<Date>(new Date());

  // Raw Interconnected Data Store
  const [leads, setLeads] = useState<Lead[]>([]);
  const [followUps, setFollowUps] = useState<FollowUp[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [salesOrders, setSalesOrders] = useState<SalesOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [payments, setPayments] = useState<PaymentReceipt[]>([]);
  const [dispatches, setDispatches] = useState<Dispatch[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Quick Action & Auxiliary Modals
  const [isNewLeadOpen, setIsNewLeadOpen] = useState<boolean>(false);
  const [isNewQuoteOpen, setIsNewQuoteOpen] = useState<boolean>(false);
  const [isImportOpen, setIsImportOpen] = useState<boolean>(false);
  const [isShortcutsModalOpen, setIsShortcutsModalOpen] = useState<boolean>(false);
  const [isSolarAiModalOpen, setIsSolarAiModalOpen] = useState<boolean>(false);
  const [selectedInsightForExplain, setSelectedInsightForExplain] = useState<InsightDetail | null>(null);
  const [selectedAlertTask, setSelectedAlertTask] = useState<any | null>(null);

  // Load All Interconnected Business Data
  const fetchData = useCallback(async () => {
    setIsRefreshing(true);
    try {
      const [
        leadsData,
        followUpsData,
        quotationsData,
        ordersData,
        productsData,
        invoicesData,
        paymentsData,
        dispatchesData,
        auditLogsData,
      ] = await Promise.all([
        crmService.getLeads(orgId).catch(() => []),
        crmService.getFollowUps(orgId).catch(() => []),
        quotationService.getQuotations(orgId).catch(() => []),
        quotationService.getSalesOrders(orgId).catch(() => []),
        inventoryService.getProducts(orgId).catch(() => []),
        billingService.getInvoices(orgId).catch(() => []),
        billingService.getPayments(orgId).catch(() => []),
        dispatchService.getDispatches(orgId).catch(() => []),
        auditService.getAuditLogs(orgId).catch(() => []),
      ]);

      setLeads(leadsData);
      setFollowUps(followUpsData);
      setQuotations(quotationsData);
      setSalesOrders(ordersData);
      setProducts(productsData);
      setInvoices(invoicesData);
      setPayments(paymentsData);
      setDispatches(dispatchesData);
      setAuditLogs(auditLogsData);
      setLastRefreshedAt(new Date());
    } catch (err) {
      console.error('Failed to load dashboard data:', err);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  // Real-Time Synchronization with Mobile App Ecosystem & Live Cloud Updates
  useEffect(() => {
    if (!orgId) return;

    let unsubQuotes: (() => void) | undefined;
    let unsubLeads: (() => void) | undefined;

    // 1. Live Quotations Listener (Reflects Mobile App approvals & customer acceptances instantly)
    try {
      const quotesRef = collection(db, 'quotations');
      const qQuotes = query(quotesRef, where('organizationId', '==', orgId));
      unsubQuotes = onSnapshot(
        qQuotes,
        (snapshot) => {
          if (!snapshot.empty) {
            const liveQuotes = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Quotation));
            liveQuotes.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
            setQuotations(liveQuotes);
            setLastRefreshedAt(new Date());
          }
        },
        (err) => {
          console.warn('Real-time quotation snapshot note:', err.message);
        }
      );
    } catch (err: any) {
      console.warn('Live quotation sync setup note:', err?.message);
    }

    // 2. Live Leads Listener (Reflects Site Surveys, Technician Assignments & Lead Progress)
    try {
      const leadsRef = collection(db, 'leads');
      const qLeads = query(leadsRef, where('organizationId', '==', orgId));
      unsubLeads = onSnapshot(
        qLeads,
        (snapshot) => {
          if (!snapshot.empty) {
            const liveLeads = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Lead));
            liveLeads.sort((a, b) => new Date(b.createdDate || b.createdAt || 0).getTime() - new Date(a.createdDate || a.createdAt || 0).getTime());
            setLeads(liveLeads);
            setLastRefreshedAt(new Date());
          }
        },
        (err) => {
          console.warn('Real-time leads snapshot note:', err.message);
        }
      );
    } catch (err: any) {
      console.warn('Live leads sync setup note:', err?.message);
    }

    return () => {
      if (unsubQuotes) unsubQuotes();
      if (unsubLeads) unsubLeads();
    };
  }, [orgId]);

  // Active Date Bounds calculation
  const dateBounds = useMemo(() => {
    return getDateBounds(dateRange, customStartDate, customEndDate);
  }, [dateRange, customStartDate, customEndDate]);

  // Role Scope Filtered Leads
  const scopedLeads = useMemo(() => {
    if (userRole === 'SALES') {
      return leads.filter(l => 
        l.assignedTo === userId || 
        l.salesExecutiveId === userId || 
        !l.assignedTo
      );
    }
    return leads;
  }, [leads, userRole, userId]);

  // Date Filtered Sets
  const filteredLeads = useMemo(() => {
    return scopedLeads.filter(l => isWithinRange(l.createdDate, dateBounds));
  }, [scopedLeads, dateBounds]);

  const filteredQuotations = useMemo(() => {
    return quotations.filter(q => isWithinRange(q.createdAt, dateBounds));
  }, [quotations, dateBounds]);

  const filteredSalesOrders = useMemo(() => {
    return salesOrders.filter(so => isWithinRange(so.orderDate || so.createdAt, dateBounds));
  }, [salesOrders, dateBounds]);

  const filteredInvoices = useMemo(() => {
    return invoices.filter(inv => isWithinRange(inv.invoiceDate || inv.createdAt, dateBounds));
  }, [invoices, dateBounds]);

  const filteredPayments = useMemo(() => {
    return payments.filter(p => isWithinRange(p.paymentDate || p.createdAt, dateBounds));
  }, [payments, dateBounds]);

  // =========================================================================
  // CALCULATED METRICS ACCORDING TO SYSTEM BUSINESS LOGIC
  // =========================================================================

  // 1. CRM Metrics
  const totalLeadsCount = filteredLeads.length;
  const newLeadsCount = filteredLeads.filter(l => l.status === 'NEW').length;
  const wonLeadsCount = filteredLeads.filter(l => l.status === 'WON').length;
  const lostLeadsCount = filteredLeads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
  const conversionRate = totalLeadsCount > 0 
    ? ((wonLeadsCount / totalLeadsCount) * 100).toFixed(1) 
    : '0.0';

  // CRM Pipeline Stages
  const pipelineStages = useMemo(() => {
    const counts = {
      NEW: 0,
      ASSIGNED: 0,
      CONTACTED: 0,
      FOLLOW_UP: 0,
      QUALIFIED: 0,
      OPPORTUNITY: 0,
      WON: 0,
      LOST: 0,
    };
    scopedLeads.forEach(l => {
      if (l.status in counts) {
        counts[l.status as keyof typeof counts]++;
      }
    });
    const total = scopedLeads.length || 1;
    return [
      { id: 'NEW', label: 'New Lead', count: counts.NEW, pct: Math.round((counts.NEW / total) * 100), color: '#359FA0' },
      { id: 'ASSIGNED', label: 'Assigned', count: counts.ASSIGNED, pct: Math.round((counts.ASSIGNED / total) * 100), color: '#8AD6D1' },
      { id: 'CONTACTED', label: 'Contacted', count: counts.CONTACTED, pct: Math.round((counts.CONTACTED / total) * 100), color: '#3b82f6' },
      { id: 'FOLLOW_UP', label: 'Follow-up', count: counts.FOLLOW_UP, pct: Math.round((counts.FOLLOW_UP / total) * 100), color: '#f59e0b' },
      { id: 'QUALIFIED', label: 'Site Survey', count: counts.QUALIFIED, pct: Math.round((counts.QUALIFIED / total) * 100), color: '#8b5cf6' },
      { id: 'OPPORTUNITY', label: 'Quotation', count: counts.OPPORTUNITY, pct: Math.round((counts.OPPORTUNITY / total) * 100), color: '#FF8C52' },
      { id: 'WON', label: 'Converted', count: counts.WON, pct: Math.round((counts.WON / total) * 100), color: '#10b981' },
      { id: 'LOST', label: 'Lost / Closed', count: counts.LOST, pct: Math.round((counts.LOST / total) * 100), color: '#64748b' },
    ];
  }, [scopedLeads]);

  // Active Lead IDs lookup for cross-referencing valid active operations
  const activeLeadIds = useMemo(() => new Set(leads.filter(l => !l.isDeleted).map(l => l.id)), [leads]);

  // Awaiting Follow-ups
  const todayStr = new Date().toISOString().slice(0, 10);
  const pendingFollowUps = useMemo(() => {
    return followUps
      .filter(f => Boolean(f.leadId && activeLeadIds.has(f.leadId)) && f.status !== 'COMPLETED')
      .sort((a, b) => (a.scheduledAt || '').localeCompare(b.scheduledAt || ''));
  }, [followUps, activeLeadIds]);

  // Team Workload
  const teamWorkload = useMemo(() => {
    const map: Record<string, { name: string; total: number; won: number }> = {};
    leads.forEach(l => {
      const rep = l.assignedToName || l.salesExecutiveName || 'Unassigned';
      if (!map[rep]) map[rep] = { name: rep, total: 0, won: 0 };
      map[rep].total++;
      if (l.status === 'WON') map[rep].won++;
    });
    return Object.values(map).sort((a, b) => b.total - a.total).slice(0, 5);
  }, [leads]);

  // 2. Quotation Metrics
  const totalQuotationsCount = filteredQuotations.length;
  const pendingQuotationsCount = quotations.filter(q => 
    q.status === 'DRAFT' || 
    q.status === 'UNDER_REVIEW' || 
    q.status === 'PENDING_ADMIN_APPROVAL' ||
    q.status === 'CHANGES_REQUESTED'
  ).length;

  const quotationStatusOverview = useMemo(() => {
    const map: Record<string, { count: number; value: number }> = {
      DRAFT: { count: 0, value: 0 },
      UNDER_REVIEW: { count: 0, value: 0 },
      APPROVED: { count: 0, value: 0 },
      SENT: { count: 0, value: 0 },
      ACCEPTED: { count: 0, value: 0 },
      REJECTED: { count: 0, value: 0 },
      EXPIRED: { count: 0, value: 0 },
    };

    quotations.forEach(q => {
      const st = (q.status === 'PENDING_ADMIN_APPROVAL' || q.status === 'CHANGES_REQUESTED') ? 'UNDER_REVIEW' : q.status;
      if (map[st]) {
        map[st].count++;
        map[st].value += (q.grandTotal || 0);
      }
    });

    return [
      { key: 'DRAFT', label: 'Draft', ...map.DRAFT, badgeColor: 'bg-slate-100 text-slate-700' },
      { key: 'UNDER_REVIEW', label: 'Pending Approval', ...map.UNDER_REVIEW, badgeColor: 'bg-amber-100 text-amber-800' },
      { key: 'APPROVED', label: 'Approved', ...map.APPROVED, badgeColor: 'bg-teal-100 text-teal-800' },
      { key: 'SENT', label: 'Sent to Customer', ...map.SENT, badgeColor: 'bg-blue-100 text-blue-800' },
      { key: 'ACCEPTED', label: 'Accepted', ...map.ACCEPTED, badgeColor: 'bg-emerald-100 text-emerald-800' },
      { key: 'REJECTED', label: 'Rejected', ...map.REJECTED, badgeColor: 'bg-rose-100 text-rose-800' },
      { key: 'EXPIRED', label: 'Expired / Cancelled', ...map.EXPIRED, badgeColor: 'bg-slate-100 text-slate-600' },
    ];
  }, [quotations]);

  // 3. Sales Orders & Project Progress
  const totalSalesOrdersCount = filteredSalesOrders.length;
  const activeProjectsCount = salesOrders.filter(so => 
    ['CONFIRMED', 'PROCESSING', 'PARTIALLY_DISPATCHED', 'ACCEPTED'].includes(so.status) &&
    so.status !== 'CANCELLED' && 
    so.status !== 'COMPLETED'
  ).length;

  const ordersProgressSummary = useMemo(() => {
    const total = salesOrders.length;
    const pending = salesOrders.filter(o => o.status === 'DRAFT' || o.status === 'ACCEPTED').length;
    const confirmed = salesOrders.filter(o => o.status === 'CONFIRMED' || o.status === 'PROCESSING').length;
    const awaitingStock = salesOrders.filter(o => (o as any).stockStatus === 'SHORTAGE').length;
    const readyDispatch = salesOrders.filter(o => (o as any).stockStatus === 'RESERVED' && o.status !== 'DISPATCHED' && o.status !== 'COMPLETED').length;
    const partialDispatch = salesOrders.filter(o => o.status === 'PARTIALLY_DISPATCHED').length;
    const completed = salesOrders.filter(o => o.status === 'COMPLETED').length;

    return {
      total,
      pending,
      confirmed,
      awaitingStock,
      readyDispatch,
      partialDispatch,
      completed,
    };
  }, [salesOrders]);

  // 4. Financial & Billing Overview
  // Based strictly on actual non-cancelled invoices and payment receipts
  const activeInvoices = useMemo(() => invoices.filter(inv => inv.status !== 'CANCELLED'), [invoices]);
  const totalInvoicedAmount = useMemo(() => {
    return activeInvoices.reduce((acc, inv) => acc + (inv.grandTotal || 0), 0);
  }, [activeInvoices]);

  const totalPaymentsReceived = useMemo(() => {
    return payments.reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [payments]);

  // Period-scoped metrics derived from active date range
  const periodRevenue = useMemo(() => {
    return filteredInvoices
      .filter(inv => inv.status !== 'CANCELLED')
      .reduce((acc, inv) => acc + (inv.grandTotal || 0), 0);
  }, [filteredInvoices]);

  const periodPaymentsReceived = useMemo(() => {
    return filteredPayments.reduce((acc, p) => acc + (p.amount || 0), 0);
  }, [filteredPayments]);

  const totalOutstandingAmount = useMemo(() => {
    return activeInvoices.reduce((acc, inv) => acc + (inv.outstandingAmount || 0), 0);
  }, [activeInvoices]);

  const overdueInvoices = useMemo(() => {
    return activeInvoices.filter(inv => 
      inv.status === 'OVERDUE' || 
      (inv.dueDate && inv.dueDate < todayStr && inv.status !== 'PAID')
    );
  }, [activeInvoices, todayStr]);

  const totalOverdueAmount = useMemo(() => {
    return overdueInvoices.reduce((acc, inv) => acc + (inv.outstandingAmount || 0), 0);
  }, [overdueInvoices]);

  const fullyPaidInvoicesCount = useMemo(() => {
    return activeInvoices.filter(inv => inv.status === 'PAID').length;
  }, [activeInvoices]);

  const partiallyPaidInvoicesCount = useMemo(() => {
    return activeInvoices.filter(inv => inv.status === 'PARTIALLY_PAID').length;
  }, [activeInvoices]);

  // Aging of Outstanding Debt
  const debtAging = useMemo(() => {
    let current0To30 = 0;
    let overdue31To60 = 0;
    let overdue60Plus = 0;

    const nowMs = Date.now();
    activeInvoices.forEach(inv => {
      if (inv.outstandingAmount <= 0) return;
      const refDate = new Date(inv.dueDate || inv.invoiceDate).getTime();
      const ageDays = Math.max(0, Math.floor((nowMs - refDate) / (1000 * 60 * 60 * 24)));
      if (ageDays <= 30) {
        current0To30 += inv.outstandingAmount;
      } else if (ageDays <= 60) {
        overdue31To60 += inv.outstandingAmount;
      } else {
        overdue60Plus += inv.outstandingAmount;
      }
    });

    return { current0To30, overdue31To60, overdue60Plus };
  }, [activeInvoices]);

  // 5. Inventory Overview (Following Strict Reservation Rules)
  // Available Stock = Usable Physical Stock − Active Reservations
  const inventoryStats = useMemo(() => {
    const totalProducts = products.length;
    let totalPhysicalStock = 0;
    let totalReservedStock = 0;
    let totalAvailableStock = 0;
    const lowStockItems: Product[] = [];
    const outOfStockItems: Product[] = [];

    products.forEach(p => {
      const physical = p.totalPhysicalStock ?? p.currentStock ?? 0;
      const reserved = p.totalReservedStock ?? p.reservedStock ?? 0;
      const available = p.totalAvailableStock ?? Math.max(0, physical - reserved);
      const reorderThreshold = p.reorderLevel || p.minStock || 5;

      totalPhysicalStock += physical;
      totalReservedStock += reserved;
      totalAvailableStock += available;

      if (available <= 0) {
        outOfStockItems.push(p);
      } else if (available <= reorderThreshold) {
        lowStockItems.push(p);
      }
    });

    return {
      totalProducts,
      totalPhysicalStock,
      totalReservedStock,
      totalAvailableStock,
      lowStockCount: lowStockItems.length,
      outOfStockCount: outOfStockItems.length,
      lowStockItems: lowStockItems.slice(0, 5),
      outOfStockItems: outOfStockItems.slice(0, 5),
    };
  }, [products]);

  // 6. Sales Performance Chart Data (Real Recognized Invoices & Collections)
  const salesChartData = useMemo(() => {
    if (salesViewMode === 'DAILY') {
      // Last 7 days
      const days = [];
      for (let i = 6; i >= 0; i--) {
        const d = new Date();
        d.setDate(d.getDate() - i);
        const dayKey = d.toISOString().slice(0, 10);
        const label = d.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric' });
        
        const invoicedVal = activeInvoices
          .filter(inv => inv.invoiceDate?.startsWith(dayKey))
          .reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
        const collectedVal = payments
          .filter(p => p.paymentDate?.startsWith(dayKey))
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        days.push({ label, invoiced: invoicedVal, collected: collectedVal });
      }
      return days;
    }

    if (salesViewMode === 'WEEKLY') {
      // Last 6 weeks
      const weeks = [];
      const now = new Date();
      for (let w = 5; w >= 0; w--) {
        const wStart = new Date(now);
        wStart.setDate(wStart.getDate() - (w * 7 + 6));
        wStart.setHours(0, 0, 0, 0);
        const wEnd = new Date(wStart);
        wEnd.setDate(wEnd.getDate() + 6);
        wEnd.setHours(23, 59, 59, 999);

        const label = `Wk ${6 - w}`;
        const invoicedVal = activeInvoices
          .filter(inv => isWithinRange(inv.invoiceDate, { start: wStart, end: wEnd }))
          .reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
        const collectedVal = payments
          .filter(p => isWithinRange(p.paymentDate, { start: wStart, end: wEnd }))
          .reduce((sum, p) => sum + (p.amount || 0), 0);

        weeks.push({ label, invoiced: invoicedVal, collected: collectedVal });
      }
      return weeks;
    }

    if (salesViewMode === 'YEARLY') {
      // Group by year
      const yearsMap: Record<string, { invoiced: number; collected: number }> = {};
      activeInvoices.forEach(inv => {
        const yr = (inv.invoiceDate || '').slice(0, 4) || '2026';
        if (!yearsMap[yr]) yearsMap[yr] = { invoiced: 0, collected: 0 };
        yearsMap[yr].invoiced += (inv.grandTotal || 0);
      });
      payments.forEach(p => {
        const yr = (p.paymentDate || '').slice(0, 4) || '2026';
        if (!yearsMap[yr]) yearsMap[yr] = { invoiced: 0, collected: 0 };
        yearsMap[yr].collected += (p.amount || 0);
      });
      const keys = Object.keys(yearsMap).sort();
      if (keys.length === 0) keys.push('2026');
      return keys.map(k => ({ label: k, invoiced: yearsMap[k]?.invoiced || 0, collected: yearsMap[k]?.collected || 0 }));
    }

    // Default: MONTHLY (Last 6 Months)
    const months = [];
    const now = new Date();
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const mStart = new Date(d.getFullYear(), d.getMonth(), 1);
      const mEnd = new Date(d.getFullYear(), d.getMonth() + 1, 0, 23, 59, 59, 999);
      const label = d.toLocaleDateString('en-IN', { month: 'short' });

      const invoicedVal = activeInvoices
        .filter(inv => isWithinRange(inv.invoiceDate, { start: mStart, end: mEnd }))
        .reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);
      const collectedVal = payments
        .filter(p => isWithinRange(p.paymentDate, { start: mStart, end: mEnd }))
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      months.push({ label, invoiced: invoicedVal, collected: collectedVal });
    }
    return months;
  }, [activeInvoices, payments, salesViewMode]);

  const maxChartVal = useMemo(() => {
    let max = 10000;
    salesChartData.forEach(d => {
      if (d.invoiced > max) max = d.invoiced;
      if (d.collected > max) max = d.collected;
    });
    return max * 1.15;
  }, [salesChartData]);

  // 7. Pending Actionable Tasks & Critical Alerts
  const pendingTasks = useMemo(() => {
    const list: Array<{
      id: string;
      title: string;
      subtitle: string;
      count: number;
      severity: 'HIGH' | 'MEDIUM' | 'LOW';
      route: string;
      icon: React.ComponentType<{ className?: string }>;
    }> = [];

    // Follow-ups
    const overdueCount = followUps.filter(f => 
      Boolean(f.leadId && activeLeadIds.has(f.leadId)) &&
      (f.status === 'OVERDUE' || (f.scheduledAt && f.scheduledAt < todayStr && f.status !== 'COMPLETED'))
    ).length;
    if (overdueCount > 0 && hasPermission('CRM_VIEW')) {
      list.push({
        id: 'task_followups',
        title: 'Overdue Follow-ups',
        subtitle: `${overdueCount} customer consultations past scheduled date`,
        count: overdueCount,
        severity: 'HIGH',
        route: '/crm/leads?tab=followups',
        icon: CalendarCheck,
      });
    }

    // Site Surveys Pending
    const pendingSurveys = leads.filter(l => l.siteSurveyFormStatus === 'DRAFT' || l.status === 'QUALIFIED').length;
    if (pendingSurveys > 0 && (hasPermission('CRM_VIEW') || userRole === 'TECHNICAL')) {
      list.push({
        id: 'task_surveys',
        title: 'Site Surveys Pending',
        subtitle: `${pendingSurveys} feasibility checklists awaiting technical engineer`,
        count: pendingSurveys,
        severity: 'MEDIUM',
        route: '/crm/leads?status=QUALIFIED',
        icon: ClipboardList,
      });
    }

    // Quotations Awaiting Approval
    if (pendingQuotationsCount > 0 && hasPermission('QUOTATION_APPROVE')) {
      list.push({
        id: 'task_quotes',
        title: 'Quotations Awaiting Sign-off',
        subtitle: `${pendingQuotationsCount} CPQ proposals require administrative sign-off`,
        count: pendingQuotationsCount,
        severity: 'MEDIUM',
        route: '/quotations?status=UNDER_REVIEW',
        icon: FileText,
      });
    }

    // Orders Awaiting Stock
    if (ordersProgressSummary.awaitingStock > 0 && hasPermission('INVENTORY_VIEW')) {
      list.push({
        id: 'task_stock_orders',
        title: 'Orders Awaiting Stock',
        subtitle: `${ordersProgressSummary.awaitingStock} confirmed sales orders flagged with item shortage`,
        count: ordersProgressSummary.awaitingStock,
        severity: 'HIGH',
        route: '/sales-orders',
        icon: Boxes,
      });
    }

    // Orders Ready for Dispatch
    if (ordersProgressSummary.readyDispatch > 0 && hasPermission('INVENTORY_TRANSFER')) {
      list.push({
        id: 'task_ready_dispatch',
        title: 'Orders Ready for Dispatch',
        subtitle: `${ordersProgressSummary.readyDispatch} orders fully reserved, awaiting vehicle challan`,
        count: ordersProgressSummary.readyDispatch,
        severity: 'LOW',
        route: '/dispatch',
        icon: Truck,
      });
    }

    // Low Stock Alert
    if (inventoryStats.lowStockCount > 0 && hasPermission('INVENTORY_VIEW')) {
      list.push({
        id: 'task_low_stock',
        title: 'Critical SKUs Below Reorder Point',
        subtitle: `${inventoryStats.lowStockCount} hardware products require stock replenishment`,
        count: inventoryStats.lowStockCount,
        severity: 'HIGH',
        route: '/inventory',
        icon: AlertTriangle,
      });
    }

    // Telecalling Queue Leads Pending Call
    const pendingTelecalling = leads.filter(l => l.workflowStage === 'TELECALLING' || l.status === 'NEW').length;
    if (pendingTelecalling > 0 && (userRole === 'TELECALLING' || userRole === 'ADMIN' || userRole === 'MANAGER')) {
      list.push({
        id: 'task_telecalling',
        title: 'Telecalling Queue Pending',
        subtitle: `${pendingTelecalling} leads awaiting initial telecalling & assignment`,
        count: pendingTelecalling,
        severity: 'MEDIUM',
        route: '/crm/leads?tab=calls',
        icon: Users,
      });
    }

    // Customer Approved Quotations Pending Final Sales Order
    const customerApprovedPendingSo = quotations.filter(
      q => q.customerAcceptanceStatus === 'CUSTOMER_APPROVED' && !q.salesOrderId && q.isCurrentVersion !== false
    ).length;
    if (customerApprovedPendingSo > 0 && (userRole === 'TELECALLING' || userRole === 'ADMIN')) {
      list.push({
        id: 'task_final_so_pending',
        title: 'Customer Approved — Create Final SO',
        subtitle: `${customerApprovedPendingSo} approved quotations awaiting Final Sales Order creation`,
        count: customerApprovedPendingSo,
        severity: 'HIGH',
        route: userRole === 'TELECALLING' ? '/crm/leads?tab=calls' : '/quotations',
        icon: ShoppingBag,
      });
    }

    // Overdue Invoices
    if (overdueInvoices.length > 0 && (hasPermission('BILLING_VIEW') || userRole === 'ACCOUNTS')) {
      list.push({
        id: 'task_overdue_invoices',
        title: 'Overdue Tax Invoices',
        subtitle: `${overdueInvoices.length} invoices past due (${formatCurrencyINR(totalOverdueAmount)})`,
        count: overdueInvoices.length,
        severity: 'HIGH',
        route: '/billing/invoices?filter=OVERDUE',
        icon: Receipt,
      });
    }

    return list;
  }, [
    followUps, 
    activeLeadIds,
    leads, 
    quotations,
    pendingQuotationsCount, 
    ordersProgressSummary, 
    inventoryStats, 
    overdueInvoices, 
    totalOverdueAmount,
    hasPermission, 
    userRole, 
    todayStr
  ]);

  // Export Summary handler
  const handleExportData = () => {
    const summary = {
      exportDate: new Date().toISOString(),
      organization: organization?.name || 'Videep Solar Systems',
      user: userName,
      dateRange,
      kpis: {
        totalLeads: totalLeadsCount,
        newLeads: newLeadsCount,
        activeProjects: activeProjectsCount,
        totalQuotations: totalQuotationsCount,
        pendingQuotations: pendingQuotationsCount,
        totalSalesOrders: totalSalesOrdersCount,
        totalInvoiced: totalInvoicedAmount,
        totalPayments: totalPaymentsReceived,
        totalOutstanding: totalOutstandingAmount,
      },
    };

    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(summary, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `Videep_Solar_Operations_Report_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  return (
    <div className="space-y-4 px-4 py-3 select-none pb-28 max-w-[1536px] mx-auto text-[#27343A]">
      {/* 2. DASHBOARD HEADER (Title, User, Live indicator, Date-range filter, Refresh, Actions) */}
      <div className="bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-bold tracking-wider text-[#359FA0] bg-[#359FA0]/10 border border-[#8AD6D1]/50 px-2 py-0.5 rounded uppercase">
                ENTERPRISE CONTROL CENTER
              </span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                Live Sync Active
              </span>
            </div>

            <div className="flex items-center gap-2.5 mt-1.5">
              <h1 className="text-xl md:text-2xl font-black tracking-tight text-[#27343A]">
                Welcome back, <span className="text-[#359FA0]">{userName}</span>
              </h1>
              <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-800 border border-amber-200 uppercase tracking-wider">
                {userRole}
              </span>
            </div>

            <p className="text-xs text-[#738087] mt-1 flex items-center gap-2 flex-wrap">
              <Calendar className="h-3.5 w-3.5 text-[#359FA0]" />
              <span>{new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span>
              <span className="text-slate-300">•</span>
              <span>Refreshed: {lastRefreshedAt.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}</span>
            </p>
          </div>

          {/* Controls: Date Range Filters & Action Buttons */}
          <div className="flex items-center flex-wrap gap-2">
            {/* Date-Range Filter Selector */}
            <div className="inline-flex items-center bg-[#F5F8F7] p-1 rounded-lg border border-[#E5ECEA] text-xs">
              <Filter className="h-3.5 w-3.5 text-[#738087] ml-1 mr-1.5" />
              {(['TODAY', 'THIS_WEEK', 'THIS_MONTH', 'THIS_YEAR', 'CUSTOM'] as const).map((opt) => {
                const labels: Record<DateRangeOption, string> = {
                  TODAY: 'Today',
                  THIS_WEEK: 'This Week',
                  THIS_MONTH: 'This Month',
                  THIS_YEAR: 'This Year',
                  CUSTOM: 'Custom',
                };
                const isSelected = dateRange === opt;
                return (
                  <button
                    key={opt}
                    onClick={() => setDateRange(opt)}
                    className={`px-2.5 py-1 text-xs rounded-md transition-all cursor-pointer font-bold ${
                      isSelected
                        ? 'bg-[#359FA0] text-white shadow-xs'
                        : 'text-[#738087] hover:text-[#27343A] hover:bg-white/80'
                    }`}
                  >
                    {labels[opt]}
                  </button>
                );
              })}
            </div>

            {/* Refresh Action */}
            <Button
              variant="icon"
              onClick={fetchData}
              disabled={isRefreshing}
              icon={<RotateCw className={`h-4 w-4 text-amber-500 ${isRefreshing ? 'animate-spin' : ''}`} />}
              title="Refresh all business metrics from live store"
            />

            {/* Export Summary */}
            <Button
              variant="secondary"
              onClick={handleExportData}
              icon={<Download className="h-4 w-4 text-slate-600" />}
              title="Export operational summary JSON"
            >
              Export
            </Button>

            {/* Primary Action Button (Permission Guarded) */}
            {hasPermission('CRM_CREATE') && (
              <Button
                variant="primary"
                onClick={() => setIsNewLeadOpen(true)}
                icon={<Plus className="h-4 w-4 stroke-[2.5]" />}
              >
                New Lead
              </Button>
            )}
          </div>
        </div>

        {/* Custom Date Range Picker (Shown when CUSTOM is selected) */}
        {dateRange === 'CUSTOM' && (
          <div className="mt-3 pt-3 border-t border-[#E5ECEA] flex flex-wrap items-center gap-3 text-xs bg-[#F5F8F7] p-3 rounded-xl border border-slate-200/80">
            <span className="font-bold text-[#27343A] flex items-center gap-1.5 shrink-0">
              <Calendar className="h-4 w-4 text-[#359FA0]" />
              <span>Custom Date Range:</span>
            </span>

            {/* Quick Presets */}
            <div className="flex items-center gap-1.5 flex-wrap">
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const past15 = new Date(now.getTime() - 15 * 86400000);
                  setCustomStartDate(past15.toISOString().slice(0, 10));
                  setCustomEndDate(now.toISOString().slice(0, 10));
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-white hover:bg-teal-50 border border-slate-200 text-[#359FA0] cursor-pointer shadow-2xs transition-colors"
              >
                Last 15 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const past30 = new Date(now.getTime() - 30 * 86400000);
                  setCustomStartDate(past30.toISOString().slice(0, 10));
                  setCustomEndDate(now.toISOString().slice(0, 10));
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-white hover:bg-teal-50 border border-slate-200 text-[#359FA0] cursor-pointer shadow-2xs transition-colors"
              >
                Last 30 Days
              </button>
              <button
                type="button"
                onClick={() => {
                  const now = new Date();
                  const firstDay = new Date(now.getFullYear(), now.getMonth(), 1);
                  setCustomStartDate(firstDay.toISOString().slice(0, 10));
                  setCustomEndDate(now.toISOString().slice(0, 10));
                }}
                className="px-2.5 py-1 text-[11px] font-bold rounded-md bg-white hover:bg-teal-50 border border-slate-200 text-[#359FA0] cursor-pointer shadow-2xs transition-colors"
              >
                This Month
              </button>
            </div>

            <div className="h-4 w-px bg-slate-200 hidden sm:block" />

            <div className="flex items-center gap-2">
              <label className="text-[#738087] font-medium">From:</label>
              <input
                type="date"
                value={customStartDate}
                onChange={(e) => setCustomStartDate(e.target.value)}
                className="bg-white border border-[#E5ECEA] rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-[#27343A] focus:outline-hidden focus:border-[#359FA0] shadow-2xs cursor-pointer"
              />
            </div>
            <div className="flex items-center gap-2">
              <label className="text-[#738087] font-medium">To:</label>
              <input
                type="date"
                value={customEndDate}
                onChange={(e) => setCustomEndDate(e.target.value)}
                className="bg-white border border-[#E5ECEA] rounded-lg px-2.5 py-1 text-xs font-mono font-bold text-[#27343A] focus:outline-hidden focus:border-[#359FA0] shadow-2xs cursor-pointer"
              />
            </div>

            <span className="text-[11px] font-semibold text-[#738087] ml-auto">
              Filtering records created between <span className="font-mono text-[#27343A] font-bold">{customStartDate}</span> and <span className="font-mono text-[#27343A] font-bold">{customEndDate}</span>
            </span>
          </div>
        )}
      </div>

      {/* 3. BUSINESS OVERVIEW – 8 KPI CARDS (Section B) */}
      <div className="space-y-2">
        <div className="flex items-center justify-between text-xs">
          <h2 className="font-bold text-[#27343A] text-xs uppercase tracking-wider flex items-center gap-1.5">
            <TrendingUp className="h-4 w-4 text-[#359FA0]" />
            <span>Business Performance Overview</span>
          </h2>
          <span className="text-[11px] text-[#738087]">
            Active Scope: {dateRange.replace('_', ' ')}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {/* Card 1: Total Leads */}
          {hasPermission('CRM_VIEW') && (
            <div 
              onClick={() => navigate('/crm/leads')}
              className="bg-white border border-[#E5ECEA] hover:border-[#359FA0] rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-[#359FA0]">
                  Total Leads
                </span>
                <div className="w-8 h-8 rounded-lg bg-[#359FA0]/10 text-[#359FA0] flex items-center justify-center border border-[#8AD6D1]/30">
                  <Users className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-[#27343A] leading-tight">
                {isLoading ? '...' : <CountingNumber number={totalLeadsCount} inView />}
              </div>
              <p className="text-[11px] text-[#738087] mt-1 flex items-center justify-between">
                <span><CountingNumber number={scopedLeads.length} inView /> all-time</span>
                <span className="font-semibold text-emerald-600">
                  <CountingNumber number={conversionRate} decimalPlaces={1} suffix="% Won Rate" inView />
                </span>
              </p>
            </div>
          )}

          {/* Card 2: New Leads */}
          {hasPermission('CRM_VIEW') && (
            <div 
              onClick={() => navigate('/crm/leads?status=NEW')}
              className="bg-white border border-[#E5ECEA] hover:border-[#359FA0] rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-[#359FA0]">
                  New Leads
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-100">
                  <UserPlus className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-[#27343A] leading-tight">
                {isLoading ? '...' : <CountingNumber number={newLeadsCount} inView />}
              </div>
              <p className="text-[11px] text-[#738087] mt-1">
                Awaiting initial contact / assignment
              </p>
            </div>
          )}

          {/* Card 3: Active Projects / Confirmed Orders */}
          {hasPermission('SALES_ORDER_VIEW') && (
            <div 
              onClick={() => navigate('/sales-orders')}
              className="bg-white border border-[#E5ECEA] hover:border-[#359FA0] rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-[#359FA0]">
                  Active Projects
                </span>
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center border border-teal-100">
                  <ShoppingBag className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-[#27343A] leading-tight">
                {isLoading ? '...' : <CountingNumber number={activeProjectsCount} inView />}
              </div>
              <p className="text-[11px] text-teal-700 font-semibold mt-1">
                In engineering, procurement or fulfillment
              </p>
            </div>
          )}

          {/* Card 4: Total Quotations */}
          {hasPermission('QUOTATION_VIEW') && (
            <div 
              onClick={() => navigate('/quotations')}
              className="bg-white border border-[#E5ECEA] hover:border-[#359FA0] rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-[#359FA0]">
                  Total Quotations
                </span>
                <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center border border-blue-100">
                  <FileText className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-[#27343A] leading-tight">
                {isLoading ? '...' : <CountingNumber number={totalQuotationsCount} inView />}
              </div>
              <p className="text-[11px] text-[#738087] mt-1">
                <CountingNumber number={quotations.length} inView /> total generated across team
              </p>
            </div>
          )}

          {/* Card 5: Pending Quotations */}
          {hasPermission('QUOTATION_VIEW') && (
            <div 
              onClick={() => navigate('/quotations?status=UNDER_REVIEW')}
              className="bg-white border border-[#E5ECEA] hover:border-amber-400 rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-amber-700">
                  Pending Quotations
                </span>
                <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center border border-amber-200">
                  <Clock className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-amber-700 leading-tight">
                {isLoading ? '...' : <CountingNumber number={pendingQuotationsCount} inView />}
              </div>
              <p className="text-[11px] text-amber-800 font-medium mt-1">
                Drafts and proposals awaiting approval
              </p>
            </div>
          )}

          {/* Card 6: Total Sales Orders */}
          {hasPermission('SALES_ORDER_VIEW') && (
            <div 
              onClick={() => navigate('/sales-orders')}
              className="bg-white border border-[#E5ECEA] hover:border-[#359FA0] rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-[#359FA0]">
                  Total Sales Orders
                </span>
                <div className="w-8 h-8 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center border border-purple-100">
                  <FileSpreadsheet className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-[#27343A] leading-tight">
                {isLoading ? '...' : <CountingNumber number={totalSalesOrdersCount} inView />}
              </div>
              <p className="text-[11px] text-[#738087] mt-1">
                <CountingNumber number={ordersProgressSummary.completed} inView /> fulfilled and closed
              </p>
            </div>
          )}

          {/* Card 7: Total Revenue (Authorized Financial Access Only) */}
          {hasPermission('BILLING_VIEW') && (
            <div 
              onClick={() => navigate('/billing/invoices')}
              className="bg-white border border-[#E5ECEA] hover:border-emerald-400 rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-emerald-700">
                  Total Revenue
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center border border-emerald-100">
                  <IndianRupee className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-emerald-700 leading-tight">
                {isLoading ? '...' : (
                  <CountingNumber
                    number={dateRange === 'THIS_MONTH' && periodRevenue > 0 ? periodRevenue : totalInvoicedAmount}
                    prefix="₹"
                    decimalPlaces={2}
                    currency
                    inView
                  />
                )}
              </div>
              <p className="text-[11px] text-[#738087] mt-1 flex items-center justify-between">
                <span>
                  <CountingNumber
                    number={periodPaymentsReceived > 0 ? periodPaymentsReceived : totalPaymentsReceived}
                    prefix="₹"
                    decimalPlaces={2}
                    currency
                    inView
                  /> collected
                </span>
                <span className="text-[10px] text-slate-400 font-mono">
                  Total: <CountingNumber number={totalInvoicedAmount} prefix="₹" decimalPlaces={2} currency inView />
                </span>
              </p>
            </div>
          )}

          {/* Card 8: Outstanding Payments */}
          {hasPermission('PAYMENT_VIEW') && (
            <div 
              onClick={() => navigate('/billing/invoices?filter=OVERDUE')}
              className="bg-white border border-[#E5ECEA] hover:border-rose-400 rounded-xl p-4 shadow-2xs hover:shadow-xs transition-all cursor-pointer group"
            >
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-bold text-[#738087] uppercase tracking-wider group-hover:text-rose-700">
                  Outstanding Payments
                </span>
                <div className="w-8 h-8 rounded-lg bg-rose-50 text-rose-600 flex items-center justify-center border border-rose-100">
                  <CreditCard className="h-4 w-4" />
                </div>
              </div>
              <div className="text-2xl font-black text-rose-700 leading-tight">
                {isLoading ? '...' : (
                  <CountingNumber
                    number={totalOutstandingAmount}
                    prefix="₹"
                    decimalPlaces={2}
                    currency
                    inView
                  />
                )}
              </div>
              <p className="text-[11px] text-rose-600 font-semibold mt-1">
                <CountingNumber number={overdueInvoices.length} inView /> invoices overdue (
                <CountingNumber number={totalOverdueAmount} prefix="₹" decimalPlaces={2} currency inView />)
              </p>
            </div>
          )}
        </div>
      </div>

      {/* 4. PENDING ACTIONABLE TASKS & CRITICAL ALERTS (Section I) */}
      {pendingTasks.length > 0 && (
        <div className="bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-3">
          <div className="flex items-center justify-between text-xs">
            <div className="flex items-center gap-2">
              <span className="flex h-2 w-2 rounded-full bg-rose-500 animate-ping" />
              <h2 className="font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4 text-rose-500" />
                <span>Pending Tasks & Critical Operations Alerts</span>
              </h2>
            </div>
            <span className="text-xs font-bold text-rose-700 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
              <CountingNumber number={pendingTasks.length} inView /> Action Items Require Attention
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-2.5">
            {pendingTasks.map((t) => {
              const Icon = t.icon;
              const borderStyles = {
                HIGH: 'border-l-4 border-l-rose-500',
                MEDIUM: 'border-l-4 border-l-amber-500',
                LOW: 'border-l-4 border-l-blue-500',
              }[t.severity];

              return (
                <div
                  key={t.id}
                  onClick={() => setSelectedAlertTask(t)}
                  className={`p-3 bg-[#F5F8F7] border border-[#E5ECEA] hover:bg-white rounded-lg transition-all flex items-start justify-between gap-3 cursor-pointer group ${borderStyles}`}
                >
                  <div className="flex items-start gap-2.5">
                    <div className="p-1.5 rounded-md bg-white border border-[#E5ECEA] text-[#359FA0] group-hover:text-amber-600 transition-colors">
                      <Icon className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-[#27343A] group-hover:text-[#359FA0]">
                        {t.title}
                      </h4>
                      <p className="text-[11px] text-[#738087] leading-snug mt-0.5">
                        {t.subtitle}
                      </p>
                    </div>
                  </div>
                  <span className="text-xs font-mono font-bold text-[#27343A] bg-white px-2 py-0.5 rounded border border-[#E5ECEA] shrink-0">
                    <CountingNumber number={t.count} inView />
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 5. SALES PERFORMANCE & FINANCIAL CHARTS (Section C) */}
      {hasPermission('BILLING_VIEW') && (
        <div className="bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#E5ECEA]">
            <div>
              <h2 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-[#359FA0]" />
                <span>Sales Performance</span>
              </h2>
              <p className="text-[11px] text-[#738087] mt-0.5">
                Computed strictly from recognized tax invoices and confirmed payment receipts
              </p>
            </div>

            {/* View Mode Toggle */}
            <div className="flex items-center gap-2">
              <div className="inline-flex items-center bg-[#F5F8F7] p-0.5 rounded-md border border-[#E5ECEA] text-xs">
                {(['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'] as const).map((mode) => (
                  <button
                    key={mode}
                    onClick={() => setSalesViewMode(mode)}
                    className={`px-2.5 py-1 text-xs rounded transition-all cursor-pointer font-bold ${
                      salesViewMode === mode
                        ? 'bg-[#359FA0] text-white shadow-xs'
                        : 'text-[#738087] hover:text-[#27343A]'
                    }`}
                  >
                    {mode.charAt(0) + mode.slice(1).toLowerCase()}
                  </button>
                ))}
              </div>

              {/* Legend */}
              <div className="hidden md:flex items-center gap-3 text-xs font-medium ml-2 text-[#738087]">
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#FF8C52]" />
                  Invoiced Sales
                </span>
                <span className="flex items-center gap-1.5">
                  <span className="w-2.5 h-2.5 rounded-xs bg-emerald-500" />
                  Cash Collected
                </span>
              </div>
            </div>
          </div>

          {/* Chart Canvas Visual */}
          <div className="h-56 w-full flex items-end justify-between pt-6 px-3 border-b border-slate-100 pb-3 gap-2">
            {salesChartData.map((d, idx) => {
              const invoicedHeight = Math.max(8, Math.round((d.invoiced / maxChartVal) * 180));
              const collectedHeight = Math.max(6, Math.round((d.collected / maxChartVal) * 180));

              return (
                <div key={idx} className="flex flex-col items-center flex-1 max-w-[120px] group">
                  <div className="flex items-end justify-center gap-1.5 h-44 w-full">
                    {/* Invoiced Bar */}
                    <div
                      style={{ height: `${invoicedHeight}px` }}
                      className="w-4 sm:w-6 rounded-t-sm bg-[#FF8C52] hover:brightness-110 transition-all cursor-pointer shadow-2xs relative flex flex-col items-center justify-start"
                      title={`${d.label} Invoiced: ${formatCurrencyINR(d.invoiced)}`}
                    >
                      {d.invoiced > 0 && (
                        <div className="absolute -top-6 px-1.5 py-0.5 rounded bg-slate-900 text-white text-[9px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xs pointer-events-none z-20">
                          {formatCurrencyINR(d.invoiced)}
                        </div>
                      )}
                    </div>
                    {/* Collected Bar */}
                    <div
                      style={{ height: `${collectedHeight}px` }}
                      className="w-4 sm:w-6 rounded-t-sm bg-emerald-500 hover:brightness-110 transition-all cursor-pointer shadow-2xs relative flex flex-col items-center justify-start"
                      title={`${d.label} Collected: ${formatCurrencyINR(d.collected)}`}
                    >
                      {d.collected > 0 && (
                        <div className="absolute -top-6 px-1.5 py-0.5 rounded bg-emerald-950 text-white text-[9px] font-mono font-bold opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap shadow-xs pointer-events-none z-20">
                          {formatCurrencyINR(d.collected)}
                        </div>
                      )}
                    </div>
                  </div>
                  <span className="text-[11px] font-bold text-[#738087] mt-2 group-hover:text-[#27343A]">
                    {d.label}
                  </span>
                </div>
              );
            })}
          </div>

          {/* Financial Summary Cards */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA]">
              <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block">
                Total Invoiced
              </span>
              <span className="text-base font-black text-[#27343A] block mt-0.5">
                {formatCurrencyINR(totalInvoicedAmount)}
              </span>
            </div>
            <div className="p-3 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA]">
              <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block">
                Payments Received
              </span>
              <span className="text-base font-black text-emerald-700 block mt-0.5">
                {formatCurrencyINR(totalPaymentsReceived)}
              </span>
            </div>
            <div className="p-3 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA]">
              <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block">
                Total Outstanding
              </span>
              <span className="text-base font-black text-rose-700 block mt-0.5">
                {formatCurrencyINR(totalOutstandingAmount)}
              </span>
            </div>
            <div className="p-3 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA]">
              <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block">
                Collection Ratio
              </span>
              <span className="text-base font-black text-[#359FA0] block mt-0.5">
                {totalInvoicedAmount > 0 
                  ? ((totalPaymentsReceived / totalInvoicedAmount) * 100).toFixed(1) + '%' 
                  : '0.0%'}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* 6. CRM LEAD PIPELINE & QUOTATION OVERVIEW (Sections D & E) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (7 cols): CRM Lead Progression */}
        {hasPermission('CRM_VIEW') && (
          <div className="lg:col-span-7 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-[#359FA0]" />
                  <span>CRM Lead Pipeline Progression</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Full funnel: {totalLeadsCount} active leads • {wonLeadsCount} won • {lostLeadsCount} closed/lost ({conversionRate}% win rate)
                </p>
              </div>
              <Link 
                to="/crm/leads"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>View Register</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Pipeline Stage Progress Bars */}
            <div className="space-y-2.5">
              {pipelineStages.map((stage) => (
                <div 
                  key={stage.id}
                  onClick={() => navigate(`/crm/leads?status=${stage.id}`)}
                  className="p-2 bg-[#F5F8F7] hover:bg-slate-100/80 rounded-lg border border-[#E5ECEA] transition-colors cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#27343A] group-hover:text-[#359FA0]">
                      {stage.label}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-[#27343A]">{stage.count} leads</span>
                      <span className="text-[11px] text-[#738087] font-medium">({stage.pct}%)</span>
                    </div>
                  </div>
                  <div className="w-full h-2 rounded-full bg-slate-200/80 overflow-hidden">
                    <div 
                      style={{ width: `${Math.max(4, stage.pct)}%`, backgroundColor: stage.color }} 
                      className="h-full rounded-full transition-all"
                    />
                  </div>
                </div>
              ))}
            </div>

            {/* Bottom Split: Follow-ups Awaiting Action & Team Workload */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E5ECEA]">
              {/* Follow-ups */}
              <div>
                <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block mb-2">
                  Upcoming Consultations ({pendingFollowUps.length})
                </span>
                <div className="space-y-1.5">
                  {pendingFollowUps.slice(0, 3).map((f) => (
                    <div 
                      key={f.id}
                      onClick={() => navigate('/crm/leads?tab=followups')}
                      className="p-2 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs flex items-center justify-between cursor-pointer hover:bg-white transition-colors"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-[#27343A] block truncate">{f.leadName || f.leadCompany || 'Customer'}</span>
                        <span className="text-[10px] text-[#738087]">{f.type || 'Call'} • {f.scheduledAt?.slice(0, 10)}</span>
                      </div>
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-amber-100 text-amber-800">
                        {f.status}
                      </span>
                    </div>
                  ))}
                  {pendingFollowUps.length === 0 && (
                    <p className="text-xs text-[#738087] italic p-2">No follow-ups currently scheduled.</p>
                  )}
                </div>
              </div>

              {/* Workload */}
              <div>
                <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block mb-2">
                  Assigned Team Workload
                </span>
                <div className="space-y-1.5">
                  {teamWorkload.map((tw) => (
                    <div key={tw.name} className="p-2 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs flex items-center justify-between">
                      <span className="font-semibold text-[#27343A] truncate">{tw.name}</span>
                      <span className="font-mono text-[11px] font-bold text-[#359FA0]">
                        {tw.total} leads ({tw.won} won)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Right Column (5 cols): Quotation Overview */}
        {hasPermission('QUOTATION_VIEW') && (
          <div className="lg:col-span-5 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <FileText className="h-4 w-4 text-[#359FA0]" />
                  <span>Quotation Status & Pipeline</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Official CPQ engineering proposals and contract values
                </p>
              </div>
              <Link 
                to="/quotations"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>All Quotes</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Quotations Status List */}
            <div className="space-y-2">
              {quotationStatusOverview.map((st) => (
                <div
                  key={st.key}
                  onClick={() => navigate(`/quotations?status=${st.key}`)}
                  className="p-2.5 bg-[#F5F8F7] hover:bg-slate-100/80 rounded-lg border border-[#E5ECEA] flex items-center justify-between text-xs transition-colors cursor-pointer group"
                >
                  <div className="flex items-center gap-2">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${st.badgeColor}`}>
                      {st.count}
                    </span>
                    <span className="font-semibold text-[#27343A] group-hover:text-[#359FA0]">
                      {st.label}
                    </span>
                  </div>
                  <span className="font-mono font-bold text-[#27343A]">
                    {formatCurrencyINR(st.value)}
                  </span>
                </div>
              ))}
            </div>

            {/* Quick Summary Banner */}
            <div className="p-3 bg-amber-50/70 border border-amber-200/80 rounded-lg flex items-center justify-between text-xs text-amber-900">
              <div>
                <span className="font-bold block">Quotation Approval Governance</span>
                <span className="text-[11px] text-amber-800">
                  {pendingQuotationsCount} proposals awaiting sign-off
                </span>
              </div>
              <button
                onClick={() => navigate('/quotations?status=UNDER_REVIEW')}
                className="px-2.5 py-1 rounded bg-amber-600 hover:bg-amber-700 text-white font-bold text-[11px] cursor-pointer shadow-2xs"
              >
                Review
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 7. SALES ORDERS, DISPATCH & INVENTORY (Sections F & G) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (6 cols): Sales Orders & Dispatch Progress */}
        {hasPermission('SALES_ORDER_VIEW') && (
          <div className="lg:col-span-6 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <FileSpreadsheet className="h-4 w-4 text-[#359FA0]" />
                  <span>Sales Orders & Project Progress</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Official project fulfillment status and logistical dispatches
                </p>
              </div>
              <Link 
                to="/sales-orders"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>Orders</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Order Status Cards Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div 
                onClick={() => navigate('/sales-orders')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Total Orders</span>
                <span className="text-lg font-black text-[#27343A] block mt-0.5">{ordersProgressSummary.total}</span>
              </div>

              <div 
                onClick={() => navigate('/sales-orders')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Confirmed</span>
                <span className="text-lg font-black text-teal-700 block mt-0.5">{ordersProgressSummary.confirmed}</span>
              </div>

              <div 
                onClick={() => navigate('/sales-orders')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Awaiting Stock</span>
                <span className="text-lg font-black text-amber-700 block mt-0.5">{ordersProgressSummary.awaitingStock}</span>
              </div>

              <div 
                onClick={() => navigate('/dispatch')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Ready Dispatch</span>
                <span className="text-lg font-black text-blue-700 block mt-0.5">{ordersProgressSummary.readyDispatch}</span>
              </div>

              <div 
                onClick={() => navigate('/dispatch')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Partially Sent</span>
                <span className="text-lg font-black text-purple-700 block mt-0.5">{ordersProgressSummary.partialDispatch}</span>
              </div>

              <div 
                onClick={() => navigate('/sales-orders')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100 transition-colors"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Completed</span>
                <span className="text-lg font-black text-emerald-700 block mt-0.5">{ordersProgressSummary.completed}</span>
              </div>
            </div>

            {/* Recent Dispatches List */}
            {hasPermission('INVENTORY_TRANSFER') && dispatches.length > 0 && (
              <div className="pt-2 border-t border-[#E5ECEA]">
                <span className="text-[10px] font-bold text-[#738087] uppercase tracking-wider block mb-2">
                  Recent Consignment Dispatches
                </span>
                <div className="space-y-1.5">
                  {dispatches.slice(0, 3).map((disp) => (
                    <div 
                      key={disp.id} 
                      onClick={() => navigate('/dispatch')}
                      className="p-2 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs flex items-center justify-between cursor-pointer hover:bg-white transition-colors"
                    >
                      <div className="truncate pr-2">
                        <span className="font-semibold text-[#27343A] block truncate">
                          {disp.dispatchNumber} • {disp.customerName || 'Customer'}
                        </span>
                        <span className="text-[10px] text-[#738087]">
                          Vehicle: {disp.vehicleNumber || disp.transporterName || 'Fleet Transit'} • {disp.dispatchDate}
                        </span>
                      </div>
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-blue-100 text-blue-800 shrink-0">
                        {disp.status}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Right Column (6 cols): Inventory Overview & Reservation Logic */}
        {hasPermission('INVENTORY_VIEW') && (
          <div className="lg:col-span-6 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <Boxes className="h-4 w-4 text-[#359FA0]" />
                  <span>Inventory & Stock Reservations</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Available Stock = Physical Stock − Active Reservations
                </p>
              </div>
              <Link 
                to="/inventory"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>Stock Register</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Inventory KPI Badges */}
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Total SKUs</span>
                <span className="text-lg font-black text-[#27343A] block mt-0.5">{inventoryStats.totalProducts}</span>
              </div>

              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Physical Stock</span>
                <span className="text-lg font-black text-[#27343A] block mt-0.5">{inventoryStats.totalPhysicalStock}</span>
              </div>

              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-emerald-50/70 rounded-lg border border-emerald-200/80 cursor-pointer hover:bg-emerald-100/80"
              >
                <span className="text-[10px] font-bold text-emerald-800 uppercase block">Available Stock</span>
                <span className="text-lg font-black text-emerald-800 block mt-0.5">{inventoryStats.totalAvailableStock}</span>
              </div>

              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] cursor-pointer hover:bg-slate-100"
              >
                <span className="text-[10px] font-bold text-[#738087] uppercase block">Reserved Stock</span>
                <span className="text-lg font-black text-amber-700 block mt-0.5">{inventoryStats.totalReservedStock}</span>
              </div>

              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-amber-50/70 rounded-lg border border-amber-200/80 cursor-pointer hover:bg-amber-100/80"
              >
                <span className="text-[10px] font-bold text-amber-800 uppercase block">Low Stock Items</span>
                <span className="text-lg font-black text-amber-800 block mt-0.5">{inventoryStats.lowStockCount}</span>
              </div>

              <div 
                onClick={() => navigate('/inventory')}
                className="p-2.5 bg-rose-50/70 rounded-lg border border-rose-200/80 cursor-pointer hover:bg-rose-100/80"
              >
                <span className="text-[10px] font-bold text-rose-800 uppercase block">Out of Stock</span>
                <span className="text-lg font-black text-rose-800 block mt-0.5">{inventoryStats.outOfStockCount}</span>
              </div>
            </div>

            {/* Low & Out-of-Stock Alert Table */}
            {(inventoryStats.lowStockItems.length > 0 || inventoryStats.outOfStockItems.length > 0) ? (
              <div className="pt-2 border-t border-[#E5ECEA]">
                <span className="text-[10px] font-bold text-rose-700 uppercase tracking-wider block mb-2 flex items-center gap-1">
                  <AlertTriangle className="h-3.5 w-3.5" />
                  <span>Depleted Hardware Needing Purchase Requisition</span>
                </span>
                <div className="space-y-1.5">
                  {[...inventoryStats.outOfStockItems, ...inventoryStats.lowStockItems].slice(0, 3).map((item) => {
                    const avail = item.totalAvailableStock ?? (item.currentStock ?? 0);
                    return (
                      <div 
                        key={item.id}
                        onClick={() => navigate('/inventory')}
                        className="p-2 bg-[#F5F8F7] hover:bg-white rounded border border-[#E5ECEA] text-xs flex items-center justify-between cursor-pointer transition-colors"
                      >
                        <div className="truncate pr-2">
                          <span className="font-semibold text-[#27343A] block truncate">{item.name}</span>
                          <span className="text-[10px] text-[#738087]">SKU: {item.sku} • Reorder: {item.minStock || 5} units</span>
                        </div>
                        <span className={`text-[10px] font-bold px-2 py-0.5 rounded ${avail <= 0 ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'}`}>
                          {avail} Available
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <p className="text-xs text-emerald-700 bg-emerald-50 p-2.5 rounded-lg border border-emerald-200 font-medium">
                ✔ All hardware SKU inventory levels are within safe operating limits.
              </p>
            )}
          </div>
        )}
      </div>

      {/* 8. PAYMENT & FINANCE OVERVIEW & RECENT AUDIT ACTIVITIES (Sections H & J) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left Column (6 cols): Payment & Receivables Aging */}
        {hasPermission('BILLING_VIEW') && (
          <div className="lg:col-span-6 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <CreditCard className="h-4 w-4 text-[#359FA0]" />
                  <span>Receivables Aging & Reconciliation</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Debt aging analysis and customer collection realization
                </p>
              </div>
              <Link 
                to="/billing/payments"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>Ledger</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Split Progress Bar */}
            <div>
              <div className="flex items-center justify-between text-xs mb-1 font-semibold">
                <span className="text-emerald-700">Realized: {formatCurrencyINR(totalPaymentsReceived)}</span>
                <span className="text-rose-700">Due: {formatCurrencyINR(totalOutstandingAmount)}</span>
              </div>
              <div className="w-full h-3 rounded-full bg-slate-200 overflow-hidden flex">
                <div 
                  style={{ width: `${totalInvoicedAmount > 0 ? (totalPaymentsReceived / totalInvoicedAmount) * 100 : 0}%` }}
                  className="bg-emerald-500 h-full"
                />
                <div 
                  style={{ width: `${totalInvoicedAmount > 0 ? (totalOutstandingAmount / totalInvoicedAmount) * 100 : 100}%` }}
                  className="bg-rose-500 h-full"
                />
              </div>
            </div>

            {/* Aging of Debt Rows */}
            <div className="space-y-2">
              <div className="p-2.5 bg-slate-50 rounded-lg border border-[#E5ECEA] flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-[#27343A] block">0 - 30 Days (Current Credit Period)</span>
                  <span className="text-[10px] text-[#738087]">Within standard commercial terms</span>
                </div>
                <span className="font-mono font-bold text-[#27343A]">{formatCurrencyINR(debtAging.current0To30)}</span>
              </div>

              <div className="p-2.5 bg-amber-50/60 rounded-lg border border-amber-200/70 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-amber-900 block">31 - 60 Days (Aging)</span>
                  <span className="text-[10px] text-amber-700">Second milestone collection reminder sent</span>
                </div>
                <span className="font-mono font-bold text-amber-800">{formatCurrencyINR(debtAging.overdue31To60)}</span>
              </div>

              <div className="p-2.5 bg-rose-50/70 rounded-lg border border-rose-200/80 flex items-center justify-between text-xs">
                <div>
                  <span className="font-semibold text-rose-900 block">60+ Days (Critical Overdue)</span>
                  <span className="text-[10px] text-rose-700">Requires executive escalation / legal hold</span>
                </div>
                <span className="font-mono font-bold text-rose-800">{formatCurrencyINR(debtAging.overdue60Plus)}</span>
              </div>
            </div>

            {/* Invoices Status Counters */}
            <div className="grid grid-cols-2 gap-2 pt-1 border-t border-[#E5ECEA] text-xs">
              <div className="p-2 bg-[#F5F8F7] rounded flex justify-between items-center">
                <span className="text-[#738087]">Paid Invoices:</span>
                <span className="font-bold text-emerald-700">{fullyPaidInvoicesCount}</span>
              </div>
              <div className="p-2 bg-[#F5F8F7] rounded flex justify-between items-center">
                <span className="text-[#738087]">Partially Paid:</span>
                <span className="font-bold text-purple-700">{partiallyPaidInvoicesCount}</span>
              </div>
            </div>
          </div>
        )}

        {/* Right Column (6 cols): Recent Activities (Audit Trail Section J) */}
        {hasPermission('AUDIT_LOG_VIEW') && (
          <div className="lg:col-span-6 bg-white border border-[#E5ECEA] rounded-xl p-4 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-xs font-bold text-[#27343A] uppercase tracking-wider flex items-center gap-1.5">
                  <Activity className="h-4 w-4 text-[#359FA0]" />
                  <span>Recent System Activities</span>
                </h3>
                <p className="text-[11px] text-[#738087] mt-0.5">
                  Immutable enterprise audit trail across all operations
                </p>
              </div>
              <Link 
                to="/audit-logs"
                className="text-xs font-bold text-[#359FA0] hover:underline flex items-center gap-1"
              >
                <span>Full Audit</span>
                <ArrowRight className="h-3 w-3" />
              </Link>
            </div>

            {/* Audit Log Items */}
            <div className="space-y-2 max-h-[340px] overflow-y-auto pr-1">
              {auditLogs.slice(0, 6).map((log) => {
                const moduleBadgeColors: Record<string, string> = {
                  CRM: 'bg-teal-100 text-teal-800',
                  SALES: 'bg-purple-100 text-purple-800',
                  INVENTORY: 'bg-amber-100 text-amber-800',
                  DISPATCH: 'bg-blue-100 text-blue-800',
                  BILLING: 'bg-emerald-100 text-emerald-800',
                  SETTINGS: 'bg-slate-100 text-slate-800',
                  USERS: 'bg-slate-100 text-slate-800',
                };
                const badgeColor = moduleBadgeColors[log.module] || 'bg-slate-100 text-slate-800';

                return (
                  <div key={log.id} className="p-2.5 bg-[#F5F8F7] rounded-lg border border-[#E5ECEA] text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold uppercase tracking-wider ${badgeColor}`}>
                          {log.module}
                        </span>
                        <span className="font-bold text-[#27343A]">{log.userName || 'System'}</span>
                      </div>
                      <span className="text-[10px] text-[#738087]">{formatRelativeTime(log.timestamp)}</span>
                    </div>
                    <p className="text-[11px] text-[#27343A] leading-snug">
                      {log.details || log.action}
                    </p>
                    {log.recordNumber && (
                      <span className="text-[10px] font-mono font-semibold text-[#738087] block">
                        Ref: {log.recordNumber}
                      </span>
                    )}
                  </div>
                );
              })}

              {auditLogs.length === 0 && (
                <p className="text-xs text-[#738087] italic p-4 text-center">
                  No audit log entries recorded in current scope.
                </p>
              )}
            </div>
          </div>
        )}
      </div>

      {/* 9. MODALS INTEGRATION */}
      {/* Pending Tasks & Critical Alerts Detail Drill-down Modal */}
      {selectedAlertTask && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/80 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            {/* Modal Header */}
            <div className="p-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/10 text-amber-600 border border-amber-200">
                  <AlertTriangle className="h-5 w-5 text-amber-600" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-base font-bold text-slate-900">{selectedAlertTask.title}</h3>
                    <span className="px-2 py-0.5 rounded-full text-xs font-mono font-bold bg-amber-100 text-amber-800">
                      {selectedAlertTask.count} Pending
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                      selectedAlertTask.severity === 'HIGH' ? 'bg-rose-100 text-rose-800' :
                      selectedAlertTask.severity === 'MEDIUM' ? 'bg-amber-100 text-amber-800' :
                      'bg-blue-100 text-blue-800'
                    }`}>
                      {selectedAlertTask.severity} PRIORITY
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{selectedAlertTask.subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedAlertTask(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Modal Body - Detailed List of Items */}
            <div className="p-4 overflow-y-auto space-y-3 flex-1 text-xs">
              {/* Site Surveys Pending */}
              {selectedAlertTask.id === 'task_surveys' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-200 text-teal-800 text-[11px]">
                    <strong>Operations Analysis:</strong> These customer leads require physical roof structural analysis, shadow profiling, and single-line diagram (SLD) verification by an assigned field technical engineer before proposals can be generated.
                  </div>
                  {leads.filter(l => l.siteSurveyFormStatus === 'DRAFT' || l.status === 'QUALIFIED').map(lead => {
                    const techName = lead.assignedTechnicalName || lead.technicalEngineerName || ((lead as any).assignedToRole === 'TECHNICAL' ? lead.assignedToName : 'Sreedhu Varaka (Technical)');
                    const salesName = lead.assignedToName || lead.salesExecutiveName || 'Amit Sharma (Sales)';
                    const plant = lead.capacityKw ? `${lead.capacityKw} kWp` : '5 kWp';
                    const city = lead.city || lead.address || 'Coimbatore, Tamil Nadu';
                    const reason = lead.salesOrderFormStatus !== 'COMPLETED' 
                      ? 'Sales Order Form verified; awaiting technical on-site roof inspection' 
                      : 'Assigned to technical route; site survey checklist in progress';

                    return (
                      <div key={lead.id} className="p-3 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 transition-all space-y-2">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-slate-900 text-sm">{getCanonicalCustomerName(lead)}</span>
                            <span className="font-mono text-[11px] text-amber-600 font-bold bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                              {lead.leadNumber}
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                              {lead.status}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setSelectedAlertTask(null);
                              navigate(`/crm/leads?search=${lead.leadNumber}`);
                            }}
                            className="px-2.5 py-1 rounded-lg bg-[#359FA0] hover:bg-[#2e8b8c] text-white font-bold text-[11px] cursor-pointer shadow-2xs"
                          >
                            Open Lead
                          </button>
                        </div>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                          <div><span className="text-slate-400 block">Assigned Technician:</span> <strong className="text-slate-800">{techName}</strong></div>
                          <div><span className="text-slate-400 block">Location:</span> <strong className="text-slate-800">{city}</strong></div>
                          <div><span className="text-slate-400 block">Proposed Capacity:</span> <strong className="text-emerald-700">{plant}</strong></div>
                          <div><span className="text-slate-400 block">Sales Representative:</span> <strong className="text-slate-800">{salesName}</strong></div>
                        </div>
                        <div className="text-[11px] text-slate-500 bg-white/80 p-2 rounded-lg border border-slate-200/50">
                          <span className="font-semibold text-slate-700">Why Pending: </span>{reason}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Quotations Awaiting Sign-off */}
              {selectedAlertTask.id === 'task_quotes' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                    <strong>Governance Note:</strong> CPQ Quotations submitted by technicians and sales reps require administrative approval before official 5-page PDF proposals are sent to customers.
                  </div>
                  {quotations.filter(q => q.status === 'PENDING_ADMIN_APPROVAL' || q.status === 'UNDER_REVIEW' || q.status === 'CHANGES_REQUESTED' || q.status === 'DRAFT').slice(0, 10).map(quote => (
                    <div key={quote.id} className="p-3 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 transition-all space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-600 text-xs">{quote.quotationNumber}</span>
                          <span className="font-bold text-slate-900">{quote.customerName}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800">
                            {quote.status}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAlertTask(null);
                            navigate(`/quotations?search=${quote.quotationNumber}`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-[11px] cursor-pointer shadow-2xs"
                        >
                          Review Quote
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                        <div><span className="text-slate-400 block">Total Amount:</span> <strong className="text-slate-900 font-mono">{formatCurrencyINR(quote.grandTotal)}</strong></div>
                        <div><span className="text-slate-400 block">Plant Size:</span> <strong className="text-slate-800">{quote.plantSize || '5 kW'}</strong></div>
                        <div><span className="text-slate-400 block">Prepared By:</span> <strong className="text-slate-800">{quote.assignedSalespersonName || 'Technical Rep'}</strong></div>
                        <div><span className="text-slate-400 block">Creation Date:</span> <strong className="text-slate-800">{new Date(quote.createdAt || 0).toLocaleDateString('en-IN')}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Overdue Follow-ups */}
              {selectedAlertTask.id === 'task_followups' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-purple-50 border border-purple-200 text-purple-800 text-[11px]">
                    <strong>Client Retention Note:</strong> These scheduled follow-ups have passed their scheduled consultation date without a confirmed action log.
                  </div>
                  {followUps.filter(f => Boolean(f.leadId && activeLeadIds.has(f.leadId)) && (f.status === 'OVERDUE' || (f.scheduledAt && f.scheduledAt < todayStr && f.status !== 'COMPLETED'))).slice(0, 10).map(fu => (
                    <div key={fu.id} className="p-3 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 transition-all space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-slate-900">{(fu as any).customerName || (fu as any).leadName || 'Customer Consultation'}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                            OVERDUE
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAlertTask(null);
                            navigate(`/crm/leads?tab=followups`);
                          }}
                          className="px-2.5 py-1 rounded-lg bg-purple-600 hover:bg-purple-700 text-white font-bold text-[11px] cursor-pointer shadow-2xs"
                        >
                          Complete Follow-up
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                        <div><span className="text-slate-400 block">Scheduled Date:</span> <strong className="text-rose-700">{fu.scheduledAt || 'Past Date'}</strong></div>
                        <div><span className="text-slate-400 block">Sales Representative:</span> <strong className="text-slate-800">{fu.assignedToName || 'Sales Team'}</strong></div>
                        <div><span className="text-slate-400 block">Type:</span> <strong className="text-slate-800">{fu.type || 'CALL'}</strong></div>
                      </div>
                      {((fu as any).notes || fu.remarks) && (
                        <div className="text-[11px] text-slate-500 bg-white/80 p-2 rounded-lg border border-slate-200/50">
                          {(fu as any).notes || fu.remarks}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}

              {/* Orders Awaiting Stock */}
              {selectedAlertTask.id === 'task_stock_orders' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
                    <strong>Inventory Alert:</strong> Sales orders have been booked, but insufficient physical stock is available in warehouse to reserve components for dispatch.
                  </div>
                  {salesOrders.filter(o => (o as any).stockStatus === 'SHORTAGE').slice(0, 10).map(order => (
                    <div key={order.id} className="p-3 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 transition-all space-y-2">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-amber-600">{order.salesOrderNumber}</span>
                          <span className="font-bold text-slate-900">{order.customerName}</span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-rose-100 text-rose-800">
                            STOCK SHORTAGE
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedAlertTask(null);
                            navigate('/sales-orders');
                          }}
                          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-bold text-[11px] cursor-pointer shadow-2xs"
                        >
                          Check Order
                        </button>
                      </div>
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-[11px] text-slate-600 pt-1 border-t border-slate-200/60">
                        <div><span className="text-slate-400 block">Order Value:</span> <strong className="text-slate-900 font-mono">{formatCurrencyINR((order as any).grandTotal || order.totalAmount || 0)}</strong></div>
                        <div><span className="text-slate-400 block">Order Date:</span> <strong className="text-slate-800">{order.orderDate}</strong></div>
                        <div><span className="text-slate-400 block">Status:</span> <strong className="text-slate-800">{order.status}</strong></div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Critical Low Stock */}
              {selectedAlertTask.id === 'task_low_stock' && (
                <div className="space-y-2.5">
                  <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                    <strong>Warehouse Reorder Point:</strong> Physical available stock for these items has fallen below minimum safety threshold.
                  </div>
                  {inventoryStats.lowStockItems.map(p => (
                    <div key={p.id} className="p-3 bg-slate-50 hover:bg-white rounded-xl border border-slate-200 transition-all flex items-center justify-between">
                      <div>
                        <span className="font-bold text-slate-900 text-xs block">{p.name}</span>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span>SKU: <strong className="font-mono text-slate-700">{p.sku}</strong></span>
                          <span>•</span>
                          <span>Category: <strong className="text-slate-700">{p.category || 'General'}</strong></span>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className="text-xs font-mono font-bold text-rose-600 block">
                          {p.totalAvailableStock ?? p.currentStock} {p.unit || 'units'} left
                        </span>
                        <span className="text-[10px] text-slate-400">
                          Min Level: {p.reorderLevel || p.minStock || 5}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Other alerts fallback */}
              {['task_surveys', 'task_quotes', 'task_followups', 'task_stock_orders', 'task_low_stock'].indexOf(selectedAlertTask.id) === -1 && (
                <div className="p-6 text-center text-slate-500 space-y-3">
                  <p className="text-sm font-semibold text-slate-800">
                    {selectedAlertTask.title} ({selectedAlertTask.count} items)
                  </p>
                  <p className="text-xs text-slate-500 max-w-md mx-auto">
                    {selectedAlertTask.subtitle}. Click the button below to navigate directly to the detailed management module.
                  </p>
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Synchronized across mobile app and desktop software in real-time
              </span>
              <button
                type="button"
                onClick={() => {
                  const target = selectedAlertTask.route;
                  setSelectedAlertTask(null);
                  navigate(target);
                }}
                className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer shadow-xs"
              >
                <span>Go to Full Module</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Explain Insight Modal */}
      <ExplainInsightModal
        isOpen={Boolean(selectedInsightForExplain)}
        onClose={() => setSelectedInsightForExplain(null)}
        insight={selectedInsightForExplain}
      />

      {/* New Lead Modal */}
      {isNewLeadOpen && (
        <LeadFormModal
          isOpen={isNewLeadOpen}
          onClose={() => setIsNewLeadOpen(false)}
          onSuccess={() => {
            setIsNewLeadOpen(false);
            fetchData();
          }}
          organizationId={orgId}
          currentUser={{ uid: userId, name: userName }}
          teamMembers={[]}
        />
      )}

      {/* New Quotation Modal */}
      {isNewQuoteOpen && (
        <QuotationFormModal
          isOpen={isNewQuoteOpen}
          onClose={() => setIsNewQuoteOpen(false)}
          onSuccess={() => {
            setIsNewQuoteOpen(false);
            fetchData();
          }}
        />
      )}

      {/* Lead Import Modal */}
      {isImportOpen && (
        <LeadImportModal
          isOpen={isImportOpen}
          onClose={() => setIsImportOpen(false)}
          organizationId={orgId}
          currentUser={{ uid: userId, name: userName }}
          onSuccess={() => {
            setIsImportOpen(false);
            fetchData();
          }}
        />
      )}

      {/* Shortcuts Modal */}
      {isShortcutsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-md w-full p-5 text-xs text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <span className="font-bold text-sm">Keyboard Shortcuts</span>
              <button onClick={() => setIsShortcutsModalOpen(false)} className="p-1 rounded hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                <span>Global Search</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-bold font-mono">⌘ K</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                <span>New Lead</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-bold font-mono">N</kbd>
              </div>
              <div className="flex items-center justify-between p-2 bg-slate-50 rounded">
                <span>Refresh Telemetry</span>
                <kbd className="px-2 py-0.5 bg-white border border-slate-200 rounded font-bold font-mono">R</kbd>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Solar AI Assistant Modal */}
      {isSolarAiModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs">
          <div className="bg-white rounded-xl shadow-2xl border border-slate-200 max-w-lg w-full p-5 text-xs text-slate-800">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
              <div className="flex items-center gap-2">
                <Sparkles className="h-4 w-4 text-amber-500" />
                <span className="font-bold text-sm">Solar Operations Telemetry Assistant</span>
              </div>
              <button onClick={() => setIsSolarAiModalOpen(false)} className="p-1 rounded hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <p className="text-slate-600 mb-3">
              Query operations telemetry across pipeline status, stock reservations, or receivables aging:
            </p>
            <div className="space-y-2 mb-3">
              <div className="p-2.5 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs">
                <span className="font-bold text-[#359FA0] block">Pipeline Telemetry</span>
                <span className="text-[#738087]">
                  {scopedLeads.length} total leads active. Conversion rate stands at {conversionRate}%.
                </span>
              </div>
              <div className="p-2.5 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs">
                <span className="font-bold text-amber-700 block">Inventory Telemetry</span>
                <span className="text-[#738087]">
                  {inventoryStats.totalPhysicalStock} physical units, {inventoryStats.totalReservedStock} reserved. {inventoryStats.lowStockCount} items below threshold.
                </span>
              </div>
              <div className="p-2.5 bg-[#F5F8F7] rounded border border-[#E5ECEA] text-xs">
                <span className="font-bold text-rose-700 block">Accounts Telemetry</span>
                <span className="text-[#738087]">
                  {formatCurrencyINR(totalOutstandingAmount)} pending across customer accounts, with {overdueInvoices.length} overdue invoices.
                </span>
              </div>
            </div>
            <div className="flex justify-end">
              <button
                onClick={() => setIsSolarAiModalOpen(false)}
                className="px-3.5 py-1.5 rounded bg-[#27343A] text-white font-bold"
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
