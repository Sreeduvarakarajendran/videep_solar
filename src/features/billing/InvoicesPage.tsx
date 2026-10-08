import React from 'react';
import { Receipt, Plus, FileDown } from 'lucide-react';
import { formatCurrencyINR } from '@/lib/utils';

export const InvoicesPage: React.FC = () => {
  const mockInvoices = [
    {
      id: 'inv_1',
      invoiceNumber: 'INV-2425-00045',
      customerName: 'Apex Textiles Mill',
      gstin: '24AAACT1234F1Z8',
      invoiceDate: '2024-10-01',
      dueDate: '2024-10-15',
      taxableAmount: 1850000,
      totalGst: 232000,
      grandTotal: 2082000,
      paidAmount: 1500000,
      outstandingAmount: 582000,
      status: 'PARTIALLY_PAID',
    },
    {
      id: 'inv_2',
      invoiceNumber: 'INV-2425-00046',
      customerName: 'Dr. Verma Residency',
      gstin: 'URP (Unregistered)',
      invoiceDate: '2024-10-04',
      dueDate: '2024-10-18',
      taxableAmount: 520000,
      totalGst: 68400,
      grandTotal: 588400,
      paidAmount: 588400,
      outstandingAmount: 0,
      status: 'PAID',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Receipt className="h-6 w-6 text-solar-500" />
            GST Tax Invoices & Receivables
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Gapless legal invoice numbering, HSN/SAC codes, CGST/SGST/IGST breakdown, and outstanding balances.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-semibold text-xs shadow-md shadow-amber-500/20">
          <Plus className="h-4 w-4" />
          <span>Generate Tax Invoice</span>
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Invoice #</th>
                <th className="py-3 px-4 font-medium">Customer & GSTIN</th>
                <th className="py-3 px-4 font-medium">Date</th>
                <th className="py-3 px-4 font-medium">Grand Total</th>
                <th className="py-3 px-4 font-medium">Paid</th>
                <th className="py-3 px-4 font-medium">Outstanding</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">PDF</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {mockInvoices.map((inv) => (
                <tr key={inv.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium text-solar-400">
                    {inv.invoiceNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground">{inv.customerName}</div>
                    <div className="text-[10px] font-mono text-muted-foreground">{inv.gstin}</div>
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{inv.invoiceDate}</td>
                  <td className="py-3 px-4 font-bold text-foreground">
                    {formatCurrencyINR(inv.grandTotal)}
                  </td>
                  <td className="py-3 px-4 text-emerald-400 font-medium">
                    {formatCurrencyINR(inv.paidAmount)}
                  </td>
                  <td className="py-3 px-4 font-bold text-amber-400">
                    {formatCurrencyINR(inv.outstandingAmount)}
                  </td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-medium ${
                      inv.status === 'PAID'
                        ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                        : 'bg-amber-500/10 text-amber-400 border border-amber-500/20'
                    }`}>
                      {inv.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button className="p-1.5 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 transition-colors">
                      <FileDown className="h-4 w-4" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
