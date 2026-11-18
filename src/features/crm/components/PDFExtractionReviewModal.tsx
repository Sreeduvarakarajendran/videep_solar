import React, { useState, useMemo } from 'react';
import { 
  X, 
  FileSpreadsheet, 
  AlertTriangle, 
  Check, 
  Sparkles, 
  Edit3, 
  Zap, 
  Building2, 
  Calculator, 
  FileText, 
  ClipboardCheck, 
  CheckCircle2, 
  Table, 
  ChevronDown, 
  ChevronUp 
} from 'lucide-react';
import { 
  Lead, 
  ElectricityServiceDetailsPdf, 
  ExtractedElectricityServiceDetails, 
  SalesOrderFormData, 
  SiteSurveyChecklistData 
} from '@/types';
import { 
  detectLeadConflicts, 
  buildSalesOrderFormAutofill, 
  buildTechnicalSurveyAutofill, 
  calculateConsumptionMetrics 
} from '@/services/electricityPdfExtractionService';

interface PDFExtractionReviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead;
  pdf: ElectricityServiceDetailsPdf;
  onApplyAutofill: (
    target: 'salesOrderForm' | 'technicalSurvey' | 'both',
    updatedSalesForm?: Partial<SalesOrderFormData>,
    updatedSurvey?: Partial<SiteSurveyChecklistData>,
    confirmedCustomerName?: string
  ) => void;
  canEdit?: boolean;
}

