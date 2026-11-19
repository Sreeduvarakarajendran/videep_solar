export type LeadStatus = 
  | 'NEW' 
  | 'ASSIGNED'
  | 'CONTACTED' 
  | 'QUALIFIED' 
  | 'SURVEY_SCHEDULED' 
  | 'SURVEY_COMPLETED' 
  | 'QUOTATION_SENT' 
  | 'NEGOTIATION' 
  | 'WON' 
  | 'LOST';

export type LeadPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type LeadTemperature = 'COLD' | 'WARM' | 'HOT';
export type LeadSource = 
  | 'Website'
  | 'Referral'
  | 'Walk-in'
  | 'Exhibition'
  | 'Govt Subsidy Portal'
  | 'Social Media'
  | 'DIRECT' 
  | 'WEBSITE' 
  | 'REFERRAL' 
  | 'CAMPAIGN' 
  | 'COLD_CALL' 
  | 'PARTNER'
  | string;

export interface ConsumptionHistoryRecord {
  month?: string;
  year?: number;
  billMonth?: string;
  serviceNo?: string;
  entryDate?: string;
  status?: string;
  kwh?: number;
  kvah?: number;
  demandOrPf?: string;
  units: number;
  ccCharges?: number;
  electyTax?: number;
  totalCharges?: number;
  dueDate?: string;
  amountPaid?: number;
  receiptNo?: string;
  date?: string;
}

export interface ExtractedElectricityServiceDetails {
  consumerName?: string;
  consumerNumber?: string;
  contactNumber?: string;
  serviceAddress?: string;
  region?: string;
  circle?: string;
  section?: string;
  distribution?: string;
  serviceNumber?: string;
  serviceStatus?: string;
  phase?: string;
  sanctionedLoad?: string;
  sanctionedLoadKw?: number;
  meterNumber?: string;
  tariffCode?: string;
  serviceCategory?: string;
  consumerRating?: string;
  discomDetails?: string;
  consumptionHistory?: ConsumptionHistoryRecord[];
  totalUnitsConsumed?: number;
  numberOfMonthsConsidered?: number;
  averageMonthlyConsumption?: number;
  averageDailyConsumption?: number;
  solarEligibilityStatus?: 'Eligible' | 'Conditional' | 'Pending Technical Verification' | 'Ineligible';
  eligibilityRemarks?: string;
  extractionDate?: string;
}

export interface ElectricityServiceDetailsPdf {
  id: string;
  fileName: string;
  fileSize: number;
  fileUrl?: string;
  uploadedAt: string;
  uploadedBy: string;
  uploadedByName?: string;
  status: 'UPLOADED' | 'PROCESSING' | 'EXTRACTED' | 'ERROR';
  errorMessage?: string;
  extractedData?: ExtractedElectricityServiceDetails;
}

export interface GeoLocationRecord {
  latitude: number;
  longitude: number;
  accuracyMeters?: number;
  capturedAt: string;
  capturedBy: string;
  capturedByName?: string;
  captureMethod: 'GPS' | 'MANUAL';
  addressLabel?: string;
}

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
  serviceDetailsPdfId?: string;
  serviceDetailsPdfName?: string;
  totalUnitsConsumed?: string;
  numberOfMonthsConsidered?: string;
  solarEligibilityStatus?: string;
  solarEligibilityRemarks?: string;
  salesLocation?: GeoLocationRecord;
}

export type SalesOrderFormStatus = 'NOT_STARTED' | 'DRAFT' | 'COMPLETED' | 'SUBMITTED' | 'NEEDS_CORRECTION';

export interface SiteSurveyChecklistData {
  date: string;
  location: string;
  district: string;
  latitude?: string;
  longitude?: string;
  gpsAccuracy?: number;
  captureMethod?: 'GPS' | 'MANUAL';
  siteLocation?: GeoLocationRecord;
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
  meterNumber?: string;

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
  waterAccessAvailable?: 'Yes' | 'No';
  waterPressureAvailableForCleaning?: 'Yes' | 'No';
  accessToRoofTop?: string;
  existingMaterialsOnRoof?: string;
  walkWay?: boolean | string;
  lightingArrestorPosition?: string;
  notes?: string;
  remarks?: string;
  savedAt?: string;
  submittedAt?: string;
  submittedBy?: string;
  submittedByName?: string;
  completedAt?: string;
  completedBy?: string;
  completedByName?: string;

  // Linked PDF Autofill Meta
  serviceDetailsPdfId?: string;
  serviceDetailsPdfName?: string;
  averageMonthlyConsumption?: string;
  totalUnitsConsumed?: string;
  numberOfMonthsConsidered?: string;
  solarEligibilityStatus?: string;
  solarEligibilityRemarks?: string;

  // Images & Site Documents
  photos?: string[];
  videos?: string[];
  documents?: SurveyDocumentAttachment[];
  mediaSubmission?: SurveyMediaSubmission;
  photoPanoramaUrl?: string;
  photoShadingUrl?: string;
  photoMeterBoardUrl?: string;
  photoInverterWallUrl?: string;
  photoEarthingPitUrl?: string;
}

