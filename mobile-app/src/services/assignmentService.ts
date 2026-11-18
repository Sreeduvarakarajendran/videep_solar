import { 
  collection, 
  doc, 
  getDoc, 
  getDocs, 
  updateDoc,
  setDoc,
  query, 
  where,
  onSnapshot,
  Unsubscribe
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Lead, SiteSurveyFormStatus } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { sanitizeLeadNumber, sanitizeText } from '../utils/sanitizer';
import { offlineStorageService } from './offlineStorageService';
import { notificationService } from './notificationService';

export interface TechnicalMemberOption {
  uid: string;
  name: string;
  email?: string;
}

export interface AssignmentItem {
  leadId: string;
  leadNumber: string;
  customerName: string;
  phoneNumber: string;
  customerAddress: string;
  district: string;
  city: string;
  state: string;
  assignedSalespersonName: string;
  assignmentDate: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
  status: SiteSurveyFormStatus;
  solarPlantCapacity: string;
  rawLead: Lead;
}

export function mapLeadToAssignment(lead: Lead): AssignmentItem {
  const cleanLeadNumber = sanitizeLeadNumber(lead.leadNumber || lead.id);
  const cleanCustomerName = sanitizeText(
    lead.customerDisplayName ||
    (lead.nameSource === 'EB_BILL' && lead.ebConsumerName ? lead.ebConsumerName : null) ||
    lead.ebConsumerName ||
    lead.salesOrderForm?.customerName ||
    lead.contactPerson ||
    lead.name ||
    'Customer'
  );
  const cleanAddress = sanitizeText(lead.salesOrderForm?.billingAddress || lead.address || '');

  return {
    leadId: lead.id,
    leadNumber: cleanLeadNumber,
    customerName: cleanCustomerName,
    phoneNumber: lead.salesOrderForm?.customerContactNumber || lead.phone || '',
    customerAddress: cleanAddress,
    district: lead.siteSurveyChecklist?.district || lead.district || lead.city || 'Coimbatore',
    city: lead.city || 'Coimbatore',
    state: lead.state || 'Tamil Nadu',
    assignedSalespersonName: sanitizeText(lead.assignedToName || lead.salesExecutiveName || 'Sales Operations'),
    assignmentDate: lead.technicalAssignedAt || lead.updatedAt || lead.createdAt || new Date().toISOString(),
    priority: lead.priority || 'MEDIUM',
    status: (lead.siteSurveyFormStatus || 'NOT_STARTED') as SiteSurveyFormStatus,
    solarPlantCapacity: lead.salesOrderForm?.solarPlantCapacity || lead.siteSurveyChecklist?.proposedPlantCapacity || 'Unspecified',
    rawLead: lead,
  };
}

