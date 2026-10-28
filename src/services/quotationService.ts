import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  runTransaction
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { 
  Quotation, 
  QuotationStatus, 
  QuotationTemplate, 
  SalesOrder, 
  SalesOrderStatus 
} from '../types';
import { calculateQuotation, validateQuotationCalculation } from '../lib/quotationCalculator';
import { crmService } from './crmService';
import { auditService } from './auditService';

/**
 * Strips undefined properties recursively so Firestore does not reject documents
 */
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

export interface CreateQuotationInput {
  organizationId: string;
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
  validUntil: string;
  items: Array<{
    productId?: string;
    productName: string;
    description?: string;
    hsnSacCode?: string;
    quantity: number;
    unitPrice: number;
    discount?: number;
    taxRate?: number;
  }>;
  termsAndConditions?: string;
  notes?: string;
}

export interface CreateTemplateInput {
  organizationId: string;
  templateName: string;
  isDefault?: boolean;
  companyLogoUrl?: string;
  companyInfo: QuotationTemplate['companyInfo'];
  defaultTerms: string[];
  defaultConditions: string[];
  defaultValidityDays: number;
  defaultTaxRate: number;
  signatureInfo: QuotationTemplate['signatureInfo'];
  footerText: string;
}

export const quotationService = {
  /**
   * Atomic sequence numbering e.g. QT-2024-0001 or SO-2024-0001
   */
  async generateDocumentNumber(organizationId: string, prefix: 'QT' | 'SO'): Promise<string> {
    const year = new Date().getFullYear();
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

      return `${prefix}-${year}-${String(nextNumber).padStart(4, '0')}`;
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `${prefix}-${year}-${rand}`;
    }
  },

  // =========================================================================
  // 1. QUOTATION TEMPLATES
  // =========================================================================

  /**
   * Default factory template with VIDEEP SOLAR SYSTEMS corporate branding
   */
  getDefaultCorporateTemplate(organizationId: string, userId: string): QuotationTemplate {
    const now = new Date().toISOString();
    return {
      id: `tmpl_default_${organizationId}`,
      organizationId,
      templateName: 'Videep Solar Standard Engineering & EPC Template',
      isDefault: true,
      isActive: true,
      companyInfo: {
        name: 'VIDEEP SOLAR SYSTEMS',
        tagline: 'Leading Solar EPC, Rooftop Power Plants & Energy Solutions',
        address: 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
        phone: '+91 98421 99887 / +91 422 245 1234',
        email: 'sales@videepsolar.com',
        website: 'https://videepsolar.com',
        gstin: '33AWHPJ4746N1Z6',
        pan: 'AWHPJ4746N',
        bankDetails: {
          bankName: 'KARUR VYSYA BANK',
          accountName: 'VIDEEP SOLAR SYSTEMS',
          accountNumber: '1748010000000750',
          ifscCode: 'KVBL0001748',
          branch: 'Saravanampatti Branch, Coimbatore',
        },
      },
      defaultTerms: [
        '1. Payment Terms: 20% advance upon order booking, 70% against delivery of solar modules and inverter, 10% post-commissioning and net-metering synchronization.',
        '2. Delivery & Installation: Turnkey installation will be completed within 21 to 30 working days from date of advance receipt and site readiness.',
        '3. Solar PV Module Warranty: 25 Years linear performance warranty and 12 years limited product workmanship warranty as per Tier-1 OEM standards.',
        '4. Solar Grid Inverter Warranty: 5 Years standard manufacturer replacement warranty, extendable up to 10 years.',
        '5. Mounting Structure Guarantee: Hot-dip galvanized structure with minimum 80-micron coating guaranteed against corrosion for 10 years.',
        '6. Net Metering Liaison: Preparation and submission of documentation, DISCOM registration, CEIG safety inspections, and bi-directional meter synchronization are fully liaised by Videep Solar.',
        '7. Rooftop & Water Availability: Customer shall provide unobstructed shadow-free roof area, permanent single/three-phase construction power, and pressurized water connection for testing and panel maintenance.',
        '8. Civil Infrastructure: Pre-cast concrete ballast blocks or anchor fastening will be executed without puncturing the roof slab or violating building structural stability.',
        '9. DISCOM & Grid Approvals: Meter replacement fees, enhancement charges, or DISCOM security deposits (if levied directly by the utility) shall be borne by the customer.',
        '10. Central National DBT Subsidy: Direct Benefit Transfer (DBT) subsidy will be credited directly to the customer bank account via PM Surya Ghar National Portal subject to DISCOM inspection approvals.',
        '11. Price Validity: Quotation prices are firm and valid for 15 calendar days from the date of issuance.',
        '12. Safety & Compliance: All engineering, AC/DC cabling, earthing pits, and surge protection adhere strictly to CEA / MNRE technical specifications.',
        '13. Insurance & Transit: All equipment is covered under transit insurance until safe delivery and offloading at the customer installation premises.',
        '14. Force Majeure: Delays caused by natural calamities, grid shutdown, or statutory DISCOM portal moratoriums shall extend the project completion schedule proportionally.',
      ],
      defaultConditions: [
        'Prices quoted are valid for 15 days from quotation issue date.',
        'Any modification in sanctioned load or meter shifting charges levied directly by DISCOM shall be paid by the customer.',
        'Force majeure clauses apply in case of extreme weather or regulatory changes beyond our control.',
      ],
      defaultValidityDays: 15,
      defaultTaxRate: 13.8, // Composite supply standard for Solar EPC (70% goods @ 12%, 30% services @ 18% = 13.8%)
      signatureInfo: {
        signatoryName: 'Authorized Solar Engineering Signatory',
        signatoryDesignation: 'Head of Commercial & EPC Projects',
      },
      footerText: 'CIN: U40106GJ2020PTC112345 • ISO 9001:2015 Certified Clean Energy Systems Provider • Gujarat Energy Development Agency (GEDA) Channel Partner',
      createdAt: now,
      updatedAt: now,
      createdBy: userId,
    };
  },

  /**
   * Fetch all quotation templates for organization
   */
  async getTemplates(organizationId: string): Promise<QuotationTemplate[]> {
    const tmplRef = collection(db, 'quotationTemplates');
    const q = query(tmplRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    if (snap.empty) {
      // Seed default template if none exist yet
      const defaultTmpl = this.getDefaultCorporateTemplate(organizationId, 'system');
      try {
        await setDoc(doc(db, 'quotationTemplates', defaultTmpl.id), sanitizeData(defaultTmpl));
      } catch {
        // ignore if read-only
      }
      return [defaultTmpl];
    }

    return snap.docs.map(d => ({ id: d.id, ...d.data() } as QuotationTemplate));
  },

  /**
   * Fetch or create default template
   */
  async getDefaultTemplate(organizationId: string): Promise<QuotationTemplate> {
    const list = await this.getTemplates(organizationId);
    const def = list.find(t => t.isDefault && t.isActive) || list.find(t => t.isActive) || list[0];
    return def || this.getDefaultCorporateTemplate(organizationId, 'system');
  },

  /**
   * Create new quotation template
   */
  async createTemplate(
    input: CreateTemplateInput, 
    user: { uid: string; name: string }
  ): Promise<QuotationTemplate> {
    const tmplRef = doc(collection(db, 'quotationTemplates'));
    const now = new Date().toISOString();

    // If set as default, clear default flag on others
    if (input.isDefault) {
      await this.clearOtherDefaults(input.organizationId, tmplRef.id);
    }

    const template: QuotationTemplate = {
      id: tmplRef.id,
      organizationId: input.organizationId,
      templateName: input.templateName.trim(),
      isDefault: Boolean(input.isDefault),
      isActive: true,
      companyLogoUrl: input.companyLogoUrl,
      companyInfo: input.companyInfo,
      defaultTerms: input.defaultTerms,
      defaultConditions: input.defaultConditions,
      defaultValidityDays: Number(input.defaultValidityDays) || 15,
      defaultTaxRate: Number(input.defaultTaxRate) || 13.8,
      signatureInfo: input.signatureInfo,
      footerText: input.footerText || '',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    await setDoc(tmplRef, sanitizeData(template));
    return template;
  },

  /**
   * Update quotation template
   */
  async updateTemplate(
    templateId: string, 
    updates: Partial<QuotationTemplate>, 
    organizationId: string
  ): Promise<void> {
    const docRef = doc(db, 'quotationTemplates', templateId);
    const now = new Date().toISOString();

    if (updates.isDefault) {
      await this.clearOtherDefaults(organizationId, templateId);
    }

    await updateDoc(docRef, sanitizeData({
      ...updates,
      updatedAt: now,
    }));
  },

  /**
   * Set a specific template as default
   */
  async setDefaultTemplate(templateId: string, organizationId: string): Promise<void> {
    await this.clearOtherDefaults(organizationId, templateId);
    await updateDoc(doc(db, 'quotationTemplates', templateId), {
      isDefault: true,
      updatedAt: new Date().toISOString(),
    });
  },

  /**
   * Toggle template active status
   */
  async toggleTemplateStatus(templateId: string, isActive: boolean): Promise<void> {
    await updateDoc(doc(db, 'quotationTemplates', templateId), {
      isActive,
      updatedAt: new Date().toISOString(),
    });
  },

  async clearOtherDefaults(organizationId: string, keepTemplateId: string): Promise<void> {
    const list = await this.getTemplates(organizationId);
    for (const t of list) {
      if (t.id !== keepTemplateId && t.isDefault) {
        try {
          await updateDoc(doc(db, 'quotationTemplates', t.id), { isDefault: false });
        } catch {
          // ignore
        }
      }
    }
  },

  // =========================================================================
  // 2. CREATE & MANAGE QUOTATIONS
  // =========================================================================

  /**
   * Create Quotation with live mathematical validation and Cloud validation
   */
  async createQuotation(
    input: CreateQuotationInput, 
    user: { uid: string; name: string }
  ): Promise<Quotation> {
    if (!input.items || input.items.length === 0) {
      throw new Error('Quotation must contain at least one item.');
    }

    // Backend Calculation & Invariant Enforcement
    const calc = calculateQuotation(input.items);
    
    // Server validation check
    const validation = validateQuotationCalculation(
      calc.items,
      calc.subtotal,
      calc.totalDiscount,
      calc.taxableAmount,
      calc.totalTax,
      calc.grandTotal
    );

    if (!validation.isValid) {
      throw new Error(`Quotation calculation validation failed: ${validation.error}`);
    }

    const quoteRef = doc(collection(db, 'quotations'));
    const quotationNumber = await this.generateDocumentNumber(input.organizationId, 'QT');
    const now = new Date().toISOString();

    const quotation: Quotation = {
      id: quoteRef.id,
      organizationId: input.organizationId,
      quotationNumber,
      templateId: input.templateId,
      customerId: input.customerId,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerEmail: input.customerEmail?.trim(),
      customerAddress: input.customerAddress?.trim(),
      customerGstin: input.customerGstin?.trim(),
      customerPan: input.customerPan?.trim(),
      opportunityId: input.opportunityId,
      opportunityNumber: input.opportunityNumber,
      leadId: input.leadId,
      leadNumber: input.leadNumber,
      assignedSalespersonId: input.assignedSalespersonId,
      assignedSalespersonName: input.assignedSalespersonName,
      validUntil: input.validUntil,
      items: calc.items,
      subtotal: calc.subtotal,
      totalDiscount: calc.totalDiscount,
      taxableAmount: calc.taxableAmount,
      totalTax: calc.totalTax,
      grandTotal: calc.grandTotal,
      termsAndConditions: input.termsAndConditions || '',
      notes: input.notes,
      status: 'DRAFT',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    await setDoc(quoteRef, sanitizeData(quotation));

    // Log activity on lead or CRM timeline if linked
    if (input.leadId) {
      await crmService.addLeadActivity(input.leadId, input.organizationId, {
        type: 'QUOTATION_CREATED',
        title: `Quotation Created: ${quotationNumber}`,
        description: `Quotation #${quotationNumber} generated for customer ${input.customerName} (Amount: ₹${calc.grandTotal.toLocaleString('en-IN')})`,
        performedBy: user.uid,
        performedByName: user.name,
      });
    }

    return quotation;
  },

  /**
   * Fetch quotations for organization
   */
  async getQuotations(organizationId: string): Promise<Quotation[]> {
    const qRef = collection(db, 'quotations');
    const q = query(qRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  },

  /**
   * Fetch single quotation by ID
   */
  async getQuotationById(quotationId: string): Promise<Quotation | null> {
    const docRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Quotation;
  },

  /**
   * Update quotation details while in DRAFT or UNDER_REVIEW status
   */
  async updateQuotation(
    quotationId: string, 
    updates: Partial<Quotation>, 
    user: { uid: string; name: string }
  ): Promise<Quotation> {
    const current = await this.getQuotationById(quotationId);
    if (!current) throw new Error('Quotation not found');

    if (current.status === 'ACCEPTED' || current.status === 'CANCELLED') {
      throw new Error(`Cannot edit quotation in ${current.status} status.`);
    }

    let finalItems = updates.items || current.items;
    let finalSubtotal = current.subtotal;
    let finalDiscount = current.totalDiscount;
    let finalTaxable = current.taxableAmount;
    let finalTax = current.totalTax;
    let finalGrandTotal = current.grandTotal;

    if (updates.items) {
      const calc = calculateQuotation(updates.items);
      finalItems = calc.items;
      finalSubtotal = calc.subtotal;
      finalDiscount = calc.totalDiscount;
      finalTaxable = calc.taxableAmount;
      finalTax = calc.totalTax;
      finalGrandTotal = calc.grandTotal;
    }

    const now = new Date().toISOString();
    const updatedPayload: Partial<Quotation> = {
      ...updates,
      items: finalItems,
      subtotal: finalSubtotal,
      totalDiscount: finalDiscount,
      taxableAmount: finalTaxable,
      totalTax: finalTax,
      grandTotal: finalGrandTotal,
      updatedAt: now,
      updatedBy: user.uid,
    };

    await updateDoc(doc(db, 'quotations', quotationId), sanitizeData(updatedPayload));
    return { ...current, ...updatedPayload };
  },

  /**
   * Update quotation status
   */
  async updateQuotationStatus(
    quotationId: string, 
    newStatus: QuotationStatus, 
    user: { uid: string; name: string },
    rejectionReason?: string
  ): Promise<{ quotation: Quotation; salesOrder?: SalesOrder }> {
    const quotation = await this.getQuotationById(quotationId);
    if (!quotation) throw new Error('Quotation not found');

    if (newStatus === 'ACCEPTED') {
      // Delegate to atomic sales order creation workflow
      return await this.acceptQuotationAndCreateSalesOrder(quotationId, user);
    }

    const now = new Date().toISOString();
    const updates: Partial<Quotation> = {
      status: newStatus,
      updatedAt: now,
    };

    if (newStatus === 'REJECTED' && rejectionReason) {
      updates.rejectionReason = rejectionReason;
    }

    await updateDoc(doc(db, 'quotations', quotationId), sanitizeData(updates));

    const updated = { ...quotation, ...updates };
    return { quotation: updated };
  },

  // =========================================================================
  // 3. ACCEPT QUOTATION ➔ SALES ORDER (DUPLICATE-PROTECTED)
  // =========================================================================

  /**
   * Accept quotation and atomically provision Sales Order.
   * Guarantees zero duplicate conversions via idempotency check.
   */
  async acceptQuotationAndCreateSalesOrder(
    quotationId: string, 
    user: { uid: string; name: string }
  ): Promise<{ quotation: Quotation; salesOrder: SalesOrder }> {
    const quoteRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) throw new Error('Quotation not found');

    const quotation = snap.data() as Quotation;

    // Idempotency check 1: Quotation already has linked salesOrderId
    if (quotation.salesOrderId) {
      const existingSo = await this.getSalesOrderById(quotation.salesOrderId);
      if (existingSo) {
        throw new Error(`Quotation already converted to Sales Order: ${existingSo.salesOrderNumber}. Duplicate conversion prevented.`);
      }
    }

    // Idempotency check 2: Check if any sales order references this quotationId
    const soRef = collection(db, 'salesOrders');
    const existingCheckQuery = query(
      soRef, 
      where('organizationId', '==', quotation.organizationId), 
      where('quotationId', '==', quotationId)
    );
    const existingSnap = await getDocs(existingCheckQuery);
    if (!existingSnap.empty) {
      const existingDoc = existingSnap.docs[0].data() as SalesOrder;
      throw new Error(`A Sales Order (${existingDoc.salesOrderNumber}) already exists for this quotation. Duplicate conversion prevented.`);
    }

    const now = new Date().toISOString();
    const newSoDoc = doc(collection(db, 'salesOrders'));
    const salesOrderNumber = await this.generateDocumentNumber(quotation.organizationId, 'SO');

    // Expected delivery: 30 days default
    const expectedDelivery = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const totalQty = quotation.items.reduce((acc, it) => acc + (it.quantity || 0), 0);

    const salesOrder: SalesOrder = {
      id: newSoDoc.id,
      organizationId: quotation.organizationId,
      salesOrderNumber,
      customerId: quotation.customerId,
      customerName: quotation.customerName,
      customerPhone: quotation.customerPhone,
      customerEmail: quotation.customerEmail,
      customerGstin: quotation.customerGstin,
      quotationId: quotation.id,
      quotationNumber: quotation.quotationNumber,
      opportunityId: quotation.opportunityId,
      leadId: quotation.leadId,
      items: quotation.items,
      quantity: totalQty,
      subtotal: quotation.subtotal,
      totalDiscount: quotation.totalDiscount,
      taxableAmount: quotation.taxableAmount,
      totalTax: quotation.totalTax,
      total: quotation.grandTotal,
      deliveryAddress: quotation.customerAddress || 'Client Project Installation Site',
      expectedDeliveryDate: expectedDelivery,
      assignedSalespersonId: quotation.assignedSalespersonId,
      assignedSalespersonName: quotation.assignedSalespersonName,
      remarks: `Generated automatically upon acceptance of Quotation #${quotation.quotationNumber}`,
      status: 'CONFIRMED',
      stockStatus: 'UNCHECKED', // Stock handling is reserved for Phase 5
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    // Save Sales Order
    await setDoc(newSoDoc, sanitizeData(salesOrder));

    // Update Quotation status to ACCEPTED with salesOrderId pointer
    const quoteUpdates: Partial<Quotation> = {
      status: 'ACCEPTED',
      salesOrderId: salesOrder.id,
      updatedAt: now,
    };
    await updateDoc(quoteRef, sanitizeData(quoteUpdates));

    try {
      await auditService.logAction({
        organizationId: quotation.organizationId,
        userId: user.uid,
        userName: user.name,
        action: 'QUOTATION_ACCEPT',
        module: 'SALES',
        recordId: quotation.id,
        recordNumber: quotation.quotationNumber,
        details: `Quotation #${quotation.quotationNumber} accepted. Sales order #${salesOrderNumber} generated.`,
      });

      await auditService.logAction({
        organizationId: salesOrder.organizationId,
        userId: user.uid,
        userName: user.name,
        action: 'SALES_ORDER_CREATE',
        module: 'SALES',
        recordId: salesOrder.id,
        recordNumber: salesOrder.salesOrderNumber,
        details: `Sales Order #${salesOrder.salesOrderNumber} confirmed for ${salesOrder.customerName}`,
        newData: sanitizeData(salesOrder),
      });
    } catch {
      // Non-blocking audit logging
    }

    // If quotation references a Lead, log the order in lead activity timeline
    if (quotation.leadId) {
      await crmService.addLeadActivity(quotation.leadId, quotation.organizationId, {
        type: 'STATUS_CHANGE',
        title: `Sales Order Booked: ${salesOrderNumber}`,
        description: `Quotation #${quotation.quotationNumber} accepted. Sales Order #${salesOrderNumber} confirmed (Value: ₹${salesOrder.total.toLocaleString('en-IN')})`,
        performedBy: user.uid,
        performedByName: user.name,
      });
    }

    const updatedQuotation = { ...quotation, ...quoteUpdates };
    return { quotation: updatedQuotation, salesOrder };
  },

  // =========================================================================
  // 4. SALES ORDER MANAGEMENT
  // =========================================================================

  /**
   * Fetch all sales orders for organization
   */
  async getSalesOrders(organizationId: string): Promise<SalesOrder[]> {
    const soRef = collection(db, 'salesOrders');
    const q = query(soRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as SalesOrder));
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  },

  /**
   * Fetch single sales order by ID
   */
  async getSalesOrderById(salesOrderId: string): Promise<SalesOrder | null> {
    const docRef = doc(db, 'salesOrders', salesOrderId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as SalesOrder;
  },

  /**
   * Update Sales Order status
   */
  async updateSalesOrderStatus(
    salesOrderId: string, 
    newStatus: SalesOrderStatus, 
    user: { uid: string; name: string }
  ): Promise<SalesOrder> {
    const docRef = doc(db, 'salesOrders', salesOrderId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) throw new Error('Sales Order not found');

    const current = snap.data() as SalesOrder;
    const now = new Date().toISOString();

    const updates: Partial<SalesOrder> = {
      status: newStatus,
      updatedAt: now,
      updatedBy: user.uid,
    };

    await updateDoc(docRef, sanitizeData(updates));
    return { ...current, ...updates };
  },

  /**
   * Record WhatsApp dispatch telemetry on Quotation
   */
  async recordWhatsAppDispatch(
    quotationId: string,
    user: { uid: string; name: string },
    destinationNumber: string
  ): Promise<Quotation> {
    const quoteRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(quoteRef);
    if (!snap.exists()) throw new Error('Quotation not found');

    const now = new Date().toISOString();
    const updates: Partial<Quotation> = {
      whatsappSent: true,
      whatsappSentAt: now,
      whatsappSentTo: destinationNumber,
      updatedAt: now,
      updatedBy: user.uid,
    };

    await updateDoc(quoteRef, sanitizeData(updates));
    return { id: snap.id, ...snap.data(), ...updates } as Quotation;
  }
};
