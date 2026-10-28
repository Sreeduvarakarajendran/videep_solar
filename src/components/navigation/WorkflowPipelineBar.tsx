import React from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { useUIStore } from '@/stores/useUIStore';
import {
  Users,
  FileText,
  ShoppingBag,
  Truck,
  Receipt,
  ChevronRight,
  Workflow,
  ChevronUp,
  ChevronDown
} from 'lucide-react';

interface Stage {
  id: string;
  stepNumber: number;
  label: string;
  sublabel: string;
  path: string;
  activePaths: string[];
  icon: React.ComponentType<{ className?: string }>;
}

export const WorkflowPipelineBar: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { isWorkflowBarOpen, toggleWorkflowBar } = useUIStore();

  const stages: Stage[] = [
    {
      id: 'lead',
      stepNumber: 1,
      label: 'Lead Capture',
      sublabel: 'Inquiry & Site Survey',
      path: '/crm/leads',
      activePaths: ['/crm/leads'],
      icon: Users,
    },
    {
      id: 'quotation',
      stepNumber: 2,
      label: 'Quotation',
      sublabel: 'BOM & PV Engineering',
      path: '/quotations',
      activePaths: ['/quotations'],
      icon: FileText,
    },
    {
      id: 'sales-order',
      stepNumber: 3,
      label: 'Sales Order',
      sublabel: 'Contract & Stock Lock',
      path: '/sales-orders',
      activePaths: ['/sales-orders'],
      icon: ShoppingBag,
    },
    {
      id: 'dispatch',
      stepNumber: 4,
      label: 'Dispatch & Stock',
      sublabel: 'Challan & Hardware',
      path: '/dispatch',
      activePaths: ['/dispatch', '/inventory'],
      icon: Truck,
    },
    {
      id: 'billing',
      stepNumber: 5,
      label: 'Invoice & Payment',
      sublabel: 'Split GST & Collections',
      path: '/billing/invoices',
      activePaths: ['/billing/invoices', '/billing/payments'],
      icon: Receipt,
    },
  ];

  const currentPath = location.pathname;

  return (
    <div className="bg-white border-b border-slate-200 select-none shadow-2xs">
      <div className="px-5 py-1.5 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Workflow className="h-3.5 w-3.5 text-solar-500" />
          <span className="text-[11px] font-bold text-navy-950 uppercase tracking-wider">
            Solar Operations Flow
          </span>
          <span className="text-[10px] text-slate-400 hidden sm:inline">
            5-Stage Project Lifecycle
          </span>
        </div>

        <button
          onClick={toggleWorkflowBar}
          className="flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-navy-900 transition-colors cursor-pointer"
          title="Toggle Pipeline Bar (Alt + W)"
        >
          <span>{isWorkflowBarOpen ? 'Hide Guide' : 'Show Flow'}</span>
          {isWorkflowBarOpen ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
      </div>

      {isWorkflowBarOpen && (
        <div className="px-5 pb-2.5 pt-0.5 overflow-x-auto">
          <div className="flex items-center gap-2 min-w-max">
            {stages.map((stage, idx) => {
              const Icon = stage.icon;
              const isActive = stage.activePaths.some((p) => currentPath.startsWith(p));
              const isPast = stages.findIndex((s) => s.activePaths.some((p) => currentPath.startsWith(p))) > idx;

              return (
                <React.Fragment key={stage.id}>
                  <button
                    onClick={() => navigate(stage.path)}
                    className={`flex items-center gap-2.5 px-3 py-1.5 rounded-lg border text-left transition-all cursor-pointer ${
                      isActive
                        ? 'bg-solar-50 border-solar-400 text-navy-950 shadow-xs ring-1 ring-solar-400/50'
                        : isPast
                        ? 'bg-slate-50 border-slate-200 text-slate-700 hover:border-slate-300 hover:bg-slate-100/70'
                        : 'bg-white border-slate-200 text-slate-500 hover:border-slate-300 hover:text-slate-800'
                    }`}
                  >
                    <div
                      className={`h-6 w-6 rounded-md flex items-center justify-center text-[11px] font-bold shrink-0 transition-colors ${
                        isActive
                          ? 'bg-solar-500 text-navy-950 shadow-2xs'
                          : isPast
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-slate-100 text-slate-500'
                      }`}
                    >
                      <Icon className="h-3 w-3 shrink-0" />
                    </div>

                    <div className="flex flex-col min-w-0 pr-1">
                      <span className="text-xs font-bold leading-tight truncate">
                        {stage.label}
                      </span>
                      <span className="text-[10px] text-slate-400 font-medium leading-tight truncate">
                        {stage.sublabel}
                      </span>
                    </div>
                  </button>

                  {idx < stages.length - 1 && (
                    <ChevronRight className="h-3.5 w-3.5 text-slate-300 shrink-0" />
                  )}
                </React.Fragment>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
