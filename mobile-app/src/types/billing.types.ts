import type { Page3ProductDetails } from './solar.types';

export type QuotationStatus = 
  | 'DRAFT' 
  | 'PENDING_ADMIN_APPROVAL'
  | 'CHANGES_REQUESTED'
  | 'APPROVED'
  | 'SENT' 
  | 'UNDER_REVIEW' 
  | 'ACCEPTED' 
  | 'REJECTED' 
  | 'EXPIRED' 
  | 'CANCELLED';

export interface QuotationLineItem {
  id?: string;
  sku?: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  quantity: number;
  unitPrice: number;
  discount?: number;
  discountAmount: number;
  taxRate: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export interface TaxBreakup {
  cgst: number;
  sgst: number;
  igst: number;
  totalTax: number;
}

export interface Quotation {
  id: string;
  organizationId: string;
  quotationNumber: string;
  quotationVersion?: number;
  leadId: string;
  leadNumber?: string;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  phone?: string;
  companyName?: string;
  capacityKw?: number;
  systemCapacity?: number;
  customerEmail?: string;
  customerAddress?: string;
  billingAddress?: string;
  installationAddress?: string;
  town?: string;
  consumerNumber?: string;
  customerGstin?: string;
  customerPan?: string;
  version?: number;
  status: QuotationStatus;
  items: QuotationLineItem[];
  subtotal: number;
  discount: number;
  totalDiscount: number;
  taxableAmount: number;
  tax: number;
  totalTax: number;
  taxBreakup?: TaxBreakup;
  grandTotal: number;
  validUntil: string;
  termsAndConditions?: string;
  notes?: string;
  
  // Solar Project Specifics
  proposedCapacityKw?: number;
  systemType?: string;
  plantSize?: string;
  solarType?: string;
  structureType?: string;
  phase?: string;
  panelBrand?: string;
  panelQuantity?: number;
  inverterBrand?: string;
  estimatedUnitsYearly?: number;
  subsidyAmountEstimated?: number;
  nationalSubsidy?: number;
  stateSubsidy?: number;
  netCost?: number;
  ebCharge?: number;
  customerNetPayable?: number;
  page3ProductDetails?: Page3ProductDetails;

  // Configurable & Editable Company, Location & Bank Details
  quotationLocation?: string;
  companyAddress?: string;
  companyGstin?: string;
  companyPan?: string;
  contactPerson?: string;
  contactDesignation?: string;
  contactPhone?: string;
  secondaryPhone?: string;
  contactEmail?: string;
  managingDirector?: string;
  managingDirectorPhone?: string;
  companyProfileSnapshot?: any;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankIfscCode?: string;
  bankBranch?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  warrantyTerms?: string;
  validityDays?: number;
  
  // Approval Meta
  approvedBy?: string;
  approvedByName?: string;
  approvedAt?: string;
  rejectedBy?: string;
  rejectedByName?: string;
  rejectedAt?: string;
  approvalRemarks?: string;
  rejectionReason?: string;
  salesOrderId?: string;
  salesOrderNumber?: string;
  pdfStorageUrl?: string;
  adminApprovalStatus?: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  adminApprovedAt?: string;
  adminApprovedBy?: string;
  adminApprovalRemarks?: string;
  adminReviewNotes?: string;
  adminReviewedAt?: string;
  adminReviewedBy?: string;
  adminReviewedByName?: string;
  previousQuotationId?: string;
  isCurrentVersion?: boolean;
  customerAcceptanceStatus?: 'AWAITING_CUSTOMER_RESPONSE' | 'CUSTOMER_APPROVED' | 'CUSTOMER_REJECTED' | 'REVISION_REQUESTED';
  customerAcceptanceDetails?: any;
  customerAcceptedAt?: string;
  customerAcceptedBy?: string;
  customerAcceptedByName?: string;
  customerRevisionNotes?: string;
  approvalHistory?: any[];
  whatsappSent?: boolean;
  whatsappSentAt?: string;
  whatsappSentTo?: string;
  
  pdfUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface SalesOrder {
  id: string;
  organizationId: string;
  salesOrderNumber: string;
  quotationId: string;
  quotationNumber: string;
  quotationVersion?: number;
  siteSurveyId?: string;
  leadId: string;
  customerId: string;
  customerName: string;
  status: 'DRAFT' | 'CONFIRMED' | 'PROCESSING' | 'COMPLETED' | 'CANCELLED';
  totalAmount: number;
  advanceAmount?: number;
  createdAt: string;
  updatedAt: string;
  createdBy?: string;
  createdByName?: string;
}

export interface EWayBillRecord {
  id: string;
  organizationId: string;
  ewayBillNumber: string;
  ewayBillDate: string;
  validUntil: string;
  status: 'ACTIVE' | 'CANCELLED' | 'EXPIRED';
  docType: 'INV' | 'CHL' | 'BIL';
  docNumber: string;
  docDate: string;
  vehicleNumber: string;
  transporterName?: string;
  totalInvoiceValue: number;
}
