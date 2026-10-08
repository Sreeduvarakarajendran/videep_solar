import React from 'react';
import { CreditCard, Plus } from 'lucide-react';

export const PaymentsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <CreditCard className="h-6 w-6 text-solar-500" />
            Payment Receipts & Bank Clearance
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Capture advance deposits, milestone payments (NEFT/RTGS, UPI, Cheque), and reconcile balances.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-semibold text-xs shadow-md shadow-amber-500/20">
          <Plus className="h-4 w-4" />
          <span>Record Payment Receipt</span>
        </button>
      </div>

      <div className="p-8 rounded-xl border border-border bg-card/60 backdrop-blur-md text-center">
        <CreditCard className="h-10 w-10 text-solar-400 mx-auto mb-3 opacity-80" />
        <h2 className="text-base font-semibold text-white">Payment Reconciliation Engine</h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
          When cleared payments are recorded, Firestore Cloud Functions automatically reduce invoice outstanding balances.
        </p>
      </div>
    </div>
  );
};
