import React from 'react';
import { X, FileText, Download } from 'lucide-react';
import { ElectricityServiceDetailsPdf } from '@/types';

interface PDFViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  pdf: ElectricityServiceDetailsPdf | null;
}

export const PDFViewerModal: React.FC<PDFViewerModalProps> = ({
  isOpen,
  onClose,
  pdf,
}) => {
  if (!isOpen || !pdf) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-5xl h-[90vh] flex flex-col overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* HEADER */}
        <div className="flex items-center justify-between px-6 py-3.5 border-b border-slate-200 bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 border border-blue-200 flex items-center justify-center shrink-0">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-slate-900 tracking-tight">
                {pdf.fileName}
              </h3>
              <p className="text-[11px] text-slate-500">
                {(pdf.fileSize / 1024).toFixed(1)} KB • Uploaded by {pdf.uploadedByName || 'User'} on {new Date(pdf.uploadedAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {pdf.fileUrl && (
              <a
                href={pdf.fileUrl}
                download={pdf.fileName}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
                title="Download original PDF"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Download</span>
              </a>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* PDF VIEW FRAME / PREVIEW */}
        <div className="flex-1 bg-slate-100 p-2 overflow-hidden flex flex-col items-center justify-center">
          {pdf.fileUrl ? (
            <iframe
              src={pdf.fileUrl}
              title={pdf.fileName}
              className="w-full h-full border border-slate-300 rounded-lg bg-white shadow-inner"
            />
          ) : (
            <div className="text-center p-8 text-slate-500 text-xs space-y-2">
              <FileText className="h-12 w-12 text-slate-300 mx-auto" />
              <p className="font-semibold text-slate-700">Preview not directly available in embedded view.</p>
              <p className="text-slate-400">The file is safely stored with document record ID: {pdf.id}</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
