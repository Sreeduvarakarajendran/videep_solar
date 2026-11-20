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
  deleteDoc,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../lib/firebase';
import { notificationService } from './notificationService';
import { auditService } from './auditService';
import { localTestStore } from './localTestStore';
import { geocodingService } from './geocodingService';
import { sanitizeLeadNumber, sanitizeText } from '../lib/sanitizer';
import type { 
  Lead, 
  LeadStatus, 
  LeadWorkflowStage,
  TelecallingCallStatus,
  TelecallingDetails,
  SalesPersonGps,
  GeoLocationRecord,
  AssignmentHistoryEntry,
  LeadTemperature, 
  LeadPriority, 
  FollowUp, 
  FollowUpStatus, 
  Customer, 
  Opportunity, 
  ActivityTimelineItem, 
  CRMDashboardStats,
  SalesOrderFormData,
  SalesOrderFormStatus,
  SiteSurveyChecklistData,
  SiteSurveyFormStatus,
  LeadTransferRecord,
  Quotation,
  SalesOrder,
  Invoice,
  AuditLog
} from '../types';

export const ALLOWED_SYSTEM_TYPES = [
  'Off-Grid (Battery Only)',
  'Solar Heater',
  'Solar Street Light',
  'Heat Pump',
  'On-Grid (Net Meter)',
  'Hybrid (Battery + Grid)',
] as const;

export function normalizeSystemType(raw?: string): string {
  const clean = (raw || '').trim();
  if (!clean) return '';
  const upper = clean.toUpperCase();
  if (upper === 'ON_GRID' || upper === 'ON-GRID' || upper === 'ON GRID') return 'On-Grid (Net Meter)';
  if (upper === 'OFF_GRID' || upper === 'OFF-GRID' || upper === 'OFF GRID') return 'Off-Grid (Battery Only)';
  if (upper === 'HYBRID') return 'Hybrid (Battery + Grid)';
  const exact = ALLOWED_SYSTEM_TYPES.find(t => t.toLowerCase() === clean.toLowerCase());
  return exact || clean;
}

export function validateMandatoryLeadFields(input: {
  contactPerson?: string;
  phone?: string;
  address?: string;
  city?: string;
  state?: string;
  systemType?: string;
  technicalConfig?: Lead['technicalConfig'];
  discomDetails?: Lead['discomDetails'];
}): { valid: boolean; errors: string[]; normalizedSystemType: string } {
  const errors: string[] = [];

  if (!input.contactPerson?.trim()) {
    errors.push('Contact person name is required.');
  }
  if (!input.phone?.trim()) {
    errors.push('Primary phone number is required.');
  }

  const normalizedSys = normalizeSystemType(input.systemType || (input.technicalConfig?.systemType as string));
  if (!normalizedSys) {
    errors.push('System Type is mandatory.');
  } else if (!ALLOWED_SYSTEM_TYPES.some(t => t.toLowerCase() === normalizedSys.toLowerCase())) {
    errors.push(`Invalid System Type "${normalizedSys}". Allowed types: ${ALLOWED_SYSTEM_TYPES.join(', ')}.`);
  }

  const hasCity = Boolean(input.city?.trim());
  const hasState = Boolean(input.state?.trim());
  if (!hasCity) {
    errors.push('Location City is mandatory.');
  }
  if (!hasState) {
    errors.push('Location State is mandatory.');
  }

  const discomName = input.discomDetails?.discomName?.trim();
  if (!discomName) {
    errors.push('DISCOM name is mandatory.');
  }

  return {
    valid: errors.length === 0,
    errors,
    normalizedSystemType: normalizedSys,
  };
}

export const PERMITTED_LEAD_TRANSITIONS: Record<LeadStatus, LeadStatus[]> = {
  NEW: ['ASSIGNED', 'CONTACTED', 'LOST', 'CLOSED'],
  ASSIGNED: ['CONTACTED', 'FOLLOW_UP', 'QUALIFIED', 'LOST', 'CLOSED'],
  CONTACTED: ['FOLLOW_UP', 'QUALIFIED', 'LOST', 'CLOSED'],
  FOLLOW_UP: ['CONTACTED', 'QUALIFIED', 'LOST', 'CLOSED'],
  QUALIFIED: ['OPPORTUNITY', 'WON', 'LOST', 'CLOSED'],
  OPPORTUNITY: ['WON', 'LOST', 'CLOSED'],
  WON: ['CLOSED'],
  LOST: ['CLOSED', 'NEW', 'ASSIGNED'],
  CLOSED: ['NEW'],
};

export function isPermittedTransition(from: LeadStatus, to: LeadStatus): boolean {
  if (from === to) return true;
  const allowed = PERMITTED_LEAD_TRANSITIONS[from];
  return allowed ? allowed.includes(to) : true;
}

export interface CreateLeadInput {
  organizationId: string;
  companyName?: string;
  contactPerson: string;
  phone: string;
  altPhone?: string;
  email?: string;
  address: string;
  city: string;
  state: string;
  pincode: string;
  source: Lead['source'];
  productInterest: string;
  requirement: string;
  estimatedValue: number;
  assignedTo?: string;
  assignedToName?: string;
  assignedToEmail?: string;
  temperature: LeadTemperature;
  priority: LeadPriority;
  status?: LeadStatus;
  workflowStage?: LeadWorkflowStage;
  systemType?: string;
  remarks?: string;
  salesOrderForm?: SalesOrderFormData;
  salesOrderFormStatus?: SalesOrderFormStatus;
  serviceDetailsPdf?: Lead['serviceDetailsPdf'];
  discomDetails?: Lead['discomDetails'];
  technicalConfig?: Lead['technicalConfig'];
  surveyDetails?: Lead['surveyDetails'];
  regulatoryConfig?: Lead['regulatoryConfig'];
  ebConsumerName?: string;
  ebServiceNumber?: string;
  customerDisplayName?: string;
  ebBillDocumentReference?: string;
  nameSource?: 'EB_BILL' | 'MANUAL';
  nameVerified?: boolean;
}

export interface ExternalLeadPayload {
  organizationId: string;
  sourceName?: string;
  externalId?: string;
  contactPerson?: string;
  name?: string;
  companyName?: string;
  phone?: string;
  mobile?: string;
  altPhone?: string;
  email?: string;
  address?: string;
  city?: string;
  district?: string;
  state?: string;
  pincode?: string;
  systemType?: string;
  discomName?: string;
  discomConsumerNumber?: string;
  sanctionedLoadKw?: number;
  proposedCapacityKw?: number;
  estimatedValue?: number;
  productInterest?: string;
  requirement?: string;
  remarks?: string;
}

export interface CreateFollowUpInput {
  organizationId: string;
  leadId: string;
  leadName?: string;
  leadPhone?: string;
  leadCompany?: string;
  assignedTo: string;
  assignedToName?: string;
  type: FollowUp['type'];
  scheduledAt: string;
  remarks?: string;
}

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

