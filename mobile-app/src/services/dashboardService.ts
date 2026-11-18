import { 
  collection, 
  getDocs, 
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Lead, Quotation } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';

export interface AdminDashboardMetrics {
  totalAssignments: number;
  pendingAssignments: number;
  activeSurveys: number;
  completedSurveys: number;
  pendingQuotations: number;
  approvedQuotations: number;
  rejectedQuotations: number;
}

export interface TechnicianDashboardMetrics {
  newAssignments: number;
  acceptedAssignments: number;
  todaySiteVisits: number;
  pendingSurveys: number;
  completedSurveys: number;
  draftQuotations: number;
  submittedQuotations: number;
  approvedQuotations: number;
  rejectedQuotations: number;
}

export const dashboardService = {
  /**
   * Real Firestore Query: Admin Dashboard Aggregated Metrics
   */
  async getAdminDashboardMetrics(organizationId: string = DEFAULT_ORGANIZATION_ID, locationFilter?: string): Promise<AdminDashboardMetrics> {
    try {
      const orgId = organizationId || DEFAULT_ORGANIZATION_ID;

      // 1. Leads / Surveys query
      const leadsRef = collection(db, 'leads');
      const leadsSnap = await getDocs(query(leadsRef, where('organizationId', '==', orgId)));
      
      let rawLeads = leadsSnap.docs.map(d => ({ id: d.id, ...d.data() } as Lead));
      let leads = rawLeads;
      if (locationFilter && locationFilter !== 'All Locations') {
        const locLower = locationFilter.toLowerCase();
        leads = rawLeads.filter(l => 
          (l.city || l.district || l.address || (l.salesOrderForm as any)?.installationAddress || '').toLowerCase().includes(locLower)
        );
      }

      const isTechAssigned = (l: Lead) => Boolean(
        l.technicalEngineerId || 
        (l as any).assignedTechnicalId || 
        (l as any).assignedToRole === 'TECHNICAL' ||
        (l.status as string) === 'SITE_SURVEY' ||
        l.status === 'SURVEY_SCHEDULED' ||
        l.status === 'SURVEY_COMPLETED' ||
        Boolean(l.siteSurveyFormStatus && l.siteSurveyFormStatus !== 'NOT_STARTED')
      );

      const totalAssignments = leads.filter(isTechAssigned).length;
      const pendingAssignments = leads.filter(l => 
        isTechAssigned(l) && 
        (!l.siteSurveyFormStatus || l.siteSurveyFormStatus === 'NOT_STARTED')
      ).length;
      const activeSurveys = leads.filter(l => 
        l.siteSurveyFormStatus === 'IN_PROGRESS' || l.siteSurveyFormStatus === 'VISIT_SCHEDULED'
      ).length;
      const completedSurveys = leads.filter(l => 
        l.siteSurveyFormStatus === 'COMPLETED' || l.siteSurveyFormStatus === 'SUBMITTED' || (l as any).siteSurveyStatus === 'COMPLETED'
      ).length;

      // 2. Quotations query
      const quotesRef = collection(db, 'quotations');
      const quotesSnap = await getDocs(query(quotesRef, where('organizationId', '==', orgId)));
      let quotes = quotesSnap.docs.map(d => ({ id: d.id, ...d.data() } as Quotation));

      if (locationFilter && locationFilter !== 'All Locations') {
        const locLower = locationFilter.toLowerCase();
        const matchingLeadIds = new Set(leads.map(l => l.id));
        quotes = quotes.filter(q => {
          if (matchingLeadIds.has(q.leadId)) return true;
          const text = `${q.town || ''} ${q.customerAddress || ''} ${q.installationAddress || ''}`.toLowerCase();
          return text.includes(locLower);
        });
      }

      const pendingQuotations = quotes.filter(q => q.status === 'PENDING_ADMIN_APPROVAL').length;
      const approvedQuotations = quotes.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED').length;
      const rejectedQuotations = quotes.filter(q => q.status === 'REJECTED' || q.status === 'CHANGES_REQUESTED').length;

      return {
        totalAssignments,
        pendingAssignments,
        activeSurveys,
        completedSurveys,
        pendingQuotations,
        approvedQuotations,
        rejectedQuotations,
      };
    } catch (err) {
      console.error('Error fetching admin dashboard metrics:', err);
      return {
        totalAssignments: 0,
        pendingAssignments: 0,
        activeSurveys: 0,
        completedSurveys: 0,
        pendingQuotations: 0,
        approvedQuotations: 0,
        rejectedQuotations: 0,
      };
    }
  },

  /**
   * Real Firestore Query: Technician Dashboard Personal Metrics
   */
  async getTechnicianDashboardMetrics(
    technicianUid: string, 
    organizationId: string = DEFAULT_ORGANIZATION_ID,
    existingLeads?: Lead[]
  ): Promise<TechnicianDashboardMetrics> {
    try {
      let leads = existingLeads;
      if (!leads) {
        const leadsRef = collection(db, 'leads');
        const leadsSnap = await getDocs(query(
          leadsRef, 
          where('organizationId', '==', organizationId),
          where('technicalEngineerId', '==', technicianUid)
        ));
        leads = leadsSnap.docs.map(d => d.data() as Lead);
      }

      const todayStr = new Date().toISOString().split('T')[0];

      const newAssignments = leads.filter(l => 
        !l.siteSurveyFormStatus || l.siteSurveyFormStatus === 'NOT_STARTED'
      ).length;
      
      const acceptedAssignments = leads.filter(l => 
        l.siteSurveyFormStatus === 'IN_PROGRESS' || l.siteSurveyFormStatus === 'VISIT_SCHEDULED'
      ).length;

      const todaySiteVisits = leads.filter(l => {
        const surveyDate = l.siteSurveyChecklist?.date;
        return surveyDate && surveyDate.startsWith(todayStr);
      }).length;

      const pendingSurveys = leads.filter(l => 
        l.siteSurveyFormStatus !== 'COMPLETED' && l.siteSurveyFormStatus !== 'SUBMITTED'
      ).length;

      const completedSurveys = leads.filter(l => 
        l.siteSurveyFormStatus === 'COMPLETED' || l.siteSurveyFormStatus === 'SUBMITTED'
      ).length;

      // Quotes prepared by this technician (or for leads assigned to this technician)
      const quotesRef = collection(db, 'quotations');
      const quotesSnap = await getDocs(query(
        quotesRef, 
        where('organizationId', '==', organizationId),
        where('createdBy', '==', technicianUid)
      ));
      const leadIds = new Set(leads.map(l => l.id));
      const quotes = quotesSnap.docs
        .map(d => d.data() as Quotation)
        .filter(q => q.createdBy === technicianUid || leadIds.has(q.leadId));

      const draftQuotations = quotes.filter(q => q.status === 'DRAFT').length;
      const submittedQuotations = quotes.filter(q => q.status === 'PENDING_ADMIN_APPROVAL').length;
      const approvedQuotations = quotes.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED').length;
      const rejectedQuotations = quotes.filter(q => q.status === 'REJECTED' || q.status === 'CHANGES_REQUESTED').length;

      return {
        newAssignments,
        acceptedAssignments,
        todaySiteVisits,
        pendingSurveys,
        completedSurveys,
        draftQuotations,
        submittedQuotations,
        approvedQuotations,
        rejectedQuotations,
      };
    } catch (err) {
      console.error('Error fetching technician metrics:', err);
      return {
        newAssignments: 0,
        acceptedAssignments: 0,
        todaySiteVisits: 0,
        pendingSurveys: 0,
        completedSurveys: 0,
        draftQuotations: 0,
        submittedQuotations: 0,
        approvedQuotations: 0,
        rejectedQuotations: 0,
      };
    }
  }
};
