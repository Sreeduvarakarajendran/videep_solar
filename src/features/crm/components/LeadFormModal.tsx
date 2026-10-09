import React, { useState, useEffect } from 'react';
import { 
  X, 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  Flame, 
  IndianRupee, 
  Sun, 
  MessageSquare,
  AlertCircle,
  Loader2
} from 'lucide-react';
import { 
  Lead, 
  LeadSource, 
  LeadStatus, 
  LeadTemperature, 
  LeadPriority, 
  UserProfile,
  SolarSystemType
} from '@/types';
import { crmService, CreateLeadInput } from '@/services/crmService';

interface LeadFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (lead: Lead) => void;
  organizationId: string;
  currentUser: { uid: string; name: string };
  teamMembers: UserProfile[];
  initialData?: Lead | null;
}

const SOURCES: LeadSource[] = [
  'Website',
  'Referral',
  'Walk-in',
  'Exhibition',
  'Govt Subsidy Portal',
  'Cold Call',
  'Partner',
  'Digital Ads',
  'Other',
];

const STATUSES: LeadStatus[] = [
  'NEW',
  'ASSIGNED',
  'CONTACTED',
  'FOLLOW_UP',
  'QUALIFIED',
  'OPPORTUNITY',
  'WON',
  'LOST',
  'CLOSED',
];

const TEMPERATURES: LeadTemperature[] = ['COLD', 'WARM', 'HOT'];
const PRIORITIES: LeadPriority[] = ['LOW', 'MEDIUM', 'HIGH'];

