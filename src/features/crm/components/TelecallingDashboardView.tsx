import React, { useState, useMemo } from 'react';
import {
  Phone,
  PhoneCall,
  UserPlus,
  UserCheck,
  Calendar,
  Edit3,
  Eye,
  ShoppingBag,
  Sparkles,
  Clock,
  CheckCircle2,
  Briefcase,
  Search,
  MessageSquare,
  X,
  Loader2,
  MapPin,
  Zap,
  PhoneOff,
  XCircle,
} from 'lucide-react';
import {
  Lead,
  Quotation,
  SalesOrder,
  TelecallingCallStatus,
  UserProfile,
} from '@/types';
import { crmService } from '@/services/crmService';
import { CreateFinalSalesOrderModal } from '@/features/quotations/components/CreateFinalSalesOrderModal';
import { getCanonicalCustomerName } from '../utils/leadUtils';

export type TelecallingBucket =
  | 'ALL'
  | 'NEW'
  | 'NOT_CALLED'
  | 'CONTACTED'
  | 'NOT_REACHABLE'
  | 'INTERESTED'
  | 'FOLLOW_UP_REQUIRED'
  | 'NOT_INTERESTED'
  | 'ASSIGNED_TO_SALES'
  | 'SELF_HANDLED'
  | 'CUSTOMER_APPROVED_SO_PENDING';

interface TelecallingDashboardViewProps {
  leads: Lead[];
  quotations: Quotation[];
  teamMembers: UserProfile[];
  currentUser: { uid: string; name: string; role?: string };
  onOpenLead: (lead: Lead) => void;
  onEditLead: (lead: Lead) => void;
  onScheduleFollowUp: (lead: Lead) => void;
  onLeadUpdated: (lead: Lead) => void;
  onRefresh: () => void;
}

const CALL_STATUS_OPTIONS: Array<{ value: TelecallingCallStatus; label: string }> = [
  { value: 'CONNECTED', label: 'Connected / Contacted' },
  { value: 'NO_ANSWER', label: 'No Answer / Busy' },
  { value: 'CALLBACK_SCHEDULED', label: 'Callback Scheduled' },
  { value: 'QUALIFIED', label: 'Interested / Qualified' },
  { value: 'DISQUALIFIED', label: 'Not Interested / Disqualified' },
];

