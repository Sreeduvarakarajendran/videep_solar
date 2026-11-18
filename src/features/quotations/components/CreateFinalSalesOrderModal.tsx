import React, { useState } from 'react';
import {
  X,
  ShoppingBag,
  CheckCircle2,
  AlertTriangle,
  FileText,
  UserCheck,
  ClipboardCheck,
  Loader2,
  ShieldCheck,
} from 'lucide-react';
import { Quotation, Lead, SalesOrder } from '@/types';
import { quotationService } from '@/services/quotationService';
import { formatCurrencyINR } from '@/lib/utils';

interface CreateFinalSalesOrderModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation | null;
  lead?: Lead | null;
  currentUser: { uid: string; name: string; role?: string };
  onSuccess: (result: { quotation: Quotation; salesOrder: SalesOrder; lead?: Lead }) => void;
}

export const CreateFinalSalesOrderModal: React.FC<CreateFinalSalesOrderModalProps> = ({
  isOpen,
  onClose,
  quotation,
  lead,
  currentUser,
  onSuccess,
}) => {
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdResult, setCreatedResult] = useState<{
    quotation: Quotation;
    salesOrder: SalesOrder;
    lead?: Lead;
  } | null>(null);

  if (!isOpen || !quotation) return null;

  const isAuthorizedRole = currentUser.role === 'SALES' || currentUser.role === 'ADMIN' || currentUser.role === 'TELECALLING' || currentUser.role === 'MANAGER' || currentUser.role === 'EMPLOYEE' || !currentUser.role;
  const isCustomerApproved = quotation.customerAcceptanceStatus === 'CUSTOMER_APPROVED';
  const isCurrentVersion = quotation.isCurrentVersion !== false;
  const isSurveyCompleted = !lead || lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED' || lead.siteSurveyFormStatus === 'SUBMITTED';
  const existingSalesOrderId = createdResult?.salesOrder.id || quotation.salesOrderId || lead?.salesOrderId;
  const existingSalesOrderNumber = createdResult?.salesOrder.salesOrderNumber;

  const canCreate =
    isAuthorizedRole &&
    isCurrentVersion &&
    !existingSalesOrderId;

  const handleConfirm = async () => {
    if (!canCreate || submitting) return;
    setError(null);
    setSubmitting(true);
    try {
      const res = isCustomerApproved
        ? await quotationService.createFinalSalesOrder(quotation.id, currentUser)
        : await quotationService.acceptQuotationAndCreateSalesOrder(quotation.id, currentUser);
      setCreatedResult(res);
      onSuccess(res);
    } catch (err: any) {
      setError(err?.message || 'Failed to create Final Sales Order.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center">
              <ShoppingBag className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900">Convert to Sales Order</h3>
              <p className="text-[11px] text-slate-500 font-mono">
                {quotation.quotationNumber} • v{quotation.quotationVersion || quotation.version || 1}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-5 space-y-4 text-xs">
          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 flex items-start gap-2">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          {createdResult ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
              <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                <span>Final Sales Order Created: {createdResult.salesOrder.salesOrderNumber}</span>
              </div>
              <p className="text-slate-700 text-[11px]">
                Sales Order <strong className="font-mono">{createdResult.salesOrder.salesOrderNumber}</strong> is now confirmed and queued for Inventory stock check and Dispatch. Further duplicate creation is locked.
              </p>
            </div>
          ) : existingSalesOrderId ? (
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between">
              <div className="flex items-center gap-2 text-emerald-800 font-semibold">
                <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                <span>Final Sales Order Already Linked</span>
              </div>
              <span className="font-mono font-bold text-emerald-900">
                {existingSalesOrderNumber || existingSalesOrderId}
              </span>
            </div>
          ) : null}

          {/* Quotation & Customer Summary */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <div className="flex items-center justify-between border-b border-slate-200 pb-2">
              <span className="font-bold text-slate-900 flex items-center gap-1.5">
                <FileText className="h-3.5 w-3.5 text-amber-600" />
                <span>Quotation Summary</span>
              </span>
              <span className="font-mono font-bold text-slate-900">
                {formatCurrencyINR(quotation.grandTotal)}
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <span className="text-slate-500 block">Customer</span>
                <span className="font-semibold text-slate-900">{quotation.customerName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Phone</span>
                <span className="font-mono text-slate-800">{quotation.customerPhone || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Plant Capacity</span>
                <span className="font-semibold text-slate-900">{quotation.plantSize || '—'}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Valid Until</span>
                <span className="font-mono text-slate-800">{quotation.validUntil}</span>
              </div>
            </div>
          </div>

          {/* Customer Acceptance & Prerequisite Checklist */}
          <div className="p-3.5 rounded-xl bg-white border border-slate-200 space-y-2">
            <span className="font-bold text-slate-900 flex items-center gap-1.5 text-xs">
              <ShieldCheck className="h-4 w-4 text-blue-600" />
              <span>Pre-Creation Verification</span>
            </span>

            <div className="space-y-1.5 text-[11px]">
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Transaction Permission:</span>
                <span className={`font-bold ${isAuthorizedRole ? 'text-emerald-700' : 'text-rose-600'}`}>
                  {isAuthorizedRole ? `Authorized (${currentUser.role || 'Sales Lead'})` : `Blocked (${currentUser.role || 'UNKNOWN'})`}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Quotation Status:</span>
                <span className="font-bold text-emerald-700">
                  {quotation.status} (v{quotation.quotationVersion || quotation.version || 1})
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Customer Acceptance:</span>
                <span className={`font-bold ${isCustomerApproved ? 'text-emerald-700' : 'text-amber-600'}`}>
                  {isCustomerApproved ? 'ACCEPTED BY CUSTOMER' : 'Will be recorded on conversion'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600 flex items-center gap-1">
                  <ClipboardCheck className="h-3 w-3 text-slate-400" /> Site Survey Status:
                </span>
                <span className={`font-bold ${isSurveyCompleted ? 'text-emerald-700' : 'text-amber-600'}`}>
                  {lead ? (lead.siteSurveyFormStatus || 'NOT_STARTED') : 'VERIFIED'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-600">Admin Approval:</span>
                <span className="font-medium text-slate-600">
                  {quotation.adminApprovalStatus === 'APPROVED' ? 'Approved (Recorded)' : 'Not Mandatory for Conversion'}
                </span>
              </div>
            </div>

            {quotation.customerAcceptanceDetails && (
              <div className="mt-2 pt-2 border-t border-slate-100 text-[11px] space-y-1 bg-emerald-50/40 p-2.5 rounded-lg">
                <div className="flex items-center gap-1.5 font-semibold text-emerald-800">
                  <UserCheck className="h-3.5 w-3.5 text-emerald-600" />
                  <span>
                    Confirmed by {quotation.customerAcceptedByName || quotation.customerAcceptanceDetails.recordedByName}
                  </span>
                </div>
                {quotation.customerAcceptedAt && (
                  <div className="text-slate-500">
                    Date: {new Date(quotation.customerAcceptedAt).toLocaleString('en-IN')}
                  </div>
                )}
                {(quotation.customerAcceptanceDetails.evidenceNote || quotation.customerAcceptanceEvidence) && (
                  <div className="text-slate-700">
                    Evidence: {quotation.customerAcceptanceDetails.evidenceNote || quotation.customerAcceptanceEvidence}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs cursor-pointer"
          >
            {createdResult ? 'Done' : 'Cancel'}
          </button>
          {!createdResult && !existingSalesOrderId && (
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!canCreate || submitting}
              className="px-4 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 disabled:cursor-not-allowed text-white font-bold text-xs shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Converting to Sales Order...</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="h-3.5 w-3.5" />
                  <span>{isCustomerApproved ? 'Confirm & Convert to Sales Order' : 'Accept & Convert to Sales Order'}</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

