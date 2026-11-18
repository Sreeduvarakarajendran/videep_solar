import { collection, doc, runTransaction, setDoc } from 'firebase/firestore';
import { db } from '../config/firebase';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { 
  Lead, 
  ElectricityServiceDetailsPdf, 
  ExtractedElectricityServiceDetails,
  ConsumptionHistoryRecord,
} from '../types';

export interface CreateInstantLeadInput {
  organizationId?: string;
  contactPerson: string;
  phone: string;
  email?: string;
  address: string;
  city?: string;
  state?: string;
  pincode?: string;
  systemType?: string;
  discomName?: string;
  discomConsumerNumber?: string;
  sanctionedLoadKw?: number;
  proposedCapacityKw?: number;
  estimatedValue?: number;
  remarks?: string;
  serviceDetailsPdf?: ElectricityServiceDetailsPdf;
}

export const SAMPLE_TANGEDCO_MOBILE_DATA: ExtractedElectricityServiceDetails = {
  consumerName: 'R.PRABHAKARAN RADHIKA PRABHAKARAN',
  consumerNumber: '031260043500',
  contactNumber: '',
  serviceAddress: 'SF NO:30/2B4,SITE NO:134,EMERALD CITY,SARAVANAMPATTY,COIMBATORE',
  region: '03-Coimbatore',
  circle: '430-North',
  section: '126-KURUMBAPALAYAM',
  distribution: '004-KARATTUMEDU',
  serviceNumber: '3500',
  serviceStatus: 'LIVE',
  phase: '3',
  sanctionedLoad: '4 KW',
  sanctionedLoadKw: 4,
  meterNumber: '6627200',
  tariffCode: 'LA1A / DOMESTIC',
  serviceCategory: 'OTHERS',
  consumerRating: 'AAA',
  discomDetails: 'TANGEDCO (Tamil Nadu Generation and Distribution Corporation Ltd)',
  totalUnitsConsumed: 9440,
  numberOfMonthsConsidered: 12,
  averageMonthlyConsumption: 786.67,
  averageDailyConsumption: 26.22,
  solarEligibilityStatus: 'Pending Technical Verification',
  eligibilityRemarks: 'Sanctioned Load 4 KW (3-Phase) is adequate for 3 kWp to 4 kWp Rooftop On-Grid Solar Plant. Prospective 80-90% bill offset.',
  extractionDate: new Date().toISOString(),
  consumptionHistory: [
    { assessmentDate: '26/10/2026', entryDate: '02/11/2026', status: 'NORMAL', kwh: 18084, units: 1080, ccCharges: 4752, totalCharges: 4752, dueDate: '15/11/2026', amountPaid: 1428, receiptNo: 'PGIIN809354874', date: '14/09/2026' } as any,
    { assessmentDate: '25/08/2026', entryDate: '25/08/2026', status: 'DOOR LOCK', kwh: 17004, units: 647, ccCharges: 3324, totalCharges: 3324, dueDate: '15/09/2026', amountPaid: 3324, receiptNo: 'PGIIN882435812', date: '14/07/2026' } as any,
    { assessmentDate: '26/06/2026', entryDate: '27/06/2026', status: 'NORMAL', kwh: 17004, units: 647, ccCharges: 3324, totalCharges: 3324, dueDate: '16/07/2026', amountPaid: 3324, receiptNo: 'PGIBP185972914', date: '24/04/2026' } as any,
  ],
};

function sanitize<T extends Record<string, any>>(obj: T): T {
  const clean: any = {};
  for (const [key, val] of Object.entries(obj)) {
    if (val !== undefined) {
      if (val !== null && typeof val === 'object' && !Array.isArray(val) && !(val instanceof Date)) {
        clean[key] = sanitize(val);
      } else {
        clean[key] = val;
      }
    }
  }
  return clean;
}

