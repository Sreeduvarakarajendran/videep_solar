import React, { useState } from 'react';
import { 
  X, 
  UserCheck, 
  Phone, 
  MapPin, 
  Sun, 
  Edit3, 
  Send, 
  AlertCircle,
  ChevronDown,
  Flame,
  IndianRupee,
  MessageSquare,
  Clock
} from 'lucide-react';
import { 
  Lead, 
  LeadStatus, 
  UserProfile 
} from '@/types';
import { ActivityTimeline } from './ActivityTimeline';
import { crmService } from '@/services/crmService';

interface LeadDetailModalProps {
  isOpen: boolean;
  onClose: () => void;
  lead: Lead | null;
  onLeadUpdated: (updatedLead: Lead) => void;
  onEditClick: (lead: Lead) => void;
  onScheduleFollowUp: (lead: Lead) => void;
  onStatusChangeRequest: (lead: Lead, status: LeadStatus) => void;
  teamMembers: UserProfile[];
  currentUser: { uid: string; name: string };
}

export const LeadDetailModal: React.FC<LeadDetailModalProps> = ({
  isOpen,
  onClose,
  lead,
  onLeadUpdated,
  onEditClick,
  onScheduleFollowUp,
  onStatusChangeRequest,
  teamMembers,
  currentUser,
}) => {
  const [activeTab, setActiveTab] = useState<'details' | 'solar' | 'timeline'>('details');
  const [newRemarkText, setNewRemarkText] = useState('');
  const [isAddingRemark, setIsAddingRemark] = useState(false);
  const [isReassigning, setIsReassigning] = useState(false);

  if (!isOpen || !lead) return null;

  const handleAddRemark = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRemarkText.trim()) return;
    setIsAddingRemark(true);

    try {
      await crmService.addLeadRemarks(lead.id, newRemarkText.trim(), currentUser);
      const updated = await crmService.getLeadById(lead.id);
      if (updated) {
        onLeadUpdated(updated);
      }
      setNewRemarkText('');
    } catch (err) {
      console.error('Error adding remark:', err);
    } finally {
      setIsAddingRemark(false);
    }
  };

  const handleReassign = async (newUserId: string) => {
    const assignedUser = teamMembers.find(t => t.uid === newUserId);
    const name = (assignedUser ? (assignedUser.name || assignedUser.displayName) : '') || 'Unassigned';

    try {
      await crmService.assignLead(lead.id, newUserId, name, currentUser);
      const updated = await crmService.getLeadById(lead.id);
      if (updated) {
        onLeadUpdated(updated);
      }
      setIsReassigning(false);
    } catch (err) {
      console.error('Error reassigning lead:', err);
    }
  };

  const getTemperatureBadge = (temp: Lead['temperature']) => {
    switch (temp) {
      case 'HOT':
        return 'bg-red-500/15 text-red-400 border-red-500/30';
      case 'WARM':
        return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
      case 'COLD':
        return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
      default:
        return 'bg-secondary text-foreground';
    }
  };

  const getStatusBadge = (st: LeadStatus) => {
    switch (st) {
      case 'NEW':
        return 'bg-blue-500/15 text-blue-400 border-blue-500/30';
      case 'ASSIGNED':
        return 'bg-indigo-500/15 text-indigo-400 border-indigo-500/30';
      case 'CONTACTED':
        return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/30';
      case 'FOLLOW_UP':
        return 'bg-purple-500/15 text-purple-400 border-purple-500/30';
      case 'QUALIFIED':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
      case 'OPPORTUNITY':
      case 'WON':
        return 'bg-solar-500/20 text-solar-400 border-solar-500/40 font-bold';
      case 'LOST':
        return 'bg-red-500/15 text-red-400 border-red-500/30';
      case 'CLOSED':
        return 'bg-slate-500/15 text-slate-400 border-slate-500/30';
      default:
        return 'bg-secondary text-muted-foreground border-border';
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/85 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header Bar */}
        <div className="px-6 py-4 bg-navy-900 border-b border-border flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs px-2.5 py-1 rounded-md bg-solar-500/15 border border-solar-500/30 text-solar-400 font-bold">
              {lead.leadNumber}
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground flex items-center gap-2">
                {lead.contactPerson}
                {lead.companyName && (
                  <span className="text-xs font-normal text-muted-foreground">({lead.companyName})</span>
                )}
              </h2>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStatusBadge(lead.status)}`}>
                  {lead.status}
                </span>
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border flex items-center gap-1 ${getTemperatureBadge(lead.temperature)}`}>
                  <Flame className="h-3 w-3" />
                  <span>{lead.temperature}</span>
                </span>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-secondary text-muted-foreground border border-border">
                  {lead.priority} Priority
                </span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => onEditClick(lead)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 border border-border transition-colors"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Lead</span>
            </button>
            <button
              onClick={onClose}
              className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary/60 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Action Toolbar */}
        <div className="px-6 py-2.5 bg-navy-950/70 border-b border-border flex flex-wrap items-center justify-between gap-3 text-xs">
          {/* Quick Status Changers */}
          <div className="flex items-center gap-1.5 overflow-x-auto py-1">
            <span className="text-[11px] font-semibold text-muted-foreground mr-1">Status:</span>
            {(['CONTACTED', 'FOLLOW_UP', 'QUALIFIED', 'WON', 'LOST'] as LeadStatus[]).map((st) => (
              <button
                key={st}
                onClick={() => onStatusChangeRequest(lead, st)}
                disabled={lead.status === st}
                className={`px-2.5 py-1 rounded text-[11px] font-medium transition-all ${
                  lead.status === st
                    ? 'bg-solar-500 text-navy-950 font-bold'
                    : 'bg-secondary/60 text-muted-foreground hover:text-foreground hover:bg-secondary border border-border/60'
                }`}
              >
                {st}
              </button>
            ))}
          </div>

          {/* Quick Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={() => onScheduleFollowUp(lead)}
              className="flex items-center gap-1 px-3 py-1 rounded bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 border border-purple-500/30 text-xs font-semibold transition-colors"
            >
              <Clock className="h-3.5 w-3.5" />
              <span>Schedule Follow-up</span>
            </button>

            {/* Reassign dropdown */}
            <div className="relative">
              <button
                onClick={() => setIsReassigning(!isReassigning)}
                className="flex items-center gap-1 px-3 py-1 rounded bg-secondary text-foreground hover:bg-secondary/80 border border-border text-xs font-medium transition-colors"
              >
                <UserCheck className="h-3.5 w-3.5 text-solar-400" />
                <span>{lead.assignedToName || 'Unassigned'}</span>
                <ChevronDown className="h-3 w-3" />
              </button>
              {isReassigning && (
                <div className="absolute right-0 mt-1 w-48 bg-card border border-border rounded-lg shadow-xl z-20 py-1">
                  <div className="px-3 py-1 text-[10px] font-bold text-muted-foreground uppercase border-b border-border">
                    Assign Salesperson
                  </div>
                  {teamMembers.map((m) => (
                    <button
                      key={m.uid}
                      onClick={() => handleReassign(m.uid)}
                      className="w-full text-left px-3 py-1.5 text-xs text-foreground hover:bg-solar-500 hover:text-navy-950 flex items-center justify-between"
                    >
                      <span>{m.name || m.displayName}</span>
                      <span className="text-[10px] text-muted-foreground">({m.role})</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Tab Selection */}
        <div className="px-6 border-b border-border flex items-center gap-4 text-xs font-medium bg-card/40">
          <button
            onClick={() => setActiveTab('details')}
            className={`py-2.5 border-b-2 transition-all ${
              activeTab === 'details'
                ? 'border-solar-500 text-solar-400 font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Overview & Requirements
          </button>
          <button
            onClick={() => setActiveTab('solar')}
            className={`py-2.5 border-b-2 transition-all ${
              activeTab === 'solar'
                ? 'border-solar-500 text-solar-400 font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Solar & DISCOM Feasibility
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`py-2.5 border-b-2 transition-all ${
              activeTab === 'timeline'
                ? 'border-solar-500 text-solar-400 font-bold'
                : 'border-transparent text-muted-foreground hover:text-foreground'
            }`}
          >
            Activity Timeline ({lead.activities?.length || 0})
          </button>
        </div>

        {/* Tab Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {activeTab === 'details' && (
            <div className="space-y-6">
              {/* Lost Reason banner if lead was lost */}
              {lead.status === 'LOST' && lead.lostReason && (
                <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <div>
                    <span className="font-bold">Deal Lost Reason: </span>
                    <span>{lead.lostReason}</span>
                  </div>
                </div>
              )}

              {/* Won links banner if converted */}
              {lead.status === 'WON' && (
                <div className="p-3 rounded-lg bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Sun className="h-4 w-4" />
                    <span>
                      Deal Won! Customer profile and Opportunity pipeline record generated.
                    </span>
                  </div>
                  {lead.opportunityId && (
                    <span className="font-mono text-[11px] underline">Opp Linked</span>
                  )}
                </div>
              )}

              {/* Grid 1: Contact & Address */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                  <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5" />
                    Contact Information
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Contact Person:</span>
                      <span className="font-semibold text-foreground">{lead.contactPerson}</span>
                    </div>
                    {lead.companyName && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Company:</span>
                        <span className="font-semibold text-foreground">{lead.companyName}</span>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Phone:</span>
                      <a href={`tel:${lead.phone}`} className="font-semibold text-solar-400 hover:underline">
                        {lead.phone}
                      </a>
                    </div>
                    {lead.altPhone && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Alternate Phone:</span>
                        <span className="text-foreground">{lead.altPhone}</span>
                      </div>
                    )}
                    {lead.email && (
                      <div className="flex items-center justify-between">
                        <span className="text-muted-foreground">Email:</span>
                        <a href={`mailto:${lead.email}`} className="text-foreground hover:underline">
                          {lead.email}
                        </a>
                      </div>
                    )}
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Lead Source:</span>
                      <span className="text-foreground">{lead.source}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                  <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5" />
                    Installation Site Address
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div>
                      <span className="text-muted-foreground block text-[11px]">Street:</span>
                      <span className="font-medium text-foreground">{lead.address}</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <div>
                        <span className="text-muted-foreground block text-[11px]">City:</span>
                        <span className="font-medium text-foreground">{lead.city}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[11px]">State:</span>
                        <span className="font-medium text-foreground">{lead.state}</span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block text-[11px]">Pincode:</span>
                        <span className="font-mono text-foreground">{lead.pincode}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Requirement & Commercials */}
              <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                  <IndianRupee className="h-3.5 w-3.5" />
                  Commercial & Project Scope
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Product Interest:</span>
                    <span className="font-semibold text-foreground">{lead.productInterest}</span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Estimated Value:</span>
                    <span className="font-bold text-solar-400 text-sm">
                      ₹{lead.estimatedValue ? lead.estimatedValue.toLocaleString('en-IN') : '0'}
                    </span>
                  </div>
                  <div>
                    <span className="text-muted-foreground block text-[11px]">Next Follow-up:</span>
                    <span className="font-medium text-purple-400">
                      {lead.nextFollowUpDate 
                        ? new Date(lead.nextFollowUpDate).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' })
                        : 'None scheduled'}
                    </span>
                  </div>
                </div>
                {lead.requirement && (
                  <div className="pt-2 border-t border-border/40 text-xs">
                    <span className="text-muted-foreground block text-[11px] mb-1">Requirement Notes:</span>
                    <p className="text-slate-200 bg-background/50 p-2.5 rounded-lg border border-border/40 leading-relaxed">
                      {lead.requirement}
                    </p>
                  </div>
                )}
              </div>

              {/* Remarks History & Add Remark box */}
              <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                  <MessageSquare className="h-3.5 w-3.5" />
                  Sales Notes & Remarks
                </h4>

                {lead.remarks ? (
                  <div className="bg-background/50 p-3 rounded-lg border border-border/40 text-xs whitespace-pre-wrap text-slate-300 font-mono text-[11px] max-h-40 overflow-y-auto">
                    {lead.remarks}
                  </div>
                ) : (
                  <p className="text-xs text-muted-foreground italic">No remarks added yet.</p>
                )}

                <form onSubmit={handleAddRemark} className="flex gap-2 pt-2">
                  <input
                    type="text"
                    value={newRemarkText}
                    onChange={(e) => setNewRemarkText(e.target.value)}
                    placeholder="Add a new update or remark..."
                    className="flex-1 px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={isAddingRemark || !newRemarkText.trim()}
                    className="flex items-center gap-1 px-3 py-1.5 rounded-md bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    <span>Add</span>
                  </button>
                </form>
              </div>
            </div>
          )}

          {activeTab === 'solar' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* DISCOM Site Details */}
                <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                  <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5" />
                    DISCOM & Grid Details
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">DISCOM Utility:</span>
                      <span className="font-semibold text-foreground">
                        {lead.discomDetails?.discomName || 'Not recorded'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Consumer Number:</span>
                      <span className="font-mono text-solar-400 font-bold">
                        {lead.discomDetails?.discomConsumerNumber || 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Sanctioned Load:</span>
                      <span className="font-semibold text-foreground">
                        {lead.discomDetails?.sanctionedLoadKw ? `${lead.discomDetails.sanctionedLoadKw} kW` : 'N/A'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Category:</span>
                      <span className="text-foreground">
                        {lead.discomDetails?.consumerCategory || 'Commercial'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Proposed Technical Capacity */}
                <div className="bg-secondary/30 rounded-xl p-4 border border-border/60 space-y-3">
                  <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider flex items-center gap-1.5">
                    <Sun className="h-3.5 w-3.5" />
                    Proposed System Configuration
                  </h4>
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Proposed Capacity:</span>
                      <span className="font-bold text-solar-400 text-sm">
                        {lead.technicalConfig?.proposedCapacityKw ? `${lead.technicalConfig.proposedCapacityKw} kW` : '10 kW'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">System Architecture:</span>
                      <span className="font-semibold text-foreground">
                        {lead.technicalConfig?.systemType || 'ON_GRID'}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-muted-foreground">Panel Spec:</span>
                      <span className="text-foreground">
                        {lead.technicalConfig?.panelWattage ? `${lead.technicalConfig.panelWattage}W Mono PERC` : 'Tier-1 Mono Half-Cut'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <h4 className="text-xs font-bold text-solar-400 uppercase tracking-wider">
                  Chronological Activity Trail
                </h4>
                <span className="text-[11px] text-muted-foreground">
                  Tracks status changes, assignments, calls, and follow-ups.
                </span>
              </div>
              <ActivityTimeline activities={lead.activities} />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
