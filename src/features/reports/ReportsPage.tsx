import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  Filter, 
  RefreshCw, 
  Users, 
  Zap, 
  Boxes, 
  Receipt,
  Search,
  X,
  FileText
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { reportService, ReportFilter, ReportResult } from '@/services/reportService';
import { exportToCSV, exportToExcel, triggerPrintReport } from '@/lib/exportUtils';

type DomainKey = 'CRM' | 'SALES' | 'INVENTORY' | 'BILLING';

interface ReportOption {
  id: string;
  domain: DomainKey;
  name: string;
  description: string;
  fetcher: (orgId: string, filter?: ReportFilter) => Promise<ReportResult>;
}

export const ReportsPage: React.FC = () => {
  const { organization } = useAuthStore();
  const orgId = organization?.id || 'org_videep_solar';

  // Domain selection
  const [selectedDomain, setSelectedDomain] = useState<DomainKey>('CRM');
  const [selectedReportId, setSelectedReportId] = useState<string>('lead_report');

  // Filters state
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [employeeId, setEmployeeId] = useState('ALL');
  const [status, setStatus] = useState('ALL');
  const [source, setSource] = useState('ALL');
  const [locationId, setLocationId] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');

  // Report execution state
  const [reportResult, setReportResult] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // All 24 Reports Definitions
  const reportOptions: ReportOption[] = [
    // CRM Reports (6)
    {
      id: 'lead_report',
      domain: 'CRM',
      name: 'Lead Pipeline Register',
      description: 'Comprehensive listing of leads across all capture channels with estimated value.',
      fetcher: (org, f) => reportService.getLeadReport(org, f),
    },
    {
      id: 'lead_source_report',
      domain: 'CRM',
      name: 'Lead Source Effectiveness Report',
      description: 'Analysis of lead origin channels, win counts, and gross pipeline values.',
      fetcher: (org, f) => reportService.getLeadSourceReport(org, f),
    },
    {
      id: 'lead_conversion_report',
      domain: 'CRM',
      name: 'Lead Conversion Rate Analysis',
      description: 'Lead progression across pipeline stages and conversion success percentages.',
      fetcher: (org, f) => reportService.getLeadConversionReport(org, f),
    },
    {
      id: 'salesperson_performance',
      domain: 'CRM',
      name: 'Salesperson Performance Matrix',
      description: 'Individual sales representative pipeline conversions, quota closures, and deal values.',
      fetcher: (org, f) => reportService.getSalespersonPerformance(org, f),
    },
    {
      id: 'followup_report',
      domain: 'CRM',
      name: 'Follow-Up & Survey Activity Report',
      description: 'Scheduled, completed, and overdue follow-up interactions by lead.',
      fetcher: (org, f) => reportService.getFollowUpReport(org, f),
    },
    {
      id: 'opportunity_report',
      domain: 'CRM',
      name: 'Opportunity & Commercial Deal Pipeline',
      description: 'High-probability deals in negotiation, expected close dates, and system sizing.',
      fetcher: (org, f) => reportService.getOpportunityReport(org, f),
    },

    // Sales Reports (5)
    {
      id: 'quotation_report',
      domain: 'SALES',
      name: 'Quotation Register & Status Log',
      description: 'Commercial proposals issued, revision numbers, discounts, taxes, and approvals.',
      fetcher: (org, f) => reportService.getQuotationReport(org, f),
    },
    {
      id: 'sales_order_report',
      domain: 'SALES',
      name: 'Sales Order Execution Register',
      description: 'Confirmed client purchase orders, scheduled installations, and fulfillment state.',
      fetcher: (org, f) => reportService.getSalesOrderReport(org, f),
    },
    {
      id: 'sales_report',
      domain: 'SALES',
      name: 'Consolidated Sales Register',
      description: 'Taxable values, GST breakdowns, and net revenue recognized from solar contracts.',
      fetcher: (org, f) => reportService.getSalesReport(org, f),
    },
    {
      id: 'product_sales_report',
      domain: 'SALES',
      name: 'Product-Wise Sales Velocity',
      description: 'Volume and gross billings by solar panel wattage, inverter brand, and BOS kits.',
      fetcher: (org, f) => reportService.getProductSalesReport(org, f),
    },
    {
      id: 'customer_sales_report',
      domain: 'SALES',
      name: 'Customer-Wise Revenue Summary',
      description: 'Lifetime order values, cumulative kWp installed, and active accounts.',
      fetcher: (org, f) => reportService.getCustomerSalesReport(org, f),
    },

    // Inventory Reports (8)
    {
      id: 'current_stock',
      domain: 'INVENTORY',
      name: 'Current Stock On-Hand',
      description: 'Physical inventory, reserved quantities, and available units across all depots.',
      fetcher: (org, f) => reportService.getCurrentStockReport(org, f),
    },
    {
      id: 'low_stock',
      domain: 'INVENTORY',
      name: 'Low Stock & Reorder Trigger Alert',
      description: 'Catalog items whose available stock has fallen to or below the safety threshold.',
      fetcher: (org) => reportService.getLowStockReport(org),
    },
    {
      id: 'stock_movement',
      domain: 'INVENTORY',
      name: 'Stock Movement & Ledger Audit',
      description: 'Complete audit trail of stock receipts (GRN), reservations, dispatches, and returns.',
      fetcher: (org, f) => reportService.getStockMovementReport(org, f),
    },
    {
      id: 'stock_valuation',
      domain: 'INVENTORY',
      name: 'Stock Valuation Report (FIFO / Cost)',
      description: 'Total holding valuation of panels, inverters, structures, and balance of system.',
      fetcher: (org) => reportService.getStockValuationReport(org),
    },
    {
      id: 'location_stock',
      domain: 'INVENTORY',
      name: 'Depot / Location-Wise Stock Summary',
      description: 'Stock availability segmented by Coimbatore Main, Chennai, and Branch depots.',
      fetcher: (org) => reportService.getLocationWiseStockReport(org),
    },
    {
      id: 'reserved_stock',
      domain: 'INVENTORY',
      name: 'Reserved Stock Allocation Report',
      description: 'Materials locked for confirmed sales orders awaiting customer site clearance.',
      fetcher: (org) => reportService.getReservedStockReport(org),
    },
    {
      id: 'damaged_stock',
      domain: 'INVENTORY',
      name: 'Damaged & RMA Inspection Register',
      description: 'Defective modules or transit-damaged items quarantined from active inventory.',
      fetcher: (org) => reportService.getDamagedStockReport(org),
    },
    {
      id: 'stock_transfer',
      domain: 'INVENTORY',
      name: 'Inter-Depot Stock Transfer Log',
      description: 'Material transit tracking between central warehouse and regional branches.',
      fetcher: (org, f) => reportService.getStockTransferReport(org, f),
    },

    // Billing Reports (5)
    {
      id: 'invoice_report',
      domain: 'BILLING',
      name: 'Tax Invoice Register',
      description: 'Chronological gapless invoice ledger with taxable value, CGST, SGST, IGST.',
      fetcher: (org, f) => reportService.getInvoiceReport(org, f),
    },
    {
      id: 'payment_report',
      domain: 'BILLING',
      name: 'Payment Receipts & Reconciliation',
      description: 'Bank transfers, NEFT, cheques, UPI receipts with reference numbers and TDS.',
      fetcher: (org, f) => reportService.getPaymentReport(org, f),
    },
    {
      id: 'outstanding_report',
      domain: 'BILLING',
      name: 'Accounts Receivable & Outstanding Ledger',
      description: 'Customer-wise balances, total billed, amount collected, and net receivable.',
      fetcher: (org) => reportService.getOutstandingReport(org),
    },
    {
      id: 'overdue_report',
      domain: 'BILLING',
      name: 'Overdue Receivables Aging Analysis',
      description: 'Unpaid invoices categorized into 0-30, 31-60, 61-90, and 90+ days past due date.',
      fetcher: (org) => reportService.getOverdueReport(org),
    },
    {
      id: 'tax_gst_report',
      domain: 'BILLING',
      name: 'GSTR-1 Composite Tax Filing Register',
      description: '70% Goods (12% GST) / 30% Services (18% GST) statutory solar split for tax portal.',
      fetcher: (org, f) => reportService.getTaxGstReport(org, f),
    },
  ];

  const currentDomainReports = reportOptions.filter(r => r.domain === selectedDomain);
  const activeReport = reportOptions.find(r => r.id === selectedReportId) || currentDomainReports[0];

  const handleDomainChange = (domain: DomainKey) => {
    setSelectedDomain(domain);
    const firstInDomain = reportOptions.find(r => r.domain === domain);
    if (firstInDomain) {
      setSelectedReportId(firstInDomain.id);
    }
  };

  const executeReport = useCallback(async () => {
    if (!activeReport) return;
    try {
      setLoading(true);
      setError(null);
      const filter: ReportFilter = {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        employeeId: employeeId !== 'ALL' ? employeeId : undefined,
        status: status !== 'ALL' ? status : undefined,
        source: source !== 'ALL' ? source : undefined,
        locationId: locationId !== 'ALL' ? locationId : undefined,
        search: searchTerm || undefined,
      };
      const res = await activeReport.fetcher(orgId, filter);
      setReportResult(res);
    } catch (err: any) {
      console.error('Error executing report:', err);
      setError(err?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [activeReport, orgId, startDate, endDate, employeeId, status, source, locationId, searchTerm]);

  useEffect(() => {
    executeReport();
  }, [executeReport]);

  const resetFilters = () => {
    setStartDate('');
    setEndDate('');
    setEmployeeId('ALL');
    setStatus('ALL');
    setSource('ALL');
    setLocationId('ALL');
    setSearchTerm('');
  };

  // Export Handlers
  const handleExportCSV = () => {
    if (!reportResult) return;
    const filename = `${reportResult.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
    exportToCSV(filename, reportResult.headers, reportResult.rows);
  };

  const handleExportExcel = () => {
    if (!reportResult) return;
    const filename = `${reportResult.title.toLowerCase().replace(/[^a-z0-9]/g, '_')}_${new Date().toISOString().slice(0, 10)}`;
    exportToExcel(filename, reportResult.title.slice(0, 30), reportResult.headers, reportResult.rows);
  };

  const handlePrintOrPDF = () => {
    if (!reportResult) return;
    const filtersSummary: string[] = [];
    if (startDate) filtersSummary.push(`From: ${startDate}`);
    if (endDate) filtersSummary.push(`To: ${endDate}`);
    if (employeeId !== 'ALL') filtersSummary.push(`Rep: ${employeeId}`);
    if (status !== 'ALL') filtersSummary.push(`Status: ${status}`);
    if (source !== 'ALL') filtersSummary.push(`Source: ${source}`);

    triggerPrintReport({
      title: reportResult.title,
      subtitle: reportResult.description,
      organizationName: organization?.name || 'VIDEEP SOLAR SYSTEMS PVT LTD',
      filtersSummary,
      headers: reportResult.headers,
      rows: reportResult.rows,
      summaryCards: reportResult.summaryCards,
    });
  };

  return (
    <div className="space-y-6 select-none pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-solar-500/10 border border-solar-500/20 text-solar-500">
              <BarChart3 className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900">
                Enterprise Reporting Suite
              </h1>
              <p className="text-xs text-slate-500">
                Statutory GST registers, CRM conversions, inventory valuation, and cash collection reports
              </p>
            </div>
          </div>
        </div>

        {/* Export Toolbar */}
        <div className="flex items-center gap-2 flex-wrap">
          <button
            onClick={handleExportCSV}
            disabled={!reportResult || reportResult.rows.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            title="Download CSV file"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>Export CSV</span>
          </button>

          <button
            onClick={handleExportExcel}
            disabled={!reportResult || reportResult.rows.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/60 text-emerald-800 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            title="Download Excel compatible spreadsheet"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Export Excel</span>
          </button>

          <button
            onClick={handlePrintOrPDF}
            disabled={!reportResult || reportResult.rows.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            title="Print or Save as PDF"
          >
            <Printer className="h-3.5 w-3.5 text-solar-400" />
            <span>Print / PDF</span>
          </button>
        </div>
      </div>

      {/* Domain Navigation Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 border-b border-slate-200 pb-3">
        <button
          onClick={() => handleDomainChange('CRM')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            selectedDomain === 'CRM'
              ? 'border-blue-500 bg-blue-50/60 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <Users className="h-4 w-4 text-blue-600" />
              <span className="font-bold text-xs text-navy-900">CRM Reports</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">6 Reports (Leads, Funnel)</span>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-navy-900">
            6
          </span>
        </button>

        <button
          onClick={() => handleDomainChange('SALES')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            selectedDomain === 'SALES'
              ? 'border-amber-500 bg-amber-50/60 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <Zap className="h-4 w-4 text-amber-600" />
              <span className="font-bold text-xs text-navy-900">Sales Reports</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">5 Reports (Quotes, Orders)</span>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-navy-900">
            5
          </span>
        </button>

        <button
          onClick={() => handleDomainChange('INVENTORY')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            selectedDomain === 'INVENTORY'
              ? 'border-emerald-500 bg-emerald-50/60 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <Boxes className="h-4 w-4 text-emerald-600" />
              <span className="font-bold text-xs text-navy-900">Inventory Reports</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">8 Reports (Stock, FIFO)</span>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-navy-900">
            8
          </span>
        </button>

        <button
          onClick={() => handleDomainChange('BILLING')}
          className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between ${
            selectedDomain === 'BILLING'
              ? 'border-rose-500 bg-rose-50/60 shadow-xs'
              : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
          }`}
        >
          <div>
            <div className="flex items-center gap-1.5">
              <Receipt className="h-4 w-4 text-rose-600" />
              <span className="font-bold text-xs text-navy-900">Billing Reports</span>
            </div>
            <span className="text-[10px] text-slate-500 mt-0.5 block">5 Reports (GSTR-1, Aging)</span>
          </div>
          <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-white border border-slate-200 text-navy-900">
            5
          </span>
        </button>
      </div>

      {/* Specific Report Selector Pills */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
        <span className="text-slate-400 font-semibold uppercase text-[10px] shrink-0">Report:</span>
        {currentDomainReports.map((report) => (
          <button
            key={report.id}
            onClick={() => setSelectedReportId(report.id)}
            className={`px-3 py-1.5 rounded-lg whitespace-nowrap font-medium transition-all cursor-pointer ${
              selectedReportId === report.id
                ? 'bg-navy-900 text-white font-bold shadow-xs'
                : 'bg-white border border-slate-200 text-slate-600 hover:text-navy-900 hover:bg-slate-50'
            }`}
          >
            {report.name}
          </button>
        ))}
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
            <Filter className="h-4 w-4 text-solar-500" />
            <span>Report Parameters & Filtering</span>
          </div>
          <button
            onClick={resetFilters}
            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <X className="h-3 w-3" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Sales Rep</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs bg-white"
            >
              <option value="ALL">All Sales Representatives</option>
              <option value="user_sales_01">Rajesh Kumar</option>
              <option value="user_sales_02">Anita Sharma</option>
              <option value="user_tech_01">Prem Technical Engineer</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs bg-white"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">NEW</option>
              <option value="WON">WON</option>
              <option value="LOST">LOST</option>
              <option value="CONFIRMED">CONFIRMED</option>
              <option value="ACCEPTED">ACCEPTED</option>
              <option value="DISPATCHED">DISPATCHED</option>
              <option value="PAID">PAID</option>
              <option value="OVERDUE">OVERDUE</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Lead Source</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs bg-white"
            >
              <option value="ALL">All Acquisition Channels</option>
              <option value="Website">Website</option>
              <option value="Referral">Referral</option>
              <option value="Cold Call">Cold Call</option>
              <option value="Exhibition">Exhibition</option>
              <option value="WhatsApp">WhatsApp</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Search Keywords</label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                placeholder="Search rows..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Report Content */}
      <div className="space-y-4">
        {/* Title and Summary Cards */}
        <div className="p-5 rounded-2xl border border-slate-200 bg-white shadow-xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100">
            <div>
              <h2 className="text-base font-bold text-navy-900 flex items-center gap-2">
                <FileText className="h-5 w-5 text-solar-500" />
                {reportResult?.title || activeReport.name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {reportResult?.description || activeReport.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={executeReport}
                disabled={loading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-slate-700 cursor-pointer disabled:opacity-50"
              >
                <RefreshCw className={`h-3 w-3 ${loading ? 'animate-spin text-solar-600' : 'text-slate-500'}`} />
                <span>Recompute</span>
              </button>
            </div>
          </div>

          {/* Summary KPI Cards */}
          {reportResult?.summaryCards && reportResult.summaryCards.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4">
              {reportResult.summaryCards.map((card, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">{card.label}</span>
                  <span className="text-lg font-bold text-navy-900 tracking-tight mt-0.5 block">{card.value}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Error Banner */}
        {error && (
          <div className="p-4 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs">
            {error}
          </div>
        )}

        {/* Table View */}
        <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
          {loading ? (
            <div className="py-20 flex flex-col items-center justify-center space-y-2">
              <RefreshCw className="h-6 w-6 text-solar-500 animate-spin" />
              <p className="text-xs font-semibold text-slate-600">Generating report dataset...</p>
            </div>
          ) : !reportResult || reportResult.rows.length === 0 ? (
            <div className="py-16 text-center text-slate-400">
              <FileSpreadsheet className="h-10 w-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
              <p className="text-sm font-semibold text-navy-900">No records found matching filters</p>
              <p className="text-xs text-slate-400 mt-1">Try adjusting the date range or status filters above</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                  <tr>
                    <th className="py-3 px-3.5 w-12 text-center text-slate-400">#</th>
                    {reportResult.headers.map((h, idx) => (
                      <th key={idx} className="py-3 px-3.5 whitespace-nowrap">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {reportResult.rows.map((row, rowIdx) => (
                    <tr key={rowIdx} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-2.5 px-3.5 text-center text-[10px] font-mono text-slate-400">
                        {rowIdx + 1}
                      </td>
                      {row.map((cell, colIdx) => (
                        <td key={colIdx} className="py-2.5 px-3.5 whitespace-nowrap text-slate-700">
                          {cell === null || cell === undefined || cell === '' ? (
                            <span className="text-slate-300">-</span>
                          ) : typeof cell === 'number' ? (
                            <span className="font-mono">{cell.toLocaleString('en-IN')}</span>
                          ) : (
                            String(cell)
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
                <span>Showing <strong>{reportResult.rows.length}</strong> records</span>
                <span className="text-[10px] text-slate-400">VIDEEP SOLAR SYSTEMS Internal Audit & Reporting</span>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
