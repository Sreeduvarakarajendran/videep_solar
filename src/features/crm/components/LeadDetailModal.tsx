import React, { useState, useEffect } from 'react';
import { 
  X, 
  UserCheck, 
  Phone, 
  MapPin, 
  Edit3, 
  Send, 
  AlertCircle,
  AlertTriangle,
  ChevronDown,
  Flame,
  IndianRupee,
  MessageSquare,
  FileText,
  ClipboardCheck,
  Calculator,
  CheckCircle2,
  Zap,
  MoreVertical,
  Calendar,
  Lock,
  ArrowRight,
  Map,
  Mail,
  Plus,
  Loader2,
  Check,
  Info,
  Upload,
  User,
  ShoppingBag,
  Navigation,
  Truck,
  ShieldCheck,
  PackageCheck,
  Receipt,
  Camera,
  Video,
  Eye,
} from 'lucide-react';
import { 
  Lead, 
  LeadStatus, 
  UserProfile,
  ElectricityServiceDetailsPdf,
  SalesOrderFormData,
  SiteSurveyChecklistData,
  Quotation,
  SalesOrder,
  Dispatch,
  Invoice,
  Location,
  EWayBillRecord,
} from '@/types';
import { ActivityTimeline } from './ActivityTimeline';
import { crmService } from '@/services/crmService';
import { geocodingService } from '@/services/geocodingService';
import { quotationService } from '@/services/quotationService';
import { dispatchService } from '@/services/dispatchService';
import { billingService } from '@/services/billingService';
import { inventoryService } from '@/services/inventoryService';
import { formatCurrencyINR } from '@/lib/utils';
import { CustomerServiceDetailsPdfCard } from './CustomerServiceDetailsPdfCard';
import { PDFExtractionReviewModal } from './PDFExtractionReviewModal';
import { sanitizeLeadNumber, sanitizeText } from '@/lib/sanitizer';
import { getCanonicalCustomerName } from '../utils/leadUtils';
import { PDFViewerModal } from './PDFViewerModal';
import { QuotationStatusModal } from '@/features/quotations/components/QuotationStatusModal';
import { CreateFinalSalesOrderModal } from '@/features/quotations/components/CreateFinalSalesOrderModal';
import { DispatchFormModal } from '@/features/dispatch/components/DispatchFormModal';
import { InvoiceFormModal } from '@/features/billing/components/InvoiceFormModal';
import { GenerateEWayBillModal } from '@/features/dispatch/components/GenerateEWayBillModal';
import { EWayBillCertificateModal } from '@/features/dispatch/components/EWayBillCertificateModal';
import { SurveyMediaGalleryModal } from './SurveyMediaGalleryModal';

interface LeadDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onLeadUpdated: (updatedLead: Lead) => void;
  onEditClick: (lead: Lead) => void;
  onScheduleFollowUp: (lead: Lead) => void;
  onStatusChangeRequest: (lead: Lead, status: LeadStatus) => void;
  teamMembers: UserProfile[];
  currentUser: { uid: string; name: string; role?: string };
  onOpenSalesOrderForm?: (lead: Lead) => void;
  onOpenTransferTechnical?: (lead: Lead) => void;
  onOpenSiteSurvey?: (lead: Lead) => void;
  onPrepareQuotation?: (lead: Lead) => void;
}

export type TabKey = 'overview' | 'salesForm' | 'survey' | 'quotation' | 'timeline' | 'documents';

