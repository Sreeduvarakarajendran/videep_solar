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
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { DEFAULT_COMPANY_INFO } from '../config/companyConfig';
import { notificationService } from './notificationService';
import { getQuotationPdfFileName } from './quotationPdfService';
import { 
  Quotation, 
  QuotationLineItem, 
  QuotationStatus, 
  Product, 
  LocationStock, 
  Lead,
  Page3ProductDetails
} from '../types';

export interface CalculationInputItem {
  id?: string;
  productId?: string;
  productName: string;
  description?: string;
  hsnSacCode?: string;
  quantity: number;
  unitPrice: number;
  discount?: number; // percentage
  taxRate?: number; // 13.8 for solar composite split, or 18
}

export interface QuotationCalculationResult {
  items: QuotationLineItem[];
  subtotal: number;
  totalDiscount: number;
  taxableAmount: number;
  totalTax: number;
  grandTotal: number;
  subsidyAmountEstimated: number;
  customerNetPayable: number;
}

export interface SubmitQuotationOptions {
  saveAsDraft?: boolean;
  page3ProductDetails?: Page3ProductDetails;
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
  notes?: string;
}

export const quotationService = {
  /**
   * Replicates desktop quotationCalculator exactly
   */
  calculateQuotation(itemsInput: CalculationInputItem[], proposedCapacityKw: number = 3): QuotationCalculationResult {
    let subtotal = 0;
    let totalDiscount = 0;
    let taxableAmount = 0;
    let totalTax = 0;

    const items: QuotationLineItem[] = itemsInput.map((input, idx) => {
      const qty = Math.max(0, Number(input.quantity) || 0);
      const unitPrice = Math.max(0, Number(input.unitPrice) || 0);
      const discountPercent = Math.max(0, Math.min(100, Number(input.discount) || 0));
      const taxRatePercent = Number(input.taxRate) || 13.8; // 13.8% Solar Composite GST

      const rawAmount = Math.round(qty * unitPrice * 100) / 100;
      const discountAmount = Math.round((rawAmount * (discountPercent / 100)) * 100) / 100;
      const itemTaxable = Math.max(0, Math.round((rawAmount - discountAmount) * 100) / 100);
      const taxAmount = Math.round((itemTaxable * (taxRatePercent / 100)) * 100) / 100;
      const total = Math.round((itemTaxable + taxAmount) * 100) / 100;

      subtotal += rawAmount;
      totalDiscount += discountAmount;
      taxableAmount += itemTaxable;
      totalTax += taxAmount;

      return {
        id: input.id || `item_${Date.now()}_${idx}`,
        productId: input.productId,
        productName: input.productName || 'Solar Equipment',
        description: input.description || '',
        hsnSacCode: input.hsnSacCode || '8541',
        quantity: qty,
        unitPrice,
        discount: discountPercent,
        discountAmount,
        taxRate: taxRatePercent,
        taxableAmount: itemTaxable,
        taxAmount,
        total,
      };
    });

    subtotal = Math.round(subtotal * 100) / 100;
    totalDiscount = Math.round(totalDiscount * 100) / 100;
    taxableAmount = Math.round(taxableAmount * 100) / 100;
    totalTax = Math.round(totalTax * 100) / 100;
    const grandTotal = Math.round((taxableAmount + totalTax) * 100) / 100;

    // PM Surya Ghar Subsidy Calculation (MNRE guidelines: 30k for 1kW, 60k for 2kW, 78k for 3kW+)
    let subsidyAmountEstimated = 0;
    if (proposedCapacityKw >= 3) {
      subsidyAmountEstimated = 78000;
    } else if (proposedCapacityKw >= 2) {
      subsidyAmountEstimated = 60000;
    } else if (proposedCapacityKw >= 1) {
      subsidyAmountEstimated = 30000;
    }

    const customerNetPayable = Math.max(0, grandTotal - subsidyAmountEstimated);

    return {
      items,
      subtotal,
      totalDiscount,
      taxableAmount,
      totalTax,
      grandTotal,
      subsidyAmountEstimated,
      customerNetPayable,
    };
  },

  /**
   * Check existing inventory stock availability for quotation items
   */
  async checkInventoryAvailability(
    items: Array<{ productId?: string; quantity: number }>,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<{ allAvailable: boolean; shortages: string[] }> {
    const shortages: string[] = [];

    for (const it of items) {
      if (!it.productId) continue;
      const prodRef = doc(db, 'products', it.productId);
      const snap = await getDoc(prodRef);
      if (snap.exists()) {
        const prod = snap.data() as Product;
        const available = (prod.totalPhysicalStock || 0) - (prod.totalReservedStock || 0);
        if (available < it.quantity) {
          shortages.push(`${prod.name}: Requested ${it.quantity}, Available ${available}`);
        }
      }
    }

    return {
      allAvailable: shortages.length === 0,
      shortages,
    };
  },

  /**
   * Generates formatted five-page quotation PDF HTML (Replicating desktop template)
   */
  generateFivePageQuotationHtml(quote: Partial<Quotation>, lead: Lead): string {
    return `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Videep Solar Quotation ${quote.quotationNumber}</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; color: #0F172A; margin: 0; padding: 24px; background: #fff; }
    .page { page-break-after: always; padding: 32px 0; border-bottom: 2px dashed #E2E8F0; }
    .header { display: flex; justify-content: space-between; align-items: center; border-bottom: 3px solid #F59E0B; padding-bottom: 16px; }
    .logo { font-size: 24px; font-weight: 800; color: #0B192C; }
    .logo span { color: #F59E0B; }
    .title { font-size: 20px; font-weight: 700; color: #0B192C; margin: 24px 0 8px 0; }
    .table { width: 100%; border-collapse: collapse; margin-top: 16px; }
    .table th { background: #0B192C; color: #fff; text-align: left; padding: 10px; font-size: 13px; }
    .table td { padding: 10px; border-bottom: 1px solid #E2E8F0; font-size: 13px; }
    .summary-box { background: #F8FAFC; border: 1.5px solid #E2E8F0; border-radius: 8px; padding: 16px; margin-top: 24px; }
    .row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 14px; }
    .total-row { font-weight: 700; font-size: 16px; color: #0B192C; border-top: 1.5px solid #CBD5E1; padding-top: 10px; }
    .badge { background: #FEF3C7; color: #92400E; padding: 4px 8px; border-radius: 4px; font-weight: 700; font-size: 12px; }
  </style>
</head>
<body>
  <!-- PAGE 1: COVER & EXECUTIVE SUMMARY -->
  <div class="page">
    <div class="header">
      <div class="logo">VIDEEP <span>SOLAR</span></div>
      <div><strong>Quote #:</strong> ${quote.quotationNumber || 'DRAFT'}</div>
    </div>
    <div class="title">Rooftop Solar EPC Commercial Proposal</div>
    <p>Prepared for: <strong>${quote.customerName || lead.contactPerson}</strong></p>
    <p>Installation Address: ${quote.installationAddress || lead.address || 'Site'}</p>
    <p>Proposed Solar Plant Capacity: <strong>${quote.proposedCapacityKw || lead.siteSurveyChecklist?.proposedPlantCapacity || '5'} kWp Grid-Tied</strong></p>
    <div class="summary-box">
      <div class="row"><span>Customer Contact:</span><strong>${quote.customerPhone || lead.phone}</strong></div>
      <div class="row"><span>DISCOM / TNEB Consumer No:</span><strong>${lead.salesOrderForm?.tnebConsumerNumber || '031260043500'}</strong></div>
      <div class="row"><span>Estimated Annual Generation:</span><strong>~${(Number(quote.proposedCapacityKw || 5) * 1450).toLocaleString()} kWh / Year</strong></div>
    </div>
  </div>

  <!-- PAGE 2: TECHNICAL SPECIFICATIONS & SITE ASSESSMENT -->
  <div class="page">
    <div class="header">
      <div class="logo">VIDEEP <span>SOLAR</span></div>
      <div>Page 2: Technical Specifications</div>
    </div>
    <div class="title">Site Survey & Engineering Design</div>
    <p>Rooftop Area Verified: <strong>${lead.siteSurveyChecklist?.shadowFreeAreaTotalSqFt || '600'} Sq. Ft. (Shadow Free)</strong></p>
    <p>Electrical Grid Connection: <strong>${lead.salesOrderForm?.ebSanctionedLoadAndPhase || '3-Phase, 4 KW Sanctioned'}</strong></p>
    <p>Neutral-to-Earth Safety Tested: <strong>${lead.siteSurveyChecklist?.voltageNE || '1.4'} Volts (Optimal Grounding)</strong></p>
  </div>

  <!-- PAGE 3: BILL OF MATERIALS (BOM) -->
  <div class="page">
    <div class="header">
      <div class="logo">VIDEEP <span>SOLAR</span></div>
      <div>Page 3: Bill of Materials (BOM)</div>
    </div>
    <div class="title">Hardware Equipment Details</div>
    <table class="table">
      <thead>
        <tr>
          <th>Item / SKU</th>
          <th>Description</th>
          <th>Qty</th>
          <th>Unit Price</th>
          <th>Amount</th>
        </tr>
      </thead>
      <tbody>
        ${(quote.items || []).map(it => `
          <tr>
            <td><strong>${it.productName}</strong></td>
            <td>${it.description || 'Tier-1 Solar Component'}</td>
            <td>${it.quantity}</td>
            <td>₹${it.unitPrice.toLocaleString()}</td>
            <td>₹${it.total.toLocaleString()}</td>
          </tr>
        `).join('')}
      </tbody>
    </table>
  </div>

  <!-- PAGE 4: COMMERCIAL & FINANCIAL PRICING -->
  <div class="page">
    <div class="header">
      <div class="logo">VIDEEP <span>SOLAR</span></div>
      <div>Page 4: Commercial Terms & Tax Split</div>
    </div>
    <div class="title">Financial Quotation Summary</div>
    <div class="summary-box">
      <div class="row"><span>Gross Hardware & Services Subtotal:</span><span>₹${(quote.subtotal || 0).toLocaleString()}</span></div>
      <div class="row"><span>Commercial Discount:</span><span>- ₹${(quote.totalDiscount || 0).toLocaleString()}</span></div>
      <div class="row"><span>Taxable Base Value:</span><span>₹${(quote.taxableAmount || 0).toLocaleString()}</span></div>
      <div class="row"><span>GST (Solar 70:30 Split @ 13.8% Composite):</span><span>₹${(quote.totalTax || 0).toLocaleString()}</span></div>
      <div class="row total-row"><span>Total Project Contract Value:</span><span>₹${(quote.grandTotal || 0).toLocaleString()}</span></div>
      <div class="row" style="color: #15803D; margin-top: 8px;"><span>MNRE PM Surya Ghar Central Subsidy:</span><span>- ₹${(quote.subsidyAmountEstimated || 0).toLocaleString()}</span></div>
      <div class="row total-row" style="color: #D97706; font-size: 18px;"><span>Net Customer Investment:</span><span>₹${(quote.customerNetPayable || 0).toLocaleString()}</span></div>
    </div>
  </div>

  <!-- PAGE 5: WARRANTY & TERMS -->
  <div class="page" style="border-bottom: none;">
    <div class="header">
      <div class="logo">VIDEEP <span>SOLAR</span></div>
      <div>Page 5: Warranty & Compliance</div>
    </div>
    <div class="title">Standard 25-Year Performance Guarantee</div>
    <p>1. Solar Modules: 25-Year Linear Power Warranty, 10-Year Workmanship Warranty.</p>
    <p>2. Solar Inverter: 5-Year Standard Manufacturer Replacement Warranty.</p>
    <p>3. Mounting Structure: HDGI Galvalume Structure rated for 150 km/h wind speeds.</p>
    <p>4. Payment Terms: 20% Advance, 70% Prior to Material Dispatch, 10% Post Net-Metering.</p>
  </div>
</body>
</html>`;
  },

  /**
   * Save quotation to Firestore and submit for Admin Approval
   */
  async submitQuotationForApproval(
    lead: Lead,
    calculation: QuotationCalculationResult,
    currentUser: { uid: string; name: string; role?: string },
    options?: SubmitQuotationOptions
  ): Promise<Quotation> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers execute Site Surveys only and cannot create quotations.');
    }
    // 1. Validation guards
    if (!lead || !lead.id) {
      throw new Error('Validation failed: A valid assigned customer lead is required.');
    }
    if (!calculation || !calculation.items || calculation.items.length === 0) {
      throw new Error('Validation failed: At least one solar hardware item is required.');
    }
    if (calculation.grandTotal <= 0) {
      throw new Error('Validation failed: Total proposal value must be greater than zero.');
    }
    if (!currentUser || !currentUser.uid) {
      throw new Error('Authentication required: Active sales credentials must be provided.');
    }

    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    let quotationNumber = `QT-${year}-${rand}`;
    let quoteDocRef = doc(collection(db, 'quotations'));

    // Idempotency guard: If a pending quotation already exists for this lead, update it instead of creating duplicate records
    if (!options?.saveAsDraft && lead.id) {
      try {
        const existingQ = query(
          collection(db, 'quotations'),
          where('leadId', '==', lead.id),
          where('status', '==', 'PENDING_ADMIN_APPROVAL')
        );
        const existingSnap = await getDocs(existingQ);
        if (!existingSnap.empty) {
          const docFound = existingSnap.docs[0];
          quoteDocRef = doc(db, 'quotations', docFound.id);
          const dataFound = docFound.data();
          if (dataFound.quotationNumber) {
            quotationNumber = dataFound.quotationNumber;
          }
        }
      } catch (checkErr) {
        console.warn('Idempotency check warning:', checkErr);
      }
    }

    const plantCap = parseFloat(lead.salesOrderForm?.solarPlantCapacity || lead.siteSurveyChecklist?.proposedPlantCapacity || '5') || 5;
    const orgId = lead.organizationId || DEFAULT_ORGANIZATION_ID;
    const pdfFileName = getQuotationPdfFileName(quotationNumber, 1);
    const targetStatus: QuotationStatus = options?.saveAsDraft ? 'DRAFT' : 'PENDING_ADMIN_APPROVAL';

    const qLocation = options?.quotationLocation || DEFAULT_COMPANY_INFO.defaultLocation || 'COIMBATORE';
    const cName = options?.companyName || DEFAULT_COMPANY_INFO.name || 'VIDEEP SOLAR SYSTEMS';
    const cAddress = options?.companyAddress || DEFAULT_COMPANY_INFO.address || `VIDEEP SOLAR SYSTEMS, ${qLocation}, TAMIL NADU`;
    const cGstin = options?.companyGstin || DEFAULT_COMPANY_INFO.gstin || '33AWHPJ4746N1Z6';
    const cPan = options?.companyPan || DEFAULT_COMPANY_INFO.pan || 'AWHPJ4746N';
    const cPerson = options?.contactPerson || DEFAULT_COMPANY_INFO.contactPerson || 'BALRAVI';
    const cDesignation = options?.contactDesignation || DEFAULT_COMPANY_INFO.designation || 'Operations Head';
    const cPhone = options?.contactPhone || DEFAULT_COMPANY_INFO.phone || '99244010555';
    const cSecPhone = options?.secondaryPhone !== undefined ? options.secondaryPhone : (DEFAULT_COMPANY_INFO.secondaryPhone || '7010024251');
    const cEmail = options?.contactEmail || DEFAULT_COMPANY_INFO.email || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';
    const cApprovedBy = options?.approvedBy || DEFAULT_COMPANY_INFO.approvedBy || 'BALRAVI';
    const cMD = options?.managingDirector || DEFAULT_COMPANY_INFO.managingDirector || 'K JEYANTHI';
    const cMDPhone = options?.managingDirectorPhone || DEFAULT_COMPANY_INFO.managingDirectorPhone || '7010128898';

    const bAccName = options?.bankAccountName || DEFAULT_COMPANY_INFO.bankDetails.accountName || 'VIDEEP SOLAR SYSTEMS';
    const bAccNo = options?.bankAccountNumber || DEFAULT_COMPANY_INFO.bankDetails.accountNumber || '1748010000000750';
    const bBankName = options?.bankName || DEFAULT_COMPANY_INFO.bankDetails.bankName || 'KARUR VYSYA BANK';
    const bIfsc = options?.bankIfscCode || DEFAULT_COMPANY_INFO.bankDetails.ifscCode || 'KVBL0001748';
    const bBranch = options?.bankBranch || DEFAULT_COMPANY_INFO.bankDetails.branch || 'SARAVANAMPATTI, COIMBATORE';

    const quotation: Quotation = {
      id: quoteDocRef.id,
      organizationId: orgId,
      quotationNumber,
      version: 1,
      quotationVersion: 1,
      leadId: lead.id,
      leadNumber: lead.leadNumber,
      customerId: lead.customerId || `cust_${lead.id}`,
      customerName: lead.salesOrderForm?.customerName || lead.contactPerson || 'Customer',
      customerPhone: lead.salesOrderForm?.customerContactNumber || lead.phone,
      customerEmail: lead.email,
      customerAddress: lead.salesOrderForm?.billingAddress || lead.address,
      billingAddress: lead.salesOrderForm?.billingAddress || lead.address,
      installationAddress: lead.salesOrderForm?.billingAddress || lead.address,
      town: lead.city || lead.district || 'Coimbatore, Tamil Nadu',
      consumerNumber: lead.salesOrderForm?.tnebConsumerNumber || lead.siteSurveyChecklist?.consumerNo || '095780101519',
      plantSize: `${plantCap} kW`,
      structureType: lead.salesOrderForm?.structureRoofTop || lead.siteSurveyChecklist?.structureType || 'GI Mounting Structure',
      solarType: lead.systemType || 'On-Grid Subsidy Solar Power Plant',
      phase: lead.salesOrderForm?.ebSanctionedLoadAndPhase || (lead.siteSurveyChecklist?.existingEbPhase ? `${lead.siteSurveyChecklist.existingEbPhase} Phase` : '3 Phase, 10 KW'),
      quotationLocation: qLocation,
      companyName: cName,
      companyAddress: cAddress,
      companyGstin: cGstin,
      companyPan: cPan,
      contactPerson: cPerson,
      contactDesignation: cDesignation,
      contactPhone: cPhone,
      secondaryPhone: cSecPhone,
      contactEmail: cEmail,
      approvedBy: cApprovedBy,
      managingDirector: cMD,
      managingDirectorPhone: cMDPhone,
      bankAccountName: bAccName,
      bankAccountNumber: bAccNo,
      bankName: bBankName,
      bankIfscCode: bIfsc,
      bankBranch: bBranch,
      paymentTerms: options?.paymentTerms || '20% Advance, 70% Prior to Material Dispatch, 10% Post Net-Metering',
      deliveryTerms: options?.deliveryTerms || 'Within 2-3 weeks from receipt of advance and site clearance',
      warrantyTerms: options?.warrantyTerms || '25-Year Linear Power Warranty on Modules, 5-Year Replacement Warranty on Inverter',
      validityDays: options?.validityDays || 15,
      companyProfileSnapshot: options?.companyProfileSnapshot || {
        location: qLocation,
        companyName: cName,
        companyAddress: cAddress,
        companyGstin: cGstin,
        companyPan: cPan,
        contactPerson: cPerson,
        contactDesignation: cDesignation,
        contactPhone: cPhone,
        secondaryPhone: cSecPhone,
        contactEmail: cEmail,
        approvedBy: cApprovedBy,
        managingDirector: cMD,
        managingDirectorPhone: cMDPhone,
        bankDetails: {
          accountName: bAccName,
          accountNumber: bAccNo,
          bankName: bBankName,
          ifscCode: bIfsc,
          branch: bBranch,
        },
      },
      page3ProductDetails: options?.page3ProductDetails,
      status: targetStatus,
      adminApprovalStatus: options?.saveAsDraft ? 'PENDING' : 'PENDING',
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      isCurrentVersion: true,
      approvalHistory: [
        {
          action: options?.saveAsDraft ? 'SAVED_AS_DRAFT' : 'SUBMITTED_FOR_ADMIN_APPROVAL',
          status: targetStatus,
          byUserId: currentUser.uid,
          byUserName: currentUser.name,
          timestamp: now,
          version: 1,
        },
      ],
      items: calculation.items,
      subtotal: calculation.subtotal,
      discount: calculation.totalDiscount,
      totalDiscount: calculation.totalDiscount,
      taxableAmount: calculation.taxableAmount,
      tax: calculation.totalTax,
      totalTax: calculation.totalTax,
      taxBreakup: {
        cgst: Math.round((calculation.totalTax / 2) * 100) / 100,
        sgst: Math.round((calculation.totalTax / 2) * 100) / 100,
        igst: 0,
        totalTax: calculation.totalTax,
      },
      grandTotal: calculation.grandTotal,
      ebCharge: 0,
      validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 15 days validity
      proposedCapacityKw: plantCap,
      subsidyAmountEstimated: calculation.subsidyAmountEstimated,
      nationalSubsidy: calculation.subsidyAmountEstimated,
      stateSubsidy: 0,
      netCost: calculation.customerNetPayable,
      customerNetPayable: calculation.customerNetPayable,
      createdAt: now,
      updatedAt: now,
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
      pdfUrl: `organizations/${orgId}/quotations/${quoteDocRef.id}/${pdfFileName}`,
      pdfStorageUrl: `organizations/${orgId}/quotations/${quoteDocRef.id}/${pdfFileName}`,
    };

    // 2. Save quotation document to shared Firestore collection
    await setDoc(quoteDocRef, JSON.parse(JSON.stringify(quotation)));

    // 3. Link quotation to lead and sync workflow stage without modifying protected survey status
    await updateDoc(doc(db, 'leads', lead.id), {
      quotationId: quotation.id,
      quotationNumber: quotation.quotationNumber,
      quotationVersion: 1,
      adminApprovalStatus: 'PENDING',
      quotationStatus: targetStatus,
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      workflowStage: options?.saveAsDraft ? 'QUOTATION_PREPARED' : 'PENDING_ADMIN_APPROVAL',
      updatedAt: now,
    });

    // 4. Notify Owner/Administrator immediately when submitted for approval
    if (!options?.saveAsDraft) {
      try {
        await notificationService.notifyAdminQuotationSubmitted(
          quotation,
          currentUser.name,
          orgId
        );
      } catch (notifErr) {
        console.warn('Could not dispatch Admin quotation submission notification:', notifErr);
      }
    }

    return quotation;
  },

  /**
   * Version Control: Update existing quotation with new version (v1 -> v2)
   * Preserves previous revision history and resets status to PENDING_ADMIN_APPROVAL
   */
  async updateQuotationWithNewVersion(
    currentQuotation: Quotation,
    calculation: QuotationCalculationResult,
    currentUser: { uid: string; name: string; role?: string },
    revisionNotes?: string,
    options?: SubmitQuotationOptions
  ): Promise<Quotation> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers execute Site Surveys only and cannot revise quotations.');
    }
    if (!calculation || !calculation.items || calculation.items.length === 0) {
      throw new Error('Validation failed: Revised quotation requires at least one hardware item.');
    }

    const quoteRef = doc(db, 'quotations', currentQuotation.id);
    const now = new Date().toISOString();
    const nextVersion = (currentQuotation.version || currentQuotation.quotationVersion || 1) + 1;
    const orgId = currentQuotation.organizationId || DEFAULT_ORGANIZATION_ID;
    const pdfFileName = getQuotationPdfFileName(currentQuotation.quotationNumber, nextVersion);

    const updatedQuotation: Quotation = {
      ...currentQuotation,
      version: nextVersion,
      quotationVersion: nextVersion,
      status: 'PENDING_ADMIN_APPROVAL' as QuotationStatus,
      adminApprovalStatus: 'PENDING',
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      quotationLocation: options?.quotationLocation || currentQuotation.quotationLocation || 'COIMBATORE',
      companyName: options?.companyName || currentQuotation.companyName || 'VIDEEP SOLAR SYSTEMS',
      companyAddress: options?.companyAddress || currentQuotation.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU',
      companyGstin: options?.companyGstin || currentQuotation.companyGstin || '33AWHPJ4746N1Z6',
      companyPan: options?.companyPan || currentQuotation.companyPan || 'AWHPJ4746N',
      contactPerson: options?.contactPerson || currentQuotation.contactPerson || 'BALRAVI',
      contactDesignation: options?.contactDesignation || currentQuotation.contactDesignation || 'Operations Head',
      contactPhone: options?.contactPhone || currentQuotation.contactPhone || '99244010555',
      secondaryPhone: options?.secondaryPhone !== undefined ? options.secondaryPhone : (currentQuotation.secondaryPhone || '7010024251'),
      contactEmail: options?.contactEmail || currentQuotation.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM',
      approvedBy: options?.approvedBy || currentQuotation.approvedBy || 'BALRAVI',
      managingDirector: options?.managingDirector || currentQuotation.managingDirector || 'K JEYANTHI',
      managingDirectorPhone: options?.managingDirectorPhone || currentQuotation.managingDirectorPhone || '7010128898',
      bankAccountName: options?.bankAccountName || currentQuotation.bankAccountName || 'VIDEEP SOLAR SYSTEMS',
      bankAccountNumber: options?.bankAccountNumber || currentQuotation.bankAccountNumber || '1748010000000750',
      bankName: options?.bankName || currentQuotation.bankName || 'KARUR VYSYA BANK',
      bankIfscCode: options?.bankIfscCode || currentQuotation.bankIfscCode || 'KVBL0001748',
      bankBranch: options?.bankBranch || currentQuotation.bankBranch || 'SARAVANAMPATTI, COIMBATORE',
      paymentTerms: options?.paymentTerms || currentQuotation.paymentTerms || '20% Advance, 70% Prior to Material Dispatch, 10% Post Net-Metering',
      deliveryTerms: options?.deliveryTerms || currentQuotation.deliveryTerms,
      warrantyTerms: options?.warrantyTerms || currentQuotation.warrantyTerms,
      validityDays: options?.validityDays || currentQuotation.validityDays || 15,
      companyProfileSnapshot: options?.companyProfileSnapshot || currentQuotation.companyProfileSnapshot,
      page3ProductDetails: options?.page3ProductDetails || currentQuotation.page3ProductDetails,
      isCurrentVersion: true,
      approvalHistory: [
        ...(currentQuotation.approvalHistory || []),
        {
          action: 'SUBMITTED_FOR_ADMIN_APPROVAL',
          status: 'PENDING_ADMIN_APPROVAL',
          byUserId: currentUser.uid,
          byUserName: currentUser.name,
          timestamp: now,
          version: nextVersion,
          ...(revisionNotes ? { remarks: revisionNotes } : {}),
        },
      ],
      approvalRemarks: '',
      rejectionReason: '',
      items: calculation.items,
      subtotal: calculation.subtotal,
      discount: calculation.totalDiscount,
      totalDiscount: calculation.totalDiscount,
      taxableAmount: calculation.taxableAmount,
      tax: calculation.totalTax,
      totalTax: calculation.totalTax,
      grandTotal: calculation.grandTotal,
      subsidyAmountEstimated: calculation.subsidyAmountEstimated,
      nationalSubsidy: calculation.subsidyAmountEstimated,
      customerNetPayable: calculation.customerNetPayable,
      netCost: calculation.customerNetPayable,
      pdfUrl: `organizations/${orgId}/quotations/${currentQuotation.id}/${pdfFileName}`,
      pdfStorageUrl: `organizations/${orgId}/quotations/${currentQuotation.id}/${pdfFileName}`,
      notes: revisionNotes 
        ? `${currentQuotation.notes ? currentQuotation.notes + '\n' : ''}v${nextVersion}: ${revisionNotes}` 
        : currentQuotation.notes,
      updatedAt: now,
    };

    await updateDoc(quoteRef, JSON.parse(JSON.stringify(updatedQuotation)));

    if (currentQuotation.leadId) {
      await updateDoc(doc(db, 'leads', currentQuotation.leadId), {
        quotationVersion: nextVersion,
        quotationStatus: 'PENDING_ADMIN_APPROVAL',
        adminApprovalStatus: 'PENDING',
        workflowStage: 'PENDING_ADMIN_APPROVAL',
        updatedAt: now,
      });
    }

    // Notify Owner/Admin of the revised submission
    try {
      await notificationService.notifyAdminQuotationSubmitted(
        updatedQuotation,
        currentUser.name,
        orgId
      );
    } catch (notifErr) {
      console.warn('Could not dispatch Admin revision notification:', notifErr);
    }

    return updatedQuotation;
  },

  /**
   * Real-Time Synchronization: Subscribe to a specific quotation
   */
  subscribeToQuotation(
    quotationId: string,
    onUpdate: (quotation: Quotation | null) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const qRef = doc(db, 'quotations', quotationId);
    return onSnapshot(
      qRef,
      (snap) => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        onUpdate({ id: snap.id, ...snap.data() } as Quotation);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  /**
   * Action: Record Customer Acceptance (Sales Person handling lead, Admin, or Manager)
   * Strictly verifies Admin Approval before recording customer acceptance.
   */
  async recordCustomerAcceptance(
    quotationId: string,
    status: 'CUSTOMER_APPROVED' | 'CUSTOMER_REJECTED' | 'REVISION_REQUESTED',
    currentUser: { uid: string; name: string; role?: string },
    options?: { confirmationMethod?: string; evidenceNote?: string }
  ): Promise<Quotation> {
    if (currentUser.role && !['SALES', 'ADMIN', 'MANAGER', 'TELECALLING'].includes(currentUser.role)) {
      throw new Error(`Unauthorized: Role '${currentUser.role}' cannot record Customer Acceptance.`);
    }

    const qRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(qRef);
    if (!snap.exists()) throw new Error('Quotation not found.');

    const quote = { id: snap.id, ...snap.data() } as Quotation;
    const isAdminApproved = quote.adminApprovalStatus === 'APPROVED' || quote.status === 'APPROVED' || quote.status === 'SENT';
    if (!isAdminApproved) {
      throw new Error('Cannot record customer response: Quotation must be Admin Approved first.');
    }
    if (quote.isCurrentVersion === false) {
      throw new Error('Cannot record customer response on an outdated quotation version.');
    }

    const now = new Date().toISOString();
    const updates: any = {
      customerAcceptanceStatus: status,
      customerAcceptanceDetails: {
        status,
        recordedBy: currentUser.uid,
        recordedByName: currentUser.name,
        recordedAt: now,
        method: options?.confirmationMethod || 'WHATSAPP_CONFIRMATION',
        notes: options?.evidenceNote || 'Customer acceptance recorded by sales person',
      },
      updatedAt: now,
    };

    if (status === 'CUSTOMER_APPROVED') {
      updates.status = 'ACCEPTED';
    } else if (status === 'CUSTOMER_REJECTED') {
      updates.status = 'REJECTED';
    }

    await updateDoc(qRef, updates);

    if (quote.leadId) {
      const leadRef = doc(db, 'leads', quote.leadId);
      await updateDoc(leadRef, {
        customerAcceptanceStatus: status,
        workflowStage: status === 'CUSTOMER_APPROVED' ? 'CUSTOMER_ACCEPTED' : 'LEAD_NURTURING',
        updatedAt: now,
      });
    }

    return { ...quote, ...updates };
  },

  /**
   * Action: Accept Proposal and Prepare Final Sales Order in one unified step
   * Automatically records customer approval and creates the Final Sales Order.
   */
  async acceptAndPrepareSalesOrder(
    quotationId: string,
    currentUser: { uid: string; name: string; role?: string },
    options?: { confirmationMethod?: string; evidenceNote?: string }
  ): Promise<{ salesOrderId: string; salesOrderNumber: string; quotation: Quotation }> {
    const acceptedQuote = await this.recordCustomerAcceptance(
      quotationId,
      'CUSTOMER_APPROVED',
      currentUser,
      options
    );

    const result = await this.createFinalSalesOrder(acceptedQuote.id, currentUser);
    return {
      salesOrderId: result.salesOrderId,
      salesOrderNumber: result.quotation.salesOrderNumber || '',
      quotation: result.quotation,
    };
  },

  /**
   * Action: Create Final Sales Order (Sales Person handling lead, Admin, or Manager)
   */
  async createFinalSalesOrder(
    quotationId: string,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<{ salesOrderId: string; quotation: Quotation }> {
    if (currentUser.role && !['SALES', 'ADMIN', 'MANAGER', 'TELECALLING'].includes(currentUser.role)) {
      throw new Error(`Unauthorized: Role '${currentUser.role}' cannot create Final Sales Orders.`);
    }

    const qRef = doc(db, 'quotations', quotationId);
    const snap = await getDoc(qRef);
    if (!snap.exists()) throw new Error('Quotation not found.');

    const quote = { id: snap.id, ...snap.data() } as Quotation;
    if (quote.adminApprovalStatus !== 'APPROVED' && quote.status !== 'APPROVED' && quote.status !== 'ACCEPTED') {
      throw new Error('Cannot create Final Sales Order: Quotation is not Admin Approved.');
    }
    if (quote.customerAcceptanceStatus !== 'CUSTOMER_APPROVED' && quote.status !== 'ACCEPTED') {
      throw new Error('Cannot create Final Sales Order: Customer approval has not been recorded.');
    }

    const now = new Date().toISOString();
    const year = new Date().getFullYear();
    const rand = Math.floor(1000 + Math.random() * 9000);
    const orderNumber = `SO-${year}-${rand}`;
    const soDocRef = doc(collection(db, 'sales_orders'));

    const salesOrder = {
      id: soDocRef.id,
      orderNumber,
      quotationId: quote.id,
      quotationNumber: quote.quotationNumber,
      leadId: quote.leadId,
      customerId: quote.customerId,
      customerName: quote.customerName,
      customerPhone: quote.customerPhone,
      customerEmail: quote.customerEmail,
      installationAddress: quote.installationAddress || quote.customerAddress,
      organizationId: quote.organizationId || DEFAULT_ORGANIZATION_ID,
      plantCapacityKw: quote.proposedCapacityKw || 5,
      grandTotal: quote.grandTotal,
      netPayable: quote.customerNetPayable || quote.netCost,
      status: 'CONFIRMED',
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
      createdAt: now,
      updatedAt: now,
    };

    await setDoc(soDocRef, JSON.parse(JSON.stringify(salesOrder)));

    await updateDoc(qRef, {
      salesOrderId: soDocRef.id,
      salesOrderNumber: orderNumber,
      status: 'FINAL_ORDER_CREATED',
      updatedAt: now,
    });

    if (quote.leadId) {
      await updateDoc(doc(db, 'leads', quote.leadId), {
        salesOrderId: soDocRef.id,
        salesOrderNumber: orderNumber,
        workflowStage: 'FINAL_ORDER_CREATED',
        updatedAt: now,
      });
    }

    return { salesOrderId: soDocRef.id, quotation: { ...quote, salesOrderId: soDocRef.id, salesOrderNumber: orderNumber } };
  },
};
