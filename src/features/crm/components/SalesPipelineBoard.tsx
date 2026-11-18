import React, { useMemo } from 'react';
import {
  UserPlus,
  FileText,
  Calculator,
  Clock,
  CheckCircle2,
  Wrench,
  ClipboardCheck,
  UserCheck,
  ShoppingBag,
  Trophy,
  MapPin,
  Zap,
} from 'lucide-react';
import { Lead, Quotation } from '@/types';
import { getCanonicalCustomerName } from '../utils/leadUtils';

export type PipelineStageKey =
  | 'SALES_ASSIGNMENT'
  | 'INITIAL_SO_FORM'
  | 'QUOTATION_DRAFT'
  | 'ADMIN_APPROVAL_PENDING'
  | 'ADMIN_APPROVED'
  | 'TECHNICAL_ASSIGNMENT'
  | 'SITE_SURVEY'
  | 'CUSTOMER_APPROVAL'
  | 'SALES_ORDER_PENDING'
  | 'SALES_ORDER_CREATED';

interface SalesPipelineBoardProps {
  leads: Lead[];
  quotations: Quotation[];
  onSelectLead: (lead: Lead) => void;
}

const PIPELINE_STAGES: Array<{
  key: PipelineStageKey;
  title: string;
  subtitle: string;
  headerBg: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { key: 'SALES_ASSIGNMENT', title: '1. Sales Assignment', subtitle: 'Assigned / Self-Handled', headerBg: 'bg-blue-600', icon: UserPlus },
  { key: 'INITIAL_SO_FORM', title: '2. Initial SO Form', subtitle: 'Customer & site specs', headerBg: 'bg-indigo-600', icon: FileText },
  { key: 'QUOTATION_DRAFT', title: '3. Quotation Draft', subtitle: 'CPQ & BOM preparation', headerBg: 'bg-sky-600', icon: Calculator },
  { key: 'ADMIN_APPROVAL_PENDING', title: '4. Admin Approval Pending', subtitle: 'Awaiting sign-off', headerBg: 'bg-amber-500', icon: Clock },
  { key: 'ADMIN_APPROVED', title: '5. Admin Approved', subtitle: 'Ready for tech transfer', headerBg: 'bg-emerald-600', icon: CheckCircle2 },
  { key: 'TECHNICAL_ASSIGNMENT', title: '6. Technical Assignment', subtitle: 'Engineer dispatched', headerBg: 'bg-purple-600', icon: Wrench },
  { key: 'SITE_SURVEY', title: '7. Site Survey', subtitle: 'Checklist & GPS verified', headerBg: 'bg-violet-600', icon: ClipboardCheck },
  { key: 'CUSTOMER_APPROVAL', title: '8. Customer Approval', subtitle: 'Shared & awaiting reply', headerBg: 'bg-cyan-600', icon: UserCheck },
  { key: 'SALES_ORDER_PENDING', title: '9. Sales Order Pending', subtitle: 'Telecalling to finalize', headerBg: 'bg-orange-600', icon: ShoppingBag },
  { key: 'SALES_ORDER_CREATED', title: '10. Sales Order Created', subtitle: 'Confirmed & linked', headerBg: 'bg-emerald-700', icon: Trophy },
];

export function resolvePipelineStage(lead: Lead, quote?: Quotation): PipelineStageKey {
  const hasFinalSo = Boolean(lead.salesOrderId || quote?.salesOrderId || lead.workflowStage === 'FINAL_SO_CREATED');
  if (hasFinalSo) return 'SALES_ORDER_CREATED';

  const isCustApproved =
    lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED' ||
    quote?.customerAcceptanceStatus === 'CUSTOMER_APPROVED';
  const surveyDone =
    lead.siteSurveyFormStatus === 'COMPLETED' ||
    lead.siteSurveyStatus === 'COMPLETED' ||
    lead.siteSurveyFormStatus === 'SUBMITTED';

  if (isCustApproved && surveyDone) return 'SALES_ORDER_PENDING';
  if (
    surveyDone &&
    (quote?.customerAcceptanceStatus === 'AWAITING_CUSTOMER_RESPONSE' ||
      quote?.customerAcceptanceStatus === 'CUSTOMER_REJECTED' ||
      quote?.customerAcceptanceStatus === 'REVISION_REQUESTED' ||
      lead.workflowStage === 'CUSTOMER_REVIEW' ||
      lead.workflowStage === 'REVISION_REQUESTED')
  ) {
    return 'CUSTOMER_APPROVAL';
  }
  if (surveyDone || lead.workflowStage === 'SURVEY_COMPLETED') return 'SITE_SURVEY';
  if (lead.technicalEngineerId || lead.assignedTechnicalId || lead.workflowStage === 'TECHNICAL_ASSIGNED') {
    return 'TECHNICAL_ASSIGNMENT';
  }
  if (
    quote?.adminApprovalStatus === 'APPROVED' ||
    quote?.status === 'APPROVED' ||
    lead.adminApprovalStatus === 'APPROVED' ||
    lead.workflowStage === 'ADMIN_APPROVED'
  ) {
    return 'ADMIN_APPROVED';
  }
  if (
    quote?.status === 'PENDING_ADMIN_APPROVAL' ||
    lead.workflowStage === 'PENDING_ADMIN_APPROVAL'
  ) {
    return 'ADMIN_APPROVAL_PENDING';
  }
  if (quote || lead.quotationId || lead.workflowStage === 'QUOTATION_PREPARED') {
    return 'QUOTATION_DRAFT';
  }
  if (
    lead.salesOrderFormStatus === 'COMPLETED' ||
    lead.salesOrderFormStatus === 'SUBMITTED' ||
    lead.workflowStage === 'INITIAL_SO_COMPLETED'
  ) {
    return 'INITIAL_SO_FORM';
  }
  return 'SALES_ASSIGNMENT';
}