export interface SurveyMediaItem {
  slot: 1 | 2 | 3 | 4;
  label: string;
  url: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  contentType: string;
  uploadedAt: string;
}

export interface SurveyVideoItem {
  url: string;
  storagePath: string;
  fileName: string;
  fileSizeBytes: number;
  durationSeconds?: number;
  contentType: string;
  uploadedAt: string;
}

export interface SurveyMediaSubmission {
  mediaCompleted: boolean;
  submittedAt: string;
  submittedBy: string;
  submittedByName: string;
  photos: SurveyMediaItem[];
  video?: SurveyVideoItem;
}

export interface SurveyDocumentAttachment {
  name: string;
  uri: string;
  mimeType?: string;
  size?: number;
  uploadedAt?: string;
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

export interface SiteSurveyDetails {
  surveyDate?: string;
  surveyorUserId?: string;
  surveyorName?: string;
  roofType?: string;
  availableRoofAreaSqFt?: number;
  siteLatitude?: number;
  siteLongitude?: number;
  locationAccuracyMeters?: number;
  isLocationManuallyEntered?: boolean;
  locationCapturedAt?: string;
  sitePhotoUrls?: string[];
  siteVideoUrls?: string[];
  civilWorkRequired?: boolean;
  civilWorkNotes?: string;
}

export interface Lead {
  id: string;
  organizationId: string;
  leadNumber: string;
  name?: string;
  companyName?: string;
  contactPerson: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  district?: string;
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

  assignedTo?: string | null;
  assignedToName?: string | null;
  assignedSalesId?: string;
  assignedSalesName?: string;
  salesExecutiveId?: string;
  salesExecutiveName?: string;
  technicalEngineerId?: string;
  technicalEngineerName?: string;
  assignedTechnicalId?: string;
  assignedTechnicalName?: string;
  technicalAssignedAt?: string;
  technicalConfig?: {
    proposedCapacityKw?: number;
    systemType?: string;
  };

  temperature?: LeadTemperature;
  priority: LeadPriority;
  status: LeadStatus;
  createdDate?: string;
  lastContactedDate?: string;
  nextFollowUpDate?: string;
  remarks?: string;
  lostReason?: string;

  // Phase 2 & 3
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
  assignmentHistory?: any[];
  workflowStage?: string;
  telecallingDetails?: any;
  salesPersonGps?: {
    latitude: number | string;
    longitude: number | string;
    accuracyMeters?: number;
    capturedAt: string;
    capturedBy: string;
    capturedByName: string;
    isManual?: boolean;
    captureMethod?: 'GPS' | 'MANUAL';
    addressLabel?: string;
  };
  salesLocation?: GeoLocationRecord;
  siteLocation?: GeoLocationRecord;
  siteSurveyId?: string;
  siteLocationConfirmed?: boolean;
  siteLocationConfirmedAt?: string;
  customerAcceptanceStatus?: string;
  customerAcceptanceDetails?: any;
  salesOrderId?: string;
  quotationId?: string;
  quotationNumber?: string;
  quotationStatus?: string;
  adminApprovalStatus?: string;
  quotationVersion?: number;
  customerId?: string;

  // Customer Electricity PDF
  serviceDetailsPdf?: ElectricityServiceDetailsPdf;
  discomDetails?: any;
  surveyDetails?: SiteSurveyDetails;
  activities?: any[];

  // Primary Customer Name & Verified EB Bill Identity
  ebConsumerName?: string;
  ebServiceNumber?: string;
  customerDisplayName?: string;
  ebBillDocumentReference?: string;
  nameSource?: 'EB_BILL' | 'MANUAL';
  nameVerified?: boolean;

  // Recycle Bin & Soft Deletion
  isDeleted?: boolean;
  deletedAt?: string;
  deletedBy?: string;
  deletedByName?: string;
  deletionReason?: string;
  restoredAt?: string;
  restoredBy?: string;
  restoredByName?: string;

  // Installation Site Location (from Sales GPS)
  installationAddress?: string;
  installationAddressSource?: 'SALES_GPS_REVERSE_GEOCODE' | 'MANUAL';
  installationAddressGeocodedAt?: string;

  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface Customer {
  id: string;
  organizationId: string;
  customerNumber: string;
  name: string;
  companyName?: string;
  contactPerson?: string;
  phone: string;
  altPhone?: string;
  email?: string;
  billingAddress?: any;
  shippingAddress?: any;
  gstin?: string;
  pan?: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  notes?: string;
  leadId?: string;
  ebConsumerName?: string;
  ebServiceNumber?: string;
  customerDisplayName?: string;
  ebBillDocumentReference?: string;
  nameSource?: 'EB_BILL' | 'MANUAL';
  nameVerified?: boolean;
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
