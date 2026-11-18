import React, { useState, useEffect } from 'react';
import { 
  X, 
  Building2, 
  User, 
  Phone, 
  Mail, 
  MapPin, 
  FileText, 
  Loader2, 
  AlertCircle 
} from 'lucide-react';
import { Customer, UserProfile } from '@/types';
import { crmService } from '@/services/crmService';

interface CustomerModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (customer: Customer) => void;
  organizationId: string;
  currentUser: { uid: string; name: string };
  teamMembers: UserProfile[];
  initialData?: Customer | null;
}

export const CustomerModal: React.FC<CustomerModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  organizationId,
  currentUser,
  teamMembers,
  initialData,
}) => {
  const isEditing = Boolean(initialData);

  const [name, setName] = useState('');
  const [companyName, setCompanyName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [altPhone, setAltPhone] = useState('');
  const [email, setEmail] = useState('');

  // Billing address
  const [billingStreet, setBillingStreet] = useState('');
  const [billingCity, setBillingCity] = useState('Surat');
  const [billingState, setBillingState] = useState('Gujarat');
  const [billingPincode, setBillingPincode] = useState('395006');

  // Shipping address
  const [sameAsBilling, setSameAsBilling] = useState(true);
  const [shippingStreet, setShippingStreet] = useState('');
  const [shippingCity, setShippingCity] = useState('Surat');
  const [shippingState, setShippingState] = useState('Gujarat');
  const [shippingPincode, setShippingPincode] = useState('395006');

  // Compliance
  const [gstin, setGstin] = useState('');
  const [pan, setPan] = useState('');
  const [assignedEmployeeId, setAssignedEmployeeId] = useState('');
  const [notes, setNotes] = useState('');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (initialData) {
      setName(initialData.name || '');
      setCompanyName(initialData.companyName || '');
      setContactPerson(initialData.contactPerson || '');
      setPhone(initialData.phone || '');
      setAltPhone(initialData.altPhone || '');
      setEmail(initialData.email || '');

      setBillingStreet(initialData.billingAddress?.street || '');
      setBillingCity(initialData.billingAddress?.city || 'Surat');
      setBillingState(initialData.billingAddress?.state || 'Gujarat');
      setBillingPincode(initialData.billingAddress?.pincode || '395006');

      setShippingStreet(initialData.shippingAddress?.street || '');
      setShippingCity(initialData.shippingAddress?.city || 'Surat');
      setShippingState(initialData.shippingAddress?.state || 'Gujarat');
      setShippingPincode(initialData.shippingAddress?.pincode || '395006');

      setGstin(initialData.gstin || '');
      setPan(initialData.pan || '');
      setAssignedEmployeeId(initialData.assignedEmployeeId || '');
      setNotes(initialData.notes || '');
      setSameAsBilling(false);
    } else {
      setName('');
      setCompanyName('');
      setContactPerson('');
      setPhone('');
      setAltPhone('');
      setEmail('');
      setBillingStreet('');
      setBillingCity('Surat');
      setBillingState('Gujarat');
      setBillingPincode('395006');
      setShippingStreet('');
      setShippingCity('Surat');
      setShippingState('Gujarat');
      setShippingPincode('395006');
      setSameAsBilling(true);
      setGstin('');
      setPan('');
      setAssignedEmployeeId(currentUser.uid || '');
      setNotes('');
    }
    setErrorMsg(null);
  }, [initialData, isOpen, currentUser.uid]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setErrorMsg('Customer name is required.');
      return;
    }
    if (!phone.trim()) {
      setErrorMsg('Phone number is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    try {
      const assignedUser = teamMembers.find(t => t.uid === assignedEmployeeId);
      const assignedEmployeeName = assignedUser ? (assignedUser.name || assignedUser.displayName) : undefined;

      const billing = {
        street: billingStreet.trim(),
        city: billingCity.trim(),
        state: billingState.trim(),
        pincode: billingPincode.trim(),
        country: 'India',
      };

      const shipping = sameAsBilling
        ? { ...billing }
        : {
            street: shippingStreet.trim(),
            city: shippingCity.trim(),
            state: shippingState.trim(),
            pincode: shippingPincode.trim(),
            country: 'India',
          };

      const customerPayload: Omit<Customer, 'id' | 'customerNumber' | 'createdAt' | 'updatedAt'> = {
        organizationId,
        name: name.trim(),
        companyName: companyName.trim() || undefined,
        contactPerson: contactPerson.trim() || name.trim(),
        phone: phone.trim(),
        altPhone: altPhone.trim() || undefined,
        email: email.trim() || undefined,
        billingAddress: billing,
        shippingAddress: shipping,
        gstin: gstin.trim().toUpperCase() || undefined,
        pan: pan.trim().toUpperCase() || undefined,
        assignedEmployeeId: assignedEmployeeId || undefined,
        assignedEmployeeName,
        notes: notes.trim() || undefined,
        status: 'ACTIVE',
        createdBy: currentUser.uid,
      };

      if (isEditing && initialData) {
        await crmService.updateCustomer(initialData.id, customerPayload);
        const updated: Customer = {
          ...initialData,
          ...customerPayload,
          updatedAt: new Date().toISOString(),
        };
        onSuccess(updated);
      } else {
        const created = await crmService.createCustomer(customerPayload, currentUser);
        onSuccess(created);
      }
      onClose();
    } catch (err: unknown) {
      console.error('Error saving customer:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save customer profile.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-3xl w-full my-8 overflow-hidden animate-in fade-in duration-200">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-600">
              <Building2 className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isEditing ? `Edit Customer: ${initialData?.customerNumber}` : 'New Customer Profile'}
              </h2>
              <p className="text-xs text-slate-500">
                Manage corporate or residential customer profile with billing, shipping, GST & PAN.
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-slate-400 hover:text-slate-700 p-1 rounded-md hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-6 max-h-[calc(85vh-120px)] overflow-y-auto">
          {errorMsg && (
            <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
              <AlertCircle className="h-4 w-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Section 1: Customer Details */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" />
              1. Customer Identity & Contacts
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Customer / Primary Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="e.g. Ramesh Bhai Patel"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Company / Organization Name
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g. Patel Solar Farms LLP"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Contact Person
                </label>
                <input
                  type="text"
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  placeholder="e.g. Key Contact"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Phone Number *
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
                  placeholder="+91 98250 99999"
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
                    placeholder="contact@patelsolar.com"
                    className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Addresses */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5" />
              2. Billing & Shipping Addresses
            </h3>

            {/* Billing Address */}
            <div className="bg-secondary/30 p-3.5 rounded-lg border border-border/60 mb-3 space-y-2">
              <span className="text-[11px] font-bold text-foreground">Billing Address</span>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-2">
                  <label className="block text-[10px] text-muted-foreground mb-0.5">Street Address</label>
                  <input
                    type="text"
                    value={billingStreet}
                    onChange={(e) => setBillingStreet(e.target.value)}
                    placeholder="Plot 4, Industrial Area"
                    className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-muted-foreground mb-0.5">City</label>
                  <input
                    type="text"
                    value={billingCity}
                    onChange={(e) => setBillingCity(e.target.value)}
                    className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
                <div>
                  <label className="block text-[10px] text-muted-foreground mb-0.5">Pincode</label>
                  <input
                    type="text"
                    value={billingPincode}
                    onChange={(e) => setBillingPincode(e.target.value)}
                    className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>
            </div>

            {/* Same as billing checkbox */}
            <div className="flex items-center gap-2 mb-3">
              <input
                type="checkbox"
                id="sameAsBilling"
                checked={sameAsBilling}
                onChange={(e) => setSameAsBilling(e.target.checked)}
                className="rounded border-input text-solar-500 focus:ring-solar-500 h-3.5 w-3.5"
              />
              <label htmlFor="sameAsBilling" className="text-xs text-muted-foreground cursor-pointer">
                Shipping / Installation address is same as billing address
              </label>
            </div>

            {/* Shipping Address if different */}
            {!sameAsBilling && (
              <div className="bg-secondary/30 p-3.5 rounded-lg border border-border/60 space-y-2">
                <span className="text-[11px] font-bold text-foreground">Shipping / Installation Address</span>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                  <div className="sm:col-span-2">
                    <label className="block text-[10px] text-muted-foreground mb-0.5">Street Address</label>
                    <input
                      type="text"
                      value={shippingStreet}
                      onChange={(e) => setShippingStreet(e.target.value)}
                      placeholder="Installation Site Address"
                      className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-0.5">City</label>
                    <input
                      type="text"
                      value={shippingCity}
                      onChange={(e) => setShippingCity(e.target.value)}
                      className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[10px] text-muted-foreground mb-0.5">Pincode</label>
                    <input
                      type="text"
                      value={shippingPincode}
                      onChange={(e) => setShippingPincode(e.target.value)}
                      className="w-full px-2.5 py-1 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Section 3: Tax Compliance & Assignment */}
          <div>
            <h3 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-3 flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5" />
              3. Tax & Account Management
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  GSTIN
                </label>
                <input
                  type="text"
                  maxLength={15}
                  value={gstin}
                  onChange={(e) => setGstin(e.target.value.toUpperCase())}
                  placeholder="24AAACA1234A1Z5"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  PAN
                </label>
                <input
                  type="text"
                  maxLength={10}
                  value={pan}
                  onChange={(e) => setPan(e.target.value.toUpperCase())}
                  placeholder="AAACA1234A"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none font-mono uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                  Assigned Account Manager
                </label>
                <select
                  value={assignedEmployeeId}
                  onChange={(e) => setAssignedEmployeeId(e.target.value)}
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
            </div>

            <div className="mt-4">
              <label className="block text-[11px] font-semibold text-muted-foreground mb-1">
                Account Notes & History
              </label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Important account terms, payment preferences, or specific client guidelines..."
                className="w-full px-3 py-2 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
              />
            </div>
          </div>

          {/* Form Actions */}
          <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="flex items-center gap-2 px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Saving Customer...</span>
                </>
              ) : (
                <span>{isEditing ? 'Save Customer Changes' : 'Create Customer Profile'}</span>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