export const TelecallingDashboardView: React.FC<TelecallingDashboardViewProps> = ({
  leads,
  quotations,
  teamMembers,
  currentUser,
  onOpenLead,
  onEditLead,
  onScheduleFollowUp,
  onLeadUpdated,
  onRefresh,
}) => {
  const [bucket, setBucket] = useState<TelecallingBucket>('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [assignModalLead, setAssignModalLead] = useState<Lead | null>(null);
  const [selectedSalesId, setSelectedSalesId] = useState('');
  const [assignNotes, setAssignNotes] = useState('');
  const [callModalLead, setCallModalLead] = useState<Lead | null>(null);
  const [callStatus, setCallStatus] = useState<TelecallingCallStatus>('CONNECTED');
  const [callRemarks, setCallRemarks] = useState('');
  const [callFollowUpDate, setCallFollowUpDate] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [finalSoTarget, setFinalSoTarget] = useState<{ lead: Lead; quotation: Quotation } | null>(null);

  const canExecuteTelecalling =
    currentUser.role === 'TELECALLING' || currentUser.role === 'ADMIN' || currentUser.role === 'MANAGER';
  const canCreateFinalSo = currentUser.role === 'TELECALLING' || currentUser.role === 'ADMIN';

  const quotesByLeadId = useMemo(() => {
    const map: Record<string, Quotation> = {};
    quotations.forEach(q => {
      if (!q.leadId) return;
      const existing = map[q.leadId];
      if (!existing || q.isCurrentVersion !== false || (q.version || 1) > (existing.version || 1)) {
        map[q.leadId] = q;
      }
    });
    return map;
  }, [quotations]);

  const salesTeam = useMemo(
    () =>
      teamMembers.filter(
        m => m.role === 'SALES' || m.role === 'ADMIN' || m.role === 'MANAGER'
      ),
    [teamMembers]
  );

  const bucketCounts = useMemo(() => {
    const counts: Record<TelecallingBucket, number> = {
      ALL: leads.length,
      NEW: 0,
      NOT_CALLED: 0,
      CONTACTED: 0,
      NOT_REACHABLE: 0,
      INTERESTED: 0,
      FOLLOW_UP_REQUIRED: 0,
      NOT_INTERESTED: 0,
      ASSIGNED_TO_SALES: 0,
      SELF_HANDLED: 0,
      CUSTOMER_APPROVED_SO_PENDING: 0,
    };

    leads.forEach(l => {
      const cs = l.telecallingDetails?.callStatus;
      if (l.status === 'NEW' || l.workflowStage === 'TELECALLING') {
        counts.NEW += 1;
      }
      if (!cs || cs === 'NOT_CALLED') {
        counts.NOT_CALLED += 1;
      }
      if (cs === 'CONNECTED' || l.status === 'CONTACTED') {
        counts.CONTACTED += 1;
      }
      if (cs === 'NO_ANSWER') {
        counts.NOT_REACHABLE += 1;
      }
      if (cs === 'QUALIFIED' || l.status === 'QUALIFIED') {
        counts.INTERESTED += 1;
      }
      if (cs === 'CALLBACK_SCHEDULED' || l.status === 'FOLLOW_UP') {
        counts.FOLLOW_UP_REQUIRED += 1;
      }
      if (cs === 'DISQUALIFIED' || l.status === 'LOST') {
        counts.NOT_INTERESTED += 1;
      }
      if (l.assignedTo && !l.telecallingDetails?.selfHandled) {
        counts.ASSIGNED_TO_SALES += 1;
      }
      if (l.telecallingDetails?.selfHandled) {
        counts.SELF_HANDLED += 1;
      }
      const quote = quotesByLeadId[l.id];
      const isCustApproved =
        l.customerAcceptanceStatus === 'CUSTOMER_APPROVED' ||
        quote?.customerAcceptanceStatus === 'CUSTOMER_APPROVED';
      if (isCustApproved && !l.salesOrderId && !quote?.salesOrderId) {
        counts.CUSTOMER_APPROVED_SO_PENDING += 1;
      }
    });
    return counts;
  }, [leads, quotesByLeadId]);

  const filteredLeads = useMemo(() => {
    const qLower = searchTerm.trim().toLowerCase();
    return leads.filter(l => {
      const cs = l.telecallingDetails?.callStatus;
      const quote = quotesByLeadId[l.id];
      const isCustApproved =
        l.customerAcceptanceStatus === 'CUSTOMER_APPROVED' ||
        quote?.customerAcceptanceStatus === 'CUSTOMER_APPROVED';

      let matchesBucket = true;
      switch (bucket) {
        case 'NEW':
          matchesBucket = l.status === 'NEW' || l.workflowStage === 'TELECALLING';
          break;
        case 'NOT_CALLED':
          matchesBucket = !cs || cs === 'NOT_CALLED';
          break;
        case 'CONTACTED':
          matchesBucket = cs === 'CONNECTED' || l.status === 'CONTACTED';
          break;
        case 'NOT_REACHABLE':
          matchesBucket = cs === 'NO_ANSWER';
          break;
        case 'INTERESTED':
          matchesBucket = cs === 'QUALIFIED' || l.status === 'QUALIFIED';
          break;
        case 'FOLLOW_UP_REQUIRED':
          matchesBucket = cs === 'CALLBACK_SCHEDULED' || l.status === 'FOLLOW_UP';
          break;
        case 'NOT_INTERESTED':
          matchesBucket = cs === 'DISQUALIFIED' || l.status === 'LOST';
          break;
        case 'ASSIGNED_TO_SALES':
          matchesBucket = Boolean(l.assignedTo && !l.telecallingDetails?.selfHandled);
          break;
        case 'SELF_HANDLED':
          matchesBucket = Boolean(l.telecallingDetails?.selfHandled);
          break;
        case 'CUSTOMER_APPROVED_SO_PENDING':
          matchesBucket = isCustApproved && !l.salesOrderId && !quote?.salesOrderId;
          break;
      }
      if (!matchesBucket) return false;
      if (!qLower) return true;
      return (
        (l.contactPerson || '').toLowerCase().includes(qLower) ||
        (l.leadNumber || '').toLowerCase().includes(qLower) ||
        (l.phone || '').includes(qLower) ||
        (l.city || '').toLowerCase().includes(qLower) ||
        (l.discomDetails?.discomName || '').toLowerCase().includes(qLower)
      );
    });
  }, [leads, quotesByLeadId, bucket, searchTerm]);

  const handleLogCall = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!callModalLead) return;
    setActionLoadingId(callModalLead.id);
    setFeedback(null);
    try {
      const updated = await crmService.logTelecallingActivity(
        callModalLead.id,
        {
          callStatus,
          callRemarks: callRemarks.trim() || `Telecalling call marked ${callStatus}`,
          followUpDate: callFollowUpDate || undefined,
        },
        currentUser
      );
      onLeadUpdated(updated);
      setCallModalLead(null);
      setCallRemarks('');
      setCallFollowUpDate('');
      setFeedback({ type: 'success', text: `Call status updated for ${updated.contactPerson || updated.leadNumber}.` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to log call activity.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleAssignSales = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignModalLead || !selectedSalesId) return;
    const targetUser = salesTeam.find(u => u.uid === selectedSalesId);
    const salesName = targetUser?.name || targetUser?.displayName || 'Sales Person';
    setActionLoadingId(assignModalLead.id);
    setFeedback(null);
    try {
      const updated = await crmService.assignLeadToSalesFromTelecalling(
        assignModalLead.id,
        selectedSalesId,
        salesName,
        currentUser,
        assignNotes.trim() || undefined,
        targetUser?.email
      );
      onLeadUpdated(updated);
      setAssignModalLead(null);
      setSelectedSalesId('');
      setAssignNotes('');
      setFeedback({ type: 'success', text: `Lead ${updated.leadNumber} assigned to ${salesName}.` });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Failed to assign lead.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handleSelfHandle = async (lead: Lead) => {
    setActionLoadingId(lead.id);
    setFeedback(null);
    try {
      const updated = await crmService.selectTelecallerSelfHandling(lead.id, currentUser);
      onLeadUpdated(updated);
      setFeedback({
        type: 'success',
        text: `Self-handling enabled for ${lead.leadNumber}. Open the lead to execute Sales workflows.`,
      });
    } catch (err: any) {
      setFeedback({ type: 'error', text: err?.message || 'Could not enable self-handling.' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const KPI_BUCKETS: Array<{
    key: TelecallingBucket;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    accent: string;
  }> = [
    { key: 'NEW', label: 'New', icon: Sparkles, accent: 'text-sky-600 bg-sky-50' },
    { key: 'NOT_CALLED', label: 'Not Called', icon: PhoneCall, accent: 'text-amber-600 bg-amber-50' },
    { key: 'CONTACTED', label: 'Contacted', icon: Phone, accent: 'text-cyan-600 bg-cyan-50' },
    { key: 'NOT_REACHABLE', label: 'Not Reachable', icon: PhoneOff, accent: 'text-slate-600 bg-slate-100' },
    { key: 'INTERESTED', label: 'Interested', icon: CheckCircle2, accent: 'text-emerald-600 bg-emerald-50' },
    { key: 'FOLLOW_UP_REQUIRED', label: 'Follow-up Req.', icon: Clock, accent: 'text-purple-600 bg-purple-50' },
    { key: 'NOT_INTERESTED', label: 'Not Interested', icon: XCircle, accent: 'text-rose-600 bg-rose-50' },
    { key: 'ASSIGNED_TO_SALES', label: 'Assigned Sales', icon: UserPlus, accent: 'text-blue-600 bg-blue-50' },
    { key: 'SELF_HANDLED', label: 'Self-Handled', icon: UserCheck, accent: 'text-indigo-600 bg-indigo-50' },
    { key: 'CUSTOMER_APPROVED_SO_PENDING', label: 'SO Pending', icon: ShoppingBag, accent: 'text-emerald-700 bg-emerald-100' },
  ];

  return (
    <div className="space-y-4">
      {feedback && (
        <div
          className={`p-3 rounded-xl border text-xs flex items-center justify-between ${
            feedback.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-700'
          }`}
        >
          <span className="font-semibold">{feedback.text}</span>
          <button onClick={() => setFeedback(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Call Management Status Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
        {KPI_BUCKETS.map(item => {
          const Icon = item.icon;
          const active = bucket === item.key;
          return (
            <button
              key={item.key}
              type="button"
              onClick={() => setBucket(prev => (prev === item.key ? 'ALL' : item.key))}
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                active
                  ? 'border-amber-500 ring-2 ring-amber-500/20 bg-amber-50/30 shadow-xs'
                  : 'border-slate-200/90 bg-white hover:border-slate-300 shadow-2xs'
              }`}
            >
              <div className="flex items-center justify-between gap-1 mb-1">
                <div className={`w-6 h-6 rounded-lg flex items-center justify-center shrink-0 ${item.accent}`}>
                  <Icon className="h-3.5 w-3.5" />
                </div>
                <span className="text-lg font-black text-slate-900 font-mono">{bucketCounts[item.key]}</span>
              </div>
              <span className="text-[11px] font-semibold text-slate-600 block truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Filter Header */}
      <div className="bg-white rounded-xl border border-slate-200/90 p-3 shadow-2xs flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 flex-1 min-w-[240px] max-w-md relative">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 pointer-events-none" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search queue by lead #, customer, phone, city, DISCOM..."
            className="w-full h-8 pl-8 pr-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-800 focus:outline-none focus:border-amber-500"
          />
        </div>
        <div className="flex items-center gap-2 text-xs">
          {bucket !== 'ALL' && (
            <button
              type="button"
              onClick={() => setBucket('ALL')}
              className="px-2.5 py-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] cursor-pointer"
            >
              Show All ({leads.length})
            </button>
          )}
        </div>
      </div>

      {/* Telecalling Queue Table */}
      <div className="bg-white rounded-xl border border-slate-200/90 overflow-hidden shadow-2xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold text-[11px]">
              <tr>
                <th className="py-3 px-4">Lead & Customer</th>
                <th className="py-3 px-4">System, Location & DISCOM</th>
                <th className="py-3 px-4">Call Status & Stage</th>
                <th className="py-3 px-4">Ownership / Handling</th>
                <th className="py-3 px-4 text-right">Telecalling Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredLeads.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <PhoneCall className="h-7 w-7 mx-auto mb-2 text-amber-500 opacity-50" />
                    <p className="text-sm font-semibold text-slate-800">No leads in this Telecalling view</p>
                    <p className="text-xs text-slate-400 mt-1">Select another KPI filter card or clear search.</p>
                  </td>
                </tr>
              ) : (
                filteredLeads.map(lead => {
                  const linkedQuote = quotesByLeadId[lead.id];
                  const surveyDone =
                    lead.siteSurveyFormStatus === 'COMPLETED' ||
                    lead.siteSurveyStatus === 'COMPLETED' ||
                    lead.siteSurveyFormStatus === 'SUBMITTED';
                  const isQuoteAdminApproved =
                    linkedQuote?.adminApprovalStatus === 'APPROVED' ||
                    linkedQuote?.status === 'APPROVED' ||
                    lead.adminApprovalStatus === 'APPROVED';
                  const isCustApproved =
                    lead.customerAcceptanceStatus === 'CUSTOMER_APPROVED' ||
                    linkedQuote?.customerAcceptanceStatus === 'CUSTOMER_APPROVED';
                  const hasFinalSo = Boolean(lead.salesOrderId || linkedQuote?.salesOrderId);
                  const isEligibleForFinalSo =
                    canCreateFinalSo &&
                    Boolean(linkedQuote) &&
                    isQuoteAdminApproved &&
                    isCustApproved &&
                    linkedQuote?.isCurrentVersion !== false &&
                    surveyDone &&
                    !hasFinalSo;

                  return (
                    <tr key={lead.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-mono font-bold text-amber-600">{lead.leadNumber}</div>
                        <div className="font-semibold text-slate-900">{getCanonicalCustomerName(lead)}</div>
                        <div className="text-[11px] font-mono text-slate-500">{lead.phone}</div>
                      </td>

                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-800 flex items-center gap-1">
                          <Zap className="h-3 w-3 text-amber-500 shrink-0" />
                          <span>{lead.systemType || '—'}</span>
                        </div>
                        <div className="text-[11px] text-slate-600 flex items-center gap-1 mt-0.5">
                          <MapPin className="h-3 w-3 text-slate-400 shrink-0" />
                          <span>{lead.city}, {lead.state}</span>
                        </div>
                        <div className="text-[10px] text-slate-500 font-mono">
                          DISCOM: {lead.discomDetails?.discomName || '—'}
                        </div>
                      </td>

                      <td className="py-3 px-4">
                        <span className="inline-flex px-2 py-0.5 rounded-full text-[10px] font-bold border bg-slate-100 text-slate-700 border-slate-200">
                          {lead.telecallingDetails?.callStatus || 'NOT_CALLED'}
                        </span>
                        <div className="text-[10px] text-slate-500 mt-1 font-medium">
                          Stage: {(lead.workflowStage || 'TELECALLING').replace(/_/g, ' ')}
                        </div>
                        {lead.telecallingDetails?.callRemarks && (
                          <div className="text-[10px] text-slate-500 truncate max-w-[180px]" title={lead.telecallingDetails.callRemarks}>
                            {lead.telecallingDetails.callRemarks}
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4">
                        {lead.telecallingDetails?.selfHandled ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 text-indigo-700 border border-indigo-200">
                            <UserCheck className="h-3 w-3" />
                            <span>Self-Handled ({lead.assignedToName || currentUser.name})</span>
                          </span>
                        ) : lead.assignedToName ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            <Briefcase className="h-3 w-3" />
                            <span>Sales: {lead.assignedToName}</span>
                          </span>
                        ) : (
                          <span className="text-[11px] text-amber-700 font-semibold">Unassigned (Queue)</span>
                        )}
                        {hasFinalSo && (
                          <div className="text-[10px] font-bold text-emerald-700 mt-1 flex items-center gap-1">
                            <CheckCircle2 className="h-3 w-3" />
                            <span>Final SO Linked</span>
                          </div>
                        )}
                      </td>

                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5 flex-wrap">
                          <button
                            type="button"
                            onClick={() => onOpenLead(lead)}
                            title="Open Lead Workspace"
                            className="px-2 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                          >
                            <Eye className="h-3 w-3" />
                            <span>Open</span>
                          </button>

                          {canExecuteTelecalling && (
                            <>
                              <button
                                type="button"
                                onClick={() => onEditLead(lead)}
                                title="Update Customer Details"
                                className="p-1.5 rounded bg-slate-100 hover:bg-amber-500 hover:text-white text-slate-700 cursor-pointer"
                              >
                                <Edit3 className="h-3 w-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setCallModalLead(lead);
                                  setCallStatus(
                                    lead.telecallingDetails?.callStatus && lead.telecallingDetails.callStatus !== 'NOT_CALLED'
                                      ? lead.telecallingDetails.callStatus
                                      : 'CONNECTED'
                                  );
                                  setCallRemarks('');
                                }}
                                className="px-2 py-1 rounded bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <MessageSquare className="h-3 w-3" />
                                <span>Log Call</span>
                              </button>

                              <button
                                type="button"
                                onClick={() => onScheduleFollowUp(lead)}
                                title="Schedule Follow-up"
                                className="p-1.5 rounded bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 cursor-pointer"
                              >
                                <Calendar className="h-3 w-3" />
                              </button>

                              <button
                                type="button"
                                onClick={() => {
                                  setAssignModalLead(lead);
                                  setSelectedSalesId(lead.assignedTo || '');
                                }}
                                className="px-2 py-1 rounded bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer"
                              >
                                <UserPlus className="h-3 w-3 text-blue-600" />
                                <span>Assign Sales</span>
                              </button>

                              {!lead.telecallingDetails?.selfHandled && (
                                <button
                                  type="button"
                                  disabled={actionLoadingId === lead.id}
                                  onClick={() => handleSelfHandle(lead)}
                                  className="px-2 py-1 rounded bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200 font-semibold text-[11px] flex items-center gap-1 cursor-pointer disabled:opacity-50"
                                >
                                  {actionLoadingId === lead.id ? (
                                    <Loader2 className="h-3 w-3 animate-spin" />
                                  ) : (
                                    <UserCheck className="h-3 w-3" />
                                  )}
                                  <span>Handle Myself</span>
                                </button>
                              )}
                            </>
                          )}

                          {isEligibleForFinalSo && linkedQuote && (
                            <button
                              type="button"
                              onClick={() => setFinalSoTarget({ lead, quotation: linkedQuote })}
                              className="px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-2xs flex items-center gap-1 cursor-pointer"
                            >
                              <ShoppingBag className="h-3 w-3" />
                              <span>Create Final SO</span>
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Log Call & Remarks Modal */}
      {callModalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form
            onSubmit={handleLogCall}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden text-slate-800"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Update Telecalling Status</h3>
                <p className="text-[11px] text-slate-500">
                  {callModalLead.leadNumber} • {callModalLead.contactPerson}
                </p>
              </div>
              <button type="button" onClick={() => setCallModalLead(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Call Outcome</label>
                <select
                  value={callStatus}
                  onChange={(e) => setCallStatus(e.target.value as TelecallingCallStatus)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  {CALL_STATUS_OPTIONS.map(opt => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Call Remarks *</label>
                <textarea
                  rows={3}
                  required
                  value={callRemarks}
                  onChange={(e) => setCallRemarks(e.target.value)}
                  placeholder="Summary of customer conversation, roof ownership, budget/timeline..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Schedule Next Follow-up (Optional)</label>
                <input
                  type="datetime-local"
                  value={callFollowUpDate}
                  onChange={(e) => setCallFollowUpDate(e.target.value)}
                  className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCallModalLead(null)}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={actionLoadingId === callModalLead.id}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {actionLoadingId === callModalLead.id ? 'Saving...' : 'Save Call Log'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Assign to Sales Person Modal */}
      {assignModalLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <form
            onSubmit={handleAssignSales}
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden text-slate-800"
          >
            <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Assign Lead to Sales Person</h3>
                <p className="text-[11px] text-slate-500">
                  {assignModalLead.leadNumber} • {assignModalLead.contactPerson}
                </p>
              </div>
              <button type="button" onClick={() => setAssignModalLead(null)} className="text-slate-400 hover:text-slate-700 cursor-pointer">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Select Sales Person *</label>
                <select
                  required
                  value={selectedSalesId}
                  onChange={(e) => setSelectedSalesId(e.target.value)}
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                >
                  <option value="">Select team member...</option>
                  {salesTeam.map(m => (
                    <option key={m.uid} value={m.uid}>
                      {m.name || m.displayName} ({m.role})
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Handoff Notes (Optional)</label>
                <textarea
                  rows={2}
                  value={assignNotes}
                  onChange={(e) => setAssignNotes(e.target.value)}
                  placeholder="Preferred visit time, customer requirements..."
                  className="w-full px-3 py-2 bg-white border border-slate-200 rounded-lg text-xs"
                />
              </div>
            </div>
            <div className="px-5 py-3 bg-slate-50 border-t border-slate-200 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalLead(null)}
                className="px-3.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedSalesId || actionLoadingId === assignModalLead.id}
                className="px-4 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs cursor-pointer disabled:opacity-50"
              >
                {actionLoadingId === assignModalLead.id ? 'Assigning...' : 'Confirm Assignment'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Final Sales Order Modal */}
      {finalSoTarget && (
        <CreateFinalSalesOrderModal
          isOpen={Boolean(finalSoTarget)}
          onClose={() => setFinalSoTarget(null)}
          quotation={finalSoTarget.quotation}
          lead={finalSoTarget.lead}
          currentUser={currentUser}
          onSuccess={(res: { quotation: Quotation; salesOrder: SalesOrder; lead?: Lead }) => {
            if (res.lead) onLeadUpdated(res.lead);
            onRefresh();
            setFeedback({
              type: 'success',
              text: `Final Sales Order ${res.salesOrder.salesOrderNumber} created and linked.`,
            });
          }}
        />
      )}
    </div>
  );
};
