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
  | 'RESCHEDULED';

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

export interface Lead {
  id: string;
  organizationId: string;
  leadNumber: string; // e.g. LD-2024-00101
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
  productInterest: string;
  requirement: string;
  estimatedValue: number;
  assignedTo?: string; // userId
  assignedToName?: string;
  temperature: LeadTemperature;
  priority: LeadPriority;
  status: LeadStatus;
  createdDate: string; // ISO 8601
  lastContactedDate?: string;
  nextFollowUpDate?: string;
  remarks?: string;
  lostReason?: string;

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

