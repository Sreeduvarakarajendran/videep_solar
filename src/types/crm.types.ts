import { Address } from './auth.types';
import { 
  DiscomSiteDetails, 
  SolarTechnicalConfig, 
  SiteSurveyDetails, 
  RegulatoryAndSubsidyConfig 
} from './solar.types';

export type LeadSource = 
  | 'Website'
  | 'Referral'
  | 'Walk-in'
  | 'Exhibition'
  | 'Govt Subsidy Portal'
  | 'Cold Call'
  | 'Partner'
  | 'Digital Ads'
  | 'Other';

export type LeadStatus = 
  | 'NEW'
  | 'ASSIGNED'
  | 'CONTACTED'
  | 'FOLLOW_UP'
  | 'QUALIFIED'
  | 'OPPORTUNITY'
  | 'WON'
  | 'LOST'
  | 'CLOSED';

export type LeadTemperature = 'COLD' | 'WARM' | 'HOT';

export type LeadPriority = 'LOW' | 'MEDIUM' | 'HIGH';

export type FollowUpType = 
  | 'Call' 
  | 'Meeting' 
  | 'WhatsApp' 
  | 'Email' 
  | 'Site Visit';

export type FollowUpStatus = 
  | 'SCHEDULED' 
  | 'COMPLETED' 
  | 'MISSED' 
  | 'RESCHEDULED'
  | 'OVERDUE';

export interface ActivityTimelineItem {
  id: string;
  organizationId: string;
  leadId?: string;
  customerId?: string;
  opportunityId?: string;
  type: 
    | 'LEAD_CREATED' 
    | 'LEAD_ASSIGNED' 
    | 'CALL' 
    | 'FOLLOW_UP' 
    | 'REMARKS' 
    | 'STATUS_CHANGE' 
    | 'OPPORTUNITY_CREATED' 
    | 'QUOTATION_CREATED';
  title: string;
  description: string;
  metadata?: Record<string, any>;
  performedBy: string; // User ID
  performedByName: string; // User display name
  createdAt: string; // ISO 8601 string
}

// --- Dual-Team & Phase 2 / Phase 3 Types ---

export interface SalesOrderFormData {
  customerName: string;
  customerContactNumber: string;
  billingAddress: string;
  tnebConsumerName: string;
  tnebConsumerNumber: string;
  tnebRegisteredMobileNumber: string;
  ebSanctionedLoadAndPhase: string;
  tariffCode: string;
  averageUnitsPerMonth: string;
  solarPlantCapacity: string;
  expectedUnitsProducedPerMonth: string;
  expectedBimonthlyBill: string;
  panelMakeWattsAndNos: string;
  inverterMakeAndCapacity: string;
  structureRoofTop: string;
  totalProjectCost: string;
  subsidy: string;
  notes?: string;
  savedAt?: string;
  submittedAt?: string;
  submittedBy?: string;
  submittedByName?: string;
}

export type SalesOrderFormStatus = 'NOT_STARTED' | 'DRAFT' | 'COMPLETED' | 'SUBMITTED' | 'NEEDS_CORRECTION';

export interface SiteSurveyChecklistData {
  date: string;
  location: string;
  district: string;
  latitude?: string;
  longitude?: string;
  surveyorName: string;
  customerName: string;
  contactNumber: string;
  address?: string;
  billingAddress?: string;
  mailId?: string;
  consumerNo?: string;
  ebRegisteredMobileNo?: string;
  sanctionedLoad?: string;
  existingEbPhase?: string;
  tariffCode?: string;
  circle?: string;
  existingEbName?: string;
  proposedPlantCapacity: string;
  nameTransfer?: 'Yes' | 'No' | '';
  loadEnhancement?: 'Yes' | 'No' | '';
  htLine?: 'Yes' | 'No' | '';
  ebPhaseEnhancement?: 'Yes' | 'No' | '';
  aadharCard?: 'Yes' | 'No' | '';
  ebCardOrBillCopy?: 'Yes' | 'No' | '';
  propertyTaxRecent?: 'Yes' | 'No' | '';
  saleDeed?: 'Yes' | 'No' | '';

  // Electrical
  voltageRN?: string;
  voltageYN?: string;
  voltageBN?: string;
  voltageNE?: string;

