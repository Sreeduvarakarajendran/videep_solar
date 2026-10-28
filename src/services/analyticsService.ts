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
  Invoice, 
  PaymentReceipt 
} from '../types';

import { localTestStore } from './localTestStore';

export interface DashboardMetrics {
  crm: {
    totalLeads: number;
    newLeads: number;
    hotLeads: number;
    followUpsToday: number;
    overdueFollowUps: number;
    openOpportunities: number;
    wonLeads: number;
    lostLeads: number;
    conversionRate: number; // e.g. 25.5
  };
  sales: {
    quotationValue: number;
    acceptedQuotationValue: number;
    salesOrderValue: number;
    monthlySales: number;
  };
  inventory: {
    totalProducts: number;
    lowStock: number;
    outOfStock: number;
    reservedStock: number;
    stockValue: number;
  };
  billing: {
    totalInvoiceValue: number;
    paidAmount: number;
    outstanding: number;
    overdueInvoices: number;
    overdueAmount: number;
  };
  charts: {
    leadPipeline: Array<{ stage: string; count: number; color: string }>;
    leadSource: Array<{ source: string; count: number; percentage: number }>;
    monthlySales: Array<{ month: string; ordersValue: number; invoicesValue: number; paymentsValue: number }>;
    paymentCollection: {
      collected: number;
      outstanding: number;
      percentageCollected: number;
    };
    outstandingAging: {
      current0To30: number;
      overdue31To60: number;
      overdue61To90: number;
      overdue90Plus: number;
    };
    topProducts: Array<{ name: string; quantity: number; revenue: number }>;
    salespersonPerformance: Array<{
      name: string;
      leadsCount: number;
      wonCount: number;
      salesValue: number;
    }>;
    locationWiseDistribution: Array<{
      locationName: string;
      stockValue: number;
      itemsCount: number;
    }>;
  };
}

