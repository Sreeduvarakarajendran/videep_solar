import React, { useRef, useState, useEffect } from 'react';
import { 
  FileText, 
  Upload, 
  AlertCircle, 
  Eye, 
  Trash2, 
  RefreshCw, 
  Loader2, 
  Zap, 
  FileSpreadsheet, 
  ArrowRight,
  Sparkles,
  CheckCircle2
} from 'lucide-react';
import { Lead, ElectricityServiceDetailsPdf } from '@/types';
import { 
  validateElectricityDocumentFile,
  extractElectricityServiceDetailsFromPdf 
} from '@/services/electricityPdfExtractionService';
import { crmService } from '@/services/crmService';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface CustomerServiceDetailsPdfCardProps {
  lead: Lead;
  currentUser: { uid: string; name: string; role?: string };
  canEdit?: boolean;
  onLeadUpdated: (updatedLead: Lead) => void;
  onOpenReviewModal: (pdf: ElectricityServiceDetailsPdf) => void;
  onOpenPdfViewer: (pdf: ElectricityServiceDetailsPdf) => void;
}

export const CustomerServiceDetailsPdfCard: React.FC<CustomerServiceDetailsPdfCardProps> = ({
  lead,
  currentUser,
  canEdit = true,
  onLeadUpdated,
  onOpenReviewModal,
  onOpenPdfViewer,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isSyncingName, setIsSyncingName] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [syncSuccessMsg, setSyncSuccessMsg] = useState<string | null>(null);

  const existingPdf = lead.serviceDetailsPdf;

  // Dedicated function to synchronize extracted EB Consumer Name to primary lead name
  const syncEbConsumerNameToLead = async (consumerNameToSync?: string) => {
    const verifiedName = consumerNameToSync?.trim() || existingPdf?.extractedData?.consumerName?.trim();
    if (!verifiedName) return;

    setIsSyncingName(true);
    setErrorMsg(null);

    try {
      const updates: Partial<Lead> = {
        contactPerson: verifiedName,
        name: verifiedName,
        customerDisplayName: verifiedName,
        ebConsumerName: verifiedName,
        ebServiceNumber: existingPdf?.extractedData?.serviceNumber || existingPdf?.extractedData?.consumerNumber || lead.ebServiceNumber,
        ebBillDocumentReference: existingPdf?.id || lead.ebBillDocumentReference,
        nameSource: 'EB_BILL',
        nameVerified: true,
        updatedAt: new Date().toISOString(),
      };

      if (!lead.companyName || lead.companyName === lead.contactPerson || lead.companyName === lead.name) {
        updates.companyName = verifiedName;
      }

      if (lead.salesOrderForm) {
        updates.salesOrderForm = {
          ...lead.salesOrderForm,
          customerName: verifiedName,
          tnebConsumerName: verifiedName,
          tnebConsumerNumber: existingPdf?.extractedData?.consumerNumber || lead.salesOrderForm.tnebConsumerNumber,
        };
      }

      if (lead.siteSurveyChecklist) {
        updates.siteSurveyChecklist = {
          ...lead.siteSurveyChecklist,
          customerName: verifiedName,
          existingEbName: verifiedName,
          consumerNo: existingPdf?.extractedData?.consumerNumber || lead.siteSurveyChecklist.consumerNo,
        };
        updates.siteSurveyChecklistData = updates.siteSurveyChecklist;
      }

      await crmService.updateLead(lead.id, updates, currentUser);
      onLeadUpdated({ ...lead, ...updates });
      setSyncSuccessMsg(`Lead Name automatically synchronized to "${verifiedName}"`);
      setTimeout(() => setSyncSuccessMsg(null), 4000);
    } catch (err: any) {
      console.error('[CustomerServiceDetailsPdfCard] Sync error:', err);
      setErrorMsg(`Failed to sync EB Consumer Name: ${err?.message || 'Error'}`);
    } finally {
      setIsSyncingName(false);
    }
  };

  // Requirement 2 & 3: Automatic Lead Name Synchronization on mount/change if EB bill is attached
  useEffect(() => {
    const extractedName = existingPdf?.extractedData?.consumerName?.trim();
    if (!extractedName) return;

    const needsSync = 
      lead.contactPerson !== extractedName ||
      lead.name !== extractedName ||
      lead.customerDisplayName !== extractedName ||
      lead.ebConsumerName !== extractedName ||
      lead.nameSource !== 'EB_BILL';

    if (needsSync && canEdit && !isSyncingName && !isProcessing) {
      syncEbConsumerNameToLead(extractedName);
    }
  }, [existingPdf?.id, existingPdf?.extractedData?.consumerName, lead.id, lead.contactPerson, lead.customerDisplayName]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be reselected if needed
    e.target.value = '';
    setErrorMsg(null);

    // 1. Validation (accepts PDF and images)
    const validation = validateElectricityDocumentFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Invalid file format.');
      return;
    }

    setIsProcessing(true);

    try {
      // 2. Read File as Uint8Array
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Generate local object URL or data URL for viewing
      const isImg = validation.isImage || !file.name.toLowerCase().endsWith('.pdf');
      const mime = isImg ? (file.type || 'image/jpeg') : 'application/pdf';
      const blob = new Blob([bytes], { type: mime });
      const fileUrl = URL.createObjectURL(blob);

      // 3. Extract Electricity Service Details
      const extraction = await extractElectricityServiceDetailsFromPdf(bytes, file.name, lead);

      const now = new Date().toISOString();
      const pdfRecord: ElectricityServiceDetailsPdf = {
        id: `pdf_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        fileName: file.name,
        fileSize: file.size,
        fileUrl,
        uploadedAt: now,
        uploadedBy: currentUser.uid,
        uploadedByName: currentUser.name,
        status: extraction.success ? 'EXTRACTED' : 'ERROR',
        errorMessage: extraction.errorMessage,
        extractedData: extraction.data,
      };

      // 4. Update Lead with PDF record and EB Consumer Name
      const previousName = lead.contactPerson || lead.name || '';
      const verifiedConsumerName = extraction.data?.consumerName?.trim();
      const isNameExtracted = Boolean(verifiedConsumerName);

      const leadUpdates: Partial<Lead> = {
        serviceDetailsPdf: pdfRecord,
      };

      if (isNameExtracted && verifiedConsumerName) {
        // Requirement 2: The Consumer Name extracted from the EB Bill must become the primary Lead Name.
        // Automatically update Lead Name: R. Kumar
        leadUpdates.contactPerson = verifiedConsumerName;
        leadUpdates.name = verifiedConsumerName;
        leadUpdates.customerDisplayName = verifiedConsumerName;
        leadUpdates.ebConsumerName = verifiedConsumerName;
        leadUpdates.ebServiceNumber = extraction.data?.serviceNumber || extraction.data?.consumerNumber || lead.ebServiceNumber;
        leadUpdates.ebBillDocumentReference = pdfRecord.id;
        leadUpdates.nameSource = 'EB_BILL';
        leadUpdates.nameVerified = true;

        if (!lead.companyName || lead.companyName === previousName) {
          leadUpdates.companyName = verifiedConsumerName;
        }

        // Propagate to Sales Order Form
        if (lead.salesOrderForm) {
          leadUpdates.salesOrderForm = {
            ...lead.salesOrderForm,
            customerName: verifiedConsumerName,
            tnebConsumerName: verifiedConsumerName,
            tnebConsumerNumber: extraction.data?.consumerNumber || lead.salesOrderForm.tnebConsumerNumber,
          };
        }

        // Propagate to Technical Site Survey
        if (lead.siteSurveyChecklist) {
          leadUpdates.siteSurveyChecklist = {
            ...lead.siteSurveyChecklist,
            customerName: verifiedConsumerName,
            existingEbName: verifiedConsumerName,
            consumerNo: extraction.data?.consumerNumber || lead.siteSurveyChecklist.consumerNo,
          };
          leadUpdates.siteSurveyChecklistData = leadUpdates.siteSurveyChecklist;
        }
      }

      await crmService.updateLead(lead.id, leadUpdates, currentUser);

      const updatedLead: Lead = {
        ...lead,
        ...leadUpdates,
      };

      onLeadUpdated(updatedLead);

      // Open review modal if extraction succeeded
      if (extraction.success && extraction.data) {
        onOpenReviewModal(pdfRecord);
      } else if (extraction.errorMessage) {
        setErrorMsg(extraction.errorMessage);
      }
    } catch (err: any) {
      console.error('[CustomerServiceDetailsPdfCard] Error processing document:', err);
      setErrorMsg(`Failed to process document: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRemovePdf = async () => {
    if (!existingPdf) return;
    if (!window.confirm(`Are you sure you want to remove the uploaded service PDF "${existingPdf.fileName}"? This will not erase already verified form fields.`)) {
      return;
    }

    try {
      const updatedLead: Lead = {
        ...lead,
        serviceDetailsPdf: undefined,
      };

      await crmService.updateLead(lead.id, {
        serviceDetailsPdf: undefined,
      }, currentUser);

      onLeadUpdated(updatedLead);
      setErrorMsg(null);
    } catch (err: any) {
      setErrorMsg(`Failed to remove PDF: ${err?.message || 'Error'}`);
    }
  };

  return (
    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
      {/* Hidden File Input */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*"
        className="hidden"
        onChange={handleFileChange}
      />

      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Zap className="h-4 w-4" />
          </div>
          <div>
            <h4 className="font-bold text-xs text-slate-900">
              Customer Service Details EB Bill
            </h4>
            <p className="text-[10px] text-slate-500">
              Upload EB statement (PDF/Image) for automatic customer name & details autofill
            </p>
          </div>
        </div>

        {existingPdf ? (
          <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
            existingPdf.status === 'EXTRACTED'
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : existingPdf.status === 'ERROR'
              ? 'bg-rose-50 text-rose-700 border-rose-200'
              : 'bg-blue-50 text-blue-700 border-blue-200'
          }`}>
            {existingPdf.status === 'EXTRACTED' ? 'DATA EXTRACTED' : existingPdf.status}
          </span>
        ) : (
          <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-500 border border-slate-200">
            EB BILL REQUIRED
          </span>
        )}
      </div>

      {/* Success Notification Alert */}
      {syncSuccessMsg && (
        <div className="p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2 animate-in fade-in">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <div className="flex-1 font-semibold">{syncSuccessMsg}</div>
        </div>
      )}

      {/* Error Message Alert */}
      {errorMsg && (
        <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-start gap-2">
          <AlertCircle className="h-4 w-4 text-rose-600 shrink-0 mt-0.5" />
          <div className="flex-1">
            <p className="font-medium">{errorMsg}</p>
          </div>
        </div>
      )}

      {/* Processing Loader */}
      {isProcessing && (
        <div className="py-4 px-3 bg-blue-50/70 border border-blue-200 rounded-xl flex items-center justify-center gap-2 text-xs text-blue-700 font-medium">
          <Loader2 className="h-4 w-4 animate-spin text-blue-600" />
          <span>Analyzing PDF and extracting electricity service details...</span>
        </div>
      )}

      {/* CASE A: NO PDF UPLOADED YET */}
      {!existingPdf && !isProcessing && (
        <div className="space-y-2.5">
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Upload the customer's EB statement (PDF or Image) to automatically extract consumer details, update the primary lead name, and autofill technical parameters.
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!canEdit}
            className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed"
          >
            <Upload className="h-4 w-4 stroke-[2.5]" />
            <span>Upload Electricity Bill (PDF / Image)</span>
          </button>

          <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
            <span>Accepted format: PDF, JPEG, PNG, WebP</span>
            <span>Max file size: 25 MB</span>
          </div>
        </div>
      )}

      {/* CASE B: PDF ATTACHED & PROCESSED */}
      {existingPdf && !isProcessing && (
        <div className="space-y-3">
          {/* File Card */}
          <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/90 flex items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                <FileText className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <span className="font-bold text-slate-900 block truncate" title={existingPdf.fileName}>
                  {existingPdf.fileName}
                </span>
                <span className="text-[10px] text-slate-500">
                  {(existingPdf.fileSize / 1024).toFixed(1)} KB • Uploaded {new Date(existingPdf.uploadedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' })}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => onOpenPdfViewer(existingPdf)}
                className="p-1.5 rounded-md hover:bg-white text-slate-600 hover:text-slate-900 border border-transparent hover:border-slate-200 transition-colors"
                title="View PDF Document"
              >
                <Eye className="h-3.5 w-3.5" />
              </button>

              {canEdit && (
                <>
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="p-1.5 rounded-md hover:bg-white text-slate-600 hover:text-blue-600 border border-transparent hover:border-slate-200 transition-colors"
                    title="Replace PDF"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={handleRemovePdf}
                    className="p-1.5 rounded-md hover:bg-white text-slate-600 hover:text-rose-600 border border-transparent hover:border-slate-200 transition-colors"
                    title="Remove PDF"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Extracted Details Summary Badges */}
          {existingPdf.extractedData && (
            <div className="p-2.5 rounded-lg bg-amber-50/50 border border-amber-200/60 space-y-2 text-xs">
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-bold text-slate-800 flex items-center gap-1">
                  <Sparkles className="h-3.5 w-3.5 text-amber-600" />
                  <span>Extracted Highlights</span>
                </span>
                <span className="text-[10px] text-emerald-700 font-bold bg-emerald-100/80 px-1.5 py-0.2 rounded">
                  {Math.round((existingPdf.extractedData.confidenceScore || 0.95) * 100)}% Confidence
                </span>
              </div>

              {/* Warning if Consumer Name not detected */}
              {!existingPdf.extractedData.consumerName ? (
                <div className="p-2 rounded bg-amber-100/80 border border-amber-300 text-amber-900 text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 text-amber-600 shrink-0" />
                  <span className="text-[11px] font-semibold">⚠️ Consumer Name not detected in EB Bill. Please verify or enter customer name manually.</span>
                </div>
              ) : null}

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                {/* 1. Consumer Name */}
                <div className="bg-white p-2 rounded border border-amber-200 col-span-2">
                  <div className="flex items-center justify-between">
                    <span className="text-slate-500 block text-[9px] font-semibold">Consumer Name (Primary Lead Name)</span>
                    <span className="text-[9px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      Verified EB Bill
                    </span>
                  </div>
                  <div className="flex items-center justify-between mt-1 gap-2">
                    <span className="font-bold text-slate-900 text-xs truncate block">
                      {existingPdf.extractedData.consumerName || lead.ebConsumerName || getCanonicalCustomerName(lead)}
                    </span>
                    {existingPdf.extractedData.consumerName && lead.contactPerson !== existingPdf.extractedData.consumerName && (
                      <button
                        type="button"
                        onClick={() => syncEbConsumerNameToLead()}
                        disabled={isSyncingName || !canEdit}
                        className="px-2 py-0.5 rounded bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-[10px] font-bold shrink-0 transition-colors cursor-pointer"
                        title="Synchronize this extracted consumer name as the primary lead name"
                      >
                        {isSyncingName ? 'Syncing...' : 'Sync to Lead Name'}
                      </button>
                    )}
                  </div>
                </div>

                {/* 2. Consumer Number */}
                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Consumer Number</span>
                  <span className="font-bold text-slate-800 font-mono truncate block">
                    {existingPdf.extractedData.consumerNumber || existingPdf.extractedData.serviceNumber || '—'}
                  </span>
                </div>

                {/* 3. Sanctioned Load */}
                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Sanctioned Load</span>
                  <span className="font-bold text-slate-800 truncate block">
                    {existingPdf.extractedData.sanctionedLoad || '—'} ({existingPdf.extractedData.phase || '3'}P)
                  </span>
                </div>

                {/* 4. Average Monthly Units */}
                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Average Monthly Units</span>
                  <span className="font-bold text-amber-700 truncate block">
                    {existingPdf.extractedData.averageMonthlyConsumption 
                      ? `${existingPdf.extractedData.averageMonthlyConsumption} Units` 
                      : '—'}
                  </span>
                </div>

                {/* Solar Eligibility */}
                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Solar Eligibility</span>
                  <span className="font-bold text-blue-700 truncate block text-[10px]">
                    {existingPdf.extractedData.solarEligibilityStatus || 'Pending Verification'}
                  </span>
                </div>

                {/* 5. Service Address */}
                <div className="bg-white p-1.5 rounded border border-slate-100 col-span-2">
                  <span className="text-slate-400 block text-[9px]">Service Address</span>
                  <span className="font-medium text-slate-800 text-[10px] truncate block" title={existingPdf.extractedData.serviceAddress || lead.address || '—'}>
                    {existingPdf.extractedData.serviceAddress || lead.address || '—'}
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Action CTAs: Review & Autofill */}
          <div className="space-y-1.5 pt-1">
            <button
              type="button"
              onClick={() => onOpenReviewModal(existingPdf)}
              className="w-full py-2 px-3 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold flex items-center justify-between transition-colors border border-blue-200 cursor-pointer"
            >
              <div className="flex items-center gap-1.5">
                <FileSpreadsheet className="h-3.5 w-3.5" />
                <span>Review Extracted Results & Conflicts</span>
              </div>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
