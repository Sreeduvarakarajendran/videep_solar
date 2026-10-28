import React, { useState, useEffect } from 'react';
import { 
  X, 
  History, 
  Download, 
  RefreshCw, 
  AlertTriangle, 
  XCircle, 
  FileSpreadsheet, 
  Eye, 
  Calendar
} from 'lucide-react';
import { leadImportService } from '@/services/leadImportService';
import type { LeadImportBatch } from '@/types';

interface ImportHistoryModalProps {
  isOpen: boolean;
  onClose: () => void;
  organizationId: string;
}

export const ImportHistoryModal: React.FC<ImportHistoryModalProps> = ({
  isOpen,
  onClose,
  organizationId,
}) => {
  const [batches, setBatches] = useState<LeadImportBatch[]>([]);
  const [selectedBatch, setSelectedBatch] = useState<LeadImportBatch | null>(null);
  const [loading, setLoading] = useState(true);

  const loadBatches = async () => {
    if (!organizationId) return;
    setLoading(true);
    try {
      const data = await leadImportService.getImportBatches(organizationId);
      setBatches(data);
    } catch (err) {
      console.error('Error fetching import batches:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      loadBatches();
    }
  }, [isOpen, organizationId]);

  if (!isOpen) return null;

  const handleDownloadErrors = (batch: LeadImportBatch) => {
    const csvContent = leadImportService.generateErrorReportCsv(batch);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `import_errors_${batch.fileName.replace(/\.[^/.]+$/, '')}_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const getStatusBadge = (status: LeadImportBatch['status']) => {
    switch (status) {
      case 'COMPLETED':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'PARTIAL':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'FAILED':
        return 'bg-rose-500/15 text-rose-400 border-rose-500/30';
      default:
        return 'bg-secondary text-foreground';
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card border border-border w-full max-w-5xl rounded-2xl shadow-2xl flex flex-col max-h-[90vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header — Light Slate-50 */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
              <History className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                <span>Lead Import History & Audit Trail</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Admin Exclusive
                </span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Audit trail of uploaded spreadsheets, distribution statistics, and row-level rejection logs.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={loadBatches}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
              title="Refresh"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-200/60 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground text-xs gap-2">
              <RefreshCw className="h-4 w-4 animate-spin text-solar-400" />
              <span>Loading import history...</span>
            </div>
          ) : batches.length === 0 ? (
            <div className="text-center py-16 space-y-2">
              <FileSpreadsheet className="h-10 w-10 text-muted-foreground mx-auto opacity-40" />
              <h3 className="text-sm font-semibold text-white">No Lead Imports Recorded</h3>
              <p className="text-xs text-muted-foreground max-w-sm mx-auto">
                No Excel or CSV files have been imported yet. Use the "Import Leads" button to upload records.
              </p>
            </div>
          ) : (
            <div className="border border-border rounded-xl overflow-hidden bg-navy-950/40">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-secondary/40 border-b border-border text-[11px] text-muted-foreground font-semibold">
                    <th className="p-3">File / Batch</th>
                    <th className="p-3">Uploaded By</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Total Rows</th>
                    <th className="p-3 text-right">Imported</th>
                    <th className="p-3 text-right">Duplicates</th>
                    <th className="p-3 text-right">Invalid</th>
                    <th className="p-3 text-right">Assigned</th>
                    <th className="p-3 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border/40">
                  {batches.map(batch => (
                    <tr key={batch.id} className="hover:bg-secondary/20 transition-colors">
                      <td className="p-3">
                        <div className="flex items-center gap-2">
                          <FileSpreadsheet className="h-4 w-4 text-solar-400 shrink-0" />
                          <div>
                            <span className="font-bold text-white block">{batch.fileName}</span>
                            <span className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                              <Calendar className="h-3 w-3" />
                              {new Date(batch.uploadedAt).toLocaleString()}
                            </span>
                          </div>
                        </div>
                      </td>

                      <td className="p-3 text-muted-foreground">
                        {batch.uploadedByName || 'Admin'}
                      </td>

                      <td className="p-3 text-center">
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(batch.status)}`}>
                          {batch.status}
                        </span>
                      </td>

                      <td className="p-3 text-right font-mono text-muted-foreground font-semibold">
                        {batch.totalRows}
                      </td>

                      <td className="p-3 text-right font-mono font-bold text-emerald-400">
                        {batch.successCount}
                      </td>

                      <td className="p-3 text-right font-mono text-amber-400">
                        {batch.duplicateCount}
                      </td>

                      <td className="p-3 text-right font-mono text-rose-400">
                        {batch.invalidCount}
                      </td>

                      <td className="p-3 text-right font-mono text-indigo-400">
                        <span title={`Assigned: ${batch.assignedCount}, Unassigned: ${batch.unassignedCount}`}>
                          {batch.assignedCount} / {batch.successCount}
                        </span>
                      </td>

                      <td className="p-3 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          <button
                            onClick={() => setSelectedBatch(batch)}
                            className="p-1.5 rounded-lg bg-secondary/80 hover:bg-secondary text-muted-foreground hover:text-white border border-border"
                            title="View Batch Details"
                          >
                            <Eye className="h-3.5 w-3.5" />
                          </button>

                          {(batch.invalidCount > 0 || batch.duplicateCount > 0) && (
                            <button
                              onClick={() => handleDownloadErrors(batch)}
                              className="p-1.5 rounded-lg bg-solar-500/10 hover:bg-solar-500/20 text-solar-400 border border-solar-500/30"
                              title="Download Error Report (CSV)"
                            >
                              <Download className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* Detailed Batch Drawer Modal */}
          {selectedBatch && (
            <div className="p-4 rounded-xl bg-navy-900 border border-border space-y-4 text-xs animate-in fade-in-50 duration-150">
              <div className="flex items-center justify-between border-b border-border/60 pb-3">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-solar-400" />
                  <span className="font-bold text-white text-sm">Batch Details: {selectedBatch.fileName}</span>
                </div>
                <button
                  onClick={() => setSelectedBatch(null)}
                  className="p-1 text-muted-foreground hover:text-white"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-2.5 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Batch ID</span>
                  <span className="font-mono text-[11px] text-white select-all">{selectedBatch.id}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Uploaded By</span>
                  <span className="font-semibold text-white">{selectedBatch.uploadedByName}</span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Excluded Columns</span>
                  <span className="font-semibold text-white">
                    {(selectedBatch.excludedColumns?.length ?? 0) > 0 ? selectedBatch.excludedColumns!.join(', ') : 'None'}
                  </span>
                </div>
                <div className="p-2.5 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-[10px] text-muted-foreground block">Additional Fields Kept</span>
                  <span className="font-semibold text-white">
                    {(selectedBatch.selectedAdditionalFields?.length ?? 0) > 0 ? selectedBatch.selectedAdditionalFields!.join(', ') : 'None'}
                  </span>
                </div>
              </div>

              {/* Errors & Duplicates Display */}
              {(selectedBatch.invalidCount > 0 || selectedBatch.duplicateCount > 0) && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-white">Row Rejections & Duplicates:</span>
                    <button
                      onClick={() => handleDownloadErrors(selectedBatch)}
                      className="inline-flex items-center gap-1.5 text-solar-400 hover:underline font-semibold"
                    >
                      <Download className="h-3 w-3" />
                      <span>Download Error Report (CSV)</span>
                    </button>
                  </div>

                  <div className="max-h-48 overflow-y-auto space-y-1.5 p-2 rounded-lg bg-navy-950/80 border border-border">
                    {selectedBatch.errorDetails?.map((err, i) => (
                      <div key={i} className="p-2 rounded bg-rose-500/10 border border-rose-500/20 text-[11px] flex items-start gap-2 text-rose-300">
                        <XCircle className="h-3.5 w-3.5 text-rose-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Row {err.row}: </span>
                          <span>{(err.errors || [err.reason || 'Validation error']).join('; ')}</span>
                        </div>
                      </div>
                    ))}

                    {selectedBatch.skippedDuplicates?.map((dup, i) => (
                      <div key={i} className="p-2 rounded bg-amber-500/10 border border-amber-500/20 text-[11px] flex items-start gap-2 text-amber-300">
                        <AlertTriangle className="h-3.5 w-3.5 text-amber-400 shrink-0 mt-0.5" />
                        <div>
                          <span className="font-bold">Row {dup.row} (Duplicate): </span>
                          <span>{dup.reason} ({dup.phone})</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer — Light Slate-50 */}
        <div className="px-6 py-3.5 border-t border-border bg-slate-50 flex items-center justify-end">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 text-xs font-semibold hover:bg-slate-100 transition-colors cursor-pointer"
          >
            Close
          </button>
        </div>

      </div>
    </div>
  );
};
