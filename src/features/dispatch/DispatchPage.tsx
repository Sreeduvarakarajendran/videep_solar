import React from 'react';
import { Truck, Barcode } from 'lucide-react';

export const DispatchPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Truck className="h-6 w-6 text-solar-500" />
            Dispatch & Logistics Operations
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Pick, pack, serial barcode verification, E-way bill generation, and outward physical stock reduction.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-xl border border-border bg-card/60 backdrop-blur-md text-center">
        <Barcode className="h-10 w-10 text-solar-400 mx-auto mb-3 opacity-80" />
        <h2 className="text-base font-semibold text-white">Serialized Dispatch Station</h2>
        <p className="text-xs text-muted-foreground max-w-md mx-auto mt-1">
          Scans solar panel and inverter barcodes before vehicle dispatch, reducing physical & reserved stock in the ledger.
        </p>
      </div>
    </div>
  );
};
