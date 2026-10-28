import React, { useState } from 'react';
import { 
  X, 
  Wrench, 
  AlertCircle, 
  Loader2, 
  CheckCircle2,
  UserCheck
} from 'lucide-react';
import { Lead, UserProfile } from '@/types';
import { crmService } from '@/services/crmService';

interface TechnicalTransferModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  teamMembers: UserProfile[];
  currentUser: { uid: string; name: string; role?: string };
  onSuccess: (updatedLead: Lead) => void;
}

export const TechnicalTransferModal: React.FC<TechnicalTransferModalProps> = ({
  isOpen,
  onClose,
  lead,
  teamMembers,
  currentUser,
  onSuccess,
}) => {
  const [selectedEngineerId, setSelectedEngineerId] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!isOpen || !lead) return null;

  // Filter technical team members, with fallback to all members if none explicitly tagged
  const technicalMembers = teamMembers.filter(
    (m) => m.role === 'TECHNICAL' || (m as any).roleId === 'TECHNICAL'
  );
  const availableMembers = technicalMembers.length > 0 ? technicalMembers : teamMembers;

  const isPhase2Completed = lead.salesOrderFormStatus === 'COMPLETED';

  const handleTransfer = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isPhase2Completed) {
      setErrorMessage('Cannot transfer: Sales Order Form (Phase 2) must be completed and validated first.');
      return;
    }
    if (!selectedEngineerId) {
      setErrorMessage('Please select a Technical Engineer.');
      return;
    }

    const engineer = teamMembers.find((m) => m.uid === selectedEngineerId);
    const engineerName = engineer?.name || engineer?.displayName || 'Technical Engineer';

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const updated = await crmService.transferLeadToTechnical(
        lead.id,
        selectedEngineerId,
        engineerName,
        reason.trim(),
        currentUser
      );
      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      console.error('Error transferring lead to technical:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to transfer lead.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in"
      role="dialog"
      aria-modal="true"
      aria-labelledby="transfer-modal-title"
    >
      <div className="relative w-full max-w-lg bg-card border border-border rounded-2xl shadow-2xl p-6 text-foreground overflow-hidden">
        
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-border">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <Wrench className="h-5 w-5" />
            </div>
            <div>
              <h3 id="transfer-modal-title" className="text-base font-bold text-foreground">
                Transfer to Technical Engineer
              </h3>
              <p className="text-xs text-muted-foreground">
                Hand over Lead {lead.leadNumber} for Phase 3 Site Survey Checklist
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 border border-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <X className="h-4 w-4" strokeWidth={2.5} />
          </button>
        </div>

        {/* Phase 2 Pre-Condition Check */}
        {!isPhase2Completed ? (
          <div className="my-4 p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-start gap-3">
            <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Transfer Blocked: Phase 2 Incomplete</p>
              <p className="text-muted-foreground">
                The Sales Order Form (Phase 2) must be validated and marked <strong>Completed</strong> before transferring the lead to a Technical Engineer.
              </p>
              <p className="text-muted-foreground">
                Current Phase 2 Status: <span className="font-bold text-foreground">{lead.salesOrderFormStatus || 'Not Started'}</span>
              </p>
            </div>
          </div>
        ) : (
          <div className="my-4 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 text-xs flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
            <span>
              Phase 2 Sales Order Form verified as <strong>Completed</strong>. Ready for technical hand-off.
            </span>
          </div>
        )}

        {errorMessage && (
          <div className="mb-4 p-3 rounded-xl bg-rose-500/15 border border-rose-500/30 text-rose-300 text-xs flex items-center gap-2">
            <AlertCircle className="h-4 w-4 text-rose-400 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form */}
        <form onSubmit={handleTransfer} className="space-y-4">
          
          {/* Summary Box */}
          <div className="p-3 bg-secondary/40 border border-border rounded-xl text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Customer:</span>
              <span className="font-semibold text-foreground">{lead.contactPerson || lead.name}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Sales Executive (Owner):</span>
              <span className="font-semibold text-foreground">{lead.salesExecutiveName || lead.assignedToName || 'Unassigned'}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Plant Proposed:</span>
              <span className="font-semibold text-solar-400">
                {lead.salesOrderForm?.solarPlantCapacity || `${lead.technicalConfig?.proposedCapacityKw || lead.capacityKw || 'N/A'} kW`}
              </span>
            </div>
          </div>

          {/* Technical Engineer Select */}
          <div>
            <label htmlFor="technicalEngineer" className="block text-xs font-semibold text-foreground mb-1">
              Select Technical Engineer <span className="text-rose-400">*</span>
            </label>
            <select
              id="technicalEngineer"
              value={selectedEngineerId}
              onChange={(e) => setSelectedEngineerId(e.target.value)}
              disabled={!isPhase2Completed || isSubmitting}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none cursor-pointer"
            >
              <option value="">-- Choose an Engineer --</option>
              {availableMembers.map((m) => (
                <option key={m.uid} value={m.uid}>
                  {m.name || m.displayName} ({m.role || 'Member'})
                </option>
              ))}
            </select>
          </div>

          {/* Transfer Reason / Notes */}
          <div>
            <label htmlFor="reason" className="block text-xs font-semibold text-foreground mb-1">
              Transfer Reason & Handover Notes
            </label>
            <textarea
              id="reason"
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              disabled={!isPhase2Completed || isSubmitting}
              placeholder="e.g. Sales order form completed. Customer requested site visit for roof measurement and EB transformer check..."
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none resize-none"
            />
          </div>

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-medium transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!isPhase2Completed || isSubmitting}
              className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-900/30 transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Transferring...</span>
                </>
              ) : (
                <>
                  <UserCheck className="h-4 w-4" />
                  <span>Confirm Transfer (Phase 3)</span>
                </>
              )}
            </button>
          </div>

        </form>

      </div>
    </div>
  );
};
