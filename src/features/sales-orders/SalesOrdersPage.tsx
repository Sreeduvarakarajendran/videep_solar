import React from 'react';
import { ShoppingBag, Boxes } from 'lucide-react';

export const SalesOrdersPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShoppingBag className="h-6 w-6 text-solar-500" />
            Sales Orders & Booking
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Confirmed customer contracts, milestone payment schedules, and automated stock reservation locks.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-xl border border-border bg-card/60 backdrop-blur-md text-center">
        <Boxes className="h-10 w-10 text-solar-400 mx-auto mb-3 opacity-80" />
        <h2 className="text-base font-semibold text-white">Sales Order Booking Pipeline</h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
          When a quotation is accepted and advance deposit is verified, a Sales Order triggers atomic stock reservations in the warehouse.
        </p>
      </div>
    </div>
  );
};