export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({
  isOpen,
  onClose,
  lead,
  onLeadUpdated,
  onEditClick,
  onScheduleFollowUp,
  onStatusChangeRequest,
  teamMembers,
  currentUser,
  onOpenSalesOrderForm,
  onOpenTransferTechnical,
  onOpenSiteSurvey,
  onPrepareQuotation,
}) => {
  const [activeTab, setActiveTab] = useState<TabKey>('overview');
  const [newRemarkText, setNewRemarkText] = useState('');
  const [noteFollowUpDate, setNoteFollowUpDate] = useState<string>('');
  const [isAddingRemark, setIsAddingRemark] = useState(false);
  const [showAddNoteInput, setShowAddNoteInput] = useState(false);
  const [isReassigningSales, setIsReassigningSales] = useState(false);

  // Technical assignment state
  const [selectedTechnicalId, setSelectedTechnicalId] = useState<string>('');
  const [isAssigningTechnical, setIsAssigningTechnical] = useState(false);
  const [technicalAssignError, setTechnicalAssignError] = useState<string | null>(null);
  const [technicalAssignSuccess, setTechnicalAssignSuccess] = useState<string | null>(null);

  // PDF Extraction & Viewer state
  const [reviewPdf, setReviewPdf] = useState<ElectricityServiceDetailsPdf | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [viewerPdf, setViewerPdf] = useState<ElectricityServiceDetailsPdf | null>(null);
  const [isPdfViewerOpen, setIsPdfViewerOpen] = useState(false);

  // Sales GPS, Quotation Status & Final Sales Order Modal states
  const [linkedQuotation, setLinkedQuotation] = useState<Quotation | null>(null);
  const [gpsLatInput, setGpsLatInput] = useState(
    lead?.salesPersonGps?.latitude !== undefined ? String(lead.salesPersonGps.latitude) : ''
  );
  const [gpsLngInput, setGpsLngInput] = useState(
    lead?.salesPersonGps?.longitude !== undefined ? String(lead.salesPersonGps.longitude) : ''
  );
  const [savingGps, setSavingGps] = useState(false);
  const [gpsFeedback, setGpsFeedback] = useState<string | null>(null);
  const [showQuoteStatusModal, setShowQuoteStatusModal] = useState(false);
  const [showFinalSoModal, setShowFinalSoModal] = useState(false);

  // Downstream Sales Order, Dispatch, Invoice & E-Way Bill states
  const [linkedSalesOrder, setLinkedSalesOrder] = useState<SalesOrder | null>(null);
  const [linkedDispatches, setLinkedDispatches] = useState<Dispatch[]>([]);
  const [linkedInvoices, setLinkedInvoices] = useState<Invoice[]>([]);
  const [locations, setLocations] = useState<Location[]>([]);
  const [showDispatchModal, setShowDispatchModal] = useState(false);
  const [showInvoiceModal, setShowInvoiceModal] = useState(false);
  const [showEWayBillModal, setShowEWayBillModal] = useState(false);
  const [selectedDispatchForEwb, setSelectedDispatchForEwb] = useState<Dispatch | null>(null);
  const [selectedInvoiceForEwb, setSelectedInvoiceForEwb] = useState<Invoice | null>(null);
  const [selectedEwbRecord, setSelectedEwbRecord] = useState<EWayBillRecord | null>(null);
  const [showEwbCertModal, setShowEwbCertModal] = useState(false);
  const [reservingStock, setReservingStock] = useState(false);
  const [stockActionResult, setStockActionResult] = useState<string | null>(null);
  const [showSurveyMediaModal, setShowSurveyMediaModal] = useState(false);

  const loadDownstream = async (soId: string) => {
    try {
      const so = await quotationService.getSalesOrderById(soId);
      setLinkedSalesOrder(so);
      const dsps = await dispatchService.getDispatchesBySalesOrder(soId);
      setLinkedDispatches(dsps);
      const invs = await billingService.getInvoicesBySalesOrder(soId);
      setLinkedInvoices(invs);
    } catch (e) {
      console.warn('Error loading downstream sales records:', e);
    }
  };

  useEffect(() => {
    if (lead?.organizationId) {
      inventoryService.getLocations(lead.organizationId).then(setLocations).catch(() => {});
    }
    if (lead?.salesOrderId) {
      loadDownstream(lead.salesOrderId);
    } else {
      setLinkedSalesOrder(null);
      setLinkedDispatches([]);
      setLinkedInvoices([]);
    }
  }, [lead?.salesOrderId, lead?.organizationId]);

  useEffect(() => {
    setGpsLatInput(lead?.salesPersonGps?.latitude !== undefined ? String(lead.salesPersonGps.latitude) : '');
    setGpsLngInput(lead?.salesPersonGps?.longitude !== undefined ? String(lead.salesPersonGps.longitude) : '');
    setGpsFeedback(null);
    if (lead?.quotationId) {
      quotationService.getQuotationById(lead.quotationId).then(q => setLinkedQuotation(q)).catch(() => setLinkedQuotation(null));
    } else if (lead?.organizationId && lead?.id) {
      quotationService.getQuotations(lead.organizationId).then(all => {
        const matched = all.find(q => q.leadId === lead.id && q.isCurrentVersion !== false) || all.find(q => q.leadId === lead.id) || null;
        setLinkedQuotation(matched);
      }).catch(() => setLinkedQuotation(null));
    } else {
      setLinkedQuotation(null);
    }
  }, [lead?.id, lead?.quotationId, lead?.organizationId, lead?.salesPersonGps?.latitude, lead?.salesPersonGps?.longitude]);

  // Apply autofilled fields from Electricity PDF Review
  const handleApplyPdfAutofill = async (
    target: 'salesOrderForm' | 'technicalSurvey' | 'both',
    updatedSalesForm?: Partial<SalesOrderFormData>,
    updatedSurvey?: Partial<SiteSurveyChecklistData>,
    confirmedCustomerName?: string
  ) => {
    if (!lead) return;

    try {
      const verifiedName = confirmedCustomerName?.trim() || reviewPdf?.extractedData?.consumerName?.trim() || updatedSalesForm?.customerName?.trim();
      const primaryName = verifiedName || lead.contactPerson || lead.name || '';

      const mergedSalesForm: SalesOrderFormData = {
        ...(lead.salesOrderForm || {
          customerName: primaryName,
          customerContactNumber: lead.phone || '',
          billingAddress: lead.address || '',
          tnebConsumerName: primaryName,
          tnebConsumerNumber: '',
          tnebRegisteredMobileNumber: lead.phone || '',
          ebSanctionedLoadAndPhase: '',
          tariffCode: '',
          averageUnitsPerMonth: '',
          solarPlantCapacity: lead.capacityKw ? `${lead.capacityKw} kW` : '',
          expectedUnitsProducedPerMonth: '',
          expectedBimonthlyBill: '',
          panelMakeWattsAndNos: '',
          inverterMakeAndCapacity: '',
          structureRoofTop: lead.roofAnalysisRemarks || '',
          totalProjectCost: lead.estimatedValue ? `₹${lead.estimatedValue.toLocaleString('en-IN')}` : '',
          subsidy: '',
        }),
        ...(updatedSalesForm || {}),
        customerName: primaryName,
        tnebConsumerName: primaryName,
      };

      const mergedSurvey: SiteSurveyChecklistData = {
        ...(lead.siteSurveyChecklist || {
          date: new Date().toISOString().split('T')[0],
          location: lead.city || '',
          district: lead.state || '',
          surveyorName: currentUser.name,
          customerName: primaryName,
          contactNumber: lead.phone || '',
          proposedPlantCapacity: lead.capacityKw ? `${lead.capacityKw} kW` : '',
        }),
        ...(updatedSurvey || {}),
        customerName: primaryName,
        existingEbName: primaryName,
      };

      const updates: Partial<Lead> = {};

      if (verifiedName) {
        // Automatic Lead Name Update:
        // The Consumer Name extracted from the EB Bill must become the primary Lead Name.
        updates.contactPerson = verifiedName;
        updates.name = verifiedName;
        updates.customerDisplayName = verifiedName;
        updates.ebConsumerName = reviewPdf?.extractedData?.consumerName || verifiedName;
        updates.ebServiceNumber = reviewPdf?.extractedData?.serviceNumber || reviewPdf?.extractedData?.consumerNumber || lead.ebServiceNumber;
        updates.ebBillDocumentReference = reviewPdf?.id || lead.serviceDetailsPdf?.id;
        updates.nameSource = 'EB_BILL';
        updates.nameVerified = true;

        if (!lead.companyName || lead.companyName === lead.contactPerson) {
          updates.companyName = verifiedName;
        }
      }

      if (target === 'salesOrderForm' || target === 'both') {
        updates.salesOrderForm = mergedSalesForm;
        // Keep status as-is or DRAFT (never automatically mark as COMPLETED)
        if (!lead.salesOrderFormStatus || lead.salesOrderFormStatus === 'NOT_STARTED') {
          updates.salesOrderFormStatus = 'DRAFT';
        }
      }
      if (target === 'technicalSurvey' || target === 'both') {
        updates.siteSurveyChecklist = mergedSurvey;
        updates.siteSurveyChecklistData = mergedSurvey;
      }

      await crmService.updateLead(lead.id, updates, currentUser);
      const updatedLead = { ...lead, ...updates };
      onLeadUpdated(updatedLead);

      // Open the respective form so the user can review and save
      if (target === 'salesOrderForm' || target === 'both') {
        if (onOpenSalesOrderForm) {
          onOpenSalesOrderForm(updatedLead);
        }
      } else if (target === 'technicalSurvey') {
        if (onOpenSiteSurvey) {
          onOpenSiteSurvey(updatedLead);
        }
      }
    } catch (err: any) {
      console.error('Failed to apply PDF autofill:', err);
      alert(`Failed to apply autofill: ${err?.message || 'Error'}`);
    }
  };

  if (!isOpen || !lead) return null;

  const canEdit =
    currentUser?.role === 'ADMIN' ||
    currentUser?.role === 'MANAGER' ||
    currentUser?.role === 'SALES' ||
    (currentUser?.role === 'TELECALLING' && Boolean(lead?.telecallingDetails?.selfHandled && lead?.assignedTo === currentUser.uid)) ||
    !currentUser?.role;

  // Resolve strictly separated Location Records (Sales Person Device vs Technical Site Survey)
  const resolvedSalesLoc = lead.salesLocation || lead.salesOrderForm?.salesLocation || (lead.salesPersonGps ? {
    latitude: Number(lead.salesPersonGps.latitude),
    longitude: Number(lead.salesPersonGps.longitude),
    accuracyMeters: lead.salesPersonGps.accuracyMeters,
    capturedAt: lead.salesPersonGps.capturedAt,
    capturedBy: lead.salesPersonGps.capturedBy,
    capturedByName: lead.salesPersonGps.capturedByName,
    captureMethod: (lead.salesPersonGps.captureMethod || (lead.salesPersonGps.isManual ? 'MANUAL' : 'GPS')) as 'GPS' | 'MANUAL',
    addressLabel: lead.salesPersonGps.addressLabel,
  } : undefined);

  const siteLatRaw = lead.siteLocation?.latitude ?? lead.siteSurveyChecklist?.siteLocation?.latitude ?? lead.surveyDetails?.siteLatitude ?? (lead.siteSurveyChecklist?.latitude ? Number(lead.siteSurveyChecklist.latitude) : undefined);
  const siteLngRaw = lead.siteLocation?.longitude ?? lead.siteSurveyChecklist?.siteLocation?.longitude ?? lead.surveyDetails?.siteLongitude ?? (lead.siteSurveyChecklist?.longitude ? Number(lead.siteSurveyChecklist.longitude) : undefined);
  const resolvedSiteLoc = lead.siteLocation || lead.siteSurveyChecklist?.siteLocation || (
    siteLatRaw !== undefined && siteLngRaw !== undefined && !isNaN(Number(siteLatRaw)) && !isNaN(Number(siteLngRaw))
      ? {
          latitude: Number(siteLatRaw),
          longitude: Number(siteLngRaw),
          accuracyMeters: lead.surveyDetails?.locationAccuracyMeters ?? lead.siteSurveyChecklist?.gpsAccuracy,
          capturedAt: lead.surveyDetails?.locationCapturedAt || lead.siteSurveyChecklist?.completedAt || lead.siteSurveyUpdatedAt || '',
          capturedBy: lead.siteSurveyChecklist?.completedBy || lead.technicalEngineerId || '',
          capturedByName: lead.siteSurveyChecklist?.completedByName || lead.siteSurveyChecklist?.surveyorName || lead.technicalEngineerName || 'Technical Engineer',
          captureMethod: ((lead.siteSurveyChecklist?.captureMethod || (lead.surveyDetails?.isLocationManuallyEntered ? 'MANUAL' : 'GPS')) as 'GPS' | 'MANUAL'),
        }
      : undefined
  );

  const [installationAddress, setInstallationAddress] = useState<string>(
    lead?.installationAddress || lead?.salesLocation?.addressLabel || ''
  );
  const [isGeocoding, setIsGeocoding] = useState(false);

  useEffect(() => {
    if (lead?.installationAddress) {
      setInstallationAddress(lead.installationAddress);
    } else if (resolvedSalesLoc?.latitude && resolvedSalesLoc?.longitude) {
      setIsGeocoding(true);
      geocodingService.reverseGeocode(resolvedSalesLoc.latitude, resolvedSalesLoc.longitude)
        .then((res) => {
          if (res.success && res.address) {
            setInstallationAddress(res.address);
            if (lead?.id) {
              crmService.updateLead(lead.id, {
                installationAddress: res.address,
                installationAddressSource: 'SALES_GPS_REVERSE_GEOCODE',
                installationAddressGeocodedAt: new Date().toISOString(),
              }, currentUser).catch(() => {});
            }
          }
        })
        .finally(() => setIsGeocoding(false));
    }
  }, [resolvedSalesLoc?.latitude, resolvedSalesLoc?.longitude, lead?.id, lead?.installationAddress]);

  const defaultTechnicalMember: UserProfile = {
    uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
    id: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
    name: 'Sreedhu Varaka',
    displayName: 'Sreedhu Varaka',
    email: 'sreeduvaraka2003@gmail.com',
    phone: '+91 94433 12345',
    phoneNumber: '+91 94433 12345',
    role: 'TECHNICAL',
    roleId: 'role_technical',
    active: true,
    status: 'ACTIVE',
    organizationId: lead?.organizationId || 'org_videep_solar_main',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };
  const sreedhuMember = defaultTechnicalMember;

  // Filter technical team members
  const rawTechnical = teamMembers.filter(
    (m) => m.role === 'TECHNICAL' || (m as any).roleId === 'TECHNICAL' || (m as any).roleId === 'role_technical' || (m as any).roleId?.includes?.('technical')
  );
  const technicalMembers = rawTechnical.length > 0 ? rawTechnical : teamMembers;

  const otherTechMembers = technicalMembers.filter(
    (m) => m.email?.toLowerCase() !== 'sreeduvaraka2003@gmail.com' && m.uid !== 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3'
  );

  const availableTechnicalMembers: UserProfile[] = [
    sreedhuMember,
    ...otherTechMembers,
  ];

  // =========================================================================
  // MANDATORY SALES ORDER FORM VALIDATION INVARIANTS
  // =========================================================================
  const form = lead.salesOrderForm;
  const isFormStatusComplete = lead.salesOrderFormStatus === 'COMPLETED' || lead.salesOrderFormStatus === 'SUBMITTED';
  const isFormSavedInDb = Boolean(form && (form.savedAt || form.submittedAt) && isFormStatusComplete);

  // Real-time checklist calculation based on actual saved form data
  const checklist = {
    customerDetails: Boolean(
      (form?.customerName?.trim() || lead.contactPerson?.trim()) && 
      (form?.customerContactNumber?.trim() || lead.phone?.trim())
    ),
    siteDetails: Boolean(
      (form?.billingAddress?.trim() || lead.address?.trim()) && 
      (form?.tnebConsumerNumber?.trim() || lead.city?.trim() || form?.tnebConsumerName?.trim())
    ),
    requirementDetails: Boolean(
      form?.solarPlantCapacity?.trim() && 
      (form?.ebSanctionedLoadAndPhase?.trim() || form?.tariffCode?.trim() || form?.averageUnitsPerMonth?.trim() || lead.capacityKw)
    ),
    documentsAndSpecs: Boolean(
      form?.panelMakeWattsAndNos?.trim() || 
      form?.inverterMakeAndCapacity?.trim() || 
      form?.totalProjectCost?.trim() || 
      ((lead as any).documents && (lead as any).documents.length > 0)
    ),
    savedAndSubmitted: isFormSavedInDb,
  };

  const completedChecklistCount = Object.values(checklist).filter(Boolean).length;
  const checklistPercentage = Math.round((completedChecklistCount / 5) * 100);

  // Strict invariant: Must be saved AND have customer, site, and technical capacity details
  const isSalesOrderFormFullyCompleted = 
    isFormSavedInDb && 
    checklist.customerDetails && 
    checklist.siteDetails && 
    checklist.requirementDetails;

  const isTechnicalAssigned = Boolean(lead.technicalEngineerId || lead.assignedTechnicalId);
  const isQuotationAdminApproved =
    linkedQuotation?.adminApprovalStatus === 'APPROVED' ||
    linkedQuotation?.status === 'APPROVED' ||
    lead.adminApprovalStatus === 'APPROVED' ||
    lead.quotationStatus === 'APPROVED';

  // Controls for Technical Assignment Card: requires Initial SO Form (Quotation Admin approval is NOT required)
  const isAssignUnlocked = isSalesOrderFormFullyCompleted;
  const canAssignCTA = isAssignUnlocked && Boolean(selectedTechnicalId) && !isAssigningTechnical;

  const isSurveyCompleted =
    lead.siteSurveyFormStatus === 'COMPLETED' ||
    lead.siteSurveyStatus === 'COMPLETED' ||
    lead.siteSurveyFormStatus === 'SUBMITTED';

  const canCreateFinalSo =
    (currentUser.role === 'SALES' || currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER' || currentUser.role === 'TELECALLING' || currentUser.role === 'EMPLOYEE' || lead.assignedTo === currentUser.uid || !currentUser.role) &&
    Boolean(linkedQuotation || lead.quotationNumber) &&
    linkedQuotation?.isCurrentVersion !== false &&
    !lead.salesOrderId &&
    !linkedQuotation?.salesOrderId;

  // =========================================================================
  // HANDLERS
  // =========================================================================
  const handleAddRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemarkText.trim()) return;
    setIsAddingRemark(true);

    try {
      await crmService.addLeadRemarks(lead.id, newRemarkText.trim(), currentUser, noteFollowUpDate || undefined);
      const updated = await crmService.getLeadById(lead.id);
      if (updated) {
        onLeadUpdated(updated);
      }
      setNewRemarkText('');
      setNoteFollowUpDate('');
      setShowAddNoteInput(false);
    } catch (err) {
      console.error('Error adding remark:', err);
    } finally {
      setIsAddingRemark(false);
    }
  };

  const handleReassignSales = async (newUserId: string) => {
    const assignedUser = teamMembers.find(t => t.uid === newUserId);
    const name = (assignedUser ? (assignedUser.name || assignedUser.displayName) : '') || 'Unassigned';

    try {
      await crmService.assignLead(lead.id, newUserId, name, currentUser, assignedUser?.email);
      const updated = await crmService.getLeadById(lead.id);
      if (updated) {
        onLeadUpdated(updated);
      }
      setIsReassigningSales(false);
    } catch (err) {
      console.error('Error reassigning lead:', err);
    }
  };

  const handleDirectAssignTechnical = async () => {
    if (!selectedTechnicalId) return;
    
    // Strict client-side verification
    if (!isSalesOrderFormFullyCompleted) {
      setTechnicalAssignError('Cannot assign: Sales Order Form must be completely filled in and saved first.');
      return;
    }

    const engineer = availableTechnicalMembers.find(m => m.uid === selectedTechnicalId) || teamMembers.find(m => m.uid === selectedTechnicalId);
    const engineerName = engineer?.name || engineer?.displayName || 'Technical Engineer';

    setIsAssigningTechnical(true);
    setTechnicalAssignError(null);
    setTechnicalAssignSuccess(null);

    try {
      const updated = await crmService.transferLeadToTechnical(
        lead.id,
        selectedTechnicalId,
        engineerName,
        'Direct assignment via CRM Lead Details',
        currentUser
      );
      onLeadUpdated(updated);
      setTechnicalAssignSuccess(`Assigned to ${engineerName} successfully!`);
      setSelectedTechnicalId('');
      setTimeout(() => setTechnicalAssignSuccess(null), 4000);
    } catch (err) {
      console.error('Assignment error:', err);
      setTechnicalAssignError(err instanceof Error ? err.message : 'Failed to assign technical engineer.');
    } finally {
      setIsAssigningTechnical(false);
    }
  };

  const handleCaptureSalesGpsBrowser = () => {
    if (!lead || !navigator.geolocation) {
      setGpsFeedback('Browser GPS unavailable. Enter Latitude & Longitude manually.');
      return;
    }
    setSavingGps(true);
    setGpsFeedback(null);
    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const updated = await crmService.saveSalesPersonGps(
            lead.id,
            {
              latitude: Number(pos.coords.latitude.toFixed(6)),
              longitude: Number(pos.coords.longitude.toFixed(6)),
              accuracyMeters: Math.round(pos.coords.accuracy || 0),
              isManual: false,
            },
            currentUser
          );
          onLeadUpdated(updated);
          setGpsFeedback('Sales GPS coordinates saved.');
        } catch (err: any) {
          setGpsFeedback(err?.message || 'Failed to save Sales GPS.');
        } finally {
          setSavingGps(false);
        }
      },
      () => {
        setSavingGps(false);
        setGpsFeedback('Location permission denied. Enter Latitude & Longitude manually.');
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const handleSaveSalesGpsManual = async () => {
    if (!lead) return;
    if (!gpsLatInput.trim() || !gpsLngInput.trim()) {
      setGpsFeedback('Enter both numeric latitude and longitude.');
      return;
    }
    setSavingGps(true);
    setGpsFeedback(null);
    try {
      const updated = await crmService.saveSalesPersonGps(
        lead.id,
        {
          latitude: gpsLatInput.trim(),
          longitude: gpsLngInput.trim(),
          isManual: true,
        },
        currentUser
      );
      onLeadUpdated(updated);
      setGpsFeedback('Sales GPS coordinates saved.');
    } catch (err: any) {
      setGpsFeedback(err?.message || 'Failed to save Sales GPS.');
    } finally {
      setSavingGps(false);
    }
  };

  const getInitials = (name?: string | null) => {
    if (!name) return 'SO';
    return name
      .split(' ')
      .map(n => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase();
  };

  const getTemperatureBadge = (temp: Lead['temperature']) => {
    switch (temp) {
      case 'HOT':
        return 'bg-rose-50 text-rose-600 border-rose-200';
      case 'WARM':
        return 'bg-amber-50 text-amber-600 border-amber-200';
      case 'COLD':
        return 'bg-slate-100 text-slate-600 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case 'NEW':
        return 'bg-blue-50 text-blue-600 border-blue-200';
      case 'ASSIGNED':
        return 'bg-indigo-50 text-indigo-600 border-indigo-200';
      case 'CONTACTED':
        return 'bg-sky-50 text-sky-700 border-sky-200';
      case 'FOLLOW_UP':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'QUALIFIED':
        return 'bg-indigo-50 text-indigo-700 border-indigo-200';
      case 'OPPORTUNITY':
      case 'WON':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200 font-bold';
      case 'LOST':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'CLOSED':
        return 'bg-slate-100 text-slate-700 border-slate-200';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  const salesOrderFormStatusLabel = isSalesOrderFormFullyCompleted 
    ? 'COMPLETED' 
    : (completedChecklistCount > 0 || lead.salesOrderFormStatus === 'DRAFT')
    ? 'IN PROGRESS'
    : 'PENDING';

  const salesOrderFormBadgeStyle = isSalesOrderFormFullyCompleted
    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
    : salesOrderFormStatusLabel === 'IN PROGRESS'
    ? 'bg-amber-50 text-amber-700 border-amber-200'
    : 'bg-orange-50 text-orange-700 border-orange-200';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200 select-none">
      <div className="bg-[#F8FAFC] border border-slate-200/90 rounded-2xl shadow-2xl max-w-7xl w-full max-h-[92vh] flex flex-col overflow-hidden text-slate-800">
        
        {/* =================================================================== */}
        {/* 1. TOP HEADER (Reference ID, Customer, Badges, Edit, Close) */}
        {/* =================================================================== */}
        <div className="px-6 py-3.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3">
            <span className="font-sans text-xs px-2.5 py-1 rounded-md bg-orange-50 border border-orange-200 text-orange-600 font-bold">
              {sanitizeLeadNumber(lead.leadNumber)}
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                <span>{sanitizeText(getCanonicalCustomerName(lead))}</span>
                {lead.companyName && lead.companyName !== getCanonicalCustomerName(lead) && (
                  <span className="text-xs sm:text-sm font-normal text-slate-400">
                    ({sanitizeText(lead.companyName)})
                  </span>
                )}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${getStatusBadge(lead.status)}`}>
                  {lead.status}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border flex items-center gap-1 ${getTemperatureBadge(lead.temperature)}`}>
                  <Flame className="h-3 w-3" />
                  <span>{lead.temperature}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200">
                  {lead.priority} Priority
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onEditClick(lead)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 border border-slate-200 transition-colors shadow-2xs cursor-pointer"
            >
              <Edit3 className="h-3.5 w-3.5 text-slate-500" />
              <span>Edit Lead</span>
            </button>
            <button
              type="button"
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="More options"
            >
              <MoreVertical className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 transition-colors cursor-pointer"
              title="Close modal (Esc)"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* 2. SUB-HEADER BAR (Status Controls, Sales Person, Follow-up) */}
        {/* =================================================================== */}
        <div className="px-6 py-2.5 bg-white border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs shrink-0">
          {/* Status buttons */}
          <div className="flex items-center gap-2 overflow-x-auto py-0.5">
            <span className="text-[11px] font-medium text-slate-400 mr-1">Status:</span>
            {(['CONTACTED', 'FOLLOW_UP', 'QUALIFIED', 'WON', 'LOST'] as LeadStatus[]).map((st) => {
              const isCurrent = lead.status === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => onStatusChangeRequest(lead, st)}
                  disabled={isCurrent}
                  className={`px-3 py-1 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                    isCurrent
                      ? 'bg-blue-50 text-blue-600 border border-blue-400 shadow-2xs font-bold'
                      : 'bg-white text-slate-600 border border-slate-200 hover:border-slate-300 hover:text-slate-900'
                  }`}
                >
                  {st.replace('_', '-')}
                </button>
              );
            })}
          </div>

          {/* Assigned Sales Person & Follow-up CTA */}
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <span className="text-[11px] font-medium text-slate-400">Assigned To</span>
              {currentUser.role === 'SALES' ? (
                <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 font-semibold text-xs">
                  <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center">
                    {getInitials(lead.assignedToName)}
                  </div>
                  <span>{lead.assignedToName || 'Unassigned'}</span>
                </div>
              ) : (
                <div className="relative">
                  <button
                    type="button"
                    onClick={() => setIsReassigningSales(!isReassigningSales)}
                    className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 border border-slate-200 text-slate-700 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    <div className="w-5 h-5 rounded-full bg-blue-600 text-white font-bold text-[10px] flex items-center justify-center">
                      {getInitials(lead.assignedToName)}
                    </div>
                    <span>{lead.assignedToName || 'Select Salesperson'}</span>
                    <ChevronDown className="h-3 w-3 text-slate-400" />
                  </button>
                  {isReassigningSales && (
                    <div className="absolute right-0 mt-1 w-52 bg-white border border-slate-200 rounded-lg shadow-xl z-30 py-1">
                      <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase border-b border-slate-100">
                        Assign Sales Person
                      </div>
                      <div className="max-h-48 overflow-y-auto">
                        {teamMembers.map((m) => (
                          <button
                            key={m.uid}
                            type="button"
                            onClick={() => handleReassignSales(m.uid)}
                            className="w-full text-left px-3 py-1.5 text-xs text-slate-700 hover:bg-blue-50 hover:text-blue-700 flex items-center justify-between cursor-pointer"
                          >
                            <span>{m.name || m.displayName}</span>
                            <span className="text-[10px] text-slate-400">({m.role})</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => onScheduleFollowUp(lead)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-200 text-xs font-semibold transition-colors cursor-pointer shadow-2xs"
            >
              <Calendar className="h-3.5 w-3.5 text-purple-600" />
              <span>Schedule Follow-up</span>
            </button>
          </div>
        </div>

        {/* =================================================================== */}
        {/* 3. END-TO-END SOLAR PROJECT WORKFLOW (5-Step Horizontal Stepper) */}
        {/* =================================================================== */}
        <div className="px-6 pt-3 shrink-0">
          <div className="bg-blue-50/40 border border-blue-100 rounded-xl p-3">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <Zap className="h-4 w-4 text-blue-600" />
                <span>End-to-End Solar Project Workflow</span>
              </span>
              <span className="text-[11px] text-slate-400 hidden sm:inline">
                Follow sequentially to convert lead to customer
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2 text-xs">
              {/* Step 1: Initial Sales Order Form */}
              <div 
                onClick={() => onOpenSalesOrderForm && onOpenSalesOrderForm(lead)}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  activeTab === 'salesForm' || isSalesOrderFormFullyCompleted
                    ? 'bg-white border-2 border-blue-500 shadow-xs'
                    : 'bg-white/80 border-slate-200 hover:border-blue-300'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isSalesOrderFormFullyCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    {isSalesOrderFormFullyCompleted ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      <FileText className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">
                      1. Sales Order Form
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      Initial specs & Sales GPS
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 2: Quotation Preparation */}
              <div 
                onClick={() => {
                  if (lead.quotationNumber || lead.quotationId) {
                    setActiveTab('quotation');
                  } else if (onPrepareQuotation) {
                    onPrepareQuotation(lead);
                  }
                }}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  lead.salesOrderId || linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED'
                    ? 'bg-emerald-50/50 border-emerald-300 hover:border-emerald-500' 
                    : lead.quotationNumber || lead.quotationId
                      ? 'bg-blue-50/40 border-blue-300 hover:border-blue-500'
                      : 'bg-white border-slate-200 hover:border-blue-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    lead.salesOrderId || linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED'
                      ? 'bg-emerald-100 text-emerald-700'
                      : lead.quotationNumber || lead.quotationId
                        ? 'bg-blue-100 text-blue-700'
                        : 'bg-blue-50 text-blue-600'
                  }`}>
                    {lead.salesOrderId || linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED' ? (
                      <CheckCircle2 className="h-3.5 w-3.5" />
                    ) : (
                      <Calculator className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">
                      2. {lead.quotationNumber ? lead.quotationNumber : 'Quotation Prep'}
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {lead.salesOrderId
                        ? 'Converted to SO'
                        : (linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED')
                        ? 'Customer Accepted'
                        : isQuotationAdminApproved
                        ? 'Admin Approved'
                        : lead.quotationNumber
                        ? 'Quotation Ready'
                        : 'Prepare & Submit'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 3: Technical Assignment (Allowed regardless of Quotation approval status) */}
              <div 
                onClick={() => {
                  if (isAssignUnlocked && onOpenTransferTechnical) {
                    onOpenTransferTechnical(lead);
                  }
                }}
                className={`p-2.5 rounded-xl border transition-all ${
                  isTechnicalAssigned
                    ? 'bg-white border-slate-200 hover:border-blue-300 cursor-pointer'
                    : !isAssignUnlocked
                    ? 'bg-slate-50 border-slate-200 opacity-75 cursor-not-allowed'
                    : 'bg-white border-slate-200 hover:border-blue-400 cursor-pointer'
                }`}
                title={!isAssignUnlocked ? 'Complete Sales Order Form first' : 'Assign Technical Person'}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isTechnicalAssigned 
                      ? 'bg-emerald-50 text-emerald-600' 
                      : !isAssignUnlocked 
                      ? 'bg-slate-100 text-slate-400' 
                      : 'bg-indigo-50 text-indigo-600'
                  }`}>
                    {isTechnicalAssigned ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : !isAssignUnlocked ? (
                      <Lock className="h-3.5 w-3.5" />
                    ) : (
                      <UserCheck className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">
                      3. Tech Assignment
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {isTechnicalAssigned ? (lead.technicalEngineerName || 'Assigned') : !isAssignUnlocked ? 'Needs SO Form' : 'Assign technical'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 4: Site Survey */}
              <div 
                onClick={() => isTechnicalAssigned && onOpenSiteSurvey && onOpenSiteSurvey(lead)}
                className={`p-2.5 rounded-xl border transition-all ${
                  isSurveyCompleted
                    ? 'bg-white border-slate-200 hover:border-blue-300 cursor-pointer'
                    : !isTechnicalAssigned
                    ? 'bg-slate-50 border-slate-200 opacity-75 cursor-not-allowed'
                    : 'bg-white border-slate-200 hover:border-blue-400 cursor-pointer'
                }`}
                title={!isTechnicalAssigned ? 'Assign Technical Person first' : 'Site Survey Checklist'}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    isSurveyCompleted ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'
                  }`}>
                    {isSurveyCompleted ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      <ClipboardCheck className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">
                      4. Site Survey
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {isSurveyCompleted ? 'Submitted & Locked' : 'Actual GPS & roof check'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Step 5: Convert to Sales Order */}
              <div 
                onClick={() => setActiveTab('quotation')}
                className={`p-2.5 rounded-xl border transition-all cursor-pointer ${
                  lead.salesOrderId
                    ? 'bg-emerald-50/50 border-emerald-300'
                    : (linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED')
                    ? 'bg-amber-50/50 border-amber-300 hover:border-amber-400'
                    : 'bg-white border-slate-200 hover:border-blue-400'
                }`}
              >
                <div className="flex items-center gap-2 mb-1">
                  <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${
                    lead.salesOrderId 
                      ? 'bg-emerald-100 text-emerald-700' 
                      : (linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED')
                      ? 'bg-amber-100 text-amber-700'
                      : 'bg-blue-50 text-blue-600'
                  }`}>
                    {lead.salesOrderId ? (
                      <Check className="h-3.5 w-3.5 stroke-[3]" />
                    ) : (
                      <ShoppingBag className="h-3.5 w-3.5" />
                    )}
                  </div>
                  <div className="truncate">
                    <span className="font-bold text-[11px] text-slate-900 block truncate">
                      5. Convert to Sales Order
                    </span>
                    <span className="text-[10px] text-slate-400 block truncate">
                      {lead.salesOrderId 
                        ? 'Final SO Linked' 
                        : (linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED')
                        ? 'Ready to Convert'
                        : (lead.customerAcceptanceStatus || 'Awaiting Customer').replace(/_/g, ' ')}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* =================================================================== */}
        {/* 4. TAB NAVIGATION */}
        {/* =================================================================== */}
        <div className="px-6 pt-3 bg-white border-b border-slate-200 flex items-center gap-6 text-xs font-semibold shrink-0 overflow-x-auto">
          {[
            { key: 'overview', label: 'Overview' },
            { key: 'salesForm', label: 'Sales Order Form' },
            { key: 'survey', label: 'Site Survey' },
            { key: 'quotation', label: 'Quotation' },
            { key: 'timeline', label: 'Activity Timeline' },
            { key: 'documents', label: `Documents (${(lead as any).documents?.length || 0})` },
          ].map((tab) => {
            const isTabActive = activeTab === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => setActiveTab(tab.key as TabKey)}
                className={`pb-2.5 transition-all whitespace-nowrap cursor-pointer ${
                  isTabActive
                    ? 'text-blue-600 border-b-2 border-blue-600 font-bold'
                    : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent font-medium'
                }`}
              >
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* =================================================================== */}
        {/* 5. MAIN CONTENT AREA (2-Column Layout) */}
        {/* =================================================================== */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            
            {/* ------------------------------------------------------------- */}
            {/* LEFT / MAIN COLUMN (lg:col-span-8) */}
            {/* ------------------------------------------------------------- */}
            <div className="lg:col-span-8 space-y-4">
              
              {activeTab === 'overview' && (
                <>
                  {/* 2x2 Grid of Overview Information Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    
                    {/* Card 1: Contact Information */}
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <Phone className="h-4 w-4 text-blue-600" />
                          <span>Contact Information</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => onEditClick(lead)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="grid grid-cols-[105px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Customer Name</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-900 font-semibold truncate">{sanitizeText(getCanonicalCustomerName(lead))}</span>
                        </div>
                        <div className="grid grid-cols-[105px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Company</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800 truncate">{sanitizeText(lead.companyName) || '—'}</span>
                        </div>
                        <div className="grid grid-cols-[105px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Phone</span>
                          <span className="text-slate-400">:</span>
                          <div className="flex items-center justify-between">
                            <span className="text-slate-900 font-medium">{lead.phone}</span>
                            <a 
                              href={`tel:${lead.phone}`}
                              className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                              title="Call customer"
                            >
                              <Phone className="h-3.5 w-3.5" />
                            </a>
                          </div>
                        </div>
                        <div className="grid grid-cols-[105px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Email</span>
                          <span className="text-slate-400">:</span>
                          <div className="flex items-center justify-between truncate">
                            <span className="text-slate-800 truncate">{lead.email || '—'}</span>
                            {lead.email && (
                              <a 
                                href={`mailto:${lead.email}`}
                                className="p-1 text-blue-600 hover:bg-blue-50 rounded transition-colors shrink-0"
                                title="Send email"
                              >
                                <Mail className="h-3.5 w-3.5" />
                              </a>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-[105px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Lead Source</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800">{lead.source || 'Digital Ads'}</span>
                        </div>
                      </div>
                    </div>

                    {/* Card 2: Installation Site Address */}
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <MapPin className="h-4 w-4 text-blue-600" />
                          <span>Installation Site Address</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => onEditClick(lead)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <div className="flex items-start justify-between gap-3 text-xs">
                        <div className="space-y-1.5 flex-1">
                          <div className="grid grid-cols-[65px_10px_1fr] items-start">
                            <span className="text-slate-500 font-medium">Street</span>
                            <span className="text-slate-400">:</span>
                            <span className="text-slate-800 line-clamp-2">{sanitizeText(lead.address) || '—'}</span>
                          </div>
                          <div className="grid grid-cols-[65px_10px_1fr] items-center">
                            <span className="text-slate-500 font-medium">City</span>
                            <span className="text-slate-400">:</span>
                            <span className="text-slate-800 font-semibold">{lead.city || '—'}</span>
                          </div>
                          <div className="grid grid-cols-[65px_10px_1fr] items-center">
                            <span className="text-slate-500 font-medium">State</span>
                            <span className="text-slate-400">:</span>
                            <span className="text-slate-800">{lead.state || '—'}</span>
                          </div>
                          <div className="grid grid-cols-[65px_10px_1fr] items-center">
                            <span className="text-slate-500 font-medium">Pincode</span>
                            <span className="text-slate-400">:</span>
                            <span className="font-sans text-slate-800">{lead.pincode || '—'}</span>
                          </div>
                        </div>

                        {/* Mini Map Thumbnail */}
                        <div className="w-28 h-24 rounded-lg bg-blue-50/70 border border-blue-100 relative overflow-hidden flex flex-col items-center justify-center p-1.5 shrink-0">
                          <div className="absolute inset-0 opacity-40 bg-[radial-gradient(#3b82f6_1px,transparent_1px)] [background-size:8px_8px]" />
                          <svg className="absolute inset-0 w-full h-full stroke-blue-200 fill-none opacity-60" viewBox="0 0 100 80">
                            <path d="M 0 30 Q 30 20 60 40 T 100 35" strokeWidth="3" />
                            <path d="M 40 0 Q 45 40 50 80" strokeWidth="2.5" />
                            <path d="M 10 70 Q 50 60 90 75" strokeWidth="2" />
                          </svg>
                          <div className="relative z-10 flex flex-col items-center">
                            <MapPin className="h-6 w-6 text-rose-500 fill-rose-500 drop-shadow-sm animate-pulse" />
                          </div>
                          <a
                            href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(
                              lead.salesPersonGps
                                ? `${lead.salesPersonGps.latitude},${lead.salesPersonGps.longitude}`
                                : `${lead.address || ''}, ${lead.city || ''}, ${lead.state || ''} ${lead.pincode || ''}`
                            )}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="relative z-10 mt-1 flex items-center gap-1 text-[10px] font-semibold text-blue-600 bg-white hover:bg-slate-50 px-2 py-0.5 rounded shadow-2xs border border-blue-200"
                          >
                            <Map className="h-3 w-3" />
                            <span>View on Map</span>
                          </a>
                        </div>
                      </div>

                      {/* Dual Location Synchronization Panel: Strictly Separate Sales vs Survey GPS */}
                      <div className="pt-2.5 border-t border-slate-100 space-y-2.5">
                        {/* Installation Site Location (Generated from Sales Person Mobile GPS) */}
                        <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200 space-y-2">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-xs font-bold text-amber-950 flex items-center gap-1.5">
                              <Navigation className="h-4 w-4 text-amber-600" />
                              <span>Installation Site Location</span>
                            </span>
                            {resolvedSalesLoc ? (
                              <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${
                                resolvedSalesLoc.captureMethod === 'MANUAL'
                                  ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              }`}>
                                {resolvedSalesLoc.captureMethod} • SALES CAPTURE
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">Awaiting Sales Mobile GPS</span>
                            )}
                          </div>

                          {/* Installation Site Address from Reverse Geocoding */}
                          <div className="p-2.5 rounded-lg bg-white border border-amber-200/60 space-y-1">
                            <div className="flex items-center justify-between">
                              <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                                Installation Site Address
                              </span>
                              {isGeocoding && (
                                <span className="text-[10px] text-amber-600 flex items-center gap-1">
                                  <Loader2 className="h-3 w-3 animate-spin" />
                                  <span>Reverse geocoding...</span>
                                </span>
                              )}
                            </div>
                            <p className="text-xs font-semibold text-slate-900 leading-relaxed">
                              {installationAddress || (resolvedSalesLoc ? `Site Coordinates: ${resolvedSalesLoc.latitude}, ${resolvedSalesLoc.longitude}` : 'No installation coordinates captured yet.')}
                            </p>
                          </div>

                          {resolvedSalesLoc && (
                            <div className="text-[11px] space-y-1.5 pt-1">
                              <div className="flex items-center justify-between gap-2 bg-amber-100/40 p-2 rounded-lg">
                                <div className="space-y-0.5">
                                  <div className="text-[10px] text-slate-500">Coordinates (Latitude, Longitude)</div>
                                  <span className="font-mono font-bold text-slate-900 text-xs">
                                    {resolvedSalesLoc.latitude}, {resolvedSalesLoc.longitude}
                                  </span>
                                </div>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${resolvedSalesLoc.latitude},${resolvedSalesLoc.longitude}`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-white hover:bg-slate-50 text-blue-600 border border-blue-200 font-semibold text-[11px] shadow-2xs shrink-0 cursor-pointer"
                                >
                                  <Map className="h-3 w-3" />
                                  <span>Open in Google Maps ↗</span>
                                </a>
                              </div>

                              <div className="text-[10px] text-slate-600 flex flex-wrap gap-x-3 gap-y-1 px-1">
                                {resolvedSalesLoc.accuracyMeters !== undefined && (
                                  <span>GPS Accuracy: ±{resolvedSalesLoc.accuracyMeters}m</span>
                                )}
                                {resolvedSalesLoc.capturedByName && (
                                  <span>Captured By: {resolvedSalesLoc.capturedByName}</span>
                                )}
                                {resolvedSalesLoc.capturedAt && (
                                  <span>Captured At: {new Date(resolvedSalesLoc.capturedAt).toLocaleString('en-IN')}</span>
                                )}
                              </div>
                            </div>
                          )}
                          {canEdit && currentUser.role !== 'TECHNICAL' && (
                            <div className="flex flex-wrap items-center gap-1.5 pt-1">
                              <input
                                type="text"
                                value={gpsLatInput}
                                onChange={(e) => setGpsLatInput(e.target.value)}
                                placeholder="Latitude"
                                className="w-24 px-2 py-1 border border-slate-200 bg-white rounded text-[11px] font-mono"
                              />
                              <input
                                type="text"
                                value={gpsLngInput}
                                onChange={(e) => setGpsLngInput(e.target.value)}
                                placeholder="Longitude"
                                className="w-24 px-2 py-1 border border-slate-200 bg-white rounded text-[11px] font-mono"
                              />
                              <button
                                type="button"
                                disabled={savingGps}
                                onClick={handleSaveSalesGpsManual}
                                className="px-2.5 py-1 rounded bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 font-semibold text-[11px] cursor-pointer"
                              >
                                Save Manual
                              </button>
                              <button
                                type="button"
                                disabled={savingGps}
                                onClick={handleCaptureSalesGpsBrowser}
                                className="px-2.5 py-1 rounded bg-amber-100 hover:bg-amber-200 text-amber-900 border border-amber-300 font-semibold text-[11px] cursor-pointer"
                              >
                                {savingGps ? 'Saving...' : 'Capture Live'}
                              </button>
                            </div>
                          )}
                          {gpsFeedback && (
                            <p className="text-[10px] text-slate-700">{gpsFeedback}</p>
                          )}
                        </div>

                        {/* 2. Technical Site Survey Location */}
                        <div className="p-2.5 rounded-lg bg-purple-50/70 border border-purple-200/80 space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-bold text-purple-950 flex items-center gap-1.5">
                              <MapPin className="h-3.5 w-3.5 text-purple-600" />
                              <span>2. Technical Site Survey Location</span>
                            </span>
                            {resolvedSiteLoc ? (
                              <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                                resolvedSiteLoc.captureMethod === 'MANUAL'
                                  ? 'bg-orange-100 text-orange-800 border border-orange-300'
                                  : 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              }`}>
                                {resolvedSiteLoc.captureMethod}{lead.siteLocationConfirmed ? ' • CONFIRMED' : ''}
                              </span>
                            ) : (
                              <span className="text-[10px] text-slate-400">Pending Site Survey</span>
                            )}
                          </div>
                          {resolvedSiteLoc ? (
                            <div className="text-[11px] space-y-0.5">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-mono font-bold text-slate-900">
                                  {resolvedSiteLoc.latitude}, {resolvedSiteLoc.longitude}
                                </span>
                                <a
                                  href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${resolvedSiteLoc.latitude},${resolvedSiteLoc.longitude}`)}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[10px] font-semibold text-purple-700 hover:underline shrink-0"
                                >
                                  Open Map ↗
                                </a>
                              </div>
                              <div className="text-[10px] text-slate-600 flex flex-wrap gap-x-2">
                                {resolvedSiteLoc.accuracyMeters !== undefined && (
                                  <span>Accuracy: ±{resolvedSiteLoc.accuracyMeters}m</span>
                                )}
                                {resolvedSiteLoc.capturedByName && (
                                  <span>By: {resolvedSiteLoc.capturedByName}</span>
                                )}
                                {resolvedSiteLoc.capturedAt && (
                                  <span>{new Date(resolvedSiteLoc.capturedAt).toLocaleString('en-IN')}</span>
                                )}
                              </div>
                            </div>
                          ) : (
                            <p className="text-[10px] text-slate-500">
                              Actual customer rooftop coordinates are captured separately by the assigned Technical Engineer during Site Survey.
                            </p>
                          )}
                        </div>
                      </div>
                    </div>

                    {/* Card 3: Commercial & Project Scope */}
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <IndianRupee className="h-4 w-4 text-blue-600" />
                          <span>Commercial & Project Scope</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => onEditClick(lead)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="grid grid-cols-[115px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Product Interest</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-900 font-semibold">{lead.productInterest || 'Commercial Rooftop'}</span>
                        </div>
                        <div className="grid grid-cols-[115px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Estimated Value</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-orange-600 font-bold text-sm">
                            ₹{lead.estimatedValue ? lead.estimatedValue.toLocaleString('en-IN') : '0'}
                          </span>
                        </div>
                        <div className="grid grid-cols-[115px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Next Follow-up</span>
                          <span className="text-slate-400">:</span>
                          <div>
                            {lead.nextFollowUpDate ? (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                                {new Date(lead.nextFollowUpDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })}
                              </span>
                            ) : (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-purple-50 text-purple-700 border border-purple-100">
                                None scheduled
                              </span>
                            )}
                          </div>
                        </div>
                        <div className="grid grid-cols-[115px_10px_1fr] items-start pt-1">
                          <span className="text-slate-500 font-medium">Requirement Notes</span>
                          <span className="text-slate-400">:</span>
                          <p className="text-slate-700 line-clamp-2 leading-relaxed">
                            {lead.requirement || '5 kWp Rooftop Solar for commercial clinic premises'}
                          </p>
                        </div>
                      </div>
                    </div>

                    {/* Card 4: Additional Details */}
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                      <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                        <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                          <FileText className="h-4 w-4 text-blue-600" />
                          <span>Additional Details</span>
                        </h4>
                        <button
                          type="button"
                          onClick={() => onEditClick(lead)}
                          className="flex items-center gap-1 text-[11px] font-semibold text-slate-600 hover:text-blue-600 cursor-pointer"
                        >
                          <Edit3 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Consumer No.</span>
                          <span className="text-slate-400">:</span>
                          <span className="font-mono text-slate-800">
                            {lead.discomDetails?.discomConsumerNumber || lead.salesOrderForm?.tnebConsumerNumber || '—'}
                          </span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Plant Size</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-blue-600 font-bold">
                            {lead.capacityKw ? `${lead.capacityKw} kW (Estimated)` : (lead.salesOrderForm?.solarPlantCapacity ? `${lead.salesOrderForm.solarPlantCapacity} (Estimated)` : '5 kW (Estimated)')}
                          </span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Structure Type</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800">{lead.roofAnalysisRemarks || lead.salesOrderForm?.structureRoofTop || 'RCC Flat Roof'}</span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">System Type</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800 font-semibold">{lead.systemType || lead.technicalConfig?.systemType || 'On-Grid (Net Meter)'}</span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">Phase</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800">{lead.salesOrderForm?.ebSanctionedLoadAndPhase || (lead.discomDetails?.sanctionedLoadKw && lead.discomDetails.sanctionedLoadKw > 5 ? 'Three Phase' : 'Three Phase')}</span>
                        </div>
                        <div className="grid grid-cols-[95px_10px_1fr] items-center">
                          <span className="text-slate-500 font-medium">DISCOM</span>
                          <span className="text-slate-400">:</span>
                          <span className="text-slate-800">{lead.discomDetails?.discomName || '—'}</span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Live Cross-Platform Ecosystem Sync Status Strip */}
                  <div className="bg-white rounded-xl p-3.5 border border-slate-200/90 shadow-2xs grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">Phase 2 SO Form</span>
                      <span className="font-bold text-slate-900">{lead.salesOrderFormStatus || 'NOT_STARTED'}</span>
                      {lead.salesOrderFormUpdatedAt && (
                        <span className="text-[10px] text-slate-500 block">{new Date(lead.salesOrderFormUpdatedAt).toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">Quotation Status</span>
                      <span className="font-bold text-slate-900">
                        {linkedQuotation?.status || lead.quotationStatus || 'NOT_CREATED'}
                        {linkedQuotation?.version ? ` (v${linkedQuotation.version})` : ''}
                      </span>
                      {linkedQuotation?.updatedAt && (
                        <span className="text-[10px] text-slate-500 block">{new Date(linkedQuotation.updatedAt).toLocaleString('en-IN')}</span>
                      )}
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">Admin Approval</span>
                      <span className="font-bold text-slate-900">
                        {linkedQuotation?.adminApprovalStatus || lead.adminApprovalStatus || 'PENDING'}
                      </span>
                      {(linkedQuotation?.adminApprovedAt || linkedQuotation?.adminReviewedAt) && (
                        <span className="text-[10px] text-slate-500 block">
                          {new Date((linkedQuotation?.adminApprovedAt || linkedQuotation?.adminReviewedAt)!).toLocaleString('en-IN')}
                        </span>
                      )}
                    </div>
                    <div>
                      <span className="text-slate-400 font-semibold uppercase tracking-wider text-[9px] block">Site Survey</span>
                      <span className="font-bold text-slate-900">{lead.siteSurveyFormStatus || 'NOT_STARTED'}</span>
                      {lead.siteSurveyUpdatedAt && (
                        <span className="text-[10px] text-slate-500 block">{new Date(lead.siteSurveyUpdatedAt).toLocaleString('en-IN')}</span>
                      )}
                    </div>
                  </div>

                  {/* Card 5: Sales Notes & Remarks */}
                  <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                    <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                      <h4 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                        <MessageSquare className="h-4 w-4 text-blue-600" />
                        <span>Sales Notes & Remarks</span>
                      </h4>
                      <button
                        type="button"
                        onClick={() => setShowAddNoteInput(!showAddNoteInput)}
                        className="flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 bg-blue-50 px-2.5 py-1 rounded-md border border-blue-200 cursor-pointer"
                      >
                        <Plus className="h-3 w-3" />
                        <span>Add Note</span>
                      </button>
                    </div>

                    {showAddNoteInput && (
                      <form onSubmit={handleAddRemark} className="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-2.5">
                        <textarea
                          rows={2}
                          value={newRemarkText}
                          onChange={(e) => setNewRemarkText(e.target.value)}
                          placeholder="Type customer consultation note or sales remark..."
                          className="w-full p-2.5 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-hidden focus:border-blue-500 shadow-2xs"
                        />
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                          <div className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Calendar className="h-3.5 w-3.5 text-purple-600" />
                            <label className="text-[11px] font-semibold text-slate-700">Schedule Follow-up Date:</label>
                            <input
                              type="date"
                              value={noteFollowUpDate}
                              onChange={(e) => setNoteFollowUpDate(e.target.value)}
                              className="px-2 py-0.5 rounded border border-slate-200 bg-white text-xs font-mono font-medium focus:outline-hidden focus:border-purple-500 cursor-pointer"
                            />
                          </div>
                          <div className="flex items-center gap-2 ml-auto">
                            <button
                              type="button"
                              onClick={() => {
                                setShowAddNoteInput(false);
                                setNoteFollowUpDate('');
                              }}
                              className="px-2.5 py-1 rounded text-xs text-slate-600 hover:bg-slate-200 cursor-pointer"
                            >
                              Cancel
                            </button>
                            <button
                              type="submit"
                              disabled={isAddingRemark || !newRemarkText.trim()}
                              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold disabled:opacity-50 flex items-center gap-1.5 cursor-pointer shadow-xs"
                            >
                              {isAddingRemark ? <Loader2 className="h-3 w-3 animate-spin" /> : <Send className="h-3 w-3" />}
                              <span>Save Note</span>
                            </button>
                          </div>
                        </div>
                      </form>
                    )}

                    {/* Note Items List - Chronological Sales Notes & Remarks */}
                    <div className="space-y-2.5">
                      {Array.isArray((lead as any).notes) && (lead as any).notes.length > 0 ? (
                        (lead as any).notes.map((note: any) => (
                          <div key={note.id || note.createdAt} className="flex items-start gap-3 p-3 bg-slate-50/80 hover:bg-slate-50 rounded-xl border border-slate-200/70 transition-colors">
                            <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs">
                              {getInitials(note.authorName || lead.assignedToName || currentUser.name)}
                            </div>
                            <div className="flex-1 text-xs">
                              <div className="flex items-center justify-between">
                                <div className="flex items-center gap-1.5">
                                  <span className="font-bold text-slate-900">
                                    {note.authorName || lead.assignedToName || currentUser.name}
                                  </span>
                                  <span className="text-[10px] px-1.5 py-0.2 rounded bg-blue-50 text-blue-700 font-semibold border border-blue-200/60">
                                    {note.authorRole || 'Sales'}
                                  </span>
                                </div>
                                <span className="text-[10px] text-slate-400 font-sans">
                                  {note.createdAt ? new Date(note.createdAt).toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }) + ', ' + new Date(note.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                                </span>
                              </div>
                              <p className="text-slate-800 mt-1 leading-relaxed text-[11px] whitespace-pre-wrap">
                                {sanitizeText(note.text)}
                              </p>
                              {note.followUpDate && (
                                <div className="mt-1.5 flex items-center gap-1.5 text-[10px] font-semibold text-purple-700 bg-purple-50/80 px-2 py-0.5 rounded-md border border-purple-200/60 w-fit">
                                  <Calendar className="h-3 w-3 text-purple-600" />
                                  <span>Follow-up Scheduled: <strong className="font-sans font-bold">{note.followUpDate}</strong></span>
                                </div>
                              )}
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="flex items-start gap-3 p-3 bg-slate-50/70 rounded-xl border border-slate-200/60">
                          <div className="w-8 h-8 rounded-full bg-blue-600 text-white font-bold text-xs flex items-center justify-center shrink-0">
                            {getInitials(lead.assignedToName || currentUser.name)}
                          </div>
                          <div className="flex-1 text-xs">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-900">
                                {lead.assignedToName || currentUser.name} (Sales)
                              </span>
                              <span className="text-[11px] text-slate-400 font-sans">
                                {lead.updatedAt ? new Date(lead.updatedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : 'Recent'}
                              </span>
                            </div>
                            <p className="text-slate-700 mt-1 leading-relaxed text-[11px] whitespace-pre-wrap">
                              {sanitizeText(lead.remarks) || 'Inquired via website contact form.'}
                            </p>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </>
              )}

              {/* SALES ORDER FORM TAB CONTENT */}
              {activeTab === 'salesForm' && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <FileText className="h-4 w-4 text-blue-600" />
                        <span>Sales Order Form Specifications</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Mandatory technical and commercial parameters required before handover
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onOpenSalesOrderForm && onOpenSalesOrderForm(lead)}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      <span>{lead.salesOrderForm ? 'Edit Sales Order Form' : 'Fill Sales Order Form'}</span>
                    </button>
                  </div>

                  {lead.salesOrderForm ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                        <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">Customer & EB Account</span>
                        <div className="space-y-1">
                          <div className="flex justify-between"><span className="text-slate-500">Name:</span> <span className="font-semibold text-slate-900">{lead.salesOrderForm.customerName}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Contact:</span> <span className="font-semibold text-slate-900">{lead.salesOrderForm.customerContactNumber}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Billing Address:</span> <span className="text-slate-800 text-right truncate max-w-[200px]">{lead.salesOrderForm.billingAddress}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Consumer No:</span> <span className="font-mono font-bold text-blue-600">{lead.salesOrderForm.tnebConsumerNumber || '—'}</span></div>
                        </div>
                      </div>

                      <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                        <span className="font-bold text-slate-800 uppercase tracking-wider text-[11px] block">System Capacity & Commercials</span>
                        <div className="space-y-1">
                          <div className="flex justify-between"><span className="text-slate-500">Plant Capacity:</span> <span className="font-bold text-blue-600">{lead.salesOrderForm.solarPlantCapacity}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Sanctioned Load:</span> <span className="text-slate-900">{lead.salesOrderForm.ebSanctionedLoadAndPhase || '—'}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Total Project Cost:</span> <span className="font-bold text-orange-600">{lead.salesOrderForm.totalProjectCost || '—'}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Subsidy:</span> <span className="text-emerald-700 font-semibold">{lead.salesOrderForm.subsidy || '—'}</span></div>
                        </div>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-3">
                      <FileText className="h-10 w-10 text-slate-400" />
                      <p className="text-sm font-semibold text-slate-900">Sales Order Form has not been started yet</p>
                      <p className="text-xs text-slate-500 max-w-md">
                        Please complete and save the Sales Order Form to assign this lead to the Technical Team.
                      </p>
                      <button
                        type="button"
                        onClick={() => onOpenSalesOrderForm && onOpenSalesOrderForm(lead)}
                        className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs"
                      >
                        Fill Sales Order Form Now
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* SITE SURVEY TAB CONTENT */}
              {activeTab === 'survey' && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <ClipboardCheck className="h-4 w-4 text-blue-600" />
                        <span>Site Survey & Feasibility Checklist</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Technical engineer roof inspection and electrical verification
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setShowSurveyMediaModal(true)}
                        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-semibold border border-purple-200 transition-colors shadow-2xs cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5 text-purple-600" />
                        <span>Survey Media</span>
                        {lead.siteSurveyChecklist?.mediaSubmission?.mediaCompleted || 
                         (lead.siteSurveyChecklist?.mediaSubmission?.photos?.length === 4 && lead.siteSurveyChecklist?.mediaSubmission?.video?.url) ? (
                          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-700">4P + 1V</span>
                        ) : (lead.siteSurveyChecklist?.mediaSubmission?.photos?.length || 0) > 0 ? (
                          <span className="ml-1 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-700">
                            {lead.siteSurveyChecklist?.mediaSubmission?.photos?.length || 0}/4 Photos
                          </span>
                        ) : null}
                      </button>
                      <button
                        type="button"
                        onClick={() => onOpenSiteSurvey && onOpenSiteSurvey(lead)}
                        disabled={!isTechnicalAssigned}
                        className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-semibold shadow-xs cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>{lead.siteSurveyChecklist ? 'Edit Survey Checklist' : 'Fill Survey Checklist'}</span>
                      </button>
                    </div>
                  </div>

                  {lead.siteSurveyChecklist ? (
                    <div className="space-y-4">
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                          <span className="font-bold text-slate-800 text-[11px] block">Survey Findings</span>
                          <div className="flex justify-between"><span className="text-slate-500">Roof Type:</span> <span className="font-medium text-slate-900">{lead.siteSurveyChecklist.typeOfRoof || 'RCC Flat'}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Shade Free Area:</span> <span className="font-medium text-slate-900">{lead.siteSurveyChecklist.shadeFreeArea || 'Adequate'}</span></div>
                        </div>
                        <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 space-y-1">
                          <span className="font-bold text-slate-800 text-[11px] block">Electrical Verification</span>
                          <div className="flex justify-between"><span className="text-slate-500">Earth Pits:</span> <span className="font-mono text-blue-600 font-bold">{lead.siteSurveyChecklist.noOfEarthPits || '3'}</span></div>
                          <div className="flex justify-between"><span className="text-slate-500">Sanctioned:</span> <span className="font-medium text-slate-900">{lead.siteSurveyChecklist.proposedPlantCapacity || '5 kW'}</span></div>
                        </div>
                      </div>

                      {/* Site Survey Media Preview Bar */}
                      <div className="p-3.5 bg-gradient-to-r from-purple-50/50 to-indigo-50/30 rounded-xl border border-purple-100 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <div className="p-2 bg-purple-100 text-purple-700 rounded-lg">
                            <Camera className="h-4 w-4" />
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-slate-900">Mandatory Survey Media</span>
                              {lead.siteSurveyChecklist.mediaSubmission?.mediaCompleted || 
                               (lead.siteSurveyChecklist.mediaSubmission?.photos?.length === 4 && lead.siteSurveyChecklist.mediaSubmission?.video?.url) ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-full border border-emerald-200">
                                  <CheckCircle2 className="h-3 w-3" />
                                  <span>Complete (4 Photos + 1 Video)</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[10px] font-bold text-amber-700 bg-amber-100 px-2 py-0.5 rounded-full border border-amber-200">
                                  <AlertCircle className="h-3 w-3" />
                                  <span>Pending Media Files</span>
                                </span>
                              )}
                            </div>
                            <p className="text-[11px] text-slate-500 mt-0.5 flex items-center gap-1 flex-wrap">
                              <Camera className="h-3 w-3 inline text-purple-600" />
                              <span>{lead.siteSurveyChecklist.mediaSubmission?.photos?.length || 0}/4 Photos</span>
                              <span className="mx-0.5">•</span>
                              <Video className="h-3 w-3 inline text-purple-600" />
                              <span>{lead.siteSurveyChecklist.mediaSubmission?.video?.url ? '1/1 Video' : '0/1 Video'}</span>
                              {lead.siteSurveyChecklist.mediaSubmission?.submittedByName && (
                                <>
                                  <span className="mx-0.5">•</span>
                                  <span>by {lead.siteSurveyChecklist.mediaSubmission.submittedByName}</span>
                                </>
                              )}
                            </p>
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => setShowSurveyMediaModal(true)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>View Media Gallery</span>
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 flex flex-col items-center justify-center gap-3">
                      <ClipboardCheck className="h-10 w-10 text-slate-400" />
                      <p className="text-sm font-semibold text-slate-900">Site Survey has not been conducted yet</p>
                      <p className="text-xs text-slate-500 max-w-md">
                        {isTechnicalAssigned 
                          ? `Assigned to ${lead.technicalEngineerName}. The engineer will conduct physical survey.`
                          : 'Assign this lead to a Technical Engineer to initiate physical survey inspection.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* QUOTATION TAB CONTENT */}
              {activeTab === 'quotation' && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                        <Calculator className="h-4 w-4 text-blue-600" />
                        <span>Quotation, Sales Order & Fulfillment</span>
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Quotation preparation, Customer Acceptance, Sales Order conversion, Dispatch, Invoicing & E-Way Bill
                      </p>
                    </div>
                    <div className="flex items-center gap-2 flex-wrap">
                      {(linkedQuotation?.quotationNumber || lead.quotationNumber) && (
                        <span className="px-2.5 py-1 rounded-full text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                          <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                          <span>{linkedQuotation?.quotationNumber || lead.quotationNumber}</span>
                        </span>
                      )}
                      {!lead.salesOrderId && canEdit && currentUser.role !== 'TECHNICAL' && (
                        <button
                          type="button"
                          onClick={() => onPrepareQuotation && onPrepareQuotation(lead)}
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold shadow-xs cursor-pointer"
                        >
                          <span>{(linkedQuotation || lead.quotationNumber) ? 'Revise / Edit Quotation' : 'Prepare Quotation'}</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </button>
                      )}
                    </div>
                  </div>

                  {linkedQuotation || lead.quotationNumber ? (
                    <div className="space-y-4 text-xs">
                      {/* Top Status Overview */}
                      <div className="p-4 bg-slate-50 rounded-xl border border-slate-200 grid grid-cols-1 sm:grid-cols-4 gap-3">
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                            Quotation Status
                          </span>
                          <span className="font-bold text-slate-900">
                            {linkedQuotation?.status || lead.quotationStatus || 'ACTIVE'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                            Customer Acceptance
                          </span>
                          <span className={`font-bold ${
                            (linkedQuotation?.customerAcceptanceStatus === 'CUSTOMER_APPROVED' || lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED')
                              ? 'text-emerald-700'
                              : 'text-amber-700'
                          }`}>
                            {(linkedQuotation?.customerAcceptanceStatus || lead.customerAcceptanceStatus || 'AWAITING_CUSTOMER_RESPONSE').replace(/_/g, ' ')}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                            Admin Review (Audit)
                          </span>
                          <span className="font-medium text-slate-700">
                            {linkedQuotation?.adminApprovalStatus === 'APPROVED' ? 'Approved' : 'Standard Flow (Not Mandatory)'}
                          </span>
                        </div>
                        <div>
                          <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">
                            Linked Final Sales Order
                          </span>
                          <span className="font-mono font-bold text-emerald-700">
                            {lead.salesOrderId || linkedQuotation?.salesOrderId || 'Not Created'}
                          </span>
                        </div>
                      </div>

                      {/* Primary Workflow Actions (When Sales Order not yet created) */}
                      {!lead.salesOrderId && !linkedQuotation?.salesOrderId && (
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          {canCreateFinalSo && (
                            <button
                              type="button"
                              onClick={() => setShowFinalSoModal(true)}
                              className="px-4 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs cursor-pointer transition-all hover:scale-[1.01]"
                            >
                              <ShoppingBag className="h-4 w-4" />
                              <span>Convert to Sales Order</span>
                            </button>
                          )}

                          {linkedQuotation && (
                            <button
                              type="button"
                              onClick={() => setShowQuoteStatusModal(true)}
                              className="px-3.5 py-2 rounded-lg bg-white hover:bg-slate-50 text-slate-800 border border-slate-300 font-semibold text-xs flex items-center gap-1.5 cursor-pointer"
                            >
                              <MessageSquare className="h-3.5 w-3.5 text-blue-600" />
                              <span>Record Customer Decision</span>
                            </button>
                          )}

                          {(currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER') && linkedQuotation && (
                            <button
                              type="button"
                              onClick={() => setShowQuoteStatusModal(true)}
                              className="px-3 py-2 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-600 border border-slate-200 font-medium text-xs flex items-center gap-1 cursor-pointer"
                              title="Admin audit review and governance"
                            >
                              <ShieldCheck className="h-3.5 w-3.5 text-slate-500" />
                              <span>Admin Review (Audit)</span>
                            </button>
                          )}
                        </div>
                      )}

                      {/* DOWNSTREAM TRANSACTION PIPELINE: DISPATCH, INVOICE & E-WAY BILL */}
                      {lead.salesOrderId && (
                        <div className="space-y-4 mt-4 pt-4 border-t border-slate-200">
                          {/* Sales Order Overview Banner */}
                          <div className="p-4 rounded-xl bg-emerald-50/70 border border-emerald-200 space-y-3">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div className="flex items-center gap-2 flex-wrap">
                                <ShoppingBag className="h-4 w-4 text-emerald-600" />
                                <span className="font-bold text-slate-900 text-sm">
                                  Sales Order: <span className="font-mono">{linkedSalesOrder?.salesOrderNumber || lead.salesOrderId}</span>
                                </span>
                                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800">
                                  {linkedSalesOrder?.status || 'CONFIRMED'}
                                </span>
                                <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                  linkedSalesOrder?.stockStatus === 'RESERVED' || linkedSalesOrder?.stockStatus === 'FULFILLED'
                                    ? 'bg-blue-100 text-blue-800'
                                    : 'bg-amber-100 text-amber-800'
                                }`}>
                                  Stock: {linkedSalesOrder?.stockStatus || 'UNCHECKED'}
                                </span>
                              </div>

                              <div className="text-right">
                                <span className="text-[10px] text-slate-500 block">Total Order Value</span>
                                <span className="font-mono font-bold text-slate-900 text-sm">
                                  {formatCurrencyINR(linkedSalesOrder?.total || linkedQuotation?.grandTotal || 0)}
                                </span>
                              </div>
                            </div>

                            {stockActionResult && (
                              <div className={`p-2 rounded-lg text-xs font-semibold ${
                                stockActionResult.includes('success') ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                              }`}>
                                {stockActionResult}
                              </div>
                            )}

                            {/* Downstream Actions Bar */}
                            <div className="flex flex-wrap items-center gap-2 pt-1 border-t border-emerald-100">
                              {/* Stock Reserve Quick Action if unchecked */}
                              {(!linkedSalesOrder?.stockStatus || linkedSalesOrder?.stockStatus === 'UNCHECKED' || linkedSalesOrder?.stockStatus === 'SHORTAGE') && (
                                <button
                                  type="button"
                                  disabled={reservingStock}
                                  onClick={async () => {
                                    if (!linkedSalesOrder) return;
                                    setReservingStock(true);
                                    setStockActionResult(null);
                                    try {
                                      const items = (linkedSalesOrder.items || []).map(it => ({
                                        productId: it.productId || 'prod_default',
                                        productName: it.productName,
                                        quantity: it.quantity,
                                      }));
                                      await inventoryService.reserveStockForSalesOrder({
                                        organizationId: linkedSalesOrder.organizationId || lead.organizationId,
                                        salesOrderId: linkedSalesOrder.id,
                                        salesOrderNumber: linkedSalesOrder.salesOrderNumber,
                                        locationId: locations[0]?.id || 'loc_main',
                                        items,
                                      }, currentUser);
                                      setStockActionResult('Stock successfully verified and reserved in warehouse!');
                                      loadDownstream(linkedSalesOrder.id);
                                    } catch (err: any) {
                                      setStockActionResult(err?.message || 'Failed to reserve stock.');
                                    } finally {
                                      setReservingStock(false);
                                    }
                                  }}
                                  className="px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-semibold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                >
                                  {reservingStock ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <PackageCheck className="h-3.5 w-3.5" />}
                                  <span>Verify & Reserve Stock</span>
                                </button>
                              )}

                              {/* Manage Dispatch CTA */}
                              <button
                                type="button"
                                onClick={() => setShowDispatchModal(true)}
                                className="px-3.5 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                              >
                                <Truck className="h-3.5 w-3.5" />
                                <span>Manage Dispatch</span>
                              </button>

                              {/* Generate Invoice CTA */}
                              <button
                                type="button"
                                onClick={() => setShowInvoiceModal(true)}
                                className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                              >
                                <Receipt className="h-3.5 w-3.5" />
                                <span>Generate Tax Invoice</span>
                              </button>

                              {/* Generate E-Way Bill CTA */}
                              {linkedDispatches.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    setSelectedDispatchForEwb(linkedDispatches[0]);
                                    setShowEWayBillModal(true);
                                  }}
                                  className="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-2xs cursor-pointer"
                                >
                                  <ShieldCheck className="h-3.5 w-3.5" />
                                  <span>Generate E-Way Bill</span>
                                </button>
                              )}
                            </div>
                          </div>

                          {/* Consignment Dispatches Section */}
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                                <Truck className="h-4 w-4 text-blue-600" />
                                <span>Consignment Dispatches ({linkedDispatches.length})</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowDispatchModal(true)}
                                className="text-[11px] font-semibold text-blue-600 hover:underline cursor-pointer"
                              >
                                + New Dispatch
                              </button>
                            </div>

                            {linkedDispatches.length === 0 ? (
                              <p className="text-slate-400 text-[11px] italic py-2">
                                No outward dispatches recorded yet. Click "Manage Dispatch" to initiate consignment staging.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {linkedDispatches.map((dsp) => (
                                  <div key={dsp.id} className="p-2.5 bg-white rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono font-bold text-slate-900">{dsp.dispatchNumber}</span>
                                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                                          {dsp.status}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        Date: {dsp.dispatchDate} • Transporter: {dsp.transportDetails?.transporterName || dsp.transporterName || 'Direct'} ({dsp.transportDetails?.vehicleNumber || dsp.vehicleNumber || '—'})
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      {dsp.ewayBillNumber ? (
                                        <span className="px-2 py-1 rounded bg-emerald-50 text-emerald-800 border border-emerald-200 font-mono text-[10px] font-bold">
                                          EWB: {dsp.ewayBillNumber}
                                        </span>
                                      ) : (
                                        <button
                                          type="button"
                                          onClick={() => {
                                            setSelectedDispatchForEwb(dsp);
                                            setShowEWayBillModal(true);
                                          }}
                                          className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[10px] cursor-pointer"
                                        >
                                          Generate E-Way Bill
                                        </button>
                                      )}
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>

                          {/* Tax Invoices Section */}
                          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="font-bold text-slate-800 flex items-center gap-1.5 text-xs">
                                <Receipt className="h-4 w-4 text-indigo-600" />
                                <span>Tax Invoices ({linkedInvoices.length})</span>
                              </span>
                              <button
                                type="button"
                                onClick={() => setShowInvoiceModal(true)}
                                className="text-[11px] font-semibold text-indigo-600 hover:underline cursor-pointer"
                              >
                                + New Tax Invoice
                              </button>
                            </div>

                            {linkedInvoices.length === 0 ? (
                              <p className="text-slate-400 text-[11px] italic py-2">
                                No tax invoices issued yet. Click "Generate Tax Invoice" to create official GST billing.
                              </p>
                            ) : (
                              <div className="space-y-2">
                                {linkedInvoices.map((inv) => (
                                  <div key={inv.id} className="p-2.5 bg-white rounded-lg border border-slate-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                                    <div>
                                      <div className="flex items-center gap-2">
                                        <span className="font-mono font-bold text-slate-900">{inv.invoiceNumber}</span>
                                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                                          inv.status === 'PAID' ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-700'
                                        }`}>
                                          {inv.status}
                                        </span>
                                      </div>
                                      <div className="text-[11px] text-slate-500 mt-0.5">
                                        Date: {inv.invoiceDate} • Taxable: {formatCurrencyINR(inv.taxableAmount)} • GST: {formatCurrencyINR(inv.totalTax || 0)}
                                      </div>
                                    </div>

                                    <div className="flex items-center gap-2">
                                      <span className="font-mono font-bold text-slate-900 text-xs">
                                        {formatCurrencyINR(inv.grandTotal)}
                                      </span>
                                    </div>
                                  </div>
                                ))}
                              </div>
                            )}
                          </div>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="p-5 bg-blue-50/50 rounded-xl border border-blue-100 text-xs space-y-2">
                      <span className="font-bold text-slate-900 block">Quotation Readiness Status</span>
                      <p className="text-slate-600">
                        {isSalesOrderFormFullyCompleted
                          ? 'Initial Sales Order Form is saved. Click Prepare Quotation above to generate the official quotation and submit for Admin Approval.'
                          : 'Complete and save the Initial Sales Order Form first, then prepare the quotation.'}
                      </p>
                    </div>
                  )}
                </div>
              )}

              {/* TIMELINE & ASSIGNMENT HISTORY TAB */}
              {activeTab === 'timeline' && (
                <div className="space-y-4">
                  {/* Call Status & Telecalling Summary */}
                  {lead.telecallingDetails && (
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs text-xs space-y-1.5">
                      <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                        <span className="font-bold text-slate-900 flex items-center gap-1.5">
                          <Phone className="h-3.5 w-3.5 text-amber-600" />
                          <span>Call & Telecalling Summary</span>
                        </span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                          {lead.telecallingDetails.callStatus}
                        </span>
                      </div>
                      <div className="text-slate-600">
                        Calls Logged: <strong className="text-slate-900">{lead.telecallingDetails.callCount || 0}</strong>
                        {lead.telecallingDetails.lastCalledAt && (
                          <> • Last Call: <strong className="text-slate-900">{new Date(lead.telecallingDetails.lastCalledAt).toLocaleString('en-IN')}</strong></>
                        )}
                      </div>
                      {lead.telecallingDetails.callRemarks && (
                        <div className="text-slate-700 bg-slate-50 p-2 rounded border border-slate-200">
                          {lead.telecallingDetails.callRemarks}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Assignment History */}
                  {lead.assignmentHistory && lead.assignmentHistory.length > 0 && (
                    <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-2.5 text-xs">
                      <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider">Assignment History</h3>
                      <div className="space-y-2">
                        {lead.assignmentHistory.map(entry => (
                          <div key={entry.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-2">
                            <div>
                              <span className="font-bold text-slate-900">{entry.toUserName}</span>
                              <span className="text-slate-500"> ({entry.role} • {entry.mode || 'ASSIGN'})</span>
                              {entry.reason && <div className="text-[11px] text-slate-600 mt-0.5">{entry.reason}</div>}
                            </div>
                            <span className="text-[10px] text-slate-400 font-mono shrink-0">
                              {new Date(entry.assignedAt).toLocaleDateString('en-IN')}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-3">
                    <h3 className="text-sm font-bold text-slate-900">Chronological Activity Trail</h3>
                    <ActivityTimeline activities={lead.activities || []} />
                  </div>
                </div>
              )}

              {/* DOCUMENTS TAB */}
              {activeTab === 'documents' && (
                <div className="bg-white rounded-xl p-5 border border-slate-200/90 shadow-2xs space-y-4">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-sm font-bold text-slate-900">Customer Documents & Attachments</h3>
                    <button
                      type="button"
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50"
                    >
                      <Upload className="h-3.5 w-3.5 text-slate-500" />
                      <span>Upload Document</span>
                    </button>
                  </div>

                  {(lead as any).documents && (lead as any).documents.length > 0 ? (
                    <div className="space-y-2 text-xs">
                      {((lead as any).documents as Array<{ name?: string; type?: string }>).map((doc, idx) => (
                        <div key={idx} className="p-3 bg-slate-50 rounded-lg border border-slate-200 flex items-center justify-between">
                          <span className="font-medium text-slate-800">{doc.name || `Document_${idx + 1}`}</span>
                          <span className="text-slate-400 font-mono text-[11px]">{doc.type || 'PDF'}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-xs text-slate-400 italic p-4 text-center">No documents uploaded yet.</p>
                  )}
                </div>
              )}
            </div>

            {/* ------------------------------------------------------------- */}
            {/* RIGHT COLUMN (lg:col-span-4) - Mandatory Status & Assignments */}
            {/* ------------------------------------------------------------- */}
            <div className="lg:col-span-4 space-y-4">
              
              {/* CARD 0: CUSTOMER ELECTRICITY SERVICE DETAILS PDF */}
              <CustomerServiceDetailsPdfCard
                lead={lead}
                currentUser={currentUser}
                canEdit={canEdit}
                onLeadUpdated={onLeadUpdated}
                onOpenReviewModal={(pdf) => {
                  setReviewPdf(pdf);
                  setIsReviewModalOpen(true);
                }}
                onOpenPdfViewer={(pdf) => {
                  setViewerPdf(pdf);
                  setIsPdfViewerOpen(true);
                }}
              />

              {/* CARD 1: SALES ORDER FORM STATUS */}
              <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-orange-50 text-orange-600 flex items-center justify-center">
                      <FileText className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-xs text-slate-900">
                      Sales Order Form Status
                    </span>
                  </div>
                  <span className={`px-2 py-0.5 rounded text-[10px] font-bold border uppercase tracking-wider ${salesOrderFormBadgeStyle}`}>
                    {salesOrderFormStatusLabel}
                  </span>
                </div>

                {/* Blue Progress Bar */}
                <div className="space-y-1">
                  <div className="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
                    <div 
                      style={{ width: `${checklistPercentage}%` }}
                      className="h-full bg-blue-600 rounded-full transition-all duration-300"
                    />
                  </div>
                  <div className="flex items-center justify-between text-[10px] text-slate-400">
                    <span>Progress: {checklistPercentage}%</span>
                    <span>{completedChecklistCount} of 5 completed</span>
                  </div>
                </div>

                {/* Helper / Info Message */}
                <p className="text-[11px] text-slate-500 leading-snug">
                  {isSalesOrderFormFullyCompleted ? (
                    <span className="text-emerald-700 font-medium">
                      Sales Order Form verified and saved. You can now assign this lead to the Technical Team.
                    </span>
                  ) : (
                    "Please complete and save the Sales Order Form to assign this lead to the Technical Team."
                  )}
                </p>

                {/* 5 Checklist Items */}
                <div className="space-y-2 pt-1 border-t border-slate-100 text-xs">
                  <div className="flex items-center gap-2">
                    {checklist.customerDetails ? (
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={`text-[11px] ${checklist.customerDetails ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
                      Customer Details
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {checklist.siteDetails ? (
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={`text-[11px] ${checklist.siteDetails ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
                      Site Details
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {checklist.requirementDetails ? (
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={`text-[11px] ${checklist.requirementDetails ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
                      Requirement Details
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {checklist.documentsAndSpecs ? (
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={`text-[11px] ${checklist.documentsAndSpecs ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
                      Required Documents & Hardware
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    {checklist.savedAndSubmitted ? (
                      <div className="w-4 h-4 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0">
                        <Check className="h-2.5 w-2.5 stroke-[3]" />
                      </div>
                    ) : (
                      <div className="w-4 h-4 rounded-full border border-slate-300 shrink-0" />
                    )}
                    <span className={`text-[11px] ${checklist.savedAndSubmitted ? 'font-medium text-slate-800' : 'text-slate-500'}`}>
                      Submit & Save Form
                    </span>
                  </div>
                </div>

                {/* Primary Button to Open Form */}
                <button
                  type="button"
                  onClick={() => onOpenSalesOrderForm && onOpenSalesOrderForm(lead)}
                  className="w-full py-2.5 px-3 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold flex items-center justify-between transition-colors shadow-xs cursor-pointer mt-2"
                >
                  <div className="flex items-center gap-2">
                    <FileText className="h-4 w-4" />
                    <span>Fill / Complete Sales Order Form</span>
                  </div>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </div>

              {/* CARD 2: ASSIGN TO TECHNICAL TEAM (LOCKED UNTIL FORM IS COMPLETED) */}
              <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <UserCheck className="h-4 w-4" />
                    </div>
                    <span className="font-bold text-xs text-slate-900">
                      Assign to Technical Team
                    </span>
                  </div>
                  <Info className="h-4 w-4 text-slate-400" />
                </div>

                {/* Dropdown for Technical Person */}
                <div className="space-y-1">
                  <div className="relative">
                    <select
                      disabled={!isAssignUnlocked}
                      value={selectedTechnicalId}
                      onChange={(e) => setSelectedTechnicalId(e.target.value)}
                      className={`w-full py-2 pl-8 pr-8 text-xs rounded-lg border appearance-none transition-colors ${
                        !isAssignUnlocked
                          ? 'bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed'
                          : 'bg-white text-slate-900 border-slate-300 hover:border-blue-500 focus:outline-hidden focus:border-blue-600 cursor-pointer'
                      }`}
                    >
                      <option value="">
                        {!isSalesOrderFormFullyCompleted
                          ? 'Complete Sales Form to unlock'
                          : 'Select Technical Person'}
                      </option>
                      {availableTechnicalMembers.map((m) => (
                        <option key={m.uid} value={m.uid}>
                          {m.name || m.displayName} {m.email ? `(${m.email} • ${m.role})` : `(${m.role})`}
                        </option>
                      ))}
                    </select>
                    <User className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5 pointer-events-none" />
                    <ChevronDown className="h-3.5 w-3.5 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
                  </div>
                </div>

                {/* Assign Button */}
                <button
                  type="button"
                  disabled={!canAssignCTA}
                  onClick={handleDirectAssignTechnical}
                  className={`w-full py-2 px-3 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all ${
                    canAssignCTA
                      ? 'bg-blue-600 hover:bg-blue-700 text-white shadow-xs cursor-pointer'
                      : 'bg-slate-100 text-slate-400 border border-slate-200 cursor-not-allowed'
                  }`}
                >
                  {isAssigningTechnical ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Send className="h-3.5 w-3.5" />
                  )}
                  <span>Assign to Technical</span>
                </button>

                {/* Assignment Status / Warning Notification */}
                {technicalAssignError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-700 rounded-lg text-[11px] flex items-start gap-1.5">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0 mt-0.5" />
                    <span>{technicalAssignError}</span>
                  </div>
                )}

                {technicalAssignSuccess && (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] flex items-start gap-1.5 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{technicalAssignSuccess}</span>
                  </div>
                )}

                {!isAssignUnlocked ? (
                  <div className="p-2.5 bg-amber-50 border border-amber-200 text-amber-800 rounded-lg text-[11px] flex items-start gap-2">
                    <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                    <span className="leading-snug">
                      Complete and save the Initial Sales Order Form first to unlock Technical Team assignment.
                    </span>
                  </div>
                ) : isTechnicalAssigned ? (
                  <div className="p-2.5 bg-emerald-50 border border-emerald-200 text-emerald-800 rounded-lg text-[11px] flex items-start gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                    <span className="leading-snug font-medium">
                      Assigned to {lead.technicalEngineerName || lead.assignedTechnicalName}. Ready for Phase 3 Site Survey.
                    </span>
                  </div>
                ) : (
                  <div className="p-2.5 bg-blue-50 border border-blue-200 text-blue-800 rounded-lg text-[11px] flex items-start gap-2">
                    <Info className="h-4 w-4 text-blue-600 shrink-0 mt-0.5" />
                    <span className="leading-snug font-medium">
                      Sales Order Form is complete. Select an engineer above and click Assign to Technical.
                    </span>
                  </div>
                )}
              </div>

              {/* CARD 3: QUICK ACTIONS */}
              <div className="bg-white rounded-xl p-4 border border-slate-200/90 shadow-2xs space-y-3">
                <div className="flex items-center gap-1.5 pb-2 border-b border-slate-100">
                  <Zap className="h-4 w-4 text-blue-600" />
                  <span className="font-bold text-xs text-slate-900">
                    Quick Actions
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() => onScheduleFollowUp(lead)}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-blue-400 hover:bg-blue-50/50 flex flex-col items-center justify-center gap-1.5 text-center text-slate-700 transition-colors cursor-pointer group"
                  >
                    <Calendar className="h-4 w-4 text-blue-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-semibold leading-tight">Schedule Follow-up</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setActiveTab('overview');
                      setShowAddNoteInput(true);
                    }}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-amber-400 hover:bg-amber-50/50 flex flex-col items-center justify-center gap-1.5 text-center text-slate-700 transition-colors cursor-pointer group"
                  >
                    <MessageSquare className="h-4 w-4 text-amber-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-semibold leading-tight">Add Note</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStatusChangeRequest(lead, 'WON')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-emerald-400 hover:bg-emerald-50/50 flex flex-col items-center justify-center gap-1.5 text-center text-slate-700 transition-colors cursor-pointer group"
                  >
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-semibold leading-tight">Convert to Customer</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => onStatusChangeRequest(lead, 'LOST')}
                    className="p-2.5 rounded-lg border border-slate-200 hover:border-rose-400 hover:bg-rose-50/50 flex flex-col items-center justify-center gap-1.5 text-center text-slate-700 transition-colors cursor-pointer group"
                  >
                    <X className="h-4 w-4 text-rose-600 group-hover:scale-110 transition-transform" />
                    <span className="text-[11px] font-semibold leading-tight">Mark as Lost</span>
                  </button>

                  {(currentUser.role === 'TELECALLING' || currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER') &&
                    !lead.telecallingDetails?.selfHandled && (
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const updated = await crmService.selectTelecallerSelfHandling(lead.id, currentUser);
                            onLeadUpdated(updated);
                          } catch (err) {
                            console.error('Self-handling error:', err);
                          }
                        }}
                        className="col-span-2 p-2.5 rounded-lg border border-indigo-200 bg-indigo-50/70 hover:bg-indigo-100 flex items-center justify-center gap-1.5 text-indigo-800 transition-colors cursor-pointer font-semibold text-[11px]"
                      >
                        <UserCheck className="h-3.5 w-3.5 text-indigo-600" />
                        <span>Handle Myself (Enable Sales Controls)</span>
                      </button>
                    )}
                </div>
              </div>

            </div>
          </div>
        </div>

      </div>

      {/* PDF Extraction Review Modal */}
      {isReviewModalOpen && reviewPdf && (
        <PDFExtractionReviewModal
          isOpen={isReviewModalOpen}
          onClose={() => {
            setIsReviewModalOpen(false);
            setReviewPdf(null);
          }}
          lead={lead}
          pdf={reviewPdf}
          onApplyAutofill={handleApplyPdfAutofill}
          canEdit={canEdit}
        />
      )}

      {/* PDF Viewer Modal */}
      {isPdfViewerOpen && viewerPdf && (
        <PDFViewerModal
          isOpen={isPdfViewerOpen}
          onClose={() => {
            setIsPdfViewerOpen(false);
            setViewerPdf(null);
          }}
          pdf={viewerPdf}
        />
      )}

      {/* Quotation Review / Customer Response Modal */}
      {showQuoteStatusModal && linkedQuotation && (
        <QuotationStatusModal
          isOpen={showQuoteStatusModal}
          onClose={() => setShowQuoteStatusModal(false)}
          quotation={linkedQuotation}
          lead={lead}
          onStatusUpdated={async (updatedQ) => {
            setLinkedQuotation(updatedQ);
            const refreshedLead = await crmService.getLeadById(lead.id);
            if (refreshedLead) onLeadUpdated(refreshedLead);
          }}
        />
      )}

      {/* Convert to Sales Order Modal */}
      {showFinalSoModal && (linkedQuotation || lead.quotationNumber) && (
        <CreateFinalSalesOrderModal
          isOpen={showFinalSoModal}
          onClose={() => setShowFinalSoModal(false)}
          quotation={linkedQuotation!}
          lead={lead}
          currentUser={currentUser}
          onSuccess={async (res) => {
            setLinkedQuotation(res.quotation);
            if (res.salesOrder) {
              setLinkedSalesOrder(res.salesOrder);
              loadDownstream(res.salesOrder.id);
            }
            const refreshedLead = res.lead || (await crmService.getLeadById(lead.id));
            if (refreshedLead) onLeadUpdated(refreshedLead);
          }}
        />
      )}

      {/* Consignment Dispatch Modal */}
      {showDispatchModal && linkedSalesOrder && (
        <DispatchFormModal
          isOpen={showDispatchModal}
          onClose={() => setShowDispatchModal(false)}
          salesOrders={[linkedSalesOrder]}
          locations={locations}
          preselectedSalesOrder={linkedSalesOrder}
          onSuccess={() => {
            setShowDispatchModal(false);
            if (lead.salesOrderId) loadDownstream(lead.salesOrderId);
          }}
        />
      )}

      {/* Tax Invoice Modal */}
      {showInvoiceModal && linkedSalesOrder && (
        <InvoiceFormModal
          isOpen={showInvoiceModal}
          onClose={() => setShowInvoiceModal(false)}
          salesOrders={[linkedSalesOrder]}
          dispatches={linkedDispatches}
          preselectedSalesOrder={linkedSalesOrder}
          preselectedDispatch={linkedDispatches[0] || null}
          onSuccess={() => {
            setShowInvoiceModal(false);
            if (lead.salesOrderId) loadDownstream(lead.salesOrderId);
          }}
        />
      )}

      {/* Generate E-Way Bill Modal */}
      {showEWayBillModal && (selectedDispatchForEwb || selectedInvoiceForEwb || linkedDispatches[0]) && (
        <GenerateEWayBillModal
          isOpen={showEWayBillModal}
          onClose={() => {
            setShowEWayBillModal(false);
            setSelectedDispatchForEwb(null);
            setSelectedInvoiceForEwb(null);
          }}
          dispatch={selectedDispatchForEwb || linkedDispatches[0] || null}
          invoice={selectedInvoiceForEwb || linkedInvoices[0] || null}
          onSuccess={(ewb) => {
            setShowEWayBillModal(false);
            setSelectedDispatchForEwb(null);
            setSelectedInvoiceForEwb(null);
            setSelectedEwbRecord(ewb);
            setShowEwbCertModal(true);
            if (lead.salesOrderId) loadDownstream(lead.salesOrderId);
          }}
        />
      )}

      {/* View E-Way Bill Certificate Modal */}
      {showEwbCertModal && selectedEwbRecord && (
        <EWayBillCertificateModal
          isOpen={showEwbCertModal}
          onClose={() => {
            setShowEwbCertModal(false);
            setSelectedEwbRecord(null);
          }}
          record={selectedEwbRecord}
          onStatusUpdate={() => {
            if (lead.salesOrderId) loadDownstream(lead.salesOrderId);
          }}
        />
      )}

      {/* Survey Media Gallery & Lightbox Modal (4 Photos + 1 Video) */}
      {showSurveyMediaModal && (
        <SurveyMediaGalleryModal
          isOpen={showSurveyMediaModal}
          onClose={() => setShowSurveyMediaModal(false)}
          lead={lead}
        />
      )}
    </div>
  );
};
