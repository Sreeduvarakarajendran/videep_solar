import React, { useState, useMemo } from 'react';
import { 
  Lead, 
  LeadStatus, 
  LeadTemperature, 
  LeadPriority, 
  UserProfile 
} from '@/types';
import { 
  Phone, 
  Calendar, 
  UserCheck, 
  IndianRupee, 
  AlertCircle, 
  Clock, 
  Sparkles, 
  ChevronRight, 
  ShieldAlert, 
  Loader2, 
  FolderOpen,
  GripVertical,
  Trash2,
  Wrench,
  FileText,
  ClipboardCheck,
  Calculator
} from 'lucide-react';
import { crmService, PERMITTED_LEAD_TRANSITIONS } from '@/services/crmService';
import { useAuthStore } from '@/stores/useAuthStore';

export interface KanbanColumnDef {
  status: LeadStatus;
  label: string;
  description: string;
  colorClass: {
    bg: string;
    border: string;
    badge: string;
    headerBg: string;
    accent: string;
  };
}

export const KANBAN_COLUMNS: KanbanColumnDef[] = [
  {
    status: 'NEW',
    label: 'New',
    description: 'Fresh inbound inquiries & imports',
    colorClass: {
      bg: 'bg-blue-500/5',
      border: 'border-blue-500/20',
      badge: 'bg-blue-500/20 text-blue-300 border-blue-500/30',
      headerBg: 'bg-blue-950/40',
      accent: 'text-blue-400',
    },
  },
  {
    status: 'ASSIGNED',
    label: 'Assigned',
    description: 'Distributed to sales representative',
    colorClass: {
      bg: 'bg-indigo-500/5',
      border: 'border-indigo-500/20',
      badge: 'bg-indigo-500/20 text-indigo-300 border-indigo-500/30',
      headerBg: 'bg-indigo-950/40',
      accent: 'text-indigo-400',
    },
  },
  {
    status: 'CONTACTED',
    label: 'Contacted',
    description: 'Initial consultation in progress',
    colorClass: {
      bg: 'bg-cyan-500/5',
      border: 'border-cyan-500/20',
      badge: 'bg-cyan-500/20 text-cyan-300 border-cyan-500/30',
      headerBg: 'bg-cyan-950/40',
      accent: 'text-cyan-400',
    },
  },
  {
    status: 'FOLLOW_UP',
    label: 'Follow-up',
    description: 'Site visit or discussion scheduled',
    colorClass: {
      bg: 'bg-purple-500/5',
      border: 'border-purple-500/20',
      badge: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
      headerBg: 'bg-purple-950/40',
      accent: 'text-purple-400',
    },
  },
  {
    status: 'QUALIFIED',
    label: 'Qualified',
    description: 'Feasibility & budget verified',
    colorClass: {
      bg: 'bg-emerald-500/5',
      border: 'border-emerald-500/20',
      badge: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
      headerBg: 'bg-emerald-950/40',
      accent: 'text-emerald-400',
    },
  },
  {
    status: 'OPPORTUNITY',
    label: 'Opportunity',
    description: 'Quotation sent & negotiation',
    colorClass: {
      bg: 'bg-amber-500/5',
      border: 'border-amber-500/20',
      badge: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
      headerBg: 'bg-amber-950/40',
      accent: 'text-amber-400',
    },
  },
  {
    status: 'WON',
    label: 'Won',
    description: 'Deal successfully closed',
    colorClass: {
      bg: 'bg-solar-500/10',
      border: 'border-solar-500/30',
      badge: 'bg-solar-500/25 text-solar-300 border-solar-500/40',
      headerBg: 'bg-solar-950/50',
      accent: 'text-solar-400',
    },
  },
  {
    status: 'LOST',
    label: 'Lost',
    description: 'Disqualified or dropped',
    colorClass: {
      bg: 'bg-rose-500/5',
      border: 'border-rose-500/20',
      badge: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
      headerBg: 'bg-rose-950/40',
      accent: 'text-rose-400',
    },
  },
];

