import { Address } from './auth.types';

export interface BillingLineItem {
  id: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  quantity: number;
  unitPrice: number;
  discount: number;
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
  compositeGst?: number;
  cess?: number;
  totalTax?: number;
}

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

export type SalesOrderStatus = 
  | 'DRAFT' 
  | 'ACCEPTED'
  | 'CONFIRMED' 
  | 'PROCESSING' 
  | 'PARTIALLY_DISPATCHED' 
  | 'DISPATCHED' 
  | 'COMPLETED' 
  | 'CANCELLED';

export type InvoiceType = 
  | 'TAX_INVOICE' 
  | 'PROFORMA_INVOICE' 
  | 'PROFORMA' 
  | 'CREDIT_NOTE' 
  | 'DEBIT_NOTE' 
  | 'DELIVERY_CHALLAN';

export type InvoiceStatus = 
  | 'DRAFT' 
  | 'ISSUED' 
  | 'UNPAID'
  | 'PARTIALLY_PAID' 
  | 'PAID' 
  | 'CANCELLED' 
  | 'OVERDUE';

export type PaymentStatus = 'UNPAID' | 'PARTIALLY_PAID' | 'PAID' | 'OVERDUE' | 'CANCELLED';

export type PaymentMode = 'CASH' | 'NEFT_RTGS' | 'NEFT' | 'RTGS' | 'UPI' | 'CHEQUE' | 'DEMAND_DRAFT' | 'BANK_TRANSFER' | 'CARD';

export interface QuotationLineItem {
  id?: string;
  sku?: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  hsnCode?: string;
  unit?: string;
  quantity: number;
  unitPrice: number;
  discount?: number; // percentage (e.g. 5 = 5%)
  discountPercent?: number;
  discountAmount: number; // (qty * unitPrice * discount / 100)
  taxRate: number; // percentage (e.g. 13.8 or 18)
  taxableAmount: number; // (qty * unitPrice) - discountAmount
  taxAmount: number; // (taxableAmount * taxRate / 100)
  total: number; // taxableAmount + taxAmount
}

export interface QuotationTemplate {
  id: string;
  organizationId: string;
  templateName: string;
  isDefault: boolean;
  isActive: boolean;
  companyLogoUrl?: string;
  companyInfo: {
    name: string;
    tagline?: string;
    address: string;
    phone: string;
    email: string;
    website?: string;
    gstin?: string;
    pan?: string;
    bankDetails?: {
      bankName: string;
      accountName: string;
      accountNumber: string;
      ifscCode: string;
      branch: string;
    };
  };
  defaultTerms: string[];
  defaultConditions: string[];
  defaultValidityDays: number;
  defaultTaxRate: number;
  signatureInfo: {
    signatoryName: string;
    signatoryDesignation: string;
    signatureUrl?: string;
  };
  footerText: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface Quotation {
  id: string;
  organizationId: string;
  quotationNumber: string; // e.g. QT-2024-00109
  templateId?: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerEmail?: string;
  customerAddress?: string;
  town?: string;
  consumerNumber?: string;
  customerGstin?: string;
  customerPan?: string;
  
  opportunityId?: string;
  opportunityNumber?: string;
  leadId?: string;
  leadNumber?: string;

  assignedSalespersonId: string;
  assignedSalespersonName: string;
  validUntil: string; // YYYY-MM-DD
  
  items: QuotationLineItem[];
  subtotal: number; // Sum of (qty * unitPrice)
  totalDiscount: number; // Sum of item discounts + header discount
  taxableAmount: number; // subtotal - totalDiscount
  totalTax: number; // Sum of tax amounts
  grandTotal: number; // taxableAmount + totalTax
  
  termsAndConditions: string;
  notes?: string;
  status: QuotationStatus;
  rejectionReason?: string;
  salesOrderId?: string; // Set when accepted and converted to Sales Order
  pdfStorageUrl?: string;

  // Extended CPQ & Approval fields
  version?: number;
  plantSize?: string;
  solarType?: string;
  structureType?: string;
  phase?: string;
  netCost?: number;
  nationalSubsidy?: number;
  stateSubsidy?: number;
  ebCharge?: number;
  whatsappSent?: boolean;
  whatsappSentAt?: string;
  whatsappSentTo?: string;
  adminApprovalStatus?: 'PENDING' | 'APPROVED' | 'CHANGES_REQUESTED';
  adminApprovedAt?: string;
  adminApprovedBy?: string;
  adminApprovalRemarks?: string;
  adminReviewNotes?: string;
  adminReviewedAt?: string;
  adminReviewedBy?: string;
  adminReviewedByName?: string;
  customerAcceptedAt?: string;

  createdAt?: string;
  updatedAt?: string;
  createdBy?: string;
  updatedBy?: string;
}

export interface SalesOrder {
  id: string;
  organizationId: string;
  salesOrderNumber: string; // e.g. SO-2024-00088
  orderNumber?: string;
  orderDate?: string;
  totalAmount?: number;
  customerId: string;
  customerName: string;
  customerPhone?: string;
  customerEmail?: string;
  customerGstin?: string;
  quotationId: string;
  quotationNumber: string;
  opportunityId?: string;
  leadId?: string;
  
