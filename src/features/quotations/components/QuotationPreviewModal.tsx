import React from 'react';
import { 
  X, 
  Printer, 
  FileText, 
  CheckCircle 
} from 'lucide-react';
import { Quotation, QuotationTemplate } from '@/types';
import { QuotationPDFDocument } from './QuotationPDFDocument';

interface QuotationPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  quotation: Quotation | null;
  template?: QuotationTemplate | null;
  onAcceptClick?: (quotation: Quotation) => void;
  onAccept?: () => void;
}

export const QuotationPreviewModal: React.FC<QuotationPreviewModalProps> = ({
  isOpen,
  onClose,
  quotation,
  template,
  onAcceptClick,
  onAccept,
}) => {
  if (!isOpen || !quotation) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-navy-950/85 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-5xl w-full my-4 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Modal Controls Header */}
        <div className="px-6 py-3.5 bg-navy-900 border-b border-border flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-solar-500/10 border border-solar-500/20 text-solar-400">
              <FileText className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Quotation Preview: {quotation.quotationNumber}
              </h2>
              <p className="text-[11px] text-muted-foreground">
                Customer: <span className="text-white font-medium">{quotation.customerName}</span> • Status: <span className="font-semibold text-solar-400">{quotation.status}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {quotation.status !== 'ACCEPTED' && (onAcceptClick || onAccept) && (
              <button
                onClick={() => {
                  if (onAcceptClick) onAcceptClick(quotation);
                  else if (onAccept) onAccept();
                }}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-md transition-colors"
                title="Accept Quotation and Create Sales Order"
              >
                <CheckCircle className="h-3.5 w-3.5" />
                <span>Accept & Create Sales Order</span>
              </button>
            )}

            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md shadow-solar-500/20 transition-all cursor-pointer"
              title="Print Document or Save as PDF"
            >
              <Printer className="h-3.5 w-3.5" />
              <span>Print / Save PDF</span>
            </button>

            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1.5 rounded-md hover:bg-secondary/60 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Printable Document Scrollable Viewport */}
        <div className="p-4 sm:p-6 overflow-y-auto bg-slate-900/60 flex-1">
          <QuotationPDFDocument quotation={quotation} template={template} />
        </div>
      </div>
    </div>
  );
};
