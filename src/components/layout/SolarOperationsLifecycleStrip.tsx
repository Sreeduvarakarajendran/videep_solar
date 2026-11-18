import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { 
  Sun, 
  ChevronRight, 
  ChevronUp, 
  ChevronDown, 
  UserCheck, 
  FileText, 
  ClipboardCheck, 
  Truck, 
  Receipt 
} from 'lucide-react';

export type SolarLifecycleStage = 
  | 'lead_capture' 
  | 'quotation' 
  | 'sales_order' 
  | 'dispatch_stock' 
  | 'invoice_payment';

interface SolarOperationsLifecycleStripProps {
  activeStage?: SolarLifecycleStage;
}

export const SolarOperationsLifecycleStrip: React.FC<SolarOperationsLifecycleStripProps> = ({
  activeStage = 'lead_capture'
}) => {
  const [isGuideVisible, setIsGuideVisible] = useState(true);

  if (!isGuideVisible) {
    return (
      <div className="bg-white border border-slate-200/90 rounded-lg px-3 py-1.5 shadow-2xs flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
          <Sun className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
          <span className="uppercase tracking-wider text-[10px] font-bold">SOLAR OPERATIONS FLOW</span>
          <span className="text-[10px] font-normal text-slate-400">5-Stage Project Lifecycle</span>
        </div>
        <button
          onClick={() => setIsGuideVisible(true)}
          className="text-[10px] font-semibold text-slate-500 hover:text-slate-800 flex items-center gap-0.5 cursor-pointer"
        >
          <span>Show Guide</span>
          <ChevronDown className="h-3 w-3 text-slate-400" />
        </button>
      </div>
    );
  }

  const stages: Array<{
    id: SolarLifecycleStage;
    number: number;
    title: string;
    subtitle: string;
    route: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      id: 'lead_capture',
      number: 1,
      title: 'Lead Capture',
      subtitle: 'Inquiry & Site Survey',
      route: '/crm/leads',
      icon: UserCheck,
    },
    {
      id: 'quotation',
      number: 2,
      title: 'Quotation',
      subtitle: 'BOM & PV Engineering',
      route: '/quotations',
      icon: FileText,
    },
    {
      id: 'sales_order',
      number: 3,
      title: 'Sales Order',
      subtitle: 'Contract & Stock Lock',
      route: '/sales-orders',
      icon: ClipboardCheck,
    },
    {
      id: 'dispatch_stock',
      number: 4,
      title: 'Dispatch & Stock',
      subtitle: 'Challan & Hardware',
      route: '/dispatch',
      icon: Truck,
    },
    {
      id: 'invoice_payment',
      number: 5,
      title: 'Invoice & Payment',
      subtitle: 'Split GST & Collections',
      route: '/billing/invoices',
      icon: Receipt,
    },
  ];

  return (
    <div className="bg-white border border-slate-200/90 rounded-lg p-2.5 shadow-2xs">
      <div className="flex items-center justify-between pb-2 mb-2 border-b border-slate-100">
        <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
          <Sun className="h-3.5 w-3.5 text-amber-500 fill-amber-500" />
          <span className="uppercase tracking-wider text-[10px] font-bold">SOLAR OPERATIONS FLOW</span>
          <span className="text-[10px] font-normal text-slate-400">5-Stage Project Lifecycle</span>
        </div>
        <button
          onClick={() => setIsGuideVisible(false)}
          className="text-[10px] font-semibold text-slate-400 hover:text-slate-700 flex items-center gap-0.5 cursor-pointer"
        >
          <span>Hide Guide</span>
          <ChevronUp className="h-3 w-3 text-slate-400" />
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-5 gap-2 items-center text-xs">
        {stages.map((stage, idx) => {
          const isActive = stage.id === activeStage;
          const Icon = stage.icon;
          return (
            <React.Fragment key={stage.id}>
              <Link
                to={stage.route}
                className={`p-2 rounded-md border transition-all flex items-center justify-between group min-w-0 ${
                  isActive
                    ? 'border-amber-500 bg-amber-50/60 shadow-2xs'
                    : 'border-slate-200/80 hover:border-slate-300 bg-white hover:bg-slate-50/60'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${
                    isActive ? 'bg-amber-500 text-white' : 'bg-slate-100 text-slate-500 group-hover:bg-slate-200'
                  }`}>
                    <Icon className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0">
                    <span className={`font-bold text-[11px] block truncate ${
                      isActive ? 'text-amber-900 font-extrabold' : 'text-slate-800 group-hover:text-slate-900'
                    }`}>
                      {stage.title}
                    </span>
                    <span className={`text-[10px] block truncate ${
                      isActive ? 'text-amber-700' : 'text-slate-400'
                    }`}>
                      {stage.subtitle}
                    </span>
                  </div>
                </div>
                {idx < stages.length - 1 && (
                  <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0 ml-1 hidden sm:block pointer-events-none" />
                )}
              </Link>
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
};