  items: QuotationLineItem[];
  quantity: number; // Total item quantities
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalTax: number;
  total: number; // Grand Total
  
  deliveryAddress: string;
  expectedDeliveryDate: string;
  assignedSalespersonId: string;
  assignedSalespersonName: string;
  remarks?: string;
  status: SalesOrderStatus;
  stockStatus: 'UNCHECKED' | 'RESERVED' | 'PARTIALLY_RESERVED' | 'FULFILLED' | 'SHORTAGE';
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

export interface DispatchItem {
  productId: string;
  productName: string;
  sku?: string;
  orderedQuantity?: number;
  dispatchQuantity: number;
  quantity?: number;
  deliveredQuantity?: number;
  pendingQuantity?: number;
  scannedSerials?: string[];
}

export interface Dispatch {
  id: string;
  organizationId: string;
  dispatchNumber: string; // DSP-2425-0012
  salesOrderId: string;
  salesOrderNumber?: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string | Address;
  locationId?: string;
  locationName?: string;
  sourceLocationId?: string;
  destinationAddress?: Address;
  dispatchDate: string;
  transporterName?: string;
  vehicleNumber?: string;
  lrEwayBillNumber?: string;
  transportDetails?: {
    transporterName: string;
    vehicleNumber: string;
    driverName?: string;
    driverPhone?: string;
    lrNumber?: string;
  };
  trackingNumber?: string;
  items: DispatchItem[];
  totalQuantity?: number;
  deliveredQuantity?: number;
  pendingQuantity?: number;
  remarks?: string;
  status: 'PREPARED' | 'READY' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  deliveredAt?: string;
  recipientSignatureUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface Invoice {
  id: string;
  organizationId: string;
  invoiceNumber: string; // INV-2425-00045 (Strict gapless series)
  invoiceType?: InvoiceType;
  salesOrderId: string;
  salesOrderNumber?: string;
  dispatchId?: string;
  dispatchNumber?: string;
  customerId: string;
  customerName?: string;
  customerPhone?: string;
  customerEmail?: string;
  customerGstin?: string;
  billingAddress?: string | Address;
  shippingAddress?: string | Address;
  customerSnapshot?: {
    name: string;
    phone: string;
    gstin?: string;
    billingAddress: Address;
    placeOfSupplyState: string;
  };
  invoiceDate: string;
  dueDate: string;
  items: BillingLineItem[];
  subtotal: number;
  discount?: number;
  totalDiscount: number;
  taxableAmount: number;
  tax?: number;
  totalTax?: number;
  taxBreakup: TaxBreakup;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number; // grandTotal - paidAmount
  paymentStatus?: PaymentStatus;
  status: InvoiceStatus;
  termsAndConditions?: string;
  notes?: string;
  pdfStorageUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface PaymentReceipt {
  id: string;
  paymentId?: string;
  organizationId: string;
  receiptNumber: string; // RCT-2425-00078
  customerId: string;
  customerName?: string;
  invoiceId?: string;
  invoiceNumber?: string;
  salesOrderId?: string;
  salesOrderNumber?: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  referenceNumber?: string; // UTR / Cheque No
  bankAccountId?: string;
  clearingStatus?: 'CLEARED' | 'PENDING_CLEARANCE' | 'BOUNCED' | 'REVERSED';
  notes?: string;
  remarks?: string;
  receivedBy?: string;
  receivedByName?: string;
  userName?: string;
  receiptPdfUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  createdByName?: string;
}

export interface CustomerOutstandingItem {
  invoiceId: string;
  invoiceNumber: string;
  salesOrderNumber?: string;
  invoiceType?: InvoiceType;
  invoiceDate: string;
  dueDate: string;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number;
  paymentStatus?: PaymentStatus;
  status: InvoiceStatus;
  isOverdue?: boolean;
  daysOverdue?: number;
}

export interface CustomerAccountLedger {
  customerId: string;
  customerName: string;
  organizationId?: string;
  totalSales?: number;
  totalInvoiced: number;
  totalPaid: number;
  netOutstanding?: number;
  totalOutstanding?: number;
  invoicesCount?: number;
  dispatchesCount?: number;
  paymentsCount?: number;
  overdueCount?: number;
  overdueAmount?: number;
  invoices: (Invoice | CustomerOutstandingItem)[];
  payments: PaymentReceipt[];
  dispatches?: any[];
}

export interface PaymentAuditEntry {
  id?: string;
  paymentId: string;
  receiptNumber: string;
  invoiceId: string;
  invoiceNumber: string;
  customerId: string;
  customerName?: string;
  amount: number;
  paymentDate?: string;
  paymentMode: PaymentMode;
  referenceNumber?: string;
  recordedBy?: string;
  recordedByName?: string;
  recordedAt?: string;
  [key: string]: any;
}
