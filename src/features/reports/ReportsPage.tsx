import React from 'react';
import { BarChart3, Download } from 'lucide-react';

export const ReportsPage: React.FC = () => {
  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <BarChart3 className="h-6 w-6 text-solar-500" />
            Executive & Compliance Reports
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            GSTR-1 sales registers, solar capacity installed reports, stock valuation (FIFO), and receivables aging.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-white text-sm">GSTR-1 Monthly Sales Register</h3>
            <p className="text-xs text-muted-foreground mt-1">
              B2B and B2C sales summary with 70/30 solar composite tax breakdown for GST portal filing.
            </p>
          </div>
          <button className="mt-4 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 border border-border">
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
        </div>

        <div className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-white text-sm">Inventory Valuation Report</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Physical vs reserved stock valuation across panel, inverter, and mounting hardware categories.
            </p>
          </div>
          <button className="mt-4 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 border border-border">
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
        </div>

        <div className="p-5 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-col justify-between">
          <div>
            <h3 className="font-semibold text-white text-sm">Solar Capacity Deployed (kWp)</h3>
            <p className="text-xs text-muted-foreground mt-1">
              Total megawatt capacity installed categorized by residential, commercial, and agricultural sectors.
            </p>
          </div>
          <button className="mt-4 flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-foreground text-xs font-medium hover:bg-secondary/80 border border-border">
            <Download className="h-3.5 w-3.5" />
            <span>Export Excel</span>
          </button>
        </div>
      </div>
    </div>
  );
};