export const SalesPipelineBoard: React.FC<SalesPipelineBoardProps> = ({
  leads,
  quotations,
  onSelectLead,
}) => {
  const quotesByLeadId = useMemo(() => {
    const map: Record<string, Quotation> = {};
    quotations.forEach(q => {
      if (!q.leadId) return;
      const prev = map[q.leadId];
      if (!prev || q.isCurrentVersion !== false || (q.quotationVersion || 1) > (prev.quotationVersion || 1)) {
        map[q.leadId] = q;
      }
    });
    return map;
  }, [quotations]);

  const grouped = useMemo(() => {
    const map: Record<PipelineStageKey, Lead[]> = {
      SALES_ASSIGNMENT: [],
      INITIAL_SO_FORM: [],
      QUOTATION_DRAFT: [],
      ADMIN_APPROVAL_PENDING: [],
      ADMIN_APPROVED: [],
      TECHNICAL_ASSIGNMENT: [],
      SITE_SURVEY: [],
      CUSTOMER_APPROVAL: [],
      SALES_ORDER_PENDING: [],
      SALES_ORDER_CREATED: [],
    };
    leads.forEach(lead => {
      const stage = resolvePipelineStage(lead, quotesByLeadId[lead.id]);
      map[stage].push(lead);
    });
    return map;
  }, [leads, quotesByLeadId]);

  return (
    <div className="space-y-3">
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex items-center justify-between text-xs">
        <span className="font-bold text-slate-800">
          End-to-End Solar Operations Progression ({leads.length} Leads)
        </span>
        <span className="text-[11px] text-slate-500">
          Click any lead card to open its unified Lead Detail workspace
        </span>
      </div>

      <div className="flex gap-3 overflow-x-auto pb-4 items-start">
        {PIPELINE_STAGES.map(col => {
          const items = grouped[col.key];
          const Icon = col.icon;
          return (
            <div
              key={col.key}
              className="w-[260px] shrink-0 rounded-xl border border-slate-200/90 bg-slate-50/70 overflow-hidden shadow-2xs flex flex-col max-h-[640px]"
            >
              <div className={`${col.headerBg} text-white px-3 py-2.5 flex items-center justify-between`}>
                <div className="flex items-center gap-2 min-w-0">
                  <Icon className="h-3.5 w-3.5 shrink-0" />
                  <div className="min-w-0">
                    <div className="text-[11px] font-bold truncate">{col.title}</div>
                    <div className="text-[10px] opacity-85 truncate">{col.subtitle}</div>
                  </div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-bold shrink-0">
                  {items.length}
                </span>
              </div>

              <div className="p-2 space-y-2 overflow-y-auto flex-1">
                {items.length === 0 ? (
                  <div className="p-4 text-center text-[11px] text-slate-400 italic bg-white/60 rounded-lg border border-dashed border-slate-200">
                    No leads in stage
                  </div>
                ) : (
                  items.map(lead => {
                    const quote = quotesByLeadId[lead.id];
                    return (
                      <button
                        key={lead.id}
                        type="button"
                        onClick={() => onSelectLead(lead)}
                        className="w-full text-left p-2.5 rounded-lg bg-white border border-slate-200 hover:border-amber-400 hover:shadow-xs transition-all cursor-pointer space-y-1.5"
                      >
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-mono font-bold text-[10px] text-amber-600">
                            {lead.leadNumber}
                          </span>
                          {quote?.quotationNumber && (
                            <span className="font-mono text-[10px] text-slate-500 bg-slate-100 px-1.5 py-0.2 rounded">
                              {quote.quotationNumber}
                            </span>
                          )}
                        </div>
                        <div className="font-bold text-xs text-slate-900 truncate">
                          {getCanonicalCustomerName(lead)}
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 truncate">
                          <Zap className="h-3 w-3 text-amber-500 shrink-0" />
                          <span>{lead.systemType || 'On-Grid'}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 flex items-center gap-1 truncate">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{lead.city}, {lead.state} • {lead.discomDetails?.discomName || 'DISCOM'}</span>
                        </div>
                        <div className="pt-1 border-t border-slate-100 flex items-center justify-between text-[10px]">
                          <span className="text-slate-500 truncate max-w-[140px]">
                            {lead.assignedToName || 'Unassigned'}
                          </span>
                          <span className="font-bold text-slate-800">
                            ₹{(lead.estimatedValue || 0).toLocaleString('en-IN')}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

