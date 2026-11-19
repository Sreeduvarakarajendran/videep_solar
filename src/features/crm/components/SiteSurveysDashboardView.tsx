import React, { useState, useMemo } from 'react';
import { 
  ClipboardCheck, 
  Camera, 
  Video, 
  User, 
  Calendar, 
  CheckCircle2, 
  Clock, 
  Search, 
  Filter, 
  FileText, 
  Wrench,
  RefreshCw
} from 'lucide-react';
import { Lead, UserProfile, SiteSurveyFormStatus } from '@/types';
import { getCanonicalCustomerName } from '../utils/leadUtils';
import { SurveyMediaGalleryModal } from './SurveyMediaGalleryModal';

interface SiteSurveysDashboardViewProps {
  leads: Lead[];
  teamMembers: UserProfile[];
  currentUser: { uid: string; name: string; role?: string };
  onOpenSiteSurvey: (lead: Lead) => void;
  onSelectLead: (lead: Lead) => void;
  onRefresh?: () => void;
}

type DateRangePreset = 'ALL' | 'TODAY' | 'THIS_WEEK' | 'THIS_MONTH' | 'CUSTOM';

export const SiteSurveysDashboardView: React.FC<SiteSurveysDashboardViewProps> = ({
  leads,
  teamMembers,
  currentUser,
  onOpenSiteSurvey,
  onSelectLead,
  onRefresh,
}) => {
  const [selectedTechId, setSelectedTechId] = useState<string>(
    currentUser?.role === 'TECHNICAL' ? currentUser.uid : 'ALL'
  );
  const [datePreset, setDatePreset] = useState<DateRangePreset>('ALL');
  const [startDate, setStartDate] = useState<string>('');
  const [endDate, setEndDate] = useState<string>('');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [galleryLead, setGalleryLead] = useState<Lead | null>(null);

  // 1. Populate Technicians Dynamically from users with role === 'TECHNICAL' or assigned surveys
  const technicians = useMemo(() => {
    const techMap = new Map<string, { uid: string; name: string; email?: string; role: string }>();

    // From team members
    teamMembers.forEach((m) => {
      const isTech = 
        m.role === 'TECHNICAL' || 
        (m as any).roleId === 'role_technical' || 
        (m as any).roleId?.includes?.('technical') ||
        m.email?.toLowerCase().includes('technical');
      if (isTech) {
        techMap.set(m.uid, {
          uid: m.uid,
          name: m.name || m.displayName || 'Technician',
          email: m.email,
          role: m.role || 'TECHNICAL',
        });
      }
    });

    // Also include technicians found in leads
    leads.forEach((l) => {
      if (l.technicalEngineerId && l.technicalEngineerName && !techMap.has(l.technicalEngineerId)) {
        techMap.set(l.technicalEngineerId, {
          uid: l.technicalEngineerId,
          name: l.technicalEngineerName,
          role: 'TECHNICAL',
        });
      }
      if (l.siteSurveyChecklist?.completedBy && l.siteSurveyChecklist?.completedByName && !techMap.has(l.siteSurveyChecklist.completedBy)) {
        techMap.set(l.siteSurveyChecklist.completedBy, {
          uid: l.siteSurveyChecklist.completedBy,
          name: l.siteSurveyChecklist.completedByName,
          role: 'TECHNICAL',
        });
      }
    });

    return Array.from(techMap.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [teamMembers, leads]);

  // Selected technician object
  const activeTechnician = useMemo(() => {
    if (selectedTechId === 'ALL') return null;
    return technicians.find((t) => t.uid === selectedTechId) || null;
  }, [technicians, selectedTechId]);

  // 2. Filter Leads relevant to Site Surveys
  const surveyLeads = useMemo(() => {
    return leads.filter((l) => {
      // Must be assigned to technical or have survey data
      const isRelevant = 
        Boolean(l.technicalEngineerId) || 
        Boolean(l.siteSurveyChecklist) || 
        Boolean(l.siteSurveyFormStatus) || 
        Boolean(l.siteSurveyStatus) ||
        l.workflowStage === 'TECHNICAL_ASSIGNED' ||
        l.workflowStage === 'SURVEY_COMPLETED';
      return isRelevant;
    });
  }, [leads]);

  // 3. Apply Filters: Technician, Date Range, Status & Search Query
  const filteredLeads = useMemo(() => {
    return surveyLeads.filter((lead) => {
      // Technician Filter
      if (selectedTechId !== 'ALL') {
        const matchesTech = 
          lead.technicalEngineerId === selectedTechId ||
          lead.assignedTechnicalId === selectedTechId ||
          lead.siteSurveyChecklist?.completedBy === selectedTechId ||
          lead.siteSurveyChecklist?.surveyorName?.toLowerCase() === activeTechnician?.name?.toLowerCase();
        if (!matchesTech) return false;
      }

      // Status Filter
      if (statusFilter !== 'ALL') {
        const isDone = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED';
        if (statusFilter === 'COMPLETED' && !isDone) return false;
        if (statusFilter === 'PENDING' && isDone) return false;
      }

      // Date Range Filter
      const dateToCheck = lead.siteSurveyChecklist?.completedAt || lead.siteSurveyUpdatedAt || lead.technicalAssignedAt || lead.createdDate;
      if (dateToCheck) {
        const itemDate = new Date(dateToCheck);
        const now = new Date();

        if (datePreset === 'TODAY') {
          const isToday = itemDate.toDateString() === now.toDateString();
          if (!isToday) return false;
        } else if (datePreset === 'THIS_WEEK') {
          const weekAgo = new Date();
          weekAgo.setDate(now.getDate() - 7);
          if (itemDate < weekAgo) return false;
        } else if (datePreset === 'THIS_MONTH') {
          const monthAgo = new Date();
          monthAgo.setDate(now.getDate() - 30);
          if (itemDate < monthAgo) return false;
        } else if (datePreset === 'CUSTOM') {
          if (startDate && new Date(startDate) > itemDate) return false;
          if (endDate) {
            const end = new Date(endDate);
            end.setHours(23, 59, 59, 999);
            if (itemDate > end) return false;
          }
        }
      }

      // Search Query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const custName = getCanonicalCustomerName(lead).toLowerCase();
        const leadNum = (lead.leadNumber || '').toLowerCase();
        const surveyId = (lead.siteSurveyId || '').toLowerCase();
        const techName = (lead.technicalEngineerName || '').toLowerCase();
        const phone = (lead.phone || '').toLowerCase();
        const consumerNo = (lead.siteSurveyChecklist?.consumerNo || lead.serviceDetailsPdf?.extractedData?.consumerNumber || '').toLowerCase();

        return (
          custName.includes(query) ||
          leadNum.includes(query) ||
          surveyId.includes(query) ||
          techName.includes(query) ||
          phone.includes(query) ||
          consumerNo.includes(query)
        );
      }

      return true;
    });
  }, [surveyLeads, selectedTechId, activeTechnician, datePreset, startDate, endDate, statusFilter, searchQuery]);

  // 4. Calculate Aggregate Metrics dynamically from Real Firestore Data
  const metrics = useMemo(() => {
    let assigned = 0;
    let completed = 0;
    let pending = 0;
    let photosCount = 0;
    let videosCount = 0;

    filteredLeads.forEach((l) => {
      assigned++;
      const isCompleted = l.siteSurveyFormStatus === 'COMPLETED' || l.siteSurveyStatus === 'COMPLETED' || Boolean(l.siteSurveyChecklist?.completedAt);
      if (isCompleted) {
        completed++;
        // Count photos
        const mediaPhotos = l.siteSurveyChecklist?.mediaSubmission?.photos?.length;
        const fallbackPhotos = l.surveyDetails?.sitePhotoUrls?.length || l.siteSurveyChecklist?.photos?.length || 0;
        photosCount += (mediaPhotos !== undefined ? mediaPhotos : fallbackPhotos);

        // Count videos
        const hasMediaVideo = Boolean(l.siteSurveyChecklist?.mediaSubmission?.video?.url);
        const fallbackVideos = l.surveyDetails?.siteVideoUrls?.length || l.siteSurveyChecklist?.videos?.length || 0;
        videosCount += (hasMediaVideo ? 1 : (fallbackVideos > 0 ? 1 : 0));
      } else {
        pending++;
      }
    });

    return {
      assigned,
      completed,
      pending,
      photosCount,
      videosCount,
    };
  }, [filteredLeads]);

  const getSurveyStatusBadge = (st?: SiteSurveyFormStatus, isDone?: boolean) => {
    if (st === 'COMPLETED' || isDone) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="h-3 w-3" />
          <span>Completed</span>
        </span>
      );
    }
    if (st === 'IN_PROGRESS' || st === 'DRAFT') {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <Clock className="h-3 w-3" />
          <span>Draft / In Progress</span>
        </span>
      );
    }
    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-500/15 text-amber-400 border border-amber-500/30">
        <Clock className="h-3 w-3" />
        <span>Pending Visit</span>
      </span>
    );
  };

  const getMediaStatusBadge = (lead: Lead) => {
    const media = lead.siteSurveyChecklist?.mediaSubmission;
    const photos = media?.photos?.length || lead.surveyDetails?.sitePhotoUrls?.length || lead.siteSurveyChecklist?.photos?.length || 0;
    const hasVideo = Boolean(media?.video?.url || (lead.surveyDetails as any)?.siteVideoUrls?.[0] || lead.siteSurveyChecklist?.videos?.[0]);

    if (photos === 4 && hasVideo) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
          <CheckCircle2 className="h-3 w-3" />
          <span>4 Photos + 1 Video Verified</span>
        </span>
      );
    }

    if (photos > 0 || hasVideo) {
      return (
        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-500/15 text-purple-400 border border-purple-500/30">
          <span>{photos}/4 Photos • {hasVideo ? '1/1' : '0/1'} Video</span>
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-secondary text-muted-foreground border border-border">
        <span>No Media Uploaded</span>
      </span>
    );
  };

  return (
    <div className="space-y-6">

      {/* Top Header & Refresh */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-border">
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <ClipboardCheck className="h-6 w-6 text-purple-400" />
            <span>Site Surveys & Media Management</span>
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Monitor technician physical rooftop inspections, audit certified site coordinates, and inspect 4-photo & walk-around video submissions.
          </p>
        </div>

        {onRefresh && (
          <button
            type="button"
            onClick={onRefresh}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 border border-border text-xs font-semibold text-foreground transition-colors cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Refresh Telemetry</span>
          </button>
        )}
      </div>

      {/* Filter Bar: Dynamic Technician Selector & Date Range */}
      <div className="bg-card border border-border rounded-2xl p-4 shadow-sm space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          
          {/* Technician Dropdown */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5 text-purple-400" />
              <span>Select Technician</span>
            </label>
            <select
              value={selectedTechId}
              onChange={(e) => setSelectedTechId(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer font-medium"
            >
              <option value="ALL">All Technicians ({technicians.length})</option>
              {technicians.map((tech) => (
                <option key={tech.uid} value={tech.uid}>
                  {tech.name} {tech.email ? `(${tech.email})` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Date Range Preset */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 text-purple-400" />
              <span>Date Range</span>
            </label>
            <select
              value={datePreset}
              onChange={(e) => setDatePreset(e.target.value as DateRangePreset)}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer font-medium"
            >
              <option value="ALL">All Time</option>
              <option value="TODAY">Today</option>
              <option value="THIS_WEEK">This Week (Last 7 Days)</option>
              <option value="THIS_MONTH">This Month (Last 30 Days)</option>
              <option value="CUSTOM">Custom Date Range</option>
            </select>
          </div>

          {/* Status Filter */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Filter className="h-3.5 w-3.5 text-purple-400" />
              <span>Survey Status</span>
            </label>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none cursor-pointer font-medium"
            >
              <option value="ALL">All Statuses</option>
              <option value="COMPLETED">Completed</option>
              <option value="PENDING">Pending / In Progress</option>
            </select>
          </div>

          {/* Search Input */}
          <div>
            <label className="block text-[11px] font-bold text-muted-foreground uppercase tracking-wider mb-1.5 flex items-center gap-1.5">
              <Search className="h-3.5 w-3.5 text-purple-400" />
              <span>Search Records</span>
            </label>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by name, lead #, consumer #..."
              className="w-full px-3 py-2 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
            />
          </div>

        </div>

        {/* Custom Date Pickers */}
        {datePreset === 'CUSTOM' && (
          <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-border text-xs">
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">From:</span>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
              />
            </div>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">To:</span>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="px-3 py-1.5 bg-background border border-input rounded-lg text-xs text-foreground focus:ring-1 focus:ring-purple-500 outline-none"
              />
            </div>
          </div>
        )}
      </div>

      {/* 6 Summary KPI Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        
        {/* Card 1: Selected Technician */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Technician</span>
            <User className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-sm font-bold text-foreground line-clamp-1">
            {activeTechnician ? activeTechnician.name : 'All Technicians'}
          </p>
          <span className="text-[10px] text-muted-foreground font-mono">
            {activeTechnician ? (activeTechnician.email || 'Technical Role') : `${technicians.length} Active Engineers`}
          </span>
        </div>

        {/* Card 2: Total Assigned */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Total Assigned</span>
            <ClipboardCheck className="h-4 w-4 text-blue-400" />
          </div>
          <p className="text-2xl font-bold text-foreground">
            {metrics.assigned}
          </p>
          <span className="text-[10px] text-muted-foreground">
            Surveys in pipeline
          </span>
        </div>

        {/* Card 3: Completed Surveys */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Completed</span>
            <CheckCircle2 className="h-4 w-4 text-emerald-400" />
          </div>
          <p className="text-2xl font-bold text-emerald-400">
            {metrics.completed}
          </p>
          <span className="text-[10px] text-muted-foreground">
            Certified & synced
          </span>
        </div>

        {/* Card 4: Pending Surveys */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Pending</span>
            <Clock className="h-4 w-4 text-amber-400" />
          </div>
          <p className="text-2xl font-bold text-amber-400">
            {metrics.pending}
          </p>
          <span className="text-[10px] text-muted-foreground">
            Awaiting inspection
          </span>
        </div>

        {/* Card 5: Total Submitted Photos */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Total Photos</span>
            <Camera className="h-4 w-4 text-purple-400" />
          </div>
          <p className="text-2xl font-bold text-purple-400">
            {metrics.photosCount}
          </p>
          <span className="text-[10px] text-muted-foreground">
            Stored in Cloud Storage
          </span>
        </div>

        {/* Card 6: Total Submitted Videos */}
        <div className="p-4 bg-card border border-border rounded-2xl shadow-xs">
          <div className="flex items-center justify-between text-muted-foreground mb-2">
            <span className="text-[11px] font-semibold">Total Videos</span>
            <Video className="h-4 w-4 text-indigo-400" />
          </div>
          <p className="text-2xl font-bold text-indigo-400">
            {metrics.videosCount}
          </p>
          <span className="text-[10px] text-muted-foreground">
            360° walk-arounds
          </span>
        </div>

      </div>

      {/* Survey Records Table */}
      <div className="bg-card border border-border rounded-2xl overflow-hidden shadow-sm">
        <div className="px-5 py-4 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-2">
            <h3 className="text-sm font-bold text-foreground">
              Survey Inspection Records
            </h3>
            <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-secondary text-muted-foreground">
              {filteredLeads.length} Records
            </span>
          </div>

          <span className="text-xs text-muted-foreground">
            Click any row to open lead profile or inspect media
          </span>
        </div>

        {filteredLeads.length === 0 ? (
          <div className="p-12 text-center flex flex-col items-center justify-center gap-3 text-muted-foreground">
            <ClipboardCheck className="h-10 w-10 opacity-30 text-purple-400" />
            <p className="text-sm font-semibold text-foreground">No Site Survey Records Found</p>
            <p className="text-xs text-muted-foreground max-w-md">
              No survey inspections match the selected technician, date range, or search criteria.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-secondary/40 border-b border-border text-muted-foreground font-semibold uppercase text-[10px] tracking-wider">
                  <th className="py-3 px-4">Customer Name</th>
                  <th className="py-3 px-4">Lead / Survey ID</th>
                  <th className="py-3 px-4">Technician Name</th>
                  <th className="py-3 px-4">Submission Date</th>
                  <th className="py-3 px-4">Survey Status</th>
                  <th className="py-3 px-4">Media Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filteredLeads.map((lead) => {
                  const custName = getCanonicalCustomerName(lead);
                  const isDone = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyStatus === 'COMPLETED';
                  const submissionDate = lead.siteSurveyChecklist?.completedAt || lead.siteSurveyUpdatedAt || lead.technicalAssignedAt;

                  return (
                    <tr 
                      key={lead.id}
                      className="hover:bg-secondary/20 transition-colors cursor-pointer group"
                      onClick={() => onSelectLead(lead)}
                    >
                      {/* Customer Name */}
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-foreground group-hover:text-purple-400 transition-colors">
                          {custName}
                        </div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1.5 mt-0.5">
                          <span>{lead.phone || '—'}</span>
                          {lead.city && <span>• {lead.city}</span>}
                        </div>
                      </td>

                      {/* Lead / Survey ID */}
                      <td className="py-3.5 px-4 font-mono text-[11px]">
                        <span className="font-semibold text-foreground">{lead.leadNumber}</span>
                        <div className="text-muted-foreground text-[10px]">
                          {lead.siteSurveyId || `srv_${lead.id}`}
                        </div>
                      </td>

                      {/* Technician */}
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-foreground flex items-center gap-1.5">
                          <Wrench className="h-3 w-3 text-purple-400" />
                          <span>{lead.technicalEngineerName || lead.siteSurveyChecklist?.surveyorName || 'Unassigned'}</span>
                        </div>
                        {lead.discomDetails?.discomName && (
                          <span className="text-[10px] text-muted-foreground">
                            {lead.discomDetails.discomName}
                          </span>
                        )}
                      </td>

                      {/* Submission Date */}
                      <td className="py-3.5 px-4 text-muted-foreground">
                        {submissionDate ? (
                          <>
                            <div className="font-medium text-foreground">
                              {new Date(submissionDate).toLocaleDateString('en-IN')}
                            </div>
                            <div className="text-[10px]">
                              {new Date(submissionDate).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                            </div>
                          </>
                        ) : (
                          <span>Awaiting Inspection</span>
                        )}
                      </td>

                      {/* Survey Status */}
                      <td className="py-3.5 px-4">
                        {getSurveyStatusBadge(lead.siteSurveyFormStatus, isDone)}
                      </td>

                      {/* Media Status */}
                      <td className="py-3.5 px-4">
                        {getMediaStatusBadge(lead)}
                      </td>

                      {/* Action CTAs */}
                      <td className="py-3.5 px-4 text-right" onClick={(e) => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setGalleryLead(lead)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-600/10 hover:bg-purple-600/20 text-purple-300 border border-purple-500/20 text-xs font-semibold transition-colors cursor-pointer"
                            title="Inspect Media Gallery"
                          >
                            <Camera className="h-3.5 w-3.5" />
                            <span>Media Gallery</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenSiteSurvey(lead)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground border border-border text-xs font-semibold transition-colors cursor-pointer"
                            title="Open Site Survey Checklist"
                          >
                            <FileText className="h-3.5 w-3.5" />
                            <span>Checklist</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Media Gallery Lightbox & Player Modal */}
      {galleryLead && (
        <SurveyMediaGalleryModal
          isOpen={Boolean(galleryLead)}
          onClose={() => setGalleryLead(null)}
          lead={galleryLead}
        />
      )}

    </div>
  );
};
