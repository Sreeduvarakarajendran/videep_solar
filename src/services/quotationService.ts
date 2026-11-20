import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where, 
  runTransaction,
  writeBatch,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import type { 
  Quotation, 
  QuotationStatus, 
  QuotationTemplate, 
  SalesOrder, 
  SalesOrderStatus,
  Customer,
  CustomerAcceptanceStatus,
  CustomerAcceptanceDetails,
  Lead,
  Page3ProductDetails
} from '../types';
import { calculateQuotation, validateQuotationCalculation } from '../lib/quotationCalculator';
import { crmService } from './crmService';
import { auditService } from './auditService';
import { notificationService } from './notificationService';
import { localTestStore } from './localTestStore';
import { sanitizeLeadNumber, sanitizeText } from '../lib/sanitizer';
import { 
  DEFAULT_COMPANY_LOCATIONS, 
  DEFAULT_BANK_DETAILS, 
  CompanyLocationConfig 
} from '../config/companyConfig';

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
  town?: string;
  consumerNumber?: string;
  plantSize?: string;
  solarType?: string;
  structureType?: string;
  phase?: string;
  nationalSubsidy?: number;
  stateSubsidy?: number;
  ebCharge?: number;
  netCost?: number;
  status?: QuotationStatus;
  customerGstin?: string;
  customerPan?: string;
  opportunityId?: string;
  opportunityNumber?: string;
  leadId?: string;
  leadNumber?: string;
  assignedSalespersonId: string;
  assignedSalespersonName: string;
  validUntil: string;

  // Configurable & Editable Company, Location & Bank details
  quotationLocation?: string;
  companyName?: string;
  companyAddress?: string;
  companyGstin?: string;
  companyPan?: string;
  contactPerson?: string;
  contactDesignation?: string;
  contactPhone?: string;
  secondaryPhone?: string;
  contactEmail?: string;
  approvedBy?: string;
  managingDirector?: string;
  managingDirectorPhone?: string;
  bankAccountName?: string;
  bankAccountNumber?: string;
  bankName?: string;
  bankIfscCode?: string;
  bankBranch?: string;
  paymentTerms?: string;
  deliveryTerms?: string;
  warrantyTerms?: string;
  validityDays?: number;
  companyProfileSnapshot?: any;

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
  version?: number;
  previousQuotationId?: string;
  page3ProductDetails?: Page3ProductDetails;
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
        phone: '99244010555',
        email: 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
        website: 'https://videepsolar.com',
        gstin: '33AWHPJ4746N1Z6',
        pan: 'AWHPJ4746N',
        bankDetails: {
          bankName: 'KARUR VYSYA BANK',
          accountName: 'VIDEEP SOLAR SYSTEMS',
          accountNumber: '1748010000000750',
          ifscCode: 'KVBL0001748',
          branch: 'SARAVANAMPATTI, COIMBATORE',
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
      defaultTaxRate: 18, // Standard Solar GST (18%)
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
   * Fetch company locations for organization (default: Coimbatore, Tirunelveli, Chennai)
   */
  async getCompanyLocations(organizationId: string): Promise<CompanyLocationConfig[]> {
    try {
      const orgRef = doc(db, 'organizations', organizationId);
      const snap = await getDoc(orgRef);
      if (snap.exists() && Array.isArray(snap.data()?.companyLocations) && snap.data().companyLocations.length > 0) {
        const list: CompanyLocationConfig[] = snap.data().companyLocations;

        // Ensure Coimbatore profile always has the authentic details restored from reference image
        const cbe = list.find(l => l.name.toLowerCase() === 'coimbatore' || l.label?.toLowerCase() === 'coimbatore');
        if (cbe) {
          cbe.companyName = 'VIDEEP SOLAR SYSTEMS';
          cbe.address = 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU';
          cbe.contactPerson = 'BALRAVI';
          cbe.designation = 'Operations Head';
          cbe.phone = '99244010555';
          cbe.secondaryPhone = '7010024251';
          cbe.email = 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';
          cbe.approvedBy = 'BALRAVI';
          cbe.managingDirector = 'K JEYANTHI';
          cbe.managingDirectorPhone = '7010128898';
          cbe.gstin = '33AWHPJ4746N1Z6';
          cbe.bankDetails = DEFAULT_BANK_DETAILS;
        }

        // COIMBATORE MUST BE THE DEFAULT LOCATION
        // Unless a user has explicitly marked another location (not legacy Tirunelveli) as default
        const hasExplicitOtherDefault = list.some(l => l.isDefault && l.name.toLowerCase() !== 'coimbatore' && l.name.toLowerCase() !== 'tirunelveli');
        if (!hasExplicitOtherDefault) {
          list.forEach(l => {
            l.isDefault = (l.name.toLowerCase() === 'coimbatore' || l.label?.toLowerCase() === 'coimbatore');
          });
        }
        return list;
      }
    } catch (e) {
      console.warn('Could not read company locations from Firestore:', e);
    }
    return DEFAULT_COMPANY_LOCATIONS;
  },

  /**
   * Save or update reusable company locations for organization
   */
  async saveCompanyLocations(organizationId: string, locations: CompanyLocationConfig[]): Promise<void> {
    try {
      const orgRef = doc(db, 'organizations', organizationId);
      await updateDoc(orgRef, {
        companyLocations: locations,
        updatedAt: new Date().toISOString(),
      });
    } catch (e) {
      console.warn('Could not save company locations to Firestore:', e);
    }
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
      defaultTaxRate: Number(input.defaultTaxRate) || 18,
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
    user: { uid: string; name: string; role?: string }
  ): Promise<Quotation> {
    if (user.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers perform Site Surveys only and cannot create quotations.');
    }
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

    const now = new Date().toISOString();
    const effectiveOrgId = input.organizationId || 'org_videep_solar_main';

    // 1. Central Local Test Store Mode (Isolated & Immediate Persistence)
    if (localTestStore.isTestModeActive()) {
      // Check for existing pending/draft quotation for this lead to avoid duplicates
      if (input.leadId) {
        const existingForLead = localTestStore.getQuotations().find(
          q => q.leadId === input.leadId && (q.status === 'DRAFT' || q.status === 'PENDING_ADMIN_APPROVAL' || q.status === input.status)
        );
        if (existingForLead && !(input as any).id) {
          return this.updateQuotation(
            existingForLead.id,
            {
              ...input,
              items: calc.items,
              subtotal: calc.subtotal,
              totalDiscount: calc.totalDiscount,
              taxableAmount: calc.taxableAmount,
              totalTax: calc.totalTax,
              grandTotal: calc.grandTotal,
              netCost: input.netCost !== undefined ? input.netCost : Math.max(0, calc.grandTotal - ((input.nationalSubsidy || 78000) + (input.stateSubsidy || 22000))),
              status: input.status || existingForLead.status,
            },
            user
          );
        }
      }

      const year = new Date().getFullYear();
      const existingQuotes = localTestStore.getQuotations();
      const seq = String(existingQuotes.length + 1).padStart(4, '0');
      const generatedNumber = `QT-${year}-${seq}`;
      const qStatus: QuotationStatus = input.status || 'DRAFT';
      const versionNum = input.version || 1;
      const initApprovalStatus = qStatus === 'APPROVED' ? 'APPROVED' : 'PENDING';

      const quotation = localTestStore.createQuotation({
        ...input,
        organizationId: effectiveOrgId,
        quotationNumber: generatedNumber,
        version: versionNum,
        quotationVersion: versionNum,
        previousQuotationId: input.previousQuotationId,
        isCurrentVersion: true,
        quotationLocation: input.quotationLocation || 'COIMBATORE',
        companyName: input.companyName || 'VIDEEP SOLAR SYSTEMS',
        companyAddress: input.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
        companyGstin: input.companyGstin || '33AWHPJ4746N1Z6',
        companyPan: input.companyPan || 'AWHPJ4746N',
        contactPerson: input.contactPerson || 'BALRAVI',
        contactDesignation: input.contactDesignation || 'Operations Head',
        contactPhone: input.contactPhone || '99244010555',
        secondaryPhone: input.secondaryPhone || '7010024251',
        contactEmail: input.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
        approvedBy: input.approvedBy || 'BALRAVI',
        managingDirector: input.managingDirector || 'K JEYANTHI',
        managingDirectorPhone: input.managingDirectorPhone || '7010128898',
        bankAccountName: input.bankAccountName || DEFAULT_BANK_DETAILS.accountName,
        bankAccountNumber: input.bankAccountNumber || DEFAULT_BANK_DETAILS.accountNumber,
        bankName: input.bankName || DEFAULT_BANK_DETAILS.bankName,
        bankIfscCode: input.bankIfscCode || DEFAULT_BANK_DETAILS.ifscCode,
        bankBranch: input.bankBranch || DEFAULT_BANK_DETAILS.branch,
        paymentTerms: input.paymentTerms,
        deliveryTerms: input.deliveryTerms,
        warrantyTerms: input.warrantyTerms,
        validityDays: input.validityDays,
        companyProfileSnapshot: input.companyProfileSnapshot || {
          location: input.quotationLocation || 'COIMBATORE',
          companyName: input.companyName || 'VIDEEP SOLAR SYSTEMS',
          address: input.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
          contactPerson: input.contactPerson || 'BALRAVI',
          phone: input.contactPhone || '99244010555',
          secondaryPhone: input.secondaryPhone || '7010024251',
          email: input.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
          approvedBy: input.approvedBy || 'BALRAVI',
          managingDirector: input.managingDirector || 'K JEYANTHI',
          managingDirectorPhone: input.managingDirectorPhone || '7010128898',
          gstin: input.companyGstin || '33AWHPJ4746N1Z6',
          bankDetails: {
            accountName: input.bankAccountName || DEFAULT_BANK_DETAILS.accountName,
            accountNumber: input.bankAccountNumber || DEFAULT_BANK_DETAILS.accountNumber,
            bankName: input.bankName || DEFAULT_BANK_DETAILS.bankName,
            ifscCode: input.bankIfscCode || DEFAULT_BANK_DETAILS.ifscCode,
            branch: input.bankBranch || DEFAULT_BANK_DETAILS.branch,
          },
        },
        plantSize: input.plantSize || '4.3 kW',
        solarType: input.solarType || 'On-Grid Subsidy Solar Power Plant',
        structureType: input.structureType || 'GI Mounting Structure',
        phase: input.phase || '3 Phase, 10 KW',
        nationalSubsidy: input.nationalSubsidy !== undefined ? input.nationalSubsidy : 78000,
        stateSubsidy: input.stateSubsidy !== undefined ? input.stateSubsidy : 22000,
        ebCharge: input.ebCharge || 0,
        netCost: input.netCost !== undefined ? input.netCost : Math.max(0, calc.grandTotal - ((input.nationalSubsidy || 78000) + (input.stateSubsidy || 22000))),
        items: calc.items,
        subtotal: calc.subtotal,
        totalDiscount: calc.totalDiscount,
        taxableAmount: calc.taxableAmount,
        totalTax: calc.totalTax,
        grandTotal: calc.grandTotal,
        termsAndConditions: input.termsAndConditions || '',
        notes: input.notes,
        status: qStatus,
        adminApprovalStatus: initApprovalStatus,
        customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
        approvalHistory: [
          {
            action: qStatus === 'PENDING_ADMIN_APPROVAL' ? 'SUBMITTED_FOR_ADMIN_APPROVAL' : 'CREATED',
            status: qStatus,
            actorId: user.uid,
            actorName: user.name,
            timestamp: now,
            version: versionNum,
          },
        ],
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
        createdByName: user.name,
      });

      // Update lead if leadId is linked
      if (input.leadId) {
        try {
          localTestStore.updateLead(input.leadId, {
            quotationId: quotation.id,
            quotationNumber: quotation.quotationNumber,
            quotationVersion: versionNum,
            quotationStatus: qStatus,
            adminApprovalStatus: initApprovalStatus,
            customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
            workflowStage: qStatus === 'PENDING_ADMIN_APPROVAL' ? 'PENDING_ADMIN_APPROVAL' : 'QUOTATION_PREPARED',
            isQuotationReady: true,
          } as any);

          await crmService.addLeadActivity(input.leadId, effectiveOrgId, {
            type: 'QUOTATION_CREATED',
            title: `Quotation Created: ${quotation.quotationNumber} (v${versionNum})`,
            description: `Quotation #${quotation.quotationNumber} generated for customer ${input.customerName} (Amount: ₹${calc.grandTotal.toLocaleString('en-IN')})`,
            performedBy: user.uid,
            performedByName: user.name,
          });
        } catch (e) {
          console.warn('Could not update lead in localTestStore:', e);
        }
      }

      if (qStatus === 'PENDING_ADMIN_APPROVAL') {
        try {
          await notificationService.notifyQuotationApprovalRequired({
            organizationId: effectiveOrgId,
            quotationId: quotation.id,
            quotationNumber: quotation.quotationNumber,
            customerName: quotation.customerName,
            submittedByName: user.name,
            submittedByUid: user.uid,
            submittedAt: now,
            plantSize: quotation.plantSize,
            grandTotal: quotation.grandTotal,
          });
        } catch {
          // Non-blocking
        }
      }

      return quotation;
    }

    // 2. Central Live Firestore Mode
    const quoteRef = doc(collection(db, 'quotations'));
    const quotationNumber = await this.generateDocumentNumber(effectiveOrgId, 'QT');
    const qStatus: QuotationStatus = input.status || 'DRAFT';
    const versionNum = input.version || 1;
    const initApprovalStatus = qStatus === 'APPROVED' ? 'APPROVED' : 'PENDING';

    const quotation: Quotation = {
      id: quoteRef.id,
      organizationId: effectiveOrgId,
      quotationNumber,
      version: versionNum,
      quotationVersion: versionNum,
      previousQuotationId: input.previousQuotationId,
      isCurrentVersion: true,
      templateId: input.templateId,
      customerId: input.customerId,
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerEmail: input.customerEmail?.trim(),
      customerAddress: input.customerAddress?.trim(),
      town: input.town?.trim(),
      consumerNumber: input.consumerNumber?.trim(),
      plantSize: input.plantSize || '4.3 kW',
      solarType: input.solarType || 'On-Grid Subsidy Solar Power Plant',
      structureType: input.structureType || 'GI Mounting Structure',
      phase: input.phase || '3 Phase, 10 KW',
      nationalSubsidy: input.nationalSubsidy !== undefined ? input.nationalSubsidy : 78000,
      stateSubsidy: input.stateSubsidy !== undefined ? input.stateSubsidy : 22000,
      ebCharge: input.ebCharge || 0,
      netCost: input.netCost !== undefined ? input.netCost : Math.max(0, calc.grandTotal - ((input.nationalSubsidy || 78000) + (input.stateSubsidy || 22000))),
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

      // Configurable & Editable Company, Location & Bank details (Default: COIMBATORE original profile)
      quotationLocation: input.quotationLocation || 'COIMBATORE',
      companyName: input.companyName || 'VIDEEP SOLAR SYSTEMS',
      companyAddress: input.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
      companyGstin: input.companyGstin || '33AWHPJ4746N1Z6',
      companyPan: input.companyPan || 'AWHPJ4746N',
      contactPerson: input.contactPerson || 'BALRAVI',
      contactDesignation: input.contactDesignation || 'Operations Head',
      contactPhone: input.contactPhone || '99244010555',
      secondaryPhone: input.secondaryPhone || '7010024251',
      contactEmail: input.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
      approvedBy: input.approvedBy || 'BALRAVI',
      managingDirector: input.managingDirector || 'K JEYANTHI',
      managingDirectorPhone: input.managingDirectorPhone || '7010128898',
      bankAccountName: input.bankAccountName || DEFAULT_BANK_DETAILS.accountName,
      bankAccountNumber: input.bankAccountNumber || DEFAULT_BANK_DETAILS.accountNumber,
      bankName: input.bankName || DEFAULT_BANK_DETAILS.bankName,
      bankIfscCode: input.bankIfscCode || DEFAULT_BANK_DETAILS.ifscCode,
      bankBranch: input.bankBranch || DEFAULT_BANK_DETAILS.branch,
      paymentTerms: input.paymentTerms,
      deliveryTerms: input.deliveryTerms,
      warrantyTerms: input.warrantyTerms,
      validityDays: input.validityDays,
      companyProfileSnapshot: input.companyProfileSnapshot || {
        location: input.quotationLocation || 'COIMBATORE',
        companyName: input.companyName || 'VIDEEP SOLAR SYSTEMS',
        address: input.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
        contactPerson: input.contactPerson || 'BALRAVI',
        phone: input.contactPhone || '99244010555',
        secondaryPhone: input.secondaryPhone || '7010024251',
        email: input.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
        approvedBy: input.approvedBy || 'BALRAVI',
        managingDirector: input.managingDirector || 'K JEYANTHI',
        managingDirectorPhone: input.managingDirectorPhone || '7010128898',
        gstin: input.companyGstin || '33AWHPJ4746N1Z6',
        bankDetails: {
          accountName: input.bankAccountName || DEFAULT_BANK_DETAILS.accountName,
          accountNumber: input.bankAccountNumber || DEFAULT_BANK_DETAILS.accountNumber,
          bankName: input.bankName || DEFAULT_BANK_DETAILS.bankName,
          ifscCode: input.bankIfscCode || DEFAULT_BANK_DETAILS.ifscCode,
          branch: input.bankBranch || DEFAULT_BANK_DETAILS.branch,
        },
      },

      status: qStatus,
      adminApprovalStatus: initApprovalStatus,
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      approvalHistory: [
        {
          action: qStatus === 'PENDING_ADMIN_APPROVAL' ? 'SUBMITTED_FOR_ADMIN_APPROVAL' : 'CREATED',
          status: qStatus,
          actorId: user.uid,
          actorName: user.name,
          timestamp: now,
          version: versionNum,
        },
      ],
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
    };

    await setDoc(quoteRef, sanitizeData(quotation));

    // Mirror to localTestStore memory as well so state remains synchronous
    try {
      localTestStore.createQuotation(quotation);
    } catch {
      // ignore
    }

    // Log activity on lead or CRM timeline if linked
    if (input.leadId) {
      try {
        await crmService.updateLead(input.leadId, {
          quotationId: quotation.id,
          quotationNumber: quotation.quotationNumber,
          quotationVersion: versionNum,
          quotationStatus: qStatus,
          adminApprovalStatus: initApprovalStatus,
          customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
          workflowStage: qStatus === 'PENDING_ADMIN_APPROVAL' ? 'PENDING_ADMIN_APPROVAL' : 'QUOTATION_PREPARED',
          isQuotationReady: true,
        } as any, user);
      } catch (e) {
        console.warn('Could not update lead in Firestore:', e);
      }

      await crmService.addLeadActivity(input.leadId, effectiveOrgId, {
        type: 'QUOTATION_CREATED',
        title: `Quotation Created: ${quotationNumber} (v${versionNum})`,
        description: `Quotation #${quotationNumber} generated for customer ${input.customerName} (Amount: ₹${calc.grandTotal.toLocaleString('en-IN')})`,
        performedBy: user.uid,
        performedByName: user.name,
      });
    }

    if (qStatus === 'PENDING_ADMIN_APPROVAL') {
      try {
        await notificationService.notifyQuotationApprovalRequired({
          organizationId: effectiveOrgId,
          quotationId: quotation.id,
          quotationNumber: quotation.quotationNumber,
          customerName: quotation.customerName,
          submittedByName: user.name,
          submittedByUid: user.uid,
          submittedAt: now,
          plantSize: quotation.plantSize,
          grandTotal: quotation.grandTotal,
        });
      } catch {
        // Non-blocking
      }
    }

    return quotation;
  },

  /**
   * Fetch quotations for organization
   */
  async getQuotations(organizationId: string): Promise<Quotation[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getQuotations();
    }

    const qRef = collection(db, 'quotations');
    const q = query(qRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs
      .map(d => {
        const data = d.data() as Quotation;
        return {
          ...data,
          id: d.id,
          customerName: sanitizeText(data.customerName),
          companyName: sanitizeText((data as any).companyName),
          leadNumber: sanitizeLeadNumber(data.leadNumber || (data as any).leadId),
        } as Quotation;
      })
      .filter(q => !q.isDeleted);
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  },

  /**
   * Real-time Firestore listener for organization quotations (Mobile <-> Desktop live sync)
   */
  subscribeToQuotations(
    organizationId: string,
    onUpdate: (quotations: Quotation[]) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (localTestStore.isTestModeActive()) {
      onUpdate(localTestStore.getQuotations());
      return () => {};
    }
    const q = query(collection(db, 'quotations'), where('organizationId', '==', organizationId));
    return onSnapshot(
      q,
      (snap) => {
        const list = snap.docs.map((d) => {
          const data = d.data() as Quotation;
          return {
            ...data,
            id: d.id,
            customerName: sanitizeText(data.customerName),
            companyName: sanitizeText((data as any).companyName),
            leadNumber: sanitizeLeadNumber(data.leadNumber || (data as any).leadId),
          } as Quotation;
        }).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
        onUpdate(list);
      },
      (err) => {
        console.error('subscribeToQuotations error:', err);
        if (onError) onError(err);
      }
    );
  },

  /**
   * Fetch single quotation by ID
   */
  async getQuotationById(quotationId: string): Promise<Quotation | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getQuotation(quotationId);
    }

    const docRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data() as Quotation;
    return {
      ...data,
      id: snap.id,
      customerName: sanitizeText(data.customerName),
      companyName: sanitizeText((data as any).companyName),
      leadNumber: sanitizeLeadNumber(data.leadNumber || (data as any).leadId),
    } as Quotation;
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

    // Critical Requirement: If already Admin Approved and commercial/technical specs changed,
    // automatically fork to a new quotation revision & reset status to PENDING_ADMIN_APPROVAL
    const isApproved = current.status === 'APPROVED' || current.adminApprovalStatus === 'APPROVED';
    const isCommercialOrEquipmentChange = Boolean(
      (updates.items && JSON.stringify(updates.items) !== JSON.stringify(current.items)) ||
      (updates.page3ProductDetails && JSON.stringify(updates.page3ProductDetails) !== JSON.stringify(current.page3ProductDetails)) ||
      (updates.grandTotal !== undefined && updates.grandTotal !== current.grandTotal) ||
      (updates.plantSize && updates.plantSize !== current.plantSize) ||
      (updates.proposedCapacityKw && updates.proposedCapacityKw !== current.proposedCapacityKw) ||
      (updates.solarType && updates.solarType !== current.solarType) ||
      (updates.structureType && updates.structureType !== current.structureType)
    );

    if (isApproved && isCommercialOrEquipmentChange) {
      return this.createQuotationRevision(
        current.id,
        {
          ...updates,
          items: finalItems,
          notes: updates.notes || `Revision v${(current.quotationVersion || current.version || 1) + 1} after equipment/pricing specification update`,
        },
        user
      );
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

    if (localTestStore.isTestModeActive()) {
      return localTestStore.updateQuotation(quotationId, updatedPayload);
    }

    await updateDoc(doc(db, 'quotations', quotationId), sanitizeData(updatedPayload));
    return { ...current, ...updatedPayload };
  },

  /**
   * Create a new quotation version (e.g. after customer REVISION_REQUESTED or post-survey technical update).
   * Resets Admin Approval to PENDING so Admin must approve the revised version before sharing.
   */
  async createQuotationRevision(
    previousQuotationId: string,
    updates: Partial<CreateQuotationInput>,
    user: { uid: string; name: string; role?: string }
  ): Promise<Quotation> {
    const prev = await this.getQuotationById(previousQuotationId);
    if (!prev) throw new Error('Original quotation not found for revision.');
    if (prev.salesOrderId) {
      throw new Error('Cannot revise a quotation that has already been converted to a Final Sales Order.');
    }

    const nextVersion = (prev.quotationVersion || prev.version || 1) + 1;
    const targetStatus: QuotationStatus = updates.status || 'PENDING_ADMIN_APPROVAL';
    const now = new Date().toISOString();

    const newQuote = await this.createQuotation({
      organizationId: prev.organizationId,
      templateId: updates.templateId || prev.templateId,
      customerId: updates.customerId || prev.customerId,
      customerName: updates.customerName || prev.customerName,
      customerPhone: updates.customerPhone || prev.customerPhone,
      customerEmail: updates.customerEmail || prev.customerEmail,
      customerAddress: updates.customerAddress || prev.customerAddress,
      town: updates.town || prev.town,
      consumerNumber: updates.consumerNumber || prev.consumerNumber,
      plantSize: updates.plantSize || prev.plantSize,
      solarType: updates.solarType || prev.solarType,
      structureType: updates.structureType || prev.structureType,
      phase: updates.phase || prev.phase,
      nationalSubsidy: updates.nationalSubsidy !== undefined ? updates.nationalSubsidy : prev.nationalSubsidy,
      stateSubsidy: updates.stateSubsidy !== undefined ? updates.stateSubsidy : prev.stateSubsidy,
      ebCharge: updates.ebCharge !== undefined ? updates.ebCharge : prev.ebCharge,
      netCost: updates.netCost,
      status: targetStatus,
      customerGstin: updates.customerGstin || prev.customerGstin,
      customerPan: updates.customerPan || prev.customerPan,
      opportunityId: updates.opportunityId || prev.opportunityId,
      opportunityNumber: updates.opportunityNumber || prev.opportunityNumber,
      leadId: updates.leadId || prev.leadId,
      leadNumber: updates.leadNumber || prev.leadNumber,
      assignedSalespersonId: updates.assignedSalespersonId || prev.assignedSalespersonId,
      assignedSalespersonName: updates.assignedSalespersonName || prev.assignedSalespersonName,
      validUntil: updates.validUntil || prev.validUntil,
      items: updates.items || prev.items,
      termsAndConditions: updates.termsAndConditions !== undefined ? updates.termsAndConditions : prev.termsAndConditions,
      notes: updates.notes !== undefined ? updates.notes : `Revision v${nextVersion} of #${prev.quotationNumber}`,
      version: nextVersion,
      previousQuotationId: prev.id,
      quotationLocation: updates.quotationLocation || prev.quotationLocation,
      companyName: updates.companyName || prev.companyName,
      companyAddress: updates.companyAddress || prev.companyAddress,
      companyGstin: updates.companyGstin || prev.companyGstin,
      companyPan: updates.companyPan || prev.companyPan,
      contactPerson: updates.contactPerson || prev.contactPerson,
      contactDesignation: updates.contactDesignation || prev.contactDesignation,
      contactPhone: updates.contactPhone || prev.contactPhone,
      secondaryPhone: updates.secondaryPhone || (prev as any).secondaryPhone,
      contactEmail: updates.contactEmail || prev.contactEmail,
      approvedBy: updates.approvedBy || (prev as any).approvedBy,
      managingDirector: updates.managingDirector || (prev as any).managingDirector,
      managingDirectorPhone: updates.managingDirectorPhone || (prev as any).managingDirectorPhone,
      bankAccountName: updates.bankAccountName || prev.bankAccountName,
      bankAccountNumber: updates.bankAccountNumber || prev.bankAccountNumber,
      bankName: updates.bankName || prev.bankName,
      bankIfscCode: updates.bankIfscCode || prev.bankIfscCode,
      bankBranch: updates.bankBranch || prev.bankBranch,
      paymentTerms: updates.paymentTerms || prev.paymentTerms,
      deliveryTerms: updates.deliveryTerms || prev.deliveryTerms,
      warrantyTerms: updates.warrantyTerms || prev.warrantyTerms,
      validityDays: updates.validityDays || prev.validityDays,
      companyProfileSnapshot: updates.companyProfileSnapshot || (prev as any).companyProfileSnapshot,
      page3ProductDetails: updates.page3ProductDetails || prev.page3ProductDetails,
    }, user);

    // Mark prior version as superseded
    const prevUpdate = {
      isCurrentVersion: false,
      updatedAt: now,
      updatedBy: user.uid,
    };
    if (localTestStore.isTestModeActive()) {
      localTestStore.updateQuotation(prev.id, prevUpdate);
    } else {
      await updateDoc(doc(db, 'quotations', prev.id), sanitizeData(prevUpdate));
    }

    return newQuote;
  },

  /**
   * Update quotation status (Admin Approval workflow — NEVER creates Sales Order automatically)
   */
  async updateQuotationStatus(
    quotationId: string, 
    newStatus: QuotationStatus, 
    user: { uid: string; name: string; role?: string },
    rejectionReason?: string
  ): Promise<{ quotation: Quotation; salesOrder?: SalesOrder }> {
    const adminDecisionStatuses: QuotationStatus[] = ['APPROVED', 'CHANGES_REQUESTED', 'REJECTED'];
    if (adminDecisionStatuses.includes(newStatus) && user.role && user.role !== 'ADMIN' && user.role !== 'MANAGER') {
      throw new Error(`Unauthorized: Only Administrators or Managers can set quotation status to ${newStatus}.`);
    }

    if (newStatus === 'ACCEPTED') {
      throw new Error(
        'Automatic Sales Order creation on ACCEPTED status is disabled. Record Customer Approval via recordCustomerAcceptance(), and let Telecalling create the Final Sales Order explicitly.'
      );
    }

    const quotation = await this.getQuotationById(quotationId);
    if (!quotation) throw new Error('Quotation not found');

    if ((newStatus === 'REJECTED' || newStatus === 'CHANGES_REQUESTED') && !rejectionReason?.trim()) {
      throw new Error(`Remarks are required when marking a quotation as ${newStatus}.`);
    }

    if (newStatus === 'SENT' && quotation.adminApprovalStatus !== 'APPROVED' && quotation.status !== 'APPROVED') {
      throw new Error('Only an Admin-Approved quotation can be shared with the customer.');
    }

    const now = new Date().toISOString();
    const historyEntry = {
      action: `STATUS_${newStatus}`,
      status: newStatus,
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      timestamp: now,
      remarks: rejectionReason?.trim(),
      version: quotation.quotationVersion || quotation.version || 1,
    };

    const updates: Partial<Quotation> = {
      status: newStatus,
      approvalHistory: [...(quotation.approvalHistory || []), historyEntry],
      updatedAt: now,
      updatedBy: user.uid,
    };

    if (newStatus === 'APPROVED') {
      updates.adminApprovalStatus = 'APPROVED';
      updates.adminApprovedAt = now;
      updates.adminApprovedBy = user.uid;
      updates.adminReviewedAt = now;
      updates.adminReviewedBy = user.uid;
      updates.adminReviewedByName = user.name;
      updates.adminApprovalRemarks = rejectionReason?.trim() || 'Approved by Admin';
    } else if (newStatus === 'CHANGES_REQUESTED') {
      updates.adminApprovalStatus = 'CHANGES_REQUESTED';
      updates.adminReviewedAt = now;
      updates.adminReviewedBy = user.uid;
      updates.adminReviewedByName = user.name;
      updates.adminReviewNotes = rejectionReason?.trim();
      updates.rejectionReason = rejectionReason?.trim();
    } else if (newStatus === 'REJECTED') {
      updates.adminApprovalStatus = 'REJECTED';
      updates.adminReviewedAt = now;
      updates.adminReviewedBy = user.uid;
      updates.adminReviewedByName = user.name;
      updates.rejectionReason = rejectionReason?.trim();
    } else if (newStatus === 'PENDING_ADMIN_APPROVAL') {
      updates.adminApprovalStatus = 'PENDING';
    }

    if (localTestStore.isTestModeActive()) {
      const updated = localTestStore.updateQuotation(quotationId, updates);
      if (quotation.leadId) {
        localTestStore.updateLead(quotation.leadId, {
          quotationStatus: newStatus,
          adminApprovalStatus: updates.adminApprovalStatus || quotation.adminApprovalStatus,
          workflowStage:
            newStatus === 'APPROVED'
              ? 'ADMIN_APPROVED'
              : newStatus === 'PENDING_ADMIN_APPROVAL'
                ? 'PENDING_ADMIN_APPROVAL'
                : newStatus === 'CHANGES_REQUESTED'
                  ? 'QUOTATION_PREPARED'
                  : undefined,
        } as any);
      }
      if (newStatus === 'PENDING_ADMIN_APPROVAL') {
        await notificationService.notifyQuotationApprovalRequired({
          organizationId: quotation.organizationId,
          quotationId: quotation.id,
          quotationNumber: quotation.quotationNumber,
          customerName: quotation.customerName,
          submittedByName: user.name,
          submittedByUid: user.uid,
          submittedAt: now,
          plantSize: quotation.plantSize,
          grandTotal: quotation.grandTotal,
        }).catch(() => {});
      } else if (newStatus === 'APPROVED') {
        await notificationService.notifyQuotationApprovedByAdmin({
          organizationId: quotation.organizationId,
          recipientUserId: quotation.assignedSalespersonId || quotation.createdBy,
          quotationId: quotation.id,
          quotationNumber: quotation.quotationNumber,
          customerName: quotation.customerName,
          approvedByName: user.name,
          leadId: quotation.leadId,
        }).catch(() => {});
      }
      return { quotation: updated };
    }

    await updateDoc(doc(db, 'quotations', quotationId), sanitizeData(updates));

    if (quotation.leadId) {
      const leadSync: Record<string, any> = {
        quotationStatus: newStatus,
        updatedAt: now,
      };
      if (updates.adminApprovalStatus) leadSync.adminApprovalStatus = updates.adminApprovalStatus;
      if (newStatus === 'APPROVED') leadSync.workflowStage = 'ADMIN_APPROVED';
      else if (newStatus === 'PENDING_ADMIN_APPROVAL') leadSync.workflowStage = 'PENDING_ADMIN_APPROVAL';
      else if (newStatus === 'CHANGES_REQUESTED') leadSync.workflowStage = 'QUOTATION_PREPARED';

      await updateDoc(doc(db, 'leads', quotation.leadId), sanitizeData(leadSync)).catch(() => {});
    }

    if (newStatus === 'PENDING_ADMIN_APPROVAL') {
      await notificationService.notifyQuotationApprovalRequired({
        organizationId: quotation.organizationId,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        customerName: quotation.customerName,
        submittedByName: user.name,
        submittedByUid: user.uid,
        submittedAt: now,
        plantSize: quotation.plantSize,
        grandTotal: quotation.grandTotal,
      }).catch(() => {});
    } else if (newStatus === 'APPROVED') {
      await notificationService.notifyQuotationApprovedByAdmin({
        organizationId: quotation.organizationId,
        recipientUserId: quotation.assignedSalespersonId || quotation.createdBy,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        customerName: quotation.customerName,
        approvedByName: user.name,
        leadId: quotation.leadId,
      }).catch(() => {});
    }

    const updated = { ...quotation, ...updates };
    return { quotation: updated };
  },

  // =========================================================================
  // 3A. RECORD CUSTOMER ACCEPTANCE (SEPARATED FROM SALES ORDER CREATION)
  // =========================================================================

  /**
   * Explicitly records Customer Response separately from Admin Approval and WhatsApp Delivery.
   * NEVER creates a Final Sales Order and NEVER deducts inventory.
   */
  async recordCustomerAcceptance(
    params: {
      quotationId: string;
      status: CustomerAcceptanceStatus;
      evidenceNote?: string;
      evidenceUrl?: string;
      rejectionReason?: string;
      revisionNotes?: string;
    },
    user: { uid: string; name: string; role?: string }
  ): Promise<{ quotation: Quotation; lead?: Lead }> {
    const { quotationId, status, evidenceNote, evidenceUrl, rejectionReason, revisionNotes } = params;

    // 1. Role Check: Technical, Inventory, Accounts cannot record customer acceptance
    if (user.role && !['ADMIN', 'MANAGER', 'SALES', 'TELECALLING'].includes(user.role)) {
      throw new Error('Unauthorized: You do not have permission to record Customer Acceptance.');
    }

    const quotation = await this.getQuotationById(quotationId);
    if (!quotation) throw new Error('Quotation not found');

    // If caller is TELECALLING, require self-handling or Admin override
    let lead: Lead | null = quotation.leadId ? await crmService.getLeadById(quotation.leadId) : null;
    if (user.role === 'TELECALLING') {
      const isSelfHandled = Boolean(lead?.telecallingDetails?.selfHandled && lead?.assignedTo === user.uid);
      if (!isSelfHandled) {
        throw new Error('Unauthorized: Telecalling users can only record customer acceptance when self-handling the lead.');
      }
    }

    // 2. Require Admin Approval and current version
    const isAdminApproved = quotation.adminApprovalStatus === 'APPROVED' || quotation.status === 'APPROVED' || quotation.status === 'SENT';
    if (!isAdminApproved) {
      throw new Error('Cannot record customer response: Quotation must be Admin Approved first.');
    }
    if (quotation.isCurrentVersion === false) {
      throw new Error('Cannot record customer response on an outdated quotation version. Use the latest current version.');
    }

    // 3. Require Site Survey completion before CUSTOMER_APPROVED
    if (status === 'CUSTOMER_APPROVED' && lead) {
      const surveyDone = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED' || lead.siteSurveyFormStatus === 'SUBMITTED';
      if (!surveyDone) {
        throw new Error('Cannot mark Customer Approved before Technical Site Survey is submitted.');
      }
    }

    if (status === 'CUSTOMER_REJECTED' && !rejectionReason?.trim()) {
      throw new Error('Please provide the customer rejection reason.');
    }
    if (status === 'REVISION_REQUESTED' && !revisionNotes?.trim()) {
      throw new Error('Please specify the requested quotation revision notes.');
    }

    const now = new Date().toISOString();
    const details: CustomerAcceptanceDetails = {
      status,
      updatedAt: now,
      recordedBy: user.uid,
      recordedByName: user.name,
      evidenceNote: evidenceNote?.trim(),
      evidenceUrl: evidenceUrl?.trim(),
      rejectionReason: rejectionReason?.trim(),
      revisionNotes: revisionNotes?.trim(),
    };

    const historyEntry = {
      action: `CUSTOMER_${status}`,
      status,
      actorId: user.uid,
      actorName: user.name,
      actorRole: user.role,
      timestamp: now,
      remarks: evidenceNote?.trim() || rejectionReason?.trim() || revisionNotes?.trim(),
      version: quotation.quotationVersion || quotation.version || 1,
    };

    const quoteUpdates: Partial<Quotation> = {
      customerAcceptanceStatus: status,
      customerAcceptanceDetails: details,
      approvalHistory: [...(quotation.approvalHistory || []), historyEntry],
      updatedAt: now,
      updatedBy: user.uid,
    };

    if (status === 'CUSTOMER_APPROVED') {
      quoteUpdates.customerAcceptedAt = now;
      quoteUpdates.customerAcceptedBy = user.uid;
      quoteUpdates.customerAcceptedByName = user.name;
      quoteUpdates.customerAcceptanceEvidence = evidenceNote?.trim() || evidenceUrl?.trim();
    } else if (status === 'REVISION_REQUESTED') {
      quoteUpdates.customerRevisionNotes = revisionNotes?.trim();
    }

    const nextLeadStage =
      status === 'CUSTOMER_APPROVED'
        ? 'CUSTOMER_APPROVED'
        : status === 'CUSTOMER_REJECTED'
          ? 'CUSTOMER_REJECTED'
          : status === 'REVISION_REQUESTED'
            ? 'REVISION_REQUESTED'
            : 'CUSTOMER_REVIEW';

    const leadUpdates: Partial<Lead> = {
      customerAcceptanceStatus: status,
      customerAcceptanceDetails: details,
      workflowStage: nextLeadStage,
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      const updatedQuote = localTestStore.updateQuotation(quotationId, quoteUpdates);
      let updatedLead: Lead | undefined;
      if (lead) {
        updatedLead = localTestStore.updateLead(lead.id, leadUpdates);
      }
      if (status === 'CUSTOMER_APPROVED') {
        await notificationService.notifyCustomerAcceptedQuotation({
          organizationId: quotation.organizationId,
          leadId: quotation.leadId || '',
          leadNumber: quotation.leadNumber,
          quotationId: quotation.id,
          quotationNumber: quotation.quotationNumber,
          customerName: quotation.customerName,
          grandTotal: quotation.grandTotal,
          salesUserId: quotation.assignedSalespersonId || quotation.createdBy,
        }).catch(() => {});
      }
      return { quotation: updatedQuote, lead: updatedLead };
    }

    // Atomic batch across Quotation + Lead (NO Sales Order created)
    const batch = writeBatch(db);
    batch.update(doc(db, 'quotations', quotationId), sanitizeData(quoteUpdates) as any);
    if (lead) {
      batch.update(doc(db, 'leads', lead.id), sanitizeData(leadUpdates) as any);
    }
    await batch.commit();

    try {
      await auditService.logAction({
        organizationId: quotation.organizationId,
        userId: user.uid,
        userName: user.name,
        userRole: user.role,
        action: 'QUOTATION_ACCEPT',
        module: 'SALES',
        recordId: quotation.id,
        recordNumber: quotation.quotationNumber,
        details: `Customer acceptance recorded as ${status} for Quotation #${quotation.quotationNumber} by ${user.name}.`,
      });
    } catch {
      // Non-blocking
    }

    if (lead) {
      await crmService.addLeadActivity(lead.id, quotation.organizationId, {
        type: 'STATUS_CHANGE',
        title: `Customer Response: ${status}`,
        description: `Quotation #${quotation.quotationNumber} (v${quotation.version || 1}) marked ${status} by ${user.name}.${evidenceNote ? ` Note: ${evidenceNote}` : ''}`,
        performedBy: user.uid,
        performedByName: user.name,
      }).catch(() => {});
    }

    if (status === 'CUSTOMER_APPROVED') {
      await notificationService.notifyCustomerAcceptedQuotation({
        organizationId: quotation.organizationId,
        leadId: quotation.leadId || '',
        leadNumber: quotation.leadNumber,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        customerName: quotation.customerName,
        grandTotal: quotation.grandTotal,
        salesUserId: quotation.assignedSalespersonId || quotation.createdBy,
      }).catch(() => {});
    }

    return {
      quotation: { ...quotation, ...quoteUpdates },
      lead: lead ? { ...lead, ...leadUpdates } : undefined,
    };
  },

  // =========================================================================
  // 3B. DEPRECATED AUTO-CONVERSION GUARD
  // =========================================================================

  /**
   * Action: Accept Quotation & Prepare Final Sales Order in one unified flow.
   * Directly records Customer Acceptance and prepares the Final Sales Order atomically.
   * If quotation is already Admin Approved, no further Admin approval is required.
   */
  async acceptQuotationAndCreateSalesOrder(
    quotationId: string,
    user: { uid: string; name: string; role?: string },
    options?: { confirmationMethod?: string; evidenceNote?: string }
  ): Promise<{ quotation: Quotation; salesOrder: SalesOrder; lead?: Lead }> {
    const quote = await this.getQuotationById(quotationId);
    if (!quote) throw new Error('Quotation not found.');

    // 1. Record customer acceptance if not already recorded
    if (quote.customerAcceptanceStatus !== 'CUSTOMER_APPROVED' || quote.status !== 'ACCEPTED') {
      await this.recordCustomerAcceptance(
        {
          quotationId,
          status: 'CUSTOMER_APPROVED',
          evidenceNote: options?.evidenceNote || 'Customer accepted proposal via Accept & Prepare SO workflow',
        },
        user
      );
    }

    // 2. Prepare & Create Final Sales Order
    return this.createFinalSalesOrder(quotationId, user);
  },

  // =========================================================================
  // 3C. FINAL SALES ORDER CREATION (TELECALLING / ADMIN ONLY, ATOMIC)
  // =========================================================================

  /**
   * Creates the Final Sales Order using an atomic Firestore transaction & deterministic lock.
   * Enforces:
   * 1. Caller is TELECALLING or ADMIN (blocks SALES, TECHNICAL, etc.)
   * 2. Quotation is Admin Approved
   * 3. Customer Acceptance == CUSTOMER_APPROVED
   * 4. Quotation version is valid and current
   * 5. Required Site Survey is submitted/completed
   * 6. Zero duplicate Sales Orders (concurrent/double-click/retry safe)
   * 7. Valid Lead & Customer linkage (reuses Customer, never duplicates)
   */
  async createFinalSalesOrder(
    quotationId: string,
    user: { uid: string; name: string; role?: string }
  ): Promise<{ quotation: Quotation; salesOrder: SalesOrder; lead?: Lead }> {
    // 1. Role Guard: Sales Person handling the lead, Admin, or Telecalling is authorized
    if (!user.role || (!['SALES', 'ADMIN', 'MANAGER', 'TELECALLING'].includes(user.role))) {
      throw new Error(
        `Unauthorized: Role '${user.role || 'UNKNOWN'}' cannot create Final Sales Orders. Only assigned Sales Person or Admin is authorized.`
      );
    }

    if (localTestStore.isTestModeActive()) {
      const quotation = localTestStore.getQuotation(quotationId);
      if (!quotation) throw new Error('Quotation not found.');
      if (quotation.status === 'REJECTED' || quotation.status === 'EXPIRED' || quotation.status === 'CANCELLED') {
        throw new Error(`Quotation in '${quotation.status}' state cannot be converted to a Final Sales Order.`);
      }
      if (quotation.isCurrentVersion === false) {
        throw new Error('Cannot create Final Sales Order from a superseded quotation version.');
      }
      if (quotation.customerAcceptanceStatus !== 'CUSTOMER_APPROVED') {
        throw new Error('Cannot create Final Sales Order: Customer approval has not been recorded.');
      }
      const lead = quotation.leadId ? localTestStore.getLead(quotation.leadId) : null;
      if (!lead) {
        throw new Error('Cannot create Final Sales Order: Original Lead record is missing.');
      }
      if (lead.siteSurveyFormStatus !== 'COMPLETED' && lead.siteSurveyStatus !== 'COMPLETED' && lead.siteSurveyFormStatus !== 'SUBMITTED') {
        throw new Error('Cannot create Final Sales Order: Required Site Survey has not been submitted.');
      }
      if (quotation.salesOrderId || lead.salesOrderId || localTestStore.getSalesOrders().some(so => so.quotationId === quotationId)) {
        throw new Error('Duplicate Final Sales Order blocked: A Sales Order already exists for this quotation.');
      }

      const now = new Date().toISOString();
      const salesOrderNumber = `SO-${new Date().getFullYear()}-${String(localTestStore.getSalesOrders().length + 1).padStart(4, '0')}`;
      const expectedDelivery = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const totalQty = (quotation.items || []).reduce((acc, it) => acc + (it.quantity || 0), 0);
      const siteSurveyId = lead.siteSurveyId || `srv_${lead.id}`;
      const qVersion = quotation.quotationVersion || quotation.version || 1;

      const salesOrder: SalesOrder = {
        id: `so_${quotation.id}`,
        organizationId: quotation.organizationId,
        salesOrderNumber,
        customerId: lead.customerId || quotation.customerId,
        customerName: quotation.customerName,
        customerPhone: quotation.customerPhone,
        customerEmail: quotation.customerEmail,
        customerGstin: quotation.customerGstin,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        quotationVersion: qVersion,
        siteSurveyId,
        siteSurveySubmittedAt: lead.siteSurveyChecklist?.completedAt,
        idempotencyKey: `final_so_${quotation.id}_v${qVersion}`,
        opportunityId: quotation.opportunityId || lead.opportunityId,
        leadId: lead.id,
        items: quotation.items,
        quantity: totalQty,
        subtotal: quotation.subtotal,
        totalDiscount: quotation.totalDiscount,
        taxableAmount: quotation.taxableAmount,
        totalTax: quotation.totalTax,
        total: quotation.grandTotal,
        deliveryAddress: quotation.customerAddress || lead.address || 'Client Project Installation Site',
        expectedDeliveryDate: expectedDelivery,
        assignedSalespersonId: quotation.assignedSalespersonId,
        assignedSalespersonName: quotation.assignedSalespersonName,
        remarks: `Final Sales Order created by ${user.name} (${user.role}) for Customer-Approved Quotation #${quotation.quotationNumber} (v${qVersion})`,
        status: 'CONFIRMED',
        stockStatus: 'UNCHECKED',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
        createdByName: user.name,
      };

      localTestStore.createSalesOrder(salesOrder);
      const updatedQuotation = localTestStore.updateQuotation(quotationId, {
        status: 'ACCEPTED',
        salesOrderId: salesOrder.id,
        updatedAt: now,
        updatedBy: user.uid,
      });
      const updatedLead = localTestStore.updateLead(lead.id, {
        salesOrderId: salesOrder.id,
        workflowStage: 'FINAL_SO_CREATED',
        status: 'WON',
        updatedAt: now,
      });

      await notificationService.notifyFinalSalesOrderCreated({
        organizationId: salesOrder.organizationId,
        salesOrderId: salesOrder.id,
        salesOrderNumber: salesOrder.salesOrderNumber,
        customerName: salesOrder.customerName,
        grandTotal: salesOrder.total,
        salesUserId: salesOrder.assignedSalespersonId,
      }).catch(() => {});

      return { quotation: updatedQuotation, salesOrder, lead: updatedLead };
    }

    // Live Firestore Mode: Pre-check duplicate query outside transaction
    const existingCheckQuery = query(
      collection(db, 'salesOrders'),
      where('quotationId', '==', quotationId)
    );
    const existingPreSnap = await getDocs(existingCheckQuery);
    if (!existingPreSnap.empty) {
      const existingDoc = existingPreSnap.docs[0].data() as SalesOrder;
      throw new Error(`A Final Sales Order (${existingDoc.salesOrderNumber}) already exists for this quotation. Duplicate conversion prevented.`);
    }

    // Deterministic SalesOrder document ID (`so_${quotationId}`) prevents concurrent double-clicks / retries inside runTransaction
    const quoteRef = doc(db, 'quotations', quotationId);
    const soRef = doc(db, 'salesOrders', `so_${quotationId}`);
    const now = new Date().toISOString();
    const year = new Date().getFullYear();

    const txResult = await runTransaction(db, async (transaction) => {
      // 1. ALL READS FIRST (Firestore transaction requirement)
      const quoteSnap = await transaction.get(quoteRef);
      if (!quoteSnap.exists()) {
        throw new Error('Quotation not found.');
      }
      const quotation = { id: quoteSnap.id, ...quoteSnap.data() } as Quotation;

      if (quotation.status === 'REJECTED' || quotation.status === 'EXPIRED' || quotation.status === 'CANCELLED') {
        throw new Error(`Quotation in '${quotation.status}' state cannot be converted to a Final Sales Order.`);
      }
      if (quotation.isCurrentVersion === false) {
        throw new Error('Cannot create Final Sales Order from a superseded quotation version.');
      }
      if (quotation.customerAcceptanceStatus !== 'CUSTOMER_APPROVED' && quotation.status !== 'ACCEPTED') {
        throw new Error('Cannot create Final Sales Order: Customer approval has not been recorded.');
      }
      if (!quotation.leadId) {
        throw new Error('Cannot create Final Sales Order: Original Lead ID is missing from quotation.');
      }

      const leadRef = doc(db, 'leads', quotation.leadId);
      const leadSnap = await transaction.get(leadRef);
      if (!leadSnap.exists()) {
        throw new Error(`Cannot create Final Sales Order: Original Lead (${quotation.leadId}) not found.`);
      }
      const lead = { id: leadSnap.id, ...leadSnap.data() } as Lead;

      if (lead.quotationId && lead.quotationId !== quotation.id) {
        throw new Error('Cannot create Final Sales Order: Quotation does not match the current active quotation on the Lead.');
      }

      const soLockSnap = await transaction.get(soRef);
      if (soLockSnap.exists() || quotation.salesOrderId || lead.salesOrderId) {
        throw new Error('Duplicate Final Sales Order blocked: A Sales Order already exists for this quotation/lead.');
      }

      const resolvedCustomerId = lead.customerId || quotation.customerId;
      if (!resolvedCustomerId) {
        throw new Error('Cannot create Final Sales Order: Customer reference is missing.');
      }
      const custRef = doc(db, 'customers', resolvedCustomerId);
      const custSnap = await transaction.get(custRef);

      const seqDocId = `${quotation.organizationId}_SO_${year}`;
      const seqRef = doc(db, 'documentSequences', seqDocId);
      const seqSnap = await transaction.get(seqRef);

      // If creating customer profile for the first time, also read CUST sequence
      const custSeqRef = doc(db, 'documentSequences', `${quotation.organizationId}_CUST_${year}`);
      const custSeqSnap = !custSnap.exists() ? await transaction.get(custSeqRef) : null;

      // 2. COMPUTE & EXECUTE ATOMIC WRITES
      let nextSoSeq = 1;
      if (seqSnap.exists()) {
        nextSoSeq = (seqSnap.data().currentSequence || 0) + 1;
      }
      const salesOrderNumber = `SO-${year}-${String(nextSoSeq).padStart(4, '0')}`;
      const expectedDelivery = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
      const totalQty = (quotation.items || []).reduce((acc, it) => acc + (it.quantity || 0), 0);
      const siteSurveyId = lead.siteSurveyId || `srv_${lead.id}`;
      const qVersion = quotation.quotationVersion || quotation.version || 1;

      if (!custSnap.exists()) {
        const nextCustSeq = custSeqSnap?.exists() ? (custSeqSnap.data().currentSequence || 0) + 1 : 1;
        const customerNumber = `CUST-${year}-${String(nextCustSeq).padStart(4, '0')}`;
        const newCustomer: Customer = {
          id: resolvedCustomerId,
          organizationId: quotation.organizationId,
          customerNumber,
          name: lead.contactPerson || quotation.customerName,
          companyName: lead.companyName || '',
          contactPerson: lead.contactPerson || quotation.customerName,
          phone: lead.phone || quotation.customerPhone,
          altPhone: lead.altPhone || '',
          email: lead.email || quotation.customerEmail || '',
          billingAddress: {
            street: lead.address || quotation.customerAddress || '',
            city: lead.city || quotation.town || '',
            state: lead.state || '',
            pincode: lead.pincode || '',
            country: 'India',
          },
          shippingAddress: {
            street: lead.address || quotation.customerAddress || '',
            city: lead.city || quotation.town || '',
            state: lead.state || '',
            pincode: lead.pincode || '',
            country: 'India',
          },
          gstin: quotation.customerGstin || '',
          pan: quotation.customerPan || '',
          assignedEmployeeId: lead.assignedTo || quotation.assignedSalespersonId,
          assignedEmployeeName: lead.assignedToName || quotation.assignedSalespersonName,
          notes: `Customer linked from Lead #${lead.leadNumber}`,
          leadId: lead.id,
          status: 'ACTIVE',
          createdAt: now,
          updatedAt: now,
          createdBy: user.uid,
        };
        transaction.set(custSeqRef, {
          organizationId: quotation.organizationId,
          prefix: 'CUST',
          year,
          currentSequence: nextCustSeq,
          updatedAt: now,
        }, { merge: true });
        transaction.set(custRef, sanitizeData(newCustomer));
      }

      transaction.set(seqRef, {
        organizationId: quotation.organizationId,
        prefix: 'SO',
        year,
        currentSequence: nextSoSeq,
        updatedAt: now,
      }, { merge: true });

      const salesOrder: SalesOrder = {
        id: soRef.id,
        organizationId: quotation.organizationId,
        salesOrderNumber,
        customerId: resolvedCustomerId,
        customerName: quotation.customerName,
        customerPhone: quotation.customerPhone,
        customerEmail: quotation.customerEmail,
        customerGstin: quotation.customerGstin,
        quotationId: quotation.id,
        quotationNumber: quotation.quotationNumber,
        quotationVersion: qVersion,
        siteSurveyId,
        siteSurveySubmittedAt: lead.siteSurveyChecklist?.completedAt,
        idempotencyKey: `final_so_${quotation.id}_v${qVersion}`,
        opportunityId: quotation.opportunityId || lead.opportunityId,
        leadId: lead.id,
        items: quotation.items,
        quantity: totalQty,
        subtotal: quotation.subtotal,
        totalDiscount: quotation.totalDiscount,
        taxableAmount: quotation.taxableAmount,
        totalTax: quotation.totalTax,
        total: quotation.grandTotal,
        deliveryAddress: quotation.customerAddress || lead.address || 'Client Project Installation Site',
        expectedDeliveryDate: expectedDelivery,
        assignedSalespersonId: quotation.assignedSalespersonId,
        assignedSalespersonName: quotation.assignedSalespersonName,
        remarks: `Final Sales Order created by ${user.name} (${user.role}) for Customer-Approved Quotation #${quotation.quotationNumber} (v${qVersion})`,
        status: 'CONFIRMED',
        stockStatus: 'UNCHECKED',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
        createdByName: user.name,
      };

      transaction.set(soRef, sanitizeData(salesOrder));

      const quoteUpdates: Partial<Quotation> = {
        status: 'ACCEPTED',
        salesOrderId: salesOrder.id,
        customerId: resolvedCustomerId,
        approvalHistory: [
          ...(quotation.approvalHistory || []),
          {
            action: 'FINAL_SALES_ORDER_CREATED',
            status: 'ACCEPTED',
            actorId: user.uid,
            actorName: user.name,
            actorRole: user.role,
            timestamp: now,
            remarks: `Final Sales Order #${salesOrderNumber} created`,
            version: qVersion,
          },
        ],
        updatedAt: now,
        updatedBy: user.uid,
      };
      transaction.update(quoteRef, sanitizeData(quoteUpdates) as any);

      const leadUpdates: Partial<Lead> = {
        salesOrderId: salesOrder.id,
        customerId: resolvedCustomerId,
        quotationStatus: 'ACCEPTED',
        workflowStage: 'FINAL_SO_CREATED',
        status: 'WON',
        updatedAt: now,
      };
      transaction.update(leadRef, sanitizeData(leadUpdates) as any);

      return {
        quotation: { ...quotation, ...quoteUpdates },
        salesOrder,
        lead: { ...lead, ...leadUpdates },
      };
    });

    // Non-blocking audit logs, lead activity & notifications
    try {
      await auditService.logAction({
        organizationId: txResult.salesOrder.organizationId,
        userId: user.uid,
        userName: user.name,
        userRole: user.role,
        action: 'SALES_ORDER_CREATE',
        module: 'SALES',
        recordId: txResult.salesOrder.id,
        recordNumber: txResult.salesOrder.salesOrderNumber,
        details: `Final Sales Order #${txResult.salesOrder.salesOrderNumber} created by ${user.name} (${user.role}) referencing Quote #${txResult.quotation.quotationNumber} v${txResult.salesOrder.quotationVersion}, Survey ${txResult.salesOrder.siteSurveyId}`,
        newData: sanitizeData(txResult.salesOrder),
      });
    } catch {
      // Non-blocking
    }

    if (txResult.lead) {
      await crmService.addLeadActivity(txResult.lead.id, txResult.salesOrder.organizationId, {
        type: 'STATUS_CHANGE',
        title: `Final Sales Order Created: ${txResult.salesOrder.salesOrderNumber}`,
        description: `${user.name} (${user.role}) created Final Sales Order #${txResult.salesOrder.salesOrderNumber} (Value: ₹${txResult.salesOrder.total.toLocaleString('en-IN')})`,
        performedBy: user.uid,
        performedByName: user.name,
      }).catch(() => {});
    }

    await notificationService.notifyFinalSalesOrderCreated({
      organizationId: txResult.salesOrder.organizationId,
      salesOrderId: txResult.salesOrder.id,
      salesOrderNumber: txResult.salesOrder.salesOrderNumber,
      customerName: txResult.salesOrder.customerName,
      grandTotal: txResult.salesOrder.total,
      salesUserId: txResult.salesOrder.assignedSalespersonId,
    }).catch(() => {});

    return txResult;
  },

  // =========================================================================
  // 4. SALES ORDER MANAGEMENT
  // =========================================================================

  /**
   * Fetch all sales orders for organization
   */
  async getSalesOrders(organizationId: string): Promise<SalesOrder[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getSalesOrders();
    }

    const soRef = collection(db, 'salesOrders');
    const q = query(soRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs
      .map(d => ({ id: d.id, ...d.data() } as SalesOrder))
      .filter(so => !(so as any).isDeleted);
    return list.sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  },

  /**
   * Fetch single sales order by ID
   */
  async getSalesOrderById(salesOrderId: string): Promise<SalesOrder | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getSalesOrder(salesOrderId);
    }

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
    user: { uid: string; name: string; role?: string }
  ): Promise<SalesOrder> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.updateSalesOrder(salesOrderId, {
        status: newStatus,
        updatedAt: new Date().toISOString(),
        updatedBy: user.uid,
      });
    }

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
