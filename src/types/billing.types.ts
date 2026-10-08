import { Address } from './auth.types';
import { ProductUnit } from './inventory.types';
import { 
  SolarSystemType, 
  ElectricalPhase, 
  DiscomSiteDetails, 
  RegulatoryAndSubsidyConfig 
} from './solar.types';

export type QuotationStatus = 
  | 'DRAFT' 
  | 'PENDING_APPROVAL' 
  | 'SENT' 
  | 'ACCEPTED' 
  | 'REJECTED' 
  | 'SUPERSEDED';

export type SalesOrderStatus = 
  | 'CONFIRMED' 
  | 'IN_PROGRESS' 
  | 'PARTIALLY_DISPATCHED' 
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

export interface BillingLineItem {
  itemId: string;
  productId: string;
  productName: string;
  sku: string;
  description?: string;
  hsnSacCode: string;
  quantity: number;
  unit: ProductUnit;
  unitPrice: number;
  discountAmount: number;
  taxableAmount: number;
  taxRatePercent: number; // 12 or 18
  cgstAmount: number;
  sgstAmount: number;
  igstAmount: number;
  total: number;
}

export interface TaxBreakup {
  totalTaxable: number;
  totalCgst: number;
  totalSgst: number;
  totalIgst: number;
  totalTax: number;
}

export interface Quotation {
  id: string;
  organizationId: string;
  quotationNumber: string; // QT-2425-00109
  version: number;
  parentQuotationId?: string;
  opportunityId?: string;
  customerId: string;
  customerSnapshot: {
    name: string;
    phone: string;
    email?: string;
    gstin?: string;
    billingAddress: Address;
  };
  
  // Solar Project Scope
  capacityKw: number;
  systemType: SolarSystemType;
  phaseConfiguration: ElectricalPhase;
  discomDetails?: DiscomSiteDetails;
  regulatoryConfig?: RegulatoryAndSubsidyConfig;

  validUntil: string;
  items: BillingLineItem[];
  subtotal: number;
  totalDiscount: number;
  taxBreakup: TaxBreakup;
  subsidyDeduction?: number; // Estimated subsidy deducted from client direct payment
  roundOff: number;
  grandTotal: number;
  netPayableByCustomer: number; // grandTotal - subsidyDeduction
  
  termsAndConditions: string;
  status: QuotationStatus;
  pdfStorageUrl?: string;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
}

export interface SalesOrder {
  id: string;
  organizationId: string;
  salesOrderNumber: string; // SO-2425-00088
  quotationId: string;
  customerId: string;
  customerSnapshot: {
    name: string;
    phone: string;
    gstin?: string;
    billingAddress: Address;
  };
  installationAddress: Address;
  capacityKw: number;
  systemType: SolarSystemType;
  orderDate: string;
  targetInstallationDate?: string;
  
  items: Array<{
    itemId: string;
    productId: string;
    productName: string;
    sku: string;
    orderedQty: number;
    dispatchedQty: number;
    unitPrice: number;
    total: number;
  }>;

  financialSummary: {
    subtotal: number;
    taxAmount: number;
    grandTotal: number;
    advanceRequired: number;
    totalPaid: number;
    balanceDue: number;
  };

  stockStatus: 'UNCHECKED' | 'RESERVED' | 'PARTIALLY_RESERVED' | 'BACKORDERED' | 'FULFILLED';
  commissioningStatus: 'NOT_STARTED' | 'STRUCTURE_MOUNTED' | 'WIRING_DONE' | 'INSPECTION_PENDING' | 'METERED';
  status: SalesOrderStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string;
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
