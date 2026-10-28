import React, { useState, useEffect, useCallback } from 'react';
import { 
  Zap, 
  Users, 
  Boxes, 
  Receipt, 
  TrendingUp, 
  Activity, 
  SunMedium,
  ShieldCheck,
  RefreshCw,
  Flame,
  CalendarCheck,
  AlertCircle,
  Warehouse,
  CheckCircle2,
  UserCheck,
  Package
} from 'lucide-react';
import { formatCurrencyINR } from '@/lib/utils';
import { useAuthStore } from '@/stores/useAuthStore';
import { analyticsService, DashboardMetrics } from '@/services/analyticsService';

export const DashboardPage: React.FC = () => {
  const { organization } = useAuthStore();
  const [metrics, setMetrics] = useState<DashboardMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [lastRefreshed, setLastRefreshed] = useState<Date>(new Date());
  const [activeTab, setActiveTab] = useState<'OVERVIEW' | 'CRM' | 'SALES' | 'INVENTORY' | 'BILLING'>('OVERVIEW');

  const orgId = organization?.id || 'org_videep_solar';

  const fetchMetrics = useCallback(async () => {
    try {
      setLoading(true);
      const data = await analyticsService.getExecutiveDashboardMetrics(orgId);
      setMetrics(data);
      setLastRefreshed(new Date());
    } catch (err) {
      console.error('Failed to load dashboard metrics:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    fetchMetrics();
  }, [fetchMetrics]);

  return (
    <div className="space-y-6 select-none pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-solar-500/10 border border-solar-500/20 text-solar-500">
              <SunMedium className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900">
                Executive Operations Dashboard
              </h1>
              <p className="text-xs text-slate-500">
                Real-time telemetry across CRM, Sales Pipeline, Warehouse Stock & Financial Receivables
              </p>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="text-right hidden sm:block">
            <span className="text-[10px] text-slate-400 block font-medium">Last Synced</span>
            <span className="text-xs font-semibold text-slate-700">
              {lastRefreshed.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
            </span>
          </div>

          <button
            onClick={fetchMetrics}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-all shadow-xs cursor-pointer disabled:opacity-50"
            title="Refresh dashboard metrics"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-solar-600' : 'text-slate-500'}`} />
            <span>Refresh</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
            <Activity className="h-3.5 w-3.5 text-emerald-600 animate-pulse" />
            Live Cloud Sync
          </span>
        </div>
      </div>

      {/* Navigation Filter Tabs */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-2 overflow-x-auto text-xs font-semibold">
        <button
          onClick={() => setActiveTab('OVERVIEW')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer ${
            activeTab === 'OVERVIEW'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
          }`}
        >
          All Operations Overview
        </button>
        <button
          onClick={() => setActiveTab('CRM')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'CRM'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
          }`}
        >
          <Users className="h-3.5 w-3.5 text-blue-500" />
          CRM Funnel ({metrics?.crm.totalLeads ?? 0})
        </button>
        <button
          onClick={() => setActiveTab('SALES')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'SALES'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
          }`}
        >
          <Zap className="h-3.5 w-3.5 text-amber-500" />
          Sales & Quotations
        </button>
        <button
          onClick={() => setActiveTab('INVENTORY')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'INVENTORY'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
          }`}
        >
          <Boxes className="h-3.5 w-3.5 text-emerald-500" />
          Depot Inventory ({metrics?.inventory.totalProducts ?? 0})
        </button>
        <button
          onClick={() => setActiveTab('BILLING')}
          className={`px-3 py-1.5 rounded-lg transition-colors cursor-pointer flex items-center gap-1.5 ${
            activeTab === 'BILLING'
              ? 'bg-navy-900 text-white shadow-xs'
              : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100'
          }`}
        >
          <Receipt className="h-3.5 w-3.5 text-rose-500" />
          Billing & Receivables
        </button>
      </div>

      {loading && !metrics ? (
        <div className="py-20 flex flex-col items-center justify-center space-y-3">
          <RefreshCw className="h-8 w-8 text-solar-500 animate-spin" />
          <p className="text-sm font-semibold text-navy-900">Calculating real-time telemetry from Firestore...</p>
          <p className="text-xs text-slate-400">Aggregating leads, quotations, stock depots, and invoices</p>
        </div>
      ) : (
        <>
          {/* SECTION 1: CRM OPERATIONS */}
          {(activeTab === 'OVERVIEW' || activeTab === 'CRM') && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <Users className="h-4 w-4 text-blue-500" />
                  CRM & Lead Generation Metrics
                </h2>
                <span className="text-[11px] font-semibold text-slate-500">
                  Conversion Rate: <span className="text-emerald-700 font-bold">{metrics?.crm.conversionRate ?? 0}%</span>
                </span>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold">Total Leads</span>
                    <Users className="h-4 w-4 text-slate-400" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-navy-900">
                    {metrics?.crm.totalLeads ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    <span className="font-semibold text-blue-600">{metrics?.crm.newLeads ?? 0}</span> new inquiries
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-xs">
                  <div className="flex items-center justify-between text-amber-800">
                    <span className="text-xs font-semibold">Hot Leads</span>
                    <Flame className="h-4 w-4 text-amber-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-amber-950">
                    {metrics?.crm.hotLeads ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-700 font-medium">
                    Immediate closing target
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="text-xs font-semibold">Follow-ups Today</span>
                    <CalendarCheck className="h-4 w-4 text-indigo-500" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-navy-900">
                    {metrics?.crm.followUpsToday ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    Scheduled for today
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 shadow-xs">
                  <div className="flex items-center justify-between text-rose-700">
                    <span className="text-xs font-semibold">Overdue Follow-ups</span>
                    <AlertCircle className="h-4 w-4 text-rose-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-rose-950">
                    {metrics?.crm.overdueFollowUps ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-rose-700 font-medium">
                    Action required
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
                  <div className="flex items-center justify-between text-emerald-800">
                    <span className="text-xs font-semibold">Won vs Lost</span>
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                  </div>
                  <div className="mt-2 text-2xl font-bold text-emerald-950">
                    {metrics?.crm.wonLeads ?? 0} <span className="text-sm font-normal text-slate-400">/ {metrics?.crm.lostLeads ?? 0}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                    {metrics?.crm.openOpportunities ?? 0} opportunities open
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 2: SALES & QUOTATIONS */}
          {(activeTab === 'OVERVIEW' || activeTab === 'SALES') && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-solar-500" />
                Sales & Quotation Performance
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Total Quotation Value</span>
                  <div className="mt-2 text-2xl font-bold text-navy-900 tracking-tight">
                    {formatCurrencyINR(metrics?.sales.quotationValue ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">
                    All proposals generated
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-emerald-800">Accepted Quotations</span>
                  <div className="mt-2 text-2xl font-bold text-emerald-950 tracking-tight">
                    {formatCurrencyINR(metrics?.sales.acceptedQuotationValue ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium">
                    Customer approved proposals
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-blue-200 bg-blue-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-blue-800">Total Sales Orders</span>
                  <div className="mt-2 text-2xl font-bold text-blue-950 tracking-tight">
                    {formatCurrencyINR(metrics?.sales.salesOrderValue ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-blue-700 font-medium">
                    Confirmed execution orders
                  </div>
                </div>

                <div className="p-4 rounded-xl border border-solar-200 bg-solar-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-solar-800">Monthly Sales (MTD)</span>
                  <div className="mt-2 text-2xl font-bold text-solar-950 tracking-tight">
                    {formatCurrencyINR(metrics?.sales.monthlySales ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-solar-700 font-medium">
                    Current month booking volume
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 3: INVENTORY TELEMETRY */}
          {(activeTab === 'OVERVIEW' || activeTab === 'INVENTORY') && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Boxes className="h-4 w-4 text-emerald-500" />
                Inventory Depots & Stock Valuation
              </h2>

              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Catalog SKUs</span>
                  <div className="mt-2 text-2xl font-bold text-navy-900">
                    {metrics?.inventory.totalProducts ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Active products</div>
                </div>

                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Total Stock Valuation</span>
                  <div className="mt-2 text-xl font-bold text-navy-900 tracking-tight">
                    {formatCurrencyINR(metrics?.inventory.stockValue ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Physical depot valuation</div>
                </div>

                <div className="p-4 rounded-xl border border-indigo-200 bg-indigo-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-indigo-800">Reserved Units</span>
                  <div className="mt-2 text-2xl font-bold text-indigo-950">
                    {metrics?.inventory.reservedStock ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-indigo-700 font-medium">Locked for confirmed orders</div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-amber-800">Low Stock SKUs</span>
                  <div className="mt-2 text-2xl font-bold text-amber-950">
                    {metrics?.inventory.lowStock ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-700 font-medium">At or below reorder level</div>
                </div>

                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-rose-800">Out of Stock</span>
                  <div className="mt-2 text-2xl font-bold text-rose-950">
                    {metrics?.inventory.outOfStock ?? 0}
                  </div>
                  <div className="mt-1 text-[11px] text-rose-700 font-medium">Zero available units</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 4: BILLING & RECEIVABLES */}
          {(activeTab === 'OVERVIEW' || activeTab === 'BILLING') && (
            <div className="space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                <Receipt className="h-4 w-4 text-rose-500" />
                Billing, Collections & Outstanding
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs">
                  <span className="text-xs font-semibold text-slate-500">Total Invoiced</span>
                  <div className="mt-2 text-2xl font-bold text-navy-900 tracking-tight">
                    {formatCurrencyINR(metrics?.billing.totalInvoiceValue ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500">Gross tax invoices billed</div>
                </div>

                <div className="p-4 rounded-xl border border-emerald-200 bg-emerald-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-emerald-800">Total Collections</span>
                  <div className="mt-2 text-2xl font-bold text-emerald-950 tracking-tight">
                    {formatCurrencyINR(metrics?.billing.paidAmount ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-emerald-700 font-medium">Reconciled payment receipts</div>
                </div>

                <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-amber-800">Outstanding Receivables</span>
                  <div className="mt-2 text-2xl font-bold text-amber-950 tracking-tight">
                    {formatCurrencyINR(metrics?.billing.outstanding ?? 0)}
                  </div>
                  <div className="mt-1 text-[11px] text-amber-700 font-medium">Pending customer balances</div>
                </div>

                <div className="p-4 rounded-xl border border-rose-200 bg-rose-50/40 shadow-xs">
                  <span className="text-xs font-semibold text-rose-800">Overdue Invoices</span>
                  <div className="mt-2 text-2xl font-bold text-rose-950 tracking-tight">
                    {metrics?.billing.overdueInvoices ?? 0}{' '}
                    <span className="text-xs font-normal text-rose-700">
                      ({formatCurrencyINR(metrics?.billing.overdueAmount ?? 0)})
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-rose-700 font-medium">Past credit terms</div>
                </div>
              </div>
            </div>
          )}

          {/* SECTION 5: CHARTS & VISUAL ANALYTICS */}
          <div className="space-y-4 pt-2">
            <h2 className="text-sm font-bold text-navy-900 flex items-center justify-between">
              <span>Operational Analytics & Visual Telemetry</span>
              <span className="text-xs font-normal text-slate-500">Live Computed Metrics</span>
            </h2>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Chart 1: Lead Pipeline Stage Funnel */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <TrendingUp className="h-4 w-4 text-blue-600" />
                    Lead Pipeline Funnel
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">By Stage</span>
                </div>

                <div className="space-y-2.5">
                  {(metrics?.charts.leadPipeline || []).map((stage, idx) => {
                    const totalLeadsCount = metrics?.crm.totalLeads || 1;
                    const pct = Math.round((stage.count / totalLeadsCount) * 100);
                    return (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">{stage.stage}</span>
                          <span className="text-navy-900">
                            {stage.count} leads <span className="text-slate-400 text-[10px]">({pct}%)</span>
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className={`h-2.5 rounded-full ${stage.color || 'bg-solar-500'}`}
                            style={{ width: `${Math.max(pct, 2)}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Chart 2: Lead Acquisition Sources */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-solar-600" />
                    Lead Acquisition Sources
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Distribution %</span>
                </div>

                <div className="space-y-2.5">
                  {(metrics?.charts.leadSource || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">No lead source records captured yet</div>
                  ) : (
                    metrics?.charts.leadSource.map((src, idx) => (
                      <div key={idx} className="space-y-1">
                        <div className="flex justify-between text-xs font-semibold">
                          <span className="text-slate-700">{src.source}</span>
                          <span className="text-navy-900">
                            {src.count} ({src.percentage}%)
                          </span>
                        </div>
                        <div className="w-full bg-slate-100 rounded-full h-2.5 overflow-hidden">
                          <div
                            className="h-2.5 rounded-full bg-solar-500"
                            style={{ width: `${Math.max(src.percentage, 2)}%` }}
                          />
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chart 3: Payment Collection vs Outstanding & Aging */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <Receipt className="h-4 w-4 text-emerald-600" />
                    Collection Efficiency & Aging Analysis
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Accounts</span>
                </div>

                <div className="space-y-4">
                  <div>
                    <div className="flex justify-between text-xs font-semibold mb-1">
                      <span className="text-emerald-700">Collected ({metrics?.charts.paymentCollection.percentageCollected ?? 0}%)</span>
                      <span className="text-amber-700">Pending Receivables</span>
                    </div>
                    <div className="w-full bg-amber-100 rounded-full h-3 overflow-hidden flex">
                      <div
                        className="h-3 bg-emerald-500"
                        style={{ width: `${metrics?.charts.paymentCollection.percentageCollected ?? 0}%` }}
                        title="Collected"
                      />
                    </div>
                    <div className="flex justify-between text-[11px] text-slate-500 mt-1">
                      <span>{formatCurrencyINR(metrics?.charts.paymentCollection.collected ?? 0)}</span>
                      <span>{formatCurrencyINR(metrics?.charts.paymentCollection.outstanding ?? 0)}</span>
                    </div>
                  </div>

                  {/* Aging buckets */}
                  <div className="pt-2 border-t border-slate-100">
                    <span className="text-[11px] font-bold text-slate-500 uppercase block mb-2">Overdue Aging Buckets</span>
                    <div className="grid grid-cols-4 gap-2 text-center">
                      <div className="p-2 rounded-lg bg-slate-50 border border-slate-200">
                        <span className="text-[9px] text-slate-400 block font-bold">0-30 Days</span>
                        <span className="text-xs font-bold text-navy-900">
                          {formatCurrencyINR(metrics?.charts.outstandingAging.current0To30 ?? 0)}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-amber-50 border border-amber-200">
                        <span className="text-[9px] text-amber-700 block font-bold">31-60 Days</span>
                        <span className="text-xs font-bold text-amber-900">
                          {formatCurrencyINR(metrics?.charts.outstandingAging.overdue31To60 ?? 0)}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-orange-50 border border-orange-200">
                        <span className="text-[9px] text-orange-700 block font-bold">61-90 Days</span>
                        <span className="text-xs font-bold text-orange-900">
                          {formatCurrencyINR(metrics?.charts.outstandingAging.overdue61To90 ?? 0)}
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-rose-50 border border-rose-200">
                        <span className="text-[9px] text-rose-700 block font-bold">90+ Days</span>
                        <span className="text-xs font-bold text-rose-900">
                          {formatCurrencyINR(metrics?.charts.outstandingAging.overdue90Plus ?? 0)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Chart 4: Location-wise Depot Distribution */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <Warehouse className="h-4 w-4 text-indigo-600" />
                    Depot-Wise Stock Distribution
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Warehouses</span>
                </div>

                <div className="space-y-3">
                  {(metrics?.charts.locationWiseDistribution || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">No depot stock locations configured yet</div>
                  ) : (
                    metrics?.charts.locationWiseDistribution.map((loc, idx) => (
                      <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between">
                        <div>
                          <span className="font-bold text-xs text-navy-900 block">{loc.locationName}</span>
                          <span className="text-[10px] text-slate-500">{loc.itemsCount} unique items stocked</span>
                        </div>
                        <div className="text-right">
                          <span className="text-xs font-bold text-emerald-700 block">
                            {formatCurrencyINR(loc.stockValue)}
                          </span>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Valuation</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chart 5: Top Products by Revenue */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <Package className="h-4 w-4 text-solar-500" />
                    Top Products by Revenue & Volume
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Catalog</span>
                </div>

                <div className="space-y-2">
                  {(metrics?.charts.topProducts || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">No sales orders dispatched yet</div>
                  ) : (
                    metrics?.charts.topProducts.map((p, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="w-5 h-5 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center text-[10px] font-bold">
                            #{idx + 1}
                          </span>
                          <div>
                            <span className="font-semibold text-navy-900">{p.name}</span>
                            <span className="block text-[10px] text-slate-400">{p.quantity} units ordered</span>
                          </div>
                        </div>
                        <div className="text-right font-bold text-navy-900">
                          {formatCurrencyINR(p.revenue)}
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              {/* Chart 6: Salesperson Performance */}
              <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="text-xs font-bold text-navy-900 flex items-center gap-1.5">
                    <UserCheck className="h-4 w-4 text-blue-600" />
                    Salesperson Conversion & Bookings
                  </h3>
                  <span className="text-[10px] uppercase font-bold text-slate-400">Team</span>
                </div>

                <div className="space-y-2">
                  {(metrics?.charts.salespersonPerformance || []).length === 0 ? (
                    <div className="py-6 text-center text-xs text-slate-400">No salesperson bookings recorded yet</div>
                  ) : (
                    metrics?.charts.salespersonPerformance.map((rep, idx) => (
                      <div key={idx} className="flex items-center justify-between p-2.5 rounded-lg hover:bg-slate-50 text-xs">
                        <div>
                          <span className="font-semibold text-navy-900 block">{rep.name}</span>
                          <span className="text-[10px] text-slate-500">
                            {rep.leadsCount} assigned • <span className="text-emerald-700 font-bold">{rep.wonCount} won</span>
                          </span>
                        </div>
                        <div className="text-right">
                          <span className="font-bold text-navy-900 block">{formatCurrencyINR(rep.salesValue)}</span>
                          <span className="text-[10px] text-slate-400 uppercase font-semibold">Total Booked</span>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}

      {/* Footer Info */}
      <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-400 gap-2">
        <div className="flex items-center gap-1.5">
          <ShieldCheck className="h-4 w-4 text-emerald-600" />
          <span>Tenant data isolation active for {organization?.name || 'Videep Solar Systems'}</span>
        </div>
        <span>VIDEEP SOLAR SYSTEMS • CRM, Inventory & Billing v1.0.0</span>
      </div>
    </div>
  );
};
