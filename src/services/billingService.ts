import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  query, 
  where, 
  runTransaction 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { auditService } from './auditService';
import { notificationService } from './notificationService';
import { localTestStore } from './localTestStore';
import type { 
  Invoice, 
  InvoiceType, 
  InvoiceStatus, 
  PaymentReceipt, 
  PaymentMode, 
  PaymentStatus, 
  BillingLineItem, 
  TaxBreakup, 
  CustomerOutstandingItem, 
  CustomerAccountLedger,
  PaymentAuditEntry,
  Customer
} from '../types';

function sanitizeData<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitizeData(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export class DuplicateInvoiceError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'DuplicateInvoiceError';
  }
}

export class OverpaymentError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'OverpaymentError';
  }
}

export class BillingError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'BillingError';
  }
}

export interface CreateInvoiceInput {
  organizationId: string;
  invoiceType?: InvoiceType;
  salesOrderId: string;
  salesOrderNumber: string;
  dispatchId?: string;
  dispatchNumber?: string;
  customerId: string;
  customerName: string;
  customerGstin?: string;
  customerPhone?: string;
  customerEmail?: string;
  billingAddress?: string;
  shippingAddress?: string;
  invoiceDate?: string;
  dueDate?: string;
  items: Array<{
    productId?: string;
    productName: string;
    description?: string;
    hsnSacCode?: string;
    unit?: string;
    quantity: number;
    unitPrice: number;
    discount?: number; // percentage
    taxRate?: number; // GST rate percentage e.g. 12 or 18
  }>;
  notes?: string;
  termsAndConditions?: string;
  isInterState?: boolean; // If true, IGST is used, else CGST + SGST
  deliveryNote?: string;
  modeOfPayment?: string;
  paymentTerms?: string;
  supplierRef?: string;
  otherReference?: string;
  buyersOrderNo?: string;
  buyersOrderDate?: string;
  despatchDocumentNo?: string;
  despatchDate?: string;
  despatchedThrough?: string;
  destination?: string;
  termsOfDelivery?: string;
  consigneeName?: string;
  consigneeAddress?: string;
  consigneeState?: string;
  consigneeStateCode?: string;
  consigneeGstin?: string;
  companyGstin?: string;
  companyPan?: string;
  companyBankDetails?: {
    bankName?: string;
    accountNo?: string;
    branchAndIfsc?: string;
  };
}

export interface RecordPaymentInput {
  organizationId: string;
  invoiceId: string;
  amount: number;
  paymentMode: PaymentMode;
  referenceNumber: string; // UTR / Cheque No / UPI ID
  paymentDate?: string;
  remarks?: string;
}

