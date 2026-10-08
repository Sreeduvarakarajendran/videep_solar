import { Address } from './auth.types';
import { 
  DiscomSiteDetails, 
  SolarTechnicalConfig, 
  SiteSurveyDetails, 
  RegulatoryAndSubsidyConfig 
} from './solar.types';

export type LeadSource = 
  | 'WEBSITE' 
  | 'REFERRAL' 
  | 'WALK_IN' 
  | 'EXHIBITION' 
  | 'GOVT_SUBSIDY_PORTAL' 
  | 'COLD_CALL' 
  | 'PARTNER';

export type LeadStatus = 
  | 'NEW'
  | 'ASSIGNED'
  | 'CONTACTED'
  | 'SITE_SURVEY_SCHEDULED'
  | 'SITE_SURVEY_COMPLETED'
  | 'QUALIFIED'
  | 'WON'
  | 'LOST';

export type OpportunityStage =
  | 'QUALIFIED'
  | 'SURVEY_DONE'
  | 'PROPOSAL_SENT'
  | 'NEGOTIATION'
  | 'WON'
  | 'LOST';

export interface Lead {
  id: string;
  organizationId: string;
  leadNumber: string; // e.g. LD-24-00101
  firstName: string;
  lastName?: string;
  companyName?: string;
  email?: string;
  phone: string;
  altPhone?: string;
  address: Address;
  source: LeadSource;
  status: LeadStatus;
  lostReason?: string;
  assignedTo?: string; // userId
  assignedToName?: string;

  // Embedded Configurable Solar Fields
  discomDetails?: DiscomSiteDetails;
  technicalConfig?: Partial<SolarTechnicalConfig>;
  surveyDetails?: SiteSurveyDetails;
  regulatoryConfig?: RegulatoryAndSubsidyConfig;

  opportunityId?: string;
  customerId?: string;
  lastContactedAt?: string;
  nextFollowUpDate?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface FollowUp {
  id: string;
  organizationId: string;
  leadId: string;
  assignedTo: string;
  type: 'PHONE_CALL' | 'SITE_VISIT' | 'WHATSAPP' | 'EMAIL' | 'OFFICE_MEETING';
  status: 'SCHEDULED' | 'COMPLETED' | 'MISSED' | 'CANCELLED';
  scheduledAt: string;
  completedAt?: string;
  notes?: string;
  outcome?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface InstallationSite {
  siteId: string;
  siteName: string;
  address: Address;
  contactPerson: string;
  contactPhone: string;
  discomDetails?: DiscomSiteDetails;
  technicalConfig?: SolarTechnicalConfig;
  surveyDetails?: SiteSurveyDetails;
  regulatoryConfig?: RegulatoryAndSubsidyConfig;
}

export interface Customer {
  id: string;
  organizationId: string;
  customerNumber: string; // CUST-0021
  name: string;
  businessName?: string;
  type: 'INDIVIDUAL' | 'ENTERPRISE' | 'INSTITUTION';
  gstin?: string;
  pan?: string;
  phone: string;
  email?: string;
  billingAddress: Address;
  installationSites: InstallationSite[];
  balancePayable: number; // Aggregate outstanding
  status: 'ACTIVE' | 'INACTIVE';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Opportunity {
  id: string;
  organizationId: string;
  opportunityNumber: string; // OPP-24-0042
  leadId: string;
  customerId: string;
  title: string;
  capacityKw: number;
  stage: OpportunityStage;
  expectedValue: number;
  expectedClosingDate: string;
  assignedTo: string;
  activeQuotationId?: string;
  technicalConfig?: SolarTechnicalConfig;
  regulatoryConfig?: RegulatoryAndSubsidyConfig;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
