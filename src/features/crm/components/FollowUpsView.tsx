import React, { useState } from 'react';
import { 
  Calendar, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  Phone, 
  Users, 
  MessageSquare, 
  Mail, 
  MapPin, 
  Search
} from 'lucide-react';
import { FollowUp, FollowUpType } from '@/types';
import { FollowUpActionModal, FollowUpActionType } from './FollowUpActionModal';

interface FollowUpsViewProps {
  followUps: FollowUp[];
  onRefresh: () => void;
  currentUser: { uid: string; name: string };
  onSelectLeadById?: (leadId: string) => void;
}

export const FollowUpsView: React.FC<FollowUpsViewProps> = ({
  followUps,
  onRefresh,
  currentUser,
  onSelectLeadById,
}) => {
  const [activeSection, setActiveSection] = useState<'today' | 'upcoming' | 'overdue' | 'completed'>('today');
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState<string>('ALL');

  // Action modal
  const [selectedFollowUp, setSelectedFollowUp] = useState<FollowUp | null>(null);
  const [actionType, setActionType] = useState<FollowUpActionType | null>(null);

  const now = new Date();
  const todayStr = now.toISOString().split('T')[0];

  // Partition follow-ups
  const todaysList = followUps.filter(f => {
    const fDate = f.scheduledAt.split('T')[0];
    return fDate === todayStr && f.status === 'SCHEDULED';
  });

  const overdueList = followUps.filter(f => {
    const fTime = new Date(f.scheduledAt).getTime();
    return fTime < now.getTime() && f.status === 'SCHEDULED' && f.scheduledAt.split('T')[0] !== todayStr;
  });

  const upcomingList = followUps.filter(f => {
    const fTime = new Date(f.scheduledAt).getTime();
    return fTime > now.getTime() && f.status === 'SCHEDULED' && f.scheduledAt.split('T')[0] !== todayStr;
  });

  const completedList = followUps.filter(f => f.status === 'COMPLETED' || f.status === 'MISSED' || f.status === 'RESCHEDULED');

  const getActiveList = () => {
    switch (activeSection) {
      case 'today':
        return todaysList;
      case 'upcoming':
        return upcomingList;
      case 'overdue':
        return overdueList;
      case 'completed':
        return completedList;
    }
  };

  const filteredList = getActiveList().filter(f => {
    const matchesSearch = 
      (f.leadName?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (f.remarks?.toLowerCase() || '').includes(searchTerm.toLowerCase()) ||
      (f.leadCompany?.toLowerCase() || '').includes(searchTerm.toLowerCase());
    
    const matchesType = typeFilter === 'ALL' || f.type === typeFilter;
    return matchesSearch && matchesType;
  });

  const getTypeIcon = (type: FollowUpType) => {
    switch (type) {
      case 'Call':
        return <Phone className="h-3.5 w-3.5 text-blue-400" />;
      case 'Meeting':
        return <Users className="h-3.5 w-3.5 text-amber-400" />;
      case 'WhatsApp':
        return <MessageSquare className="h-3.5 w-3.5 text-emerald-400" />;
      case 'Email':
        return <Mail className="h-3.5 w-3.5 text-sky-400" />;
      case 'Site Visit':
        return <MapPin className="h-3.5 w-3.5 text-purple-400" />;
    }
  };

  const handleOpenAction = (fu: FollowUp, act: FollowUpActionType) => {
    setSelectedFollowUp(fu);
    setActionType(act);
  };

  return (
    <div className="space-y-6">
      {/* 4 Section Tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <button
          onClick={() => setActiveSection('today')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            activeSection === 'today'
              ? 'bg-purple-500/15 border-purple-500 text-purple-300 shadow-md font-bold'
              : 'bg-card/60 border-border text-muted-foreground hover:bg-secondary/40'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs">Today's Follow-ups</span>
            <Calendar className="h-4 w-4 text-purple-400" />
          </div>
          <span className="text-xl font-bold text-foreground">{todaysList.length}</span>
        </button>

        <button
          onClick={() => setActiveSection('upcoming')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            activeSection === 'upcoming'
              ? 'bg-blue-500/15 border-blue-500 text-blue-300 shadow-md font-bold'
              : 'bg-card/60 border-border text-muted-foreground hover:bg-secondary/40'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs">Upcoming</span>
            <Clock className="h-4 w-4 text-blue-400" />
          </div>
          <span className="text-xl font-bold text-foreground">{upcomingList.length}</span>
        </button>

        <button
          onClick={() => setActiveSection('overdue')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            activeSection === 'overdue'
              ? 'bg-amber-500/15 border-amber-500 text-amber-300 shadow-md font-bold'
              : 'bg-card/60 border-border text-muted-foreground hover:bg-secondary/40'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs">Overdue</span>
            <AlertTriangle className="h-4 w-4 text-amber-400" />
          </div>
          <span className="text-xl font-bold text-amber-400">{overdueList.length}</span>
        </button>

        <button
          onClick={() => setActiveSection('completed')}
          className={`p-3.5 rounded-xl border text-left transition-all ${
            activeSection === 'completed'
              ? 'bg-emerald-500/15 border-emerald-500 text-emerald-300 shadow-md font-bold'
              : 'bg-card/60 border-border text-muted-foreground hover:bg-secondary/40'
          }`}
        >
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs">Completed & History</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <span className="text-xl font-bold text-foreground">{completedList.length}</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search follow-ups by lead name, company, or remarks..."
            className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-1.5 rounded-md bg-secondary text-xs font-medium text-foreground border border-border focus:outline-none"
          >
            <option value="ALL">All Channels</option>
            <option value="Call">Phone Call</option>
            <option value="Meeting">Meeting</option>
            <option value="WhatsApp">WhatsApp</option>
            <option value="Email">Email</option>
            <option value="Site Visit">Site Visit</option>
          </select>
        </div>
      </div>

      {/* Follow-ups List Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Type</th>
                <th className="py-3 px-4 font-medium">Customer / Lead</th>
                <th className="py-3 px-4 font-medium">Scheduled Date & Time</th>
                <th className="py-3 px-4 font-medium">Assigned To</th>
                <th className="py-3 px-4 font-medium">Remarks / Agenda</th>
                <th className="py-3 px-4 font-medium">Status</th>
                <th className="py-3 px-4 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredList.map((fu) => (
                <tr key={fu.id} className="hover:bg-secondary/30 transition-colors">
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-secondary border border-border">
                      {getTypeIcon(fu.type)}
                      <span>{fu.type}</span>
                    </span>
                  </td>

                  <td className="py-3 px-4">
                    <div 
                      onClick={() => onSelectLeadById && onSelectLeadById(fu.leadId)}
                      className={`font-semibold text-foreground ${onSelectLeadById ? 'hover:text-solar-400 cursor-pointer' : ''}`}
                    >
                      {fu.leadName || 'Lead Contact'}
                    </div>
                    {fu.leadCompany && (
                      <div className="text-[11px] text-muted-foreground">{fu.leadCompany}</div>
                    )}
                    {fu.leadPhone && (
                      <div className="text-[10px] text-muted-foreground">{fu.leadPhone}</div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">
                      {new Date(fu.scheduledAt).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {new Date(fu.scheduledAt).toLocaleTimeString('en-IN', {
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <span className="text-foreground">{fu.assignedToName || 'Unassigned'}</span>
                  </td>

                  <td className="py-3 px-4 max-w-xs">
                    <p className="truncate text-slate-300" title={fu.remarks}>
                      {fu.remarks || '-'}
                    </p>
                    {fu.outcome && (
                      <p className="text-[10px] text-emerald-400 truncate" title={fu.outcome}>
                        Outcome: {fu.outcome}
                      </p>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                      fu.status === 'COMPLETED'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30'
                        : fu.status === 'MISSED'
                        ? 'bg-rose-500/10 text-rose-400 border-rose-500/30'
                        : fu.status === 'RESCHEDULED'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/30'
                        : 'bg-purple-500/10 text-purple-400 border-purple-500/30'
                    }`}>
                      {fu.status}
                    </span>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      {fu.status === 'SCHEDULED' && (
                        <>
                          <button
                            onClick={() => handleOpenAction(fu, 'COMPLETE')}
                            className="px-2 py-1 rounded bg-emerald-500/20 text-emerald-300 hover:bg-emerald-500/30 text-[11px] font-semibold border border-emerald-500/30 transition-colors"
                            title="Complete Follow-up"
                          >
                            Complete
                          </button>
                          <button
                            onClick={() => handleOpenAction(fu, 'RESCHEDULE')}
                            className="px-2 py-1 rounded bg-purple-500/20 text-purple-300 hover:bg-purple-500/30 text-[11px] font-semibold border border-purple-500/30 transition-colors"
                            title="Reschedule"
                          >
                            Reschedule
                          </button>
                          <button
                            onClick={() => handleOpenAction(fu, 'MARK_MISSED')}
                            className="px-2 py-1 rounded bg-destructive/20 text-destructive hover:bg-destructive/30 text-[11px] font-semibold border border-destructive/30 transition-colors"
                            title="Mark Missed"
                          >
                            Missed
                          </button>
                        </>
                      )}
                      <button
                        onClick={() => handleOpenAction(fu, 'ADD_REMARKS')}
                        className="px-2 py-1 rounded bg-secondary text-muted-foreground hover:text-foreground text-[11px] border border-border transition-colors"
                      >
                        Note
                      </button>
                    </div>
                  </td>
                </tr>
              ))}

              {filteredList.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-muted-foreground">
                    No follow-ups found in this section.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Action Modal */}
      {selectedFollowUp && actionType && (
        <FollowUpActionModal
          isOpen={true}
          followUp={selectedFollowUp}
          actionType={actionType}
          currentUser={currentUser}
          onClose={() => {
            setSelectedFollowUp(null);
            setActionType(null);
          }}
          onSuccess={() => {
            onRefresh();
            setSelectedFollowUp(null);
            setActionType(null);
          }}
        />
      )}
    </div>
  );
};
