import React, { useState, useRef, useEffect } from 'react';
import { 
  X, 
  Upload, 
  FileSpreadsheet, 
  CheckCircle, 
  AlertTriangle, 
  XCircle, 
  ArrowRight, 
  ArrowLeft, 
  RefreshCw, 
  Users, 
  Check, 
  Eye,
  Sliders
} from 'lucide-react';
import { 
  leadImportService, 
  ParsedExcelResult, 
  ColumnMappingConfig, 
  ImportPreviewValidation 
} from '@/services/leadImportService';
import { Lead } from '@/types';

interface LeadImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess?: (importedLeads: Lead[]) => void;
  onImportComplete?: () => void;
  organizationId: string;
  currentUser: { uid: string; name: string; role?: string };
}

export const LeadImportModal: React.FC<LeadImportModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  onImportComplete,
  organizationId,
  currentUser,
}) => {
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [parsedData, setParsedData] = useState<ParsedExcelResult | null>(null);
  const [mapping, setMapping] = useState<ColumnMappingConfig>({
    nameColumn: '',
    phoneColumn: '',
    selectedAdditionalColumns: [],
  });
  const [validationResult, setValidationResult] = useState<ImportPreviewValidation | null>(null);
  const [skipDuplicates, setSkipDuplicates] = useState(true);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [showDiscardConfirm, setShowDiscardConfirm] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  // Check if user has uploaded a file or entered the mapping/validation stages
  const hasUnsavedProgress = Boolean(parsedData || step > 1);

  const resetInternalState = () => {
    setStep(1);
    setParsedData(null);
    setMapping({
      nameColumn: '',
      phoneColumn: '',
      selectedAdditionalColumns: [],
    });
    setValidationResult(null);
    setErrorMsg(null);
    setShowDiscardConfirm(false);
  };

  const handleRequestClose = () => {
    if (importing) return; // Prevent aborting during active database batch import
    if (hasUnsavedProgress) {
      setShowDiscardConfirm(true);
    } else {
      resetInternalState();
      onClose();
    }
  };

  const handleConfirmDiscard = () => {
    resetInternalState();
    onClose();
  };

  // Keyboard Escape Key Listener
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (showDiscardConfirm) {
          setShowDiscardConfirm(false);
        } else {
          handleRequestClose();
        }
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, showDiscardConfirm, hasUnsavedProgress, importing]);

  const handleBackdropClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) {
      handleRequestClose();
    }
  };

  if (!isOpen) return null;

  // STEP 1: Handle File Selection
  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files?.[0];
    if (!selected) return;
    await processFile(selected);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    const dropped = e.dataTransfer.files?.[0];
    if (!dropped) return;
    await processFile(dropped);
  };

  const processFile = async (selectedFile: File) => {
    const ext = selectedFile.name.split('.').pop()?.toLowerCase();
    if (!['xlsx', 'xls', 'csv'].includes(ext || '')) {
      setErrorMsg('Please select a valid Excel (.xlsx, .xls) or CSV (.csv) file.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const buffer = await selectedFile.arrayBuffer();
      const parsed = await leadImportService.parseSpreadsheetFile(
        buffer, 
        selectedFile.name, 
        selectedFile.size
      );
      setParsedData(parsed);
      setMapping(parsed.suggestedMapping);
      setStep(2);
    } catch (err: unknown) {
      console.error('File parsing error:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to read file. Please verify file integrity.');
    } finally {
      setLoading(false);
    }
  };

  // STEP 2: Proceed to Validation
  const handleProceedToValidation = async () => {
    if (!parsedData) return;
    if (!mapping.nameColumn || !mapping.phoneColumn) {
      setErrorMsg('Please map both "Name" and "Phone Number" columns.');
      return;
    }
    if (!mapping.systemTypeColumn) {
      setErrorMsg('Please map the mandatory "System Type" column.');
      return;
    }
    if (!mapping.cityColumn && !mapping.addressColumn) {
      setErrorMsg('Please map a mandatory "Location" column (City or Address).');
      return;
    }
    if (!mapping.discomColumn) {
      setErrorMsg('Please map the mandatory "DISCOM Name" column.');
      return;
    }

    setErrorMsg(null);
    setLoading(true);

    try {
      const preview = await leadImportService.validatePreview(
        parsedData.rows,
        mapping,
        organizationId
      );
      setValidationResult(preview);
      setStep(3);
    } catch (err: unknown) {
      console.error('Validation error:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Validation failed.');
    } finally {
      setLoading(false);
    }
  };

  // Toggle Additional Field Checkbox (Max 4)
  const handleToggleAdditionalField = (colName: string) => {
    setMapping(prev => {
      const current = prev.selectedAdditionalColumns || [];
      if (current.includes(colName)) {
        return {
          ...prev,
          selectedAdditionalColumns: current.filter(c => c !== colName),
        };
      } else {
        if (current.length >= 4) {
          setErrorMsg('A maximum of 4 additional fields can be imported. Please deselect another field first.');
          return prev;
        }
        setErrorMsg(null);
        return {
          ...prev,
          selectedAdditionalColumns: [...current, colName],
        };
      }
    });
  };

  // STEP 3: Execute Lead Import
  const handleExecuteImport = async () => {
    if (!parsedData || !validationResult) return;

    setImporting(true);
    setErrorMsg(null);

    try {
      const rowsToImport = skipDuplicates 
        ? validationResult.validRows 
        : [...validationResult.validRows, ...validationResult.duplicateRows.map((d) => ({
            rowIndex: d.row,
            name: `Lead ${d.row}`,
            phone: d.phone,
            email: d.email,
            additionalFields: {},
            originalData: parsedData.rows[d.row - 2] || {},
          }))];

      const res = await leadImportService.executeLeadImport({
        organizationId,
        fileName: parsedData.fileName,
        fileSize: parsedData.fileSize,
        validRows: rowsToImport as any,
        invalidRows: validationResult.invalidRows,
        skippedDuplicates: skipDuplicates ? validationResult.duplicateRows : [],
        mapping,
        excludedColumns: validationResult.excludedColumns,
        user: currentUser,
      });

      onSuccess?.(res.createdLeads);
      onImportComplete?.();
      onClose();
    } catch (err: unknown) {
      console.error('Import execution error:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Lead import failed.');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div 
      onClick={handleBackdropClick}
      className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto animate-in fade-in duration-200"
      role="dialog"
      aria-modal="true"
      aria-labelledby="import-leads-modal-title"
    >
      <div 
        onClick={(e) => e.stopPropagation()}
        className="bg-card border border-border w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in zoom-in-95 duration-200"
      >
        
        {/* Header — Light Slate-50 */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
              <FileSpreadsheet className="h-5 w-5" />
            </div>
            <div>
              <h2 id="import-leads-modal-title" className="text-base font-bold text-foreground flex items-center gap-2">
                <span>Excel & CSV Lead Importer</span>
                <span className="text-[10px] uppercase font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  Admin Exclusive
                </span>
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Bulk upload, flexible column auto-mapping, validation, and fair round-robin sales distribution.
              </p>
            </div>
          </div>
          <button
            type="button"
            id="close-import-leads-dialog-btn"
            onClick={handleRequestClose}
            aria-label="Close Import Leads dialog"
            title="Close dialog (Esc)"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer flex items-center justify-center group"
          >
            <X className="h-5 w-5 group-hover:rotate-90 transition-transform duration-200" strokeWidth={2.5} />
          </button>
        </div>

        {/* Wizard Steps Stepper */}
        <div className="px-6 py-3 bg-secondary/30 border-b border-border/80 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
              step === 1 ? 'bg-solar-500 text-navy-950 font-black' : (step > 1 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-secondary text-muted-foreground')
            }`}>
              {step > 1 ? <Check className="h-3.5 w-3.5" /> : '1'}
            </span>
            <span className={`text-xs font-semibold ${step === 1 ? 'text-white' : 'text-muted-foreground'}`}>
              Upload File
            </span>
          </div>

          <div className="h-0.5 w-12 bg-border" />

          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
              step === 2 ? 'bg-solar-500 text-navy-950 font-black' : (step > 2 ? 'bg-emerald-500/20 text-emerald-400 border border-emerald-500/40' : 'bg-secondary text-muted-foreground')
            }`}>
              {step > 2 ? <Check className="h-3.5 w-3.5" /> : '2'}
            </span>
            <span className={`text-xs font-semibold ${step === 2 ? 'text-white' : 'text-muted-foreground'}`}>
              Map Columns & Extras
            </span>
          </div>

          <div className="h-0.5 w-12 bg-border" />

          <div className="flex items-center gap-2">
            <span className={`w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold ${
              step === 3 ? 'bg-solar-500 text-navy-950 font-black' : 'bg-secondary text-muted-foreground'
            }`}>
              3
            </span>
            <span className={`text-xs font-semibold ${step === 3 ? 'text-white' : 'text-muted-foreground'}`}>
              Validate & Assign
            </span>
          </div>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-300">
            <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-rose-400" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Modal Content Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6">

          {/* STEP 1: FILE UPLOAD */}
          {step === 1 && (
            <div className="space-y-4">
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className="border-2 border-dashed border-border hover:border-solar-500/60 bg-secondary/20 hover:bg-solar-500/5 rounded-2xl p-10 flex flex-col items-center justify-center text-center cursor-pointer transition-all group"
              >
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileChange}
                  accept=".xlsx, .xls, .csv"
                  className="hidden"
                />
                <div className="w-14 h-14 rounded-2xl bg-solar-500/15 border border-solar-500/30 flex items-center justify-center text-solar-400 group-hover:scale-105 transition-transform mb-4">
                  <Upload className="h-7 w-7" />
                </div>
                <h3 className="text-sm font-bold text-white mb-1">
                  Drag & drop your Excel or CSV file here, or click to browse
                </h3>
                <p className="text-xs text-muted-foreground max-w-sm mb-4">
                  Supports .xlsx, .xls, and .csv formats. No fixed template required — flexible columns will be automatically mapped.
                </p>
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-lg bg-navy-900 border border-border text-[11px] text-muted-foreground">
                  <span>Required columns:</span>
                  <span className="font-bold text-solar-400">Name | Phone Number | EB Bill</span>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-secondary/30 border border-border flex items-start gap-2.5">
                  <CheckCircle className="h-4 w-4 text-emerald-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white block">Any Column Order</span>
                    <span className="text-[11px] text-muted-foreground">Auto-detects common column headers like "Full Name" or "Mobile".</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-secondary/30 border border-border flex items-start gap-2.5">
                  <Sliders className="h-4 w-4 text-solar-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white block">Up to 4 Extra Fields</span>
                    <span className="text-[11px] text-muted-foreground">Retain survey answers, cities, or custom requirements without data loss.</span>
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-secondary/30 border border-border flex items-start gap-2.5">
                  <Users className="h-4 w-4 text-indigo-400 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-semibold text-white block">Fair Round-Robin</span>
                    <span className="text-[11px] text-muted-foreground">Evenly distributes leads among active salespeople in your organization.</span>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: COLUMN MAPPING & PREVIEW */}
          {step === 2 && parsedData && (
            <div className="space-y-6">
              <div className="p-3 rounded-xl bg-navy-900/40 border border-border flex items-center justify-between text-xs">
                <div className="flex items-center gap-2">
                  <FileSpreadsheet className="h-4 w-4 text-solar-400" />
                  <span className="font-bold text-white">{parsedData.fileName}</span>
                  <span className="text-muted-foreground">({parsedData.totalRows} rows detected)</span>
                </div>
                <button
                  onClick={() => {
                    setParsedData(null);
                    setStep(1);
                  }}
                  className="text-xs text-solar-400 hover:underline"
                >
                  Change file
                </button>
              </div>

              {/* Standard Columns Mapping Grid */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-white uppercase tracking-wider flex items-center gap-2">
                  <span>1. Map Standard Lead Fields</span>
                  <span className="text-[10px] text-muted-foreground lowercase font-normal">(Name and phone required)</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  {/* Name (Required) */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>Contact / Lead Name *</span>
                      <span className="text-[10px] text-rose-600 font-bold">Required</span>
                    </label>
                    <select
                      value={mapping.nameColumn}
                      onChange={(e) => setMapping(prev => ({ ...prev, nameColumn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">Select Excel Column</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* Phone (Required) */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>Phone / Mobile *</span>
                      <span className="text-[10px] text-rose-600 font-bold">Required</span>
                    </label>
                    <select
                      value={mapping.phoneColumn}
                      onChange={(e) => setMapping(prev => ({ ...prev, phoneColumn: e.target.value }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">Select Excel Column</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* System Type (Mandatory) */}
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-300 space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>System Type *</span>
                      <span className="text-[10px] text-rose-600 font-bold">Required</span>
                    </label>
                    <select
                      value={mapping.systemTypeColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, systemTypeColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">Select Excel Column</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* DISCOM Name (Mandatory) */}
                  <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-300 space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>DISCOM Name *</span>
                      <span className="text-[10px] text-rose-600 font-bold">Required</span>
                    </label>
                    <select
                      value={mapping.discomColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, discomColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">Select Excel Column</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* EB Bill / Consumer Number */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>EB Bill / Consumer Number</span>
                      <span className="text-[10px] text-slate-500 font-normal">Recommended</span>
                    </label>
                    <select
                      value={mapping.ebBillColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, ebBillColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- None / Do not map --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* Email */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-700 flex items-center justify-between">
                      <span>Email Address</span>
                      <span className="text-[10px] text-slate-500 font-normal">Optional</span>
                    </label>
                    <select
                      value={mapping.emailColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, emailColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- None / Do not map --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* City (Location Required: City or Address) */}
                  <div className="p-3 rounded-xl bg-amber-50/40 border border-amber-200 space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>City / District *</span>
                      <span className="text-[10px] text-amber-700 font-bold">Location</span>
                    </label>
                    <select
                      value={mapping.cityColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, cityColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- Select Excel Column --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* State */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-700">State</label>
                    <select
                      value={mapping.stateColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, stateColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- None / Default State --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* Address */}
                  <div className="p-3 rounded-xl bg-amber-50/40 border border-amber-200 space-y-1.5">
                    <label className="font-bold text-slate-900 flex items-center justify-between">
                      <span>Address / Location *</span>
                      <span className="text-[10px] text-amber-700 font-bold">Location</span>
                    </label>
                    <select
                      value={mapping.addressColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, addressColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- Select Excel Column --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* Pincode */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-700">Pincode</label>
                    <select
                      value={mapping.pincodeColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, pincodeColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- None / Do not map --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>

                  {/* Customer Requirement */}
                  <div className="p-3 rounded-xl bg-secondary/30 border border-border space-y-1.5">
                    <label className="font-bold text-slate-700">Requirement / Notes</label>
                    <select
                      value={mapping.requirementColumn || ''}
                      onChange={(e) => setMapping(prev => ({ ...prev, requirementColumn: e.target.value || undefined }))}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-background border border-input text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 transition-all shadow-xs"
                    >
                      <option value="">-- None / Do not map --</option>
                      {parsedData.headers.map(h => (
                        <option key={h} value={h}>{h}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Additional Fields Section (Max 4) */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-2">
                    <span>2. Additional Fields to Retain</span>
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-solar-500/20 text-solar-300 font-bold">
                      {mapping.selectedAdditionalColumns?.length || 0} / 4 Selected
                    </span>
                  </h3>
                </div>

                {parsedData.candidateAdditionalColumns.length > 4 && (
                  <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-2.5 text-xs text-amber-300">
                    <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-400" />
                    <div>
                      <span>This file contains {parsedData.candidateAdditionalColumns.length} unrecognized columns. You can choose up to <strong>4 additional fields</strong> to import. Remaining columns will be excluded and logged in the batch history.</span>
                    </div>
                  </div>
                )}

                {parsedData.candidateAdditionalColumns.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic">No extra unrecognized columns found in file.</p>
                ) : (
                  <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
                    {parsedData.candidateAdditionalColumns.map(col => {
                      const isSelected = mapping.selectedAdditionalColumns?.includes(col);
                      return (
                        <button
                          key={col}
                          type="button"
                          onClick={() => handleToggleAdditionalField(col)}
                          className={`flex items-center justify-between p-2.5 rounded-xl border text-left text-xs transition-all ${
                            isSelected
                              ? 'bg-solar-500/15 border-solar-500/50 text-white font-semibold'
                              : 'bg-secondary/20 border-border text-muted-foreground hover:bg-secondary/40 hover:text-white'
                          }`}
                        >
                          <span className="truncate pr-2">{col}</span>
                          <span className={`w-4 h-4 rounded flex items-center justify-center shrink-0 text-[10px] font-bold ${
                            isSelected ? 'bg-solar-500 text-navy-950' : 'border border-border'
                          }`}>
                            {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Data Preview Table (First 3 rows) */}
              <div className="space-y-2">
                <h4 className="text-xs font-bold text-muted-foreground uppercase tracking-wider flex items-center gap-1.5">
                  <Eye className="h-3.5 w-3.5" />
                  <span>File Data Preview (First 3 Rows)</span>
                </h4>
                <div className="border border-slate-200 rounded-xl overflow-x-auto bg-slate-50 max-h-48 text-xs">
                  <table className="w-full border-collapse">
                    <thead>
                      <tr className="bg-slate-100 border-b border-slate-200 text-[11px] text-slate-700 font-semibold">
                        <th className="p-2 text-left">#</th>
                        {parsedData.headers.slice(0, 7).map(h => (
                          <th key={h} className="p-2 text-left whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {parsedData.rows.slice(0, 3).map((r, i) => (
                        <tr key={i} className="border-b border-slate-200/80 hover:bg-slate-100/60">
                          <td className="p-2 text-slate-500 font-mono">{i + 1}</td>
                          {parsedData.headers.slice(0, 7).map(h => (
                            <td key={h} className="p-2 whitespace-nowrap text-slate-900 font-medium">{String(r[h] ?? '')}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* STEP 3: VALIDATION, DUPLICATE DETECTION & ASSIGNMENT SUMMARY */}
          {step === 3 && validationResult && (
            <div className="space-y-6">
              {/* Analytics Summary Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-slate-600 block text-[11px]">Total Rows</span>
                  <span className="text-xl font-black text-slate-900">{validationResult.totalRows}</span>
                </div>
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200">
                  <span className="text-emerald-700 block text-[11px] font-semibold">Valid to Import</span>
                  <span className="text-xl font-black text-emerald-800">{validationResult.validRowsCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200">
                  <span className="text-amber-700 block text-[11px] font-semibold">Duplicates Detected</span>
                  <span className="text-xl font-black text-amber-800">{validationResult.duplicateRowsCount}</span>
                </div>
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200">
                  <span className="text-rose-700 block text-[11px] font-semibold">Invalid / Rejected</span>
                  <span className="text-xl font-black text-rose-800">{validationResult.invalidRowsCount}</span>
                </div>
              </div>

              {/* Telecalling Queue Routing Note */}
              <div className="p-4 rounded-xl bg-indigo-50 border border-indigo-200 flex items-start gap-3 text-xs">
                <Users className="h-5 w-5 text-indigo-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <span className="font-bold text-slate-900 block">Telecalling Queue Routing</span>
                  <p className="text-slate-600 text-[11px]">
                    {validationResult.validRowsCount} valid lead(s) with verified System Type, Location, and DISCOM will enter the <strong>Telecalling Queue</strong> (status: NEW) for customer contact and Sales assignment, with one consolidated notification sent to Telecalling.
                  </p>
                </div>
              </div>

              {/* Duplicate Handling Section */}
              {validationResult.duplicateRowsCount > 0 && (
                <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4 text-amber-600" />
                      <span className="font-bold text-slate-900 text-xs">
                        {validationResult.duplicateRowsCount} Duplicate Record(s) Detected
                      </span>
                    </div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-amber-800 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={skipDuplicates}
                        onChange={(e) => setSkipDuplicates(e.target.checked)}
                        className="rounded border-amber-300 text-solar-500 focus:ring-solar-500"
                      />
                      <span>Skip duplicates (Recommended)</span>
                    </label>
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-1.5 text-[11px] pr-1">
                    {validationResult.duplicateRows.map((dup, i) => (
                      <div key={i} className="p-2 rounded-lg bg-white border border-amber-200 flex items-center justify-between text-slate-700 shadow-xs">
                        <span>Row {dup.row}: {dup.reason}</span>
                        <span className="text-amber-700 font-mono font-semibold">{dup.phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Row-Level Errors Section */}
              {validationResult.invalidRowsCount > 0 && (
                <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 space-y-3">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-rose-600" />
                    <span className="font-bold text-slate-900 text-xs">
                      {validationResult.invalidRowsCount} Invalid Row(s) (Will Be Skipped)
                    </span>
                  </div>

                  <div className="max-h-32 overflow-y-auto space-y-1.5 text-[11px] pr-1">
                    {validationResult.invalidRows.map((err, i) => (
                      <div key={i} className="p-2 rounded-lg bg-white border border-rose-200 flex items-center justify-between text-slate-700 shadow-xs">
                        <span className="font-bold text-rose-600">Row {err.row}:</span>
                        <span className="text-slate-900">{(err.errors || [err.reason || 'Validation error']).join('; ')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Excluded Columns Notice */}
              {validationResult.excludedColumns.length > 0 && (
                <div className="text-[11px] text-slate-600 p-3 rounded-lg bg-slate-50 border border-slate-200">
                  <span className="font-semibold text-slate-900">Excluded Columns ({validationResult.excludedColumns.length}): </span>
                  <span>{validationResult.excludedColumns.join(', ')}. (These will be logged in the import history report).</span>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Actions — Light Slate-50 */}
        <div className="px-6 py-4 border-t border-border bg-slate-50 flex items-center justify-between">
          <div>
            {step > 1 && (
              <button
                type="button"
                onClick={() => setStep(prev => (prev - 1) as any)}
                disabled={loading || importing}
                className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-white text-slate-700 hover:text-slate-900 border border-slate-200 text-xs font-semibold transition-colors cursor-pointer"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Back</span>
              </button>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handleRequestClose}
              disabled={loading || importing}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {step === 2 && (
              <button
                type="button"
                onClick={handleProceedToValidation}
                disabled={
                  loading ||
                  !mapping.nameColumn ||
                  !mapping.phoneColumn ||
                  !mapping.systemTypeColumn ||
                  !mapping.discomColumn ||
                  (!mapping.cityColumn && !mapping.addressColumn)
                }
                className="flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                <span>Validate & Preview</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            )}

            {step === 3 && (
              <button
                type="button"
                onClick={handleExecuteImport}
                disabled={importing || (validationResult?.validRowsCount === 0 && !skipDuplicates)}
                className="flex items-center gap-2 px-6 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
              >
                {importing && <RefreshCw className="h-4 w-4 animate-spin text-amber-700" />}
                <span>Confirm & Import Leads</span>
              </button>
            )}
          </div>
        </div>

      </div>

      {/* Unsaved Progress Discard Confirmation Dialog */}
      {showDiscardConfirm && (
        <div 
          className="fixed inset-0 z-60 bg-navy-950/80 backdrop-blur-md flex items-center justify-center p-4 animate-in fade-in duration-150"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="discard-import-dialog-title"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="bg-card border border-border/80 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4 animate-in zoom-in-95 duration-150">
            <div className="flex items-center gap-3">
              <div className="p-2.5 rounded-xl bg-amber-500/20 text-amber-400 border border-amber-500/30">
                <AlertTriangle className="h-5 w-5" />
              </div>
              <div>
                <h3 id="discard-import-dialog-title" className="text-base font-bold text-white">
                  Discard Import Progress?
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  A spreadsheet file is loaded and mapping is in progress. Closing now will discard this data without importing any leads.
                </p>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-2 border-t border-border/50">
              <button
                type="button"
                id="keep-editing-import-btn"
                onClick={() => setShowDiscardConfirm(false)}
                className="px-4 py-2 rounded-xl text-xs font-semibold text-muted-foreground hover:text-white hover:bg-secondary border border-border transition-all cursor-pointer"
              >
                Keep Editing
              </button>
              <button
                type="button"
                id="confirm-discard-import-btn"
                onClick={handleConfirmDiscard}
                className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-500 active:scale-95 shadow-md shadow-rose-600/20 transition-all cursor-pointer"
              >
                Discard & Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