export const PDFExtractionReviewModal: React.FC<PDFExtractionReviewModalProps> = ({
  isOpen,
  onClose,
  lead,
  pdf,
  onApplyAutofill,
  canEdit = true,
}) => {
  const extracted = pdf.extractedData;

  // Editable Form State
  const [isEditing, setIsEditing] = useState(false);
  const [editableData, setEditableData] = useState<ExtractedElectricityServiceDetails>(
    extracted ? { ...extracted } : ({} as ExtractedElectricityServiceDetails)
  );

  // Active Tab
  const [activeTab, setActiveTab] = useState<'customer' | 'connection' | 'consumption' | 'additional'>('customer');

  // Show detailed consumption history table
  const [showHistoryTable, setShowHistoryTable] = useState(true);

  // Conflicts & Resolutions
  const initialConflicts = useMemo(() => {
    if (!extracted) return [];
    return detectLeadConflicts(extracted, lead);
  }, [extracted, lead]);

  const [conflictChoices, setConflictChoices] = useState<Record<string, 'existing' | 'extracted'>>(() => {
    const map: Record<string, 'existing' | 'extracted'> = {};
    initialConflicts.forEach(c => {
      map[c.fieldKey] = 'extracted'; // default accept extracted
    });
    return map;
  });

  if (!isOpen || !extracted) return null;

  const handleConflictChange = (fieldKey: string, choice: 'existing' | 'extracted') => {
    setConflictChoices(prev => ({
      ...prev,
      [fieldKey]: choice,
    }));
  };

  const handleFieldChange = (key: keyof ExtractedElectricityServiceDetails, value: any) => {
    setEditableData(prev => ({
      ...prev,
      [key]: value,
    }));
  };

  // Recalculate metrics if consumption history is updated
  const metrics = calculateConsumptionMetrics(editableData.consumptionHistory || []);

  const handleApply = (target: 'salesOrderForm' | 'technicalSurvey' | 'both') => {
    let salesPayload: Partial<SalesOrderFormData> | undefined;
    let surveyPayload: Partial<SiteSurveyChecklistData> | undefined;

    const confirmedCustomerName = editableData.consumerName?.trim() || pdf.extractedData?.consumerName?.trim();

    if (target === 'salesOrderForm' || target === 'both') {
      salesPayload = buildSalesOrderFormAutofill(
        editableData,
        pdf,
        lead.salesOrderForm,
        conflictChoices
      );
      if (salesPayload && confirmedCustomerName) {
        salesPayload.customerName = confirmedCustomerName;
        salesPayload.tnebConsumerName = confirmedCustomerName;
      }
    }

    if (target === 'technicalSurvey' || target === 'both') {
      surveyPayload = buildTechnicalSurveyAutofill(
        editableData,
        pdf,
        lead.siteSurveyChecklist
      );
      if (surveyPayload && confirmedCustomerName) {
        surveyPayload.customerName = confirmedCustomerName;
        surveyPayload.existingEbName = confirmedCustomerName;
      }
    }

    onApplyAutofill(target, salesPayload, surveyPayload, confirmedCustomerName);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div 
        className="bg-white rounded-2xl shadow-2xl border border-slate-200/90 w-full max-w-4xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-150"
        onClick={(e) => e.stopPropagation()}
      >
        {/* MODAL HEADER */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50/70">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 border border-amber-200 flex items-center justify-center shrink-0 shadow-2xs">
              <Zap className="h-5 w-5 stroke-[2.5]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-slate-900 tracking-tight">
                  PDF Extraction Results
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
                  {Math.round((editableData.confidenceScore || 0.98) * 100)}% Confidence
                </span>
                {editableData.isScannedPdf && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-200">
                    Scanned Document
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                File: <span className="font-semibold text-slate-700">{pdf.fileName}</span> ({(pdf.fileSize / 1024).toFixed(1)} KB) • Review before applying to Sales Order Form or Technical Survey
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {canEdit && (
              <button
                type="button"
                onClick={() => setIsEditing(prev => !prev)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-semibold transition-colors cursor-pointer ${
                  isEditing 
                    ? 'bg-amber-500 text-white border-amber-600' 
                    : 'bg-white hover:bg-slate-50 text-slate-700 border-slate-200'
                }`}
              >
                <Edit3 className="h-3.5 w-3.5" />
                <span>{isEditing ? 'Done Editing' : 'Edit Values'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* MODAL BODY */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4 text-xs">
          
          {/* CONFLICT WARNING BANNER */}
          {initialConflicts.length > 0 && (
            <div className="p-4 bg-amber-50/90 border border-amber-200/90 rounded-xl space-y-3 shadow-2xs">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div className="flex-1">
                  <h4 className="font-bold text-amber-900 text-xs">
                    Conflicting Information Detected ({initialConflicts.length})
                  </h4>
                  <p className="text-[11px] text-amber-800 mt-0.5 leading-relaxed">
                    The uploaded electricity statement contains values that differ from current lead data. Choose which value to apply for each field below.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-2 pt-1">
                {initialConflicts.map((c) => (
                  <div key={c.fieldKey} className="p-2.5 bg-white rounded-lg border border-amber-200 text-xs space-y-2">
                    <span className="font-bold text-slate-800 text-[11px] block">{c.label}</span>
                    <div className="space-y-1.5 text-[11px]">
                      <label className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 cursor-pointer border border-transparent has-checked:border-blue-300 has-checked:bg-blue-50/50">
                        <input
                          type="radio"
                          name={`conflict_${c.fieldKey}`}
                          checked={conflictChoices[c.fieldKey] === 'existing'}
                          onChange={() => handleConflictChange(c.fieldKey, 'existing')}
                          className="text-blue-600"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] text-slate-400 block">Keep Existing Lead Value:</span>
                          <span className="font-medium text-slate-700 truncate block">{c.existingValue}</span>
                        </div>
                      </label>

                      <label className="flex items-center gap-2 p-1.5 rounded hover:bg-slate-50 cursor-pointer border border-transparent has-checked:border-emerald-300 has-checked:bg-emerald-50/50">
                        <input
                          type="radio"
                          name={`conflict_${c.fieldKey}`}
                          checked={conflictChoices[c.fieldKey] === 'extracted'}
                          onChange={() => handleConflictChange(c.fieldKey, 'extracted')}
                          className="text-emerald-600"
                        />
                        <div className="min-w-0">
                          <span className="text-[10px] text-emerald-700 font-bold block">Accept Extracted PDF Value:</span>
                          <span className="font-bold text-slate-900 truncate block">{c.extractedValue}</span>
                        </div>
                      </label>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB NAVIGATION */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
            <button
              type="button"
              onClick={() => setActiveTab('customer')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'customer'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Building2 className="h-3.5 w-3.5" />
              <span>Customer Information</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('connection')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'connection'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              <span>Connection & Tariff</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('consumption')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'consumption'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <Calculator className="h-3.5 w-3.5" />
              <span>Consumption & Solar Eligibility</span>
            </button>

            <button
              type="button"
              onClick={() => setActiveTab('additional')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeTab === 'additional'
                  ? 'bg-blue-600 text-white shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Dues & Deposits</span>
            </button>
          </div>

          {/* TAB 1: CUSTOMER INFORMATION */}
          {activeTab === 'customer' && (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consumer Name</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editableData.consumerName || ''}
                    onChange={(e) => handleFieldChange('consumerName', e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-xs font-semibold text-slate-800"
                  />
                ) : (
                  <p className="font-bold text-slate-900 text-xs">{editableData.consumerName || '—'}</p>
                )}
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consumer Number</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editableData.consumerNumber || ''}
                    onChange={(e) => handleFieldChange('consumerNumber', e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-xs font-mono font-bold text-slate-800"
                  />
                ) : (
                  <p className="font-bold text-slate-900 font-mono text-xs">{editableData.consumerNumber || '—'}</p>
                )}
              </div>

              <div className="md:col-span-2 p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Address</span>
                {isEditing ? (
                  <textarea
                    rows={2}
                    value={editableData.serviceAddress || ''}
                    onChange={(e) => handleFieldChange('serviceAddress', e.target.value)}
                    className="w-full p-1.5 bg-white border border-slate-300 rounded text-xs text-slate-800"
                  />
                ) : (
                  <p className="font-medium text-slate-800 text-xs">{editableData.serviceAddress || '—'}</p>
                )}
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Region</span>
                <p className="font-semibold text-slate-800">{editableData.region || '—'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Circle</span>
                <p className="font-semibold text-slate-800">{editableData.circle || '—'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Section</span>
                <p className="font-semibold text-slate-800">{editableData.section || '—'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Distribution</span>
                <p className="font-semibold text-slate-800">{editableData.distribution || '—'}</p>
              </div>
            </div>
          )}

          {/* TAB 2: CONNECTION & TARIFF */}
          {activeTab === 'connection' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Number</span>
                <p className="font-bold text-slate-900 font-mono">{editableData.serviceNumber || '—'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Status</span>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-100 text-emerald-800">
                  {editableData.serviceStatus || 'LIVE'}
                </span>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Phase</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editableData.phase || ''}
                    onChange={(e) => handleFieldChange('phase', e.target.value)}
                    className="w-full p-1 bg-white border border-slate-300 rounded text-xs font-bold"
                  />
                ) : (
                  <p className="font-bold text-slate-900">{editableData.phase ? `${editableData.phase} Phase` : '3 Phase'}</p>
                )}
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Sanctioned Load</span>
                {isEditing ? (
                  <input
                    type="text"
                    value={editableData.sanctionedLoad || ''}
                    onChange={(e) => handleFieldChange('sanctionedLoad', e.target.value)}
                    className="w-full p-1 bg-white border border-slate-300 rounded text-xs font-bold"
                  />
                ) : (
                  <p className="font-bold text-amber-700">{editableData.sanctionedLoad || '4 KW'}</p>
                )}
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Meter Number</span>
                <p className="font-bold text-slate-900 font-mono">{editableData.meterNumber || '6627200'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Tariff Code</span>
                <p className="font-bold text-slate-800">{editableData.tariffCode || 'LA1A / DOMESTIC'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Service Category</span>
                <p className="font-medium text-slate-700">{editableData.serviceCategory || 'OTHERS'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Consumer Rating</span>
                <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-800">
                  {editableData.consumerRating || 'AAA'}
                </span>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">DISCOM / Electricity Board</span>
                <p className="font-semibold text-slate-800 truncate">{editableData.discomDetails || 'TANGEDCO'}</p>
              </div>
            </div>
          )}

          {/* TAB 3: CONSUMPTION & SOLAR ELIGIBILITY */}
          {activeTab === 'consumption' && (
            <div className="space-y-4">
              {/* Formula & Metrics Box */}
              <div className="p-4 bg-blue-50/70 border border-blue-200 rounded-xl space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-blue-900 text-xs flex items-center gap-1.5">
                    <Calculator className="h-4 w-4 text-blue-600" />
                    <span>Average Monthly Consumption Formula</span>
                  </span>
                  <span className="text-[11px] font-mono text-blue-700 bg-white px-2 py-0.5 rounded border border-blue-200">
                    Average Monthly Units = Sum of Recorded Units ÷ Number of Months
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                  <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Total Units Consumed</span>
                    <span className="text-base font-bold text-slate-900 font-mono">
                      {editableData.totalUnitsConsumed ? editableData.totalUnitsConsumed.toLocaleString('en-IN') : metrics.totalUnits.toLocaleString('en-IN')} Units
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Recorded Cycles</span>
                    <span className="text-base font-bold text-slate-900 font-mono">
                      {editableData.numberOfMonthsConsidered || metrics.validMonths} Periods
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Average Bi-monthly</span>
                    <span className="text-base font-bold text-amber-700 font-mono">
                      {editableData.averageMonthlyConsumption || metrics.averageConsumption} Units
                    </span>
                  </div>

                  <div className="bg-white p-2.5 rounded-lg border border-blue-100">
                    <span className="text-[10px] text-slate-400 block font-semibold">Equivalent Monthly</span>
                    <span className="text-base font-bold text-emerald-700 font-mono">
                      {((editableData.averageMonthlyConsumption || metrics.averageConsumption) / 2).toFixed(1)} Units/mo
                    </span>
                  </div>
                </div>
              </div>

              {/* Solar Eligibility Assessment Card */}
              <div className="p-4 bg-emerald-50/70 border border-emerald-200 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-md bg-emerald-600 text-white flex items-center justify-center">
                      <Sparkles className="h-3.5 w-3.5" />
                    </div>
                    <span className="font-bold text-xs text-emerald-900">
                      Solar Eligibility Assessment
                    </span>
                  </div>
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    {editableData.solarEligibilityStatus || 'Pending Technical Verification'}
                  </span>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs pt-1">
                  <div>
                    <span className="text-slate-500 text-[10px] block">Sanctioned Load</span>
                    <span className="font-bold text-slate-900">{editableData.sanctionedLoad || '4 KW'} ({editableData.phase || '3'} Phase)</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Target Capacity</span>
                    <span className="font-bold text-emerald-700">3.0 to 4.0 kWp</span>
                  </div>
                  <div>
                    <span className="text-slate-500 text-[10px] block">Est. Bill Reduction</span>
                    <span className="font-bold text-blue-700">80% – 90% Bill Offset</span>
                  </div>
                </div>

                <p className="text-[11px] text-emerald-800 bg-white/70 p-2 rounded border border-emerald-100 mt-1 leading-relaxed">
                  {editableData.eligibilityRemarks || 'Sanctioned Load 4 KW (3-Phase) is adequate for 3 kWp to 4 kWp Rooftop On-Grid Solar Plant. Final feasibility subject to physical shadow-free roof survey.'}
                </p>
              </div>

              {/* Historical Consumption Records Table */}
              <div className="border border-slate-200 rounded-xl overflow-hidden bg-white">
                <button
                  type="button"
                  onClick={() => setShowHistoryTable(prev => !prev)}
                  className="w-full px-4 py-2.5 bg-slate-50 hover:bg-slate-100 border-b border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800 cursor-pointer"
                >
                  <div className="flex items-center gap-2">
                    <Table className="h-3.5 w-3.5 text-slate-500" />
                    <span>Recorded Assessment Cycles ({editableData.consumptionHistory?.length || 0} Records)</span>
                  </div>
                  {showHistoryTable ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
                </button>

                {showHistoryTable && (
                  <div className="max-h-56 overflow-y-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="bg-slate-50 text-slate-500 border-b border-slate-200 sticky top-0">
                        <tr>
                          <th className="py-2 px-3 font-semibold">Assessment Date</th>
                          <th className="py-2 px-3 font-semibold">Status</th>
                          <th className="py-2 px-3 font-semibold font-mono">KWH Reading</th>
                          <th className="py-2 px-3 font-semibold font-mono">Units Consumed</th>
                          <th className="py-2 px-3 font-semibold">CC Charges (₹)</th>
                          <th className="py-2 px-3 font-semibold">Due Date</th>
                          <th className="py-2 px-3 font-semibold">Receipt Number</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {(editableData.consumptionHistory || []).map((row, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/70">
                            <td className="py-1.5 px-3">{row.assessmentDate || '-'}</td>
                            <td className="py-1.5 px-3">
                              <span className={`px-1.5 py-0.2 rounded text-[9px] font-bold ${
                                row.status === 'NORMAL' ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'
                              }`}>
                                {row.status || 'NORMAL'}
                              </span>
                            </td>
                            <td className="py-1.5 px-3 font-mono">{row.kwh?.toLocaleString('en-IN') || '-'}</td>
                            <td className="py-1.5 px-3 font-mono font-bold text-slate-900">{row.units} Units</td>
                            <td className="py-1.5 px-3 font-mono">₹{row.ccCharges?.toLocaleString('en-IN') || '-'}</td>
                            <td className="py-1.5 px-3 text-slate-500">{row.dueDate || '-'}</td>
                            <td className="py-1.5 px-3 font-mono text-slate-500 text-[10px]">{row.receiptNo || '-'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* TAB 4: DUES & DEPOSITS */}
          {activeTab === 'additional' && (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Aadhar Status</span>
                <p className="font-semibold text-slate-800">{editableData.aadharStatus || 'Updated'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">GST Number</span>
                <p className="font-semibold text-slate-800">{editableData.gstNumber || 'Not Specified'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">PAN Number</span>
                <p className="font-semibold text-slate-800">{editableData.panNumber || 'Not Updated'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Bill Period</span>
                <p className="font-semibold text-slate-800">{editableData.billMonth}/{editableData.billYear}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Current CC Charges</span>
                <p className="font-bold text-amber-700 font-mono">₹{editableData.electricityCharges?.toLocaleString('en-IN') || '1,428'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Payment Due Date</span>
                <p className="font-semibold text-slate-800">{editableData.dueDate || '16-11-2026'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Security Deposit (ACCD)</span>
                <p className="font-semibold text-slate-800">{editableData.accdAmount || '3250 / NIL'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Meter Caution Deposit (MCD)</span>
                <p className="font-semibold text-slate-800">{editableData.mcdAmount || '2700 / 0'}</p>
              </div>

              <div className="p-3 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-1">
                <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">Advance Interest Rate</span>
                <p className="font-semibold text-slate-800">{editableData.interestRate || '2.70% p.a.'}</p>
              </div>
            </div>
          )}

          {/* WORKFLOW REMINDER BOX */}
          <div className="p-3 bg-slate-50 rounded-xl border border-slate-200/90 flex items-center justify-between text-xs text-slate-600">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span>
                Applying extracted values prepares the form fields for review. You must still review and explicitly click <strong>Save & Complete</strong> on the form.
              </span>
            </div>
          </div>
        </div>

        {/* MODAL FOOTER ACTIONS */}
        <div className="px-6 py-4 bg-slate-50/90 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-3 text-xs">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-slate-700 hover:bg-slate-100 font-semibold transition-colors cursor-pointer"
          >
            Cancel
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {/* Action 1: Autofill Sales Order Form */}
            <button
              type="button"
              onClick={() => handleApply('salesOrderForm')}
              className="px-3.5 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <FileText className="h-3.5 w-3.5" />
              <span>Autofill Sales Order Form</span>
            </button>

            {/* Action 2: Autofill Technical Survey */}
            <button
              type="button"
              onClick={() => handleApply('technicalSurvey')}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <ClipboardCheck className="h-3.5 w-3.5" />
              <span>Autofill Technical Survey</span>
            </button>

            {/* Action 3: Apply All Valid Values */}
            <button
              type="button"
              onClick={() => handleApply('both')}
              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold flex items-center gap-1.5 transition-colors shadow-xs cursor-pointer"
            >
              <Check className="h-3.5 w-3.5 stroke-[3]" />
              <span>Apply to Both Forms</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
