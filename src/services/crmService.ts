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
import { notificationService } from './notificationService';
import { auditService } from './auditService';
import type { 
  Lead, 
  LeadStatus, 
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
  LeadTransferRecord
} from '../types';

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
  temperature: LeadTemperature;
  priority: LeadPriority;
  status?: LeadStatus;
  remarks?: string;
  discomDetails?: Lead['discomDetails'];
  technicalConfig?: Lead['technicalConfig'];
  surveyDetails?: Lead['surveyDetails'];
  regulatoryConfig?: Lead['regulatoryConfig'];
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
   * Create a new Lead with real Firestore persistence & activity timeline logging
   */
  async createLead(
    input: CreateLeadInput, 
    user: { uid: string; name: string }
  ): Promise<Lead> {
    const leadRef = doc(collection(db, 'leads'));
    const leadId = leadRef.id;
    const leadNumber = await this.generateDocumentNumber(input.organizationId, 'LD');
    const now = new Date().toISOString();

    const initialStatus: LeadStatus = input.assignedTo ? 'ASSIGNED' : (input.status || 'NEW');

    // Initial timeline activity
    const initialActivity: ActivityTimelineItem = {
      id: `act_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      organizationId: input.organizationId,
      leadId,
      type: 'LEAD_CREATED',
      title: 'Lead Created',
      description: `Lead #${leadNumber} created for ${input.contactPerson}${input.companyName ? ` (${input.companyName})` : ''}`,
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
      temperature: input.temperature || 'WARM',
      priority: input.priority || 'MEDIUM',
      status: initialStatus,
      createdDate: now,
      remarks: input.remarks || '',
      discomDetails: input.discomDetails,
      technicalConfig: input.technicalConfig,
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
   * Fetch all leads for an organization with optional status / query filtering
   */
  async getLeads(organizationId: string): Promise<Lead[]> {
    const leadsRef = collection(db, 'leads');
    const q = query(leadsRef, where('organizationId', '==', organizationId));
    const snap = await getDocs(q);

    const leads = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));
    
    // Sort in memory by createdAt descending
    return leads.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  },

  /**
   * Fetch single lead by ID
   */
  async getLeadById(leadId: string): Promise<Lead | null> {
    const docRef = doc(db, 'leads', leadId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Lead;
  },

  /**
   * Update lead fields
   */
  async updateLead(
    leadId: string, 
    updates: Partial<Lead>, 
    user: { uid: string; name: string }
  ): Promise<void> {
    const docRef = doc(db, 'leads', leadId);
    const now = new Date().toISOString();

    await updateDoc(docRef, sanitizeData({
      ...updates,
      updatedAt: now,
    }));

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
    user: { uid: string; name: string }
  ): Promise<void> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const newStatus: LeadStatus = lead.status === 'NEW' ? 'ASSIGNED' : lead.status;

    await updateDoc(doc(db, 'leads', leadId), {
      assignedTo,
      assignedToName,
      status: newStatus,
      updatedAt: now,
    });

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'LEAD_ASSIGNED',
      title: 'Lead Assigned',
      description: `Lead assigned to ${assignedToName}`,
      performedBy: user.uid,
      performedByName: user.name,
    });
  },

  isPermittedTransition(from: LeadStatus, to: LeadStatus): boolean {
    return isPermittedTransition(from, to);
  },

  evaluateQuotationReadiness(lead: Lead): { isReady: boolean; reason?: string } {
    const p2Complete = lead.salesOrderFormStatus === 'COMPLETED';
    const p3Complete = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED';

    if (p2Complete && p3Complete) {
      return { isReady: true };
    }
    if (!p2Complete && !p3Complete) {
      return { 
        isReady: false, 
        reason: 'Both Sales Order Form (Phase 2) and Site Survey Checklist (Phase 3) must be completed before generating a CPQ Quotation.' 
      };
    }
    if (!p2Complete) {
      return { 
        isReady: false, 
        reason: 'Sales Order Form (Phase 2) must be completed before generating a CPQ Quotation.' 
      };
    }
    return { 
      isReady: false, 
      reason: 'Site Survey Checklist (Phase 3) must be completed before generating a CPQ Quotation.' 
    };
  },

  async saveSalesOrderForm(
    leadId: string,
    payload: Partial<SalesOrderFormData>,
    targetStatus: SalesOrderFormStatus,
    currentUser: { uid: string; name: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    if (targetStatus === 'COMPLETED') {
      if (!payload.solarPlantCapacity?.trim()) {
        throw new Error('Solar Plant Capacity is required on Sales Order Form.');
      }
    }

    const now = new Date().toISOString();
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

    const updates: Partial<Lead> = {
      salesOrderForm,
      salesOrderFormStatus: targetStatus,
      salesOrderFormUpdatedAt: now,
      isQuotationReady: readiness.isReady,
      updatedAt: now,
    };

    await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    return { ...lead, ...updates };
  },

  async saveSiteSurveyChecklist(
    leadId: string,
    payload: Partial<SiteSurveyChecklistData>,
    targetStatus: SiteSurveyFormStatus,
    currentUser: { uid: string; name: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    if (targetStatus === 'COMPLETED') {
      if (!payload.proposedPlantCapacity?.trim()) {
        throw new Error('Proposed Plant Capacity is required on Site Survey Checklist.');
      }
    }

    const now = new Date().toISOString();
    const siteSurveyChecklist: SiteSurveyChecklistData = {
      ...(lead.siteSurveyChecklist || ({} as any)),
      ...payload,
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
      siteSurveyChecklist,
      siteSurveyChecklistData: siteSurveyChecklist,
      siteSurveyFormStatus: targetStatus,
      siteSurveyStatus: targetStatus,
      siteSurveyUpdatedAt: now,
      isQuotationReady: readiness.isReady,
      updatedAt: now,
    };

    await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));
    return { ...lead, ...updates };
  },

  async transferLeadToTechnical(
    leadId: string,
    engineerId: string,
    engineerName: string,
    reason: string,
    currentUser: { uid: string; name: string }
  ): Promise<Lead> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    if (lead.salesOrderFormStatus !== 'COMPLETED') {
      throw new Error('Cannot transfer lead: Sales Order Form (Phase 2) must be completed and validated before transfer to Technical Engineer.');
    }

    const now = new Date().toISOString();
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
      siteSurveyFormStatus: lead.siteSurveyFormStatus || 'NOT_STARTED',
      updatedAt: now,
    };

    await updateDoc(doc(db, 'leads', leadId), sanitizeData(updates));

    try {
      await notificationService.createNotification({
        organizationId: lead.organizationId,
        recipientUserId: engineerId,
        title: 'New Site Survey Assigned',
        message: `Lead ${lead.leadNumber} (${lead.contactPerson || lead.name || 'Customer'}) has been transferred to you for Site Survey (Phase 3).`,
        type: 'LEAD_ASSIGNED',
        priority: 'HIGH',
        recordId: lead.id,
        recordNumber: lead.leadNumber,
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
        name: lead.contactPerson,
        companyName: lead.companyName || '',
        contactPerson: lead.contactPerson,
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
        status: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
        createdBy: user.uid,
      };

      await setDoc(custRef, sanitizeData(customer));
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
   * Add Remarks to Lead
   */
  async addLeadRemarks(
    leadId: string, 
    remarks: string, 
    user: { uid: string; name: string }
  ): Promise<void> {
    const lead = await this.getLeadById(leadId);
    if (!lead) throw new Error('Lead not found');

    const now = new Date().toISOString();
    const updatedRemarks = lead.remarks 
      ? `${lead.remarks}\n[${new Date().toLocaleDateString('en-IN')} - ${user.name}]: ${remarks}`
      : `[${new Date().toLocaleDateString('en-IN')} - ${user.name}]: ${remarks}`;

    await updateDoc(doc(db, 'leads', leadId), {
      remarks: updatedRemarks,
      updatedAt: now,
    });

    await this.addLeadActivity(leadId, lead.organizationId, {
      type: 'REMARKS',
      title: 'Remarks Added',
      description: remarks,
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

    // Follow-ups today: scheduled date matching today and still scheduled
    const followUpsToday = followUps.filter(f => {
      const fDate = f.scheduledAt.split('T')[0];
      return fDate === todayStr && f.status === 'SCHEDULED';
    }).length;

    // Overdue follow-ups: scheduled before now and still in SCHEDULED status
    const overdueFollowUps = followUps.filter(f => {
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
  }
};