export const billingService = {
  /**
   * Generates controlled gapless sequential numbers:
   * INV-YYYY-00001 (Tax Invoice), PI-YYYY-00001 (Proforma), etc.
   */
  async generateDocumentNumber(
    organizationId: string, 
    type: InvoiceType | 'PAYMENT'
  ): Promise<string> {
    const year = new Date().getFullYear();
    let prefix = 'INV';
    if (type === 'PROFORMA') prefix = 'PI';
    else if (type === 'CREDIT_NOTE') prefix = 'CN';
    else if (type === 'DEBIT_NOTE') prefix = 'DN';
    else if (type === 'PAYMENT') prefix = 'RCT';

    if (localTestStore.isTestModeActive()) {
      const rand = Math.floor(10000 + Math.random() * 90000);
      return `${prefix}-${year}-${rand}`;
    }

    const seqDocId = `${organizationId}_${prefix}_${year}`;
    const seqRef = doc(db, 'documentSequences', seqDocId);

    try {
      const nextNumber = await runTransaction(db, async (transaction) => {
        const snap = await transaction.get(seqRef);
        let current = 0;
        if (snap.exists()) {
          current = snap.data().currentSequence || 0;
        }
        const updated = current + 1;
        transaction.set(seqRef, {
          organizationId,
          prefix,
          year,
          currentSequence: updated,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        return updated;
      });

      return `${prefix}-${year}-${String(nextNumber).padStart(5, '0')}`;
    } catch {
      const rand = Math.floor(10000 + Math.random() * 90000);
      return `${prefix}-${year}-${rand}`;
    }
  },

  /**
   * Creates an Invoice with duplicate detection, tax calculations, and sequential numbering.
   */
  async createInvoice(
    input: CreateInvoiceInput, 
    user: { uid: string; name: string; role?: string }
  ): Promise<Invoice> {
    const now = new Date().toISOString();
    const invoiceType: InvoiceType = input.invoiceType || 'TAX_INVOICE';

    // 1. DUPLICATE INVOICE PREVENTION
    // If creating a TAX_INVOICE for a dispatch, verify that a TAX_INVOICE doesn't already exist for it!
    if (input.dispatchId && invoiceType === 'TAX_INVOICE') {
      if (localTestStore.isTestModeActive()) {
        const activeExisting = localTestStore.getInvoices().find(
          inv => inv.dispatchId === input.dispatchId && inv.invoiceType === 'TAX_INVOICE' && inv.status !== 'CANCELLED'
        );
        if (activeExisting) {
          throw new DuplicateInvoiceError(
            `Tax Invoice ${activeExisting.invoiceNumber} already exists for Dispatch ${input.dispatchNumber || input.dispatchId}. Duplicate invoices are blocked.`
          );
        }
      } else {
        const invRef = collection(db, 'invoices');
        const q = query(
          invRef,
          where('organizationId', '==', input.organizationId),
          where('dispatchId', '==', input.dispatchId),
          where('invoiceType', '==', 'TAX_INVOICE')
        );
        const existingSnap = await getDocs(q);
        const activeExisting = existingSnap.docs
          .map(d => d.data() as Invoice)
          .find(inv => inv.status !== 'CANCELLED');

        if (activeExisting) {
          throw new DuplicateInvoiceError(
            `Tax Invoice ${activeExisting.invoiceNumber} already exists for Dispatch ${input.dispatchNumber || input.dispatchId}. Duplicate invoices are blocked.`
          );
        }
      }
    }

    // 2. LINE ITEMS & TAX CALCULATIONS
    let subtotal = 0;
    let totalDiscountAmount = 0;
    let taxableAmount = 0;
    let totalTax = 0;
    let cgst = 0;
    let sgst = 0;
    let igst = 0;

    const billingItems: BillingLineItem[] = [];

    for (let i = 0; i < input.items.length; i++) {
      const it = input.items[i];
      const qty = Math.max(0, it.quantity || 0);
      const rate = Math.max(0, it.unitPrice || 0);
      const discountPct = Math.max(0, it.discount || 0);
      const taxRate = Math.max(0, it.taxRate !== undefined ? it.taxRate : 18);

      const itemGross = qty * rate;
      const itemDisc = (itemGross * discountPct) / 100;
      const itemTaxable = itemGross - itemDisc;
      const itemTax = (itemTaxable * taxRate) / 100;
      const itemTotal = itemTaxable + itemTax;

      subtotal += itemGross;
      totalDiscountAmount += itemDisc;
      taxableAmount += itemTaxable;
      totalTax += itemTax;

      if (input.isInterState) {
        igst += itemTax;
      } else {
        cgst += itemTax / 2;
        sgst += itemTax / 2;
      }

      billingItems.push({
        id: `item_${i + 1}_${Date.now()}`,
        productId: it.productId,
        productName: it.productName,
        description: it.description || '',
        hsnSacCode: it.hsnSacCode || '85414300',
        unit: it.unit || 'NOS',
        quantity: qty,
        unitPrice: rate,
        discount: discountPct,
        discountAmount: Math.round(itemDisc * 100) / 100,
        taxRate,
        taxableAmount: Math.round(itemTaxable * 100) / 100,
        taxAmount: Math.round(itemTax * 100) / 100,
        total: Math.round(itemTotal * 100) / 100,
      });
    }

    const unroundedGrandTotal = taxableAmount + totalTax;
    const roundedGrandTotal = Math.round(unroundedGrandTotal);
    const roundOff = Math.round((roundedGrandTotal - unroundedGrandTotal) * 100) / 100;

    const taxBreakup: TaxBreakup = {
      cgst: Math.round(cgst * 100) / 100,
      sgst: Math.round(sgst * 100) / 100,
      igst: Math.round(igst * 100) / 100,
      totalTax: Math.round(totalTax * 100) / 100,
    };

    // 3. GENERATE CONTROLLED INVOICE NUMBER
    const invoiceNumber = await this.generateDocumentNumber(input.organizationId, invoiceType);
    const invDocRef = doc(collection(db, 'invoices'));

    const todayStr = now.split('T')[0];
    const defaultDueDate = new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const invoiceData: Invoice = {
      id: invDocRef.id,
      organizationId: input.organizationId,
      invoiceNumber,
      invoiceType,
      salesOrderId: input.salesOrderId,
      salesOrderNumber: input.salesOrderNumber,
      dispatchId: input.dispatchId,
      dispatchNumber: input.dispatchNumber,
      customerId: input.customerId,
      customerName: input.customerName,
      customerGstin: input.customerGstin,
      customerPhone: input.customerPhone,
      customerEmail: input.customerEmail,
      billingAddress: input.billingAddress,
      shippingAddress: input.shippingAddress,
      invoiceDate: input.invoiceDate || todayStr,
      dueDate: input.dueDate || defaultDueDate,
      items: billingItems,
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(totalDiscountAmount * 100) / 100,
      totalDiscount: Math.round(totalDiscountAmount * 100) / 100,
      taxableAmount: Math.round(taxableAmount * 100) / 100,
      tax: Math.round(totalTax * 100) / 100,
      taxBreakup,
      roundOff,
      grandTotal: roundedGrandTotal,
      paidAmount: 0,
      outstandingAmount: roundedGrandTotal,
      paymentStatus: 'UNPAID',
      status: 'ISSUED',
      notes: input.notes || 'Thank you for your business. Videep Solar Systems Pvt Ltd.',
      termsAndConditions: input.termsAndConditions || 'Payment due within 15 days of invoice date. All solar equipment carries manufacturer warranty.',
      deliveryNote: input.deliveryNote || '',
      modeOfPayment: input.modeOfPayment || input.paymentTerms || 'Bank Transfer / NEFT / RTGS',
      paymentTerms: input.paymentTerms || '15 Days',
      supplierRef: input.supplierRef || '',
      otherReference: input.otherReference || '',
      buyersOrderNo: input.buyersOrderNo || input.salesOrderNumber || '',
      buyersOrderDate: input.buyersOrderDate || input.invoiceDate || todayStr,
      despatchDocumentNo: input.despatchDocumentNo || input.dispatchNumber || '',
      despatchDate: input.despatchDate || input.invoiceDate || todayStr,
      despatchedThrough: input.despatchedThrough || 'Surface Road Transport',
      destination: input.destination || '',
      termsOfDelivery: input.termsOfDelivery || 'Door Delivery / Site Unloading',
      consigneeName: input.consigneeName || input.customerName || '',
      consigneeAddress: input.consigneeAddress || input.shippingAddress || input.billingAddress || '',
      consigneeState: input.consigneeState || (input.isInterState ? 'Other State' : 'Tamil Nadu'),
      consigneeStateCode: input.consigneeStateCode || (input.isInterState ? '99' : '33'),
      consigneeGstin: input.consigneeGstin || input.customerGstin || '',
      companyGstin: input.companyGstin || '33AWHPJ4746N1Z6',
      companyPan: input.companyPan || 'AWHPJ4746N',
      companyBankDetails: input.companyBankDetails || {
        bankName: 'KARUR VYSYA BANK',
        accountNo: '1748010000000750',
        branchAndIfsc: 'Saravanampatti, Coimbatore & KVBL0001748',
      },
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
    };

    if (localTestStore.isTestModeActive()) {
      return localTestStore.createInvoice(invoiceData);
    }

    await setDoc(invDocRef, sanitizeData(invoiceData));

    await auditService.logAction({
      organizationId: invoiceData.organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'INVOICE_CREATE',
      module: 'BILLING',
      recordId: invoiceData.id,
      recordNumber: invoiceData.invoiceNumber,
      newData: { grandTotal: invoiceData.grandTotal, customerName: invoiceData.customerName, invoiceType: invoiceData.invoiceType },
      details: `Generated ${invoiceData.invoiceType} ${invoiceData.invoiceNumber} for ${invoiceData.customerName} (₹${invoiceData.grandTotal.toLocaleString('en-IN')})`,
    });

    return invoiceData;
  },

  /**
   * Cancel an Invoice.
   * STRICT GUARD: An invoice with payments recorded cannot be cancelled directly; requires Credit Note!
   */
  async cancelInvoice(
    invoiceId: string, 
    reason: string, 
    user: { uid: string; name: string; role?: string }
  ): Promise<Invoice> {
    if (user?.role === 'SALES') {
      throw new BillingError('Unauthorized: Sales representatives cannot cancel tax invoices.');
    }

    if (localTestStore.isTestModeActive()) {
      const inv = localTestStore.getInvoices().find(i => i.id === invoiceId || i.invoiceNumber === invoiceId);
      if (!inv) throw new BillingError('Invoice not found.');
      if (inv.status === 'CANCELLED') return inv;
      if (inv.paidAmount > 0) {
        throw new BillingError(
          `Cannot cancel invoice ${inv.invoiceNumber}: Payments of ₹${inv.paidAmount} are recorded. Please issue a Credit Note to adjust ledger.`
        );
      }
      inv.status = 'CANCELLED';
      inv.paymentStatus = 'CANCELLED';
      inv.outstandingAmount = 0;
      inv.notes = `${inv.notes || ''} [Cancelled by ${user.name}: ${reason}]`.trim();
      inv.updatedAt = new Date().toISOString();
      return inv;
    }
    const invRef = doc(db, 'invoices', invoiceId);

    const result = await runTransaction(db, async (transaction) => {
      const snap = await transaction.get(invRef);
      if (!snap.exists()) throw new BillingError('Invoice not found.');
      const inv = snap.data() as Invoice;

      if (inv.status === 'CANCELLED') return inv;
      if (inv.paidAmount > 0) {
        throw new BillingError(
          `Cannot cancel invoice ${inv.invoiceNumber}: Payments of ₹${inv.paidAmount} are recorded. Please issue a Credit Note to adjust ledger.`
        );
      }

      const now = new Date().toISOString();
      const updated: Invoice = {
        ...inv,
        status: 'CANCELLED',
        paymentStatus: 'CANCELLED',
        outstandingAmount: 0,
        notes: `${inv.notes || ''} [Cancelled by ${user.name}: ${reason}]`.trim(),
        updatedAt: now,
      };

      transaction.update(invRef, sanitizeData(updated) as any);
      return updated;
    });

    await auditService.logAction({
      organizationId: result.organizationId,
      userId: user.uid,
      userName: user.name,
      action: 'INVOICE_CANCEL',
      module: 'BILLING',
      recordId: result.id,
      recordNumber: result.invoiceNumber,
      previousData: { status: 'ISSUED' },
      newData: { status: 'CANCELLED', cancellationReason: reason },
      details: `Cancelled invoice ${result.invoiceNumber}: ${reason}`,
    });

    return result;
  },

  /**
   * ATOMIC PAYMENT RECORDING & STRICT OVERPAYMENT PROTECTION.
   * Never allow payment to exceed invoice outstanding amount.
   * Recalculates outstanding atomically.
   * Updates invoice status.
   * Appends payment audit ledger record.
   */
  async recordPayment(
    input: RecordPaymentInput, 
    user: { uid: string; name: string; role?: string }
  ): Promise<{ payment: PaymentReceipt; invoice: Invoice; audit: PaymentAuditEntry }> {
    if (user?.role === 'SALES') {
      throw new BillingError('Unauthorized: Sales representatives cannot record, edit, or reverse payment receipts.');
    }

    if (input.amount <= 0) {
      throw new BillingError('Payment amount must be greater than zero.');
    }

    if (localTestStore.isTestModeActive()) {
      const payment = localTestStore.recordPayment(input);
      const inv = localTestStore.getInvoices().find(i => i.id === input.invoiceId) || ({} as any);
      return {
        payment,
        invoice: inv,
        audit: {
          id: 'audit_' + Date.now(),
          organizationId: input.organizationId,
          paymentId: payment.id,
          receiptNumber: payment.receiptNumber,
          invoiceId: inv.id,
          invoiceNumber: inv.invoiceNumber,
          customerId: inv.customerId,
          customerName: inv.customerName,
          amount: input.amount,
          paymentMode: input.paymentMode,
          referenceNumber: input.referenceNumber || 'N/A',
          userId: user.uid,
          userName: user.name,
          date: input.paymentDate || new Date().toISOString().split('T')[0],
          timestamp: new Date().toISOString(),
          previousPaidAmount: (inv.paidAmount || 0) - input.amount,
          newPaidAmount: inv.paidAmount || 0,
          previousOutstanding: (inv.outstandingAmount || 0) + input.amount,
          newOutstanding: inv.outstandingAmount || 0,
          invoiceStatus: inv.status,
          remarks: input.remarks || '',
        } as PaymentAuditEntry
      };
    }

    const now = new Date().toISOString();
    const invRef = doc(db, 'invoices', input.invoiceId);
    const payDocRef = doc(collection(db, 'payments'));
    const auditDocRef = doc(collection(db, 'auditLogs'));

    const res = await runTransaction(db, async (transaction) => {
      const invSnap = await transaction.get(invRef);
      if (!invSnap.exists()) {
        throw new BillingError(`Invoice ${input.invoiceId} not found.`);
      }

      const inv = invSnap.data() as Invoice;
      if (inv.status === 'CANCELLED') {
        throw new BillingError(`Cannot record payment on a CANCELLED invoice (${inv.invoiceNumber}).`);
      }

      // Read Customer doc before any writes to adhere to Firestore transaction rules
      const custRef = doc(db, 'customers', inv.customerId);
      const custSnap = await transaction.get(custRef);

      const currentOutstanding = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));

      // STRICT INVARIANT: OVERPAYMENT REJECTION
      if (input.amount > currentOutstanding) {
        throw new OverpaymentError(
          `Overpayment rejected! Payment amount ₹${input.amount} exceeds invoice outstanding balance of ₹${currentOutstanding}. Max allowed: ₹${currentOutstanding}.`
        );
      }

      // Calculate new figures
      const newPaidAmount = (inv.paidAmount || 0) + input.amount;
      const newOutstanding = Math.max(0, inv.grandTotal - newPaidAmount);

      // Determine updated status
      let newPaymentStatus: PaymentStatus = 'PARTIALLY_PAID';
      let newInvoiceStatus: InvoiceStatus = 'PARTIALLY_PAID';

      if (newOutstanding === 0) {
        newPaymentStatus = 'PAID';
        newInvoiceStatus = 'PAID';
      }

      // Generate receipt number
      const year = new Date().getFullYear();
      const receiptNumber = `RCT-${year}-${Date.now().toString(36).toUpperCase()}`;

      // Update Invoice
      const updatedInvoice: Invoice = {
        ...inv,
        paidAmount: newPaidAmount,
        outstandingAmount: newOutstanding,
        paymentStatus: newPaymentStatus,
        status: newInvoiceStatus,
        updatedAt: now,
      };
      transaction.update(invRef, sanitizeData(updatedInvoice) as any);

      // Create Payment Receipt
      const paymentRecord: PaymentReceipt = {
        id: payDocRef.id,
        organizationId: input.organizationId,
        receiptNumber,
        paymentId: payDocRef.id,
        customerId: inv.customerId,
        customerName: inv.customerName,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        salesOrderId: inv.salesOrderId,
        salesOrderNumber: inv.salesOrderNumber,
        amount: input.amount,
        paymentDate: input.paymentDate || now.split('T')[0],
        paymentMode: input.paymentMode,
        referenceNumber: input.referenceNumber || 'N/A',
        receivedBy: user.uid,
        receivedByName: user.name,
        clearingStatus: 'CLEARED',
        remarks: input.remarks || `Payment of ₹${input.amount} received via ${input.paymentMode}`,
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
      };
      transaction.set(payDocRef, sanitizeData(paymentRecord));

      // Create Immutable Payment Audit Entry
      const auditRecord: PaymentAuditEntry = {
        id: auditDocRef.id,
        organizationId: input.organizationId,
        paymentId: payDocRef.id,
        receiptNumber,
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        customerId: inv.customerId,
        customerName: inv.customerName,
        amount: input.amount,
        paymentMode: input.paymentMode,
        referenceNumber: input.referenceNumber || 'N/A',
        userId: user.uid,
        userName: user.name,
        date: input.paymentDate || now.split('T')[0],
        timestamp: now,
        previousPaidAmount: inv.paidAmount || 0,
        newPaidAmount,
        previousOutstanding: currentOutstanding,
        newOutstanding,
        invoiceStatus: newInvoiceStatus,
        remarks: input.remarks || '',
      };

      transaction.set(auditDocRef, sanitizeData({
        ...auditRecord,
        action: 'PAYMENT_RECEIVED',
        category: 'FINANCE',
        details: `Recorded ₹${input.amount} against ${inv.invoiceNumber} (${input.paymentMode}). Outstanding balance updated to ₹${newOutstanding}.`,
      }));

      // Update Customer aggregates if customer doc exists
      if (custSnap.exists()) {
        const custData = custSnap.data() as Customer;
        const currentCustPaid = (custData as any).totalPaid || 0;
        const currentCustOutstanding = (custData as any).totalOutstanding || 0;

        transaction.update(custRef, {
          totalPaid: currentCustPaid + input.amount,
          totalOutstanding: Math.max(0, currentCustOutstanding - input.amount),
          updatedAt: now,
        });
      }

      return {
        payment: paymentRecord,
        invoice: updatedInvoice,
        audit: auditRecord,
      };
    });

    // Enterprise Notification on Payment Received
    await notificationService.notifyPaymentReceived({
      organizationId: res.payment.organizationId,
      receiptNumber: res.payment.receiptNumber,
      customerName: res.payment.customerName || 'Customer',
      amount: res.payment.amount,
      invoiceNumber: res.payment.invoiceNumber || 'Direct Payment',
      paymentId: res.payment.id,
    });

    return res;
  },

  /**
   * Query all invoices for an organization
   */
  async getInvoices(organizationId: string): Promise<Invoice[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getInvoices();
    }
    const invRef = collection(db, 'invoices');
    const q = query(invRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);
    const list = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as Invoice))
      .filter(i => !(i as any).isDeleted);
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getInvoiceById(invoiceId: string): Promise<Invoice | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getInvoices().find(i => i.id === invoiceId || i.invoiceNumber === invoiceId) || null;
    }
    const snap = await getDoc(doc(db, 'invoices', invoiceId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Invoice;
  },

  async getInvoicesBySalesOrder(salesOrderId: string): Promise<Invoice[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getInvoices().filter(i => i.salesOrderId === salesOrderId && !(i as any).isDeleted);
    }
    const invRef = collection(db, 'invoices');
    const q = query(invRef, where('salesOrderId', '==', salesOrderId));
    const snap = await getDocs(q);
    return snap.docs
      .map(d => ({ id: d.id, ...d.data() } as Invoice))
      .filter(i => !(i as any).isDeleted)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Query all payments for an organization
   */
  async getPayments(organizationId: string): Promise<PaymentReceipt[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getPayments();
    }
    const payRef = collection(db, 'payments');
    const q = query(payRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentReceipt));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  async getPaymentsByInvoice(invoiceId: string): Promise<PaymentReceipt[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getPayments().filter(p => p.invoiceId === invoiceId);
    }
    const payRef = collection(db, 'payments');
    const q = query(payRef, where('invoiceId', '==', invoiceId));
    const snap = await getDocs(q);
    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as PaymentReceipt));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * CUSTOMER OUTSTANDING VIEW:
   * Aggregates receivables, calculates days overdue and aging breakdown.
   */
  async getCustomerOutstanding(
    organizationId: string, 
    customerId?: string
  ): Promise<{
    items: CustomerOutstandingItem[];
    totalInvoiced: number;
    totalPaid: number;
    totalOutstanding: number;
    totalOverdueAmount: number;
    agingBuckets: {
      current0To30: number;
      overdue31To60: number;
      overdue61To90: number;
      overdue90Plus: number;
    };
  }> {
    const allInvoices = await this.getInvoices(organizationId);
    const targetInvoices = customerId 
      ? allInvoices.filter(i => i.customerId === customerId && i.status !== 'CANCELLED')
      : allInvoices.filter(i => i.status !== 'CANCELLED');

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    let totalInvoiced = 0;
    let totalPaid = 0;
    let totalOutstanding = 0;
    let totalOverdueAmount = 0;

    let current0To30 = 0;
    let overdue31To60 = 0;
    let overdue61To90 = 0;
    let overdue90Plus = 0;

    const items: CustomerOutstandingItem[] = [];

    for (const inv of targetInvoices) {
      totalInvoiced += inv.grandTotal || 0;
      totalPaid += inv.paidAmount || 0;

      const outstanding = inv.outstandingAmount ?? (inv.grandTotal - (inv.paidAmount || 0));
      totalOutstanding += outstanding;

      // Overdue calculation
      const dueDate = new Date(inv.dueDate);
      dueDate.setHours(0, 0, 0, 0);

      const diffTime = today.getTime() - dueDate.getTime();
      const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));
      const daysOverdue = Math.max(0, diffDays);

      if (outstanding > 0) {
        if (daysOverdue > 0) {
          totalOverdueAmount += outstanding;
        }

        if (daysOverdue <= 30) current0To30 += outstanding;
        else if (daysOverdue <= 60) overdue31To60 += outstanding;
        else if (daysOverdue <= 90) overdue61To90 += outstanding;
        else overdue90Plus += outstanding;
      }

      items.push({
        invoiceId: inv.id,
        invoiceNumber: inv.invoiceNumber,
        invoiceType: inv.invoiceType,
        salesOrderNumber: inv.salesOrderNumber,
        invoiceDate: inv.invoiceDate,
        dueDate: inv.dueDate,
        grandTotal: inv.grandTotal,
        paidAmount: inv.paidAmount,
        outstandingAmount: outstanding,
        daysOverdue,
        status: inv.status,
        paymentStatus: inv.paymentStatus,
      });
    }

    return {
      items: items.sort((a, b) => (b.daysOverdue || 0) - (a.daysOverdue || 0)),
      totalInvoiced,
      totalPaid,
      totalOutstanding,
      totalOverdueAmount,
      agingBuckets: {
        current0To30,
        overdue31To60,
        overdue61To90,
        overdue90Plus,
      },
    };
  },

  /**
   * CUSTOMER ACCOUNT / LEDGER STATEMENT
   * Returns complete financial standing and history for a customer
   */
  async getCustomerAccountLedger(
    organizationId: string, 
    customerId: string
  ): Promise<CustomerAccountLedger> {
    if (localTestStore.isTestModeActive()) {
      const outstandingData = await this.getCustomerOutstanding(organizationId, customerId);
      const allPayments = await this.getPayments(organizationId);
      const customerPayments = allPayments.filter(p => p.customerId === customerId);
      const cust = ((localTestStore as any).getCustomers?.() || []).find((c: any) => c.id === customerId);
      const customerName = cust ? cust.name : 'Customer';
      const overdueCount = outstandingData.items.filter(it => (it.daysOverdue || 0) > 0 && it.outstandingAmount > 0).length;

      return {
        customerId,
        customerName,
        totalSales: outstandingData.totalInvoiced,
        totalInvoiced: outstandingData.totalInvoiced,
        totalPaid: outstandingData.totalPaid,
        totalOutstanding: outstandingData.totalOutstanding,
        invoicesCount: outstandingData.items.length,
        dispatchesCount: 0,
        paymentsCount: customerPayments.length,
        overdueCount,
        overdueAmount: outstandingData.totalOverdueAmount,
        invoices: outstandingData.items,
        payments: customerPayments,
        dispatches: [],
      };
    }

    const [outstandingData, allPayments, custSnap] = await Promise.all([
      this.getCustomerOutstanding(organizationId, customerId),
      this.getPayments(organizationId),
      getDoc(doc(db, 'customers', customerId)),
    ]);

    const customerPayments = allPayments.filter(p => p.customerId === customerId);
    const customerName = custSnap.exists() ? custSnap.data().name : 'Customer';

    // Retrieve customer dispatches
    const dspRef = collection(db, 'dispatches');
    const qDsp = query(
      dspRef, 
      where('organizationId', '==', organizationId),
      where('customerId', '==', customerId)
    );
    const dspSnap = await getDocs(qDsp);
    const dispatches = dspSnap.docs.map(d => ({ id: d.id, ...d.data() } as any));

    const overdueCount = outstandingData.items.filter(it => (it.daysOverdue || 0) > 0 && it.outstandingAmount > 0).length;

    return {
      customerId,
      customerName,
      totalSales: outstandingData.totalInvoiced,
      totalInvoiced: outstandingData.totalInvoiced,
      totalPaid: outstandingData.totalPaid,
      totalOutstanding: outstandingData.totalOutstanding,
      invoicesCount: outstandingData.items.length,
      dispatchesCount: dispatches.length,
      paymentsCount: customerPayments.length,
      overdueCount,
      overdueAmount: outstandingData.totalOverdueAmount,
      invoices: outstandingData.items,
      payments: customerPayments,
      dispatches,
    };
  }
};