export const analyticsService = {
  /**
   * Fetches real Firestore collections and computes executive metrics without hardcoded data
   */
  async getExecutiveDashboardMetrics(organizationId: string): Promise<DashboardMetrics> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getDynamicDashboardMetrics();
    }
    const orgQuery = (col: string) => query(collection(db, col), where('organizationId', '==', organizationId));

    const [
      leadsSnap,
      followupsSnap,
      oppsSnap,
      quotesSnap,
      ordersSnap,
      productsSnap,
      locationsSnap,
      locationStockSnap,
      invoicesSnap,
      paymentsSnap,
    ] = await Promise.all([
      getDocs(orgQuery('leads')),
      getDocs(orgQuery('followups')),
      getDocs(orgQuery('opportunities')),
      getDocs(orgQuery('quotations')),
      getDocs(orgQuery('salesOrders')),
      getDocs(orgQuery('products')),
      getDocs(orgQuery('locations')),
      getDocs(orgQuery('locationStock')),
      getDocs(orgQuery('invoices')),
      getDocs(orgQuery('payments')),
    ]);

    const leads = leadsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));
    const followups = followupsSnap.docs.map(d => ({ id: d.id, ...d.data() } as FollowUp));
    const opportunities = oppsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Opportunity));
    const quotations = quotesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));
    const salesOrders = ordersSnap.docs.map(d => ({ id: d.id, ...d.data() } as SalesOrder));
    const products = productsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Product));
    const locations = locationsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Location));
    const locationStocks = locationStockSnap.docs.map(d => ({ id: d.id, ...d.data() } as LocationStock));
    const invoices = invoicesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice));
    const payments = paymentsSnap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentReceipt));

    const todayStr = new Date().toISOString().split('T')[0];
    const nowTime = Date.now();
    const currentMonthPrefix = todayStr.substring(0, 7); // YYYY-MM

    // ----------------------------------------------------
    // 1. CRM METRICS
    // ----------------------------------------------------
    const totalLeads = leads.length;
    const newLeads = leads.filter(l => l.status === 'NEW').length;
    const hotLeads = leads.filter(l => l.temperature === 'HOT').length;
    const wonLeads = leads.filter(l => l.status === 'WON').length;
    const lostLeads = leads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;
    const conversionRate = totalLeads > 0 
      ? Math.round((wonLeads / totalLeads) * 1000) / 10 
      : 0;

    const followUpsToday = followups.filter(f => {
      const fDate = (f.scheduledAt || '').split('T')[0];
      return fDate === todayStr && f.status === 'SCHEDULED';
    }).length;

    const overdueFollowUps = followups.filter(f => {
      const fTime = new Date(f.scheduledAt).getTime();
      return fTime < nowTime && f.status === 'SCHEDULED';
    }).length;

    const openOpportunities = opportunities.filter(o => o.stage !== 'WON' && o.stage !== 'LOST').length;

    // ----------------------------------------------------
    // 2. SALES METRICS
    // ----------------------------------------------------
    let quotationValue = 0;
    let acceptedQuotationValue = 0;
    for (const q of quotations) {
      const val = q.grandTotal || 0;
      quotationValue += val;
      if (q.status === 'ACCEPTED') {
        acceptedQuotationValue += val;
      }
    }

    let salesOrderValue = 0;
    let monthlySales = 0;
    for (const so of salesOrders) {
      const val = so.totalAmount || (so as any).total || 0;
      salesOrderValue += val;
      const orderDate = (so.orderDate || so.createdAt || '').substring(0, 7);
      if (orderDate === currentMonthPrefix) {
        monthlySales += val;
      }
    }

    // ----------------------------------------------------
    // 3. INVENTORY METRICS
    // ----------------------------------------------------
    const totalProducts = products.length;
    let lowStock = 0;
    let outOfStock = 0;
    let reservedStock = 0;
    let stockValue = 0;

    for (const p of products) {
      const phys = p.totalPhysicalStock || 0;
      const res = p.totalReservedStock || 0;
      const reorder = p.reorderLevel || 10;
      const available = phys - res;

      reservedStock += res;
      stockValue += phys * (p.purchasePrice || 0);

      if (available <= 0) {
        outOfStock++;
      } else if (available <= reorder) {
        lowStock++;
      }
    }

    // ----------------------------------------------------
    // 4. BILLING METRICS
    // ----------------------------------------------------
    let totalInvoiceValue = 0;
    let paidAmount = 0;
    let outstanding = 0;
    let overdueInvoices = 0;
    let overdueAmount = 0;

    const agingBuckets = {
      current0To30: 0,
      overdue31To60: 0,
      overdue61To90: 0,
      overdue90Plus: 0,
    };

    const todayDate = new Date();
    todayDate.setHours(0, 0, 0, 0);

    for (const inv of invoices) {
      if (inv.status === 'CANCELLED') continue;

      const grand = inv.grandTotal || 0;
      const paid = inv.paidAmount || 0;
      const out = inv.outstandingAmount ?? (grand - paid);

      totalInvoiceValue += grand;
      paidAmount += paid;
      outstanding += out;

      if (out > 0) {
        const dueDate = new Date(inv.dueDate || inv.invoiceDate);
        dueDate.setHours(0, 0, 0, 0);
        const diffDays = Math.floor((todayDate.getTime() - dueDate.getTime()) / (1000 * 60 * 60 * 24));

        if (diffDays > 0) {
          overdueInvoices++;
          overdueAmount += out;

          if (diffDays <= 30) {
            agingBuckets.current0To30 += out;
          } else if (diffDays <= 60) {
            agingBuckets.overdue31To60 += out;
          } else if (diffDays <= 90) {
            agingBuckets.overdue61To90 += out;
          } else {
            agingBuckets.overdue90Plus += out;
          }
        } else {
          agingBuckets.current0To30 += out;
        }
      }
    }

    // ----------------------------------------------------
    // 5. CHART METRICS GENERATION
    // ----------------------------------------------------

    // Lead Pipeline
    const stages = [
      { stage: 'New', count: leads.filter(l => l.status === 'NEW').length, color: 'bg-blue-500' },
      { stage: 'Contacted', count: leads.filter(l => l.status === 'CONTACTED' || l.status === 'ASSIGNED').length, color: 'bg-sky-500' },
      { stage: 'Follow Up', count: leads.filter(l => l.status === 'FOLLOW_UP').length, color: 'bg-amber-500' },
      { stage: 'Qualified', count: leads.filter(l => l.status === 'QUALIFIED' || l.status === 'OPPORTUNITY').length, color: 'bg-purple-500' },
      { stage: 'Won', count: wonLeads, color: 'bg-emerald-500' },
      { stage: 'Lost', count: lostLeads, color: 'bg-slate-400' },
    ];

    // Lead Source
    const sourceCounts: Record<string, number> = {};
    for (const l of leads) {
      const src = l.source || 'Other';
      sourceCounts[src] = (sourceCounts[src] || 0) + 1;
    }
    const leadSource = Object.entries(sourceCounts)
      .map(([source, count]) => ({
        source,
        count,
        percentage: totalLeads > 0 ? Math.round((count / totalLeads) * 100) : 0,
      }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    // Monthly Trends (Last 6 Months)
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const monthlySalesTrend: Array<{ month: string; ordersValue: number; invoicesValue: number; paymentsValue: number }> = [];

    for (let i = 5; i >= 0; i--) {
      const d = new Date();
      d.setMonth(d.getMonth() - i);
      const year = d.getFullYear();
      const monthIdx = d.getMonth();
      const keyPrefix = `${year}-${String(monthIdx + 1).padStart(2, '0')}`;
      const label = `${monthNames[monthIdx]} ${String(year).slice(2)}`;

      const ordersVal = salesOrders
        .filter(so => (so.orderDate || so.createdAt || '').startsWith(keyPrefix))
        .reduce((sum, so) => sum + (so.totalAmount || (so as any).total || 0), 0);

      const invVal = invoices
        .filter(inv => inv.status !== 'CANCELLED' && (inv.invoiceDate || inv.createdAt || '').startsWith(keyPrefix))
        .reduce((sum, inv) => sum + (inv.grandTotal || 0), 0);

      const payVal = payments
        .filter(p => (p.paymentDate || p.createdAt || '').startsWith(keyPrefix))
        .reduce((sum, p) => sum + (p.amount || 0), 0);

      monthlySalesTrend.push({
        month: label,
        ordersValue: ordersVal,
        invoicesValue: invVal,
        paymentsValue: payVal,
      });
    }

    // Top Products
    const productSalesMap: Record<string, { quantity: number; revenue: number }> = {};
    for (const so of salesOrders) {
      for (const item of (so.items || [])) {
        const name = item.productName || item.productId || 'Solar Product';
        if (!productSalesMap[name]) productSalesMap[name] = { quantity: 0, revenue: 0 };
        productSalesMap[name].quantity += item.quantity || 0;
        productSalesMap[name].revenue += (item.quantity || 0) * (item.unitPrice || 0);
      }
    }
    const topProducts = Object.entries(productSalesMap)
      .map(([name, data]) => ({ name, ...data }))
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 5);

    // Salesperson Performance
    const spMap: Record<string, { leadsCount: number; wonCount: number; salesValue: number }> = {};
    for (const l of leads) {
      const sp = l.assignedToName || 'Unassigned';
      if (!spMap[sp]) spMap[sp] = { leadsCount: 0, wonCount: 0, salesValue: 0 };
      spMap[sp].leadsCount++;
      if (l.status === 'WON') spMap[sp].wonCount++;
    }
    for (const so of salesOrders) {
      const sp = so.assignedSalespersonName || (so as any).salespersonName || 'Unassigned';
      if (!spMap[sp]) spMap[sp] = { leadsCount: 0, wonCount: 0, salesValue: 0 };
      spMap[sp].salesValue += (so.totalAmount || (so as any).total || 0);
    }
    const salespersonPerformance = Object.entries(spMap)
      .map(([name, data]) => ({ name, ...data }))
      .filter(item => item.name !== 'Unassigned' || item.salesValue > 0)
      .sort((a, b) => b.salesValue - a.salesValue)
      .slice(0, 5);

    // Location-wise Distribution
    const locationWiseDistribution = locations.map(loc => {
      const stocksInLoc = locationStocks.filter(ls => ls.locationId === loc.id);
      const totalLocVal = stocksInLoc.reduce((acc, ls) => {
        const prod = products.find(p => p.id === ls.productId);
        return acc + ((ls.physicalStock || 0) * (prod?.purchasePrice || 0));
      }, 0);
      return {
        locationName: loc.name,
        stockValue: totalLocVal,
        itemsCount: stocksInLoc.reduce((acc, ls) => acc + (ls.physicalStock || 0), 0),
      };
    });

    const totalBilled = paidAmount + outstanding;
    const percentageCollected = totalBilled > 0 
      ? Math.round((paidAmount / totalBilled) * 100) 
      : 100;

    return {
      crm: {
        totalLeads,
        newLeads,
        hotLeads,
        followUpsToday,
        overdueFollowUps,
        openOpportunities,
        wonLeads,
        lostLeads,
        conversionRate,
      },
      sales: {
        quotationValue,
        acceptedQuotationValue,
        salesOrderValue,
        monthlySales,
      },
      inventory: {
        totalProducts,
        lowStock,
        outOfStock,
        reservedStock,
        stockValue,
      },
      billing: {
        totalInvoiceValue,
        paidAmount,
        outstanding,
        overdueInvoices,
        overdueAmount,
      },
      charts: {
        leadPipeline: stages,
        leadSource,
        monthlySales: monthlySalesTrend,
        paymentCollection: {
          collected: paidAmount,
          outstanding,
          percentageCollected,
        },
        outstandingAging: agingBuckets,
        topProducts,
        salespersonPerformance,
        locationWiseDistribution,
      },
    };
  }
};
