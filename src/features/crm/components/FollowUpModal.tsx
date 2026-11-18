import React, { useState } from 'react';
import { 
  X, 
  Calendar, 
  Phone, 
  Users, 
  MessageSquare, 
  Mail, 
  MapPin, 
  Clock, 
  Loader2,
  AlertCircle 
} from 'lucide-react';
import { 
  FollowUpType, 
  Lead, 
  UserProfile 
} from '@/types';
import { crmService, CreateFollowUpInput } from '@/services/crmService';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface FollowUpModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
  organizationId: string;
  currentUser: { uid: string; name: string };
  lead: Lead;
  teamMembers: UserProfile[];
}

const FOLLOW_UP_TYPES: { type: FollowUpType; icon: React.ComponentType<{ className?: string }> }[] = [
  { type: 'Call', icon: Phone },
  { type: 'Meeting', icon: Users },
  { type: 'WhatsApp', icon: MessageSquare },
  { type: 'Email', icon: Mail },
  { type: 'Site Visit', icon: MapPin },
];

export const FollowUpModal: React.FC<FollowUpModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  organizationId,
  currentUser,
  lead,
  teamMembers,
}) => {
  // Default to tomorrow 10:00 AM
  const defaultDate = new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString().slice(0, 16);

  const [type, setType] = useState<FollowUpType>('Call');
  const [scheduledAt, setScheduledAt] = useState(defaultDate);
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo || currentUser.uid);
  const [remarks, setRemarks] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!scheduledAt) {
      setErrorMsg('Scheduled date & time is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const assignedUser = teamMembers.find(t => t.uid === assignedTo);
      const assignedToName = assignedUser ? (assignedUser.name || assignedUser.displayName) : currentUser.name;

      const payload: CreateFollowUpInput = {
        organizationId,
        leadId: lead.id,
        leadName: getCanonicalCustomerName(lead),
        leadPhone: lead.phone,
        leadCompany: lead.companyName,
        assignedTo,
        assignedToName,
        type,
        scheduledAt: new Date(scheduledAt).toISOString(),
        remarks: remarks.trim() || undefined,
      };

      await crmService.createFollowUp(payload, currentUser);
      onSuccess();
      onClose();
    } catch (err: unknown) {
      console.error('Error creating follow-up:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to schedule follow-up.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-lg w-full overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-purple-50 border border-purple-200 text-purple-600">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900">Schedule Follow-up</h2>
              <p className="text-[11px] text-slate-500">
                For Lead: <span className="text-amber-600 font-semibold">{lead.leadNumber}</span> ({getCanonicalCustomerName(lead)})
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Follow-up Type Selector */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5">
              Follow-up Channel / Type *
            </label>
            <div className="grid grid-cols-5 gap-2">
              {FOLLOW_UP_TYPES.map((item) => {
                const Icon = item.icon;
                const isSelected = type === item.type;
                return (
                  <button
                    key={item.type}
                    type="button"
                    onClick={() => setType(item.type)}
                    className={`flex flex-col items-center justify-center py-2 px-1 rounded-lg border text-center transition-all ${
                      isSelected
                        ? 'bg-solar-500/15 border-solar-500 text-solar-400 font-bold shadow-sm'
                        : 'bg-secondary/40 border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                    }`}
                  >
                    <Icon className="h-4 w-4 mb-1" />
                    <span className="text-[10px] truncate w-full">{item.type}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Date and Time */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Date & Time *
            </label>
            <div className="relative">
              <Calendar className="absolute left-2.5 top-2 h-4 w-4 text-muted-foreground" />
              <input
                type="datetime-local"
                required
                value={scheduledAt}
                onChange={(e) => setScheduledAt(e.target.value)}
                className="w-full pl-9 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Assignee */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Assigned Representative
            </label>
            <select
              value={assignedTo}
              onChange={(e) => setAssignedTo(e.target.value)}
              className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
            >
              {teamMembers.map((u) => (
                <option key={u.uid} value={u.uid}>
                  {u.name || u.displayName} ({u.role})
                </option>
              ))}
            </select>
          </div>

          {/* Agenda / Remarks */}
          <div>
            <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
              Agenda / Notes
            </label>
            <textarea
              rows={3}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="e.g. Discuss shadow-free rooftop area calculation and state subsidy paperwork..."
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-3 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-1.5 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-4 py-1.5 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Scheduling...</span>
                </>
              ) : (
                <span>Schedule Follow-up</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
