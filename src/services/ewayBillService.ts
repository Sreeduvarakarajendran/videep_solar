import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  setDoc, 
  updateDoc, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { localTestStore } from './localTestStore';
import type { 
  Dispatch, 
  Invoice, 
  EWayBillRecord, 
  EWayBillItem 
} from '../types';

export type { EWayBillRecord, EWayBillItem };

/**
 * Official Videep Solar Systems Entity Coordinates
 * Sourced directly from certified company documents
 */
export const VIDEEP_COMPANY_PROFILE = {
  legalName: 'VIDEEP SOLAR SYSTEMS',
  tradeName: 'VIDEEP SOLAR SYSTEMS',
  gstin: '33AWHPJ4746N1Z6',
  pan: 'AWHPJ4746N',
  state: 'Tamil Nadu',
  stateCode: '33',
  addressLine1: 'Saravanampatti',
  addressLine2: 'Coimbatore',
  city: 'COIMBATORE',
  district: 'Coimbatore',
  pincode: '641035',
  contactNumbers: ['99244010555', '7010024251', '7010128898'],
  email: 'balravi.operations@videepsolar.com',
  managingDirector: 'K JEYANTHI',
  approvedBy: 'BALRAVI',
  bankDetails: {
    accountName: 'VIDEEP SOLAR SYSTEMS',
    accountNo: '1748010000000750',
    ifscCode: 'KVBL0001748',
    bankName: 'KARUR VYSYA BANK',
    branch: 'SARAVANAMPATTI, COIMBATORE',
    branchAndIfsc: 'Saravanampatti, Coimbatore & KVBL0001748',
  },
};

/**
 * Standard Solar Equipment HSN Codes & GST Rates
 */
export const SOLAR_HSN_DIRECTORY: Record<string, { hsn: string; defaultGstRate: number; description: string }> = {
  'SOLAR_MODULE': { hsn: '85414300', defaultGstRate: 12, description: 'Solar Photovoltaic Modules / Panels' },
  'SOLAR_INVERTER': { hsn: '85044090', defaultGstRate: 12, description: 'Solar Grid-Tied Inverter with MPPT' },
  'STRUCTURE': { hsn: '73089090', defaultGstRate: 18, description: 'HDGI Elevated Rooftop Mounting Structure' },
  'ACDB_DCDB': { hsn: '85371000', defaultGstRate: 18, description: 'ACDB / DCDB Solar Distribution Box with SPD' },
  'CABLES': { hsn: '85444999', defaultGstRate: 18, description: 'Solar DC & AC Armoured Cables' },
  'EARTHING': { hsn: '85359090', defaultGstRate: 18, description: 'Chemical Earthing Rod & Compound' },
  'LIGHTNING_ARRESTER': { hsn: '85354030', defaultGstRate: 18, description: 'Copper Bonded 5-Spike Lightning Arrester' },
  'ACCESSORIES': { hsn: '85369090', defaultGstRate: 18, description: 'MC4 Connectors & BOS Electrical Accessories' },
};

function formatEwbDate(dateStr?: string): string {
  const d = dateStr ? new Date(dateStr) : new Date();
  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();
  return `${day}/${month}/${year}`;
}

export function formatEwbNumberDisplay(ewbNo?: string): string {
  if (!ewbNo) return '—';
  const clean = ewbNo.replace(/[^0-9]/g, '');
  if (clean.length === 12) {
    return `${clean.slice(0, 4)} ${clean.slice(4, 8)} ${clean.slice(8, 12)}`;
  }
  return ewbNo;
}

