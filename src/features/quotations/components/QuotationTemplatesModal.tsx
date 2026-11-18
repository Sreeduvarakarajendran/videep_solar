import React, { useState, useEffect } from 'react';
import { 
  X, 
  FileText, 
  Plus, 
  Edit2, 
  Eye, 
  Star, 
  Building2, 
  ShieldCheck, 
  Sliders, 
  Loader2,
  AlertCircle
} from 'lucide-react';
import { QuotationTemplate } from '@/types';
import { quotationService, CreateTemplateInput } from '@/services/quotationService';
import { useAuthStore } from '@/stores/useAuthStore';

export interface QuotationTemplatesModalProps {
  isOpen: boolean;
  onClose: () => void;
  templates?: QuotationTemplate[];
  onRefreshTemplates?: () => void;
  organizationId?: string;
  currentUser?: { uid: string; name: string };
  onPreviewTemplate?: (template: QuotationTemplate) => void;
}

export const QuotationTemplatesModal: React.FC<QuotationTemplatesModalProps> = ({
  isOpen,
  onClose,
  templates: propTemplates,
  onRefreshTemplates,
  organizationId: propOrgId,
  currentUser: propUser,
  onPreviewTemplate,
}) => {
  const { user, profile } = useAuthStore();
  const organizationId = propOrgId || profile?.organizationId || 'org_videep_solar_main';
  const currentUser = propUser || { uid: user?.uid || 'user_1', name: user?.displayName || 'Admin' };

  const [internalTemplates, setInternalTemplates] = useState<QuotationTemplate[]>([]);
  const templates = propTemplates || internalTemplates;

  const loadInternalTemplates = async () => {
    try {
      const tmpls = await quotationService.getTemplates(organizationId);
      setInternalTemplates(tmpls);
    } catch (err) {
      console.error('Failed to load templates:', err);
    }
  };

  useEffect(() => {
    if (isOpen && !propTemplates) {
      loadInternalTemplates();
    }
  }, [isOpen, propTemplates, organizationId]);
  const [editingTemplate, setEditingTemplate] = useState<QuotationTemplate | null>(null);
  const [isCreating, setIsCreating] = useState(false);

  // Form State
  const [templateName, setTemplateName] = useState('');
  const [companyName, setCompanyName] = useState('VIDEEP SOLAR SYSTEMS PRIVATE LIMITED');
  const [tagline, setTagline] = useState('Leading Solar EPC, Rooftop Power Plants & Energy Solutions');
  const [address, setAddress] = useState('402, Titanium City Centre, Anand Nagar Road, Prahlad Nagar, Ahmedabad, Gujarat - 380015');
  const [phone, setPhone] = useState('+91 98250 12345');
  const [email, setEmail] = useState('sales@videepsolar.com');
  const [website, setWebsite] = useState('https://videepsolar.com');
  const [gstin, setGstin] = useState('24AAACV1234A1Z7');
  const [pan, setPan] = useState('AAACV1234A');

  // Bank
  const [bankName, setBankName] = useState('HDFC Bank Ltd');
  const [accountNumber, setAccountNumber] = useState('50200088992211');
  const [ifscCode, setIfscCode] = useState('HDFC0001234');
  const [branch, setBranch] = useState('Prahlad Nagar Branch, Ahmedabad');

  // Terms and conditions
  const [termsText, setTermsText] = useState(
    '20% Advance on order confirmation, 70% against delivery of modules & inverters, 10% post-commissioning & net-metering.\n' +
    '3 to 4 weeks delivery from date of advance receipt and site clearance.\n' +
    '25-Year Performance Warranty on Solar PV Modules, 5-Year Standard Inverter Warranty.\n' +
    'Net metering liaison with state DISCOM included as per Gujarat Solar Policy.'
  );
  const [conditionsText, setConditionsText] = useState(
    'Prices quoted are valid for 15 days from issue date.\n' +
    'Sanctioned load enhancement charges levied directly by DISCOM shall be paid by customer.'
  );

  const [validityDays, setValidityDays] = useState('15');
  const [defaultTaxRate, setDefaultTaxRate] = useState('18');
  const [signatoryName, setSignatoryName] = useState('Authorized Solar Engineering Signatory');
  const [signatoryDesignation, setSignatoryDesignation] = useState('Head of Commercial & EPC Projects');
  const [footerText, setFooterText] = useState('CIN: U40106GJ2020PTC112345 • ISO 9001:2015 Certified Clean Energy Systems Provider • GEDA Channel Partner');

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const startEdit = (t: QuotationTemplate) => {
    setEditingTemplate(t);
    setIsCreating(true);
    setTemplateName(t.templateName);
    setCompanyName(t.companyInfo.name);
    setTagline(t.companyInfo.tagline || '');
    setAddress(t.companyInfo.address);
    setPhone(t.companyInfo.phone);
    setEmail(t.companyInfo.email);
    setWebsite(t.companyInfo.website || '');
    setGstin(t.companyInfo.gstin || '');
    setPan(t.companyInfo.pan || '');

    if (t.companyInfo.bankDetails) {
      setBankName(t.companyInfo.bankDetails.bankName || '');
      setAccountNumber(t.companyInfo.bankDetails.accountNumber || '');
      setIfscCode(t.companyInfo.bankDetails.ifscCode || '');
      setBranch(t.companyInfo.bankDetails.branch || '');
    }

    setTermsText((t.defaultTerms || []).join('\n'));
    setConditionsText((t.defaultConditions || []).join('\n'));
    setValidityDays(String(t.defaultValidityDays || 15));
    setDefaultTaxRate(String(t.defaultTaxRate || 18));
    setSignatoryName(t.signatureInfo.signatoryName);
    setSignatoryDesignation(t.signatureInfo.signatoryDesignation);
    setFooterText(t.footerText || '');
    setErrorMsg(null);
  };

  const startNew = () => {
    setEditingTemplate(null);
    setIsCreating(true);
    setTemplateName('Videep Solar Custom EPC Quotation Template');
    setErrorMsg(null);
  };

  const handleSetDefault = async (tmplId: string) => {
    try {
      await quotationService.setDefaultTemplate(tmplId, organizationId);
      onRefreshTemplates?.();
      loadInternalTemplates();
    } catch (err) {
      console.error('Error setting default template:', err);
    }
  };

  const handleToggleActive = async (t: QuotationTemplate) => {
    try {
      await quotationService.toggleTemplateStatus(t.id, !t.isActive);
      onRefreshTemplates?.();
      loadInternalTemplates();
    } catch (err) {
      console.error('Error toggling template:', err);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!templateName.trim()) {
      setErrorMsg('Template name is required.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const termsArray = termsText.split('\n').map(s => s.trim()).filter(Boolean);
    const conditionsArray = conditionsText.split('\n').map(s => s.trim()).filter(Boolean);

    const payload: CreateTemplateInput = {
      organizationId,
      templateName: templateName.trim(),
      companyInfo: {
        name: companyName.trim(),
        tagline: tagline.trim() || undefined,
        address: address.trim(),
        phone: phone.trim(),
        email: email.trim(),
        website: website.trim() || undefined,
        gstin: gstin.trim().toUpperCase() || undefined,
        pan: pan.trim().toUpperCase() || undefined,
        bankDetails: {
          bankName: bankName.trim(),
          accountName: companyName.trim(),
          accountNumber: accountNumber.trim(),
          ifscCode: ifscCode.trim().toUpperCase(),
          branch: branch.trim(),
        },
      },
      defaultTerms: termsArray,
      defaultConditions: conditionsArray,
      defaultValidityDays: Number(validityDays) || 15,
      defaultTaxRate: Number(defaultTaxRate) || 18,
      signatureInfo: {
        signatoryName: signatoryName.trim(),
        signatoryDesignation: signatoryDesignation.trim(),
      },
      footerText: footerText.trim(),
    };

    try {
      if (editingTemplate) {
        await quotationService.updateTemplate(editingTemplate.id, payload, organizationId);
      } else {
        await quotationService.createTemplate(payload, currentUser);
      }

      onRefreshTemplates?.();
      loadInternalTemplates();
      setIsCreating(false);
      setEditingTemplate(null);
    } catch (err: unknown) {
      console.error('Error saving template:', err);
      setErrorMsg(err instanceof Error ? err.message : 'Failed to save template.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-navy-950/85 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200">
      <div className="bg-card border border-border rounded-xl shadow-2xl max-w-4xl w-full my-4 flex flex-col max-h-[92vh] overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-600">
              <FileText className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                Quotation Templates Management
              </h2>
              <p className="text-xs text-slate-500">
                Configure corporate branding, commercial terms, composite tax rates, and authorized signatories.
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

        {/* Content Body */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {!isCreating ? (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-muted-foreground">
                  Configured Corporate Templates ({templates.length})
                </span>
                <button
                  onClick={startNew}
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md transition-colors"
                >
                  <Plus className="h-4 w-4" />
                  <span>Create New Template</span>
                </button>
              </div>

              {/* Template cards list */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {templates.map((t) => (
                  <div
                    key={t.id}
                    className={`p-4 rounded-xl border transition-all ${
                      t.isDefault
                        ? 'bg-solar-500/5 border-solar-500/40 shadow-md'
                        : 'bg-card border-border hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-bold text-xs text-foreground">{t.templateName}</h3>
                          {t.isDefault && (
                            <span className="px-2 py-0.5 rounded-full text-[9px] font-bold bg-solar-500 text-navy-950 flex items-center gap-1">
                              <Star className="h-2.5 w-2.5 fill-navy-950" />
                              <span>DEFAULT</span>
                            </span>
                          )}
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{t.companyInfo.name}</p>
                      </div>

                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        t.isActive 
                          ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30' 
                          : 'bg-slate-500/10 text-slate-400 border-slate-500/30'
                      }`}>
                        {t.isActive ? 'Active' : 'Inactive'}
                      </span>
                    </div>

                    <div className="text-[11px] text-muted-foreground space-y-0.5 pt-3 border-t border-border/40 mt-3">
                      <div>Default Validity: <span className="text-foreground">{t.defaultValidityDays} days</span></div>
                      <div>Standard GST Rate: <span className="text-foreground">{t.defaultTaxRate}%</span></div>
                      <div>Signatory: <span className="text-foreground">{t.signatureInfo.signatoryName}</span></div>
                    </div>

                    <div className="flex items-center justify-between pt-3 mt-3 border-t border-border/40 text-xs">
                      <div className="flex items-center gap-1.5">
                        {!t.isDefault && (
                          <button
                            onClick={() => handleSetDefault(t.id)}
                            className="px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-[11px] text-solar-400 font-semibold border border-border"
                          >
                            Set Default
                          </button>
                        )}
                        <button
                          onClick={() => handleToggleActive(t)}
                          className="px-2 py-1 rounded bg-secondary hover:bg-secondary/80 text-[11px] text-muted-foreground hover:text-foreground border border-border"
                        >
                          {t.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => onPreviewTemplate?.(t)}
                          className="p-1 rounded bg-secondary hover:bg-solar-500 hover:text-navy-950 text-muted-foreground transition-colors"
                          title="Preview Template"
                        >
                          <Eye className="h-3.5 w-3.5" />
                        </button>
                        <button
                          onClick={() => startEdit(t)}
                          className="p-1 rounded bg-secondary hover:bg-solar-500 hover:text-navy-950 text-muted-foreground transition-colors"
                          title="Edit Template"
                        >
                          <Edit2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-6">
              {errorMsg && (
                <div className="p-3 rounded-lg bg-destructive/15 border border-destructive/30 text-destructive text-xs flex items-center gap-2">
                  <AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Template Name */}
              <div>
                <label className="block text-xs font-semibold text-muted-foreground mb-1">
                  Template Title *
                </label>
                <input
                  type="text"
                  required
                  value={templateName}
                  onChange={(e) => setTemplateName(e.target.value)}
                  placeholder="e.g. Videep Solar Commercial EPC Proposal Template"
                  className="w-full px-3 py-1.5 bg-background border border-input rounded-md text-xs text-foreground focus:ring-1 focus:ring-solar-500 focus:outline-none"
                />
              </div>

              {/* Section 1: Company Profile */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-2 flex items-center gap-1.5">
                  <Building2 className="h-3.5 w-3.5" />
                  1. Corporate Information & Branding
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Company Name</label>
                    <input
                      type="text"
                      required
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Corporate Tagline</label>
                    <input
                      type="text"
                      value={tagline}
                      onChange={(e) => setTagline(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-muted-foreground mb-1">Registered Address</label>
                    <input
                      type="text"
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Official GSTIN</label>
                    <input
                      type="text"
                      value={gstin}
                      onChange={(e) => setGstin(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground font-mono uppercase focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Company PAN</label>
                    <input
                      type="text"
                      value={pan}
                      onChange={(e) => setPan(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground font-mono uppercase focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Bank Remittance Details */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-2 flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  2. Bank Account Details (For RTGS / NEFT Remittance)
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Bank Name</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Account Number</label>
                    <input
                      type="text"
                      value={accountNumber}
                      onChange={(e) => setAccountNumber(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground font-mono focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">IFSC Code</label>
                    <input
                      type="text"
                      value={ifscCode}
                      onChange={(e) => setIfscCode(e.target.value.toUpperCase())}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground font-mono uppercase focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Branch</label>
                    <input
                      type="text"
                      value={branch}
                      onChange={(e) => setBranch(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Terms, Conditions & Signatory */}
              <div className="space-y-3">
                <h4 className="text-xs font-bold uppercase tracking-wider text-solar-400 mb-2 flex items-center gap-1.5">
                  <Sliders className="h-3.5 w-3.5" />
                  3. Default Terms, Rates & Signatory
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">
                      Default Terms & Conditions (One per line)
                    </label>
                    <textarea
                      rows={4}
                      value={termsText}
                      onChange={(e) => setTermsText(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">
                      Special Conditions (One per line)
                    </label>
                    <textarea
                      rows={4}
                      value={conditionsText}
                      onChange={(e) => setConditionsText(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 text-xs pt-1">
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Validity (Days)</label>
                    <input
                      type="number"
                      value={validityDays}
                      onChange={(e) => setValidityDays(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Default GST Rate (%)</label>
                    <input
                      type="number"
                      step="0.1"
                      value={defaultTaxRate}
                      onChange={(e) => setDefaultTaxRate(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Signatory Name</label>
                    <input
                      type="text"
                      value={signatoryName}
                      onChange={(e) => setSignatoryName(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-muted-foreground mb-1">Signatory Designation</label>
                    <input
                      type="text"
                      value={signatoryDesignation}
                      onChange={(e) => setSignatoryDesignation(e.target.value)}
                      className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-[11px] text-muted-foreground mb-1">Legal Footer Text</label>
                  <input
                    type="text"
                    value={footerText}
                    onChange={(e) => setFooterText(e.target.value)}
                    className="w-full px-3 py-1.5 bg-background border border-input rounded text-xs text-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>

              {/* Form Buttons */}
              <div className="pt-4 border-t border-slate-200 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsCreating(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 rounded-md bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
                >
                  Back to Templates
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex items-center gap-2 px-5 py-2 rounded-md bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>Saving Template...</span>
                    </>
                  ) : (
                    <span>{editingTemplate ? 'Update Template' : 'Create Template'}</span>
                  )}
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
