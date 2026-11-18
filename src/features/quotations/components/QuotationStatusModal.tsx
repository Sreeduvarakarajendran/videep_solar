import React, { useState } from 'react';
import {
  X,
  CheckCircle2,
  XCircle,
  Send,
  AlertTriangle,
  MessageSquare,
  FileEdit,
  ShieldCheck,
  Info,
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService } from '@/services/quotationService';
import { Quotation, Lead, CustomerAcceptanceStatus, SalesOrder } from '@/types';
import { formatCurrencyINR } from '@/lib/utils';

interface QuotationStatusModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation;
  lead?: Lead | null;
  onStatusUpdated: (updatedQuotation: Quotation, createdSalesOrder?: SalesOrder) => void;
}

type ModalAction =
  | { kind: 'ADMIN'; status: 'APPROVED' | 'CHANGES_REQUESTED' | 'REJECTED' | 'SENT' }
  | { kind: 'CUSTOMER'; decision: Exclude<CustomerAcceptanceStatus, 'AWAITING_CUSTOMER_RESPONSE'> };

export const QuotationStatusModal: React.FC<QuotationStatusModalProps> = ({
  isOpen,
  onClose,
  quotation,
  lead,
  onStatusUpdated,
}) => {
  const { user, profile } = useAuthStore();
  const userRole = profile?.role;
  const userId = profile?.uid || user?.uid || 'user_1';
  const userName = profile?.name || profile?.displayName || user?.displayName || 'User';

  const isAdminOrManager = userRole === 'ADMIN' || userRole === 'MANAGER';
  const isSelfHandlingTelecaller =
    userRole === 'TELECALLING' &&
    Boolean(lead?.telecallingDetails?.selfHandled && lead?.assignedTo === userId);
  const canRecordCustomer =
    (isAdminOrManager || userRole === 'SALES' || isSelfHandlingTelecaller) &&
    (quotation.adminApprovalStatus === 'APPROVED' || quotation.status === 'APPROVED' || quotation.status === 'SENT') &&
    quotation.isCurrentVersion !== false;

  const isSurveyCompleted =
    !lead ||
    lead.siteSurveyFormStatus === 'COMPLETED' ||
    lead.siteSurveyStatus === 'COMPLETED' ||
    lead.siteSurveyFormStatus === 'SUBMITTED';

  const [selectedAction, setSelectedAction] = useState<ModalAction | null>(
    isAdminOrManager && quotation.status === 'PENDING_ADMIN_APPROVAL'
      ? { kind: 'ADMIN', status: 'APPROVED' }
      : canRecordCustomer
        ? { kind: 'CUSTOMER', decision: 'CUSTOMER_APPROVED' }
        : null
  );
  const [confirmationMethod, setConfirmationMethod] = useState<'WRITTEN_PROPOSAL' | 'WHATSAPP_CONFIRMATION' | 'EMAIL' | 'IN_PERSON'>('WRITTEN_PROPOSAL');
  const [notes, setNotes] = useState<string>('');
  const [evidenceUrl, setEvidenceUrl] = useState<string>('');
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const requiresNotes =
    (selectedAction?.kind === 'ADMIN' &&
      (selectedAction.status === 'CHANGES_REQUESTED' || selectedAction.status === 'REJECTED')) ||
    (selectedAction?.kind === 'CUSTOMER' &&
      (selectedAction.decision === 'CUSTOMER_REJECTED' || selectedAction.decision === 'REVISION_REQUESTED'));

  const handleSubmit = async () => {
    if (!selectedAction) return;
    setError(null);

    if (requiresNotes && !notes.trim()) {
      setError('Please enter remarks or reason details before continuing.');
      return;
    }

    setLoading(true);
    try {
      const actor = { uid: userId, name: userName, role: userRole };
      if (selectedAction.kind === 'ADMIN') {
        const res = await quotationService.updateQuotationStatus(
          quotation.id,
          selectedAction.status,
          actor,
          notes.trim() || undefined
        );
        onStatusUpdated(res.quotation);
        onClose();
      } else {
        const fullEvidenceNote = selectedAction.decision === 'CUSTOMER_APPROVED'
          ? `[Method: ${confirmationMethod.replace('_', ' ')}] ${notes.trim() || 'Customer gave explicit confirmation'}`
          : undefined;
        const res = await quotationService.recordCustomerAcceptance(
          {
            quotationId: quotation.id,
            status: selectedAction.decision,
            evidenceNote: fullEvidenceNote,
            evidenceUrl: evidenceUrl.trim() || undefined,
            rejectionReason: selectedAction.decision === 'CUSTOMER_REJECTED' ? notes.trim() : undefined,
            revisionNotes: selectedAction.decision === 'REVISION_REQUESTED' ? notes.trim() : undefined,
          },
          actor
        );
        onStatusUpdated(res.quotation);
        onClose();
      }
    } catch (err: any) {
      setError(err?.message || 'Failed to update quotation.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden text-slate-800">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 bg-slate-50">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Quotation Review & Customer Response
            </h2>
            <p className="text-[11px] text-slate-500 font-mono">
              {quotation.quotationNumber} (v{quotation.quotationVersion || quotation.version || 1}) • {quotation.customerName}
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-rose-700 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {/* Current Status Snapshot */}
          <div className="grid grid-cols-2 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200">
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                Admin Approval
              </span>
              <span className="font-bold text-slate-900">
                {quotation.adminApprovalStatus || quotation.status}
              </span>
            </div>
            <div>
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                Customer Response
              </span>
              <span className="font-bold text-slate-900">
                {quotation.customerAcceptanceStatus || 'AWAITING_CUSTOMER_RESPONSE'}
              </span>
            </div>
          </div>

          {/* Section 1: Admin Approval Actions (Admin / Manager ONLY) */}
          {isAdminOrManager && !quotation.salesOrderId && (
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <ShieldCheck className="h-3.5 w-3.5 text-amber-600" />
                <span>Admin Approval Decision</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedAction({ kind: 'ADMIN', status: 'APPROVED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    selectedAction?.kind === 'ADMIN' && selectedAction.status === 'APPROVED'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Approve Quotation</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAction({ kind: 'ADMIN', status: 'CHANGES_REQUESTED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    selectedAction?.kind === 'ADMIN' && selectedAction.status === 'CHANGES_REQUESTED'
                      ? 'border-amber-500 bg-amber-50 text-amber-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <FileEdit className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Request Changes</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAction({ kind: 'ADMIN', status: 'REJECTED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    selectedAction?.kind === 'ADMIN' && selectedAction.status === 'REJECTED'
                      ? 'border-rose-500 bg-rose-50 text-rose-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>Admin Reject</span>
                </button>

                {quotation.adminApprovalStatus === 'APPROVED' && (
                  <button
                    type="button"
                    onClick={() => setSelectedAction({ kind: 'ADMIN', status: 'SENT' })}
                    className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                      selectedAction?.kind === 'ADMIN' && selectedAction.status === 'SENT'
                        ? 'border-blue-500 bg-blue-50 text-blue-800 font-bold'
                        : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <Send className="h-4 w-4 text-blue-600 shrink-0" />
                    <span>Mark Shared</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Section 2: Customer Acceptance Actions (Admin / Manager / Sales / Self-Handling Telecaller after Admin Approval) */}
          {canRecordCustomer && !quotation.salesOrderId && (
            <div className="space-y-2 pt-2 border-t border-slate-100">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                  <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                  <span>Record Customer Decision</span>
                </div>
                <span className="text-[10px] text-slate-400">Separate from Final SO</span>
              </div>

              {!isSurveyCompleted && (
                <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-2">
                  <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                  <span>Site Survey must be completed before marking Customer Approved.</span>
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={!isSurveyCompleted}
                  onClick={() => setSelectedAction({ kind: 'CUSTOMER', decision: 'CUSTOMER_APPROVED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all disabled:opacity-45 disabled:cursor-not-allowed cursor-pointer ${
                    selectedAction?.kind === 'CUSTOMER' && selectedAction.decision === 'CUSTOMER_APPROVED'
                      ? 'border-emerald-500 bg-emerald-50 text-emerald-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  <span>Customer Approved</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAction({ kind: 'CUSTOMER', decision: 'REVISION_REQUESTED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    selectedAction?.kind === 'CUSTOMER' && selectedAction.decision === 'REVISION_REQUESTED'
                      ? 'border-amber-500 bg-amber-50 text-amber-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <FileEdit className="h-4 w-4 text-amber-600 shrink-0" />
                  <span>Needs Revision</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSelectedAction({ kind: 'CUSTOMER', decision: 'CUSTOMER_REJECTED' })}
                  className={`p-2.5 rounded-lg border text-left flex items-center gap-2 transition-all cursor-pointer ${
                    selectedAction?.kind === 'CUSTOMER' && selectedAction.decision === 'CUSTOMER_REJECTED'
                      ? 'border-rose-500 bg-rose-50 text-rose-800 font-bold'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <XCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  <span>Customer Rejected</span>
                </button>
              </div>
            </div>
          )}

          {/* Read-only notice when no actions are permitted for this user/state */}
          {!isAdminOrManager && !canRecordCustomer && (
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-[11px] flex items-start gap-2">
              <Info className="h-4 w-4 text-slate-400 shrink-0 mt-0.5" />
              <span>
                {quotation.adminApprovalStatus !== 'APPROVED'
                  ? 'Awaiting Admin Approval before customer response can be recorded.'
                  : 'No quotation status actions are available for your current role.'}
              </span>
            </div>
          )}

          {selectedAction?.kind === 'CUSTOMER' && selectedAction.decision === 'CUSTOMER_APPROVED' && (
            <div className="space-y-2">
              <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-blue-800 text-[11px] flex items-start gap-2">
                <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                <span>
                  Sales Person records customer acceptance on behalf of customer after obtaining explicit confirmation.
                  Authorizes Final Sales Order creation for <strong>{formatCurrencyINR(quotation.grandTotal)}</strong>.
                </span>
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700 mb-1">
                  Confirmation Method *
                </label>
                <select
                  value={confirmationMethod}
                  onChange={(e) => setConfirmationMethod(e.target.value as any)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
                >
                  <option value="WRITTEN_PROPOSAL">Signed / Written Proposal Copy</option>
                  <option value="WHATSAPP_CONFIRMATION">WhatsApp Explicit Written Confirmation</option>
                  <option value="EMAIL">Customer Email Confirmation</option>
                  <option value="IN_PERSON">In-Person Meeting & Verbal Agreement</option>
                </select>
              </div>
            </div>
          )}

          {selectedAction && (
            <div className="space-y-2">
              <label className="block text-[11px] font-semibold text-slate-700">
                {requiresNotes ? 'Remarks / Reason *' : 'Approval Notes / Evidence (Optional)'}
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder={
                  selectedAction.kind === 'CUSTOMER' && selectedAction.decision === 'CUSTOMER_APPROVED'
                    ? 'e.g. Customer signed proposal on WhatsApp / Email confirmation'
                    : 'Enter review remarks or customer feedback...'
                }
                className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
              />
              {selectedAction.kind === 'CUSTOMER' && selectedAction.decision === 'CUSTOMER_APPROVED' && (
                <input
                  type="text"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="Optional evidence URL (signed PDF / WhatsApp screenshot link)"
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-800 focus:ring-1 focus:ring-amber-500 outline-none"
                />
              )}
            </div>
          )}

          {quotation.salesOrderId && (
            <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-between text-emerald-800">
              <span className="font-semibold">Linked Final Sales Order:</span>
              <span className="font-mono font-bold">{quotation.salesOrderId}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-slate-200 bg-slate-50">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
          >
            Cancel
          </button>
          {selectedAction && (
            <button
              type="button"
              onClick={handleSubmit}
              disabled={loading}
              className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? 'Saving...' : 'Confirm & Save'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
