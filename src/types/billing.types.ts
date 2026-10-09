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
  totalTax: number;
}

export type QuotationStatus = 
  | 'DRAFT' 
  | 'SENT' 
  | 'UNDER_REVIEW' 
  | 'ACCEPTED' 
  | 'REJECTED' 
  | 'EXPIRED' 
  | 'CANCELLED';

export type SalesOrderStatus = 
  | 'DRAFT' 
  | 'CONFIRMED' 
  | 'PROCESSING' 
  | 'PARTIALLY_DISPATCHED' 
  | 'DISPATCHED' 
  | 'COMPLETED' 
  | 'CANCELLED';

export type InvoiceStatus = 
  | 'DRAFT' 
  | 'ISSUED' 
  | 'PARTIALLY_PAID' 
  | 'PAID' 
  | 'CANCELLED' 
  | 'OVERDUE';

export type PaymentMode = 'CASH' | 'NEFT_RTGS' | 'UPI' | 'CHEQUE' | 'DEMAND_DRAFT';

export interface QuotationLineItem {
  id: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  quantity: number;
  unitPrice: number;
  discount: number; // percentage (e.g. 5 = 5%)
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
  createdAt: string;
  updatedAt: string;
  createdBy: string;
  updatedBy?: string;
}

export interface SalesOrder {
  id: string;
  organizationId: string;
  salesOrderNumber: string; // e.g. SO-2024-00088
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

export interface Dispatch {
  id: string;
  organizationId: string;
  dispatchNumber: string; // DSP-2425-0012
  salesOrderId: string;
  customerId: string;
  sourceLocationId: string;
  destinationAddress: Address;
  dispatchDate: string;
  transporterName?: string;
  vehicleNumber?: string;
  lrEwayBillNumber?: string;
  items: Array<{
    productId: string;
    productName: string;
    quantity: number;
    scannedSerials?: string[];
  }>;
  status: 'PREPARED' | 'DISPATCHED' | 'DELIVERED' | 'CANCELLED';
  deliveredAt?: string;
  recipientSignatureUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface Invoice {
  id: string;
  organizationId: string;
  invoiceNumber: string; // INV-2425-00045 (Strict gapless series)
  salesOrderId: string;
  dispatchId?: string;
  customerId: string;
  customerSnapshot: {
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
  totalDiscount: number;
  taxableAmount: number;
  taxBreakup: TaxBreakup;
  roundOff: number;
  grandTotal: number;
  paidAmount: number;
  outstandingAmount: number; // grandTotal - paidAmount
  status: InvoiceStatus;
  pdfStorageUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface PaymentReceipt {
  id: string;
  organizationId: string;
  receiptNumber: string; // RCT-2425-00078
  customerId: string;
  invoiceId?: string;
  salesOrderId?: string;
  amount: number;
  paymentDate: string;
  paymentMode: PaymentMode;
  referenceNumber?: string; // UTR / Cheque No
  bankAccountId?: string;
  clearingStatus: 'CLEARED' | 'PENDING_CLEARANCE' | 'BOUNCED' | 'REVERSED';
  notes?: string;
  receiptPdfUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}
