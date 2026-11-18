import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  CheckCircle2, 
  FileText, 
  AlertCircle, 
  Loader2,
  Info,
  Sparkles,
  MapPin,
  Navigation
} from 'lucide-react';
import { Lead, SalesOrderFormData, SalesOrderFormStatus, GeoLocationRecord } from '@/types';
import { crmService } from '@/services/crmService';

interface SalesOrderFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  currentUser: { uid: string; name: string; role?: string };
  onSuccess: (updatedLead: Lead) => void;
  canEdit?: boolean;
}

export const SalesOrderFormModal: React.FC<SalesOrderFormModalProps> = ({
  isOpen,
  onClose,
  lead,
  currentUser,
  onSuccess,
  canEdit = true,
}) => {
  // Form fields matching Image 1: Sales Order Form
  const [customerName, setCustomerName] = useState('');
  const [customerContactNumber, setCustomerContactNumber] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [tnebConsumerName, setTnebConsumerName] = useState('');
  const [tnebConsumerNumber, setTnebConsumerNumber] = useState('');
  const [tnebRegisteredMobileNumber, setTnebRegisteredMobileNumber] = useState('');
  const [ebSanctionedLoadAndPhase, setEbSanctionedLoadAndPhase] = useState('');
  const [tariffCode, setTariffCode] = useState('');
  const [averageUnitsPerMonth, setAverageUnitsPerMonth] = useState('');
  const [solarPlantCapacity, setSolarPlantCapacity] = useState('');
  const [expectedUnitsProducedPerMonth, setExpectedUnitsProducedPerMonth] = useState('');
  const [expectedBimonthlyBill, setExpectedBimonthlyBill] = useState('');
  const [panelMakeWattsAndNos, setPanelMakeWattsAndNos] = useState('');
  const [inverterMakeAndCapacity, setInverterMakeAndCapacity] = useState('');
  const [structureRoofTop, setStructureRoofTop] = useState('');
  const [totalProjectCost, setTotalProjectCost] = useState('');
  const [subsidy, setSubsidy] = useState('');
  const [notes, setNotes] = useState('');
  const [totalUnitsConsumed, setTotalUnitsConsumed] = useState('');
  const [numberOfMonthsConsidered, setNumberOfMonthsConsidered] = useState('');
  const [solarEligibilityStatus, setSolarEligibilityStatus] = useState('');
  const [solarEligibilityRemarks, setSolarEligibilityRemarks] = useState('');

  // Sales Person Location (synchronized live from Mobile App or Desktop manual/GPS input)
  const [salesLatitude, setSalesLatitude] = useState('');
  const [salesLongitude, setSalesLongitude] = useState('');
  const [salesAccuracyMeters, setSalesAccuracyMeters] = useState<number | undefined>(undefined);
  const [salesCapturedAt, setSalesCapturedAt] = useState('');
  const [salesCaptureMethod, setSalesCaptureMethod] = useState<'GPS' | 'MANUAL' | ''>('');
  const [salesCapturedBy, setSalesCapturedBy] = useState('');
  const [salesCapturedByName, setSalesCapturedByName] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Autofill helper from attached PDF
  const handleAutofillFromPdf = () => {
    if (!lead?.serviceDetailsPdf?.extractedData) return;
    const ext = lead.serviceDetailsPdf.extractedData;
    if (ext.consumerName) setCustomerName(ext.consumerName);
    if (ext.consumerName) setTnebConsumerName(ext.consumerName);
    if (ext.consumerNumber) setTnebConsumerNumber(ext.consumerNumber);
    if (ext.serviceAddress) setBillingAddress(ext.serviceAddress);
    if (ext.sanctionedLoad) {
      setEbSanctionedLoadAndPhase(`${ext.sanctionedLoad}, ${ext.phase || '3'} Phase`);
    }
    if (ext.tariffCode) setTariffCode(ext.tariffCode);
    if (ext.averageMonthlyConsumption) {
      setAverageUnitsPerMonth(`${ext.averageMonthlyConsumption} Units (Bi-monthly) / ${(ext.averageMonthlyConsumption / 2).toFixed(1)} Units/mo`);
    }
    if (ext.totalUnitsConsumed) setTotalUnitsConsumed(String(ext.totalUnitsConsumed));
    if (ext.numberOfMonthsConsidered) setNumberOfMonthsConsidered(String(ext.numberOfMonthsConsidered));
    if (ext.solarEligibilityStatus) setSolarEligibilityStatus(ext.solarEligibilityStatus);
    if (ext.eligibilityRemarks) setSolarEligibilityRemarks(ext.eligibilityRemarks);
  };

  useEffect(() => {
    if (lead) {
      const existing = lead.salesOrderForm;
      const pdfData = lead.serviceDetailsPdf?.extractedData;

      const primaryCustomerName =
        lead.customerDisplayName ||
        (lead.nameSource === 'EB_BILL' && lead.ebConsumerName ? lead.ebConsumerName : null) ||
        pdfData?.consumerName ||
        lead.ebConsumerName ||
        existing?.customerName ||
        lead.contactPerson ||
        lead.name ||
        '';

      setCustomerName(primaryCustomerName);
      setCustomerContactNumber(existing?.customerContactNumber || lead.phone || '');
      setBillingAddress(existing?.billingAddress || pdfData?.serviceAddress || lead.address || '');
      setTnebConsumerName(pdfData?.consumerName || lead.ebConsumerName || existing?.tnebConsumerName || primaryCustomerName);
      setTnebConsumerNumber(existing?.tnebConsumerNumber || pdfData?.consumerNumber || lead.discomDetails?.discomConsumerNumber || '');
      setTnebRegisteredMobileNumber(existing?.tnebRegisteredMobileNumber || lead.phone || '');
      setEbSanctionedLoadAndPhase(
        existing?.ebSanctionedLoadAndPhase || 
        (pdfData?.sanctionedLoad ? `${pdfData.sanctionedLoad}, ${pdfData.phase || '3'} Phase` : '') ||
        (lead.discomDetails?.sanctionedLoadKw ? `${lead.discomDetails.sanctionedLoadKw} KW` : '')
      );
      setTariffCode(existing?.tariffCode || pdfData?.tariffCode || lead.discomDetails?.serviceConnectionNumber || 'LA1A/ Domestic');
      setAverageUnitsPerMonth(
        existing?.averageUnitsPerMonth || 
        (pdfData?.averageMonthlyConsumption ? `${pdfData.averageMonthlyConsumption} Units (Bi-monthly) / ${(pdfData.averageMonthlyConsumption / 2).toFixed(1)} Units/mo` : '') ||
        (lead.discomDetails?.avgMonthlyUnits ? `${lead.discomDetails.avgMonthlyUnits} Units` : '')
      );
      setTotalUnitsConsumed(existing?.totalUnitsConsumed || (pdfData?.totalUnitsConsumed ? String(pdfData.totalUnitsConsumed) : ''));
      setNumberOfMonthsConsidered(existing?.numberOfMonthsConsidered || (pdfData?.numberOfMonthsConsidered ? String(pdfData.numberOfMonthsConsidered) : ''));
      setSolarEligibilityStatus(existing?.solarEligibilityStatus || pdfData?.solarEligibilityStatus || 'Pending Technical Verification');
      setSolarEligibilityRemarks(existing?.solarEligibilityRemarks || pdfData?.eligibilityRemarks || '');

      setSolarPlantCapacity(
        existing?.solarPlantCapacity || 
        (lead.technicalConfig?.proposedCapacityKw ? `${lead.technicalConfig.proposedCapacityKw} kW` : (lead.capacityKw ? `${lead.capacityKw} kW` : ''))
      );
      setExpectedUnitsProducedPerMonth(existing?.expectedUnitsProducedPerMonth || '');
      setExpectedBimonthlyBill(existing?.expectedBimonthlyBill || '');
      setPanelMakeWattsAndNos(
        existing?.panelMakeWattsAndNos || 
        (lead.technicalConfig?.panelBrand ? `${lead.technicalConfig.panelBrand} ${lead.technicalConfig.panelWattage || ''}W` : '')
      );
      setInverterMakeAndCapacity(
        existing?.inverterMakeAndCapacity || 
        (lead.technicalConfig?.inverterBrand ? `${lead.technicalConfig.inverterBrand} ${lead.technicalConfig.inverterCapacityKw || ''}kW` : '')
      );
      setStructureRoofTop(existing?.structureRoofTop || (lead.roofAnalysisRemarks || ''));
      setTotalProjectCost(existing?.totalProjectCost || (lead.estimatedValue ? `₹${lead.estimatedValue.toLocaleString('en-IN')}` : ''));
      setSubsidy(existing?.subsidy || (lead.regulatoryConfig?.subsidyAmountEstimated ? `₹${lead.regulatoryConfig.subsidyAmountEstimated}` : ''));
      setNotes(existing?.notes || '');

      const loc = lead.salesLocation || existing?.salesLocation || (lead.salesPersonGps ? {
        latitude: Number(lead.salesPersonGps.latitude),
        longitude: Number(lead.salesPersonGps.longitude),
        accuracyMeters: lead.salesPersonGps.accuracyMeters,
        capturedAt: lead.salesPersonGps.capturedAt,
        capturedBy: lead.salesPersonGps.capturedBy,
        capturedByName: lead.salesPersonGps.capturedByName,
        captureMethod: (lead.salesPersonGps.captureMethod || (lead.salesPersonGps.isManual ? 'MANUAL' : 'GPS')) as 'GPS' | 'MANUAL',
      } : undefined);
      setSalesLatitude(loc?.latitude !== undefined && !isNaN(Number(loc.latitude)) ? String(loc.latitude) : '');
      setSalesLongitude(loc?.longitude !== undefined && !isNaN(Number(loc.longitude)) ? String(loc.longitude) : '');
      setSalesAccuracyMeters(loc?.accuracyMeters);
      setSalesCapturedAt(loc?.capturedAt || '');
      setSalesCaptureMethod(loc?.captureMethod || '');
      setSalesCapturedBy(loc?.capturedBy || '');
      setSalesCapturedByName(loc?.capturedByName || '');

      setErrorMessage(null);
    }
  }, [lead, isOpen]);

  // Keep Sales Person Location fields synchronized automatically whenever Firestore listener updates the lead
  useEffect(() => {
    if (!lead || !isOpen) return;
    const loc = lead.salesLocation || lead.salesOrderForm?.salesLocation || (lead.salesPersonGps ? {
      latitude: Number(lead.salesPersonGps.latitude),
      longitude: Number(lead.salesPersonGps.longitude),
      accuracyMeters: lead.salesPersonGps.accuracyMeters,
      capturedAt: lead.salesPersonGps.capturedAt,
      capturedBy: lead.salesPersonGps.capturedBy,
      capturedByName: lead.salesPersonGps.capturedByName,
      captureMethod: (lead.salesPersonGps.captureMethod || (lead.salesPersonGps.isManual ? 'MANUAL' : 'GPS')) as 'GPS' | 'MANUAL',
    } : undefined);
    if (loc && loc.latitude !== undefined && loc.longitude !== undefined) {
      setSalesLatitude(String(loc.latitude));
      setSalesLongitude(String(loc.longitude));
      setSalesAccuracyMeters(loc.accuracyMeters);
      setSalesCapturedAt(loc.capturedAt || '');
      setSalesCaptureMethod(loc.captureMethod || 'GPS');
      setSalesCapturedBy(loc.capturedBy || '');
      setSalesCapturedByName(loc.capturedByName || '');
    }
  }, [
    isOpen,
    lead?.salesLocation?.latitude,
    lead?.salesLocation?.longitude,
    lead?.salesLocation?.capturedAt,
    lead?.salesOrderForm?.salesLocation?.latitude,
    lead?.salesOrderForm?.salesLocation?.longitude,
    lead?.salesPersonGps?.latitude,
    lead?.salesPersonGps?.longitude,
  ]);

  if (!isOpen || !lead) return null;

  const currentStatus: SalesOrderFormStatus = lead.salesOrderFormStatus || 'NOT_STARTED';

  const handleSave = async (targetStatus: SalesOrderFormStatus) => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const latTrim = salesLatitude.trim();
      const lngTrim = salesLongitude.trim();
      let salesLocation: GeoLocationRecord | undefined;
      if (latTrim || lngTrim) {
        const latNum = Number(latTrim);
        const lngNum = Number(lngTrim);
        if (!latTrim || !lngTrim || isNaN(latNum) || isNaN(lngNum) || (latNum === 0 && lngNum === 0)) {
          throw new Error('Sales Person Location Latitude and Longitude must be valid non-zero numeric coordinates.');
        }
        salesLocation = {
          latitude: latNum,
          longitude: lngNum,
          accuracyMeters: salesAccuracyMeters,
          capturedAt: salesCapturedAt || new Date().toISOString(),
          capturedBy: salesCapturedBy || currentUser.uid,
          capturedByName: salesCapturedByName || currentUser.name,
          captureMethod: salesCaptureMethod || 'MANUAL',
          addressLabel: `${lead.city || ''}${lead.state ? `, ${lead.state}` : ''}`,
        };
      }

      const payload: Partial<SalesOrderFormData> = {
        customerName: customerName.trim(),
        customerContactNumber: customerContactNumber.trim(),
        billingAddress: billingAddress.trim(),
        tnebConsumerName: tnebConsumerName.trim(),
        tnebConsumerNumber: tnebConsumerNumber.trim(),
        tnebRegisteredMobileNumber: tnebRegisteredMobileNumber.trim(),
        ebSanctionedLoadAndPhase: ebSanctionedLoadAndPhase.trim(),
        tariffCode: tariffCode.trim(),
        averageUnitsPerMonth: averageUnitsPerMonth.trim(),
        solarPlantCapacity: solarPlantCapacity.trim(),
        expectedUnitsProducedPerMonth: expectedUnitsProducedPerMonth.trim(),
        expectedBimonthlyBill: expectedBimonthlyBill.trim(),
        panelMakeWattsAndNos: panelMakeWattsAndNos.trim(),
        inverterMakeAndCapacity: inverterMakeAndCapacity.trim(),
        structureRoofTop: structureRoofTop.trim(),
        totalProjectCost: totalProjectCost.trim(),
        subsidy: subsidy.trim(),
        notes: notes.trim(),
        totalUnitsConsumed: totalUnitsConsumed.trim(),
        numberOfMonthsConsidered: numberOfMonthsConsidered.trim(),
        solarEligibilityStatus: solarEligibilityStatus.trim(),
        solarEligibilityRemarks: solarEligibilityRemarks.trim(),
        serviceDetailsPdfId: lead.serviceDetailsPdf?.id,
        serviceDetailsPdfName: lead.serviceDetailsPdf?.fileName,
        ...(salesLocation ? { salesLocation } : {}),
      };

      const updatedLead = await crmService.saveSalesOrderForm(
        lead.id,
        payload,
        targetStatus,
        currentUser
      );

      onSuccess(updatedLead);
      onClose();
    } catch (err: unknown) {
      console.error('Error saving Sales Order Form:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save Sales Order Form.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (st: SalesOrderFormStatus) => {
    switch (st) {
      case 'COMPLETED':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'SUBMITTED':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'DRAFT':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'NEEDS_CORRECTION':
        return 'bg-rose-500/20 text-rose-300 border-rose-500/30';
      default:
        return 'bg-secondary text-muted-foreground border-border';
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="sales-order-form-title"
    >
      <div className="relative w-full max-w-4xl bg-card border border-border rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto text-foreground">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-solar-500/20 text-solar-400 border border-solar-500/30">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="sales-order-form-title" className="text-base font-bold text-foreground underline underline-offset-4 decoration-solar-500">
                  Sales Order Form
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(currentStatus)}`}>
                  {currentStatus.replace('_', ' ')}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  ({lead.leadNumber})
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Phase 2 — Customer Details Form (Filled by Sales Executive)
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            title="Close (Esc)"
            aria-label="Close dialog"
            className="p-1.5 rounded-lg text-slate-500 hover:text-slate-900 bg-slate-100 hover:bg-rose-100 hover:text-rose-600 border border-slate-200 transition-all cursor-pointer shadow-sm active:scale-95"
          >
            <X className="h-5 w-5" strokeWidth={2.5} />
          </button>
        </div>

        {/* Informative Notice */}
        <div className="bg-amber-500/10 border-b border-amber-500/20 px-6 py-2 flex items-center gap-2 text-xs text-amber-300">
          <Info className="h-4 w-4 shrink-0 text-amber-400" />
          <span>
            <strong>Phase 2 Customer Intake:</strong> Completing this form records customer specifications from the paper form. It does <em>not</em> create an actual billing Sales Order until a quotation is prepared and accepted.
          </span>
        </div>

        {/* Electricity Service Details PDF Autofill Alert Banner */}
        {lead.serviceDetailsPdf && (
          <div className="mx-6 mt-3 p-3 bg-blue-50 border border-blue-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500 shrink-0" />
              <div>
                <span className="font-bold text-slate-900">
                  Electricity Service PDF Attached: {lead.serviceDetailsPdf.fileName}
                </span>
                <span className="text-[11px] text-slate-500 block">
                  Consumer: <span className="font-mono font-bold text-slate-800">{lead.serviceDetailsPdf.extractedData?.consumerNumber || '—'}</span> • Sanctioned: <span className="font-semibold text-slate-800">{lead.serviceDetailsPdf.extractedData?.sanctionedLoad || '—'}</span> • Avg: <span className="font-semibold text-amber-700">{lead.serviceDetailsPdf.extractedData?.averageMonthlyConsumption || '—'} Units</span>
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={handleAutofillFromPdf}
              className="px-3 py-1.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-lg text-xs transition-colors shrink-0 shadow-2xs cursor-pointer"
            >
              Autofill from PDF
            </button>
          </div>
        )}

        {/* Error Alert */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center gap-2 text-xs text-rose-300">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Form Body: Reproducing Image 1 in Table/Card Layout */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          {/* Dedicated Sales Person Location Section (Synced automatically from Mobile App) */}
          <div className="border border-amber-300/70 bg-amber-50/60 rounded-xl p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-amber-200/80 pb-2">
              <div className="flex items-center gap-2">
                <Navigation className="h-4 w-4 text-amber-600" />
                <h3 className="text-xs font-bold text-amber-950 uppercase tracking-wider">
                  Sales Person Location
                </h3>
                {salesCaptureMethod && (
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                    salesCaptureMethod === 'MANUAL'
                      ? 'bg-orange-100 text-orange-800 border-orange-300'
                      : 'bg-emerald-100 text-emerald-800 border-emerald-300'
                  }`}>
                    Capture Method: {salesCaptureMethod}
                  </span>
                )}
              </div>
              {salesLatitude && salesLongitude && !isNaN(Number(salesLatitude)) && !isNaN(Number(salesLongitude)) && (
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salesLatitude},${salesLongitude}`)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-white hover:bg-amber-100 text-amber-900 border border-amber-300 rounded-lg text-[11px] font-bold"
                >
                  <MapPin className="h-3 w-3" />
                  <span>View on Map ↗</span>
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label htmlFor="salesLocationLatitude" className="block text-xs font-semibold text-slate-800 mb-1">
                  Latitude
                </label>
                <input
                  id="salesLocationLatitude"
                  type="text"
                  value={salesLatitude}
                  onChange={(e) => {
                    setSalesLatitude(e.target.value);
                    setSalesCaptureMethod('MANUAL');
                    setSalesAccuracyMeters(undefined);
                    setSalesCapturedAt(new Date().toISOString());
                    setSalesCapturedBy(currentUser.uid);
                    setSalesCapturedByName(currentUser.name);
                  }}
                  disabled={!canEdit}
                  placeholder="Synced automatically when captured on Mobile App"
                  className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono text-slate-900 focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>
              <div>
                <label htmlFor="salesLocationLongitude" className="block text-xs font-semibold text-slate-800 mb-1">
                  Longitude
                </label>
                <input
                  id="salesLocationLongitude"
                  type="text"
                  value={salesLongitude}
                  onChange={(e) => {
                    setSalesLongitude(e.target.value);
                    setSalesCaptureMethod('MANUAL');
                    setSalesAccuracyMeters(undefined);
                    setSalesCapturedAt(new Date().toISOString());
                    setSalesCapturedBy(currentUser.uid);
                    setSalesCapturedByName(currentUser.name);
                  }}
                  disabled={!canEdit}
                  placeholder="Synced automatically when captured on Mobile App"
                  className="w-full px-3 py-1.5 bg-white border border-amber-300 rounded-lg text-xs font-mono text-slate-900 focus:ring-1 focus:ring-amber-500 outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-700">
              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-200/70">
                <span className="text-slate-500 block text-[10px] font-semibold">GPS Accuracy</span>
                <span className="font-mono font-bold text-slate-900">
                  {salesAccuracyMeters !== undefined ? `±${salesAccuracyMeters} meters` : (salesCaptureMethod === 'MANUAL' ? 'Manual Entry' : 'Not recorded')}
                </span>
              </div>
              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-200/70">
                <span className="text-slate-500 block text-[10px] font-semibold">Location Captured At</span>
                <span className="font-semibold text-slate-900">
                  {salesCapturedAt ? new Date(salesCapturedAt).toLocaleString('en-IN') : 'Pending capture'}
                </span>
              </div>
              <div className="bg-white/80 rounded-lg px-2.5 py-1.5 border border-amber-200/70">
                <span className="text-slate-500 block text-[10px] font-semibold">Capture Method</span>
                <span className="font-bold text-slate-900">
                  {salesCaptureMethod || 'Pending'}{salesCapturedByName ? ` (${salesCapturedByName})` : ''}
                </span>
              </div>
            </div>
          </div>

          <div className="border border-border/80 rounded-xl overflow-hidden divide-y divide-border/60 bg-secondary/20">

            {/* Row 1: Customer Name */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="customerName" className="text-xs font-semibold text-foreground">
                Customer Name : <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <input
                  id="customerName"
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Manoj K"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 2: Customer Contact Number */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="customerContactNumber" className="text-xs font-semibold text-foreground">
                Customer Contact Number <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <input
                  id="customerContactNumber"
                  type="text"
                  value={customerContactNumber}
                  onChange={(e) => setCustomerContactNumber(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 9677260669"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 3: Billing Address */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-start">
              <label htmlFor="billingAddress" className="text-xs font-semibold text-foreground pt-1">
                Billing Address <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <textarea
                  id="billingAddress"
                  rows={2}
                  value={billingAddress}
                  onChange={(e) => setBillingAddress(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Villa No : 54, DABC Gardenia, Polachery, Vandalur-600127"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none resize-none"
                />
              </div>
            </div>

            {/* Row 4: TNEB Consumer Name */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="tnebConsumerName" className="text-xs font-semibold text-foreground">
                TNEB Consumer Name
              </label>
              <div className="md:col-span-2">
                <input
                  id="tnebConsumerName"
                  type="text"
                  value={tnebConsumerName}
                  onChange={(e) => setTnebConsumerName(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Manoj K and Lavanya V"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 5: TNEB Consumer Number */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="tnebConsumerNumber" className="text-xs font-semibold text-foreground">
                TNEB Consumer Number <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <input
                  id="tnebConsumerNumber"
                  type="text"
                  value={tnebConsumerNumber}
                  onChange={(e) => setTnebConsumerNumber(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 095780101519"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none font-mono"
                />
              </div>
            </div>

            {/* Row 6: TNEB Registered Mobile Number */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="tnebRegisteredMobileNumber" className="text-xs font-semibold text-foreground">
                TNEB Registered Mobile Number
              </label>
              <div className="md:col-span-2">
                <input
                  id="tnebRegisteredMobileNumber"
                  type="text"
                  value={tnebRegisteredMobileNumber}
                  onChange={(e) => setTnebRegisteredMobileNumber(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 9677260669"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 7: EB Sanctioned Load & Phase */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="ebSanctionedLoadAndPhase" className="text-xs font-semibold text-foreground">
                EB Sanctioned Load & Phase <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <input
                  id="ebSanctionedLoadAndPhase"
                  type="text"
                  value={ebSanctionedLoadAndPhase}
                  onChange={(e) => setEbSanctionedLoadAndPhase(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 3 Phase, 10 KW"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 8: Tariff Code */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="tariffCode" className="text-xs font-semibold text-foreground">
                Tariff Code
              </label>
              <div className="md:col-span-2">
                <input
                  id="tariffCode"
                  type="text"
                  value={tariffCode}
                  onChange={(e) => setTariffCode(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. LA1A/ Domestic"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 9: Average Units / Month */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="averageUnitsPerMonth" className="text-xs font-semibold text-foreground">
                Average Units / Month
              </label>
              <div className="md:col-span-2">
                <input
                  id="averageUnitsPerMonth"
                  type="text"
                  value={averageUnitsPerMonth}
                  onChange={(e) => setAverageUnitsPerMonth(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 395 Units"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 9a: Recorded Consumption History & Cycles (From EB PDF) */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center bg-slate-50/50">
              <label className="text-xs font-semibold text-slate-700">
                EB Total Units & Billing Months
              </label>
              <div className="md:col-span-2 flex items-center gap-2">
                <input
                  type="text"
                  value={totalUnitsConsumed ? `${totalUnitsConsumed} Total Units` : ''}
                  onChange={(e) => setTotalUnitsConsumed(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 9441 Total Units"
                  className="flex-1 px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none"
                />
                <input
                  type="text"
                  value={numberOfMonthsConsidered ? `${numberOfMonthsConsidered} Months / Periods` : ''}
                  onChange={(e) => setNumberOfMonthsConsidered(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 12 Periods"
                  className="flex-1 px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none"
                />
              </div>
            </div>

            {/* Row 9b: Solar Eligibility Status & Remarks */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-start bg-slate-50/50">
              <label className="text-xs font-semibold text-slate-700 pt-1">
                Solar Eligibility Assessment
              </label>
              <div className="md:col-span-2 space-y-1.5">
                <div className="flex items-center gap-2">
                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                    {solarEligibilityStatus || 'Pending Technical Verification'}
                  </span>
                  <span className="text-[10px] text-slate-400">
                    Formula: Avg Units ÷ Bi-monthly Cycle
                  </span>
                </div>
                <input
                  type="text"
                  value={solarEligibilityRemarks}
                  onChange={(e) => setSolarEligibilityRemarks(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Eligibility Remarks (e.g. 4 KW sanctioned load adequate for 3–4 kWp system)"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground outline-none"
                />
              </div>
            </div>

            {/* Row 10: Solar Plant Capacity */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="solarPlantCapacity" className="text-xs font-semibold text-foreground">
                Solar Plant Capacity <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <input
                  id="solarPlantCapacity"
                  type="text"
                  value={solarPlantCapacity}
                  onChange={(e) => setSolarPlantCapacity(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 5 kw"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none font-semibold text-solar-400"
                />
              </div>
            </div>

            {/* Row 11: Expected Units produced per month */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="expectedUnitsProducedPerMonth" className="text-xs font-semibold text-foreground">
                Expected Units produced per month
              </label>
              <div className="md:col-span-2">
                <input
                  id="expectedUnitsProducedPerMonth"
                  type="text"
                  value={expectedUnitsProducedPerMonth}
                  onChange={(e) => setExpectedUnitsProducedPerMonth(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 675 Units"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 12: Expected Bimonthly bill */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="expectedBimonthlyBill" className="text-xs font-semibold text-foreground">
                Expected Bimonthly bill
              </label>
              <div className="md:col-span-2">
                <input
                  id="expectedBimonthlyBill"
                  type="text"
                  value={expectedBimonthlyBill}
                  onChange={(e) => setExpectedBimonthlyBill(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 450 /-"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 13: Panel Make,Watts & No's */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="panelMakeWattsAndNos" className="text-xs font-semibold text-foreground">
                Panel Make,Watts & No's
              </label>
              <div className="md:col-span-2">
                <input
                  id="panelMakeWattsAndNos"
                  type="text"
                  value={panelMakeWattsAndNos}
                  onChange={(e) => setPanelMakeWattsAndNos(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Adani/ Vikram/ Waree -8 No's"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 14: Inverter Make & Capacity */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="inverterMakeAndCapacity" className="text-xs font-semibold text-foreground">
                Inverter Make & Capacity
              </label>
              <div className="md:col-span-2">
                <input
                  id="inverterMakeAndCapacity"
                  type="text"
                  value={inverterMakeAndCapacity}
                  onChange={(e) => setInverterMakeAndCapacity(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Deye / Luminous – 1 No (Single Phase)"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 15: Structure- Roof Top */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="structureRoofTop" className="text-xs font-semibold text-foreground">
                Structure- Roof Top
              </label>
              <div className="md:col-span-2">
                <input
                  id="structureRoofTop"
                  type="text"
                  value={structureRoofTop}
                  onChange={(e) => setStructureRoofTop(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Elevated Structure, South: 6 Feet, North: 8 Feet"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Row 16: Total Project cost */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-start">
              <label htmlFor="totalProjectCost" className="text-xs font-semibold text-foreground pt-1">
                Total Project cost <span className="text-rose-400">*</span>
              </label>
              <div className="md:col-span-2">
                <textarea
                  id="totalProjectCost"
                  rows={2}
                  value={totalProjectCost}
                  onChange={(e) => setTotalProjectCost(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. 3,25,000/- Including GST Civil,Stucture,EB Commissiong charges are included"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none resize-none font-medium"
                />
              </div>
            </div>

            {/* Row 17: Subsidy */}
            <div className="grid grid-cols-1 md:grid-cols-3 p-3 gap-2 items-center">
              <label htmlFor="subsidy" className="text-xs font-semibold text-foreground">
                Subsidy
              </label>
              <div className="md:col-span-2">
                <input
                  id="subsidy"
                  type="text"
                  value={subsidy}
                  onChange={(e) => setSubsidy(e.target.value)}
                  disabled={!canEdit}
                  placeholder="e.g. Rs. 1,00,000 /- ( 78,000+22,000)"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

          </div>

          {/* Internal Conversation / Sales Notes */}
          <div className="pt-2">
            <label htmlFor="notes" className="block text-xs font-semibold text-muted-foreground mb-1">
              Internal Conversation & Customer Requirement Notes:
            </label>
            <textarea
              id="notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!canEdit}
              placeholder="Record customer discussion highlights, preferred site survey timings, or special requirements..."
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-solar-500 outline-none resize-none"
            />
          </div>
        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-card/90 flex items-center justify-between shrink-0">
          <div className="text-xs text-muted-foreground">
            {lead.salesOrderFormUpdatedAt && (
              <span>Last updated: {new Date(lead.salesOrderFormUpdatedAt).toLocaleString('en-IN')}</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-medium transition-colors cursor-pointer"
            >
              Cancel
            </button>

            {canEdit && (
              <>
                <button
                  type="button"
                  onClick={() => handleSave('DRAFT')}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-amber-500/20 text-amber-300 hover:bg-amber-500/30 border border-amber-500/30 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Save className="h-4 w-4" />
                  )}
                  <span>Save Draft</span>
                </button>

                <button
                  type="button"
                  onClick={() => handleSave('COMPLETED')}
                  disabled={isSubmitting}
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-solar-500 hover:bg-solar-400 text-navy-950 text-xs font-bold shadow-lg shadow-solar-500/20 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Validate & Complete Phase 2</span>
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
