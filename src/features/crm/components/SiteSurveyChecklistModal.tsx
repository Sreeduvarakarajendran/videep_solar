import React, { useState, useEffect } from 'react';
import { 
  X, 
  Save, 
  CheckCircle2, 
  ClipboardCheck, 
  AlertCircle, 
  Loader2, 
  Calendar,
  Zap,
  Sun,
  Building,
  Camera,
  Video,
  Download,
  Maximize2
} from 'lucide-react';
import { Lead, SiteSurveyChecklistData, SiteSurveyFormStatus } from '@/types';
import { crmService } from '@/services/crmService';

interface SiteSurveyChecklistModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  currentUser: { uid: string; name: string; role?: string };
  onSuccess: (updatedLead: Lead) => void;
  canEdit?: boolean;
}

export const SiteSurveyChecklistModal: React.FC<SiteSurveyChecklistModalProps> = ({
  isOpen,
  onClose,
  lead,
  currentUser,
  onSuccess,
  canEdit = true,
}) => {
  // Active Tab: All sections or targeted sections
  const [activeSection, setActiveSection] = useState<'general' | 'electrical' | 'solar' | 'structural' | 'media'>('general');
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Header & Connection
  const [date, setDate] = useState('');
  const [location, setLocation] = useState('');
  const [district, setDistrict] = useState('');
  const [latitude, setLatitude] = useState('');
  const [longitude, setLongitude] = useState('');
  const [surveyorName, setSurveyorName] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [contactNumber, setContactNumber] = useState('');
  const [address, setAddress] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [mailId, setMailId] = useState('');
  const [consumerNo, setConsumerNo] = useState('');
  const [ebRegisteredMobileNo, setEbRegisteredMobileNo] = useState('');
  const [sanctionedLoad, setSanctionedLoad] = useState('');
  const [existingEbPhase, setExistingEbPhase] = useState('');
  const [tariffCode, setTariffCode] = useState('');
  const [circle, setCircle] = useState('');
  const [existingEbName, setExistingEbName] = useState('');
  const [proposedPlantCapacity, setProposedPlantCapacity] = useState('');
  const [nameTransfer, setNameTransfer] = useState<'Yes' | 'No' | ''>('No');
  const [loadEnhancement, setLoadEnhancement] = useState<'Yes' | 'No' | ''>('No');
  const [htLine, setHtLine] = useState<'Yes' | 'No' | ''>('No');
  const [ebPhaseEnhancement, setEbPhaseEnhancement] = useState<'Yes' | 'No' | ''>('No');
  const [propertyTaxRecent, setPropertyTaxRecent] = useState<'Yes' | 'No' | ''>('Yes');
  const [saleDeed, setSaleDeed] = useState<'Yes' | 'No' | ''>('Yes');

  // Electrical Informations
  const [voltageRN, setVoltageRN] = useState('');
  const [voltageYN, setVoltageYN] = useState('');
  const [voltageBN, setVoltageBN] = useState('');
  const [voltageNE, setVoltageNE] = useState('');

  // Solar Plant Informations
  const [solarPanelMakeWattNumbers, setSolarPanelMakeWattNumbers] = useState('');
  const [inverterMakeWattNumbers, setInverterMakeWattNumbers] = useState('');
  const [solarInverterMountingLocation, setSolarInverterMountingLocation] = useState('');
  const [acdbMountingLocation, setAcdbMountingLocation] = useState('');
  const [dcdbMountingLocation, setDcdbMountingLocation] = useState('');
  const [solarMeterBoxMountingLocation, setSolarMeterBoxMountingLocation] = useState('');
  const [noOfEarthPits, setNoOfEarthPits] = useState('');
  const [distanceArray1ToDcdb, setDistanceArray1ToDcdb] = useState('');
  const [distanceArray2ToDcdb, setDistanceArray2ToDcdb] = useState('');
  const [distanceArray3ToDcdb, setDistanceArray3ToDcdb] = useState('');
  const [distanceArray4ToDcdb, setDistanceArray4ToDcdb] = useState('');
  const [distanceDcdbToInverter, setDistanceDcdbToInverter] = useState('');
  const [distanceInverterToAcdb, setDistanceInverterToAcdb] = useState('');
  const [distanceAcdbToSolarMeter, setDistanceAcdbToSolarMeter] = useState('');
  const [distanceSolarMeterToMsb, setDistanceSolarMeterToMsb] = useState('');
  const [distanceStructureToGround, setDistanceStructureToGround] = useState('');
  const [distanceLaSpikeToGround, setDistanceLaSpikeToGround] = useState('');
  const [distanceDcSpdToGround, setDistanceDcSpdToGround] = useState('');
  const [distanceAcSpdToGround, setDistanceAcSpdToGround] = useState('');
  const [ugCableRequired, setUgCableRequired] = useState<'Yes' | 'No' | ''>('No');
  const [wifiNetworkStrength, setWifiNetworkStrength] = useState('');

  // Structural Informations
  const [typeOfRoof, setTypeOfRoof] = useState('');
  const [buildingHeight, setBuildingHeight] = useState('');
  const [roofCondition, setRoofCondition] = useState('');
  const [shadeFreeArea, setShadeFreeArea] = useState<'Yes' | 'No' | ''>('Yes');
  const [structureMaterialType, setStructureMaterialType] = useState('');
  const [accessToRoofTop, setAccessToRoofTop] = useState('');
  const [existingMaterialsOnRoof, setExistingMaterialsOnRoof] = useState('');
  const [structureHeight, setStructureHeight] = useState('');
  const [walkWay, setWalkWay] = useState<'Yes' | 'No' | ''>('No');
  const [lightingArrestorPosition, setLightingArrestorPosition] = useState('');
  const [notes, setNotes] = useState('');
  const [totalUnitsConsumed, setTotalUnitsConsumed] = useState('');
  const [numberOfMonthsConsidered, setNumberOfMonthsConsidered] = useState('');
  const [averageMonthlyConsumption, setAverageMonthlyConsumption] = useState('');
  const [solarEligibilityStatus, setSolarEligibilityStatus] = useState('');
  const [solarEligibilityRemarks, setSolarEligibilityRemarks] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  useEffect(() => {
    if (lead) {
      const existing = lead.siteSurveyChecklist;
      const salesForm = lead.salesOrderForm;
      const pdfData = lead.serviceDetailsPdf?.extractedData;

      setDate(existing?.date || new Date().toISOString().split('T')[0]);
      setLocation(existing?.location || (pdfData?.section ? pdfData.section.replace(/^[0-9]+-/, '') : lead.city || ''));
      setDistrict(existing?.district || (pdfData?.region ? pdfData.region.replace(/^[0-9]+-/, '') : lead.city || ''));
      setLatitude(existing?.latitude ? String(existing.latitude) : (lead.surveyDetails?.siteLatitude ? String(lead.surveyDetails.siteLatitude) : ''));
      setLongitude(existing?.longitude ? String(existing.longitude) : (lead.surveyDetails?.siteLongitude ? String(lead.surveyDetails.siteLongitude) : ''));
      setSurveyorName(existing?.surveyorName || lead.technicalEngineerName || currentUser.name || '');
      const primaryCustomerName =
        lead.customerDisplayName ||
        (lead.nameSource === 'EB_BILL' && lead.ebConsumerName ? lead.ebConsumerName : null) ||
        pdfData?.consumerName ||
        lead.ebConsumerName ||
        existing?.customerName ||
        salesForm?.customerName ||
        lead.contactPerson ||
        lead.name ||
        '';

      setCustomerName(primaryCustomerName);
      setContactNumber(existing?.contactNumber || salesForm?.customerContactNumber || lead.phone || '');
      setAddress(existing?.address || pdfData?.serviceAddress || salesForm?.billingAddress || lead.address || '');
      setBillingAddress(existing?.billingAddress || pdfData?.serviceAddress || salesForm?.billingAddress || lead.address || '');
      setMailId(existing?.mailId || lead.email || '');
      setConsumerNo(existing?.consumerNo || pdfData?.consumerNumber || salesForm?.tnebConsumerNumber || lead.discomDetails?.discomConsumerNumber || '');
      setEbRegisteredMobileNo(existing?.ebRegisteredMobileNo || salesForm?.tnebRegisteredMobileNumber || lead.phone || '');
      setSanctionedLoad(existing?.sanctionedLoad || pdfData?.sanctionedLoad || salesForm?.ebSanctionedLoadAndPhase || (lead.discomDetails?.sanctionedLoadKw ? `${lead.discomDetails.sanctionedLoadKw} KW` : ''));
      setExistingEbPhase(existing?.existingEbPhase || (pdfData?.phase ? `${pdfData.phase} Phase` : (salesForm?.ebSanctionedLoadAndPhase?.includes('3') ? '3 Phase' : 'Single Phase')));
      setTariffCode(existing?.tariffCode || pdfData?.tariffCode || salesForm?.tariffCode || 'LA1A/ Domestic');
      setCircle(existing?.circle || pdfData?.circle || '');
      setExistingEbName(pdfData?.consumerName || lead.ebConsumerName || existing?.existingEbName || salesForm?.tnebConsumerName || primaryCustomerName);

      setAverageMonthlyConsumption(existing?.averageMonthlyConsumption || (pdfData?.averageMonthlyConsumption ? String(pdfData.averageMonthlyConsumption) : ''));
      setTotalUnitsConsumed(existing?.totalUnitsConsumed || (pdfData?.totalUnitsConsumed ? String(pdfData.totalUnitsConsumed) : ''));
      setNumberOfMonthsConsidered(existing?.numberOfMonthsConsidered || (pdfData?.numberOfMonthsConsidered ? String(pdfData.numberOfMonthsConsidered) : ''));
      setSolarEligibilityStatus(existing?.solarEligibilityStatus || pdfData?.solarEligibilityStatus || 'Pending Technical Verification');
      setSolarEligibilityRemarks(existing?.solarEligibilityRemarks || pdfData?.eligibilityRemarks || '');
      setProposedPlantCapacity(existing?.proposedPlantCapacity || salesForm?.solarPlantCapacity || (lead.technicalConfig?.proposedCapacityKw ? `${lead.technicalConfig.proposedCapacityKw} kW` : ''));
      setNameTransfer(existing?.nameTransfer || 'No');
      setLoadEnhancement(existing?.loadEnhancement || 'No');
      setHtLine(existing?.htLine || 'No');
      setEbPhaseEnhancement(existing?.ebPhaseEnhancement || 'No');
      setPropertyTaxRecent(existing?.propertyTaxRecent || 'Yes');
      setSaleDeed(existing?.saleDeed || 'Yes');

      setVoltageRN(existing?.voltageRN || '230 V');
      setVoltageYN(existing?.voltageYN || '230 V');
      setVoltageBN(existing?.voltageBN || '230 V');
      setVoltageNE(existing?.voltageNE || '2 V');

      setSolarPanelMakeWattNumbers(existing?.solarPanelMakeWattNumbers || salesForm?.panelMakeWattsAndNos || (lead.technicalConfig?.panelBrand || ''));
      setInverterMakeWattNumbers(existing?.inverterMakeWattNumbers || salesForm?.inverterMakeAndCapacity || (lead.technicalConfig?.inverterBrand || ''));
      setSolarInverterMountingLocation(existing?.solarInverterMountingLocation || '');
      setAcdbMountingLocation(existing?.acdbMountingLocation || '');
      setDcdbMountingLocation(existing?.dcdbMountingLocation || '');
      setSolarMeterBoxMountingLocation(existing?.solarMeterBoxMountingLocation || '');
      setNoOfEarthPits(existing?.noOfEarthPits || '3');
      setDistanceArray1ToDcdb(existing?.distanceArray1ToDcdb || '');
      setDistanceArray2ToDcdb(existing?.distanceArray2ToDcdb || '');
      setDistanceArray3ToDcdb(existing?.distanceArray3ToDcdb || '');
      setDistanceArray4ToDcdb(existing?.distanceArray4ToDcdb || '');
      setDistanceDcdbToInverter(existing?.distanceDcdbToInverter || '');
      setDistanceInverterToAcdb(existing?.distanceInverterToAcdb || '');
      setDistanceAcdbToSolarMeter(existing?.distanceAcdbToSolarMeter || '');
      setDistanceSolarMeterToMsb(existing?.distanceSolarMeterToMsb || '');
      setDistanceStructureToGround(existing?.distanceStructureToGround || '');
      setDistanceLaSpikeToGround(existing?.distanceLaSpikeToGround || '');
      setDistanceDcSpdToGround(existing?.distanceDcSpdToGround || '');
      setDistanceAcSpdToGround(existing?.distanceAcSpdToGround || '');
      setUgCableRequired((existing?.ugCableRequired as any) || 'No');
      setWifiNetworkStrength(existing?.wifiNetworkStrength || 'Good (4 Bars)');

      setTypeOfRoof(existing?.typeOfRoof || salesForm?.structureRoofTop || 'Roof top');
      setBuildingHeight(existing?.buildingHeight || 'G+1 (20 Feet)');
      setRoofCondition(existing?.roofCondition || 'Good RCC slab');
      setShadeFreeArea(existing?.shadeFreeArea || 'Yes');
      setStructureMaterialType(existing?.structureMaterialType || 'HDGI 80 Micron');
      setAccessToRoofTop(existing?.accessToRoofTop || 'Staircase');
      setExistingMaterialsOnRoof(existing?.existingMaterialsOnRoof || 'None');
      setStructureHeight(existing?.structureHeight || 'South: 6 Feet, North: 8 Feet');
      setWalkWay(existing?.walkWay ? (typeof existing.walkWay === 'boolean' ? (existing.walkWay ? 'Yes' : 'No') : (existing.walkWay as 'Yes' | 'No')) : 'No');
      setLightingArrestorPosition(existing?.lightingArrestorPosition || 'Highest point parapet');
      setNotes(existing?.notes || '');
      setErrorMessage(null);
    }
  }, [lead, isOpen]);

  if (!isOpen || !lead) return null;

  const currentStatus: SiteSurveyFormStatus = lead.siteSurveyFormStatus || 'NOT_STARTED';

  const handleSave = async (targetStatus: SiteSurveyFormStatus) => {
    setErrorMessage(null);
    setIsSubmitting(true);

    try {
      const payload: Partial<SiteSurveyChecklistData> = {
        date: date.trim(),
        location: location.trim(),
        district: district.trim(),
        latitude: latitude.trim(),
        longitude: longitude.trim(),
        surveyorName: surveyorName.trim(),
        customerName: customerName.trim(),
        contactNumber: contactNumber.trim(),
        address: address.trim(),
        billingAddress: billingAddress.trim(),
        mailId: mailId.trim(),
        consumerNo: consumerNo.trim(),
        ebRegisteredMobileNo: ebRegisteredMobileNo.trim(),
        sanctionedLoad: sanctionedLoad.trim(),
        existingEbPhase: existingEbPhase.trim(),
        tariffCode: tariffCode.trim(),
        circle: circle.trim(),
        existingEbName: existingEbName.trim(),
        proposedPlantCapacity: proposedPlantCapacity.trim(),
        nameTransfer,
        loadEnhancement,
        htLine,
        ebPhaseEnhancement,
        propertyTaxRecent,
        saleDeed,

        voltageRN: voltageRN.trim(),
        voltageYN: voltageYN.trim(),
        voltageBN: voltageBN.trim(),
        voltageNE: voltageNE.trim(),

        solarPanelMakeWattNumbers: solarPanelMakeWattNumbers.trim(),
        inverterMakeWattNumbers: inverterMakeWattNumbers.trim(),
        solarInverterMountingLocation: solarInverterMountingLocation.trim(),
        acdbMountingLocation: acdbMountingLocation.trim(),
        dcdbMountingLocation: dcdbMountingLocation.trim(),
        solarMeterBoxMountingLocation: solarMeterBoxMountingLocation.trim(),
        noOfEarthPits: noOfEarthPits.trim(),
        distanceArray1ToDcdb: distanceArray1ToDcdb.trim(),
        distanceArray2ToDcdb: distanceArray2ToDcdb.trim(),
        distanceArray3ToDcdb: distanceArray3ToDcdb.trim(),
        distanceArray4ToDcdb: distanceArray4ToDcdb.trim(),
        distanceDcdbToInverter: distanceDcdbToInverter.trim(),
        distanceInverterToAcdb: distanceInverterToAcdb.trim(),
        distanceAcdbToSolarMeter: distanceAcdbToSolarMeter.trim(),
        distanceSolarMeterToMsb: distanceSolarMeterToMsb.trim(),
        distanceStructureToGround: distanceStructureToGround.trim(),
        distanceLaSpikeToGround: distanceLaSpikeToGround.trim(),
        distanceDcSpdToGround: distanceDcSpdToGround.trim(),
        distanceAcSpdToGround: distanceAcSpdToGround.trim(),
        ugCableRequired,
        wifiNetworkStrength: wifiNetworkStrength.trim(),

        typeOfRoof: typeOfRoof.trim(),
        buildingHeight: buildingHeight.trim(),
        roofCondition: roofCondition.trim(),
        shadeFreeArea,
        structureMaterialType: structureMaterialType.trim(),
        accessToRoofTop: accessToRoofTop.trim(),
        existingMaterialsOnRoof: existingMaterialsOnRoof.trim(),
        structureHeight: structureHeight.trim(),
        walkWay,
        lightingArrestorPosition: lightingArrestorPosition.trim(),
        notes: notes.trim(),

        serviceDetailsPdfId: lead.serviceDetailsPdf?.id,
        serviceDetailsPdfName: lead.serviceDetailsPdf?.fileName,
        averageMonthlyConsumption: averageMonthlyConsumption.trim(),
        totalUnitsConsumed: totalUnitsConsumed.trim(),
        numberOfMonthsConsidered: numberOfMonthsConsidered.trim(),
        solarEligibilityStatus: solarEligibilityStatus.trim(),
        solarEligibilityRemarks: solarEligibilityRemarks.trim(),
      };

      const updatedLead = await crmService.saveSiteSurveyChecklist(
        lead.id,
        payload,
        targetStatus,
        currentUser
      );

      onSuccess(updatedLead);
      onClose();
    } catch (err: unknown) {
      console.error('Error saving Site Survey Checklist:', err);
      setErrorMessage(err instanceof Error ? err.message : 'Failed to save Site Survey Checklist.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getStatusBadge = (st: SiteSurveyFormStatus) => {
    switch (st) {
      case 'COMPLETED':
        return 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30';
      case 'SUBMITTED':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
      case 'IN_PROGRESS':
        return 'bg-purple-500/20 text-purple-300 border-purple-500/30';
      case 'VISIT_SCHEDULED':
        return 'bg-sky-500/20 text-sky-300 border-sky-500/30';
      case 'DRAFT':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      default:
        return 'bg-secondary text-muted-foreground border-border';
    }
  };

  return (
    <div 
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-fade-in overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-survey-modal-title"
    >
      <div className="relative w-full max-w-5xl bg-card border border-border rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden my-auto text-foreground">
        
        {/* Header */}
        <div className="px-6 py-4 border-b border-border bg-card/90 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-purple-500/20 text-purple-400 border border-purple-500/30">
              <ClipboardCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 id="site-survey-modal-title" className="text-base font-bold text-foreground underline underline-offset-4 decoration-purple-500">
                  SITE SURVEY CHECK LIST
                </h2>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getStatusBadge(currentStatus)}`}>
                  {currentStatus.replace('_', ' ')}
                </span>
                <span className="text-xs text-muted-foreground font-mono">
                  ({lead.leadNumber})
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground">
                Phase 3 — Site Survey Checklist Form (Filled by Technical Engineer)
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

        {/* Section Navigation Tabs */}
        <div className="px-6 border-b border-border bg-secondary/30 flex items-center gap-3 text-xs overflow-x-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveSection('general')}
            className={`py-2.5 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              activeSection === 'general'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Calendar className="h-3.5 w-3.5" />
            <span>General & Connection</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('electrical')}
            className={`py-2.5 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              activeSection === 'electrical'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Zap className="h-3.5 w-3.5" />
            <span>Electrical Informations</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('solar')}
            className={`py-2.5 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              activeSection === 'solar'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Solar Plant Informations</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('structural')}
            className={`py-2.5 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              activeSection === 'structural'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Building className="h-3.5 w-3.5" />
            <span>Structural Informations</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSection('media')}
            className={`py-2.5 border-b-2 font-semibold transition-colors flex items-center gap-1.5 ${
              activeSection === 'media'
                ? 'border-purple-500 text-purple-400'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            <Camera className="h-3.5 w-3.5" />
            <span>Survey Media (4 Photos + 1 Video)</span>
          </button>
        </div>

        {/* Error Alert */}
        {errorMessage && (
          <div className="mx-6 mt-4 p-3 bg-rose-500/15 border border-rose-500/30 rounded-xl flex items-center gap-2 text-xs text-rose-300 shrink-0">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* EB PDF Connection & Consumption Banner */}
        {lead.serviceDetailsPdf && (
          <div className="mx-6 mt-3 p-3 bg-purple-50 border border-purple-200 rounded-xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs shrink-0">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 text-purple-600 shrink-0" />
              <div>
                <span className="font-bold text-slate-900">
                  Electricity Service PDF Attached: {lead.serviceDetailsPdf.fileName}
                </span>
                <span className="text-[11px] text-slate-600 block">
                  Consumer: <span className="font-mono font-bold text-slate-800">{consumerNo || '—'}</span> • Sanctioned: <span className="font-semibold text-slate-800">{sanctionedLoad || '—'}</span> • Avg: <span className="font-bold text-purple-700">{averageMonthlyConsumption ? `${averageMonthlyConsumption} Units` : '—'}</span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                {solarEligibilityStatus || 'Pending Technical Verification'}
              </span>
            </div>
          </div>
        )}

        {/* Strictly Separated Dual Location Comparison Banner */}
        {(lead.salesLocation || lead.salesPersonGps || lead.siteLocation || (latitude && longitude)) && (
          <div className="mx-6 mt-3 grid grid-cols-1 md:grid-cols-2 gap-2 text-xs shrink-0">
            <div className="p-2.5 bg-amber-50 border border-amber-200 rounded-xl space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-amber-950">1. Sales Person Location (Read-Only Reference)</span>
                {(lead.salesLocation || lead.salesPersonGps) && (
                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 border border-amber-300 text-[10px] font-bold">
                    {lead.salesLocation?.captureMethod || lead.salesPersonGps?.captureMethod || (lead.salesPersonGps?.isManual ? 'MANUAL' : 'GPS')}
                  </span>
                )}
              </div>
              {(lead.salesLocation || lead.salesPersonGps) ? (
                <div className="text-[11px] text-slate-700 font-mono flex items-center justify-between gap-2">
                  <span>
                    {lead.salesLocation?.latitude ?? lead.salesPersonGps?.latitude}, {lead.salesLocation?.longitude ?? lead.salesPersonGps?.longitude}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${lead.salesLocation?.latitude ?? lead.salesPersonGps?.latitude},${lead.salesLocation?.longitude ?? lead.salesPersonGps?.longitude}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 font-sans font-semibold hover:underline"
                  >
                    Map ↗
                  </a>
                </div>
              ) : (
                <span className="text-[11px] text-slate-500">Not captured by Sales Person</span>
              )}
            </div>

            <div className="p-2.5 bg-purple-50 border border-purple-200 rounded-xl space-y-0.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-purple-950">2. Technical Site Survey Location (Actual Site)</span>
                {(lead.siteLocation || (latitude && longitude)) && (
                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-300 text-[10px] font-bold">
                    {lead.siteLocation?.captureMethod || lead.siteSurveyChecklist?.captureMethod || 'GPS'}
                  </span>
                )}
              </div>
              {(lead.siteLocation || (latitude && longitude)) ? (
                <div className="text-[11px] text-slate-700 font-mono flex items-center justify-between gap-2">
                  <span>
                    {lead.siteLocation?.latitude ?? latitude}, {lead.siteLocation?.longitude ?? longitude}
                    {(lead.siteLocation?.accuracyMeters ?? lead.surveyDetails?.locationAccuracyMeters) !== undefined
                      ? ` (±${lead.siteLocation?.accuracyMeters ?? lead.surveyDetails?.locationAccuracyMeters}m)`
                      : ''}
                  </span>
                  <a
                    href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                      `${lead.siteLocation?.latitude ?? latitude},${lead.siteLocation?.longitude ?? longitude}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-purple-700 font-sans font-semibold hover:underline"
                  >
                    Map ↗
                  </a>
                </div>
              ) : (
                <span className="text-[11px] text-slate-500">Pending Site Survey GPS capture</span>
              )}
            </div>
          </div>
        )}

        {/* Form Body */}
        <div className="p-6 overflow-y-auto space-y-6 flex-1">
          
          {/* TAB 1: GENERAL & CONNECTION */}
          {activeSection === 'general' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="surveyDate" className="block text-xs font-semibold text-foreground mb-1">Date</label>
                  <input
                    id="surveyDate"
                    type="date"
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyLocation" className="block text-xs font-semibold text-foreground mb-1">Location</label>
                  <input
                    id="surveyLocation"
                    type="text"
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Polachery"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyDistrict" className="block text-xs font-semibold text-foreground mb-1">District</label>
                  <input
                    id="surveyDistrict"
                    type="text"
                    value={district}
                    onChange={(e) => setDistrict(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Chengalpattu"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="surveyLatitude" className="block text-xs font-semibold text-foreground mb-1">Latitude</label>
                  <input
                    id="surveyLatitude"
                    type="text"
                    value={latitude}
                    onChange={(e) => setLatitude(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 12.8399"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="surveyLongitude" className="block text-xs font-semibold text-foreground mb-1">Longitude</label>
                  <input
                    id="surveyLongitude"
                    type="text"
                    value={longitude}
                    onChange={(e) => setLongitude(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 80.1812"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="surveyorName" className="block text-xs font-semibold text-foreground mb-1">Surveyor Name</label>
                  <input
                    id="surveyorName"
                    type="text"
                    value={surveyorName}
                    onChange={(e) => setSurveyorName(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Rajesh Kumar"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border">
                <div>
                  <label htmlFor="surveyCustomerName" className="block text-xs font-semibold text-foreground mb-1">
                    Customer Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="surveyCustomerName"
                    type="text"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyContactNumber" className="block text-xs font-semibold text-foreground mb-1">
                    Contact Number <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="surveyContactNumber"
                    type="text"
                    value={contactNumber}
                    onChange={(e) => setContactNumber(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="surveyAddress" className="block text-xs font-semibold text-foreground mb-1">
                    Address <span className="text-rose-400">*</span>
                  </label>
                  <textarea
                    id="surveyAddress"
                    rows={2}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none resize-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyBillingAddress" className="block text-xs font-semibold text-foreground mb-1">Billing Address</label>
                  <textarea
                    id="surveyBillingAddress"
                    rows={2}
                    value={billingAddress}
                    onChange={(e) => setBillingAddress(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none resize-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="surveyMailId" className="block text-xs font-semibold text-foreground mb-1">Mail id</label>
                  <input
                    id="surveyMailId"
                    type="email"
                    value={mailId}
                    onChange={(e) => setMailId(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyConsumerNo" className="block text-xs font-semibold text-foreground mb-1">
                    Consumer No <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="surveyConsumerNo"
                    type="text"
                    value={consumerNo}
                    onChange={(e) => setConsumerNo(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none font-mono"
                  />
                </div>
                <div>
                  <label htmlFor="surveyEbMobileNo" className="block text-xs font-semibold text-foreground mb-1">EB Registered Mobile No</label>
                  <input
                    id="surveyEbMobileNo"
                    type="text"
                    value={ebRegisteredMobileNo}
                    onChange={(e) => setEbRegisteredMobileNo(e.target.value)}
                    disabled={!canEdit}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="surveySanctionedLoad" className="block text-xs font-semibold text-foreground mb-1">Sanctioned Load</label>
                  <input
                    id="surveySanctionedLoad"
                    type="text"
                    value={sanctionedLoad}
                    onChange={(e) => setSanctionedLoad(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 10 KW"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyExistingEbPhase" className="block text-xs font-semibold text-foreground mb-1">Existing EB Phase</label>
                  <input
                    id="surveyExistingEbPhase"
                    type="text"
                    value={existingEbPhase}
                    onChange={(e) => setExistingEbPhase(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 3 Phase"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyTariffCode" className="block text-xs font-semibold text-foreground mb-1">Tariff code</label>
                  <input
                    id="surveyTariffCode"
                    type="text"
                    value={tariffCode}
                    onChange={(e) => setTariffCode(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. LA1A"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="surveyCircle" className="block text-xs font-semibold text-foreground mb-1">Circle</label>
                  <input
                    id="surveyCircle"
                    type="text"
                    value={circle}
                    onChange={(e) => setCircle(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. South Circle"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyExistingEbName" className="block text-xs font-semibold text-foreground mb-1">Existing EB Name</label>
                  <input
                    id="surveyExistingEbName"
                    type="text"
                    value={existingEbName}
                    onChange={(e) => setExistingEbName(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Manoj K & Lavanya V"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="surveyProposedPlantCapacity" className="block text-xs font-semibold text-foreground mb-1">
                    Proposed plant capacity <span className="text-rose-400">*</span>
                  </label>
                  <input
                    id="surveyProposedPlantCapacity"
                    type="text"
                    value={proposedPlantCapacity}
                    onChange={(e) => setProposedPlantCapacity(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 5 kw"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none font-bold text-solar-400"
                  />
                </div>
              </div>

              {/* Yes / No Toggles from Form */}
              <div className="pt-3 border-t border-border">
                <h4 className="text-xs font-bold text-foreground mb-2">Checklist Verifications (Yes / No)</h4>
                <div className="grid grid-cols-2 md:grid-cols-3 gap-3 text-xs">
                  {[
                    { label: 'Name Transfer', val: nameTransfer, set: setNameTransfer },
                    { label: 'Load enhancement', val: loadEnhancement, set: setLoadEnhancement },
                    { label: 'HT Line', val: htLine, set: setHtLine },
                    { label: 'EB Phase Enhancement', val: ebPhaseEnhancement, set: setEbPhaseEnhancement },
                    { label: 'Property tax (Recent)', val: propertyTaxRecent, set: setPropertyTaxRecent },
                    { label: 'Sale deed', val: saleDeed, set: setSaleDeed },
                  ].map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border">
                      <span className="font-medium text-foreground">{item.label}</span>
                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => canEdit && item.set('Yes')}
                          disabled={!canEdit}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                            item.val === 'Yes' ? 'bg-purple-500 text-white' : 'bg-secondary text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          Yes
                        </button>
                        <button
                          type="button"
                          onClick={() => canEdit && item.set('No')}
                          disabled={!canEdit}
                          className={`px-2 py-0.5 rounded text-[10px] font-bold transition-colors ${
                            item.val === 'No' ? 'bg-slate-600 text-white' : 'bg-secondary text-muted-foreground hover:text-foreground'
                          }`}
                        >
                          No
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: ELECTRICAL INFORMATIONS */}
          {activeSection === 'electrical' && (
            <div className="space-y-4">
              <div className="p-3 bg-purple-500/10 border border-purple-500/20 rounded-xl flex items-center gap-2 text-xs text-purple-300">
                <Zap className="h-4 w-4 shrink-0 text-purple-400" />
                <span>
                  Measure and record Phase-to-Neutral and Neutral-to-Earth voltages at the main distribution board.
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="p-4 bg-secondary/30 border border-border rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-foreground">Phase-to-Neutral Voltages</h4>
                  
                  <div>
                    <label htmlFor="voltageRN" className="block text-xs font-semibold text-foreground mb-1">Voltage R-N :</label>
                    <input
                      id="voltageRN"
                      type="text"
                      value={voltageRN}
                      onChange={(e) => setVoltageRN(e.target.value)}
                      disabled={!canEdit}
                      placeholder="e.g. 230 V"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="voltageYN" className="block text-xs font-semibold text-foreground mb-1">Voltage Y-N :</label>
                    <input
                      id="voltageYN"
                      type="text"
                      value={voltageYN}
                      onChange={(e) => setVoltageYN(e.target.value)}
                      disabled={!canEdit}
                      placeholder="e.g. 232 V"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                    />
                  </div>

                  <div>
                    <label htmlFor="voltageBN" className="block text-xs font-semibold text-foreground mb-1">Voltage B-N :</label>
                    <input
                      id="voltageBN"
                      type="text"
                      value={voltageBN}
                      onChange={(e) => setVoltageBN(e.target.value)}
                      disabled={!canEdit}
                      placeholder="e.g. 228 V"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                    />
                  </div>
                </div>

                <div className="p-4 bg-secondary/30 border border-border rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-foreground">Neutral-to-Earth Voltage</h4>
                  
                  <div>
                    <label htmlFor="voltageNE" className="block text-xs font-semibold text-foreground mb-1">Voltage N-E :</label>
                    <input
                      id="voltageNE"
                      type="text"
                      value={voltageNE}
                      onChange={(e) => setVoltageNE(e.target.value)}
                      disabled={!canEdit}
                      placeholder="e.g. 1.8 V (should be < 2V)"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                    />
                  </div>

                  <p className="text-[11px] text-muted-foreground pt-4">
                    Ideal N-E voltage should remain below 2.0V to ensure inverter safety and prevent grounding faults during peak solar generation.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: SOLAR PLANT INFORMATIONS */}
          {activeSection === 'solar' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="solarPanelMake" className="block text-xs font-semibold text-foreground mb-1">
                    Solar Panel Make, Watt & Numbers :
                  </label>
                  <input
                    id="solarPanelMake"
                    type="text"
                    value={solarPanelMakeWattNumbers}
                    onChange={(e) => setSolarPanelMakeWattNumbers(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Waaree 540W Mono PERC - 10 Nos"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="inverterMake" className="block text-xs font-semibold text-foreground mb-1">
                    Inverter Make, Watt & Numbers(On grid/ Off grid/Hybrid) :
                  </label>
                  <input
                    id="inverterMake"
                    type="text"
                    value={inverterMakeWattNumbers}
                    onChange={(e) => setInverterMakeWattNumbers(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Deye 5kW On-Grid 3 Phase - 1 No"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              {/* Mounting Locations */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border">
                <div>
                  <label htmlFor="inverterLocation" className="block text-xs font-semibold text-foreground mb-1">
                    Solar inverter mounting location :
                  </label>
                  <input
                    id="inverterLocation"
                    type="text"
                    value={solarInverterMountingLocation}
                    onChange={(e) => setSolarInverterMountingLocation(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Staircase Headroom Wall (Shaded)"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="acdbLocation" className="block text-xs font-semibold text-foreground mb-1">ACDB Mounting Location :</label>
                  <input
                    id="acdbLocation"
                    type="text"
                    value={acdbMountingLocation}
                    onChange={(e) => setAcdbMountingLocation(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Next to Inverter"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="dcdbLocation" className="block text-xs font-semibold text-foreground mb-1">DCDB Mounting Location :</label>
                  <input
                    id="dcdbLocation"
                    type="text"
                    value={dcdbMountingLocation}
                    onChange={(e) => setDcdbMountingLocation(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Near Solar Array Column"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="solarMeterBoxLocation" className="block text-xs font-semibold text-foreground mb-1">Solar Meter Box Mounting Location :</label>
                  <input
                    id="solarMeterBoxLocation"
                    type="text"
                    value={solarMeterBoxMountingLocation}
                    onChange={(e) => setSolarMeterBoxMountingLocation(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Main EB Meter Cabinet"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="noOfEarthPits" className="block text-xs font-semibold text-foreground mb-1">No Of Earth pits :</label>
                  <input
                    id="noOfEarthPits"
                    type="text"
                    value={noOfEarthPits}
                    onChange={(e) => setNoOfEarthPits(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 3 (AC, DC, LA)"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              {/* Distances Section */}
              <div className="pt-2 border-t border-border">
                <h4 className="text-xs font-bold text-foreground mb-2">Cable Distances & Dimensions</h4>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
                  {[
                    { label: 'Array 1 to DCDB', val: distanceArray1ToDcdb, set: setDistanceArray1ToDcdb },
                    { label: 'Array 2 to DCDB', val: distanceArray2ToDcdb, set: setDistanceArray2ToDcdb },
                    { label: 'Array 3 to DCDB', val: distanceArray3ToDcdb, set: setDistanceArray3ToDcdb },
                    { label: 'Array 4 to DCDB', val: distanceArray4ToDcdb, set: setDistanceArray4ToDcdb },
                    { label: 'DCDB to Inverter', val: distanceDcdbToInverter, set: setDistanceDcdbToInverter },
                    { label: 'Inverter to ACDB', val: distanceInverterToAcdb, set: setDistanceInverterToAcdb },
                    { label: 'ACDB to Solar Meter', val: distanceAcdbToSolarMeter, set: setDistanceAcdbToSolarMeter },
                    { label: 'Solar Meter to MSB', val: distanceSolarMeterToMsb, set: setDistanceSolarMeterToMsb },
                    { label: 'Structure to Ground', val: distanceStructureToGround, set: setDistanceStructureToGround },
                    { label: 'LA Spike to Ground', val: distanceLaSpikeToGround, set: setDistanceLaSpikeToGround },
                    { label: 'DC SPD to Ground', val: distanceDcSpdToGround, set: setDistanceDcSpdToGround },
                    { label: 'AC SPD to Ground', val: distanceAcSpdToGround, set: setDistanceAcSpdToGround },
                  ].map((f, i) => (
                    <div key={i}>
                      <label className="block text-[10px] font-semibold text-muted-foreground mb-0.5">{f.label}</label>
                      <input
                        type="text"
                        value={f.val}
                        onChange={(e) => f.set(e.target.value)}
                        disabled={!canEdit}
                        placeholder="e.g. 15 Mtr"
                        className="w-full px-2 py-1 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                      />
                    </div>
                  ))}
                </div>
              </div>

              {/* Additional Cable & Connectivity */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 border-t border-border">
                <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-xs font-semibold text-foreground">UG Cable Required :</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => canEdit && setUgCableRequired('Yes')}
                      disabled={!canEdit}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        ugCableRequired === 'Yes' ? 'bg-purple-500 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => canEdit && setUgCableRequired('No')}
                      disabled={!canEdit}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        ugCableRequired === 'No' ? 'bg-slate-600 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="wifiStrength" className="block text-xs font-semibold text-foreground mb-1">WIFI Network Strength :</label>
                  <input
                    id="wifiStrength"
                    type="text"
                    value={wifiNetworkStrength}
                    onChange={(e) => setWifiNetworkStrength(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. -65 dBm / 3 Bars (Required for Solar Inverter Dongle)"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: STRUCTURAL INFORMATIONS */}
          {activeSection === 'structural' && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="typeOfRoof" className="block text-xs font-semibold text-foreground mb-1">
                    Type of Roof : Roof top / Sheet roof
                  </label>
                  <input
                    id="typeOfRoof"
                    type="text"
                    value={typeOfRoof}
                    onChange={(e) => setTypeOfRoof(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. RCC Roof top"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="buildingHeight" className="block text-xs font-semibold text-foreground mb-1">Building Height :</label>
                  <input
                    id="buildingHeight"
                    type="text"
                    value={buildingHeight}
                    onChange={(e) => setBuildingHeight(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. 2 Floors / 22 Feet"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
                <div>
                  <label htmlFor="roofCondition" className="block text-xs font-semibold text-foreground mb-1">Roof Condition :</label>
                  <input
                    id="roofCondition"
                    type="text"
                    value={roofCondition}
                    onChange={(e) => setRoofCondition(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Excellent / Water-proofed"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-xs font-semibold text-foreground">Shade free Area :</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => canEdit && setShadeFreeArea('Yes')}
                      disabled={!canEdit}
                      className={`px-2.5 py-0.5 rounded text-xs font-bold transition-colors ${
                        shadeFreeArea === 'Yes' ? 'bg-purple-500 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => canEdit && setShadeFreeArea('No')}
                      disabled={!canEdit}
                      className={`px-2.5 py-0.5 rounded text-xs font-bold transition-colors ${
                        shadeFreeArea === 'No' ? 'bg-slate-600 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="structureMaterialType" className="block text-xs font-semibold text-foreground mb-1">Structure Material Type :</label>
                  <input
                    id="structureMaterialType"
                    type="text"
                    value={structureMaterialType}
                    onChange={(e) => setStructureMaterialType(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Hot Dip Galvanized Iron"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="accessToRoofTop" className="block text-xs font-semibold text-foreground mb-1">Access to Roof top :</label>
                  <input
                    id="accessToRoofTop"
                    type="text"
                    value={accessToRoofTop}
                    onChange={(e) => setAccessToRoofTop(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Internal Staircase"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div>
                  <label htmlFor="existingMaterialsOnRoof" className="block text-xs font-semibold text-foreground mb-1">Existing materials on Roof :</label>
                  <input
                    id="existingMaterialsOnRoof"
                    type="text"
                    value={existingMaterialsOnRoof}
                    onChange={(e) => setExistingMaterialsOnRoof(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Water tank, solar water heater"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="structureHeight" className="block text-xs font-semibold text-foreground mb-1">Structure Height :</label>
                  <input
                    id="structureHeight"
                    type="text"
                    value={structureHeight}
                    onChange={(e) => setStructureHeight(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. South: 6 Feet, North: 8 Feet"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="flex items-center justify-between p-2 rounded-lg bg-secondary/30 border border-border">
                  <span className="text-xs font-semibold text-foreground">Walk way :</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => canEdit && setWalkWay('Yes')}
                      disabled={!canEdit}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        walkWay === 'Yes' ? 'bg-purple-500 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      Yes
                    </button>
                    <button
                      type="button"
                      onClick={() => canEdit && setWalkWay('No')}
                      disabled={!canEdit}
                      className={`px-3 py-1 rounded text-xs font-bold transition-colors ${
                        walkWay === 'No' ? 'bg-slate-600 text-white' : 'bg-secondary text-muted-foreground'
                      }`}
                    >
                      No
                    </button>
                  </div>
                </div>

                <div>
                  <label htmlFor="lightingArrestorPosition" className="block text-xs font-semibold text-foreground mb-1">Lighting Arrestor Position :</label>
                  <input
                    id="lightingArrestorPosition"
                    type="text"
                    value={lightingArrestorPosition}
                    onChange={(e) => setLightingArrestorPosition(e.target.value)}
                    disabled={!canEdit}
                    placeholder="e.g. Northeast Corner Parapet Spike"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="surveyNotes" className="block text-xs font-semibold text-foreground mb-1">
                  Site Survey Additional Remarks & Observations:
                </label>
                <textarea
                  id="surveyNotes"
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  disabled={!canEdit}
                  placeholder="Record shadow patterns, civil foundation requirements, DISCOM meter box feasibility..."
                  className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none resize-none"
                />
              </div>
            </div>
          )}

          {/* TAB 5: SURVEY MEDIA (4 PHOTOS + 1 VIDEO) */}
          {activeSection === 'media' && (
            <div className="space-y-6">
              {/* Photos Section */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Camera className="h-4 w-4 text-purple-400" />
                    <span>Four Mandatory Photographs</span>
                  </h4>
                  <span className="text-xs font-semibold text-purple-400">
                    {(lead.siteSurveyChecklist?.mediaSubmission?.photos?.length || lead.surveyDetails?.sitePhotoUrls?.length || 0)} of 4 Uploaded
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {[
                    { slot: 1, title: '1. Rooftop Structure & Panorama', desc: 'Roof area, type and orientation' },
                    { slot: 2, title: '2. Shadow Analysis & Obstacles', desc: 'Parapet, water tanks, tree shades' },
                    { slot: 3, title: '3. EB Meter Board & MSB', desc: 'TNEB meter, consumer number & service board' },
                    { slot: 4, title: '4. Inverter & Earthing Pit', desc: 'Inverter wall & earth pit ground area' },
                  ].map((s) => {
                    const mediaPhotos = lead.siteSurveyChecklist?.mediaSubmission?.photos || [];
                    const photoItem = mediaPhotos.find((p) => p.slot === s.slot);
                    const fallbackUrl = (lead.surveyDetails?.sitePhotoUrls || lead.siteSurveyChecklist?.photos || [])[s.slot - 1];
                    const url = photoItem?.url || fallbackUrl;

                    return (
                      <div key={s.slot} className="rounded-xl border border-border p-3 bg-secondary/20 flex flex-col justify-between">
                        <div>
                          <div className="flex items-center justify-between mb-1.5">
                            <span className="text-[11px] font-bold text-foreground">Slot {s.slot}</span>
                            {url ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                <CheckCircle2 className="h-3 w-3" />
                                <span>Uploaded</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded-full border border-amber-500/20">
                                <AlertCircle className="h-3 w-3" />
                                <span>Missing</span>
                              </span>
                            )}
                          </div>
                          <p className="text-xs font-semibold text-foreground line-clamp-1">{s.title}</p>
                          <p className="text-[10px] text-muted-foreground line-clamp-1 mb-2.5">{s.desc}</p>
                        </div>

                        {url ? (
                          <div className="relative group rounded-lg overflow-hidden border border-border bg-black aspect-video flex items-center justify-center">
                            <img src={url} alt={s.title} className="w-full h-full object-cover group-hover:scale-105 transition-transform" />
                            <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-2">
                              <button
                                type="button"
                                onClick={() => setLightboxUrl(url)}
                                className="p-2 rounded-full bg-purple-600 text-white hover:bg-purple-500 transition-colors shadow-lg"
                                title="Enlarge"
                              >
                                <Maximize2 className="h-4 w-4" />
                              </button>
                              <a
                                href={url}
                                target="_blank"
                                rel="noopener noreferrer"
                                download
                                className="p-2 rounded-full bg-secondary text-foreground hover:bg-secondary/80 transition-colors shadow-lg"
                                title="Download"
                              >
                                <Download className="h-4 w-4" />
                              </a>
                            </div>
                          </div>
                        ) : (
                          <div className="rounded-lg border border-dashed border-border bg-secondary/10 aspect-video flex flex-col items-center justify-center text-muted-foreground text-[11px] gap-1 p-2">
                            <Camera className="h-6 w-6 opacity-40" />
                            <span>Photo pending</span>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Video Section */}
              <div className="pt-2 border-t border-border">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-muted-foreground flex items-center gap-2">
                    <Video className="h-4 w-4 text-purple-400" />
                    <span>Rooftop Walk-Around Video (1 Required)</span>
                  </h4>
                  {lead.siteSurveyChecklist?.mediaSubmission?.video?.url || (lead.surveyDetails as any)?.siteVideoUrls?.[0] || lead.siteSurveyChecklist?.videos?.[0] ? (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-emerald-400">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Video Verified</span>
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-400">
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Video Pending</span>
                    </span>
                  )}
                </div>

                {(() => {
                  const videoUrl = lead.siteSurveyChecklist?.mediaSubmission?.video?.url || (lead.surveyDetails as any)?.siteVideoUrls?.[0] || lead.siteSurveyChecklist?.videos?.[0];
                  if (!videoUrl) {
                    return (
                      <div className="rounded-xl border border-dashed border-border bg-secondary/10 p-6 text-center flex flex-col items-center justify-center gap-2 text-muted-foreground">
                        <Video className="h-8 w-8 opacity-40 text-purple-400" />
                        <p className="text-xs font-semibold text-foreground">No Video Uploaded</p>
                        <p className="text-[11px] text-muted-foreground">Technician has not uploaded the rooftop walk-around video for this site survey.</p>
                      </div>
                    );
                  }

                  return (
                    <div className="bg-secondary/30 border border-border rounded-xl p-4 flex flex-col sm:flex-row gap-4 items-start">
                      <div className="w-full sm:w-2/3 rounded-xl overflow-hidden border border-border bg-black shadow-md">
                        <video controls preload="metadata" className="w-full max-h-[300px] aspect-video object-contain bg-black">
                          <source src={videoUrl} type="video/mp4" />
                          Your browser does not support HTML5 video.
                        </video>
                      </div>
                      <div className="w-full sm:w-1/3 space-y-3">
                        <h5 className="text-xs font-bold text-foreground">Rooftop Sweep & Cable Run</h5>
                        <p className="text-[11px] text-muted-foreground">Streamed directly from Cloud Storage without local download.</p>
                        <a
                          href={videoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center gap-2 w-full px-3 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-semibold shadow-sm transition-all"
                        >
                          <Download className="h-3.5 w-3.5" />
                          <span>Download Video</span>
                        </a>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {/* Lightbox for single photo view */}
              {lightboxUrl && (
                <div 
                  className="fixed inset-0 z-70 bg-black/95 flex items-center justify-center p-4 animate-fade-in"
                  onClick={() => setLightboxUrl(null)}
                >
                  <button
                    type="button"
                    onClick={() => setLightboxUrl(null)}
                    className="absolute top-4 right-4 p-2 rounded-full bg-white/20 text-white hover:bg-white/40 transition-colors"
                  >
                    <X className="h-6 w-6" />
                  </button>
                  <img src={lightboxUrl} alt="Survey Enlarge" className="max-h-[90vh] max-w-[90vw] object-contain rounded-lg shadow-2xl" />
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-border bg-card/90 flex items-center justify-between shrink-0">
          <div className="text-xs text-muted-foreground">
            {lead.siteSurveyUpdatedAt && (
              <span>Last survey updated: {new Date(lead.siteSurveyUpdatedAt).toLocaleString('en-IN')}</span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-medium transition-colors"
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
                  className="flex items-center gap-1.5 px-5 py-2 rounded-xl bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold shadow-lg shadow-purple-900/30 transition-all cursor-pointer disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <CheckCircle2 className="h-4 w-4" />
                  )}
                  <span>Validate & Complete Phase 3</span>
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
};