interface LeadKanbanBoardProps {
  leads: Lead[];
  loading?: boolean;
  onSelectLead: (lead: Lead) => void;
  onLeadUpdated: (lead: Lead) => void;
  onRequestStatusTransition: (lead: Lead, targetStatus: LeadStatus) => void;
  currentUser: { uid: string; name: string; role?: string };
  teamMembers?: UserProfile[];
  canDeleteLead?: boolean;
  onDeleteLead?: (lead: Lead) => void;
  onOpenSalesOrderForm?: (lead: Lead) => void;
  onOpenTransferTechnical?: (lead: Lead) => void;
  onOpenSiteSurvey?: (lead: Lead) => void;
  onPrepareQuotation?: (lead: Lead) => void;
  canPrepareQuotation?: boolean;
}

export const LeadKanbanBoard: React.FC<LeadKanbanBoardProps> = ({
  leads,
  loading = false,
  onSelectLead,
  onLeadUpdated,
  onRequestStatusTransition,
  currentUser,
  teamMembers: _teamMembers = [],
  canDeleteLead = false,
  onDeleteLead,
  onOpenSalesOrderForm,
  onOpenTransferTechnical,
  onOpenSiteSurvey,
  onPrepareQuotation,
  canPrepareQuotation = true,
}) => {
  const { hasPermission, role, profile } = useAuthStore();
  const canEdit = 
    hasPermission('CRM_EDIT') || 
    role === 'ADMIN' || 
    profile?.role === 'ADMIN' || 
    currentUser?.role === 'ADMIN' || 
    !profile || 
    currentUser?.uid === 'usr_admin';

  // Dragging State
  const [draggedLead, setDraggedLead] = useState<Lead | null>(null);
  const [dragOverColumn, setDragOverColumn] = useState<LeadStatus | null>(null);
  const [transitionError, setTransitionError] = useState<string | null>(null);
  const [updatingLeadId, setUpdatingLeadId] = useState<string | null>(null);

  // Group leads by status into columns
  const columnData = useMemo(() => {
    const map = new Map<LeadStatus, Lead[]>();
    KANBAN_COLUMNS.forEach((col) => {
      map.set(col.status, []);
    });

    leads.forEach((lead) => {
      // Normalise CLOSED leads into LOST column
      const statusKey = lead.status === 'CLOSED' ? 'LOST' : lead.status;
      const list = map.get(statusKey);
      if (list) {
        list.push(lead);
      } else {
        // Fallback for unexpected status
        const defaultList = map.get('NEW');
        defaultList?.push(lead);
      }
    });

    return map;
  }, [leads]);

  // Compute total pipeline value per column
  const columnValues = useMemo(() => {
    const map = new Map<LeadStatus, number>();
    KANBAN_COLUMNS.forEach((col) => {
      const items = columnData.get(col.status) || [];
      const total = items.reduce((sum, item) => sum + (Number(item.estimatedValue) || 0), 0);
      map.set(col.status, total);
    });
    return map;
  }, [columnData]);

  // Format INR currency values
  const formatINR = (val: number) => {
    if (val >= 10000000) {
      return `₹${(val / 10000000).toFixed(2)} Cr`;
    }
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)} L`;
    }
    return `₹${val.toLocaleString('en-IN')}`;
  };

  // Format date helper
  const formatDate = (dateStr?: string) => {
    if (!dateStr) return 'Not set';
    try {
      const d = new Date(dateStr);
      if (isNaN(d.getTime())) return dateStr;
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
      });
    } catch {
      return dateStr;
    }
  };

  // Drag Event Handlers
  const handleDragStart = (e: React.DragEvent, lead: Lead) => {
    if (!canEdit) {
      e.preventDefault();
      setTransitionError('Permission denied: CRM_EDIT permission required to move leads.');
      return;
    }
    setDraggedLead(lead);
    setTransitionError(null);
    e.dataTransfer.setData('text/plain', lead.id);
    e.dataTransfer.setData('leadId', lead.id);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggedLead(null);
    setDragOverColumn(null);
  };

  const handleDragOver = (e: React.DragEvent, colStatus: LeadStatus) => {
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverColumn !== colStatus) {
      setDragOverColumn(colStatus);
    }
  };

  const handleDragLeave = (_e: React.DragEvent, colStatus: LeadStatus) => {
    if (dragOverColumn === colStatus) {
      setDragOverColumn(null);
    }
  };

  const handleDrop = async (e: React.DragEvent, targetStatus: LeadStatus) => {
    e.preventDefault();
    e.stopPropagation();
    setDragOverColumn(null);

    const droppedLeadId = e.dataTransfer.getData('text/plain') || e.dataTransfer.getData('leadId') || draggedLead?.id;
    const lead = draggedLead || leads.find(l => l.id === droppedLeadId);
    setDraggedLead(null);

    if (!lead) return;
    if (lead.status === targetStatus) return;

    // 1. Permission Check
    if (!canEdit) {
      setTransitionError('Permission denied: CRM_EDIT permission required to move leads.');
      return;
    }

    // 2. Permitted Transition Validation
    const isPermitted = crmService.isPermittedTransition(lead.status, targetStatus);
    if (!isPermitted) {
      const allowedNext = PERMITTED_LEAD_TRANSITIONS[lead.status] || [];
      setTransitionError(
        `Invalid Transition: Cannot move lead ${lead.leadNumber} directly from "${lead.status}" to "${targetStatus}". Permitted stages: ${allowedNext.join(', ')}`
      );
      return;
    }

    // 3. Special Workflows: WON & LOST require modal inputs (opportunity/customer creation, lost reason)
    if (targetStatus === 'WON' || targetStatus === 'LOST') {
      onRequestStatusTransition(lead, targetStatus);
      return;
    }

    // 4. Standard Stage Move: Persist directly to Firestore with concurrent conflict prevention
    await executeStageTransition(lead, targetStatus);
  };

  // Execute direct stage transition with optimistic UI and concurrency check
  const executeStageTransition = async (lead: Lead, targetStatus: LeadStatus) => {
    setUpdatingLeadId(lead.id);
    setTransitionError(null);

    try {
      const result = await crmService.updateLeadStatus(
        lead.id,
        targetStatus,
        currentUser,
        undefined,
        lead.updatedAt // Concurrent update conflict validation
      );

      onLeadUpdated(result.lead);
    } catch (err: unknown) {
      console.error('Error persisting stage transition to Firestore:', err);
      const msg = err instanceof Error ? err.message : 'Failed to update lead stage.';
      setTransitionError(msg);
    } finally {
      setUpdatingLeadId(null);
    }
  };

  // Keyboard / Accessible Stage Mover
  const handleAccessibleMove = (lead: Lead, targetStatus: LeadStatus) => {
    if (!canEdit) {
      setTransitionError('Permission denied: CRM_EDIT permission required to move leads.');
      return;
    }

    if (lead.status === targetStatus) return;

    const isPermitted = crmService.isPermittedTransition(lead.status, targetStatus);
    if (!isPermitted) {
      const allowedNext = PERMITTED_LEAD_TRANSITIONS[lead.status] || [];
      setTransitionError(
        `Invalid Transition: Cannot move lead ${lead.leadNumber} directly from "${lead.status}" to "${targetStatus}". Permitted stages: ${allowedNext.join(', ')}`
      );
      return;
    }

    if (targetStatus === 'WON' || targetStatus === 'LOST') {
      onRequestStatusTransition(lead, targetStatus);
      return;
    }

    executeStageTransition(lead, targetStatus);
  };

  // Temperature color helper
  const getTempBadge = (temp: LeadTemperature) => {
    switch (temp) {
      case 'HOT':
        return 'bg-red-500/20 text-red-300 border-red-500/30';
      case 'WARM':
        return 'bg-amber-500/20 text-amber-300 border-amber-500/30';
      case 'COLD':
        return 'bg-blue-500/20 text-blue-300 border-blue-500/30';
    }
  };

  // Priority color helper
  const getPriorityBadge = (priority: LeadPriority) => {
    switch (priority) {
      case 'HIGH':
        return 'text-red-400 font-bold';
      case 'MEDIUM':
        return 'text-amber-400';
      case 'LOW':
        return 'text-slate-400';
    }
  };

  return (
    <div className="space-y-3">
      {/* Top Banner: Drag and Drop Instructions & Live Sync Indicator */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs">
        <div className="flex items-center gap-2">
          <div className="p-1 rounded-md bg-amber-50 text-amber-600 border border-amber-200">
            <GripVertical className="h-4 w-4" />
          </div>
          <div>
            <span className="font-bold text-slate-900">Drag & Drop Pipeline: </span>
            <span className="text-muted-foreground">
              Grab any card to move between stages, or use the "Move" selector on each card.
            </span>
          </div>
        </div>

        <div className="flex items-center gap-3 self-end sm:self-auto">
          {loading && (
            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-solar-500/15 border border-solar-500/30 text-solar-300 font-semibold text-[11px] animate-pulse">
              <Loader2 className="h-3 w-3 animate-spin text-solar-400" />
              <span>Syncing leads...</span>
            </div>
          )}

          <div className="flex items-center gap-2.5 text-[11px] text-muted-foreground font-medium">
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-emerald-400"></span> Permitted
            </span>
            <span className="flex items-center gap-1">
              <span className="h-2 w-2 rounded-full bg-rose-400"></span> Restricted
            </span>
          </div>
        </div>
      </div>

      {/* Error / Conflict Alert Banner */}
      {transitionError && (
        <div className="p-3.5 rounded-xl bg-destructive/15 border border-destructive/30 text-xs text-rose-300 flex items-start justify-between gap-3 animate-in fade-in duration-200">
          <div className="flex items-start gap-2.5">
            <AlertCircle className="h-4 w-4 shrink-0 text-rose-400 mt-0.5" />
            <div>
              <p className="font-bold text-rose-200">Stage Transition Notice</p>
              <p className="text-[11px] text-rose-300/90 mt-0.5">{transitionError}</p>
            </div>
          </div>
          <button
            onClick={() => setTransitionError(null)}
            className="text-[11px] font-semibold text-rose-400 hover:text-white px-2 py-0.5 rounded bg-rose-500/20 hover:bg-rose-500/30 transition-colors"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Permission Info Header when user has read-only access */}
      {!canEdit && (
        <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs text-amber-300 flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 shrink-0 text-amber-400" />
          <span>Read-only view: CRM_EDIT permission required to drag and move leads between stages.</span>
        </div>
      )}

      {/* Kanban Board Horizontal Scroll Container */}
      <div className="overflow-x-auto pb-4 pt-1 custom-scrollbar">
        <div className="flex items-start gap-3.5 min-w-[1900px] px-0.5">
          {KANBAN_COLUMNS.map((column) => {
            const columnLeads = columnData.get(column.status) || [];
            const totalValue = columnValues.get(column.status) || 0;
            const isTargeted = dragOverColumn === column.status;
            const isPermittedTarget = 
              draggedLead && 
              draggedLead.status !== column.status && 
              crmService.isPermittedTransition(draggedLead.status, column.status);
            const isDisallowedTarget = 
              draggedLead && 
              draggedLead.status !== column.status && 
              !isPermittedTarget;

            return (
              <div
                key={column.status}
                onDragOver={(e) => handleDragOver(e, column.status)}
                onDragLeave={(e) => handleDragLeave(e, column.status)}
                onDrop={(e) => handleDrop(e, column.status)}
                className={`w-[290px] shrink-0 rounded-2xl border transition-all duration-200 flex flex-col max-h-[calc(100vh-230px)] shadow-lg backdrop-blur-md ${
                  column.colorClass.border
                } ${
                  isTargeted && isPermittedTarget
                    ? 'border-solar-400 ring-2 ring-solar-400/40 bg-solar-500/10 scale-[1.01]'
                    : isTargeted && isDisallowedTarget
                    ? 'border-rose-500 ring-2 ring-rose-500/40 bg-rose-500/10'
                    : isPermittedTarget
                    ? 'border-solar-500/40 bg-solar-500/5'
                    : 'bg-card/70'
                }`}
              >
                {/* Column Header */}
                <div className={`p-3.5 rounded-t-2xl border-b border-border/80 ${column.colorClass.headerBg} flex flex-col gap-1.5`}>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white tracking-wide">
                        {column.label}
                      </span>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border ${column.colorClass.badge}`}>
                        {columnLeads.length}
                      </span>
                    </div>

                    <div className="text-[11px] font-bold text-solar-400 font-mono">
                      {formatINR(totalValue)}
                    </div>
                  </div>

                  <p className="text-[10px] text-muted-foreground truncate">
                    {column.description}
                  </p>

                  {/* Drag drop hint indicator */}
                  {isPermittedTarget && (
                    <div className="text-[9px] font-bold text-solar-400 bg-solar-500/15 border border-solar-500/30 rounded px-1.5 py-0.5 text-center flex items-center justify-center gap-1">
                      <Sparkles className="h-3 w-3" />
                      <span>Drop to move here</span>
                    </div>
                  )}
                  {isTargeted && isDisallowedTarget && (
                    <div className="text-[9px] font-bold text-rose-400 bg-rose-500/20 border border-rose-500/40 rounded px-1.5 py-0.5 text-center">
                      Invalid transition from {draggedLead?.status}
                    </div>
                  )}
                </div>

                {/* Column Cards Container */}
                <div 
                  onDragOver={(e) => handleDragOver(e, column.status)}
                  onDrop={(e) => handleDrop(e, column.status)}
                  className="p-2.5 overflow-y-auto space-y-2.5 flex-1 min-h-[300px]"
                >
                  {/* Active Drop Target Area */}
                  {isTargeted && isPermittedTarget && (
                    <div className="p-3 border-2 border-dashed border-solar-400 bg-solar-500/20 text-solar-300 rounded-xl flex items-center justify-center gap-2 text-xs font-bold animate-pulse shadow-md">
                      <Sparkles className="h-4 w-4 text-solar-400" />
                      <span>Drop to move lead to {column.label}</span>
                    </div>
                  )}

                  {columnLeads.length === 0 ? (
                    <div className="h-44 flex flex-col items-center justify-center text-center p-4 border border-dashed border-border/60 rounded-xl bg-secondary/10">
                      <FolderOpen className="h-6 w-6 text-muted-foreground/40 mb-1.5" />
                      <p className="text-[11px] font-semibold text-muted-foreground">
                        No leads in {column.label}
                      </p>
                      <p className="text-[10px] text-muted-foreground/70 mt-0.5">
                        {isPermittedTarget ? 'Drag here to advance' : 'Stage is empty'}
                      </p>
                    </div>
                  ) : (
                    columnLeads.map((lead) => {
                      const isUpdating = updatingLeadId === lead.id;
                      const allowedTransitions = PERMITTED_LEAD_TRANSITIONS[lead.status] || [];

                      return (
                        <div
                          key={lead.id}
                          draggable={canEdit && !isUpdating}
                          onDragStart={(e) => handleDragStart(e, lead)}
                          onDragEnd={handleDragEnd}
                          onClick={() => onSelectLead(lead)}
                          id={`kanban-card-${lead.id}`}
                          className={`group relative rounded-xl border border-border/90 bg-white hover:bg-slate-50 p-3 shadow-xs hover:shadow-md transition-all duration-200 cursor-pointer ${
                            canEdit ? 'cursor-grab active:cursor-grabbing hover:border-amber-400' : 'cursor-pointer'
                          } ${
                            draggedLead?.id === lead.id ? 'opacity-40 ring-2 ring-amber-400 scale-95' : ''
                          } ${
                            isUpdating ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          {/* Updating Overlay Spinner */}
                          {isUpdating && (
                            <div className="absolute inset-0 bg-white/80 backdrop-blur-xs rounded-xl flex items-center justify-center z-10">
                              <Loader2 className="h-5 w-5 text-amber-600 animate-spin" />
                            </div>
                          )}

                          {/* Card Header: Drag Grip, Lead ID & Deal Value */}
                          <div className="flex items-center justify-between gap-1 mb-1.5">
                            <div className="flex items-center gap-1.5">
                              {canEdit && (
                                <div 
                                  className="p-1 -ml-1 text-slate-400 group-hover:text-amber-600 hover:text-amber-700 rounded cursor-grab active:cursor-grabbing transition-colors"
                                  title="Drag card to move between stages"
                                >
                                  <GripVertical className="h-3.5 w-3.5" />
                                </div>
                              )}
                              <span className="font-mono text-[10px] font-bold text-amber-700 group-hover:text-amber-800">
                                {lead.leadNumber}
                              </span>
                            </div>

                            <div className="flex items-center gap-1 font-mono text-[11px] font-extrabold text-foreground">
                              <IndianRupee className="h-3 w-3 text-amber-600" />
                              <span>{lead.estimatedValue ? Number(lead.estimatedValue).toLocaleString('en-IN') : '0'}</span>
                            </div>
                          </div>

                          {/* 1. Lead Name */}
                          <div className="mb-1">
                            <h4 className="text-xs font-bold text-slate-900 group-hover:text-amber-700 transition-colors line-clamp-1">
                              {lead.contactPerson}
                            </h4>
                            {lead.companyName && (
                              <p className="text-[10px] text-muted-foreground truncate">
                                {lead.companyName}
                              </p>
                            )}
                          </div>

                          {/* 2. Phone Number */}
                          <div className="flex items-center gap-1.5 text-[11px] text-slate-300 mb-2">
                            <Phone className="h-3 w-3 text-solar-400 shrink-0" />
                            <span className="font-mono">{lead.phone}</span>
                          </div>

                          {/* Solar Interest & Specs */}
                          {lead.productInterest && (
                            <div className="text-[10px] text-muted-foreground bg-secondary/40 px-2 py-0.5 rounded border border-border/50 truncate mb-2">
                              {lead.productInterest}
                            </div>
                          )}

                          {/* 3. Lead Source & Priority Badges */}
                          <div className="flex flex-wrap items-center gap-1.5 mb-2.5">
                            <span className="px-1.5 py-0.5 rounded text-[9px] font-semibold bg-secondary text-muted-foreground border border-border">
                              Source: {lead.source}
                            </span>

                            <span className={`px-1.5 py-0.5 rounded text-[9px] font-bold border ${getTempBadge(lead.temperature)}`}>
                              {lead.temperature}
                            </span>

                            <span className={`text-[9px] font-medium ${getPriorityBadge(lead.priority)}`}>
                              {lead.priority}
                            </span>
                          </div>

                          {/* Meta Information Divider */}
                          <div className="pt-2 border-t border-border/60 space-y-1 text-[10px]">
                            {/* 4. Assigned Salesperson */}
                            <div className="flex items-center justify-between text-muted-foreground">
                              <span className="flex items-center gap-1 text-slate-400">
                                <UserCheck className="h-3 w-3 text-solar-400" /> Sales:
                              </span>
                              <span className="font-medium text-foreground truncate max-w-[130px]">
                                {lead.assignedToName || 'Unassigned'}
                              </span>
                            </div>

                            {/* 5. Next Follow-up Date */}
                            <div className="flex items-center justify-between text-muted-foreground">
                              <span className="flex items-center gap-1 text-slate-400">
                                <Clock className="h-3 w-3 text-purple-400" /> Follow-up:
                              </span>
                              <span className={`font-mono font-medium ${lead.nextFollowUpDate ? 'text-purple-300' : 'text-muted-foreground'}`}>
                                {formatDate(lead.nextFollowUpDate)}
                              </span>
                            </div>

                            {/* 6. Lead Creation Date */}
                            <div className="flex items-center justify-between text-muted-foreground">
                              <span className="flex items-center gap-1 text-slate-400">
                                <Calendar className="h-3 w-3 text-slate-400" /> Created:
                              </span>
                              <span className="font-mono text-muted-foreground">
                                {formatDate(lead.createdAt || lead.createdDate)}
                              </span>
                            </div>

                            {/* Technical Engineer (if assigned) */}
                            {lead.technicalEngineerName && (
                              <div className="flex items-center justify-between text-muted-foreground">
                                <span className="flex items-center gap-1 text-slate-400">
                                  <Wrench className="h-3 w-3 text-purple-400" /> Technical:
                                </span>
                                <span className="font-medium text-purple-300 truncate max-w-[130px]">
                                  {lead.technicalEngineerName}
                                </span>
                              </div>
                            )}

                            {/* Dual-Team Phase Badges & Quotation Ready Indicator */}
                            <div className="flex items-center gap-1 pt-1 flex-wrap">
                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                lead.salesOrderFormStatus === 'COMPLETED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : lead.salesOrderFormStatus === 'DRAFT'
                                  ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                                  : 'bg-secondary text-muted-foreground'
                              }`}>
                                P2: {lead.salesOrderFormStatus ? lead.salesOrderFormStatus.replace('_', ' ') : 'Pending'}
                              </span>

                              <span className={`px-1.5 py-0.5 rounded text-[8px] font-bold ${
                                lead.siteSurveyFormStatus === 'COMPLETED'
                                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30'
                                  : lead.siteSurveyFormStatus
                                  ? 'bg-purple-500/20 text-purple-300 border border-purple-500/30'
                                  : 'bg-secondary text-muted-foreground'
                              }`}>
                                P3: {lead.siteSurveyFormStatus ? lead.siteSurveyFormStatus.replace('_', ' ') : 'Pending'}
                              </span>

                              {lead.isQuotationReady && (
                                <span className="px-1.5 py-0.5 rounded text-[8px] font-bold bg-amber-50 text-amber-800 border border-amber-300 ml-auto animate-pulse">
                                  Quote Ready
                                </span>
                              )}
                            </div>
                          </div>

                          {/* Card Footer: Quick Accessible Stage Mover & Open Details CTA */}
                          <div 
                            className="mt-2.5 pt-2 border-t border-border/40 flex items-center justify-between gap-1"
                            onClick={(e) => e.stopPropagation()}
                          >
                            {/* Accessible stage switcher dropdown for keyboard / touch */}
                            {canEdit && allowedTransitions.length > 0 ? (
                              <div className="flex items-center gap-1">
                                <span className="text-[9px] text-muted-foreground">Move:</span>
                                <select
                                  aria-label={`Move stage for lead ${lead.leadNumber}`}
                                  value=""
                                  onChange={(e) => {
                                    if (e.target.value) {
                                      handleAccessibleMove(lead, e.target.value as LeadStatus);
                                    }
                                  }}
                                  className="text-[9px] font-semibold bg-secondary/80 hover:bg-secondary text-foreground rounded px-1.5 py-0.5 border border-border focus:outline-none focus:ring-1 focus:ring-solar-500 cursor-pointer"
                                >
                                  <option value="">Next stage...</option>
                                  {allowedTransitions.map((target) => (
                                    <option key={target} value={target}>
                                      ➔ {target}
                                    </option>
                                  ))}
                                </select>
                              </div>
                            ) : (
                              <span className="text-[9px] text-muted-foreground italic">
                                {lead.status === 'WON' ? 'Closed Won' : lead.status === 'LOST' ? 'Disqualified' : 'Terminal stage'}
                              </span>
                            )}

                            <div className="flex items-center gap-1">
                              {/* Quick Sales Order Form Button */}
                              {onOpenSalesOrderForm && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenSalesOrderForm(lead);
                                  }}
                                  className="p-1 rounded text-solar-400 hover:text-white hover:bg-solar-500/30 transition-colors"
                                  title="Sales Order Form (Phase 2)"
                                >
                                  <FileText className="h-3 w-3" />
                                </button>
                              )}

                              {/* Quick Transfer to Technical Engineer Button */}
                              {onOpenTransferTechnical && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenTransferTechnical(lead);
                                  }}
                                  className="p-1 rounded text-blue-400 hover:text-white hover:bg-blue-500/30 transition-colors"
                                  title={lead.technicalEngineerName ? `Assigned Tech: ${lead.technicalEngineerName} (Reassign)` : "Transfer to Technical Engineer"}
                                >
                                  <Wrench className="h-3 w-3" />
                                </button>
                              )}

                              {/* Quick Site Survey Checklist Button */}
                              {onOpenSiteSurvey && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onOpenSiteSurvey(lead);
                                  }}
                                  className="p-1 rounded text-purple-400 hover:text-white hover:bg-purple-500/30 transition-colors"
                                  title="Site Survey Checklist (Phase 3)"
                                >
                                  <ClipboardCheck className="h-3 w-3" />
                                </button>
                              )}

                              {/* Quick Prepare Quotation Button */}
                              {lead.isQuotationReady && onPrepareQuotation && canPrepareQuotation && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onPrepareQuotation(lead);
                                  }}
                                  className="p-1 rounded text-emerald-400 hover:text-white hover:bg-emerald-500/30 transition-colors"
                                  title="Prepare Quotation (Both forms completed)"
                                >
                                  <Calculator className="h-3 w-3" />
                                </button>
                              )}

                              {canDeleteLead && onDeleteLead && (
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    onDeleteLead(lead);
                                  }}
                                  className="p-1 rounded text-rose-400 hover:text-white hover:bg-rose-500/30 transition-colors"
                                  title="Delete Lead (Admin Only)"
                                  aria-label={`Delete lead ${lead.leadNumber}`}
                                >
                                  <Trash2 className="h-3 w-3" />
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onSelectLead(lead)}
                                className="text-[10px] font-bold text-solar-400 hover:text-solar-300 flex items-center gap-0.5 group-hover:translate-x-0.5 transition-transform"
                              >
                                <span>View</span>
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