export const LeadFormModal: React.FC<LeadFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  organizationId,
  currentUser,
  teamMembers,
  initialData,
}) => {
  const isEditing = Boolean(initialData);

  // Form State
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Surat');
  const [state, setState] = useState('Gujarat');
  const [pincode, setPincode] = useState('395006');
  const [source, setSource] = useState<LeadSource>('Govt Subsidy Portal');
  const [productInterest, setProductInterest] = useState('Rooftop Solar - Commercial');
  const [requirement, setRequirement] = useState('');
  const [estimatedValue, setEstimatedValue] = useState<string>('500000');
  const [assignedTo, setAssignedTo] = useState('');
  const [temperature, setTemperature] = useState<LeadTemperature>('WARM');
  const [priority, setPriority] = useState<LeadPriority>('MEDIUM');
  const [status, setStatus] = useState<LeadStatus>('NEW');
  const [remarks, setRemarks] = useState('');

  // Solar specifics
  const [discomName, setDiscomName] = useState('DGVCL');
  const [discomConsumerNumber, setDiscomConsumerNumber] = useState('');
  const [sanctionedLoadKw, setSanctionedLoadKw] = useState('10');
  const [proposedCapacityKw, setProposedCapacityKw] = useState('10');
  const [systemType, setSystemType] = useState<SolarSystemType>('ON_GRID');

  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (initialData) {
      setCompanyName(initialData.companyName || '');
      setContactPerson(initialData.contactPerson || '');
      setPhone(initialData.phone || '');
      setAltPhone(initialData.altPhone || '');
      setEmail(initialData.email || '');
      setAddress(initialData.address || '');
      setCity(initialData.city || 'Surat');
      setState(initialData.state || 'Gujarat');
      setPincode(initialData.pincode || '395006');
      setSource(initialData.source || 'Govt Subsidy Portal');
      setProductInterest(initialData.productInterest || 'Rooftop Solar - Commercial');
      setRequirement(initialData.requirement || '');
      setEstimatedValue(String(initialData.estimatedValue || 0));
      setAssignedTo(initialData.assignedTo || '');
      setTemperature(initialData.temperature || 'WARM');
      setPriority(initialData.priority || 'MEDIUM');
      setStatus(initialData.status || 'NEW');
      setRemarks(initialData.remarks || '');

      if (initialData.discomDetails) {
        setDiscomName(initialData.discomDetails.discomName || 'DGVCL');
        setDiscomConsumerNumber(initialData.discomDetails.discomConsumerNumber || '');
        setSanctionedLoadKw(String(initialData.discomDetails.sanctionedLoadKw || 10));
      }
      if (initialData.technicalConfig) {
        setProposedCapacityKw(String(initialData.technicalConfig.proposedCapacityKw || 10));
        setSystemType(initialData.technicalConfig.systemType || 'ON_GRID');
      }
    } else {
      // Reset form
      setCompanyName('');
      setContactPerson('');
      setPhone('');
      setAltPhone('');
      setEmail('');
      setAddress('');
      setCity('Surat');
      setState('Gujarat');
      setPincode('395006');
      setSource('Govt Subsidy Portal');
      setProductInterest('Rooftop Solar - Commercial');
      setRequirement('');
      setEstimatedValue('500000');
      setAssignedTo(currentUser.uid || '');
      setTemperature('WARM');
      setPriority('MEDIUM');
      setStatus('NEW');
      setRemarks('');
      setDiscomName('DGVCL');
      setDiscomConsumerNumber('');
      setSanctionedLoadKw('10');
      setProposedCapacityKw('10');
      setSystemType('ON_GRID');
    }
    setErrorMsg(null);
  }, [initialData, isOpen, currentUser.uid]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    // Validation
    if (!contactPerson.trim()) {
      setErrorMsg('Contact person name is required.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Phone number is required.');
      return;
    }
    if (!address.trim()) {
      setErrorMsg('Address is required.');
      return;
    }

    setIsSubmitting(true);

    try {
      const assignedUser = teamMembers.find(t => t.uid === assignedTo);
      const assignedToName = assignedUser ? (assignedUser.name || assignedUser.displayName) : undefined;

      const leadPayload: CreateLeadInput = {
        organizationId,
        companyName: companyName.trim() || undefined,
        contactPerson: contactPerson.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        address: address.trim(),
        city: city.trim(),
        state: state.trim(),
        pincode: pincode.trim(),
        source,
        productInterest: productInterest.trim(),
        requirement: requirement.trim(),
        estimatedValue: Number(estimatedValue) || 0,
        assignedTo: assignedTo || undefined,
        assignedToName,
        temperature,
        priority,
        status,
        remarks: remarks.trim() || undefined,
        discomDetails: {
          discomName,
          discomConsumerNumber: discomConsumerNumber.trim(),
          sanctionedLoadKw: Number(sanctionedLoadKw) || 0,
          consumerCategory: 'COMMERCIAL',
        },
        technicalConfig: {
          proposedCapacityKw: Number(proposedCapacityKw) || 0,
          systemType,
        },
      };

      if (isEditing && initialData) {
        await crmService.updateLead(initialData.id, leadPayload, currentUser);
        const updatedLead: Lead = {
          ...initialData,
          ...leadPayload,
          updatedAt: new Date().toISOString(),
        };
        onSuccess(updatedLead);
      } else {
        const created = await crmService.createLead(leadPayload, currentUser);
        onSuccess(created);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Error saving lead:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save lead. Please check network connection.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full my-8 overflow-hidden animate-in fade-in duration-200">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-navy-900 border-b border-border flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-solar-500/10 border border-solar-500/20 text-solar-400">
              <Sun className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-foreground">
                {isEditing ? `Edit Lead: ${initialData?.leadNumber}` : 'Create New Solar Lead'}
              </h2>
              <p className="text-xs text-muted-foreground">
                Capture prospect customer requirements, DISCOM electricity details, and sales assignment.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary/60 transition-colors"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Modal Form */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Customer & Company Details */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              1. Customer & Company Information
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Contact Person *
                </label>
                <input
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Rajesh Patel"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Company / Organization Name
                </label>
                <div className="relative">
                  <Building2 className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="text"
                    value={companyName}
                    onChange={(e) => setCompanyName(e.target.value)}
                    placeholder="e.g. Patel Agro Industries"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Primary Phone *
                </label>
                <div className="relative">
                  <Phone className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+91 98250 12345"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Alternate Phone
                </label>
                <input
                  type="tel"
                  value={altPhone}
                  onChange={(e) => setAltPhone(e.target.value)}
                  placeholder="+91 97120 54321"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Email Address
                </label>
                <div className="relative">
                  <Mail className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="rajesh@patelagro.com"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Lead Source
                </label>
                <select
                  value={source}
                  onChange={(e) => setSource(e.target.value as LeadSource)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {SOURCES.map((s) => (
                    <option key={s} value={s}>{s}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          {/* Section 2: Address & Location */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              2. Site & Installation Address
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Street Address *
                </label>
                <input
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  placeholder="Plot 14, GIDC Industrial Estate Phase 2"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  City
                </label>
                <input
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="Surat"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  State
                </label>
                <input
                  type="text"
                  value={state}
                  onChange={(e) => setState(e.target.value)}
                  placeholder="Gujarat"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Pincode
                </label>
                <input
                  type="text"
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="395006"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 3: CRM Classification & Sales Pipeline */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <Flame className="h-3.5 w-3.5" />
              3. Sales Pipeline & Classification
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Assigned Salesperson
                </label>
                <select
                  value={assignedTo}
                  onChange={(e) => setAssignedTo(e.target.value)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  <option value="">-- Unassigned --</option>
                  {teamMembers.map((u) => (
                    <option key={u.uid} value={u.uid}>
                      {u.name || u.displayName} ({u.role})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Lead Temperature
                </label>
                <select
                  value={temperature}
                  onChange={(e) => setTemperature(e.target.value as LeadTemperature)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {TEMPERATURES.map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Priority
                </label>
                <select
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as LeadPriority)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {PRIORITIES.map((p) => (
                    <option key={p} value={p}>{p}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Status
                </label>
                <select
                  value={status}
                  onChange={(e) => setStatus(e.target.value as LeadStatus)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{st}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Estimated Value (₹ INR)
                </label>
                <div className="relative">
                  <IndianRupee className="absolute left-2.5 top-2 h-3.5 w-3.5 text-muted-foreground" />
                  <input
                    type="number"
                    min="0"
                    step="1000"
                    value={estimatedValue}
                    onChange={(e) => setEstimatedValue(e.target.value)}
                    placeholder="500000"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Product Interest
                </label>
                <input
                  type="text"
                  value={productInterest}
                  onChange={(e) => setProductInterest(e.target.value)}
                  placeholder="e.g. Rooftop Solar 25kW"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Specific Requirement Description
                </label>
                <input
                  type="text"
                  value={requirement}
                  onChange={(e) => setRequirement(e.target.value)}
                  placeholder="e.g. 25kW 3-Phase plant for industrial workshop, Net Metering NOC required"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>
            </div>
          </div>

          {/* Section 4: DISCOM & Solar Configuration */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <Sun className="h-3.5 w-3.5" />
              4. DISCOM & Technical Feasibility
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  DISCOM Name
                </label>
                <input
                  type="text"
                  value={discomName}
                  onChange={(e) => setDiscomName(e.target.value)}
                  placeholder="DGVCL / MGVCL / PGVCL"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Consumer Number
                </label>
                <input
                  type="text"
                  value={discomConsumerNumber}
                  onChange={(e) => setDiscomConsumerNumber(e.target.value)}
                  placeholder="1098234812"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Sanctioned Load (kW)
                </label>
                <input
                  type="number"
                  min="1"
                  value={sanctionedLoadKw}
                  onChange={(e) => setSanctionedLoadKw(e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Proposed Capacity (kW)
                </label>
                <input
                  type="number"
                  min="1"
                  value={proposedCapacityKw}
                  onChange={(e) => setProposedCapacityKw(e.target.value)}
                  placeholder="10"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  System Type
                </label>
                <select
                  value={systemType}
                  onChange={(e) => setSystemType(e.target.value as SolarSystemType)}
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                >
                  <option value="ON_GRID">On-Grid (Net Meter)</option>
                  <option value="HYBRID">Hybrid (With Battery)</option>
                  <option value="OFF_GRID">Off-Grid</option>
                  <option value="SOLAR_PUMP">Solar Agricultural Pump</option>
                </select>
              </div>
            </div>
          </div>

          {/* Section 5: Initial Remarks */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-2 flex items-center gap-1.5">
              <MessageSquare className="h-3.5 w-3.5" />
              5. Sales Notes & Remarks
            </h3>
            <textarea
              rows={2}
              value={remarks}
              onChange={(e) => setRemarks(e.target.value)}
              placeholder="Add initial notes or follow-up insights..."
              className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
            />
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-md bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md shadow-solar-500/20 transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Lead...</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Changes' : 'Create Solar Lead'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
