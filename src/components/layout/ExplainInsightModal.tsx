import React from 'react';
import { X, HelpCircle, ArrowRight, Info } from 'lucide-react';
import { Link } from 'react-router-dom';

export interface InsightDetail {
  id: string;
  title: string;
  category: 'RISK' | 'OPPORTUNITY' | 'PERFORMANCE' | 'TELEMETRY' | 'SUPPLY_CHAIN' | 'GOVERNANCE';
  severity: 'HIGH' | 'MEDIUM' | 'LOW';
  formula: string;
  underlyingRecordsSummary: string;
  recommendedAction: string;
  targetRoute: string;
  targetLabel: string;
}

interface ExplainInsightModalProps {
  isOpen: boolean;
  onClose: () => void;
  insight: InsightDetail | null;
}

export const ExplainInsightModal: React.FC<ExplainInsightModalProps> = ({
  isOpen,
  onClose,
  insight,
}) => {
  if (!isOpen || !insight) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-lg w-full overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="p-1 rounded bg-amber-500/10 text-amber-600">
              <HelpCircle className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-xs font-bold text-slate-900">Insight Explanation & Data Origin</h3>
              <p className="text-[10px] text-slate-500">Deterministic calculation logic & qualifying criteria</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-0.5">
              Metric / Alert
            </span>
            <p className="text-sm font-bold text-slate-900">{insight.title}</p>
          </div>

          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1.5">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider flex items-center gap-1">
              <Info className="h-3 w-3 text-amber-500" />
              Calculation Formula
            </span>
            <p className="font-mono text-[11px] text-slate-700 bg-white p-2 rounded border border-slate-200">
              {insight.formula}
            </p>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Qualifying Dataset & Filter Rules
            </span>
            <p className="text-slate-600 leading-relaxed bg-slate-50 p-2.5 rounded-lg border border-slate-200/80">
              {insight.underlyingRecordsSummary}
            </p>
          </div>

          <div>
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              Recommended Solar Operational Next Step
            </span>
            <p className="text-slate-700 font-medium">
              {insight.recommendedAction}
            </p>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-3 py-1.5 rounded-md border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-white transition-colors cursor-pointer"
          >
            Close
          </button>

          <Link
            to={insight.targetRoute}
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs transition-colors cursor-pointer"
          >
            <span>{insight.targetLabel}</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
};
