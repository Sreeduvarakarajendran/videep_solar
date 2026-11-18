import React, { useState } from 'react';
import { 
  X, 
  Trophy, 
  AlertCircle, 
  CheckCircle, 
  Loader2, 
  XCircle,
  Sparkles,
  ArrowRight
} from 'lucide-react';
import { Lead, LeadStatus } from '@/types';
import { crmService } from '@/services/crmService';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface StatusTransitionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedLead: Lead) => void;
  lead: Lead;
  targetStatus: LeadStatus;
  currentUser: { uid: string; name: string };
}

const LOST_REASONS = [
  'Price / Budget too high',
  'Competitor offered cheaper proposal',
  'Customer cancelled rooftop solar plan',
  'DISCOM / Grid connectivity refused',
  'Rooftop structure unsuitable / insufficient shadow-free area',
  'Customer unresponsive / unreachable',
  'Other',
];

export const StatusTransitionModal: React.FC<StatusTransitionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  lead,
  targetStatus,
  currentUser,
}) => {
  const [lostReasonChoice, setLostReasonChoice] = useState(LOST_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const isWon = targetStatus === 'WON';
  const isLost = targetStatus === 'LOST';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      let finalReason: string | undefined = undefined;
      if (isLost) {
        finalReason = lostReasonChoice === 'Other' 
          ? (customReason.trim() || 'No reason provided')
          : (customReason.trim() ? `${lostReasonChoice}: ${customReason.trim()}` : lostReasonChoice);
      }

      const result = await crmService.updateLeadStatus(
        lead.id, 
        targetStatus, 
        currentUser, 
        finalReason
      );

      onSuccess(result.lead);
      onClose();
    } catch (err: unknown) {
      console.error('Error changing lead status:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to update status.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className={`px-5 py-4 border-b ${
          isWon 
            ? 'bg-amber-950/40 border-amber-500/30' 
            : isLost 
            ? 'bg-red-950/30 border-red-500/30' 
            : 'bg-navy-900 border-border'
        } flex items-center justify-between`}>
          <div className="flex items-center gap-2.5">
            {isWon && (
              <div className="p-2 rounded-lg bg-solar-500/20 text-solar-400">
                <Trophy className="h-5 w-5" />
              </div>
            )}
            {isLost && (
              <div className="p-2 rounded-lg bg-destructive/20 text-destructive">
                <XCircle className="h-5 w-5" />
              </div>
            )}
            {!isWon && !isLost && (
              <div className="p-2 rounded-lg bg-blue-500/20 text-blue-400">
                <CheckCircle className="h-5 w-5" />
              </div>
            )}
            <div>
              <h3 className="text-sm font-bold text-foreground">
                {isWon ? 'Mark Lead as WON! 🏆' : isLost ? 'Mark Lead as LOST' : `Change Status to ${targetStatus}`}
              </h3>
              <p className="text-[11px] text-muted-foreground">Lead: {lead.leadNumber} ({getCanonicalCustomerName(lead)})</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary/60 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Won Workflow Info */}
          {isWon && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-solar-500/10 border border-solar-500/20 text-xs text-slate-200 space-y-2">
                <div className="flex items-center gap-1.5 font-bold text-solar-400">
                  <Sparkles className="h-4 w-4" />
                  <span>Automatic Lifecycle Transition</span>
                </div>
                <p className="text-[11px] text-slate-300">
                  Marking this lead as <strong>WON</strong> will automatically execute:
                </p>
                <div className="pl-2 space-y-1 text-[11px] text-slate-300">
                  <div className="flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 text-solar-400" />
                    <span>Create official <strong>Customer Profile</strong> with billing & shipping addresses.</span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    <ArrowRight className="h-3 w-3 text-solar-400" />
                    <span>Create <strong>Opportunity record</strong> (Value: ₹{lead.estimatedValue?.toLocaleString('en-IN')}) with 80% initial win probability.</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Lost Workflow Reason */}
          {isLost && (
            <div className="space-y-3">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Reason for Loss *
                </label>
                <select
                  value={lostReasonChoice}
                  onChange={(e) => setLostReasonChoice(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {LOST_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Detailed Notes / Remarks
                </label>
                <textarea
                  rows={2}
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Additional context about why the deal was lost..."
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>
            </div>
          )}

          {/* Standard Status Change Confirm */}
          {!isWon && !isLost && (
            <p className="text-xs text-slate-300">
              Are you sure you want to transition this lead from{' '}
              <span className="font-semibold text-solar-400">{lead.status}</span> to{' '}
              <span className="font-semibold text-emerald-400">{targetStatus}</span>?
            </p>
          )}

          {/* Buttons */}
          <div className="pt-3 border-t border-border flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-3.5 py-1.5 rounded-md bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className={`flex items-center gap-1.5 px-4 py-1.5 rounded-md font-bold text-xs shadow-md transition-all disabled:opacity-50 ${
                isWon
                  ? 'bg-solar-500 hover:bg-solar-400 text-navy-950 shadow-solar-500/20'
                  : isLost
                  ? 'bg-destructive hover:bg-destructive/90 text-white'
                  : 'bg-primary hover:bg-primary/90 text-primary-foreground'
              }`}
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Updating...</span>
                </>
              ) : (
                <span>Confirm Transition</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
