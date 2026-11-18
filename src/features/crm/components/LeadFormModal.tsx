import React, { useState, useEffect } from 'react';
import { 
  X, 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Flame, 
  IndianRupee, 
  Sun, 
  MessageSquare,
  AlertCircle,
  Loader2,
  Upload,
  FileText,
  Zap,
  ChevronDown,
  ChevronUp,
  CheckCircle2,
} from 'lucide-react';
import { 
  Lead, 
  LeadSource, 
  LeadStatus, 
  LeadTemperature, 
  LeadPriority, 
  UserProfile,
  ElectricityServiceDetailsPdf,
  SalesOrderFormData,
} from '@/types';
import { crmService, CreateLeadInput } from '@/services/crmService';
import { pincodeService } from '@/services/pincodeService';
import {
  validateElectricityDocumentFile,
  extractElectricityServiceDetailsFromPdf,
} from '@/services/electricityPdfExtractionService';

interface LeadFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (lead: Lead) => void;
  organizationId: string;
  currentUser: { uid: string; name: string; role?: string };
  teamMembers: UserProfile[];
  initialData?: Lead | null;
}

const SOURCES: LeadSource[] = [
  'Website',
  'Referral',
  'Walk-in',
  'Exhibition',
  'Govt Subsidy Portal',
  'Cold Call',
  'Partner',
  'Digital Ads',
  'Other',
];

const STATUSES: LeadStatus[] = [
  'NEW',
  'ASSIGNED',
  'CONTACTED',
  'FOLLOW_UP',
  'QUALIFIED',
  'OPPORTUNITY',
  'WON',
  'LOST',
  'CLOSED',
];

