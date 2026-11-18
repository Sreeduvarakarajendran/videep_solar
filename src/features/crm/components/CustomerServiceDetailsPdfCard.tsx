import React, { useRef, useState } from 'react';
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
  Sparkles
} from 'lucide-react';
import { Lead, ElectricityServiceDetailsPdf } from '@/types';
import { 
  validateElectricityPdfFile, 
  extractElectricityServiceDetailsFromPdf 
} from '@/services/electricityPdfExtractionService';
import { crmService } from '@/services/crmService';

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
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const existingPdf = lead.serviceDetailsPdf;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Reset input so same file can be reselected if needed
    e.target.value = '';
    setErrorMsg(null);

    // 1. Validation
    const validation = validateElectricityPdfFile(file);
    if (!validation.valid) {
      setErrorMsg(validation.error || 'Invalid file.');
      return;
    }

    setIsProcessing(true);

    try {
      // 2. Read File as Uint8Array
      const arrayBuffer = await file.arrayBuffer();
      const bytes = new Uint8Array(arrayBuffer);

      // Generate local object URL or data URL for viewing
      const blob = new Blob([bytes], { type: 'application/pdf' });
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

      // 4. Update Lead with PDF record & Log Activity
      const updatedLead: Lead = {
        ...lead,
        serviceDetailsPdf: pdfRecord,
      };

      // In test store or Firestore
      await crmService.updateLead(lead.id, {
        serviceDetailsPdf: pdfRecord,
      }, currentUser);

      onLeadUpdated(updatedLead);

      // Open review modal if extraction succeeded
      if (extraction.success && extraction.data) {
        onOpenReviewModal(pdfRecord);
      } else if (extraction.errorMessage) {
        setErrorMsg(extraction.errorMessage);
      }
    } catch (err: any) {
      console.error('[CustomerServiceDetailsPdfCard] Error processing PDF:', err);
      setErrorMsg(`Failed to process PDF: ${err?.message || 'Unknown error'}`);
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
        accept=".pdf,application/pdf"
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
              Customer Service Details PDF
            </h4>
            <p className="text-[10px] text-slate-500">
              Upload EB statement for automatic form autofill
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
            PDF REQUIRED
          </span>
        )}
      </div>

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
            Upload the customer's Electricity Service Details PDF (TANGEDCO / DISCOM bill) to automatically read consumer details, connection parameters, and average consumption history.
          </p>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={!canEdit}
            className="w-full py-2.5 px-3 rounded-lg bg-amber-500 hover:bg-amber-600 disabled:opacity-50 text-white text-xs font-bold flex items-center justify-center gap-2 transition-colors shadow-xs cursor-pointer disabled:cursor-not-allowed"
          >
            <Upload className="h-4 w-4 stroke-[2.5]" />
            <span>Upload Electricity Service Details PDF</span>
          </button>

          <div className="flex items-center justify-between text-[10px] text-slate-400 px-1">
            <span>Accepted format: PDF</span>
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

              <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Consumer No</span>
                  <span className="font-bold text-slate-800 font-mono truncate block">
                    {existingPdf.extractedData.consumerNumber || '—'}
                  </span>
                </div>

                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Sanctioned Load</span>
                  <span className="font-bold text-slate-800 truncate block">
                    {existingPdf.extractedData.sanctionedLoad || '—'} ({existingPdf.extractedData.phase || '3'}P)
                  </span>
                </div>

                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Avg Monthly Units</span>
                  <span className="font-bold text-amber-700 truncate block">
                    {existingPdf.extractedData.averageMonthlyConsumption 
                      ? `${existingPdf.extractedData.averageMonthlyConsumption} Units` 
                      : '—'}
                  </span>
                </div>

                <div className="bg-white p-1.5 rounded border border-slate-100">
                  <span className="text-slate-400 block text-[9px]">Solar Eligibility</span>
                  <span className="font-bold text-blue-700 truncate block text-[10px]">
                    {existingPdf.extractedData.solarEligibilityStatus || 'Pending Verification'}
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