  // Solar Plant
  solarPanelMakeWattNumbers?: string;
  inverterMakeWattNumbers?: string;
  solarInverterMountingLocation?: string;
  acdbMountingLocation?: string;
  dcdbMountingLocation?: string;
  solarMeterBoxMountingLocation?: string;
  noOfEarthPits?: string;
  distanceArray1ToDcdb?: string;
  distanceArray2ToDcdb?: string;
  distanceArray3ToDcdb?: string;
  distanceArray4ToDcdb?: string;
  distanceDcdbToInverter?: string;
  distanceInverterToAcdb?: string;
  distanceAcdbToSolarMeter?: string;
  distanceSolarMeterToMainEbMeter?: string;
  distanceSolarMeterToCustomerPanel?: string;
  distanceInverterToEarthPit?: string;
  distanceLightningArresterToEarthPit?: string;
  distanceStructureToGround?: string;
  distanceLaSpikeToGround?: string;
  distanceSolarMeterToMsb?: string;
  distanceDcSpdToGround?: string;
  distanceAcSpdToGround?: string;
  ugCableRequired?: string;
  wifiNetworkStrength?: string;

  // Structural
  shadowFreeAreaLength?: string;
  shadowFreeAreaBreadth?: string;
  shadowFreeAreaTotalSqFt?: string;
  typeOfRoof?: string;
  roofType?: string;
  roofAgeYears?: string;
  roofCondition?: string;
  buildingHeight?: string;
  buildingHeightFeet?: string;
  parapetWallHeightFeet?: string;
  shadeFreeArea?: 'Yes' | 'No' | '';
  structureMaterialType?: string;
  structureType?: string;
  structureHeight?: string;
  structureHeightMeters?: string;
  structureTiltAngleDegrees?: string;
  structureFoundation?: string;
  craneAccessAvailable?: 'Yes' | 'No';
  waterPressureAvailableForCleaning?: 'Yes' | 'No';
  accessToRoofTop?: string;
  existingMaterialsOnRoof?: string;
  walkWay?: boolean | string;
  lightingArrestorPosition?: string;
  notes?: string;
  savedAt?: string;
  submittedAt?: string;
  submittedBy?: string;
  submittedByName?: string;
  completedAt?: string;
  completedBy?: string;
  completedByName?: string;
}

export type SiteSurveyFormStatus = 'NOT_STARTED' | 'DRAFT' | 'COMPLETED' | 'SUBMITTED' | 'IN_PROGRESS' | 'VISIT_SCHEDULED';

export interface LeadTransferRecord {
  id: string;
  leadId: string;
  transferredBy: string;
  transferredByName: string;
  fromSalesExecutiveId?: string;
  fromSalesExecutiveName?: string;
  toTechnicalEngineerId: string;
  toTechnicalEngineerName: string;
  transferredAt: string;
  reason?: string;
  status: 'ACTIVE' | 'REVOKED';
}

export interface ImportRowError {
  row: number;
  errors?: string[];
  reason?: string;
  data?: Record<string, any>;
  rawData?: Record<string, any>;
}

export interface SkippedDuplicateInfo {
  row: number;
  phone?: string;
  email?: string;
  existingLeadId?: string;
  matchedLeadId?: string;
  matchedLeadNumber?: string;
  existingLeadNumber?: string;
  reason?: string;
  data?: Record<string, any>;
}

export interface LeadImportBatch {
  id: string;
  organizationId: string;
  fileName: string;
  fileSize: number;
  uploadedBy: string;
  uploadedByName: string;
  uploadedAt: string;
  totalRows: number;
  successCount: number;
  invalidCount: number;
  duplicateCount: number;
  assignedCount: number;
  unassignedCount: number;
  excludedColumns?: string[];
  mappedColumns?: Record<string, string>;
  selectedAdditionalFields?: string[];
  status: 'COMPLETED' | 'PARTIAL' | 'FAILED';
  errorDetails?: ImportRowError[];
  skippedDuplicates?: SkippedDuplicateInfo[];
  leadIds?: string[];
  createdAt: string;
  updatedAt: string;
}

