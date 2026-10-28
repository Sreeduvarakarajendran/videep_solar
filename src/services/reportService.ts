import { 
  collection, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { 
  Lead, 
  FollowUp, 
  Opportunity, 
  Quotation, 
  SalesOrder, 
  Product, 
  Location, 
  LocationStock, 
  StockMovement, 
  StockTransfer, 
  Invoice, 
  PaymentReceipt
} from '../types';

export interface ReportFilter {
  startDate?: string;
  endDate?: string;
  employeeId?: string;
  status?: string;
  source?: string;
  locationId?: string;
  search?: string;
}

export interface ReportResult {
  title: string;
  description: string;
  headers: string[];
  rows: (string | number)[][];
  summaryCards: Array<{ label: string; value: string }>;
  totalCount: number;
}

export const reportService = {
  // =========================================================================
  // 1. CRM REPORTS
  // =========================================================================

  async getLeadReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'leads'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));

    if (filter?.startDate) list = list.filter(l => (l.createdDate || l.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(l => (l.createdDate || l.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.employeeId && filter.employeeId !== 'ALL') list = list.filter(l => l.assignedTo === filter.employeeId);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(l => l.status === filter.status);
    if (filter?.source && filter.source !== 'ALL') list = list.filter(l => l.source === filter.source);
    if (filter?.locationId && filter.locationId !== 'ALL') list = list.filter(l => l.city?.toLowerCase() === filter.locationId?.toLowerCase());

    const totalEstValue = list.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);

    const headers = ['Lead #', 'Contact Person', 'Company', 'Phone', 'Source', 'Status', 'Assigned To', 'Est. Value (₹)', 'Date'];
    const rows = list.map(l => [
      l.leadNumber || '-',
      l.contactPerson || '-',
      l.companyName || '-',
      l.phone || '-',
      l.source || '-',
      l.status || '-',
      l.assignedToName || 'Unassigned',
      l.estimatedValue ? Number(l.estimatedValue).toLocaleString('en-IN') : '0',
      (l.createdDate || l.createdAt || '').slice(0, 10)
    ]);

    return {
      title: 'Lead Pipeline Register',
      description: 'Comprehensive listing of solar leads across all capture channels.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Leads', value: list.length.toString() },
        { label: 'Est. Pipeline Value', value: `₹${totalEstValue.toLocaleString('en-IN')}` },
        { label: 'New / Unassigned', value: list.filter(l => l.status === 'NEW' || !l.assignedTo).length.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getLeadSourceReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'leads'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));

    if (filter?.startDate) list = list.filter(l => (l.createdDate || l.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(l => (l.createdDate || l.createdAt || '').slice(0, 10) <= filter.endDate!);

    const sourceStats: Record<string, { count: number; won: number; value: number }> = {};
    for (const l of list) {
      const src = l.source || 'Other';
      if (!sourceStats[src]) sourceStats[src] = { count: 0, won: 0, value: 0 };
      sourceStats[src].count++;
      if (l.status === 'WON') sourceStats[src].won++;
      sourceStats[src].value += Number(l.estimatedValue) || 0;
    }

    const headers = ['Lead Source', 'Total Leads', 'Won Deals', 'Conversion Rate (%)', 'Pipeline Value (₹)'];
    const rows = Object.entries(sourceStats).map(([src, stat]) => [
      src,
      stat.count,
      stat.won,
      stat.count > 0 ? Math.round((stat.won / stat.count) * 100) : 0,
      `₹${stat.value.toLocaleString('en-IN')}`
    ]);

    return {
      title: 'Lead Source Acquisition Report',
      description: 'Effectiveness of customer acquisition channels (Website, Referral, Portals, Exhibition).',
      headers,
      rows,
      summaryCards: [
        { label: 'Channels Tracked', value: Object.keys(sourceStats).length.toString() },
        { label: 'Total Inflow', value: list.length.toString() },
      ],
      totalCount: rows.length,
    };
  },

  async getLeadConversionReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'leads'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));

    if (filter?.startDate) list = list.filter(l => (l.createdDate || l.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(l => (l.createdDate || l.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.employeeId && filter.employeeId !== 'ALL') list = list.filter(l => l.assignedTo === filter.employeeId);

    const won = list.filter(l => l.status === 'WON').length;
    const lost = list.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
    const active = list.length - won - lost;
    const conversionRate = list.length > 0 ? Math.round((won / list.length) * 1000) / 10 : 0;

    const headers = ['Lifecycle Stage', 'Leads Count', 'Percentage of Total (%)', 'Status'];
    const rows = [
      ['New Inquiries', list.filter(l => l.status === 'NEW').length, list.length > 0 ? Math.round((list.filter(l => l.status === 'NEW').length / list.length) * 100) : 0, 'Incoming'],
      ['In Discussion / Contacted', list.filter(l => l.status === 'CONTACTED' || l.status === 'ASSIGNED').length, list.length > 0 ? Math.round((list.filter(l => l.status === 'CONTACTED').length / list.length) * 100) : 0, 'In Progress'],
      ['Site Survey & Feasibility', list.filter(l => l.status === 'FOLLOW_UP').length, list.length > 0 ? Math.round((list.filter(l => l.status === 'FOLLOW_UP').length / list.length) * 100) : 0, 'Evaluating'],
      ['Proposal / Opportunity', list.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length, list.length > 0 ? Math.round((list.filter(l => l.status === 'QUALIFIED').length / list.length) * 100) : 0, 'Hot'],
      ['Closed WON', won, conversionRate, 'Success'],
      ['Lost / Disqualified', lost, list.length > 0 ? Math.round((lost / list.length) * 100) : 0, 'Archived'],
    ];

    return {
      title: 'Lead Funnel & Conversion Velocity',
      description: 'Stage-by-stage drop-off and overall closing percentage.',
      headers,
      rows,
      summaryCards: [
        { label: 'Overall Conversion', value: `${conversionRate}%` },
        { label: 'Won Projects', value: won.toString() },
        { label: 'Active Pipeline', value: active.toString() },
      ],
      totalCount: rows.length,
    };
  },

  async getSalespersonPerformance(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const [leadsSnap, soSnap] = await Promise.all([
      getDocs(query(collection(db, 'leads'), where('organizationId', '==', orgId))),
      getDocs(query(collection(db, 'salesOrders'), where('organizationId', '==', orgId))),
    ]);

    let leads = leadsSnap.docs.map(d => d.data() as Lead);
    let orders = soSnap.docs.map(d => d.data() as SalesOrder);

    if (filter?.startDate) {
      leads = leads.filter(l => (l.createdDate || l.createdAt || '') >= filter.startDate!);
      orders = orders.filter(so => (so.orderDate || so.createdAt || '') >= filter.startDate!);
    }
    if (filter?.endDate) {
      leads = leads.filter(l => (l.createdDate || l.createdAt || '').slice(0, 10) <= filter.endDate!);
      orders = orders.filter(so => (so.orderDate || so.createdAt || '').slice(0, 10) <= filter.endDate!);
    }

    const perf: Record<string, { name: string; assigned: number; won: number; ordersCount: number; salesTotal: number }> = {};

    for (const l of leads) {
      const name = l.assignedToName || 'Unassigned';
      if (!perf[name]) perf[name] = { name, assigned: 0, won: 0, ordersCount: 0, salesTotal: 0 };
      perf[name].assigned++;
      if (l.status === 'WON') perf[name].won++;
    }

    for (const so of orders) {
      const name = so.assignedSalespersonName || (so as any).salespersonName || 'Unassigned';
      if (!perf[name]) perf[name] = { name, assigned: 0, won: 0, ordersCount: 0, salesTotal: 0 };
      perf[name].ordersCount++;
      perf[name].salesTotal += (so.totalAmount || (so as any).total || 0);
    }

    const headers = ['Sales Representative', 'Leads Handled', 'Won Deals', 'Win Rate (%)', 'Orders Booked', 'Revenue Generated (₹)'];
    const rows = Object.values(perf).map(p => [
      p.name,
      p.assigned,
      p.won,
      p.assigned > 0 ? Math.round((p.won / p.assigned) * 100) : 0,
      p.ordersCount,
      `₹${p.salesTotal.toLocaleString('en-IN')}`
    ]);

    const totalRevenue = Object.values(perf).reduce((sum, p) => sum + p.salesTotal, 0);

    return {
      title: 'Salesperson Performance Scorecard',
      description: 'Individual executive productivity, deal conversion, and gross booking value.',
      headers,
      rows,
      summaryCards: [
        { label: 'Active Executives', value: Object.keys(perf).length.toString() },
        { label: 'Total Revenue Booked', value: `₹${totalRevenue.toLocaleString('en-IN')}` },
      ],
      totalCount: rows.length,
    };
  },

  async getFollowUpReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'followups'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as FollowUp));

    if (filter?.startDate) list = list.filter(f => (f.scheduledAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(f => (f.scheduledAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.employeeId && filter.employeeId !== 'ALL') list = list.filter(f => f.assignedTo === filter.employeeId);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(f => f.status === filter.status);

    const nowStr = new Date().toISOString();
    const headers = ['Follow-Up Date', 'Lead Name', 'Type', 'Status', 'Assigned To', 'Remarks', 'Outcome'];
    const rows = list.map(f => [
      f.scheduledAt ? f.scheduledAt.replace('T', ' ').slice(0, 16) : '-',
      f.leadName || '-',
      f.type || '-',
      f.status || '-',
      f.assignedToName || '-',
      f.remarks || '-',
      f.outcome || '-'
    ]);

    const pending = list.filter(f => f.status === 'SCHEDULED' && f.scheduledAt >= nowStr).length;
    const overdue = list.filter(f => f.status === 'SCHEDULED' && f.scheduledAt < nowStr).length;
    const completed = list.filter(f => f.status === 'COMPLETED').length;

    return {
      title: 'Client Engagement & Follow-up Log',
      description: 'Site visits, phone calls, WhatsApp messages, and pending client touches.',
      headers,
      rows,
      summaryCards: [
        { label: 'Completed Follow-ups', value: completed.toString() },
        { label: 'Pending / Scheduled', value: pending.toString() },
        { label: 'Overdue Touches', value: overdue.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getOpportunityReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'opportunities'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Opportunity));

    if (filter?.startDate) list = list.filter(o => (o.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(o => (o.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.employeeId && filter.employeeId !== 'ALL') list = list.filter(o => o.assignedSalespersonId === filter.employeeId);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(o => o.stage === filter.status);

    const totalVal = list.reduce((sum, o) => sum + (Number(o.estimatedValue) || 0), 0);
    const weightedVal = list.reduce((sum, o) => sum + ((Number(o.estimatedValue) || 0) * (o.probability || 50) / 100), 0);

    const headers = ['Opp #', 'Client / Project', 'Stage', 'Probability (%)', 'Estimated Value (₹)', 'Target Closing', 'Assigned Rep'];
    const rows = list.map(o => [
      o.opportunityNumber || '-',
      o.customerName || '-',
      o.stage || '-',
      `${o.probability || 0}%`,
      `₹${(o.estimatedValue || 0).toLocaleString('en-IN')}`,
      o.expectedClosingDate || '-',
      o.assignedSalespersonName || '-'
    ]);

    return {
      title: 'Qualified Solar Opportunities Pipeline',
      description: 'High-intent solar opportunities with probability weighting.',
      headers,
      rows,
      summaryCards: [
        { label: 'Open Opportunities', value: list.length.toString() },
        { label: 'Total Opportunity Value', value: `₹${totalVal.toLocaleString('en-IN')}` },
        { label: 'Weighted Expected Value', value: `₹${Math.round(weightedVal).toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  // =========================================================================
  // 2. SALES REPORTS
  // =========================================================================

  async getQuotationReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'quotations'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));

    if (filter?.startDate) list = list.filter(q => (q.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(q => (q.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.employeeId && filter.employeeId !== 'ALL') list = list.filter(q => q.assignedSalespersonId === filter.employeeId);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(q => q.status === filter.status);

    const totalVal = list.reduce((sum, q) => sum + (q.grandTotal || 0), 0);
    const acceptedVal = list.filter(q => q.status === 'ACCEPTED').reduce((sum, q) => sum + (q.grandTotal || 0), 0);

    const headers = ['Quote #', 'Customer', 'Date', 'Valid Until', 'Taxable (₹)', 'Tax (₹)', 'Grand Total (₹)', 'Status', 'Sales Rep'];
    const rows = list.map(q => [
      q.quotationNumber || '-',
      q.customerName || '-',
      (q.createdAt || '').slice(0, 10),
      q.validUntil || '-',
      `₹${(q.taxableAmount || 0).toLocaleString('en-IN')}`,
      `₹${(q.totalTax || 0).toLocaleString('en-IN')}`,
      `₹${(q.grandTotal || 0).toLocaleString('en-IN')}`,
      q.status || '-',
      q.assignedSalespersonName || '-'
    ]);

    return {
      title: 'Quotation Register',
      description: 'Detailed log of all formal quotations issued to clients.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Quotes Issued', value: list.length.toString() },
        { label: 'Total Quoted Value', value: `₹${totalVal.toLocaleString('en-IN')}` },
        { label: 'Accepted Value', value: `₹${acceptedVal.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getSalesOrderReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'salesOrders'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as SalesOrder));

    if (filter?.startDate) list = list.filter(so => (so.orderDate || so.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(so => (so.orderDate || so.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(so => so.status === filter.status);

    const totalVal = list.reduce((sum, so) => sum + (so.totalAmount || (so as any).total || 0), 0);

    const headers = ['Order #', 'Quote Ref', 'Customer', 'Order Date', 'Total (₹)', 'Status', 'Stock Status', 'Salesperson'];
    const rows = list.map(so => [
      so.orderNumber || (so as any).salesOrderNumber || '-',
      so.quotationNumber || '-',
      so.customerName || '-',
      (so.orderDate || so.createdAt || '').slice(0, 10),
      `₹${(so.totalAmount || (so as any).total || 0).toLocaleString('en-IN')}`,
      so.status || '-',
      so.stockStatus || 'PENDING',
      so.assignedSalespersonName || '-'
    ]);

    return {
      title: 'Sales Order Master Register',
      description: 'Confirmed client contracts and execution orders.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Confirmed Orders', value: list.length.toString() },
        { label: 'Total Order Value', value: `₹${totalVal.toLocaleString('en-IN')}` },
        { label: 'Dispatched / Completed', value: list.filter(s => s.status === 'COMPLETED' || s.status === 'DISPATCHED').length.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getSalesReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'salesOrders'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as SalesOrder));

    if (filter?.startDate) list = list.filter(so => (so.orderDate || so.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(so => (so.orderDate || so.createdAt || '').slice(0, 10) <= filter.endDate!);

    const monthlyMap: Record<string, { count: number; total: number }> = {};
    for (const so of list) {
      const month = (so.orderDate || so.createdAt || '').slice(0, 7);
      if (!monthlyMap[month]) monthlyMap[month] = { count: 0, total: 0 };
      monthlyMap[month].count++;
      monthlyMap[month].total += (so.totalAmount || (so as any).total || 0);
    }

    const headers = ['Month', 'Orders Count', 'Gross Sales (₹)', 'Avg Order Value (₹)'];
    const rows = Object.entries(monthlyMap).sort((a, b) => b[0].localeCompare(a[0])).map(([m, data]) => [
      m,
      data.count,
      `₹${data.total.toLocaleString('en-IN')}`,
      `₹${Math.round(data.total / data.count).toLocaleString('en-IN')}`
    ]);

    const totalGross = Object.values(monthlyMap).reduce((sum, d) => sum + d.total, 0);

    return {
      title: 'Sales Revenue Aggregate Report',
      description: 'Monthly chronological breakdown of business revenue.',
      headers,
      rows,
      summaryCards: [
        { label: 'Cumulative Gross Sales', value: `₹${totalGross.toLocaleString('en-IN')}` },
        { label: 'Total Orders', value: list.length.toString() },
      ],
      totalCount: rows.length,
    };
  },

  async getProductSalesReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'salesOrders'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as SalesOrder));

    if (filter?.startDate) list = list.filter(so => (so.orderDate || so.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(so => (so.orderDate || so.createdAt || '').slice(0, 10) <= filter.endDate!);

    const prodStats: Record<string, { name: string; qty: number; revenue: number }> = {};
    for (const so of list) {
      for (const item of (so.items || [])) {
        const name = item.productName || item.productId || 'Unknown Item';
        if (!prodStats[name]) prodStats[name] = { name, qty: 0, revenue: 0 };
        prodStats[name].qty += (item.quantity || 0);
        prodStats[name].revenue += (item.quantity || 0) * (item.unitPrice || 0);
      }
    }

    const headers = ['Product Name', 'Total Qty Sold', 'Gross Revenue (₹)', 'Avg Realization / Unit (₹)'];
    const rows = Object.values(prodStats).sort((a, b) => b.revenue - a.revenue).map(p => [
      p.name,
      p.qty,
      `₹${p.revenue.toLocaleString('en-IN')}`,
      p.qty > 0 ? `₹${Math.round(p.revenue / p.qty).toLocaleString('en-IN')}` : '₹0'
    ]);

    const totalSoldQty = Object.values(prodStats).reduce((sum, p) => sum + p.qty, 0);
    const totalProdRev = Object.values(prodStats).reduce((sum, p) => sum + p.revenue, 0);

    return {
      title: 'Product-wise Sales Analysis',
      description: 'Volume and revenue breakdown by solar panel, inverter, and BOS product lines.',
      headers,
      rows,
      summaryCards: [
        { label: 'Products Sold', value: Object.keys(prodStats).length.toString() },
        { label: 'Total Units Dispatched', value: totalSoldQty.toString() },
        { label: 'Product Revenue', value: `₹${totalProdRev.toLocaleString('en-IN')}` },
      ],
      totalCount: rows.length,
    };
  },

  async getCustomerSalesReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'invoices'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));

    list = list.filter(inv => inv.status !== 'CANCELLED');
    if (filter?.startDate) list = list.filter(inv => (inv.invoiceDate || inv.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(inv => (inv.invoiceDate || inv.createdAt || '').slice(0, 10) <= filter.endDate!);

    const custMap: Record<string, { name: string; invoices: number; billed: number; paid: number; outstanding: number }> = {};
    for (const inv of list) {
      const name = inv.customerName || 'Anonymous Customer';
      if (!custMap[name]) custMap[name] = { name, invoices: 0, billed: 0, paid: 0, outstanding: 0 };
      custMap[name].invoices++;
      custMap[name].billed += (inv.grandTotal || 0);
      custMap[name].paid += (inv.paidAmount || 0);
      custMap[name].outstanding += (inv.outstandingAmount ?? (inv.grandTotal - inv.paidAmount));
    }

    const headers = ['Customer Name', 'Invoices Count', 'Total Billed (₹)', 'Paid (₹)', 'Outstanding (₹)'];
    const rows = Object.values(custMap).sort((a, b) => b.billed - a.billed).map(c => [
      c.name,
      c.invoices,
      `₹${c.billed.toLocaleString('en-IN')}`,
      `₹${c.paid.toLocaleString('en-IN')}`,
      `₹${c.outstanding.toLocaleString('en-IN')}`
    ]);

    const totalCustBilled = Object.values(custMap).reduce((sum, c) => sum + c.billed, 0);

    return {
      title: 'Customer Sales Ledger & Contribution',
      description: 'Account-level financial summary of invoice volume, payments, and credit balances.',
      headers,
      rows,
      summaryCards: [
        { label: 'Active Customers', value: Object.keys(custMap).length.toString() },
        { label: 'Total Billed Value', value: `₹${totalCustBilled.toLocaleString('en-IN')}` },
      ],
      totalCount: rows.length,
    };
  },

  // =========================================================================
  // 3. INVENTORY REPORTS
  // =========================================================================

  async getCurrentStockReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'products'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    if (filter?.status && filter.status !== 'ALL') list = list.filter(p => p.status === filter.status);

    const headers = ['SKU', 'Product Name', 'Category', 'Unit', 'Physical Stock', 'Reserved Stock', 'Available Stock', 'Reorder Level', 'Status'];
    const rows = list.map(p => {
      const phys = p.totalPhysicalStock || 0;
      const res = p.totalReservedStock || 0;
      const avail = Math.max(0, phys - res);
      return [
        p.sku || '-',
        p.name || '-',
        p.category || '-',
        p.unit || 'Nos',
        phys,
        res,
        avail,
        p.reorderLevel || 10,
        avail <= 0 ? 'OUT_OF_STOCK' : avail <= (p.reorderLevel || 10) ? 'LOW_STOCK' : 'AVAILABLE'
      ];
    });

    const totalPhysical = list.reduce((sum, p) => sum + (p.totalPhysicalStock || 0), 0);
    const totalReserved = list.reduce((sum, p) => sum + (p.totalReservedStock || 0), 0);

    return {
      title: 'Current Stock Position',
      description: 'Real-time overview of physical on-hand, locked reservations, and net available units.',
      headers,
      rows,
      summaryCards: [
        { label: 'Products Tracked', value: list.length.toString() },
        { label: 'Total Physical Stock', value: totalPhysical.toString() },
        { label: 'Total Net Available', value: Math.max(0, totalPhysical - totalReserved).toString() },
      ],
      totalCount: list.length,
    };
  },

  async getLowStockReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'products'), where('organizationId', '==', orgId)));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    const list = all.filter(p => {
      const avail = (p.totalPhysicalStock || 0) - (p.totalReservedStock || 0);
      return avail <= (p.reorderLevel || 10);
    });

    const headers = ['SKU', 'Product Name', 'Category', 'Physical', 'Reserved', 'Available', 'Reorder Threshold', 'Deficit'];
    const rows = list.map(p => {
      const avail = (p.totalPhysicalStock || 0) - (p.totalReservedStock || 0);
      const threshold = p.reorderLevel || 10;
      return [
        p.sku || '-',
        p.name || '-',
        p.category || '-',
        p.totalPhysicalStock || 0,
        p.totalReservedStock || 0,
        avail,
        threshold,
        Math.max(0, threshold - avail)
      ];
    });

    return {
      title: 'Low Stock & Reorder Alert Report',
      description: 'Products that have breached minimum stock levels requiring purchase replenishment.',
      headers,
      rows,
      summaryCards: [
        { label: 'Critical SKUs', value: list.length.toString() },
        { label: 'Completely Out of Stock', value: list.filter(p => (p.totalPhysicalStock || 0) - (p.totalReservedStock || 0) <= 0).length.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getStockMovementReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'stockMovements'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as StockMovement));

    list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

    if (filter?.startDate) list = list.filter(m => (m.timestamp || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(m => (m.timestamp || '').slice(0, 10) <= filter.endDate!);

    const headers = ['Movement #', 'Timestamp', 'Product', 'Location', 'Type', 'Qty', 'Before', 'After', 'Operator', 'Ref Doc'];
    const rows = list.map(m => [
      m.movementNumber || '-',
      (m.timestamp || '').replace('T', ' ').slice(0, 16),
      m.productName || '-',
      m.locationName || '-',
      m.movementType || '-',
      m.quantity,
      m.beforeQuantity,
      m.afterQuantity,
      m.userName || '-',
      m.referenceDocument ? `${m.referenceDocument.type} (${m.referenceDocument.documentNumber})` : '-'
    ]);

    return {
      title: 'Stock Movement Audit Ledger',
      description: 'Append-only chronological log of all stock receipts, reservations, dispatches, and transfers.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Movement Entries', value: list.length.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getStockValuationReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'products'), where('organizationId', '==', orgId)));
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Product));

    let totalVal = 0;
    const headers = ['SKU', 'Product Name', 'Category', 'Physical Stock', 'Purchase Price (₹)', 'Total Asset Value (₹)', 'Selling Price (₹)'];
    const rows = list.map(p => {
      const phys = p.totalPhysicalStock || 0;
      const rate = p.purchasePrice || 0;
      const val = phys * rate;
      totalVal += val;
      return [
        p.sku || '-',
        p.name || '-',
        p.category || '-',
        phys,
        `₹${rate.toLocaleString('en-IN')}`,
        `₹${val.toLocaleString('en-IN')}`,
        `₹${(p.sellingPrice || 0).toLocaleString('en-IN')}`
      ];
    });

    return {
      title: 'Inventory Valuation Report (Asset Ledger)',
      description: 'Total capitalized inventory balance calculated at weighted purchase cost.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Capital Asset Value', value: `₹${totalVal.toLocaleString('en-IN')}` },
        { label: 'Unique SKUs in Depot', value: list.length.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getLocationWiseStockReport(orgId: string): Promise<ReportResult> {
    const [locsSnap, lsSnap] = await Promise.all([
      getDocs(query(collection(db, 'locations'), where('organizationId', '==', orgId))),
      getDocs(query(collection(db, 'locationStock'), where('organizationId', '==', orgId))),
    ]);

    const locs = locsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Location));
    const stocks = lsSnap.docs.map(d => ({ id: d.id, ...d.data() } as LocationStock));

    const headers = ['Location / Depot', 'Product SKU', 'Product Name', 'Physical Stock', 'Reserved Stock', 'Available Stock'];
    const rows: (string | number)[][] = [];

    for (const ls of stocks) {
      const loc = locs.find(l => l.id === ls.locationId);
      rows.push([
        loc?.name || ls.locationName || 'Main Warehouse',
        ls.sku || '-',
        ls.productName || '-',
        ls.physicalStock || 0,
        ls.reservedStock || 0,
        Math.max(0, (ls.physicalStock || 0) - (ls.reservedStock || 0))
      ]);
    }

    return {
      title: 'Depot & Location-wise Inventory Matrix',
      description: 'Breakdown of goods stationed across Coimbatore, Chennai, and Regional Warehouses.',
      headers,
      rows,
      summaryCards: [
        { label: 'Active Depots', value: locs.length.toString() },
        { label: 'Stock Positions Tracked', value: rows.length.toString() },
      ],
      totalCount: rows.length,
    };
  },

  async getReservedStockReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'stockReservations'), where('organizationId', '==', orgId)));
    const list = snap.docs.map(d => d.data() as any).filter(r => r.status === 'ACTIVE');

    const headers = ['Reservation #', 'Sales Order #', 'Product', 'Location', 'Reserved Qty', 'Created At'];
    const rows = list.map(r => [
      r.reservationNumber || '-',
      r.salesOrderNumber || '-',
      r.productName || '-',
      r.locationName || '-',
      r.quantity,
      (r.createdAt || '').slice(0, 10)
    ]);

    const totalRes = list.reduce((sum, r) => sum + (r.quantity || 0), 0);

    return {
      title: 'Reserved Stock Commitments Report',
      description: 'Committed solar inventory currently held against open confirmed sales orders.',
      headers,
      rows,
      summaryCards: [
        { label: 'Active Reservations', value: list.length.toString() },
        { label: 'Total Units Committed', value: totalRes.toString() },
      ],
      totalCount: list.length,
    };
  },

  async getDamagedStockReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'products'), where('organizationId', '==', orgId)));
    const list = snap.docs.map(d => d.data() as Product).filter(p => (p.totalDamagedStock || 0) > 0);

    const headers = ['SKU', 'Product Name', 'Category', 'Damaged Units', 'Unit Cost (₹)', 'Estimated Loss (₹)'];
    const rows = list.map(p => {
      const dam = p.totalDamagedStock || 0;
      const cost = p.purchasePrice || 0;
      return [
        p.sku || '-',
        p.name || '-',
        p.category || '-',
        dam,
        `₹${cost.toLocaleString('en-IN')}`,
        `₹${(dam * cost).toLocaleString('en-IN')}`
      ];
    });

    const totalLoss = list.reduce((sum, p) => sum + ((p.totalDamagedStock || 0) * (p.purchasePrice || 0)), 0);

    return {
      title: 'Damaged & Written-off Stock Ledger',
      description: 'Transit and handling damaged panels, inverters, and structural frames.',
      headers,
      rows,
      summaryCards: [
        { label: 'Defective Units', value: list.reduce((sum, p) => sum + (p.totalDamagedStock || 0), 0).toString() },
        { label: 'Total Write-off Value', value: `₹${totalLoss.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getStockTransferReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'stockTransfers'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as StockTransfer));

    if (filter?.startDate) list = list.filter(t => (t.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(t => (t.createdAt || '').slice(0, 10) <= filter.endDate!);

    const headers = ['Transfer #', 'Date', 'Product', 'From Location', 'To Location', 'Quantity', 'Status', 'Operator'];
    const rows = list.map(t => [
      t.transferNumber || '-',
      (t.createdAt || '').slice(0, 10),
      t.productName || '-',
      t.sourceLocationName || '-',
      t.destinationLocationName || '-',
      t.quantity,
      t.status || 'COMPLETED',
      t.userName || '-'
    ]);

    return {
      title: 'Inter-Warehouse Stock Transfer Manifest',
      description: 'Shipment movements between Main Warehouse and regional distribution centers.',
      headers,
      rows,
      summaryCards: [
        { label: 'Transfers Executed', value: list.length.toString() },
        { label: 'Units Relocated', value: list.reduce((sum, t) => sum + (t.quantity || 0), 0).toString() },
      ],
      totalCount: list.length,
    };
  },

  // =========================================================================
  // 4. BILLING REPORTS
  // =========================================================================

  async getInvoiceReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'invoices'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));

    if (filter?.startDate) list = list.filter(i => (i.invoiceDate || i.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(i => (i.invoiceDate || i.createdAt || '').slice(0, 10) <= filter.endDate!);
    if (filter?.status && filter.status !== 'ALL') list = list.filter(i => i.status === filter.status);

    const totalBilled = list.filter(i => i.status !== 'CANCELLED').reduce((sum, i) => sum + (i.grandTotal || 0), 0);
    const totalTax = list.filter(i => i.status !== 'CANCELLED').reduce((sum, i) => sum + (i.totalTax || 0), 0);

    const headers = ['Invoice #', 'Type', 'Customer', 'Date', 'Due Date', 'Taxable (₹)', 'Tax (₹)', 'Grand Total (₹)', 'Paid (₹)', 'Outstanding (₹)', 'Status'];
    const rows = list.map(i => [
      i.invoiceNumber || '-',
      i.invoiceType || 'TAX_INVOICE',
      i.customerName || '-',
      (i.invoiceDate || '').slice(0, 10),
      (i.dueDate || '').slice(0, 10),
      `₹${(i.taxableAmount || 0).toLocaleString('en-IN')}`,
      `₹${(i.totalTax || 0).toLocaleString('en-IN')}`,
      `₹${(i.grandTotal || 0).toLocaleString('en-IN')}`,
      `₹${(i.paidAmount || 0).toLocaleString('en-IN')}`,
      `₹${(i.outstandingAmount ?? (i.grandTotal - i.paidAmount)).toLocaleString('en-IN')}`,
      i.status || '-'
    ]);

    return {
      title: 'Tax Invoice Master Register',
      description: 'Official GST tax invoices, proforma bills, and credit entries.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Invoices', value: list.length.toString() },
        { label: 'Net Billed Amount', value: `₹${totalBilled.toLocaleString('en-IN')}` },
        { label: 'GST Collected', value: `₹${totalTax.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getPaymentReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'payments'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentReceipt));

    if (filter?.startDate) list = list.filter(p => (p.paymentDate || p.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(p => (p.paymentDate || p.createdAt || '').slice(0, 10) <= filter.endDate!);

    const totalCollected = list.reduce((sum, p) => sum + (p.amount || 0), 0);

    const headers = ['Receipt #', 'Date', 'Invoice Ref', 'Customer', 'Payment Mode', 'Ref / UTR Number', 'Amount (₹)', 'Recorded By'];
    const rows = list.map(p => [
      p.receiptNumber || '-',
      (p.paymentDate || '').slice(0, 10),
      p.invoiceNumber || '-',
      p.customerName || '-',
      p.paymentMode || '-',
      p.referenceNumber || '-',
      `₹${(p.amount || 0).toLocaleString('en-IN')}`,
      p.userName || '-'
    ]);

    return {
      title: 'Payment Receipts & Collection Ledger',
      description: 'Audit log of all inward cash, NEFT/RTGS, UPI, and cheque remittances.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Receipts Logged', value: list.length.toString() },
        { label: 'Total Collections', value: `₹${totalCollected.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getOutstandingReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'invoices'), where('organizationId', '==', orgId)));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));

    const list = all.filter(i => i.status !== 'CANCELLED' && (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))) > 0);
    const totalOut = list.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);

    const headers = ['Invoice #', 'Customer', 'Invoice Date', 'Due Date', 'Grand Total (₹)', 'Paid (₹)', 'Outstanding (₹)', 'Days Open'];
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const rows = list.map(i => {
      const invDate = new Date(i.invoiceDate || i.createdAt);
      const days = Math.floor((today.getTime() - invDate.getTime()) / (1000 * 60 * 60 * 24));
      return [
        i.invoiceNumber || '-',
        i.customerName || '-',
        (i.invoiceDate || '').slice(0, 10),
        (i.dueDate || '').slice(0, 10),
        `₹${(i.grandTotal || 0).toLocaleString('en-IN')}`,
        `₹${(i.paidAmount || 0).toLocaleString('en-IN')}`,
        `₹${(i.outstandingAmount ?? (i.grandTotal - i.paidAmount)).toLocaleString('en-IN')}`,
        days
      ];
    });

    return {
      title: 'Accounts Receivable Outstanding Report',
      description: 'Unpaid and partially paid invoices awaiting payment reconciliation.',
      headers,
      rows,
      summaryCards: [
        { label: 'Open Invoices', value: list.length.toString() },
        { label: 'Total Receivables', value: `₹${totalOut.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getOverdueReport(orgId: string): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'invoices'), where('organizationId', '==', orgId)));
    const all = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const list = all.filter(i => {
      if (i.status === 'CANCELLED') return false;
      const out = i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0));
      if (out <= 0) return false;
      const due = new Date(i.dueDate || i.invoiceDate);
      due.setHours(0, 0, 0, 0);
      return due.getTime() < today.getTime();
    });

    const totalOverdue = list.reduce((sum, i) => sum + (i.outstandingAmount ?? (i.grandTotal - (i.paidAmount || 0))), 0);

    const headers = ['Invoice #', 'Customer', 'Due Date', 'Days Overdue', 'Aging Bucket', 'Outstanding Amount (₹)'];
    const rows = list.map(i => {
      const due = new Date(i.dueDate || i.invoiceDate);
      due.setHours(0, 0, 0, 0);
      const diff = Math.floor((today.getTime() - due.getTime()) / (1000 * 60 * 60 * 24));
      let bucket = '0-30 Days';
      if (diff > 90) bucket = '90+ Days';
      else if (diff > 60) bucket = '61-90 Days';
      else if (diff > 30) bucket = '31-60 Days';

      return [
        i.invoiceNumber || '-',
        i.customerName || '-',
        (i.dueDate || '').slice(0, 10),
        diff,
        bucket,
        `₹${(i.outstandingAmount ?? (i.grandTotal - i.paidAmount)).toLocaleString('en-IN')}`
      ];
    });

    return {
      title: 'Delinquent Overdue Invoices Aging',
      description: 'Breached payment terms categorized by aging buckets (30, 60, 90+ days).',
      headers,
      rows,
      summaryCards: [
        { label: 'Delinquent Accounts', value: list.length.toString() },
        { label: 'Total Overdue Amount', value: `₹${totalOverdue.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  },

  async getTaxGstReport(orgId: string, filter?: ReportFilter): Promise<ReportResult> {
    const snap = await getDocs(query(collection(db, 'invoices'), where('organizationId', '==', orgId)));
    let list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));

    list = list.filter(i => i.status !== 'CANCELLED');
    if (filter?.startDate) list = list.filter(i => (i.invoiceDate || i.createdAt || '') >= filter.startDate!);
    if (filter?.endDate) list = list.filter(i => (i.invoiceDate || i.createdAt || '').slice(0, 10) <= filter.endDate!);

    let totalCgst = 0;
    let totalSgst = 0;
    let totalIgst = 0;
    let totalTaxable = 0;

    const headers = ['Invoice #', 'GSTIN', 'Customer', 'Date', 'Taxable Goods (₹)', 'Taxable Serv (₹)', 'CGST (₹)', 'SGST (₹)', 'IGST (₹)', 'Total Tax (₹)'];
    const rows = list.map(i => {
      const cgst = i.taxBreakup?.cgst || 0;
      const sgst = i.taxBreakup?.sgst || 0;
      const igst = i.taxBreakup?.igst || 0;
      const tax = i.totalTax || 0;
      const taxable = i.taxableAmount || 0;

      totalCgst += cgst;
      totalSgst += sgst;
      totalIgst += igst;
      totalTaxable += taxable;

      return [
        i.invoiceNumber || '-',
        i.customerGstin || 'URP (Unregistered)',
        i.customerName || '-',
        (i.invoiceDate || '').slice(0, 10),
        `₹${Math.round(taxable * 0.7).toLocaleString('en-IN')}`,
        `₹${Math.round(taxable * 0.3).toLocaleString('en-IN')}`,
        `₹${cgst.toLocaleString('en-IN')}`,
        `₹${sgst.toLocaleString('en-IN')}`,
        `₹${igst.toLocaleString('en-IN')}`,
        `₹${tax.toLocaleString('en-IN')}`
      ];
    });

    return {
      title: 'GSTR-1 Monthly Sales Tax Filing Register',
      description: 'Comprehensive statutory tax ledger with 70% Goods (12%) / 30% Services (18%) solar split.',
      headers,
      rows,
      summaryCards: [
        { label: 'Total Taxable Turnover', value: `₹${totalTaxable.toLocaleString('en-IN')}` },
        { label: 'CGST Liability', value: `₹${totalCgst.toLocaleString('en-IN')}` },
        { label: 'SGST Liability', value: `₹${totalSgst.toLocaleString('en-IN')}` },
        { label: 'IGST Liability', value: `₹${totalIgst.toLocaleString('en-IN')}` },
      ],
      totalCount: list.length,
    };
  }
};
