import React, { useState, useEffect } from 'react';
import { 
  X, 
  User, 
  Sun, 
  Calendar, 
  FileSpreadsheet, 
  Save, 
  AlertCircle, 
  Loader2,
  FileCheck
} from 'lucide-react';
import { 
  Lead, 
  LeadStatus, 
  FollowUpType 
} from '@/types';
import { crmService } from '@/services/crmService';

interface LeadCompletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (updatedLead: Lead) => void;
  lead: Lead | null;
  currentUser: { uid: string; name: string; role?: string };
}

export const LeadCompletionModal: React.FC<LeadCompletionModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  lead,
  currentUser,
}) => {
  // Editable fields
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('Gujarat');
  const [pincode, setPincode] = useState('');

  const [customerType, setCustomerType] = useState<'Residential' | 'Commercial' | 'Industrial' | 'Agricultural'>('Commercial');
  const [systemType, setSystemType] = useState<'On-Grid' | 'Off-Grid' | 'Hybrid' | 'Commercial'>('On-Grid');
  const [capacityKw, setCapacityKw] = useState<string>('10');
  const [estimatedBudget, setEstimatedBudget] = useState<string>('500000');
  const [productInterest, setProductInterest] = useState('Rooftop Solar PV Plant');
  const [siteSurveyStatus, setSiteSurveyStatus] = useState<'PENDING' | 'SCHEDULED' | 'COMPLETED' | 'NOT_REQUIRED'>('PENDING');
  const [roofAnalysisRemarks, setRoofAnalysisRemarks] = useState('');
  const [customerRequirement, setCustomerRequirement] = useState('');

  const [followUpDate, setFollowUpDate] = useState('');
  const [followUpType, setFollowUpType] = useState<FollowUpType>('Call');
  const [leadStatus, setLeadStatus] = useState<LeadStatus>('CONTACTED');
  const [salesRemarks, setSalesRemarks] = useState('');
  const [lostReason, setLostReason] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'form' | 'original'>('form');

  useEffect(() => {
    if (lead) {
      setName(lead.name || lead.contactPerson || '');
      setPhone(lead.phone || '');
      setAltPhone(lead.altPhone || '');
      setEmail(lead.email || '');
      setAddress(lead.address || '');
      setCity(lead.city || '');
      setState(lead.state || 'Gujarat');
      setPincode(lead.pincode || '');

      setCustomerType((lead.customerType as any) || 'Commercial');
      setSystemType((lead.systemType as any) || 'On-Grid');
      setCapacityKw(lead.capacityKw ? String(lead.capacityKw) : (lead.technicalConfig?.proposedCapacityKw ? String(lead.technicalConfig.proposedCapacityKw) : '10'));
      setEstimatedBudget(String(lead.estimatedValue || 500000));
      setProductInterest(lead.productInterest || 'Rooftop Solar PV Plant');
      setSiteSurveyStatus((lead.siteSurveyStatus as any) || 'PENDING');
      setRoofAnalysisRemarks(lead.roofAnalysisRemarks || '');
      setCustomerRequirement(lead.requirement || '');

      setFollowUpDate(lead.nextFollowUpDate ? lead.nextFollowUpDate.slice(0, 16) : '');
      setLeadStatus(lead.status || 'CONTACTED');
      setSalesRemarks(lead.remarks || '');
      setLostReason(lead.lostReason || '');
    }
    setErrorMsg(null);
  }, [lead, isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !lead) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Full name is required.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Phone number is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const updates: Partial<Lead> = {
        contactPerson: name.trim(),
        name: name.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        customerType,
        systemType,
        capacityKw: Number(capacityKw) || 0,
        estimatedValue: Number(estimatedBudget) || 0,
        productInterest: productInterest.trim(),
        siteSurveyStatus,
        roofAnalysisRemarks: roofAnalysisRemarks.trim() || undefined,
        requirement: customerRequirement.trim(),
        status: leadStatus,
        remarks: salesRemarks.trim() || undefined,
        lostReason: leadStatus === 'LOST' ? (lostReason.trim() || 'Lost to competitor') : undefined,
        nextFollowUpDate: followUpDate ? new Date(followUpDate).toISOString() : undefined,
      };

      const updated = await crmService.completeLeadDetails(lead.id, updates, currentUser);

      // If salesperson scheduled a follow-up date and time, create the follow-up record
      if (followUpDate) {
        try {
          await crmService.createFollowUp({
            organizationId: lead.organizationId,
            leadId: lead.id,
            leadName: name.trim(),
            leadPhone: phone.trim(),
            assignedTo: currentUser.uid,
            assignedToName: currentUser.name,
            type: followUpType,
            scheduledAt: new Date(followUpDate).toISOString(),
            remarks: `Follow-up scheduled from Sales Completion Form. ${salesRemarks.trim()}`,
          }, currentUser);
        } catch (fuErr) {
          console.warn('Follow-up auto-creation note:', fuErr);
        }
      }

      onSuccess(updated);
      onClose();
    } catch (err: unknown) {
      console.error('Error saving lead completion:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save lead updates.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-card border border-border w-full max-w-4xl rounded-2xl shadow-2xl flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
        
        {/* Header — Light Slate-50 */}
        <div className="px-6 py-4 border-b border-border flex items-center justify-between bg-slate-50">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-amber-50 text-amber-600 border border-amber-200">
              <FileCheck className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-foreground">
                  Complete Lead Information
                </h2>
                <span className="font-mono text-xs px-2 py-0.5 rounded bg-amber-50 text-amber-800 font-bold border border-amber-200">
                  #{lead.leadNumber}
                </span>
                {lead.importBatchId && (
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 flex items-center gap-1">
                    <FileSpreadsheet className="h-3 w-3" />
                    <span>Imported</span>
                  </span>
                )}
              </div>
              <p className="text-xs text-muted-foreground mt-0.5">
                Update customer technical specs, solar requirements, and follow-up activities. Partial progress is automatically saved.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            title="Close dialog (Esc)"
            aria-label="Close dialog"
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer flex items-center justify-center group"
          >
            <X className="h-5 w-5 group-hover:rotate-90 transition-transform duration-200" strokeWidth={2.5} />
          </button>
        </div>

        {/* Tab switch between completion form and original imported data */}
        <div className="px-6 py-2.5 bg-secondary/30 border-b border-border flex items-center justify-between text-xs">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setActiveTab('form')}
              className={`px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'form' 
                  ? 'bg-solar-500 text-navy-950 font-bold shadow-sm' 
                  : 'text-muted-foreground hover:text-white'
              }`}
            >
              Sales Completion Form
            </button>
            <button
              type="button"
              onClick={() => setActiveTab('original')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg font-semibold transition-all ${
                activeTab === 'original' 
                  ? 'bg-solar-500 text-navy-950 font-bold shadow-sm' 
                  : 'text-muted-foreground hover:text-white'
              }`}
            >
              <FileSpreadsheet className="h-3.5 w-3.5" />
              <span>Original Imported Details</span>
              {lead.additionalFields && Object.keys(lead.additionalFields).length > 0 && (
                <span className="w-2 h-2 rounded-full bg-solar-400" />
              )}
            </button>
          </div>

          <span className="text-[11px] text-muted-foreground hidden sm:inline">
            Assigned to: <strong className="text-foreground">{lead.assignedToName || 'Unassigned'}</strong>
          </span>
        </div>

        {/* Error Banner */}
        {errorMsg && (
          <div className="mx-6 mt-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/30 flex items-start gap-2.5 text-xs text-rose-600">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-rose-500" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Body Content */}
        <div className="flex-1 overflow-y-auto p-6 space-y-6 bg-card">

          {/* TAB 1: FORM */}
          {activeTab === 'form' && (
            <form id="leadCompletionForm" onSubmit={handleSubmit} className="space-y-6">

              {/* Section 1: Customer Contact Info */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <User className="h-4 w-4 text-solar-500" />
                  <span>1. Contact & Identity Information</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Full Name *</label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Customer Name"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Primary Phone *</label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="10-digit mobile"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Alternate Phone</label>
                    <input
                      type="text"
                      value={altPhone}
                      onChange={(e) => setAltPhone(e.target.value)}
                      placeholder="Optional"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Email Address</label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="client@example.com"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Address / Street</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Premises address"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">City</label>
                    <input
                      type="text"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="Surat"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">State & Pincode</label>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={state}
                        onChange={(e) => setState(e.target.value)}
                        placeholder="Gujarat"
                        className="w-2/3 px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                      />
                      <input
                        type="text"
                        value={pincode}
                        onChange={(e) => setPincode(e.target.value)}
                        placeholder="Pincode"
                        className="w-1/3 px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* Section 2: Solar Technical & Commercial Config */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Sun className="h-4 w-4 text-solar-500" />
                  <span>2. Solar Technical & Commercial Scope</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Customer Type</label>
                    <select
                      value={customerType}
                      onChange={(e) => setCustomerType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    >
                      <option value="Residential">Residential</option>
                      <option value="Commercial">Commercial</option>
                      <option value="Industrial">Industrial</option>
                      <option value="Agricultural">Agricultural</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">System Architecture</label>
                    <select
                      value={systemType}
                      onChange={(e) => setSystemType(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    >
                      <option value="On-Grid">On-Grid (Net Metered)</option>
                      <option value="Off-Grid">Off-Grid (Battery Bank)</option>
                      <option value="Hybrid">Hybrid (Grid + Storage)</option>
                      <option value="Commercial">Commercial Mega-Watt</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Required Capacity (kW)</label>
                    <input
                      type="number"
                      step="0.5"
                      value={capacityKw}
                      onChange={(e) => setCapacityKw(e.target.value)}
                      placeholder="e.g. 15 kW"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Estimated Budget (₹)</label>
                    <input
                      type="number"
                      value={estimatedBudget}
                      onChange={(e) => setEstimatedBudget(e.target.value)}
                      placeholder="e.g. 750000"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Site Survey Status</label>
                    <select
                      value={siteSurveyStatus}
                      onChange={(e) => setSiteSurveyStatus(e.target.value as any)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    >
                      <option value="PENDING">PENDING (Yet to visit)</option>
                      <option value="SCHEDULED">SCHEDULED (Visit arranged)</option>
                      <option value="COMPLETED">COMPLETED (Survey complete)</option>
                      <option value="NOT_REQUIRED">NOT REQUIRED</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Roof & Shadow Analysis Remarks</label>
                    <input
                      type="text"
                      value={roofAnalysisRemarks}
                      onChange={(e) => setRoofAnalysisRemarks(e.target.value)}
                      placeholder="e.g. RCC roof, shadow-free south-facing 1200 sqft available"
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>
                </div>

                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700">Customer Requirement Details</label>
                  <textarea
                    rows={2}
                    value={customerRequirement}
                    onChange={(e) => setCustomerRequirement(e.target.value)}
                    placeholder="Specific requirements, tariff savings target, sanctioned load details..."
                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                  />
                </div>
              </div>

              {/* Section 3: Status, Follow-Up & Sales Notes */}
              <div className="space-y-3">
                <h3 className="text-xs font-bold text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                  <Calendar className="h-4 w-4 text-solar-500" />
                  <span>3. Status & Follow-Up Activities</span>
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Lead Status</label>
                    <select
                      value={leadStatus}
                      onChange={(e) => setLeadStatus(e.target.value as LeadStatus)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs font-bold shadow-xs transition-all"
                    >
                      <option value="NEW">NEW</option>
                      <option value="ASSIGNED">ASSIGNED</option>
                      <option value="CONTACTED">CONTACTED</option>
                      <option value="FOLLOW_UP">FOLLOW_UP</option>
                      <option value="QUALIFIED">QUALIFIED</option>
                      <option value="OPPORTUNITY">OPPORTUNITY</option>
                      <option value="WON">WON</option>
                      <option value="LOST">LOST</option>
                      <option value="CLOSED">CLOSED</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Schedule Next Follow-Up</label>
                    <input
                      type="datetime-local"
                      value={followUpDate}
                      onChange={(e) => setFollowUpDate(e.target.value)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    />
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-slate-700">Follow-Up Channel</label>
                    <select
                      value={followUpType}
                      onChange={(e) => setFollowUpType(e.target.value as FollowUpType)}
                      className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                    >
                      <option value="Call">Phone Call</option>
                      <option value="Site Visit">Site Visit Survey</option>
                      <option value="WhatsApp">WhatsApp</option>
                      <option value="Meeting">In-Person Meeting</option>
                      <option value="Email">Email</option>
                    </select>
                  </div>
                </div>

                {leadStatus === 'LOST' && (
                  <div className="space-y-1 text-xs">
                    <label className="font-semibold text-rose-600">Lost Reason (Required if marking LOST)</label>
                    <input
                      type="text"
                      value={lostReason}
                      onChange={(e) => setLostReason(e.target.value)}
                      placeholder="e.g. Budget constraints, opted for competitor, rooftop structural failure..."
                      className="w-full px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-900 placeholder:text-rose-400 focus:outline-none focus:ring-2 focus:ring-rose-500/40 text-xs shadow-xs transition-all"
                    />
                  </div>
                )}

                <div className="space-y-1 text-xs">
                  <label className="font-semibold text-slate-700">Sales Remarks / Call Outcomes</label>
                  <textarea
                    rows={2}
                    value={salesRemarks}
                    onChange={(e) => setSalesRemarks(e.target.value)}
                    placeholder="Consultation summary, discussion notes, client sentiment..."
                    className="w-full px-3 py-2 rounded-lg bg-background border border-input text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-solar-500/50 focus:border-solar-500 text-xs shadow-xs transition-all"
                  />
                </div>
              </div>

            </form>
          )}

          {/* TAB 2: ORIGINAL IMPORTED DETAILS */}
          {activeTab === 'original' && (
            <div className="space-y-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200 pb-2">
                  <div className="flex items-center gap-2">
                    <FileSpreadsheet className="h-4 w-4 text-solar-500" />
                    <span className="font-bold text-slate-900 text-sm">Original Import File Data</span>
                  </div>
                  {lead.importBatchId && (
                    <span className="font-mono text-[10px] text-slate-500">
                      Batch ID: {lead.importBatchId}
                    </span>
                  )}
                </div>

                <p className="text-slate-600 text-[11px]">
                  This section preserves the exact snapshot received from the Excel/CSV file before any salesperson modifications.
                </p>

                {lead.originalImportedData ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-2">
                    {Object.entries(lead.originalImportedData).map(([col, val]) => (
                      <div key={col} className="p-2.5 rounded-lg bg-white border border-slate-200 shadow-xs">
                        <span className="text-[10px] text-slate-500 font-semibold block">{col}</span>
                        <span className="text-xs text-slate-900 font-semibold break-words">
                          {String(val ?? '') || <em className="text-slate-400 text-[10px]">Empty</em>}
                        </span>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="p-4 rounded-lg bg-slate-100 text-slate-500 italic text-center border border-slate-200">
                    This lead was created manually or does not contain an imported raw snapshot.
                  </div>
                )}
              </div>

              {/* Additional Custom Fields Box */}
              {lead.additionalFields && Object.keys(lead.additionalFields).length > 0 && (
                <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                  <span className="font-bold text-slate-900 text-xs block">
                    Custom Additional Fields Retained ({Object.keys(lead.additionalFields).length}/4)
                  </span>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1">
                    {Object.entries(lead.additionalFields).map(([k, v]) => (
                      <div key={k} className="p-2 rounded-lg bg-white border border-amber-300/80 shadow-xs">
                        <span className="text-[10px] text-amber-700 block font-semibold">{k}</span>
                        <span className="text-xs text-slate-900 font-medium break-words">{String(v ?? '')}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

        </div>

        {/* Footer Actions */}
        <div className="px-6 py-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
          <span className="text-[11px] text-slate-600 italic">
            * Required fields: Name & Phone. Partial progress can be saved anytime.
          </span>

          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 transition-all cursor-pointer shadow-sm active:scale-95"
            >
              Cancel
            </button>

            <button
              type="submit"
              form="leadCompletionForm"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-lg bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs shadow-xs transition-all cursor-pointer disabled:opacity-50"
            >
              {isSubmitting ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              <span>Save Progress</span>
            </button>
          </div>
        </div>

      </div>
    </div>
  );
};