export const assignmentService = {
  /**
   * Fetch assignments for Technician (or all for Admin)
   */
  async getAssignments(params: {
    organizationId?: string;
    technicianUid?: string;
    isAdmin?: boolean;
    locationFilter?: string;
  }): Promise<AssignmentItem[]> {
    const orgId = params.organizationId || DEFAULT_ORGANIZATION_ID;
    const leadsRef = collection(db, 'leads');

    let q = query(leadsRef, where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    let leads = snap.docs.map(d => ({ id: d.id, ...d.data() } as Lead)).filter(l => !l.isDeleted);

    // If Admin and no specific technician selected, filter to only leads transferred to technical
    if (params.isAdmin && !params.technicianUid) {
      leads = leads.filter(l => Boolean(
        l.technicalEngineerId || 
        (l as any).assignedTechnicalId || 
        (l as any).assignedToRole === 'TECHNICAL' ||
        (l.status as string) === 'SITE_SURVEY' ||
        l.status === 'SURVEY_SCHEDULED' ||
        l.status === 'SURVEY_COMPLETED' ||
        Boolean(l.siteSurveyFormStatus && l.siteSurveyFormStatus !== 'NOT_STARTED')
      ));
    } else if (params.technicianUid) {
      leads = leads.filter(l => 
        l.technicalEngineerId === params.technicianUid || 
        (l as any).assignedTechnicalId === params.technicianUid || 
        (l as any).assignedTo === params.technicianUid
      );
    }

    if (params.locationFilter && params.locationFilter !== 'All Locations') {
      leads = leads.filter(l => (l.city || '').toLowerCase().includes(params.locationFilter!.toLowerCase()));
    }

    return leads.map(mapLeadToAssignment);
  },

  /**
   * Fetch Single Assignment / Lead by ID
   */
  async getAssignmentById(leadId: string): Promise<AssignmentItem | null> {
    const docRef = doc(db, 'leads', leadId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const lead = { id: snap.id, ...snap.data() } as Lead;
    if (lead.isDeleted) return null;
    return mapLeadToAssignment(lead);
  },

  /**
   * Action: Accept Assignment
   */
  async acceptAssignment(leadId: string, user: { uid: string; name: string }): Promise<void> {
    const leadRef = doc(db, 'leads', leadId);
    const now = new Date().toISOString();

    await updateDoc(leadRef, {
      siteSurveyFormStatus: 'IN_PROGRESS',
      siteSurveyStatus: 'IN_PROGRESS',
      updatedAt: now,
      'siteSurveyChecklist.surveyorName': user.name,
    });
  },

  /**
   * Action: Start Site Visit
   */
  async startSiteVisit(leadId: string): Promise<void> {
    const leadRef = doc(db, 'leads', leadId);
    const now = new Date().toISOString();

    await updateDoc(leadRef, {
      siteSurveyFormStatus: 'IN_PROGRESS',
      siteSurveyStatus: 'IN_PROGRESS',
      updatedAt: now,
    });
  },

  /**
   * Real-Time Synchronization: Listen for Assignment updates from Desktop/Cloud
   */
  subscribeToAssignments(
    params: {
      organizationId?: string;
      technicianUid?: string;
      isAdmin?: boolean;
      locationFilter?: string;
    },
    onUpdate: (assignments: AssignmentItem[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const orgId = params.organizationId || DEFAULT_ORGANIZATION_ID;
    const leadsRef = collection(db, 'leads');

    let q = query(leadsRef, where('organizationId', '==', orgId));

    return onSnapshot(
      q,
      (snapshot) => {
        let leads = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Lead)).filter((l) => !l.isDeleted);
        if (params.isAdmin) {
          leads = leads.filter((l) => Boolean(
            l.technicalEngineerId || 
            (l as any).assignedTechnicalId || 
            (l as any).assignedToRole === 'TECHNICAL' ||
            (l.status as string) === 'SITE_SURVEY' ||
            l.status === 'SURVEY_SCHEDULED' ||
            l.status === 'SURVEY_COMPLETED' ||
            Boolean(l.siteSurveyFormStatus && l.siteSurveyFormStatus !== 'NOT_STARTED')
          ));
        } else if (params.technicianUid) {
          leads = leads.filter((l) => 
            l.technicalEngineerId === params.technicianUid || 
            (l as any).assignedTechnicalId === params.technicianUid || 
            (l as any).assignedTo === params.technicianUid
          );
        }
        if (params.locationFilter && params.locationFilter !== 'All Locations') {
          leads = leads.filter(l => (l.city || '').toLowerCase().includes(params.locationFilter!.toLowerCase()));
        }
        onUpdate(leads.map(mapLeadToAssignment));
      },
      (err) => {
        console.error('Subscription error in subscribeToAssignments:', err);
        if (onError) onError(err);
      }
    );
  },

  /**
   * Fetch leads assigned to a Sales Person (matched primarily via Firebase Auth UID, with email fallback)
   */
  async getSalesAssignments(params: {
    organizationId?: string;
    salesUid: string;
    email?: string;
    isAdmin?: boolean;
  }): Promise<Lead[]> {
    const orgId = params.organizationId || DEFAULT_ORGANIZATION_ID;
    const leadsRef = collection(db, 'leads');
    try {
      const snap = await getDocs(query(leadsRef, where('organizationId', '==', orgId)));
      let leads = snap.docs.map((d) => ({ id: d.id, ...d.data() } as Lead)).filter((l) => !l.isDeleted);
      if (!params.isAdmin) {
        const emailLower = (params.email || '').trim().toLowerCase();
        leads = leads.filter((l) => {
          if (l.assignedTo === params.salesUid || l.salesExecutiveId === params.salesUid || l.telecallingDetails?.assignedSalespersonId === params.salesUid) {
            return true;
          }
          const assignedEmail = ((l as any).assignedToEmail || '').trim().toLowerCase();
          return Boolean(emailLower && assignedEmail && assignedEmail === emailLower);
        });
      }
      await offlineStorageService.cacheAssignments(leads);
      return leads.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
    } catch (err) {
      const cached = await offlineStorageService.getCachedAssignments();
      if (cached.length > 0) return cached;
      throw err;
    }
  },

  /**
   * Real-time Firestore listener for Sales Person assigned leads (Desktop CRM -> Mobile App live sync)
   */
  subscribeToSalesAssignments(
    params: {
      organizationId?: string;
      salesUid: string;
      email?: string;
      isAdmin?: boolean;
    },
    onUpdate: (leads: Lead[]) => void,
    onError?: (error: Error) => void
  ): Unsubscribe {
    const orgId = params.organizationId || DEFAULT_ORGANIZATION_ID;
    const leadsRef = collection(db, 'leads');
    const q = query(leadsRef, where('organizationId', '==', orgId));

    return onSnapshot(
      q,
      (snapshot) => {
        let leads = snapshot.docs.map((d) => ({ id: d.id, ...d.data() } as Lead)).filter((l) => !l.isDeleted);
        if (!params.isAdmin) {
          const emailLower = (params.email || '').trim().toLowerCase();
          leads = leads.filter((l) => {
            if (l.assignedTo === params.salesUid || l.salesExecutiveId === params.salesUid || l.telecallingDetails?.assignedSalespersonId === params.salesUid) {
              return true;
            }
            const assignedEmail = ((l as any).assignedToEmail || '').trim().toLowerCase();
            return Boolean(emailLower && assignedEmail && assignedEmail === emailLower);
          });
        }
        leads.sort((a, b) => new Date(b.updatedAt || b.createdAt || 0).getTime() - new Date(a.updatedAt || a.createdAt || 0).getTime());
        offlineStorageService.cacheAssignments(leads).catch(() => {});
        onUpdate(leads);
      },
      (err) => {
        console.error('Subscription error in subscribeToSalesAssignments:', err);
        if (onError) onError(err);
      }
    );
  },

  /**
   * Flush queued offline mutations once connectivity resumes
   */
  async syncPendingOfflineActions(): Promise<{ synced: number; failed: number }> {
    const queue = await offlineStorageService.getSyncQueue();
    let synced = 0;
    let failed = 0;
    for (const item of queue) {
      try {
        if (item.type === 'SAVE_SALES_ORDER_FORM' || item.type === 'SUBMIT_SURVEY' || item.type === 'UPDATE_LEAD') {
          await updateDoc(doc(db, 'leads', item.leadId), item.payload);
          await offlineStorageService.dequeueMutation(item.id);
          synced += 1;
        } else {
          failed += 1;
        }
      } catch {
        failed += 1;
      }
    }
    return { synced, failed };
  },

  /**
   * Fetch available Technical Engineers for organization (including primary engineer fallback)
   */
  async getTechnicalTeamMembers(organizationId: string = DEFAULT_ORGANIZATION_ID): Promise<TechnicalMemberOption[]> {
    const sreedhuFallback: TechnicalMemberOption = {
      uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3',
      name: 'Sreedhu Varaka',
      email: 'sreeduvaraka2003@gmail.com',
    };
    try {
      const q = query(
        collection(db, 'users'),
        where('organizationId', '==', organizationId),
        where('role', '==', 'TECHNICAL')
      );
      const snap = await getDocs(q);
      const list = snap.docs
        .map((d) => {
          const data = d.data() as any;
          return {
            uid: d.id,
            name: data.name || data.displayName || 'Technical Engineer',
            email: data.email || '',
          };
        })
        .filter((m) => m.uid !== sreedhuFallback.uid && m.email?.toLowerCase() !== sreedhuFallback.email?.toLowerCase());
      return [sreedhuFallback, ...list];
    } catch {
      return [sreedhuFallback];
    }
  },

  /**
   * Assign a Technical Person to Lead regardless of quotation approval status.
   * Updates the existing Lead record, records assignment timestamp/history, and notifies Technical Person.
   */
  async assignTechnicalEngineer(
    leadId: string,
    engineer: TechnicalMemberOption,
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    if (currentUser.role === 'TECHNICAL') {
      throw new Error('Unauthorized: Technical Engineers cannot assign leads.');
    }
    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) {
      throw new Error('Lead record not found.');
    }
    const lead = { id: snap.id, ...snap.data() } as Lead;
    if (lead.salesOrderFormStatus !== 'COMPLETED' && lead.salesOrderFormStatus !== 'SUBMITTED') {
      throw new Error('Please complete the Phase 2 Sales Order Form before assigning a Technical Person.');
    }

    const now = new Date().toISOString();
    const transferRecord = {
      id: `tr_${Date.now()}`,
      leadId: lead.id,
      transferredBy: currentUser.uid,
      transferredByName: currentUser.name,
      fromSalesExecutiveId: currentUser.uid,
      fromSalesExecutiveName: currentUser.name,
      toTechnicalEngineerId: engineer.uid,
      toTechnicalEngineerName: engineer.name,
      transferredAt: now,
      reason: 'Mobile Technical Site Survey Assignment',
      status: 'ACTIVE',
    };
    const assignmentEntry = {
      id: `asg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      role: 'TECHNICAL',
      fromUserId: lead.technicalEngineerId || '',
      fromUserName: lead.technicalEngineerName || '',
      toUserId: engineer.uid,
      toUserName: engineer.name,
      assignedBy: currentUser.uid,
      assignedByName: currentUser.name,
      assignedAt: now,
      mode: 'TRANSFER',
      reason: 'Technical Site Survey assignment',
    };

    const updates: Record<string, any> = {
      organizationId: lead.organizationId || DEFAULT_ORGANIZATION_ID,
      technicalEngineerId: engineer.uid,
      technicalEngineerName: engineer.name,
      assignedTechnicalId: engineer.uid,
      assignedTechnicalName: engineer.name,
      technicalAssignedAt: now,
      transferredBy: currentUser.uid,
      transferredByName: currentUser.name,
      transferHistory: [...(lead.transferHistory || []), transferRecord],
      assignmentHistory: [...(lead.assignmentHistory || []), assignmentEntry],
      siteSurveyId: lead.siteSurveyId || `srv_${lead.id}`,
      workflowStage: 'TECHNICAL_ASSIGNED',
      updatedAt: now,
    };

    // Only Admin can initialize or modify siteSurveyFormStatus
    if (currentUser.role === 'ADMIN' && !lead.siteSurveyFormStatus) {
      updates.siteSurveyFormStatus = 'NOT_STARTED';
    }

    await setDoc(leadRef, JSON.parse(JSON.stringify(updates)), { merge: true });

    try {
      await notificationService.createNotification({
        organizationId: lead.organizationId || DEFAULT_ORGANIZATION_ID,
        recipientUserId: engineer.uid,
        userId: engineer.uid,
        recipientRole: 'TECHNICAL',
        type: 'LEAD_ASSIGNED',
        title: `New Site Survey Assigned: ${lead.leadNumber || lead.id}`,
        message: `${currentUser.name} assigned ${lead.contactPerson || lead.name || 'Customer'} (${lead.city || 'Site'}) for Technical Site Survey.`,
        recordId: lead.id,
        recordNumber: lead.leadNumber,
        priority: lead.priority || 'MEDIUM',
      });
    } catch {
      // Non-blocking notification
    }

    return { ...lead, ...updates } as Lead;
  },

  /**
   * Action: Soft Delete Lead into Recycle Bin
   */
  async softDeleteLead(
    leadId: string,
    currentUser: { uid: string; name: string },
    reason?: string
  ): Promise<void> {
    const leadRef = doc(db, 'leads', leadId);
    const now = new Date().toISOString();
    await updateDoc(leadRef, {
      isDeleted: true,
      deletedAt: now,
      deletedBy: currentUser.uid,
      deletedByName: currentUser.name,
      deletionReason: reason || 'Lead soft-deleted from mobile app',
      updatedAt: now,
    });
  },
};