export interface Lead {
  id: string;
  organizationId: string;
  leadNumber: string; // e.g. LD-2024-00101
  name?: string; // Contact person / company name alias
  companyName?: string;
  contactPerson: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  source: LeadSource;
  productInterest?: string;
  requirement: string;
  estimatedValue: number;
  customerType?: string;
  systemType?: string;
  capacityKw?: number | string;
  roofAnalysisRemarks?: string;
  ebBill?: string;

  assignedTo?: string | null; // userId
  assignedToName?: string | null;
  salesExecutiveId?: string;
  salesExecutiveName?: string;
  technicalEngineerId?: string;
  technicalEngineerName?: string;
  assignedTechnicalId?: string;
  assignedTechnicalName?: string;
  technicalAssignedAt?: string;

  temperature: LeadTemperature;
  priority: LeadPriority;
  status: LeadStatus;
  createdDate: string; // ISO 8601
  lastContactedDate?: string;
  nextFollowUpDate?: string;
  remarks?: string;
  lostReason?: string;

  // Dual-team Phase 2 & 3
  salesOrderForm?: SalesOrderFormData;
  salesOrderFormStatus?: SalesOrderFormStatus;
  salesOrderFormUpdatedAt?: string;

  siteSurveyChecklist?: SiteSurveyChecklistData;
  siteSurveyChecklistData?: SiteSurveyChecklistData;
  siteSurveyFormStatus?: SiteSurveyFormStatus;
  siteSurveyStatus?: string;
  siteSurveyUpdatedAt?: string;

  isQuotationReady?: boolean;
  quotationBlockReason?: string;

  importBatchId?: string;
  campaignName?: string;
  assignmentStatus?: string;
  assignmentMethod?: string;
  assignedAt?: string;
  additionalFields?: Record<string, any>;
  originalImportedData?: Record<string, any>;

  transferredBy?: string;
  transferredByName?: string;
  transferReason?: string;
  transferHistory?: LeadTransferRecord[];
  salesOrderId?: string;

  // Embedded Solar Feasibility & DISCOM Configs
  discomDetails?: DiscomSiteDetails;
  technicalConfig?: Partial<SolarTechnicalConfig>;
  surveyDetails?: SiteSurveyDetails;
  regulatoryConfig?: RegulatoryAndSubsidyConfig;

  // Links
  opportunityId?: string;
  customerId?: string;

  // Audit
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;

  // Embedded recent activities for quick timeline rendering
  activities?: ActivityTimelineItem[];
}

export interface FollowUp {
  id: string;
  organizationId: string;
  leadId: string;
  leadName?: string;
  leadPhone?: string;
  leadCompany?: string;
  assignedTo: string;
  assignedToName?: string;
  type: FollowUpType;
  status: FollowUpStatus;
  scheduledAt: string; // ISO 8601 or Date string
  completedAt?: string;
  rescheduledTo?: string;
  remarks?: string;
  outcome?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Customer {
  id: string;
  organizationId: string;
  customerNumber: string; // e.g. CUST-2024-001
  name: string; // Customer / Company contact
  companyName?: string;
  contactPerson?: string;
  phone: string;
  altPhone?: string;
  email?: string;
  billingAddress: Address;
  shippingAddress: Address;
  gstin?: string;
  pan?: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  notes?: string;
  leadId?: string;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Opportunity {
  id: string;
  organizationId: string;
  opportunityNumber: string; // e.g. OPP-2024-001
  customerId: string;
  customerName: string;
  leadReference: string; // Lead Number / Lead ID
  leadId: string;
  estimatedValue: number;
  products: string; // List/description of solar system / products
  expectedClosingDate: string;
  assignedSalespersonId: string;
  assignedSalespersonName: string;
  stage: 'QUALIFICATION' | 'PROPOSAL' | 'NEGOTIATION' | 'WON' | 'LOST';
  probability: number; // 0 - 100 percentage
  remarks?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface CRMDashboardStats {
  totalLeads: number;
  newLeads: number;
  hotLeads: number;
  followUpsToday: number;
  overdueFollowUps: number;
  openOpportunities: number;
  wonLeads: number;
  lostLeads: number;
  conversionRate: number; // in percentage e.g. 24.5%
}