const TEMPERATURES: LeadTemperature[] = ['COLD', 'WARM', 'HOT'];
const PRIORITIES: LeadPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  organizationId,
  currentUser,
  teamMembers,
  initialData,
}) => {
  const isEditing = Boolean(initialData);

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Surat');
  const [state, setState] = useState('Gujarat');
  const [pincode, setPincode] = useState('395006');
  const [source, setSource] = useState<LeadSource>('Govt Subsidy Portal');
  const [productInterest, setProductInterest] = useState('Rooftop Solar - Commercial');
  const [requirement, setRequirement] = useState('');
  const [estimatedValue, setEstimatedValue] = useState<string>('500000');
  const [assignedTo, setAssignedTo] = useState('');
  const [temperature, setTemperature] = useState<LeadTemperature>('WARM');
  const [priority, setPriority] = useState<LeadPriority>('MEDIUM');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [remarks, setRemarks] = useState('');

  // Solar specifics
  const [discomName, setDiscomName] = useState('DGVCL');
  const [discomConsumerNumber, setDiscomConsumerNumber] = useState('');
  const [sanctionedLoadKw, setSanctionedLoadKw] = useState('10');
  const [proposedCapacityKw, setProposedCapacityKw] = useState('10');
  const [systemType, setSystemType] = useState<string>('Off-Grid (Battery Only)');

  // Optional Initial Sales Order Form specs & Electricity Bill PDF during creation
  const [showOptionalSpecs, setShowOptionalSpecs] = useState(false);
  const [ebPhaseSpec, setEbPhaseSpec] = useState('');
  const [panelMakeSpec, setPanelMakeSpec] = useState('');
  const [inverterSpec, setInverterSpec] = useState('');
  const [structureSpec, setStructureSpec] = useState('');
  const [servicePdf, setServicePdf] = useState<ElectricityServiceDetailsPdf | undefined>(undefined);
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [pdfExtractError, setPdfExtractError] = useState<string | null>(null);
  const [pdfExtractWarning, setPdfExtractWarning] = useState<string | null>(null);
  const [manualAvgUnits, setManualAvgUnits] = useState('');
  const [manualEligibility, setManualEligibility] = useState('');

  // Primary Customer Identity & Verified EB Bill Tracking
  const [ebConsumerName, setEbConsumerName] = useState('');
  const [ebServiceNumber, setEbServiceNumber] = useState('');
  const [customerDisplayName, setCustomerDisplayName] = useState('');
  const [ebBillDocumentReference, setEbBillDocumentReference] = useState('');
  const [nameSource, setNameSource] = useState<'EB_BILL' | 'MANUAL'>('MANUAL');
  const [nameVerified, setNameVerified] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Pincode lookup state
  const [pincodeLoading, setPincodeLoading] = useState(false);
  const [pincodeMessage, setPincodeMessage] = useState<string | null>(null);
  const [availablePostOffices, setAvailablePostOffices] = useState<string[]>([]);

  const handlePincodeChange = async (rawPin: string) => {
    const cleaned = rawPin.replace(/\D/g, '').slice(0, 6);
    setPincode(cleaned);
    setPincodeMessage(null);
    setAvailablePostOffices([]);

    if (cleaned.length === 6) {
      if (!pincodeService.isValidPincode(cleaned)) {
        setPincodeMessage('Invalid 6-digit Indian PIN code format.');
        return;
      }

      setPincodeLoading(true);
      try {
        const result = await pincodeService.lookupPincode(cleaned);
        if (result.success) {
          if (result.state) setState(result.state);
          if (result.city) setCity(result.city);
          if (result.postOffices && result.postOffices.length > 0) {
            setAvailablePostOffices(result.postOffices);
          }
          setPincodeMessage(`✓ Auto-filled: ${result.city || result.district || ''}, ${result.state || ''}`);
        } else {
          setPincodeMessage(result.message || 'PIN code not found. Please enter City and State manually.');
        }
      } catch {
        setPincodeMessage('Error looking up PIN code. Please enter City and State manually.');
      } finally {
        setPincodeLoading(false);
      }
    }
  };

  useEffect(() => {
    if (initialData) {
      setCompanyName(initialData.companyName || '');
      setContactPerson(initialData.contactPerson || '');
      setPhone(initialData.phone || '');
      setAltPhone(initialData.altPhone || '');
      setEmail(initialData.email || '');
      setAddress(initialData.address || '');
      setCity(initialData.city || 'Surat');
      setState(initialData.state || 'Gujarat');
      setPincode(initialData.pincode || '395006');
      setSource(initialData.source || 'Govt Subsidy Portal');
      setProductInterest(initialData.productInterest || 'Rooftop Solar - Commercial');
      setRequirement(initialData.requirement || '');
      setEstimatedValue(String(initialData.estimatedValue || 0));
      setAssignedTo(initialData.assignedTo || '');
      setTemperature(initialData.temperature || 'WARM');
      setPriority(initialData.priority || 'MEDIUM');
      setStatus(initialData.status || 'NEW');
      setRemarks(initialData.remarks || '');

      if (initialData.discomDetails) {
        setDiscomName(initialData.discomDetails.discomName || 'DGVCL');
        setDiscomConsumerNumber(initialData.discomDetails.discomConsumerNumber || '');
        setSanctionedLoadKw(String(initialData.discomDetails.sanctionedLoadKw || 10));
      }
      if (initialData.technicalConfig) {
        setProposedCapacityKw(String(initialData.technicalConfig.proposedCapacityKw || 10));
      }
      const rawSysType = initialData.systemType || initialData.technicalConfig?.systemType || 'Off-Grid (Battery Only)';
      if (rawSysType === 'ON_GRID') setSystemType('On-Grid (Net Meter)');
      else if (rawSysType === 'OFF_GRID') setSystemType('Off-Grid (Battery Only)');
      else if (rawSysType === 'HYBRID') setSystemType('Hybrid (Battery + Grid)');
      else setSystemType(rawSysType);

      setEbPhaseSpec(initialData.salesOrderForm?.ebSanctionedLoadAndPhase || '');
      setPanelMakeSpec(initialData.salesOrderForm?.panelMakeWattsAndNos || '');
      setInverterSpec(initialData.salesOrderForm?.inverterMakeAndCapacity || '');
      setStructureSpec(initialData.salesOrderForm?.structureRoofTop || '');
      setServicePdf(initialData.serviceDetailsPdf);
      setEbConsumerName(initialData.ebConsumerName || '');
      setEbServiceNumber(initialData.ebServiceNumber || '');
      setCustomerDisplayName(initialData.customerDisplayName || initialData.contactPerson || '');
      setEbBillDocumentReference(initialData.ebBillDocumentReference || '');
      setNameSource(initialData.nameSource || (initialData.ebConsumerName ? 'EB_BILL' : 'MANUAL'));
      setNameVerified(initialData.nameVerified !== undefined ? initialData.nameVerified : !!initialData.ebConsumerName);
      setManualAvgUnits(
        initialData.serviceDetailsPdf?.extractedData?.averageMonthlyConsumption
          ? String(initialData.serviceDetailsPdf.extractedData.averageMonthlyConsumption)
          : ''
      );
      setManualEligibility(initialData.serviceDetailsPdf?.extractedData?.solarEligibilityStatus || '');
    } else {
      // Reset form (default unassigned so new leads enter Telecalling Queue unless explicitly assigned)
      setCompanyName('');
      setContactPerson('');
      setEbConsumerName('');
      setEbServiceNumber('');
      setCustomerDisplayName('');
      setEbBillDocumentReference('');
      setNameSource('MANUAL');
      setNameVerified(false);
      setPhone('');
      setAltPhone('');
      setEmail('');
      setAddress('');
      setCity('Surat');
      setState('Gujarat');
      setPincode('395006');
      setSource('Govt Subsidy Portal');
      setProductInterest('Rooftop Solar - Commercial');
      setRequirement('');
      setEstimatedValue('500000');
      setAssignedTo(currentUser.role === 'SALES' ? (currentUser.uid || '') : '');
      setTemperature('WARM');
      setPriority('MEDIUM');
      setStatus('NEW');
      setRemarks('');
      setDiscomName('DGVCL');
      setDiscomConsumerNumber('');
      setSanctionedLoadKw('10');
      setProposedCapacityKw('10');
      setSystemType('Off-Grid (Battery Only)');
      setEbPhaseSpec('');
      setPanelMakeSpec('');
      setInverterSpec('');
      setStructureSpec('');
      setServicePdf(undefined);
      setManualAvgUnits('');
      setManualEligibility('');
      setPdfExtractError(null);
      setPdfExtractWarning(null);
      setShowOptionalSpecs(false);
    }
    setErrorMsg(null);
  }, [initialData, isOpen, currentUser.uid, currentUser.role]);

  if (!isOpen) return null;

  const handleOptionalPdfUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = '';
    setPdfExtractError(null);
    setPdfExtractWarning(null);

    const validation = validateElectricityDocumentFile(file);
    if (!validation.valid) {
      setPdfExtractError(validation.error || 'Invalid electricity bill document.');
      return;
    }

    setIsExtractingPdf(true);
    try {
      const buffer = await file.arrayBuffer();
      const bytes = new Uint8Array(buffer);
      const isImg = validation.isImage || !file.name.toLowerCase().endsWith('.pdf');
      const mime = isImg ? (file.type || 'image/jpeg') : 'application/pdf';
      const fileUrl = URL.createObjectURL(new Blob([bytes], { type: mime }));
      const draftLead = {
        ...(initialData || {}),
        id: initialData?.id || 'draft_new_lead',
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        discomDetails: {
          discomName: discomName.trim(),
          discomConsumerNumber: discomConsumerNumber.trim(),
          sanctionedLoadKw: Number(sanctionedLoadKw) || 0,
          consumerCategory: 'COMMERCIAL',
        },
      } as Lead;
      const extraction = await extractElectricityServiceDetailsFromPdf(bytes, file.name, draftLead);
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
      setServicePdf(pdfRecord);

      if (extraction.success && extraction.data) {
        const ext = extraction.data;
        if (ext.consumerName && ext.consumerName.trim()) {
          const verifiedName = ext.consumerName.trim();
          // Requirement 2: The Consumer Name extracted from the EB Bill must become the primary Lead Name.
          // Example: Uploaded EB Bill Consumer Name: R. Kumar -> Automatically update: Lead Name: R. Kumar
          // Do not retain an independently entered temporary lead name as the primary customer name after successful extraction and confirmation.
          setContactPerson(verifiedName);
          setCustomerDisplayName(verifiedName);
          setEbConsumerName(verifiedName);
          setEbBillDocumentReference(pdfRecord.id);
          setNameSource('EB_BILL');
          setNameVerified(true);

          if (!companyName.trim() || companyName.trim() === contactPerson.trim()) {
            setCompanyName(verifiedName);
          }
        } else {
          setPdfExtractWarning('EB document was processed, but the consumer name was missing or unreadable. Existing customer name has been preserved. Please verify and confirm manually.');
        }

        if (ext.consumerNumber) {
          setDiscomConsumerNumber(ext.consumerNumber);
          setEbServiceNumber(ext.serviceNumber || ext.consumerNumber);
        }
        if (ext.serviceAddress && !address.trim()) {
          setAddress(ext.serviceAddress);
        }
        if (ext.sanctionedLoadKw) {
          setSanctionedLoadKw(String(ext.sanctionedLoadKw));
        }
        if (ext.averageMonthlyConsumption) {
          setManualAvgUnits(String(ext.averageMonthlyConsumption));
        }
        if (ext.solarEligibilityStatus) {
          setManualEligibility(ext.solarEligibilityStatus);
        }
        if (ext.discomDetails && discomName === 'DGVCL') {
          setDiscomName('TANGEDCO');
        }
      } else {
        // Requirement 4: If OCR confidence is low or the consumer name cannot be extracted:
        // Do not automatically replace the existing lead name with incorrect or blank data.
        // Show a warning. Allow the authorized employee to verify and correct the extracted name.
        setPdfExtractWarning(extraction.errorMessage || 'Warning: OCR confidence is low or EB document is unreadable. Existing customer name has been preserved. Please verify and enter the name manually.');
      }
    } catch (err: any) {
      setPdfExtractError(err?.message || 'Failed to parse electricity bill.');
    } finally {
      setIsExtractingPdf(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Mandatory Validations
    if (!contactPerson.trim()) {
      setErrorMsg('Contact person name is required.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Phone number is required.');
      return;
    }
    if (!city.trim() || !state.trim()) {
      setErrorMsg('Location City and State are mandatory.');
      return;
    }
    if (!discomName.trim()) {
      setErrorMsg('DISCOM Name is mandatory.');
      return;
    }
    if (!systemType || !systemType.trim()) {
      setErrorMsg('System Type is mandatory. Please select a valid system type.');
      return;
    }

    setIsSubmitting(true);

    try {
      const assignedUser = teamMembers.find(t => t.uid === assignedTo);
      const assignedToName = assignedUser ? (assignedUser.name || assignedUser.displayName) : undefined;
      const assignedToEmail = assignedUser?.email?.toLowerCase();

      // Apply any manual corrections made to extracted electricity PDF fields
      let finalPdf = servicePdf;
      if (finalPdf && finalPdf.extractedData) {
        const parsedAvg = Number(manualAvgUnits);
        finalPdf = {
          ...finalPdf,
          extractedData: {
            ...finalPdf.extractedData,
            extractionDate: finalPdf.extractedData.extractionDate || new Date().toISOString(),
            consumerNumber: discomConsumerNumber.trim() || finalPdf.extractedData.consumerNumber,
            sanctionedLoadKw: Number(sanctionedLoadKw) || finalPdf.extractedData.sanctionedLoadKw,
            averageMonthlyConsumption: !isNaN(parsedAvg) && manualAvgUnits.trim()
              ? parsedAvg
              : finalPdf.extractedData.averageMonthlyConsumption,
            solarEligibilityStatus: (manualEligibility.trim() || finalPdf.extractedData.solarEligibilityStatus) as any,
          },
        };
      }

      const hasOptionalSoSpecs = Boolean(
        ebPhaseSpec.trim() || panelMakeSpec.trim() || inverterSpec.trim() || structureSpec.trim()
      );
      const optionalSalesOrderForm: SalesOrderFormData | undefined = hasOptionalSoSpecs || initialData?.salesOrderForm
        ? {
            ...(initialData?.salesOrderForm || {}),
            customerName: initialData?.salesOrderForm?.customerName || contactPerson.trim(),
            customerContactNumber: initialData?.salesOrderForm?.customerContactNumber || phone.trim(),
            billingAddress: initialData?.salesOrderForm?.billingAddress || address.trim(),
            tnebConsumerName: initialData?.salesOrderForm?.tnebConsumerName || contactPerson.trim(),
            tnebConsumerNumber: discomConsumerNumber.trim() || initialData?.salesOrderForm?.tnebConsumerNumber || '',
            tnebRegisteredMobileNumber: initialData?.salesOrderForm?.tnebRegisteredMobileNumber || phone.trim(),
            ebSanctionedLoadAndPhase: ebPhaseSpec.trim() || `${sanctionedLoadKw || 0} kW`,
            tariffCode: initialData?.salesOrderForm?.tariffCode || finalPdf?.extractedData?.tariffCode || 'LA1A',
            averageUnitsPerMonth: manualAvgUnits.trim() || initialData?.salesOrderForm?.averageUnitsPerMonth || '',
            solarPlantCapacity: initialData?.salesOrderForm?.solarPlantCapacity || `${proposedCapacityKw || 0} kW`,
            panelMakeWattsAndNos: panelMakeSpec.trim() || initialData?.salesOrderForm?.panelMakeWattsAndNos || '',
            inverterMakeAndCapacity: inverterSpec.trim() || initialData?.salesOrderForm?.inverterMakeAndCapacity || '',
            structureRoofTop: structureSpec.trim() || initialData?.salesOrderForm?.structureRoofTop || '',
            expectedUnitsProducedPerMonth: initialData?.salesOrderForm?.expectedUnitsProducedPerMonth || '',
            expectedBimonthlyBill: initialData?.salesOrderForm?.expectedBimonthlyBill || '',
            totalProjectCost: initialData?.salesOrderForm?.totalProjectCost || '',
            subsidy: initialData?.salesOrderForm?.subsidy || '',
          }
        : undefined;

      const leadPayload: CreateLeadInput = {
        organizationId,
        companyName: companyName.trim() || undefined,
        contactPerson: contactPerson.trim(),
        ebConsumerName: ebConsumerName.trim() || undefined,
        ebServiceNumber: ebServiceNumber.trim() || discomConsumerNumber.trim() || undefined,
        customerDisplayName: customerDisplayName.trim() || ebConsumerName.trim() || contactPerson.trim(),
        ebBillDocumentReference: ebBillDocumentReference.trim() || finalPdf?.id || undefined,
        nameSource: nameSource,
        nameVerified: nameVerified,
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        source,
        productInterest: productInterest.trim(),
        requirement: requirement.trim(),
        estimatedValue: Number(estimatedValue) || 0,
        assignedTo: assignedTo || undefined,
        assignedToName,
        assignedToEmail,
        temperature,
        priority,
        status,
        remarks: remarks.trim() || undefined,
        systemType: systemType.trim(),
        salesOrderForm: optionalSalesOrderForm,
        serviceDetailsPdf: finalPdf,
        discomDetails: {
          discomName: discomName.trim(),
          discomConsumerNumber: discomConsumerNumber.trim(),
          sanctionedLoadKw: Number(sanctionedLoadKw) || 0,
          consumerCategory: 'COMMERCIAL',
        },
        technicalConfig: {
          proposedCapacityKw: Number(proposedCapacityKw) || 0,
          systemType: systemType.trim(),
        },
      };

      if (isEditing && initialData) {
        await crmService.updateLead(initialData.id, leadPayload, currentUser);
        const updatedLead: Lead = {
          ...initialData,
          ...leadPayload,
          updatedAt: new Date().toISOString(),
        };
        onSuccess(updatedLead);
      } else {
        const created = await crmService.createLead(leadPayload, currentUser);
        onSuccess(created);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Error saving lead:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save lead. Please check network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full my-8 overflow-hidden animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-600">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isEditing ? `Edit Lead: ${initialData?.leadNumber}` : 'Create New Solar Lead'}
              </h2>
              <p className="text-xs text-slate-500">
                Capture prospect customer requirements, DISCOM electricity details, and sales assignment.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Customer & Company Details */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              1. Customer & Company Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="block text-[11px] font-semibold text-muted-foreground">
                    Contact Person *
                  </label>
                  {nameSource === 'EB_BILL' && (
                    <span className="text-[10px] font-bold text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
                      EB Bill Verified
                    </span>
                  )}
                </div>
                <input
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => {
                    const val = e.target.value;
                    setContactPerson(val);
                    setCustomerDisplayName(val);
                    if (nameSource === 'EB_BILL' && val.trim() !== ebConsumerName.trim()) {
                      setNameSource('MANUAL');
                    }
                  }}
                  placeholder="e.g. Rajesh Patel"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Company / Organization Name
                </label>
                <div className="relative">
                  <Building2 className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Patel Agro Industries"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Primary Phone *
                </label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 12345"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Alternate Phone
                </label>
                <input
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="+91 97120 54321"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rajesh@patelagro.com"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Lead Source
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Location & Pincode */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              2. Location & Pincode (State & City Auto-Fill)
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Pincode (6 Digits)
                </label>
                <div className="relative">
                  <input
                    type="text"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => handlePincodeChange(e.target.value)}
                    placeholder="e.g. 395006"
                    className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground font-mono focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                  {pincodeLoading && (
                    <div className="absolute right-2.5 top-2">
                      <Loader2 className="h-3.5 w-3.5 animate-spin text-solar-500" />
                    </div>
                  )}
                </div>
                {pincodeMessage && (
                  <p className={`text-[10px] mt-1 font-medium ${pincodeMessage.startsWith('✓') ? 'text-emerald-600 dark:text-emerald-400' : 'text-amber-600 dark:text-amber-400'}`}>
                    {pincodeMessage}
                  </p>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  State <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Gujarat"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  City / District <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Surat"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
                {availablePostOffices.length > 1 && (
                  <div className="mt-1">
                    <select
                      onChange={(e) => {
                        if (e.target.value) setCity(e.target.value);
                      }}
                      className="w-full px-2 py-0.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded text-[10px] text-slate-700 dark:text-slate-300"
                    >
                      <option value="">-- Choose Post Office / Locality --</option>
                      {availablePostOffices.map((po, idx) => (
                        <option key={idx} value={po}>
                          {po}
                        </option>
                      ))}
                    </select>
                  </div>
                )}
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Street Address (Optional)
                </label>
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot / Street (Optional)"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
                <span className="text-[9px] text-slate-400 block mt-0.5">
                  General address. Confirmed site address is captured via Sales GPS.
                </span>
              </div>
            </div>
          </div>

          {/* Section 3: CRM Classification & Sales Pipeline */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" />
              3. Sales Pipeline & Classification
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Assigned Salesperson {currentUser.role === 'SALES' && <span className="text-[10px] text-amber-500 font-normal">(Admin Assigned)</span>}
                </label>
                <select
                  value={assignedTo}
                  disabled={currentUser.role === 'SALES'}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className={`w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none ${
                    currentUser.role === 'SALES' ? 'opacity-70 cursor-not-allowed bg-slate-100 dark:bg-slate-800' : ''
                  }`}
                  title={currentUser.role === 'SALES' ? 'Lead assignment is managed by Admin/Manager' : undefined}
                >
                  <option value="">-- Unassigned --</option>
                  {teamMembers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.name || u.displayName} {u.email ? `(${u.email} • ${u.role})` : `(${u.role})`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Lead Temperature
                </label>
                <select
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value as LeadTemperature)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {TEMPERATURES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as LeadPriority)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LeadStatus)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Estimated Value (₹ INR)
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="500000"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Product Interest
                </label>
                <input
                  type="text"
                  value={productInterest}
                  onChange={(e) => setProductInterest(e.target.value)}
                  placeholder="e.g. Rooftop Solar 25kW"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Specific Requirement Description
                </label>
                <input
                  type="text"
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  placeholder="e.g. 25kW 3-Phase plant for industrial workshop, Net Metering NOC required"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: DISCOM & Solar Configuration */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5" />
              4. DISCOM & Technical Feasibility
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  DISCOM Name <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={discomName}
                  onChange={(e) => setDiscomName(e.target.value)}
                  placeholder="DGVCL / TANGEDCO / MSEDCL"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Consumer Number
                </label>
                <input
                  type="text"
                  value={discomConsumerNumber}
                  onChange={(e) => setDiscomConsumerNumber(e.target.value)}
                  placeholder="1098234812"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Sanctioned Load (kW)
                </label>
                <input
                  type="number"
                  min="1"
                  value={sanctionedLoadKw}
                  onChange={(e) => setSanctionedLoadKw(e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Proposed Capacity (kW)
                </label>
                <input
                  type="number"
                  min="1"
                  value={proposedCapacityKw}
                  onChange={(e) => setProposedCapacityKw(e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  System Type <span className="text-red-500">*</span>
                </label>
                <select
                  value={systemType}
                  onChange={(e) => setSystemType(e.target.value)}
                  required
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  <option value="">Select System Type *</option>
                  <option value="Off-Grid (Battery Only)">Off-Grid (Battery Only)</option>
                  <option value="Solar Heater">Solar Heater</option>
                  <option value="Solar Street Light">Solar Street Light</option>
                  <option value="Heat Pump">Heat Pump</option>
                  <option value="On-Grid (Net Meter)">On-Grid (Net Meter)</option>
                  <option value="Hybrid (Battery + Grid)">Hybrid (Battery + Grid)</option>
                </select>
              </div>
            </div>
          </div>

          {/* Optional: Initial Sales Order Specs & Electricity Bill PDF */}
          <div className="border border-slate-200 rounded-xl bg-slate-50/70 overflow-hidden">
            <button
              type="button"
              onClick={() => setShowOptionalSpecs(prev => !prev)}
              className="w-full px-4 py-2.5 flex items-center justify-between text-xs font-bold text-slate-700 hover:bg-slate-100/70 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <FileText className="h-3.5 w-3.5 text-amber-600" />
                <span>Optional: Sales Order Specs & Electricity Bill PDF Extraction</span>
              </span>
              {showOptionalSpecs ? <ChevronUp className="h-4 w-4 text-slate-400" /> : <ChevronDown className="h-4 w-4 text-slate-400" />}
            </button>

            {showOptionalSpecs && (
              <div className="p-4 pt-2 border-t border-slate-200 space-y-4 bg-white">
                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Sanctioned Load & Phase</label>
                    <input
                      type="text"
                      value={ebPhaseSpec}
                      onChange={(e) => setEbPhaseSpec(e.target.value)}
                      placeholder="e.g. 10 kW, 3 Phase"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Panel Make & Qty</label>
                    <input
                      type="text"
                      value={panelMakeSpec}
                      onChange={(e) => setPanelMakeSpec(e.target.value)}
                      placeholder="e.g. Waaree 550Wp x 18"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Inverter Make & Capacity</label>
                    <input
                      type="text"
                      value={inverterSpec}
                      onChange={(e) => setInverterSpec(e.target.value)}
                      placeholder="e.g. Deye 10kW On-Grid"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-semibold text-muted-foreground mb-1">Roof / Structure Type</label>
                    <input
                      type="text"
                      value={structureSpec}
                      onChange={(e) => setStructureSpec(e.target.value)}
                      placeholder="e.g. Elevated GI RCC"
                      className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs"
                    />
                  </div>
                </div>

                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-xs font-semibold text-slate-800">
                      <Zap className="h-3.5 w-3.5 text-amber-600" />
                      <span>Electricity Bill Document (PDF or Image)</span>
                    </div>
                    <label className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-white border border-slate-300 hover:border-amber-500 text-xs font-semibold text-slate-700 cursor-pointer shadow-2xs transition-colors">
                      {isExtractingPdf ? <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-600" /> : <Upload className="h-3.5 w-3.5 text-amber-600" />}
                      <span>{isExtractingPdf ? 'Extracting...' : servicePdf ? 'Replace Document' : 'Upload EB Bill (PDF/Image)'}</span>
                      <input type="file" accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/*" onChange={handleOptionalPdfUpload} className="hidden" />
                    </label>
                  </div>

                  {pdfExtractError && (
                    <div className="p-2 rounded bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center gap-1.5">
                      <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                      <span>{pdfExtractError}</span>
                    </div>
                  )}

                  {pdfExtractWarning && (
                    <div className="p-2.5 rounded bg-amber-50 border border-amber-200 text-amber-800 text-[11px] flex items-start gap-2">
                      <AlertCircle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                      <div className="flex-1">
                        <span className="font-semibold">Notice: </span>
                        <span>{pdfExtractWarning}</span>
                      </div>
                    </div>
                  )}

                  {servicePdf && (
                    <div className="space-y-3 pt-1 text-xs">
                      {/* Document file indicator */}
                      <div className="flex items-center justify-between p-2 rounded bg-white border border-slate-200">
                        <div className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          <span>{servicePdf.fileName} ({(servicePdf.fileSize / 1024).toFixed(1)} KB)</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded text-[10px] font-bold border ${
                          servicePdf.status === 'EXTRACTED'
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                            : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {servicePdf.status}
                        </span>
                      </div>

                      {/* Primary Customer Name Banner & Verification */}
                      <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-lg space-y-2">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-bold text-amber-900">
                            Primary Lead Name (from EB Consumer Name)
                          </span>
                          <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 border border-emerald-200">
                            {nameSource === 'EB_BILL' ? 'Auto-Extracted from Bill' : 'Manually Verified'}
                          </span>
                        </div>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                              Extracted EB Consumer Name
                            </label>
                            <input
                              type="text"
                              readOnly
                              value={ebConsumerName || 'Not Available'}
                              className="w-full px-2.5 py-1 bg-slate-100 border border-slate-200 rounded text-xs font-semibold text-slate-700 cursor-not-allowed"
                            />
                          </div>
                          <div>
                            <label className="block text-[10px] font-semibold text-slate-600 mb-0.5">
                              Customer / Lead Name (Editable Override) *
                            </label>
                            <input
                              type="text"
                              value={contactPerson}
                              onChange={(e) => {
                                const newName = e.target.value;
                                setContactPerson(newName);
                                setCustomerDisplayName(newName);
                                if (newName.trim() !== ebConsumerName.trim()) {
                                  setNameSource('MANUAL');
                                }
                              }}
                              placeholder="Customer Name"
                              className="w-full px-2.5 py-1 bg-white border border-amber-300 focus:border-amber-500 rounded text-xs font-bold text-slate-900"
                            />
                          </div>
                        </div>
                        <p className="text-[10px] text-amber-800">
                          The consumer name extracted from the EB bill is used throughout CRM Lead, Sales Order, Technical Survey, and Tax Invoice.
                        </p>
                      </div>

                      {/* Electrical Details */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">EB Consumer / Service No</label>
                          <input
                            type="text"
                            value={discomConsumerNumber}
                            onChange={(e) => {
                              setDiscomConsumerNumber(e.target.value);
                              setEbServiceNumber(e.target.value);
                            }}
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Avg Units / Period</label>
                          <input
                            type="text"
                            value={manualAvgUnits}
                            onChange={(e) => setManualAvgUnits(e.target.value)}
                            placeholder="e.g. 640"
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded text-xs font-mono"
                          />
                        </div>
                        <div>
                          <label className="block text-[10px] font-semibold text-slate-500 mb-0.5">Solar Eligibility</label>
                          <input
                            type="text"
                            value={manualEligibility}
                            onChange={(e) => setManualEligibility(e.target.value)}
                            placeholder="e.g. Pending Technical Verification"
                            className="w-full px-2.5 py-1 bg-white border border-slate-200 rounded text-xs"
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Section 5: Initial Remarks */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-2 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              5. Sales Notes & Remarks
            </h3>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add initial notes or follow-up insights..."
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
            />
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Lead...</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Changes' : 'Create Solar Lead'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
