import React, { useState } from 'react';
import { 
  X, 
  CheckCircle2, 
  CalendarClock, 
  AlertTriangle, 
  MessageSquare, 
  Loader2, 
  AlertCircle 
} from 'lucide-react';
import { FollowUp } from '@/types';
import { crmService } from '@/services/crmService';

export type FollowUpActionType = 'COMPLETE' | 'RESCHEDULE' | 'MARK_MISSED' | 'ADD_REMARKS';

interface FollowUpActionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  followUp: FollowUp;
  actionType: FollowUpActionType;
  currentUser: { uid: string; name: string };
}

export const FollowUpActionModal: React.FC<FollowUpActionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  followUp,
  actionType,
  currentUser,
}) => {
  const [outcome, setOutcome] = useState('');
  const [newDate, setNewDate] = useState(
    new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString().slice(0, 16)
  );
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      if (actionType === 'COMPLETE') {
        if (!outcome.trim()) {
          setErrorMsg('Please specify the follow-up outcome or meeting summary.');
          setIsSubmitting(false);
          return;
        }
        await crmService.updateFollowUpStatus(
          followUp.id, 
          'COMPLETED', 
          currentUser, 
          outcome.trim(), 
          remarks.trim() || undefined
        );
      } else if (actionType === 'RESCHEDULE') {
        if (!newDate) {
          setErrorMsg('Please specify the new scheduled date.');
          setIsSubmitting(false);
          return;
        }
        await crmService.rescheduleFollowUp(
          followUp.id,
          new Date(newDate).toISOString(),
          remarks.trim() || 'Client requested reschedule',
          currentUser
        );
      } else if (actionType === 'MARK_MISSED') {
        await crmService.updateFollowUpStatus(
          followUp.id,
          'MISSED',
          currentUser,
          'Missed scheduled window',
          remarks.trim() || undefined
        );
      } else if (actionType === 'ADD_REMARKS') {
        if (!remarks.trim()) {
          setErrorMsg('Please enter your remarks.');
          setIsSubmitting(false);
          return;
        }
        await crmService.updateFollowUpStatus(
          followUp.id,
          followUp.status,
          currentUser,
          undefined,
          remarks.trim()
        );
      }

      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Error updating follow-up:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Action failed.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getActionTitle = () => {
    switch (actionType) {
      case 'COMPLETE':
        return 'Complete Follow-up';
      case 'RESCHEDULE':
        return 'Reschedule Follow-up';
      case 'MARK_MISSED':
        return 'Mark Follow-up as Missed';
      case 'ADD_REMARKS':
        return 'Add Remarks to Follow-up';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-md w-full overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-navy-900 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            {actionType === 'COMPLETE' && <CheckCircle2 className="h-5 w-5 text-emerald-400" />}
            {actionType === 'RESCHEDULE' && <CalendarClock className="h-5 w-5 text-purple-400" />}
            {actionType === 'MARK_MISSED' && <AlertTriangle className="h-5 w-5 text-amber-400" />}
            {actionType === 'ADD_REMARKS' && <MessageSquare className="h-5 w-5 text-sky-400" />}
            <div>
              <h3 className="text-sm font-bold text-foreground">{getActionTitle()}</h3>
              <p className="text-[11px] text-muted-foreground">{followUp.leadName || 'Lead'}: {followUp.type}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary/60 transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Content */}
        <form onSubmit={handleSubmit} className="p-5 space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {actionType === 'COMPLETE' && (
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Outcome Summary *
              </label>
              <textarea
                required
                rows={3}
                value={outcome}
                onChange={(e) => setOutcome(e.target.value)}
                placeholder="e.g. Conducted site survey. Roof area 450 sqft available. Client requested commercial quotation."
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
              />
            </div>
          )}

          {actionType === 'RESCHEDULE' && (
            <div>
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                New Date & Time *
              </label>
              <input
                type="datetime-local"
                required
                value={newDate}
                onChange={(e) => setNewDate(e.target.value)}
                className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
              />
            </div>
          )}

          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              {actionType === 'ADD_REMARKS' ? 'Remarks *' : 'Additional Remarks / Notes'}
            </label>
            <textarea
              rows={2}
              required={actionType === 'ADD_REMARKS'}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add details..."
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
            />
          </div>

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
              className="flex items-center gap-1.5 px-4 py-1.5 rounded-md bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md shadow-solar-500/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Processing...</span>
                </>
              ) : (
                <span>Confirm Action</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