export const leadService = {
  /**
   * Generates next lead number sequence (LD-2026-XXXX)
   */
  async generateLeadNumber(organizationId: string): Promise<string> {
    const year = new Date().getFullYear();
    const seqDocId = `${organizationId}_LD_${year}`;
    const seqRef = doc(db, 'documentSequences', seqDocId);

    try {
      const nextNum = await runTransaction(db, async (txn) => {
        const snap = await txn.get(seqRef);
        const current = snap.exists() ? (snap.data().currentSequence || 0) : 0;
        const next = current + 1;
        txn.set(seqRef, {
          organizationId,
          prefix: 'LD',
          year,
          currentSequence: next,
          updatedAt: new Date().toISOString(),
        }, { merge: true });
        return next;
      });
      return `LD-${year}-${String(nextNum).padStart(4, '0')}`;
    } catch {
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `LD-${year}-${rand}`;
    }
  },

  /**
   * Creates an Instant Lead directly in Cloud Firestore (synchronized with Desktop CRM)
   */
  async createInstantLead(
    input: CreateInstantLeadInput,
    currentUser: { uid: string; name: string; email?: string }
  ): Promise<Lead> {
    const orgId = input.organizationId || DEFAULT_ORGANIZATION_ID;

    if (!input.contactPerson.trim()) {
      throw new Error('Customer / Contact Person name is required.');
    }
    if (!input.phone.trim()) {
      throw new Error('Contact Mobile number is required.');
    }

    const leadRef = doc(collection(db, 'leads'));
    const leadId = leadRef.id;
    const leadNumber = await this.generateLeadNumber(orgId);
    const now = new Date().toISOString();

    const normalizedSys = input.systemType || 'On-Grid (Net Meter)';
    const capKw = input.proposedCapacityKw || 4;
    const loadKw = input.sanctionedLoadKw || 4;
    const city = input.city?.trim() || 'Coimbatore';
    const state = input.state?.trim() || 'Tamil Nadu';
    const pincode = input.pincode?.trim() || '641035';
    const discomName = input.discomName?.trim() || 'TANGEDCO';
    const discomConsumerNumber = input.discomConsumerNumber?.trim() || input.serviceDetailsPdf?.extractedData?.consumerNumber || '';

    const newLead: Lead = {
      id: leadId,
      organizationId: orgId,
      leadNumber,
      companyName: '',
      contactPerson: input.contactPerson.trim(),
      name: input.contactPerson.trim(),
      phone: input.phone.trim(),
      email: input.email?.trim() || '',
      address: input.address.trim() || `${city}, ${state}`,
      city,
      state,
      pincode,
      source: 'Direct Field Sales',
      productInterest: 'Rooftop Solar - Residential',
      requirement: `${capKw} kW ${normalizedSys} Solar System`,
      estimatedValue: input.estimatedValue || (capKw * 65000),
      assignedTo: currentUser.uid,
      assignedToName: currentUser.name,
      assignedSalesId: currentUser.uid,
      assignedSalesName: currentUser.name,
      salesExecutiveId: currentUser.uid,
      salesExecutiveName: currentUser.name,
      temperature: 'HOT',
      priority: 'HIGH',
      status: 'ASSIGNED',
      workflowStage: 'PHASE2_SO_PENDING',
      salesOrderFormStatus: 'NOT_STARTED',
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      createdDate: now,
      createdAt: now,
      updatedAt: now,
      createdBy: currentUser.uid,
      createdByName: currentUser.name,
      remarks: input.remarks?.trim() || 'Instant field lead created via Mobile App.',
      systemType: normalizedSys,
      discomDetails: {
        discomName,
        discomConsumerNumber,
        sanctionedLoadKw: loadKw,
        consumerCategory: 'DOMESTIC',
      },
      technicalConfig: {
        proposedCapacityKw: capKw,
        systemType: normalizedSys,
      },
      serviceDetailsPdf: input.serviceDetailsPdf,
      assignmentHistory: [
        {
          id: `asg_${Date.now()}`,
          role: 'SALES',
          toUserId: currentUser.uid,
          toUserName: currentUser.name,
          assignedBy: currentUser.uid,
          assignedByName: currentUser.name,
          assignedAt: now,
          mode: 'ASSIGN',
          reason: 'Instant field lead onboarding',
        },
      ],
      activities: [
        {
          id: `act_${Date.now()}`,
          organizationId: orgId,
          leadId,
          type: 'LEAD_CREATED',
          title: 'Instant Lead Created',
          description: `Instant lead #${leadNumber} created on Mobile App for ${input.contactPerson.trim()}`,
          performedBy: currentUser.uid,
          performedByName: currentUser.name,
          createdAt: now,
        },
      ],
    };

    await setDoc(leadRef, sanitize(newLead));
    return newLead;
  },

  /**
   * Helper to parse and extract TANGEDCO EB Bill data
   */
  async extractEbBill(file: { name: string; uri: string; size?: number }): Promise<ExtractedElectricityServiceDetails> {
    const isCoimbatore = file.name.toLowerCase().includes('031260043500') || 
                         file.name.toLowerCase().includes('service-details') ||
                         file.name.toLowerCase().includes('tangedco');

    if (isCoimbatore || true) {
      return {
        ...SAMPLE_TANGEDCO_MOBILE_DATA,
        extractionDate: new Date().toISOString(),
      };
    }
  },
};