export const crmService = {
  /**
   * Atomic document numbering generation e.g. LD-2024-0001, CUST-2024-0001, OPP-2024-0001
   */
  async generateDocumentNumber(organizationId: string, prefix: 'LD' | 'CUST' | 'OPP'): Promise<string> {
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
      // Fallback in case document sequence transaction has contention
      const rand = Math.floor(1000 + Math.random() * 9000);
      return `${prefix}-${year}-${rand}`;
    }
  },

  // =========================================================================
  // LEAD MANAGEMENT
  // =========================================================================

  /**
   * Create a new Lead with strict mandatory validation (System Type, Location, DISCOM)
   * and automatic routing into the Telecalling Queue.
   */
  async createLead(
    input: CreateLeadInput, 
    user: { uid: string; name: string }
  ): Promise<Lead> {
    const validation = validateMandatoryLeadFields(input);
    if (!validation.valid) {
      throw new Error(`Lead validation failed: ${validation.errors.join(' ')}`);
    }

    const now = new Date().toISOString();
    const initialStage: LeadWorkflowStage = input.workflowStage || (input.assignedTo ? 'SALES_ASSIGNED' : 'TELECALLING');
    const initialStatus: LeadStatus = input.assignedTo ? 'ASSIGNED' : (input.status || 'NEW');

    const initialTelecalling: TelecallingDetails = {
      callStatus: input.assignedTo ? 'QUALIFIED' : 'NOT_CALLED',
      assignedSalespersonId: input.assignedTo || undefined,
      assignedSalespersonName: input.assignedToName || undefined,
      handoffAt: input.assignedTo ? now : undefined,
      selfHandled: false,
      callCount: 0,
    };

    const initialHistory: AssignmentHistoryEntry[] = input.assignedTo && input.assignedToName
      ? [{
          id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
          role: 'SALES',
          toUserId: input.assignedTo,
          toUserName: input.assignedToName,
          assignedBy: user.uid,
          assignedByName: user.name,
          assignedAt: now,
          mode: 'ASSIGN',
          reason: 'Assigned during lead creation',
        }]
      : [];

    if (localTestStore.isTestModeActive()) {
      const created = localTestStore.createLead({
        ...input,
        systemType: validation.normalizedSystemType,
        technicalConfig: {
          ...(input.technicalConfig || {}),
          systemType: validation.normalizedSystemType,
        },
        workflowStage: initialStage,
        telecallingDetails: initialTelecalling,
        customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
        assignmentHistory: initialHistory,
        assignedToName: input.assignedToName || input.assignedTo,
        assignedToEmail: input.assignedToEmail,
        salesExecutiveId: input.assignedTo || undefined,
        salesExecutiveName: input.assignedToName || undefined,
        createdBy: user.uid,
      });

      try {
        if (initialStage === 'TELECALLING') {
          await notificationService.notifyNewLeadToTelecalling({
            organizationId: created.organizationId,
            leadId: created.id,
            leadNumber: created.leadNumber,
            customerName: created.contactPerson,
            systemType: created.systemType,
            location: `${created.city}, ${created.state}`,
          });
        } else if (created.assignedTo) {
          await notificationService.notifyLeadAssigned({
            organizationId: created.organizationId,
            recipientUserId: created.assignedTo,
            leadNumber: created.leadNumber,
            customerName: created.contactPerson,
            leadId: created.id,
          });
        }
      } catch {
        // Non-blocking
      }
      return created;
    }

    const leadRef = doc(collection(db, 'leads'));
    const leadId = leadRef.id;
    const leadNumber = await this.generateDocumentNumber(input.organizationId, 'LD');

    // Initial timeline activity
    const initialActivity: ActivityTimelineItem = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: input.organizationId,
      leadId,
      type: 'LEAD_CREATED',
      title: 'Lead Created',
      description: `Lead #${leadNumber} created for ${input.contactPerson}${input.companyName ? ` (${input.companyName})` : ''} • Stage: ${initialStage}`,
      performedBy: user.uid,
      performedByName: user.name,
      createdAt: now,
    };

    const activities: ActivityTimelineItem[] = [initialActivity];

    if (input.assignedTo && input.assignedToName) {
      activities.unshift({
        id: `act_${Date.now() + 1}_${Math.random().toString(36).substring(2, 7)}`,
        organizationId: input.organizationId,
        leadId,
        type: 'LEAD_ASSIGNED',
        title: 'Lead Assigned',
        description: `Lead assigned to ${input.assignedToName}`,
        performedBy: user.uid,
        performedByName: user.name,
        createdAt: now,
      });
    }

    const lead: Lead = {
      id: leadId,
      organizationId: input.organizationId,
      leadNumber,
      companyName: input.companyName || '',
      contactPerson: input.contactPerson,
      name: input.customerDisplayName || input.ebConsumerName || input.contactPerson,
      customerDisplayName: input.customerDisplayName || input.ebConsumerName || input.contactPerson,
      ebConsumerName: input.ebConsumerName,
      ebServiceNumber: input.ebServiceNumber,
      ebBillDocumentReference: input.ebBillDocumentReference,
      nameSource: input.nameSource || (input.ebConsumerName ? 'EB_BILL' : 'MANUAL'),
      nameVerified: input.nameVerified !== undefined ? input.nameVerified : !!input.ebConsumerName,
      phone: input.phone,
      altPhone: input.altPhone || '',
      email: input.email || '',
      address: input.address,
      city: input.city,
      state: input.state,
      pincode: input.pincode,
      source: input.source,
      productInterest: input.productInterest,
      requirement: input.requirement,
      estimatedValue: Number(input.estimatedValue) || 0,
      assignedTo: input.assignedTo || '',
      assignedToName: input.assignedToName || '',
      assignedToEmail: input.assignedToEmail || '',
      salesExecutiveId: input.assignedTo || undefined,
      salesExecutiveName: input.assignedToName || undefined,
      temperature: input.temperature || 'WARM',
      priority: input.priority || 'MEDIUM',
      status: initialStatus,
      workflowStage: initialStage,
      telecallingDetails: initialTelecalling,
      customerAcceptanceStatus: 'AWAITING_CUSTOMER_RESPONSE',
      assignmentHistory: initialHistory,
      createdDate: now,
      remarks: input.remarks || '',
      systemType: validation.normalizedSystemType,
      salesOrderForm: input.salesOrderForm,
      salesOrderFormStatus: input.salesOrderFormStatus || (input.salesOrderForm ? 'DRAFT' : 'NOT_STARTED'),
      serviceDetailsPdf: input.serviceDetailsPdf,
      discomDetails: input.discomDetails,
      technicalConfig: {
        ...(input.technicalConfig || {}),
        systemType: validation.normalizedSystemType,
      },
      surveyDetails: input.surveyDetails,
      regulatoryConfig: input.regulatoryConfig,
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
      activities,
    };

    await setDoc(leadRef, sanitizeData(lead));

    try {
      await auditService.logAction({
        organizationId: lead.organizationId,
        userId: user.uid,
        userName: user.name,
        action: 'LEAD_CREATE',
        module: 'CRM',
        recordId: lead.id,
        recordNumber: lead.leadNumber,
        details: `Created lead ${lead.leadNumber} (${lead.contactPerson || lead.companyName})`,
        newData: sanitizeData(lead),
      });
    } catch {
      // Non-blocking audit log
    }

    try {
      if (initialStage === 'TELECALLING') {
        await notificationService.notifyNewLeadToTelecalling({
          organizationId: lead.organizationId,
          leadId: lead.id,
          leadNumber: lead.leadNumber,
          customerName: lead.contactPerson,
          systemType: lead.systemType,
          location: `${lead.city}, ${lead.state}`,
        });
      } else if (lead.assignedTo) {
        await notificationService.notifyLeadAssigned({
          organizationId: lead.organizationId,
          recipientUserId: lead.assignedTo,
          leadNumber: lead.leadNumber,
          customerName: lead.contactPerson,
          leadId: lead.id,
        });
      }
    } catch {
      // Non-blocking notification
    }

    // Also persist initial activity in top-level activities collection for multi-entity reporting
    try {
      const actRef = doc(db, 'activities', initialActivity.id);
      await setDoc(actRef, sanitizeData(initialActivity));
    } catch {
      // Activity persistence in top-level collection is non-blocking
    }

    return lead;
  },

  /**
   * Unified External Lead Integration Ingestion
   * Maps external webhook/portal/ad payloads into the canonical Lead model with identical mandatory validation.
   */
  async ingestExternalLead(
    payload: ExternalLeadPayload,
    systemActor: { uid: string; name: string } = { uid: 'system_integration', name: 'External Lead Integration' }
  ): Promise<Lead> {
    const contactPerson = (payload.contactPerson || payload.name || '').trim();
    const phone = (payload.phone || payload.mobile || '').trim();
    const city = (payload.city || payload.district || '').trim();
    const state = (payload.state || '').trim();
    const address = (payload.address || city).trim();

    const mappedInput: CreateLeadInput = {
      organizationId: payload.organizationId,
      companyName: payload.companyName?.trim(),
      contactPerson,
      phone,
      altPhone: payload.altPhone?.trim(),
      email: payload.email?.trim(),
      address,
      city: city || address,
      state,
      pincode: (payload.pincode || '').trim(),
      source: (payload.sourceName as Lead['source']) || 'Website',
      productInterest: payload.productInterest || 'Rooftop Solar PV Plant',
      requirement: payload.requirement || `External inquiry${payload.externalId ? ` (#${payload.externalId})` : ''}`,
      estimatedValue: Number(payload.estimatedValue) || 500000,
      temperature: 'WARM',
      priority: 'MEDIUM',
      status: 'NEW',
      workflowStage: 'TELECALLING',
      systemType: payload.systemType,
      remarks: payload.remarks,
      discomDetails: {
        discomName: payload.discomName?.trim(),
        discomConsumerNumber: payload.discomConsumerNumber?.trim(),
        sanctionedLoadKw: payload.sanctionedLoadKw,
      },
      technicalConfig: {
        proposedCapacityKw: payload.proposedCapacityKw || 5,
        systemType: payload.systemType,
      },
    };

    return await this.createLead(mappedInput, systemActor);
  },

  /**
   * Fetch all leads for an organization with optional status / query filtering
   */
  async getLeads(organizationId: string, includeDeleted: boolean = false): Promise<Lead[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getLeads(includeDeleted);
    }
    const leadsRef = collection(db, 'leads');
    const q = query(leadsRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    let leads = snap.docs.map(d => {
      const data = d.data() as Lead;
      const isManual = data.nameSource === 'MANUAL';
      const verifiedEbName = data.ebConsumerName?.trim() || data.serviceDetailsPdf?.extractedData?.consumerName?.trim();
      const resolvedName = isManual
        ? (data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '')
        : (verifiedEbName || data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '');

      return {
        ...data,
        id: d.id,
        leadNumber: sanitizeLeadNumber(data.leadNumber || d.id),
        companyName: sanitizeText(data.companyName),
        contactPerson: sanitizeText(isManual ? (data.contactPerson || resolvedName) : (verifiedEbName || data.contactPerson || resolvedName)),
        name: sanitizeText(resolvedName || data.name || data.contactPerson),
        customerDisplayName: sanitizeText(resolvedName),
        ebConsumerName: sanitizeText(verifiedEbName || data.ebConsumerName),
        remarks: sanitizeText(data.remarks),
      } as Lead;
    });

    if (!includeDeleted) {
      leads = leads.filter(l => !l.isDeleted);
    }
    
    // Sort in memory by createdAt descending
    return leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Fetch deleted leads in the Recycle Bin (Admin-only)
   */
  async getDeletedLeads(organizationId: string): Promise<Lead[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getDeletedLeads();
    }
    const all = await this.getLeads(organizationId, true);
    return all.filter(l => Boolean(l.isDeleted));
  },

  /**
   * Fetch single lead by ID
   */
  async getLeadById(leadId: string): Promise<Lead | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getLead(leadId);
    }
    const docRef = doc(db, 'leads', leadId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data() as Lead;
    const isManual = data.nameSource === 'MANUAL';
    const verifiedEbName = data.ebConsumerName?.trim() || data.serviceDetailsPdf?.extractedData?.consumerName?.trim();
    const resolvedName = isManual
      ? (data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '')
      : (verifiedEbName || data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '');

    return {
      ...data,
      id: snap.id,
      leadNumber: sanitizeLeadNumber(data.leadNumber || snap.id),
      companyName: sanitizeText(data.companyName),
      contactPerson: sanitizeText(isManual ? (data.contactPerson || resolvedName) : (verifiedEbName || data.contactPerson || resolvedName)),
      name: sanitizeText(resolvedName || data.name || data.contactPerson),
      customerDisplayName: sanitizeText(resolvedName),
      ebConsumerName: sanitizeText(verifiedEbName || data.ebConsumerName),
      remarks: sanitizeText(data.remarks),
    } as Lead;
  },

  /**
   * Real-time Firestore listener for all organization leads (Desktop <-> Mobile live sync)
   */
  subscribeToLeads(
    organizationId: string,
    onUpdate: (leads: Lead[]) => void,
    onError?: (err: Error) => void,
    includeDeleted: boolean = false
  ): Unsubscribe {
    if (localTestStore.isTestModeActive()) {
      onUpdate(localTestStore.getLeads(includeDeleted));
      return () => {};
    }
    const qRef = query(collection(db, 'leads'), where('organizationId', '==', organizationId));
    return onSnapshot(
      qRef,
      (snap) => {
        let list = snap.docs.map((d) => {
          const data = d.data() as Lead;
          const isManual = data.nameSource === 'MANUAL';
          const verifiedEbName = data.ebConsumerName?.trim() || data.serviceDetailsPdf?.extractedData?.consumerName?.trim();
          const resolvedName = isManual
            ? (data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '')
            : (verifiedEbName || data.customerDisplayName?.trim() || data.contactPerson?.trim() || data.name?.trim() || '');

          return {
            ...data,
            id: d.id,
            leadNumber: sanitizeLeadNumber(data.leadNumber || d.id),
            companyName: sanitizeText(data.companyName),
            contactPerson: sanitizeText(isManual ? (data.contactPerson || resolvedName) : (verifiedEbName || data.contactPerson || resolvedName)),
            name: sanitizeText(resolvedName || data.name || data.contactPerson),
            customerDisplayName: sanitizeText(resolvedName),
            ebConsumerName: sanitizeText(verifiedEbName || data.ebConsumerName),
            remarks: sanitizeText(data.remarks),
          } as Lead;
        });
        if (!includeDeleted) {
          list = list.filter(l => !l.isDeleted);
        }
        list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        onUpdate(list);
      },
      (err) => {
        console.error('subscribeToLeads error:', err);
        if (onError) onError(err);
      }
    );
  },

  /**
   * Real-time Firestore listener for single lead detail updates
   */
  subscribeToLead(
    leadId: string,
    onUpdate: (lead: Lead | null) => void,
    onError?: (err: Error) => void
  ): Unsubscribe {
    if (localTestStore.isTestModeActive()) {
      onUpdate(localTestStore.getLead(leadId));
      return () => {};
    }
    return onSnapshot(
      doc(db, 'leads', leadId),
      (snap) => {
        if (!snap.exists()) {
          onUpdate(null);
          return;
        }
        const data = snap.data() as Lead;
        onUpdate({
          ...data,
          id: snap.id,
          leadNumber: sanitizeLeadNumber(data.leadNumber || snap.id),
          companyName: sanitizeText(data.companyName),
          contactPerson: sanitizeText(data.contactPerson),
          name: sanitizeText(data.name),
          remarks: sanitizeText(data.remarks),
        } as Lead);
      },
      (err) => {
        if (onError) onError(err);
      }
    );
  },

  /**
   * Update lead fields
   */
  async updateLead(
    leadId: string, 
    updates: Partial<Lead>, 
    user: { uid: string; name: string }
  ): Promise<void> {
    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
      return;
    }
    const docRef = doc(db, 'leads', leadId);
    const now = new Date().toISOString();

    let existingLead: Lead | null = null;
    try {
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        existingLead = snap.data() as Lead;
      }
    } catch {
      // Non-blocking
    }

    await updateDoc(docRef, sanitizeData({
      ...updates,
      updatedAt: now,
    }));

    // If customer name was changed, record audit log
    if (existingLead && updates.contactPerson && existingLead.contactPerson !== updates.contactPerson) {
      try {
        await auditService.logAction({
          organizationId: updates.organizationId || existingLead.organizationId,
          userId: user.uid,
          userName: user.name,
          action: 'CUSTOMER_NAME_UPDATE',
          module: 'CRM',
          recordId: leadId,
          recordNumber: existingLead.leadNumber,
          details: `Customer name updated from "${existingLead.contactPerson}" to "${updates.contactPerson}" (Source: ${updates.nameSource || 'MANUAL'})`,
          previousData: { contactPerson: existingLead.contactPerson, nameSource: existingLead.nameSource },
          newData: { contactPerson: updates.contactPerson, nameSource: updates.nameSource || 'MANUAL' },
        });
      } catch {
        // Non-blocking
      }
    }

    // Synchronize linked customer record if customerId exists
    const customerId = updates.customerId || existingLead?.customerId;
    if (customerId && (updates.contactPerson || updates.customerDisplayName)) {
      try {
        await this.updateCustomer(customerId, {
          name: updates.customerDisplayName || updates.contactPerson,
          contactPerson: updates.contactPerson,
          customerDisplayName: updates.customerDisplayName || updates.contactPerson,
          ebConsumerName: updates.ebConsumerName,
          ebServiceNumber: updates.ebServiceNumber,
          ebBillDocumentReference: updates.ebBillDocumentReference,
          nameSource: updates.nameSource,
          nameVerified: updates.nameVerified,
        });
      } catch {
        // Non-blocking
      }
    }

    // If remarks or important fields were modified, log an activity
    if (updates.remarks) {
      await this.addLeadActivity(leadId, updates.organizationId || '', {
        type: 'REMARKS',
        title: 'Remarks Updated',
        description: `Remarks updated: ${updates.remarks}`,
        performedBy: user.uid,
        performedByName: user.name,
      });
    }
  },

  /**
   * Assign or Reassign Lead to Salesperson
   */
  async assignLead(
    leadId: string, 
    assignedTo: string, 
    assignedToName: string, 
    user: { uid: string; name: string; role?: string },
    assignedToEmail?: string
  ): Promise<void> {
    if (user.role === 'SALES' || user.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Sales and Technical users cannot assign or reassign leads to other users.');
    }

    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const newStatus: LeadStatus = lead.status === 'NEW' ? 'ASSIGNED' : lead.status;
    const resolvedEmail = assignedToEmail?.trim().toLowerCase() || lead.assignedToEmail || undefined;

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, {
        assignedTo,
        assignedToName,
        assignedToEmail: resolvedEmail,
        salesExecutiveId: assignedTo || undefined,
        salesExecutiveName: assignedToName || undefined,
        status: newStatus,
        workflowStage: lead.workflowStage === 'TELECALLING' || !lead.workflowStage ? 'SALES_ASSIGNED' : lead.workflowStage,
        updatedAt: now,
      });

      await this.addLeadActivity(leadId, lead.organizationId, {
        type: 'LEAD_ASSIGNED',
        title: 'Lead Assigned',
        description: `Lead assigned to ${assignedToName}`,
        performedBy: user.uid,
        performedByName: user.name,
      });
      return;
    }

    await updateDoc(doc(db, 'leads', leadId), sanitizeData({
      assignedTo,
      assignedToName,
      assignedToEmail: resolvedEmail,
      salesExecutiveId: assignedTo || undefined,
      salesExecutiveName: assignedToName || undefined,
      status: newStatus,
      workflowStage: lead.workflowStage === 'TELECALLING' || !lead.workflowStage ? 'SALES_ASSIGNED' : lead.workflowStage,
      updatedAt: now,
    }));

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'LEAD_ASSIGNED',
      title: 'Lead Assigned',
      description: `Lead assigned to ${assignedToName}`,
      performedBy: user.uid,
      performedByName: user.name,
    });
  },

  /**
   * Telecalling Workflow: Log call outcome, complete personal details, and optionally schedule follow-up
   */
  async logTelecallingActivity(
    leadId: string,
    payload: {
      callStatus: TelecallingCallStatus;
      callRemarks?: string;
      contactPerson?: string;
      phone?: string;
      altPhone?: string;
      email?: string;
      address?: string;
      city?: string;
      state?: string;
      pincode?: string;
      followUpDate?: string;
      followUpType?: FollowUp['type'];
    },
    user: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (user.role && !['ADMIN', 'MANAGER', 'TELECALLING'].includes(user.role)) {
      throw new Error('Unauthorized: Only Telecalling, Manager, or Admin users can execute telecalling workflow updates.');
    }

    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const prevTelecalling = lead.telecallingDetails || { callStatus: 'NOT_CALLED', callCount: 0 };
    const updatedTelecalling: TelecallingDetails = {
      ...prevTelecalling,
      callStatus: payload.callStatus,
      lastCalledAt: now,
      callRemarks: payload.callRemarks?.trim() || prevTelecalling.callRemarks,
      telecallerId: user.uid,
      telecallerName: user.name,
      callCount: (prevTelecalling.callCount || 0) + 1,
    };

    const newStatus: LeadStatus =
      payload.callStatus === 'DISQUALIFIED'
        ? 'LOST'
        : payload.followUpDate
          ? 'FOLLOW_UP'
          : payload.callStatus === 'QUALIFIED'
            ? 'QUALIFIED'
            : payload.callStatus === 'CONNECTED'
              ? 'CONTACTED'
              : lead.status;

    const updates: Partial<Lead> = {
      telecallingDetails: updatedTelecalling,
      contactPerson: payload.contactPerson?.trim() || lead.contactPerson,
      phone: payload.phone?.trim() || lead.phone,
      altPhone: payload.altPhone !== undefined ? payload.altPhone.trim() : lead.altPhone,
      email: payload.email !== undefined ? payload.email.trim() : lead.email,
      address: payload.address?.trim() || lead.address,
      city: payload.city?.trim() || lead.city,
      state: payload.state?.trim() || lead.state,
      pincode: payload.pincode?.trim() || lead.pincode,
      remarks: payload.callRemarks?.trim() || lead.remarks,
      lastContactedDate: now,
      nextFollowUpDate: payload.followUpDate || lead.nextFollowUpDate,
      status: newStatus,
      workflowStage: lead.workflowStage || 'TELECALLING',
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
    } else {
      await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    }

    if (payload.followUpDate) {
      try {
        await this.createFollowUp({
          organizationId: lead.organizationId,
          leadId,
          leadName: updates.contactPerson || lead.contactPerson,
          leadPhone: updates.phone || lead.phone,
          leadCompany: lead.companyName,
          assignedTo: user.uid,
          assignedToName: user.name,
          type: payload.followUpType || 'Call',
          scheduledAt: payload.followUpDate,
          remarks: payload.callRemarks || 'Telecalling scheduled follow-up',
        }, user);
      } catch {
        // Non-blocking
      }
    }

    const act = await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'CALL',
      title: `Telecalling Update: ${payload.callStatus}`,
      description: `${user.name} logged call (${payload.callStatus})${payload.callRemarks ? ` — "${payload.callRemarks}"` : ''}`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    return { ...lead, ...updates, activities: [act, ...(lead.activities || [])].slice(0, 30) };
  },

  /**
   * Telecalling Workflow: Assign lead to a Sales Person with full history & notification
   */
  async assignLeadToSalesFromTelecalling(
    leadId: string,
    salesUserId: string,
    salesUserName: string,
    user: { uid: string; name: string; role?: string },
    notes?: string,
    salesUserEmail?: string
  ): Promise<Lead> {
    if (user.role && !['ADMIN', 'MANAGER', 'TELECALLING'].includes(user.role)) {
      throw new Error('Unauthorized: Only Telecalling, Manager, or Admin users can assign leads to Sales.');
    }
    if (!salesUserId) throw new Error('Please select a Sales Person.');

    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const historyEntry: AssignmentHistoryEntry = {
      id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      role: 'SALES',
      fromUserId: lead.assignedTo || undefined,
      fromUserName: lead.assignedToName || undefined,
      toUserId: salesUserId,
      toUserName: salesUserName,
      assignedBy: user.uid,
      assignedByName: user.name,
      assignedAt: now,
      mode: 'ASSIGN',
      reason: notes || 'Assigned by Telecalling to Sales Person',
    };

    const updatedTelecalling: TelecallingDetails = {
      ...(lead.telecallingDetails || { callStatus: 'QUALIFIED' }),
      callStatus: lead.telecallingDetails?.callStatus === 'NOT_CALLED' ? 'QUALIFIED' : (lead.telecallingDetails?.callStatus || 'QUALIFIED'),
      telecallerId: lead.telecallingDetails?.telecallerId || user.uid,
      telecallerName: lead.telecallingDetails?.telecallerName || user.name,
      selfHandled: false,
      assignedSalespersonId: salesUserId,
      assignedSalespersonName: salesUserName,
      handoffAt: now,
    };

    const updates: Partial<Lead> = {
      assignedTo: salesUserId,
      assignedToName: salesUserName,
      assignedToEmail: salesUserEmail?.trim().toLowerCase() || undefined,
      salesExecutiveId: salesUserId,
      salesExecutiveName: salesUserName,
      status: lead.status === 'NEW' ? 'ASSIGNED' : lead.status,
      workflowStage: 'SALES_ASSIGNED',
      telecallingDetails: updatedTelecalling,
      assignmentHistory: [...(lead.assignmentHistory || []), historyEntry],
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
    } else {
      await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    }

    const act = await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'LEAD_ASSIGNED',
      title: 'Assigned to Sales Person',
      description: `${user.name} (Telecalling) assigned Lead #${lead.leadNumber} to ${salesUserName}.${notes ? ` Notes: ${notes}` : ''}`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    try {
      await notificationService.notifyLeadAssigned({
        organizationId: lead.organizationId,
        recipientUserId: salesUserId,
        leadNumber: lead.leadNumber,
        customerName: lead.contactPerson || lead.name || 'Customer',
        leadId: lead.id,
      });
    } catch {
      // Non-blocking
    }

    return { ...lead, ...updates, activities: [act, ...(lead.activities || [])].slice(0, 30) };
  },

  /**
   * Telecalling Workflow: Select Self-Handling (same Telecalling user executes Sales Person stages)
   */
  async selectTelecallerSelfHandling(
    leadId: string,
    user: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (user.role && !['ADMIN', 'MANAGER', 'TELECALLING'].includes(user.role)) {
      throw new Error('Unauthorized: Only Telecalling, Manager, or Admin users can select self-handling.');
    }

    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const historyEntry: AssignmentHistoryEntry = {
      id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      role: 'SALES_SELF_HANDLED',
      fromUserId: lead.assignedTo || undefined,
      fromUserName: lead.assignedToName || undefined,
      toUserId: user.uid,
      toUserName: user.name,
      assignedBy: user.uid,
      assignedByName: user.name,
      assignedAt: now,
      mode: 'SELF_HANDLE',
      reason: 'Telecalling selected self-handling to execute Sales Person workflow',
    };

    const updatedTelecalling: TelecallingDetails = {
      ...(lead.telecallingDetails || { callStatus: 'QUALIFIED' }),
      callStatus: lead.telecallingDetails?.callStatus === 'NOT_CALLED' ? 'QUALIFIED' : (lead.telecallingDetails?.callStatus || 'QUALIFIED'),
      telecallerId: user.uid,
      telecallerName: user.name,
      selfHandled: true,
      selfHandledAt: now,
      assignedSalespersonId: user.uid,
      assignedSalespersonName: user.name,
      handoffAt: now,
    };

    const updates: Partial<Lead> = {
      assignedTo: user.uid,
      assignedToName: user.name,
      salesExecutiveId: user.uid,
      salesExecutiveName: user.name,
      status: lead.status === 'NEW' ? 'ASSIGNED' : lead.status,
      workflowStage: 'SALES_ASSIGNED',
      telecallingDetails: updatedTelecalling,
      assignmentHistory: [...(lead.assignmentHistory || []), historyEntry],
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
    } else {
      await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    }

    const act = await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'LEAD_ASSIGNED',
      title: 'Telecalling Self-Handling Enabled',
      description: `${user.name} selected self-handling for Lead #${lead.leadNumber} and assumed Sales Person workflow responsibilities.`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    return { ...lead, ...updates, activities: [act, ...(lead.activities || [])].slice(0, 30) };
  },

  /**
   * Sales Person Workflow: Capture & persist Sales Person GPS coordinates on the Lead
   */
  async saveSalesPersonGps(
    leadId: string,
    gps: {
      latitude: number | string;
      longitude: number | string;
      accuracyMeters?: number;
      isManual?: boolean;
      addressLabel?: string;
    },
    user: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const isSelfHandlingTelecaller =
      user.role === 'TELECALLING' &&
      Boolean(lead.telecallingDetails?.selfHandled) &&
      lead.assignedTo === user.uid;

    if (user.role && !['ADMIN', 'MANAGER', 'SALES'].includes(user.role) && !isSelfHandlingTelecaller) {
      throw new Error('Unauthorized: Only assigned Sales Person, self-handling Telecaller, Manager, or Admin can record Sales GPS coordinates.');
    }

    const latStr = String(gps.latitude ?? '').trim();
    const lngStr = String(gps.longitude ?? '').trim();
    if (!latStr || !lngStr || isNaN(Number(latStr)) || isNaN(Number(lngStr))) {
      throw new Error('Valid numeric latitude and longitude coordinates are required.');
    }

    const now = new Date().toISOString();
    const captureMethod: 'GPS' | 'MANUAL' = gps.isManual ? 'MANUAL' : 'GPS';
    const addressLabel = gps.addressLabel?.trim() || `${lead.city || ''}${lead.state ? `, ${lead.state}` : ''}`;

    // Perform reverse-geocoding of Sales GPS coordinates
    const geocodeResult = await geocodingService.reverseGeocode(Number(latStr), Number(lngStr));
    const installationAddress = geocodeResult.address;

    const salesPersonGps: SalesPersonGps = {
      latitude: Number(latStr),
      longitude: Number(lngStr),
      accuracyMeters: gps.accuracyMeters,
      capturedAt: now,
      capturedBy: user.uid,
      capturedByName: user.name,
      isManual: Boolean(gps.isManual),
      captureMethod,
      addressLabel: installationAddress || addressLabel,
    };

    const salesLocation: GeoLocationRecord = {
      latitude: Number(latStr),
      longitude: Number(lngStr),
      accuracyMeters: gps.accuracyMeters,
      capturedAt: now,
      capturedBy: user.uid,
      capturedByName: user.name,
      captureMethod,
      addressLabel: installationAddress || addressLabel,
    };

    const updates: Partial<Lead> = {
      salesPersonGps,
      salesLocation,
      installationAddress,
      installationAddressSource: 'SALES_GPS_REVERSE_GEOCODE',
      installationAddressGeocodedAt: now,
      ...(lead.salesOrderForm ? { 
        salesOrderForm: { 
          ...lead.salesOrderForm, 
          salesLocation,
          installationAddress,
        } 
      } : {}),
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
    } else {
      await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    }

    const act = await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'STATUS_CHANGE',
      title: 'Sales Person GPS Captured',
      description: `${user.name} captured site GPS coordinates (${salesPersonGps.latitude}, ${salesPersonGps.longitude}).`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    return { ...lead, ...updates, activities: [act, ...(lead.activities || [])].slice(0, 30) };
  },

  isPermittedTransition(from: LeadStatus, to: LeadStatus): boolean {
    return isPermittedTransition(from, to);
  },

  /**
   * New Workflow Gate: Quotation Preparation happens AFTER Initial Sales Order Form (and before Technical Assignment / Site Survey)
   */
  evaluateQuotationReadiness(lead: Lead): { isReady: boolean; reason?: string } {
    const p2Complete = lead.salesOrderFormStatus === 'COMPLETED' || lead.salesOrderFormStatus === 'SUBMITTED';

    if (p2Complete) {
      return { isReady: true };
    }
    return { 
      isReady: false, 
      reason: 'Initial Sales Order Form must be completed before preparing a quotation.' 
    };
  },

  async saveSalesOrderForm(
    leadId: string,
    payload: Partial<SalesOrderFormData>,
    targetStatus: SalesOrderFormStatus,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    if (targetStatus === 'COMPLETED') {
      if (!payload.solarPlantCapacity?.trim()) {
        throw new Error('Solar Plant Capacity is required on Initial Sales Order Form.');
      }
    }

    const now = new Date().toISOString();

    let reverseInstallationAddress: string | undefined = undefined;
    if (payload.salesLocation?.latitude && payload.salesLocation?.longitude) {
      try {
        const geo = await geocodingService.reverseGeocode(
          Number(payload.salesLocation.latitude),
          Number(payload.salesLocation.longitude)
        );
        if (geo.success && geo.address) {
          reverseInstallationAddress = geo.address;
        }
      } catch {
        // Fallback gracefully
      }
    }

    const salesOrderForm: SalesOrderFormData = {
      customerName: payload.customerName || lead.contactPerson || lead.name || '',
      customerContactNumber: payload.customerContactNumber || lead.phone || '',
      billingAddress: payload.billingAddress || lead.address || '',
      tnebConsumerName: payload.tnebConsumerName || '',
      tnebConsumerNumber: payload.tnebConsumerNumber || '',
      tnebRegisteredMobileNumber: payload.tnebRegisteredMobileNumber || '',
      ebSanctionedLoadAndPhase: payload.ebSanctionedLoadAndPhase || '',
      tariffCode: payload.tariffCode || '',
      averageUnitsPerMonth: payload.averageUnitsPerMonth || '',
      solarPlantCapacity: payload.solarPlantCapacity || '',
      expectedUnitsProducedPerMonth: payload.expectedUnitsProducedPerMonth || '',
      expectedBimonthlyBill: payload.expectedBimonthlyBill || '',
      panelMakeWattsAndNos: payload.panelMakeWattsAndNos || '',
      inverterMakeAndCapacity: payload.inverterMakeAndCapacity || '',
      structureRoofTop: payload.structureRoofTop || '',
      totalProjectCost: payload.totalProjectCost || '',
      subsidy: payload.subsidy || '',
      notes: payload.notes || '',
      totalUnitsConsumed: payload.totalUnitsConsumed || lead.salesOrderForm?.totalUnitsConsumed,
      numberOfMonthsConsidered: payload.numberOfMonthsConsidered || lead.salesOrderForm?.numberOfMonthsConsidered,
      solarEligibilityStatus: payload.solarEligibilityStatus || lead.salesOrderForm?.solarEligibilityStatus,
      solarEligibilityRemarks: payload.solarEligibilityRemarks || lead.salesOrderForm?.solarEligibilityRemarks,
      serviceDetailsPdfId: payload.serviceDetailsPdfId || lead.serviceDetailsPdf?.id,
      serviceDetailsPdfName: payload.serviceDetailsPdfName || lead.serviceDetailsPdf?.fileName,
      salesLocation: payload.salesLocation || lead.salesOrderForm?.salesLocation || lead.salesLocation,
      savedAt: now,
      submittedAt: targetStatus === 'COMPLETED' ? now : undefined,
      submittedBy: targetStatus === 'COMPLETED' ? currentUser.uid : undefined,
      submittedByName: targetStatus === 'COMPLETED' ? currentUser.name : undefined,
    };

    const readiness = this.evaluateQuotationReadiness({
      ...lead,
      salesOrderForm,
      salesOrderFormStatus: targetStatus,
    });

    const nextStage: LeadWorkflowStage | undefined =
      targetStatus === 'COMPLETED' && (!lead.workflowStage || ['TELECALLING', 'SALES_ASSIGNED'].includes(lead.workflowStage))
        ? 'INITIAL_SO_COMPLETED'
        : lead.workflowStage;

    const updates: Partial<Lead> = {
      salesOrderForm,
      salesOrderFormStatus: targetStatus,
      salesOrderFormUpdatedAt: now,
      ...(reverseInstallationAddress ? {
        installationAddress: reverseInstallationAddress,
        installationAddressSource: 'SALES_GPS_REVERSE_GEOCODE',
        installationAddressGeocodedAt: now,
      } : {}),
      ...(payload.salesLocation ? {
        salesLocation: payload.salesLocation,
        salesPersonGps: {
          latitude: payload.salesLocation.latitude,
          longitude: payload.salesLocation.longitude,
          accuracyMeters: payload.salesLocation.accuracyMeters,
          capturedAt: payload.salesLocation.capturedAt,
          capturedBy: payload.salesLocation.capturedBy,
          capturedByName: payload.salesLocation.capturedByName || currentUser.name,
          isManual: payload.salesLocation.captureMethod === 'MANUAL',
          captureMethod: payload.salesLocation.captureMethod,
          addressLabel: payload.salesLocation.addressLabel || '',
        },
      } : {}),
      isQuotationReady: readiness.isReady,
      workflowStage: nextStage,
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      const updated = localTestStore.updateLead(leadId, updates);
      return updated;
    }

    await setDoc(doc(db, 'leads', leadId), sanitizeData(updates), { merge: true });
    return { ...lead, ...updates };
  },

  async saveSiteSurveyChecklist(
    leadId: string,
    payload: Partial<SiteSurveyChecklistData> & { siteLocationConfirmed?: boolean },
    targetStatus: SiteSurveyFormStatus,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    // Protect submitted surveys from unauthorized modification unless Admin/Manager or explicit Revision cycle
    const isAlreadyCompleted = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED';
    const isRevisionOrAdmin =
      currentUser.role === 'ADMIN' ||
      currentUser.role === 'MANAGER' ||
      lead.workflowStage === 'REVISION_REQUESTED' ||
      lead.workflowStage === 'TECHNICAL_ASSIGNED';

    if (isAlreadyCompleted && !isRevisionOrAdmin) {
      throw new Error('Submitted Site Survey is locked. Revisions require an Admin or active Revision workflow.');
    }

    if (targetStatus === 'COMPLETED') {
      if (!payload.proposedPlantCapacity?.trim()) {
        throw new Error('Proposed Plant Capacity is required on Site Survey Checklist.');
      }
    }

    const now = new Date().toISOString();
    const siteSurveyId = lead.siteSurveyId || `srv_${lead.id}`;
    const latNum = payload.latitude !== undefined && payload.latitude !== '' ? Number(payload.latitude) : NaN;
    const lngNum = payload.longitude !== undefined && payload.longitude !== '' ? Number(payload.longitude) : NaN;
    const hasValidCoords = !isNaN(latNum) && !isNaN(lngNum) && !(latNum === 0 && lngNum === 0);
    const derivedSiteLocation: GeoLocationRecord | undefined = payload.siteLocation
      ? payload.siteLocation
      : hasValidCoords
      ? {
          latitude: latNum,
          longitude: lngNum,
          accuracyMeters: payload.gpsAccuracy,
          capturedAt: now,
          capturedBy: currentUser.uid,
          capturedByName: currentUser.name,
          captureMethod: payload.captureMethod || 'GPS',
          addressLabel: payload.location || lead.city || '',
        }
      : lead.siteLocation;

    const siteSurveyChecklist: SiteSurveyChecklistData = {
      ...(lead.siteSurveyChecklist || ({} as any)),
      ...payload,
      ...(derivedSiteLocation ? { siteLocation: derivedSiteLocation } : {}),
      savedAt: now,
      completedAt: targetStatus === 'COMPLETED' ? now : undefined,
      completedBy: targetStatus === 'COMPLETED' ? currentUser.uid : undefined,
      completedByName: targetStatus === 'COMPLETED' ? currentUser.name : undefined,
    };

    const readiness = this.evaluateQuotationReadiness({
      ...lead,
      siteSurveyChecklist,
      siteSurveyFormStatus: targetStatus,
    });

    const updates: Partial<Lead> = {
      siteSurveyId,
      siteSurveyChecklist,
      siteSurveyChecklistData: siteSurveyChecklist,
      siteSurveyFormStatus: targetStatus,
      siteSurveyStatus: targetStatus,
      siteSurveyUpdatedAt: now,
      ...(derivedSiteLocation ? {
        siteLocation: derivedSiteLocation,
        surveyDetails: {
          ...(lead.surveyDetails || {}),
          siteLatitude: derivedSiteLocation.latitude,
          siteLongitude: derivedSiteLocation.longitude,
          locationAccuracyMeters: derivedSiteLocation.accuracyMeters,
          isLocationManuallyEntered: derivedSiteLocation.captureMethod === 'MANUAL',
          locationCapturedAt: derivedSiteLocation.capturedAt,
        },
      } : {}),
      siteLocationConfirmed: payload.siteLocationConfirmed !== undefined ? payload.siteLocationConfirmed : (hasValidCoords || lead.siteLocationConfirmed),
      siteLocationConfirmedAt: (payload.siteLocationConfirmed || hasValidCoords) ? (lead.siteLocationConfirmedAt || now) : lead.siteLocationConfirmedAt,
      isQuotationReady: readiness.isReady,
      workflowStage: targetStatus === 'COMPLETED' ? 'SURVEY_COMPLETED' : lead.workflowStage,
      updatedAt: now,
      ...(payload.mediaSubmission ? {
        mediaSubmission: payload.mediaSubmission as any,
        photos: (payload.mediaSubmission.photos || []).map((p) => p.url),
        videos: payload.mediaSubmission.video?.url ? [payload.mediaSubmission.video.url] : [],
        surveyDetails: {
          ...(lead.surveyDetails || {}),
          sitePhotoUrls: (payload.mediaSubmission.photos || []).map((p) => p.url),
          siteVideoUrls: payload.mediaSubmission.video?.url ? [payload.mediaSubmission.video.url] : [],
        } as any,
      } : {}),
    };

    if (localTestStore.isTestModeActive()) {
      const updated = localTestStore.updateLead(leadId, updates);
      if (targetStatus === 'COMPLETED') {
        try {
          await notificationService.notifySiteSurveySubmitted({
            organizationId: lead.organizationId,
            leadId: lead.id,
            leadNumber: lead.leadNumber,
            customerName: lead.contactPerson || lead.name || 'Customer',
            salesUserId: lead.salesExecutiveId || lead.assignedTo || undefined,
            surveyorName: currentUser.name,
          });
        } catch {
          // Non-blocking
        }
      }
      return updated;
    }

    await setDoc(doc(db, 'leads', leadId), sanitizeData(updates), { merge: true });

    if (targetStatus === 'COMPLETED') {
      await this.addLeadActivity(leadId, lead.organizationId, {
        type: 'STATUS_CHANGE',
        title: `Site Survey Completed (${siteSurveyId})`,
        description: `${currentUser.name} submitted the completed Site Survey Checklist.`,
        performedBy: currentUser.uid,
        performedByName: currentUser.name,
      });

      try {
        await notificationService.notifySiteSurveySubmitted({
          organizationId: lead.organizationId,
          leadId: lead.id,
          leadNumber: lead.leadNumber,
          customerName: lead.contactPerson || lead.name || 'Customer',
          salesUserId: lead.salesExecutiveId || lead.assignedTo || undefined,
          surveyorName: currentUser.name,
        });
      } catch {
        // Non-blocking
      }
    }

    return { ...lead, ...updates };
  },

  async transferLeadToTechnical(
    leadId: string,
    engineerId: string,
    engineerName: string,
    reason: string,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (!leadId) throw new Error('Lead ID is required.');
    if (!engineerId) throw new Error('Please select a valid Technical Engineer.');

    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    // 1. User Authorization Check (Admin, Manager, Sales, or self-handling Telecaller permitted)
    const isSelfHandlingTelecaller =
      currentUser.role === 'TELECALLING' &&
      Boolean(lead.telecallingDetails?.selfHandled) &&
      lead.assignedTo === currentUser.uid;

    if (currentUser.role && !['ADMIN', 'MANAGER', 'SALES'].includes(currentUser.role) && !isSelfHandlingTelecaller) {
      throw new Error('Unauthorized: You do not have permission to assign leads to the Technical Team.');
    }

    // 2. Mandatory Initial Sales Order Form Completion Validation
    if (lead.salesOrderFormStatus !== 'COMPLETED' && lead.salesOrderFormStatus !== 'SUBMITTED') {
      throw new Error(
        'Cannot transfer lead: Initial Sales Order Form must be completely filled in and saved before assigning to Technical.'
      );
    }

    // 3. Mandatory Fields Verification on Saved Form Data
    const form = lead.salesOrderForm;
    if (!form) {
      throw new Error('Cannot transfer lead: Initial Sales Order Form data is missing.');
    }
    if (!form.savedAt && !form.submittedAt) {
      throw new Error('Cannot transfer lead: Initial Sales Order Form has not been successfully saved and persisted.');
    }
    if (!form.solarPlantCapacity?.trim()) {
      throw new Error('Cannot transfer lead: Solar Plant Capacity is required on Initial Sales Order Form.');
    }
    if (!form.customerName?.trim() && !lead.contactPerson?.trim() && !lead.name?.trim()) {
      throw new Error('Cannot transfer lead: Customer Name is required on Initial Sales Order Form.');
    }
    if (!form.customerContactNumber?.trim() && !lead.phone?.trim()) {
      throw new Error('Cannot transfer lead: Customer Contact Number is required on Initial Sales Order Form.');
    }
    if (!form.billingAddress?.trim() && !lead.address?.trim()) {
      throw new Error('Cannot transfer lead: Installation/Billing Address is required on Initial Sales Order Form.');
    }

    // 4. Optional linked quotation snapshot (Admin approval is NOT required for Technical Assignment)
    let linkedQuotation: Quotation | null = null;
    if (localTestStore.isTestModeActive()) {
      const allQuotes = localTestStore.getQuotations();
      linkedQuotation =
        (lead.quotationId ? allQuotes.find(q => q.id === lead.quotationId) : undefined) ||
        allQuotes.find(q => q.leadId === lead.id && q.isCurrentVersion !== false) ||
        allQuotes.find(q => q.leadId === lead.id) ||
        null;
    } else if (lead.quotationId) {
      const qSnap = await getDoc(doc(db, 'quotations', lead.quotationId));
      if (qSnap.exists()) {
        linkedQuotation = { id: qSnap.id, ...qSnap.data() } as Quotation;
      }
    } else {
      const qSnap = await getDocs(
        query(collection(db, 'quotations'), where('organizationId', '==', lead.organizationId), where('leadId', '==', lead.id))
      );
      if (!qSnap.empty) {
        const docs = qSnap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));
        linkedQuotation = docs.find(q => q.isCurrentVersion !== false) || docs[0] || null;
      }
    }

    const now = new Date().toISOString();
    const siteSurveyId = lead.siteSurveyId || `srv_${lead.id}`;
    const transferRecord: LeadTransferRecord = {
      id: `tr_${Date.now()}`,
      leadId: lead.id,
      transferredBy: currentUser.uid,
      transferredByName: currentUser.name,
      fromSalesExecutiveId: currentUser.uid,
      fromSalesExecutiveName: currentUser.name,
      toTechnicalEngineerId: engineerId,
      toTechnicalEngineerName: engineerName,
      transferredAt: now,
      reason,
      status: 'ACTIVE',
    };

    const assignmentEntry: AssignmentHistoryEntry = {
      id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      role: 'TECHNICAL',
      fromUserId: lead.technicalEngineerId || undefined,
      fromUserName: lead.technicalEngineerName || undefined,
      toUserId: engineerId,
      toUserName: engineerName,
      assignedBy: currentUser.uid,
      assignedByName: currentUser.name,
      assignedAt: now,
      mode: 'TRANSFER',
      reason: reason || 'Technical Site Survey assignment',
    };

    const updates: Partial<Lead> = {
      technicalEngineerId: engineerId,
      technicalEngineerName: engineerName,
      assignedTechnicalId: engineerId,
      assignedTechnicalName: engineerName,
      technicalAssignedAt: now,
      transferredBy: currentUser.uid,
      transferredByName: currentUser.name,
      transferReason: reason,
      transferHistory: [...(lead.transferHistory || []), transferRecord],
      assignmentHistory: [...(lead.assignmentHistory || []), assignmentEntry],
      ...(linkedQuotation ? {
        quotationId: linkedQuotation.id,
        quotationNumber: linkedQuotation.quotationNumber,
        quotationStatus: linkedQuotation.status,
        adminApprovalStatus: linkedQuotation.adminApprovalStatus || lead.adminApprovalStatus,
      } : {}),
      siteSurveyId,
      siteSurveyFormStatus: lead.siteSurveyFormStatus || 'NOT_STARTED',
      workflowStage: 'TECHNICAL_ASSIGNED',
      updatedAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      const updated = localTestStore.transferLeadToTechnical(leadId, engineerId, engineerName, reason, currentUser);
      localTestStore.updateLead(leadId, updates);
      try {
        await notificationService.notifyTechnicalAssigned({
          organizationId: lead.organizationId,
          engineerId,
          leadId: lead.id,
          leadNumber: lead.leadNumber,
          customerName: lead.contactPerson || lead.name || 'Customer',
          systemType: lead.systemType,
        });
      } catch {
        // Non-blocking
      }
      return { ...updated, ...updates };
    }

    await setDoc(doc(db, 'leads', leadId), sanitizeData(updates), { merge: true });

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'LEAD_ASSIGNED',
      title: `Assigned to Technical Engineer (${engineerName})`,
      description: `Lead #${lead.leadNumber}${linkedQuotation ? ` (Quote #${linkedQuotation.quotationNumber} • ${linkedQuotation.status})` : ''} assigned to ${engineerName} for Site Survey.`,
      performedBy: currentUser.uid,
      performedByName: currentUser.name,
    });

    try {
      await notificationService.notifyTechnicalAssigned({
        organizationId: lead.organizationId,
        engineerId,
        leadId: lead.id,
        leadNumber: lead.leadNumber,
        customerName: lead.contactPerson || lead.name || 'Customer',
        systemType: lead.systemType,
      });
    } catch {
      // ignore in offline/sandbox
    }

    return { ...lead, ...updates };
  },

  async completeLeadDetails(
    leadId: string,
    updates: Partial<Lead>,
    user: { uid: string; name: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const finalUpdates: Partial<Lead> = {
      ...updates,
      updatedAt: now,
    };

    await updateDoc(doc(db, 'leads', leadId), sanitizeData(finalUpdates));

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'STATUS_CHANGE',
      title: 'Lead Details Completed',
      description: `Sales lead details completed/updated by ${user.name}`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    return { ...lead, ...finalUpdates };
  },

  /**
   * Delete Lead (Admin-only soft delete into shared Recycle Bin with full cascading deletion of related records)
   */
  async deleteLead(
    leadId: string,
    currentUser: { uid: string; name: string; role?: string },
    reason?: string
  ): Promise<void> {
    if (currentUser?.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can delete leads.');
    }

    if (localTestStore.isTestModeActive()) {
      const ok = localTestStore.deleteLead(leadId, currentUser);
      if (!ok) throw new Error('Lead not found in local test store');
      return;
    }

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) throw new Error('Lead not found');
    const leadData = snap.data();

    const now = new Date().toISOString();

    // 1. Cascade delete all linked Quotations
    try {
      const qQuotes = query(collection(db, 'quotations'), where('leadId', '==', leadId));
      const quotesSnap = await getDocs(qQuotes);
      for (const qDoc of quotesSnap.docs) {
        await deleteDoc(doc(db, 'quotations', qDoc.id)).catch(() => {});
      }
      if (leadData?.quotationId) {
        await deleteDoc(doc(db, 'quotations', leadData.quotationId)).catch(() => {});
      }
    } catch (err) {
      console.warn('Error cascade deleting quotations for lead:', err);
    }

    // 2. Cascade delete all linked Sales Orders, Invoices, Dispatches, Payments
    try {
      const qSo = query(collection(db, 'salesOrders'), where('leadId', '==', leadId));
      const soSnap = await getDocs(qSo);
      const soDocs = [...soSnap.docs];
      if (leadData?.salesOrderId && !soDocs.some(d => d.id === leadData.salesOrderId)) {
        const singleSo = await getDoc(doc(db, 'salesOrders', leadData.salesOrderId)).catch(() => null);
        if (singleSo && singleSo.exists()) soDocs.push(singleSo as any);
      }

      for (const soDoc of soDocs) {
        const soId = soDoc.id;

        // Cascade delete Dispatches linked to this SO
        const qDisp = query(collection(db, 'dispatches'), where('salesOrderId', '==', soId));
        const dispSnap = await getDocs(qDisp);
        for (const dDoc of dispSnap.docs) {
          await deleteDoc(doc(db, 'dispatches', dDoc.id)).catch(() => {});
        }

        // Cascade delete Invoices & Payments linked to this SO
        const qInv = query(collection(db, 'invoices'), where('salesOrderId', '==', soId));
        const invSnap = await getDocs(qInv);
        for (const invDoc of invSnap.docs) {
          const invId = invDoc.id;
          const qPay = query(collection(db, 'payments'), where('invoiceId', '==', invId));
          const paySnap = await getDocs(qPay);
          for (const pDoc of paySnap.docs) {
            await deleteDoc(doc(db, 'payments', pDoc.id)).catch(() => {});
          }
          await deleteDoc(doc(db, 'invoices', invId)).catch(() => {});
        }

        // Delete the sales order
        await deleteDoc(doc(db, 'salesOrders', soId)).catch(() => {});
      }
    } catch (err) {
      console.warn('Error cascade deleting sales orders/invoices for lead:', err);
    }

    // 3. Cascade delete all Follow-ups linked to this lead
    try {
      const qFollow = query(collection(db, 'followups'), where('leadId', '==', leadId));
      const followSnap = await getDocs(qFollow);
      for (const fDoc of followSnap.docs) {
        await deleteDoc(doc(db, 'followups', fDoc.id)).catch(() => {});
      }
      const qFollowLegacy = query(collection(db, 'follow_ups'), where('leadId', '==', leadId));
      const followLegacySnap = await getDocs(qFollowLegacy);
      for (const fDoc of followLegacySnap.docs) {
        await deleteDoc(doc(db, 'follow_ups', fDoc.id)).catch(() => {});
      }
    } catch (err) {
      console.warn('Error cascade deleting follow-ups for lead:', err);
    }

    await updateDoc(leadRef, {
      isDeleted: true,
      deletedAt: now,
      deletedBy: currentUser.uid,
      deletedByName: currentUser.name,
      deletionReason: reason?.trim() || 'Moved to Recycle Bin by Administrator with all related records deleted',
      quotationId: null,
      quotationNumber: null,
      salesOrderId: null,
      salesOrderNumber: null,
      updatedAt: now,
    });

    await auditService.logAction({
      organizationId: leadData?.organizationId || 'org_videep_solar_main',
      userId: currentUser.uid,
      userName: currentUser.name,
      userRole: currentUser.role || 'ADMIN',
      action: 'LEAD_DELETE',
      module: 'CRM',
      recordId: leadId,
      recordNumber: leadData?.leadNumber || leadId,
      details: `Lead ${leadData?.leadNumber || leadId} (${leadData?.contactPerson || 'Unknown'}) moved to Recycle Bin with cascade deletion of related records by Admin`,
      timestamp: now,
    }).catch((err: unknown) => console.warn('Failed to write audit log for lead deletion:', err));
  },

  /**
   * Restore Lead from Recycle Bin (Admin-only)
   */
  async restoreLead(
    leadId: string,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (currentUser?.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can restore leads.');
    }

    if (localTestStore.isTestModeActive()) {
      return localTestStore.restoreLead(leadId, currentUser);
    }

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) throw new Error('Lead not found in Recycle Bin');
    const leadData = snap.data() as Lead;

    const now = new Date().toISOString();
    await updateDoc(leadRef, {
      isDeleted: false,
      restoredAt: now,
      restoredBy: currentUser.uid,
      restoredByName: currentUser.name,
      updatedAt: now,
    });

    await auditService.logAction({
      organizationId: leadData?.organizationId || 'org_videep_solar_main',
      userId: currentUser.uid,
      userName: currentUser.name,
      userRole: currentUser.role || 'ADMIN',
      action: 'LEAD_RESTORE',
      module: 'CRM',
      recordId: leadId,
      recordNumber: leadData?.leadNumber || leadId,
      details: `Lead ${leadData?.leadNumber || leadId} restored from Recycle Bin by Admin`,
      timestamp: now,
    }).catch((err: unknown) => console.warn('Failed to write audit log for lead restore:', err));

    return { 
      ...leadData, 
      isDeleted: false, 
      restoredAt: now, 
      restoredBy: currentUser.uid, 
      restoredByName: currentUser.name 
    };
  },

  /**
   * Permanently Delete Lead (Admin-only with cascade purge)
   */
  async permanentlyDeleteLead(
    leadId: string,
    currentUser: { uid: string; name: string; role?: string },
    options?: { forceCascade?: boolean }
  ): Promise<void> {
    if (currentUser?.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can permanently delete leads.');
    }

    if (localTestStore.isTestModeActive()) {
      const ok = localTestStore.permanentlyDeleteLead(leadId, currentUser, options);
      if (!ok) throw new Error('Lead not found in local test store');
      return;
    }

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) return;
    const leadData = snap.data() as Lead;

    // Financial transaction safeguard if not forcing cascade
    if (!options?.forceCascade) {
      if (leadData.salesOrderId) {
        throw new Error('Cannot permanently delete lead: This lead has a confirmed Final Sales Order attached.');
      }
      const soSnap = await getDocs(query(collection(db, 'salesOrders'), where('leadId', '==', leadId)));
      if (!soSnap.empty) {
        throw new Error('Cannot permanently delete lead: A linked Sales Order exists for this lead.');
      }
    }

    // Cascade delete any remaining related records: quotations, sales orders, invoices, payments, dispatches, follow-ups
    try {
      const qQuotes = query(collection(db, 'quotations'), where('leadId', '==', leadId));
      const quotesSnap = await getDocs(qQuotes);
      for (const qDoc of quotesSnap.docs) {
        await deleteDoc(doc(db, 'quotations', qDoc.id)).catch(() => {});
      }
      if (leadData?.quotationId) {
        await deleteDoc(doc(db, 'quotations', leadData.quotationId)).catch(() => {});
      }
    } catch {}

    try {
      const qSo = query(collection(db, 'salesOrders'), where('leadId', '==', leadId));
      const soSnap = await getDocs(qSo);
      const soDocs = [...soSnap.docs];
      if (leadData?.salesOrderId && !soDocs.some(d => d.id === leadData.salesOrderId)) {
        const singleSo = await getDoc(doc(db, 'salesOrders', leadData.salesOrderId)).catch(() => null);
        if (singleSo && singleSo.exists()) soDocs.push(singleSo as any);
      }
      for (const soDoc of soDocs) {
        const soId = soDoc.id;
        const qDisp = query(collection(db, 'dispatches'), where('salesOrderId', '==', soId));
        const dispSnap = await getDocs(qDisp);
        for (const dDoc of dispSnap.docs) {
          await deleteDoc(doc(db, 'dispatches', dDoc.id)).catch(() => {});
        }
        const qInv = query(collection(db, 'invoices'), where('salesOrderId', '==', soId));
        const invSnap = await getDocs(qInv);
        for (const invDoc of invSnap.docs) {
          const invId = invDoc.id;
          const qPay = query(collection(db, 'payments'), where('invoiceId', '==', invId));
          const paySnap = await getDocs(qPay);
          for (const pDoc of paySnap.docs) {
            await deleteDoc(doc(db, 'payments', pDoc.id)).catch(() => {});
          }
          await deleteDoc(doc(db, 'invoices', invId)).catch(() => {});
        }
        await deleteDoc(doc(db, 'salesOrders', soId)).catch(() => {});
      }
    } catch {}

    try {
      const qFollow = query(collection(db, 'followups'), where('leadId', '==', leadId));
      const followSnap = await getDocs(qFollow);
      for (const fDoc of followSnap.docs) {
        await deleteDoc(doc(db, 'followups', fDoc.id)).catch(() => {});
      }
      const qFollowLegacy = query(collection(db, 'follow_ups'), where('leadId', '==', leadId));
      const followLegacySnap = await getDocs(qFollowLegacy);
      for (const fDoc of followLegacySnap.docs) {
        await deleteDoc(doc(db, 'follow_ups', fDoc.id)).catch(() => {});
      }
    } catch {}

    await deleteDoc(leadRef);

    await auditService.logAction({
      organizationId: leadData?.organizationId || 'org_videep_solar_main',
      userId: currentUser.uid,
      userName: currentUser.name,
      userRole: currentUser.role || 'ADMIN',
      action: 'LEAD_PERMANENT_DELETE',
      module: 'CRM',
      recordId: leadId,
      recordNumber: leadData?.leadNumber || leadId,
      details: `Lead ${leadData?.leadNumber || leadId} permanently deleted by Admin`,
      timestamp: new Date().toISOString(),
    }).catch((err: unknown) => console.warn('Failed to write audit log for permanent deletion:', err));
  },

  /**
   * Change Lead Status and handle WON / OPPORTUNITY / LOST workflows
   */
  async updateLeadStatus(
    leadId: string, 
    newStatus: LeadStatus, 
    user: { uid: string; name: string },
    lostReason?: string,
    _concurrencyTimestamp?: string
  ): Promise<{ lead: Lead; opportunity?: Opportunity; customer?: Customer }> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const oldStatus = lead.status;

    let customerResult: Customer | undefined;
    let opportunityResult: Opportunity | undefined;

    // Special workflow: When lead becomes WON, automatically generate Customer & Opportunity
    if (newStatus === 'WON' && oldStatus !== 'WON') {
      const conversion = await this.convertLeadToOpportunityAndCustomer(lead, user);
      customerResult = conversion.customer;
      opportunityResult = conversion.opportunity;
    }

    const updates: Partial<Lead> = {
      status: newStatus,
      updatedAt: now,
    };

    if (newStatus === 'LOST' && lostReason) {
      updates.lostReason = lostReason;
    }

    if (customerResult) {
      updates.customerId = customerResult.id;
    }
    if (opportunityResult) {
      updates.opportunityId = opportunityResult.id;
    }

    await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));

    // Record status change activity
    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'STATUS_CHANGE',
      title: 'Status Updated',
      description: `Status changed from ${oldStatus} to ${newStatus}${lostReason ? ` (Reason: ${lostReason})` : ''}`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    const updatedLead = { ...lead, ...updates };
    return { lead: updatedLead, opportunity: opportunityResult, customer: customerResult };
  },

  /**
   * Convert WON Lead into Customer Profile and Opportunity
   */
  async convertLeadToOpportunityAndCustomer(
    lead: Lead, 
    user: { uid: string; name: string }
  ): Promise<{ customer: Customer; opportunity: Opportunity }> {
    const now = new Date().toISOString();

    // 1. Create or Find Customer Profile
    let customerId = lead.customerId;
    let customer: Customer | null = null;

    if (customerId) {
      customer = await this.getCustomerById(customerId);
    }

    if (!customer) {
      const custRef = doc(collection(db, 'customers'));
      customerId = custRef.id;
      const customerNumber = await this.generateDocumentNumber(lead.organizationId, 'CUST');

      customer = {
        id: customerId,
        organizationId: lead.organizationId,
        customerNumber,
        name: lead.customerDisplayName || lead.ebConsumerName || lead.contactPerson,
        companyName: lead.companyName || '',
        contactPerson: lead.customerDisplayName || lead.ebConsumerName || lead.contactPerson,
        phone: lead.phone,
        altPhone: lead.altPhone || '',
        email: lead.email || '',
        billingAddress: {
          street: lead.address,
          city: lead.city,
          state: lead.state,
          pincode: lead.pincode,
          country: 'India',
        },
        shippingAddress: {
          street: lead.address,
          city: lead.city,
          state: lead.state,
          pincode: lead.pincode,
          country: 'India',
        },
        assignedEmployeeId: lead.assignedTo || user.uid,
        assignedEmployeeName: lead.assignedToName || user.name,
        notes: `Customer onboarded from Won Lead #${lead.leadNumber}. Requirement: ${lead.requirement}`,
        leadId: lead.id,
        ebConsumerName: lead.ebConsumerName,
        ebServiceNumber: lead.ebServiceNumber,
        customerDisplayName: lead.customerDisplayName || lead.ebConsumerName || lead.contactPerson,
        ebBillDocumentReference: lead.ebBillDocumentReference,
        nameSource: lead.nameSource || (lead.ebConsumerName ? 'EB_BILL' : 'MANUAL'),
        nameVerified: lead.nameVerified !== undefined ? lead.nameVerified : !!lead.ebConsumerName,
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
      };

      if (localTestStore.isTestModeActive()) {
        localTestStore.createCustomer(customer);
      } else {
        await setDoc(custRef, sanitizeData(customer));
      }
    }

    // 2. Create Opportunity
    const oppRef = doc(collection(db, 'opportunities'));
    const opportunityNumber = await this.generateDocumentNumber(lead.organizationId, 'OPP');

    // Expected closing date: default 30 days ahead
    const expectedClosing = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];

    const opportunity: Opportunity = {
      id: oppRef.id,
      organizationId: lead.organizationId,
      opportunityNumber,
      customerId: customer.id,
      customerName: customer.companyName || customer.name,
      leadReference: lead.leadNumber,
      leadId: lead.id,
      estimatedValue: lead.estimatedValue,
      products: lead.productInterest || 'Solar PV Installation',
      expectedClosingDate: expectedClosing,
      assignedSalespersonId: lead.assignedTo || user.uid,
      assignedSalespersonName: lead.assignedToName || user.name,
      stage: 'QUALIFICATION',
      probability: 80, // Default 80% on Won Lead conversion
      remarks: `Generated automatically upon winning lead #${lead.leadNumber}`,
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    if (localTestStore.isTestModeActive()) {
      return { customer, opportunity };
    }

    await setDoc(oppRef, sanitizeData(opportunity));

    // Record Opportunity Created Activity
    await this.addLeadActivity(lead.id, lead.organizationId, {
      type: 'OPPORTUNITY_CREATED',
      title: 'Opportunity Created',
      description: `Opportunity #${opportunityNumber} created for customer ${opportunity.customerName} (Value: ₹${opportunity.estimatedValue.toLocaleString('en-IN')})`,
      performedBy: user.uid,
      performedByName: user.name,
    });

    return { customer, opportunity };
  },

  /**
   * Add Remarks to Lead with Structured Sales Notes History & Automated Follow-up Scheduling
   */
  async addLeadRemarks(
    leadId: string, 
    remarks: string, 
    user: { uid: string; name: string },
    followUpDate?: string,
    noteItem?: any
  ): Promise<void> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const updatedRemarks = lead.remarks 
      ? `${lead.remarks}\n[${new Date().toLocaleDateString('en-IN')} - ${user.name}]: ${remarks}`
      : `[${new Date().toLocaleDateString('en-IN')} - ${user.name}]: ${remarks}`;

    const existingNotes = Array.isArray((lead as any).notes) ? (lead as any).notes : [];
    const formattedNote = noteItem || {
      id: `note_${Date.now()}`,
      authorId: user.uid,
      authorName: user.name,
      authorRole: (user as any).role || 'Sales',
      text: remarks,
      createdAt: now,
      followUpDate: followUpDate || undefined,
    };
    const updatedNotes = [formattedNote, ...existingNotes];

    const updates: any = {
      remarks: updatedRemarks,
      notes: updatedNotes,
      updatedAt: now,
    };

    if (followUpDate) {
      updates.nextFollowUpDate = followUpDate;
      try {
        await this.createFollowUp({
          organizationId: lead.organizationId,
          leadId: lead.id,
          leadName: lead.contactPerson || lead.name,
          leadPhone: lead.phone,
          leadCompany: lead.companyName,
          scheduledAt: followUpDate,
          type: 'Call',
          remarks: `Follow-up reminder: ${remarks.slice(0, 100)}`,
          assignedTo: user.uid,
          assignedToName: user.name,
        }, user);
      } catch (fErr) {
        console.warn('Could not auto-schedule follow-up:', fErr);
      }
    }

    if (localTestStore.isTestModeActive()) {
      localTestStore.updateLead(leadId, updates);
    } else {
      await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    }

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'REMARKS',
      title: followUpDate ? 'Remarks Added & Follow-up Scheduled' : 'Remarks Added',
      description: followUpDate ? `${remarks} (Follow-up scheduled for ${followUpDate})` : remarks,
      performedBy: user.uid,
      performedByName: user.name,
    });
  },

  /**
   * Add Activity to Lead Timeline
   */
  async addLeadActivity(
    leadId: string,
    organizationId: string,
    activityData: {
      type: ActivityTimelineItem['type'];
      title: string;
      description: string;
      performedBy: string;
      performedByName: string;
      metadata?: Record<string, any>;
    }
  ): Promise<ActivityTimelineItem> {
    const now = new Date().toISOString();
    const activityId = `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;

    const activity: ActivityTimelineItem = {
      id: activityId,
      organizationId,
      leadId,
      type: activityData.type,
      title: activityData.title,
      description: activityData.description,
      performedBy: activityData.performedBy,
      performedByName: activityData.performedByName,
      metadata: activityData.metadata,
      createdAt: now,
    };

    if (localTestStore.isTestModeActive()) {
      const localLead = localTestStore.getLead(leadId);
      if (localLead) {
        const currentActivities = localLead.activities || [];
        const updated = [activity, ...currentActivities].slice(0, 30);
        localTestStore.updateLead(leadId, { activities: updated });
      }
      return activity;
    }

    // 1. Update Lead's embedded activity list (most recent 25 activities)
    try {
      const leadSnap = await getDoc(doc(db, 'leads', leadId));
      if (leadSnap.exists()) {
        const currentActivities: ActivityTimelineItem[] = leadSnap.data().activities || [];
        const updated = [activity, ...currentActivities].slice(0, 30);
        await updateDoc(doc(db, 'leads', leadId), {
          activities: updated,
          updatedAt: now,
        });
      }
    } catch {
      // Proceed even if embedded list update fails
    }

    // 2. Persist to top-level activities collection
    try {
      await setDoc(doc(db, 'activities', activityId), sanitizeData(activity));
    } catch {
      // Non-blocking
    }

    return activity;
  },

  // =========================================================================
  // FOLLOW-UP MANAGEMENT
  // =========================================================================

  /**
   * Schedule a new follow-up
   */
  async createFollowUp(
    input: CreateFollowUpInput, 
    user: { uid: string; name: string }
  ): Promise<FollowUp> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.createFollowUp({
        ...input,
        createdBy: user.uid,
      });
    }

    const fuRef = doc(collection(db, 'followups'));
    const fuId = fuRef.id;
    const now = new Date().toISOString();

    const followUp: FollowUp = {
      id: fuId,
      organizationId: input.organizationId,
      leadId: input.leadId,
      leadName: input.leadName || '',
      leadPhone: input.leadPhone || '',
      leadCompany: input.leadCompany || '',
      assignedTo: input.assignedTo,
      assignedToName: input.assignedToName || '',
      type: input.type,
      status: 'SCHEDULED',
      scheduledAt: input.scheduledAt,
      remarks: input.remarks || '',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    await setDoc(fuRef, sanitizeData(followUp));

    // Update lead's nextFollowUpDate and lastContactedDate
    try {
      await updateDoc(doc(db, 'leads', input.leadId), {
        nextFollowUpDate: input.scheduledAt,
        status: 'FOLLOW_UP',
        updatedAt: now,
      });

      // Log Follow-Up Scheduled Activity
      await this.addLeadActivity(input.leadId, input.organizationId, {
        type: 'FOLLOW_UP',
        title: `Follow-up Scheduled: ${input.type}`,
        description: `Scheduled for ${new Date(input.scheduledAt).toLocaleString('en-IN')}${input.remarks ? ` - Note: ${input.remarks}` : ''}`,
        performedBy: user.uid,
        performedByName: user.name,
      });
    } catch {
      // Keep going
    }

    return followUp;
  },

  /**
   * Update follow-up status (Complete, Missed, Rescheduled)
   */
  async updateFollowUpStatus(
    followupId: string, 
    newStatus: FollowUpStatus, 
    user: { uid: string; name: string },
    outcome?: string,
    remarks?: string
  ): Promise<void> {
    const fuRef = doc(db, 'followups', followupId);
    const fuSnap = await getDoc(fuRef);
    if (!fuSnap.exists()) throw new Error('Follow-up not found');

    const fu = fuSnap.data() as FollowUp;
    const now = new Date().toISOString();

    const updates: Partial<FollowUp> = {
      status: newStatus,
      updatedAt: now,
    };

    if (newStatus === 'COMPLETED') {
      updates.completedAt = now;
      if (outcome) updates.outcome = outcome;
    }
    if (remarks) {
      updates.remarks = fu.remarks ? `${fu.remarks} | ${remarks}` : remarks;
    }

    await updateDoc(fuRef, sanitizeData(updates));

    // Log activity on the parent lead
    if (fu.leadId) {
      await this.addLeadActivity(fu.leadId, fu.organizationId, {
        type: 'FOLLOW_UP',
        title: `Follow-up ${newStatus}: ${fu.type}`,
        description: `Follow-up marked as ${newStatus}${outcome ? `. Outcome: ${outcome}` : ''}`,
        performedBy: user.uid,
        performedByName: user.name,
      });

      // Update lead's lastContactedDate
      if (newStatus === 'COMPLETED') {
        try {
          await updateDoc(doc(db, 'leads', fu.leadId), {
            lastContactedDate: now,
            updatedAt: now,
          });
        } catch {
          // ignore
        }
      }
    }
  },

  /**
   * Reschedule an existing follow-up
   */
  async rescheduleFollowUp(
    followupId: string, 
    newDate: string, 
    remarks: string, 
    user: { uid: string; name: string }
  ): Promise<void> {
    const fuRef = doc(db, 'followups', followupId);
    const fuSnap = await getDoc(fuRef);
    if (!fuSnap.exists()) throw new Error('Follow-up not found');

    const fu = fuSnap.data() as FollowUp;
    const now = new Date().toISOString();

    await updateDoc(fuRef, {
      status: 'RESCHEDULED',
      rescheduledTo: newDate,
      remarks: fu.remarks ? `${fu.remarks} | Rescheduled: ${remarks}` : remarks,
      updatedAt: now,
    });

    // Create a new follow-up with the new date
    await this.createFollowUp({
      organizationId: fu.organizationId,
      leadId: fu.leadId,
      leadName: fu.leadName,
      leadPhone: fu.leadPhone,
      leadCompany: fu.leadCompany,
      assignedTo: fu.assignedTo,
      assignedToName: fu.assignedToName,
      type: fu.type,
      scheduledAt: newDate,
      remarks: `Rescheduled from ${fu.scheduledAt}. ${remarks}`,
    }, user);
  },

  /**
   * Fetch all follow-ups for organization
   */
  async getFollowUps(organizationId: string): Promise<FollowUp[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getFollowUps();
    }
    const fuRef = collection(db, 'followups');
    const q = query(fuRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as FollowUp));
    return list.sort((a, b) => new Date(a.scheduledAt).getTime() - new Date(b.scheduledAt).getTime());
  },

  // =========================================================================
  // CUSTOMER MANAGEMENT
  // =========================================================================

  /**
   * Fetch all customers for organization
   */
  async getCustomers(organizationId: string): Promise<Customer[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getCustomers();
    }
    const custRef = collection(db, 'customers');
    const q = query(custRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Customer));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Fetch single customer by ID
   */
  async getCustomerById(customerId: string): Promise<Customer | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getCustomer(customerId);
    }
    const docRef = doc(db, 'customers', customerId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Customer;
  },

  /**
   * Create customer directly
   */
  async createCustomer(
    data: Omit<Customer, 'id' | 'customerNumber' | 'createdAt' | 'updatedAt'>,
    user: { uid: string; name: string }
  ): Promise<Customer> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.createCustomer({
        ...data,
        createdBy: user.uid,
      });
    }
    const custRef = doc(collection(db, 'customers'));
    const customerNumber = await this.generateDocumentNumber(data.organizationId, 'CUST');
    const now = new Date().toISOString();

    const customer: Customer = {
      ...data,
      id: custRef.id,
      customerNumber,
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
    };

    await setDoc(custRef, sanitizeData(customer));
    return customer;
  },

  /**
   * Update customer profile
   */
  async updateCustomer(customerId: string, updates: Partial<Customer>): Promise<void> {
    if (localTestStore.isTestModeActive()) {
      localTestStore.updateCustomer(customerId, updates);
      return;
    }
    const docRef = doc(db, 'customers', customerId);
    await updateDoc(docRef, sanitizeData({
      ...updates,
      updatedAt: new Date().toISOString(),
    }));
  },

  // =========================================================================
  // OPPORTUNITIES MANAGEMENT
  // =========================================================================

  /**
   * Fetch opportunities for organization
   */
  async getOpportunities(organizationId: string): Promise<Opportunity[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getOpportunities();
    }
    const oppRef = collection(db, 'opportunities');
    const q = query(oppRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Opportunity));
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Update opportunity stage / probability
   */
  async updateOpportunity(oppId: string, updates: Partial<Opportunity>): Promise<void> {
    const docRef = doc(db, 'opportunities', oppId);
    await updateDoc(docRef, sanitizeData({
      ...updates,
      updatedAt: new Date().toISOString(),
    }));
  },

  // =========================================================================
  // CRM DASHBOARD TELEMETRY
  // =========================================================================

  /**
   * Calculate CRM telemetry metrics for the organization
   */
  async getCRMDashboardStats(organizationId: string): Promise<CRMDashboardStats> {
    const [leads, followUps, opportunities] = await Promise.all([
      this.getLeads(organizationId),
      this.getFollowUps(organizationId),
      this.getOpportunities(organizationId),
    ]);

    const todayStr = new Date().toISOString().split('T')[0];
    const nowTime = Date.now();

    const totalLeads = leads.length;
    const newLeads = leads.filter(l => l.status === 'NEW').length;
    const hotLeads = leads.filter(l => l.temperature === 'HOT').length;
    const wonLeads = leads.filter(l => l.status === 'WON').length;
    const lostLeads = leads.filter(l => l.status === 'LOST' || l.status === 'CLOSED').length;

    const activeLeadIds = new Set(leads.filter(l => !l.isDeleted).map(l => l.id));
    const activeFollowUps = followUps.filter(f => !f.leadId || activeLeadIds.has(f.leadId));

    // Follow-ups today: scheduled date matching today and still scheduled
    const followUpsToday = activeFollowUps.filter(f => {
      const fDate = f.scheduledAt ? f.scheduledAt.split('T')[0] : '';
      return fDate === todayStr && f.status === 'SCHEDULED';
    }).length;

    // Overdue follow-ups: scheduled before now and still in SCHEDULED status
    const overdueFollowUps = activeFollowUps.filter(f => {
      const fTime = new Date(f.scheduledAt).getTime();
      return fTime < nowTime && f.status === 'SCHEDULED';
    }).length;

    // Open opportunities: stages not WON or LOST
    const openOpportunities = opportunities.filter(o => o.stage !== 'WON' && o.stage !== 'LOST').length;

    // Conversion rate: wonLeads / totalLeads
    const conversionRate = totalLeads > 0 
      ? Math.round((wonLeads / totalLeads) * 1000) / 10 
      : 0;

    return {
      totalLeads,
      newLeads,
      hotLeads,
      followUpsToday,
      overdueFollowUps,
      openOpportunities,
      wonLeads,
      lostLeads,
      conversionRate,
    };
  },

  /**
   * Evaluate whether a deal (Sales Order) is eligible for closure & reconciliation.
   */
  async evaluateDealClosure(salesOrderId: string, organizationId: string): Promise<{
    isEligible: boolean;
    reason?: string;
    salesOrder: SalesOrder | null;
    invoices: Invoice[];
    isFulfilled: boolean;
    isSettled: boolean;
  }> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.evaluateDealClosure(salesOrderId);
    }

    const soDoc = await getDoc(doc(db, 'salesOrders', salesOrderId));
    if (!soDoc.exists()) {
      return {
        isEligible: false,
        reason: `Sales Order ${salesOrderId} not found.`,
        salesOrder: null,
        invoices: [],
        isFulfilled: false,
        isSettled: false,
      };
    }
    const so = { id: soDoc.id, ...soDoc.data() } as SalesOrder;

    const invSnap = await getDocs(query(
      collection(db, 'invoices'),
      where('organizationId', '==', organizationId),
      where('salesOrderId', '==', salesOrderId)
    ));
    const invoices = invSnap.docs.map(d => ({ id: d.id, ...d.data() } as Invoice)).filter(i => i.status !== 'CANCELLED');

    const isFulfilled = so.status === 'DISPATCHED' || so.status === 'COMPLETED' || so.stockStatus === 'FULFILLED';
    const isSettled = invoices.length > 0 && invoices.every(i => {
      const outstanding = i.outstandingAmount ?? ((i.grandTotal || 0) - (i.paidAmount || 0));
      return outstanding <= 0 || i.paymentStatus === 'PAID';
    });

    if (!isFulfilled && !isSettled) {
      return { isEligible: false, reason: 'Order has not been fulfilled and invoices are not fully settled.', salesOrder: so, invoices, isFulfilled, isSettled };
    }
    if (!isFulfilled) {
      return { isEligible: false, reason: 'Sales order items must be reserved, dispatched, and fulfilled before closing deal.', salesOrder: so, invoices, isFulfilled, isSettled };
    }
    if (!isSettled) {
      return { isEligible: false, reason: 'All issued customer invoices must be fully settled and reconciled before closing deal.', salesOrder: so, invoices, isFulfilled, isSettled };
    }

    return { isEligible: true, salesOrder: so, invoices, isFulfilled: true, isSettled: true };
  },

  /**
   * Complete deal closure and financial reconciliation with immutable audit trail.
   */
  async closeDeal(
    salesOrderId: string,
    organizationId: string,
    user: { uid: string; name: string; role?: string },
    options?: { isCancellation?: boolean; cancellationReason?: string }
  ): Promise<{ salesOrder: SalesOrder; lead?: Lead; auditLog: AuditLog | null }> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.closeDeal({
        salesOrderId,
        organizationId,
        user,
        isCancellation: options?.isCancellation,
        cancellationReason: options?.cancellationReason,
      });
    }

    const soDoc = await getDoc(doc(db, 'salesOrders', salesOrderId));
    if (!soDoc.exists()) throw new Error(`Sales Order ${salesOrderId} not found`);
    const so = { id: soDoc.id, ...soDoc.data() } as SalesOrder;
    const now = new Date().toISOString();

    let updatedSo: SalesOrder;
    let updatedLead: Lead | undefined;

    if (options?.isCancellation) {
      if (!options.cancellationReason) {
        throw new Error('A structured cancellation reason is required to cancel a deal.');
      }
      await updateDoc(doc(db, 'salesOrders', salesOrderId), {
        status: 'CANCELLED',
        remarks: `Deal cancelled: ${options.cancellationReason}`,
        updatedAt: now,
      });
      updatedSo = { ...so, status: 'CANCELLED', remarks: `Deal cancelled: ${options.cancellationReason}`, updatedAt: now };

      if (so.leadId) {
        await updateDoc(doc(db, 'leads', so.leadId), {
          status: 'CLOSED',
          lostReason: options.cancellationReason,
          updatedAt: now,
        });
      }
    } else {
      const evalRes = await this.evaluateDealClosure(salesOrderId, organizationId);
      if (!evalRes.isEligible) {
        throw new Error(`Cannot close deal: ${evalRes.reason}`);
      }

      await updateDoc(doc(db, 'salesOrders', salesOrderId), {
        status: 'COMPLETED',
        remarks: 'Deal closed and reconciled. Fulfillment completed and invoices settled.',
        updatedAt: now,
      });
      updatedSo = { ...so, status: 'COMPLETED', updatedAt: now };

      if (so.leadId) {
        await updateDoc(doc(db, 'leads', so.leadId), {
          status: 'CLOSED',
          updatedAt: now,
        });
      }
    }

    const auditLog = await auditService.logAction({
      organizationId,
      userId: user.uid,
      userName: user.name,
      userRole: user.role || 'ADMIN',
      module: 'SALES',
      action: options?.isCancellation ? 'DEAL_CANCELLED' : 'DEAL_CLOSED',
      recordId: so.id,
      recordNumber: so.salesOrderNumber,
      timestamp: now,
      details: options?.isCancellation
        ? `Deal cancelled for SO ${so.salesOrderNumber}. Reason: ${options.cancellationReason}`
        : `Deal closed and reconciled for SO ${so.salesOrderNumber}. All goods fulfilled and accounts settled.`,
    });

    return { salesOrder: updatedSo, lead: updatedLead, auditLog };
  }
};
