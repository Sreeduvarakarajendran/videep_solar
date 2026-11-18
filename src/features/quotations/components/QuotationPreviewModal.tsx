import React, { useState } from 'react';
import { 
  X, 
  FileText, 
  CheckCircle, 
  Download,
  Printer,
  Loader2,
  Send,
  CheckCircle2,
  RotateCcw,
  Layers
} from 'lucide-react';
import { Quotation, QuotationTemplate } from '@/types';
import { QuotationPDFDocument } from './QuotationPDFDocument';
import { downloadQuotationPDF, getQuotationPdfFileName } from '@/services/quotationPdfService';

interface QuotationPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation | null;
  template?: QuotationTemplate | null;
  onAcceptClick?: (quotation: Quotation) => void;
  onAccept?: () => void;
  onSendWhatsApp?: (quotation: Quotation) => void;
  onApproveClick?: (quotation: Quotation) => void;
  onRequestChangesClick?: (quotation: Quotation) => void;
  canApprove?: boolean;
}

export const QuotationPreviewModal: React.FC<QuotationPreviewModalProps> = ({
  isOpen,
  onClose,
  quotation,
  template,
  onAcceptClick,
  onAccept,
  onSendWhatsApp,
  onApproveClick,
  onRequestChangesClick,
  canApprove = false,
}) => {
  const [activePage, setActivePage] = useState<number>(0); // 0 = All 5 pages
  const [isDownloading, setIsDownloading] = useState<boolean>(false);

  if (!isOpen || !quotation) return null;

  const pdfFileName = getQuotationPdfFileName(quotation.quotationNumber);

  // Existing Print option (preserved exactly as before)
  const handlePrint = () => {
    // 1. Ensure all 5 pages are visible
    setActivePage(0);
    // 2. Set document title so browsers/Electron use this name when printing
    const originalTitle = document.title;
    document.title = pdfFileName.replace(/\.pdf$/i, '');
    
    // 3. Trigger print dialog
    setTimeout(() => {
      window.print();
      // Restore title after dialog closes
      setTimeout(() => {
        document.title = originalTitle;
      }, 2000);
    }, 150);
  };

  // Direct Download PDF action (downloads PDF file directly to device)
  const handleDownloadPDF = async () => {
    try {
      setIsDownloading(true);
      await downloadQuotationPDF(quotation, template);
    } catch (err) {
      console.error('Failed to download quotation PDF:', err);
    } finally {
      setIsDownloading(false);
    }
  };

  const isPendingApproval = quotation.status === 'PENDING_ADMIN_APPROVAL' || quotation.status === 'UNDER_REVIEW';
  const isApproved = quotation.status === 'APPROVED' || quotation.status === 'SENT';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-navy-950/85 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-5xl w-full my-4 flex flex-col max-h-[94vh] overflow-hidden">
        
        {/* Modal Controls Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-600">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <span>Quotation {quotation.quotationNumber}</span>
                <span className="text-[10px] px-2 py-0.5 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
                  {quotation.status}
                </span>
                {quotation.version && quotation.version > 1 && (
                  <span className="text-[10px] font-mono text-slate-400">
                    v{quotation.version}
                  </span>
                )}
              </h2>
              <p className="text-[11px] text-slate-500">
                Customer: <span className="text-slate-900 font-semibold">{quotation.customerName}</span> • Plant: <span className="text-amber-600 font-mono font-bold">{quotation.plantSize || '4.3 kW'}</span>
              </p>
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-wrap items-center gap-2">
            {/* Admin Review: Approve / Request Changes */}
            {canApprove && isPendingApproval && (
              <>
                {onRequestChangesClick && (
                  <button
                    onClick={() => onRequestChangesClick(quotation)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600/20 text-rose-300 hover:bg-rose-600/30 border border-rose-500/30 font-semibold text-xs transition-colors"
                    title="Return to Technical Engineer with Correction Notes"
                  >
                    <RotateCcw className="h-3.5 w-3.5" />
                    <span>Request Changes</span>
                  </button>
                )}

                {onApproveClick && (
                  <button
                    onClick={() => onApproveClick(quotation)}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md shadow-emerald-600/20 transition-colors"
                    title="Approve 5-Page Quotation for WhatsApp Dispatch"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>Approve Quotation</span>
                  </button>
                )}
              </>
            )}

            {/* WhatsApp Send button (enabled after approval) */}
            {isApproved && onSendWhatsApp && (
              <button
                onClick={() => onSendWhatsApp(quotation)}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-600 text-white font-bold text-xs shadow-md shadow-emerald-700/20 transition-colors"
                title="Send Approved 5-Page PDF to Customer's WhatsApp"
              >
                <Send className="h-3.5 w-3.5" />
                <span>Send on WhatsApp</span>
              </button>
            )}

            {/* Accept Quotation & Create Sales Order (after customer approval) */}
            {quotation.status !== 'ACCEPTED' && (onAcceptClick || onAccept) && (
              <button
                onClick={() => {
                  if (onAcceptClick) onAcceptClick(quotation);
                  else if (onAccept) onAccept();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white font-bold text-xs shadow-md transition-colors"
                title="Customer Accepted: Book Sales Order"
              >
                <CheckCircle className="h-3.5 w-3.5" />
                <span>Accept (Book SO)</span>
              </button>
            )}

            {/* Existing Print Option (preserved exactly as before) */}
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs shadow-xs border border-slate-300 transition-colors cursor-pointer"
              title="Print Quotation (All 5 Pages)"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print</span>
            </button>

            {/* Download PDF Button (Direct file download to device) */}
            <button
              onClick={handleDownloadPDF}
              disabled={isDownloading}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 transition-all cursor-pointer disabled:opacity-60"
              title={`Download ${pdfFileName}`}
            >
              {isDownloading ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  <span>Downloading...</span>
                </>
              ) : (
                <>
                  <Download className="h-3.5 w-3.5" />
                  <span>Download PDF</span>
                </>
              )}
            </button>

            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1.5 rounded-md hover:bg-secondary/60 transition-colors ml-1"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Multi-Page Navigation Bar */}
        <div className="px-5 py-2 bg-navy-950/90 border-b border-border/80 flex flex-wrap items-center justify-between gap-2 print:hidden text-xs">
          <div className="flex items-center gap-1.5">
            <span className="text-muted-foreground flex items-center gap-1 mr-1">
              <Layers className="h-3.5 w-3.5 text-solar-400" />
              <span>Quotation Pages:</span>
            </span>
            {[
              { id: 0, label: 'All 5 Pages' },
              { id: 1, label: 'Page 1: Cover & Financials' },
              { id: 2, label: 'Page 2: Warranty' },
              { id: 3, label: 'Page 3: BOM Proposal' },
              { id: 4, label: 'Page 4: Terms' },
              { id: 5, label: 'Page 5: Bank & Signatures' },
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActivePage(tab.id)}
                className={`px-2.5 py-1 rounded text-[11px] font-semibold transition-all ${
                  activePage === tab.id
                    ? 'bg-solar-500 text-slate-950 font-bold shadow-xs'
                    : 'text-slate-300 hover:text-white hover:bg-secondary/50'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="text-[11px] font-mono text-muted-foreground">
            {activePage === 0 ? 'Viewing: Complete 5-Page Document' : `Viewing: Page ${activePage} of 5`}
          </div>
        </div>

        {/* Printable Document Scrollable Viewport */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-900/70 flex-1">
          <QuotationPDFDocument 
            quotation={quotation} 
            template={template} 
            activePage={activePage} 
          />
        </div>
      </div>
    </div>
  );
};