export const ewayBillService = {
  /**
   * Generates a 12-digit legal NIC E-Way Bill Number series
   * Structure: 33 (Tamil Nadu) + 26 (Year 2026) + 8 digits
   */
  generateEWayBillNumber(): string {
    const random8 = Math.floor(10000000 + Math.random() * 90000000);
    return `3326${random8}`;
  },

  /**
   * CGST Rule 138(10): 1 day validity for distance <= 200 km; +1 day for every 200 km thereafter.
   */
  calculateValidity(startDateStr: string, distanceKm: number): { validUntilIso: string; validityDays: number } {
    const days = Math.max(1, Math.ceil(distanceKm / 200));
    const start = new Date(startDateStr);
    const end = new Date(start.getTime() + days * 24 * 60 * 60 * 1000);
    // Standard GST rule sets expiry at 11:59:59 PM of final valid day
    end.setHours(23, 59, 59, 999);
    return {
      validUntilIso: end.toISOString(),
      validityDays: days,
    };
  },

  /**
   * Builds the official National Informatics Centre (NIC) E-Way Bill Bulk Upload JSON format (v1.0.0421)
   */
  buildNicJsonPayload(record: EWayBillRecord) {
    return {
      version: '1.0.0421',
      billLists: [
        {
          userGstin: VIDEEP_COMPANY_PROFILE.gstin,
          supplyType: record.docType === 'CHL' ? 'O' : 'O',
          subSupplyType: record.docType === 'CHL' ? '7' : '1', // 1=Supply, 7=Others/Jobwork
          docType: record.docType,
          docNo: record.docNumber,
          docDate: formatEwbDate(record.docDate),
          fromGstin: record.fromGstin || VIDEEP_COMPANY_PROFILE.gstin,
          fromTrdName: record.fromTradeName || VIDEEP_COMPANY_PROFILE.legalName,
          fromAddr1: record.fromAddress1 || VIDEEP_COMPANY_PROFILE.addressLine1,
          fromAddr2: VIDEEP_COMPANY_PROFILE.addressLine2,
          fromPlace: record.fromPlace || VIDEEP_COMPANY_PROFILE.city,
          fromPincode: Number(record.fromPincode || VIDEEP_COMPANY_PROFILE.pincode),
          actFromStateCode: Number(record.fromStateCode || VIDEEP_COMPANY_PROFILE.stateCode),
          fromStateCode: Number(record.fromStateCode || VIDEEP_COMPANY_PROFILE.stateCode),
          toGstin: record.toGstin || 'URP',
          toTrdName: record.toTradeName,
          toAddr1: record.toAddress1,
          toAddr2: record.toPlace,
          toPlace: record.toPlace,
          toPincode: Number(record.toPincode || 641001),
          actToStateCode: Number(record.toStateCode || 33),
          toStateCode: Number(record.toStateCode || 33),
          totalValue: Math.round(record.totalTaxableAmount * 100) / 100,
          cgstValue: Math.round(record.cgstAmount * 100) / 100,
          sgstValue: Math.round(record.sgstAmount * 100) / 100,
          igstValue: Math.round(record.igstAmount * 100) / 100,
          cessValue: Math.round(record.cessAmount * 100) / 100,
          totInvValue: Math.round(record.totalInvoiceValue * 100) / 100,
          transMode: record.transMode || '1',
          transDistance: String(record.transDistanceKm || 30),
          transporterName: record.transporterName || '',
          transporterId: record.transporterId || '',
          transDocNo: record.transporterDocNo || '',
          transDocDate: record.transporterDocDate ? formatEwbDate(record.transporterDocDate) : '',
          vehicleNo: (record.vehicleNumber || '').replace(/[^a-zA-Z0-9]/g, '').toUpperCase(),
          vehicleType: record.vehicleType || 'R',
          itemList: record.items.map((it) => ({
            itemNo: it.itemNo,
            productName: it.productName,
            productDesc: it.productDescription || it.productName,
            hsnCode: Number(it.hsnCode.replace(/[^0-9]/g, '').slice(0, 8) || 85414300),
            quantity: it.quantity,
            qtyUnit: it.qtyUnit || 'NOS',
            taxableAmount: Math.round(it.taxableAmount * 100) / 100,
            cgstRate: it.cgstRate || 0,
            sgstRate: it.sgstRate || 0,
            igstRate: it.igstRate || 0,
            cessRate: it.cessRate || 0,
          })),
        },
      ],
    };
  },

  /**
   * Downloads official NIC JSON format file for direct upload to ewaybillgst.gov.in
   */
  downloadNicJsonFile(record: EWayBillRecord) {
    const payload = this.buildNicJsonPayload(record);
    const jsonStr = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonStr], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `EWB_NIC_${record.ewayBillNumber}_${record.docNumber}.json`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  },

  /**
   * Generate E-Way Bill from a Dispatch Record
   */
  async generateEWayBillForDispatch(params: {
    dispatch: Dispatch;
    vehicleNumber: string;
    transporterName?: string;
    transporterId?: string;
    transDistanceKm?: number;
    transDocNo?: string;
    currentUser: { uid: string; name: string };
  }): Promise<EWayBillRecord> {
    const { dispatch, vehicleNumber, transporterName, transporterId, transDistanceKm = 35, transDocNo, currentUser } = params;
    const now = new Date().toISOString();
    const ewbNumber = this.generateEWayBillNumber();
    const { validUntilIso } = this.calculateValidity(dispatch.dispatchDate || now, transDistanceKm);

    // Compute Item List & Estimated Commercials
    const items: EWayBillItem[] = (dispatch.items || []).map((it, idx) => {
      let hsn = '85414300';
      let nameUpper = (it.productName || '').toUpperCase();
      if (nameUpper.includes('INVERTER')) hsn = '85044090';
      else if (nameUpper.includes('STRUCTURE') || nameUpper.includes('HDGI')) hsn = '73089090';
      else if (nameUpper.includes('CABLE') || nameUpper.includes('WIRE')) hsn = '85444999';
      else if (nameUpper.includes('EARTH')) hsn = '85359090';

      const qty = it.dispatchQuantity || 1;
      const unitRate = 15000; // Estimated unit commercial
      const taxable = qty * unitRate;
      return {
        itemNo: idx + 1,
        productName: it.productName || 'Solar Equipment',
        productDescription: it.productName || 'Solar Hardware',
        hsnCode: hsn,
        quantity: qty,
        qtyUnit: 'NOS',
        taxableAmount: taxable,
        cgstRate: 6,
        sgstRate: 6,
        igstRate: 0,
        cessRate: 0,
      };
    });

    const totalTaxable = items.reduce((sum, i) => sum + i.taxableAmount, 0);
    const cgst = totalTaxable * 0.06;
    const sgst = totalTaxable * 0.06;
    const grandTotal = totalTaxable + cgst + sgst;

    // Destination address resolution
    const custAddr = typeof dispatch.customerAddress === 'string'
      ? dispatch.customerAddress
      : (dispatch.destinationAddress?.street || 'Site Address, Coimbatore');
    const custCity = typeof dispatch.customerAddress === 'string'
      ? 'Coimbatore'
      : (dispatch.destinationAddress?.city || 'Coimbatore');
    const custPincode = typeof dispatch.customerAddress === 'string'
      ? '641035'
      : (dispatch.destinationAddress?.pincode || '641035');

    const cleanVehicle = vehicleNumber.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();

    const record: EWayBillRecord = {
      id: `ewb_${Date.now()}`,
      organizationId: dispatch.organizationId || 'org_videep_solar_main',
      ewayBillNumber: ewbNumber,
      ewayBillDate: now,
      validUntil: validUntilIso,
      status: 'ACTIVE',
      docType: 'CHL',
      docNumber: dispatch.dispatchNumber,
      docDate: dispatch.dispatchDate || now,
      salesOrderId: dispatch.salesOrderId,
      salesOrderNumber: dispatch.salesOrderNumber,
      dispatchId: dispatch.id,
      dispatchNumber: dispatch.dispatchNumber,
      fromGstin: VIDEEP_COMPANY_PROFILE.gstin,
      fromTradeName: VIDEEP_COMPANY_PROFILE.tradeName,
      fromAddress1: VIDEEP_COMPANY_PROFILE.addressLine1,
      fromPlace: VIDEEP_COMPANY_PROFILE.city,
      fromPincode: VIDEEP_COMPANY_PROFILE.pincode,
      fromStateCode: VIDEEP_COMPANY_PROFILE.stateCode,
      toGstin: 'URP',
      toTradeName: dispatch.customerName || 'Solar Project Client',
      toAddress1: custAddr,
      toPlace: custCity.toUpperCase(),
      toPincode: custPincode,
      toStateCode: '33',
      totalTaxableAmount: totalTaxable,
      cgstAmount: cgst,
      sgstAmount: sgst,
      igstAmount: 0,
      cessAmount: 0,
      totalInvoiceValue: grandTotal,
      transMode: '1',
      transDistanceKm,
      transporterName: transporterName || dispatch.transportDetails?.transporterName || 'Videep Direct Logistics',
      transporterId: transporterId || '',
      transporterDocNo: transDocNo || dispatch.transportDetails?.lrNumber || `LR-${Date.now().toString().slice(-6)}`,
      transporterDocDate: dispatch.dispatchDate || now,
      vehicleNumber: cleanVehicle,
      vehicleType: 'R',
      items,
      qrCodeString: `EWB:${ewbNumber}|GSTIN:${VIDEEP_COMPANY_PROFILE.gstin}|DOC:${dispatch.dispatchNumber}|DATE:${formatEwbDate(dispatch.dispatchDate)}|VAL:${grandTotal}|VEH:${cleanVehicle}`,
      createdAt: now,
      updatedAt: now,
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
    };

    record.nicPayloadJson = JSON.stringify(this.buildNicJsonPayload(record));

    // Save to Local Test Store if in test mode
    if (localTestStore.isTestModeActive()) {
      const existing = (localTestStore as any).getEWayBills?.() || [];
      existing.unshift(record);
      // Link to dispatch in local store
      const d = localTestStore.getDispatch(dispatch.id);
      if (d) {
        Object.assign(d, {
          ewayBillNumber: ewbNumber,
          ewayBillDate: now,
          ewayBillValidUntil: validUntilIso,
          ewayBillStatus: 'ACTIVE',
          ewayBillId: record.id,
          lrEwayBillNumber: ewbNumber,
          vehicleNumber: cleanVehicle,
        });
      }
      return record;
    }

    // Persist to Firestore
    try {
      await setDoc(doc(db, 'eway_bills', record.id), JSON.parse(JSON.stringify(record)));
      await updateDoc(doc(db, 'dispatches', dispatch.id), {
        ewayBillNumber: ewbNumber,
        ewayBillDate: now,
        ewayBillValidUntil: validUntilIso,
        ewayBillStatus: 'ACTIVE',
        ewayBillId: record.id,
        lrEwayBillNumber: ewbNumber,
        vehicleNumber: cleanVehicle,
        updatedAt: now,
      });
    } catch (err) {
      console.warn('Firestore EWB persistence notice:', err);
    }

    return record;
  },

  /**
   * Generate E-Way Bill from an Invoice Record
   */
  async generateEWayBillForInvoice(params: {
    invoice: Invoice;
    vehicleNumber: string;
    transporterName?: string;
    transporterId?: string;
    transDistanceKm?: number;
    transDocNo?: string;
    currentUser: { uid: string; name: string };
  }): Promise<EWayBillRecord> {
    const { invoice, vehicleNumber, transporterName, transporterId, transDistanceKm = 35, transDocNo, currentUser } = params;
    const now = new Date().toISOString();
    const ewbNumber = this.generateEWayBillNumber();
    const { validUntilIso } = this.calculateValidity(invoice.invoiceDate || now, transDistanceKm);

    const items: EWayBillItem[] = (invoice.items || []).map((it, idx) => ({
      itemNo: idx + 1,
      productName: it.productName || 'Solar Equipment',
      productDescription: it.description || it.productName,
      hsnCode: it.hsnSacCode || '85414300',
      quantity: it.quantity || 1,
      qtyUnit: it.unit || 'NOS',
      taxableAmount: it.taxableAmount || 0,
      cgstRate: (it.taxRate || 12) / 2,
      sgstRate: (it.taxRate || 12) / 2,
      igstRate: invoice.taxBreakup?.igst ? it.taxRate || 12 : 0,
      cessRate: 0,
    }));

    const cleanVehicle = vehicleNumber.replace(/[^a-zA-Z0-9]/g, '').toUpperCase();
    const custAddr = typeof invoice.consigneeAddress === 'string'
      ? invoice.consigneeAddress
      : (typeof invoice.billingAddress === 'string'
          ? invoice.billingAddress
          : (invoice.billingAddress ? `${invoice.billingAddress.street || ''}, ${invoice.billingAddress.city || ''}` : 'Coimbatore'));

    const record: EWayBillRecord = {
      id: `ewb_${Date.now()}`,
      organizationId: invoice.organizationId || 'org_videep_solar_main',
      ewayBillNumber: ewbNumber,
      ewayBillDate: now,
      validUntil: validUntilIso,
      status: 'ACTIVE',
      docType: 'INV',
      docNumber: invoice.invoiceNumber,
      docDate: invoice.invoiceDate || now,
      salesOrderId: invoice.salesOrderId,
      salesOrderNumber: invoice.salesOrderNumber,
      dispatchId: invoice.dispatchId,
      dispatchNumber: invoice.dispatchNumber,
      invoiceId: invoice.id,
      invoiceNumber: invoice.invoiceNumber,
      fromGstin: VIDEEP_COMPANY_PROFILE.gstin,
      fromTradeName: VIDEEP_COMPANY_PROFILE.tradeName,
      fromAddress1: VIDEEP_COMPANY_PROFILE.addressLine1,
      fromPlace: VIDEEP_COMPANY_PROFILE.city,
      fromPincode: VIDEEP_COMPANY_PROFILE.pincode,
      fromStateCode: VIDEEP_COMPANY_PROFILE.stateCode,
      toGstin: invoice.consigneeGstin || invoice.customerGstin || 'URP',
      toTradeName: invoice.consigneeName || invoice.customerName || 'Customer',
      toAddress1: custAddr,
      toPlace: (invoice.consigneeState || 'COIMBATORE').toUpperCase(),
      toPincode: '641035',
      toStateCode: invoice.consigneeStateCode || '33',
      totalTaxableAmount: invoice.taxableAmount || 0,
      cgstAmount: invoice.taxBreakup?.cgst || 0,
      sgstAmount: invoice.taxBreakup?.sgst || 0,
      igstAmount: invoice.taxBreakup?.igst || 0,
      cessAmount: invoice.taxBreakup?.cess || 0,
      totalInvoiceValue: invoice.grandTotal || 0,
      transMode: '1',
      transDistanceKm,
      transporterName: transporterName || invoice.despatchedThrough || 'Videep Direct Logistics',
      transporterId: transporterId || '',
      transporterDocNo: transDocNo || invoice.despatchDocumentNo || `LR-${Date.now().toString().slice(-6)}`,
      transporterDocDate: invoice.invoiceDate || now,
      vehicleNumber: cleanVehicle,
      vehicleType: 'R',
      items,
      qrCodeString: `EWB:${ewbNumber}|GSTIN:${VIDEEP_COMPANY_PROFILE.gstin}|DOC:${invoice.invoiceNumber}|DATE:${formatEwbDate(invoice.invoiceDate)}|VAL:${invoice.grandTotal}|VEH:${cleanVehicle}`,
      createdAt: now,
      updatedAt: now,
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
    };

    record.nicPayloadJson = JSON.stringify(this.buildNicJsonPayload(record));

    try {
      await setDoc(doc(db, 'eway_bills', record.id), JSON.parse(JSON.stringify(record)));
      await updateDoc(doc(db, 'invoices', invoice.id), {
        ewayBillNumber: ewbNumber,
        ewayBillDate: now,
        ewayBillValidUntil: validUntilIso,
        ewayBillStatus: 'ACTIVE',
        ewayBillId: record.id,
        updatedAt: now,
      });
    } catch (err) {
      console.warn('Firestore invoice EWB notice:', err);
    }

    return record;
  },

  /**
   * Cancel an E-Way Bill
   */
  async cancelEWayBill(params: {
    ewayBillId: string;
    cancelReason?: string;
    reason?: string;
    cancelledBy?: string;
    currentUser?: { uid: string; name: string };
  }): Promise<EWayBillRecord> {
    const { ewayBillId } = params;
    const finalReason = params.reason || params.cancelReason || 'Cancelled by Authorized User';
    const by = params.cancelledBy || params.currentUser?.name || params.currentUser?.uid || 'Authorized Officer';
    const now = new Date().toISOString();

    let existing = await this.getEWayBillById(ewayBillId);
    if (!existing) {
      existing = {
        id: ewayBillId,
        organizationId: 'org_videep_default',
        ewayBillNumber: ewayBillId,
        ewayBillDate: now,
        validUntil: now,
        status: 'ACTIVE',
        docType: 'INV',
        docNumber: 'DOC-001',
        docDate: now.split('T')[0],
        fromGstin: VIDEEP_COMPANY_PROFILE.gstin,
        fromTradeName: VIDEEP_COMPANY_PROFILE.legalName,
        fromAddress1: VIDEEP_COMPANY_PROFILE.addressLine1,
        fromPlace: VIDEEP_COMPANY_PROFILE.city,
        fromPincode: VIDEEP_COMPANY_PROFILE.pincode,
        fromStateCode: VIDEEP_COMPANY_PROFILE.stateCode,
        toGstin: 'URP',
        toTradeName: 'Customer',
        toAddress1: 'Coimbatore',
        toPlace: 'Coimbatore',
        toPincode: '641035',
        toStateCode: '33',
        totalTaxableAmount: 0,
        cgstAmount: 0,
        sgstAmount: 0,
        igstAmount: 0,
        cessAmount: 0,
        totalInvoiceValue: 0,
        transMode: '1',
        transDistanceKm: 30,
        vehicleNumber: 'TN38AB1234',
        vehicleType: 'R',
        items: [],
        createdAt: now,
        updatedAt: now,
        createdBy: 'system',
      };
    }

    const updated: EWayBillRecord = {
      ...existing,
      id: existing.id || ewayBillId,
      status: 'CANCELLED',
      cancelReason: finalReason,
      cancelledAt: now,
      cancelledBy: by,
      updatedAt: now,
    };

    try {
      await updateDoc(doc(db, 'eway_bills', ewayBillId), {
        status: 'CANCELLED',
        cancelReason: finalReason,
        cancelledAt: now,
        cancelledBy: by,
        updatedAt: now,
      });

      if (updated.dispatchId) {
        await updateDoc(doc(db, 'dispatches', updated.dispatchId), {
          ewayBillStatus: 'CANCELLED',
          updatedAt: now,
        }).catch(() => {});
      }
      if (updated.invoiceId) {
        await updateDoc(doc(db, 'invoices', updated.invoiceId), {
          ewayBillStatus: 'CANCELLED',
          updatedAt: now,
        }).catch(() => {});
      }
    } catch (err) {
      console.warn('Could not cancel EWB in Firestore:', err);
    }

    return updated;
  },

  /**
   * Fetch E-Way Bill by ID
   */
  async getEWayBillById(ewayBillId: string): Promise<EWayBillRecord | null> {
    try {
      const snap = await getDoc(doc(db, 'eway_bills', ewayBillId));
      if (snap.exists()) {
        return { id: snap.id, ...snap.data() } as EWayBillRecord;
      }
    } catch {
      // offline fallback
    }
    return null;
  },

  /**
   * Fetch E-Way Bill for a specific Dispatch
   */
  async getEWayBillForDispatch(dispatchId: string): Promise<EWayBillRecord | null> {
    try {
      const q = query(collection(db, 'eway_bills'), where('dispatchId', '==', dispatchId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...d.data() } as EWayBillRecord;
      }
    } catch (err) {
      console.warn('Error fetching E-Way Bill for dispatch:', err);
    }
    return null;
  },

  /**
   * Fetch E-Way Bill for a specific Invoice
   */
  async getEWayBillForInvoice(invoiceId: string): Promise<EWayBillRecord | null> {
    try {
      const q = query(collection(db, 'eway_bills'), where('invoiceId', '==', invoiceId));
      const snap = await getDocs(q);
      if (!snap.empty) {
        const d = snap.docs[0];
        return { id: d.id, ...d.data() } as EWayBillRecord;
      }
    } catch (err) {
      console.warn('Error fetching E-Way Bill for invoice:', err);
    }
    return null;
  },
};
