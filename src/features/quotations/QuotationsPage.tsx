import React from 'react';
import { FileText, Plus, Search, Calculator } from 'lucide-react';
import { formatCurrencyINR, formatCapacityKw } from '@/lib/utils';

export const QuotationsPage: React.FC = () => {
  const mockQuotations = [
    {
      id: 'quote_1',
      quotationNumber: 'QT-2425-00109',
      customerName: 'Apex Textiles Mill',
      capacityKw: 50,
      systemType: 'ON_GRID',
      subtotal: 1850000,
      tax: 232000,
      grandTotal: 2082000,
      subsidyDeduction: 0,
      netPayable: 2082000,
      status: 'ACCEPTED',
      validUntil: '2024-11-15',
    },
    {
      id: 'quote_2',
      quotationNumber: 'QT-2425-00110',
      customerName: 'Dr. Verma Residency',
      capacityKw: 10,
      systemType: 'HYBRID',
      subtotal: 520000,
      tax: 68400,
      grandTotal: 588400,
      subsidyDeduction: 78000, // PM Surya Ghar Scheme
      netPayable: 510400,
      status: 'SENT',
      validUntil: '2024-10-30',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <FileText className="h-6 w-6 text-solar-500" />
            Solar Engineering Quotations (CPQ)
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Configure, Price & Quote: Solar BOM, inverter sizing, Indian 70/30 composite GST, and subsidy credits.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-semibold text-xs shadow-md shadow-amber-500/20">
          <Plus className="h-4 w-4" />
          <span>New Quotation / BOM</span>
        </button>
      </div>

      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="p-3 border-b border-border flex items-center justify-between">
          <div className="relative w-80">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
            <input
              type="text"
              placeholder="Search quotations..."
              className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
            />
          </div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
            <Calculator className="h-3.5 w-3.5 text-solar-400" />
            <span>Composite Supply EPC Calculator Active</span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Quotation #</th>
                <th className="py-3 px-4 font-medium">Customer</th>
                <th className="py-3 px-4 font-medium">Project Capacity</th>
                <th className="py-3 px-4 font-medium">System Type</th>
                <th className="py-3 px-4 font-medium">Project Value</th>
                <th className="py-3 px-4 font-medium">Subsidy Deduction</th>
                <th className="py-3 px-4 font-medium">Customer Net</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {mockQuotations.map((q) => (
                <tr key={q.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium text-solar-400">
                    {q.quotationNumber}
                  </td>
                  <td className="py-3 px-4 font-semibold text-foreground">{q.customerName}</td>
                  <td className="py-3 px-4 font-bold text-foreground">
                    {formatCapacityKw(q.capacityKw)}
                  </td>
                  <td className="py-3 px-4 text-muted-foreground">{q.systemType}</td>
                  <td className="py-3 px-4 text-foreground font-medium">
                    {formatCurrencyINR(q.grandTotal)}
                  </td>
                  <td className="py-3 px-4 text-emerald-400 font-medium">
                    {q.subsidyDeduction > 0 ? `-${formatCurrencyINR(q.subsidyDeduction)}` : '₹0.00'}
                  </td>
                  <td className="py-3 px-4 text-solar-400 font-bold">
                    {formatCurrencyINR(q.netPayable)}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                      {q.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button className="px-2.5 py-1 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 font-medium text-xs transition-colors">
                      Open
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
