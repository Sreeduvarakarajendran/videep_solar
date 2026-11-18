import React, { useState, useEffect, useCallback } from 'react';
import { 
  BarChart3, 
  Download, 
  Printer, 
  FileSpreadsheet, 
  Filter, 
  RefreshCw, 
  Search
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { reportService, ReportFilter, ReportResult } from '@/services/reportService';
import { authService } from '@/services/authService';
import { UserProfile } from '@/types';
import { exportToCSV, exportToExcel, triggerPrintReport } from '@/lib/exportUtils';
import { useDebounce } from '@/lib/useDebounce';
import { CountingNumber } from '@/components/ui/counting-number';
import { Button } from '@/components/ui/Button';

type DomainKey = 'CRM' | 'SALES' | 'INVENTORY' | 'BILLING';

interface ReportOption {
  id: string;
  domain: DomainKey;
  name: string;
  description: string;
  fetcher: (orgId: string, filter?: ReportFilter) => Promise<ReportResult>;
}

const REPORT_OPTIONS: ReportOption[] = [
    // CRM Reports (6)
    {
      id: 'lead_report',
      domain: 'CRM',
      name: 'Lead Report',
      description: 'Complete register of leads, inquiries, contact persons, and statuses.',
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
      description: 'Stock availability segmented by Ahmedabad Central, Surat, and Vadodara depots.',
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
      description: 'Bank transfers, NEFT, cheques, UPI receipts with reference numbers and clearance.',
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
  const debouncedSearchTerm = useDebounce(searchTerm, 250);
  const [teamMembers, setTeamMembers] = useState<UserProfile[]>([]);

  useEffect(() => {
    if (orgId) {
      authService.getOrganizationUsers(orgId).then(setTeamMembers).catch(() => {});
    }
  }, [orgId]);

  // Report execution state
  const [reportResult, setReportResult] = useState<ReportResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [, setError] = useState<string | null>(null);

  const reportOptions = REPORT_OPTIONS;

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
        search: debouncedSearchTerm || undefined,
      };
      const res = await activeReport.fetcher(orgId, filter);
      setReportResult(res);
    } catch (err: any) {
      console.error('Error executing report:', err);
      setError(err?.message || 'Failed to generate report');
    } finally {
      setLoading(false);
    }
  }, [activeReport, orgId, startDate, endDate, employeeId, status, source, locationId, debouncedSearchTerm]);

  useEffect(() => {
    executeReport();
  }, [executeReport]);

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
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Header Card */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <BarChart3 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Enterprise Reports & Statutory Registers
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              24 specialized operational ledgers for CRM, Sales, Multi-Depot Inventory, and GST Billing
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <Button
            variant="secondary"
            onClick={handleExportCSV}
            icon={<Download className="h-4 w-4 text-slate-600" />}
            title="Download CSV"
          >
            CSV
          </Button>

          <Button
            variant="export"
            onClick={handleExportExcel}
            icon={<FileSpreadsheet className="h-4 w-4 stroke-[2.2]" />}
            title="Download Excel"
          >
            Excel
          </Button>

          <Button
            variant="secondary"
            onClick={handlePrintOrPDF}
            icon={<Printer className="h-4 w-4 text-slate-700" />}
            title="Print or Save as PDF"
          >
            Print / PDF
          </Button>
        </div>
      </div>

      {/* 3. 4 Category Tabs */}
      <div className="flex items-center gap-2 pt-1">
        {(['CRM', 'SALES', 'INVENTORY', 'BILLING'] as const).map(domain => {
          const label = domain === 'CRM' ? 'CRM Reports' : domain === 'SALES' ? 'SALES Reports' : domain === 'INVENTORY' ? 'INVENTORY Reports' : 'BILLING Reports';
          const isSelected = selectedDomain === domain;
          return (
            <button
              key={domain}
              onClick={() => handleDomainChange(domain)}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                isSelected
                  ? 'bg-amber-500 text-slate-950 shadow-xs'
                  : 'bg-white border border-slate-200/90 text-slate-700 hover:bg-slate-50 hover:text-slate-900 shadow-2xs'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* 4. Selected Report Control */}
      <div className="p-3.5 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">SELECTED REPORT:</span>
          <select
            value={selectedReportId}
            onChange={(e) => setSelectedReportId(e.target.value)}
            className="px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-900 focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer shadow-2xs"
          >
            {currentDomainReports.map(r => (
              <option key={r.id} value={r.id}>
                {r.name}
              </option>
            ))}
          </select>
        </div>

        <div className="text-xs italic text-slate-400">
          {activeReport.description}
        </div>
      </div>

      {/* 5. Filter Card: Report Parameters & Dynamic Filters */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs space-y-3.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-900">
          <Filter className="h-4 w-4 text-amber-500" />
          <span>Report Parameters & Dynamic Filters</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">START DATE</label>
            <input
              type="date"
              placeholder="dd/mm/yyyy"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">END DATE</label>
            <input
              type="date"
              placeholder="dd/mm/yyyy"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">STAFF / EMPLOYEE</label>
            <select
              value={employeeId}
              onChange={(e) => setEmployeeId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="ALL">All Staff Members</option>
              {teamMembers.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name || m.displayName || m.email}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">STATUS</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="ALL">All Statuses</option>
              <option value="NEW">New</option>
              <option value="ASSIGNED">Assigned</option>
              <option value="CONTACTED">Contacted</option>
              <option value="QUALIFIED">Qualified</option>
              <option value="OPPORTUNITY">Opportunity</option>
              <option value="WON">Won</option>
              <option value="LOST">Lost</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">LEAD SOURCE</label>
            <select
              value={source}
              onChange={(e) => setSource(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="ALL">All Sources</option>
              <option value="Direct Call">Direct Call</option>
              <option value="Referral Network">Referral Network</option>
              <option value="Website Portal">Website Portal</option>
              <option value="Campaigns">Campaigns</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">DEPOT / LOCATION</label>
            <select
              value={locationId}
              onChange={(e) => setLocationId(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="ALL">All Locations</option>
              <option value="Ahmedabad">Ahmedabad Central Warehouse</option>
              <option value="Surat">Surat Regional Depot</option>
              <option value="Vadodara">Vadodara Project Site</option>
            </select>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              placeholder="Search table rows..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-9 pr-3 py-1.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <button
            onClick={executeReport}
            disabled={loading}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50 self-end sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-400' : 'text-slate-300'}`} />
            <span>Apply Parameters</span>
          </button>
        </div>
      </div>

      {/* 6. 3 KPI Summary Cards in 1 Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {reportResult?.summaryCards && reportResult.summaryCards.length > 0 ? (
          reportResult.summaryCards.slice(0, 3).map((card, idx) => (
            <div key={idx} className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                {card.label}
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900">
                <CountingNumber number={card.value} inView />
              </div>
            </div>
          ))
        ) : (
          <>
            <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                TOTAL LEADS
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900">
                <CountingNumber number={0} inView />
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                EST. PIPELINE VALUE
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900">
                <CountingNumber number={0} prefix="₹" currency inView />
              </div>
            </div>
            <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">
                NEW / UNASSIGNED
              </div>
              <div className="text-2xl font-bold font-mono text-slate-900">
                <CountingNumber number={0} inView />
              </div>
            </div>
          </>
        )}
      </div>

      {/* 7. Report Register Table */}
      <div className="rounded-xl border border-slate-200/90 bg-white overflow-hidden shadow-2xs">
        <div className="p-3.5 border-b border-slate-100 flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">{reportResult?.title || activeReport.name}</h2>
          <span className="text-xs text-slate-400 font-mono">
            <CountingNumber number={reportResult?.totalCount || 0} inView /> records
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold text-[11px]">
              <tr>
                {reportResult?.headers.map((h, i) => (
                  <th key={i} className="py-3 px-4">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={reportResult?.headers.length || 6} className="py-16 text-center text-slate-400">
                    <RefreshCw className="h-6 w-6 animate-spin mx-auto mb-2 text-amber-500" />
                    <span>Computing operational ledger...</span>
                  </td>
                </tr>
              ) : !reportResult || reportResult.rows.length === 0 ? (
                <tr>
                  <td colSpan={reportResult?.headers.length || 6} className="py-16 text-center text-xs text-slate-400">
                    No matching records found for the applied parameters.
                  </td>
                </tr>
              ) : (
                reportResult.rows.map((row, rIdx) => (
                  <tr key={rIdx} className="hover:bg-slate-50/70 transition-colors">
                    {row.map((cell, cIdx) => (
                      <td key={cIdx} className="py-3.5 px-4 text-slate-800">
                        {cIdx === 0 ? (
                          <span className="font-mono font-bold text-amber-600">{cell}</span>
                        ) : String(cell).startsWith('₹') ? (
                          <span className="font-mono font-bold text-slate-900">{cell}</span>
                        ) : (
                          cell
                        )}
                      </td>
                    ))}
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
