import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Calculator, 
  Sparkles, 
  Eye, 
  Check, 
  ShieldCheck, 
  AlertCircle
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService, CreateQuotationInput } from '@/services/quotationService';
import { crmService } from '@/services/crmService';
import { Customer, Opportunity, Lead, Quotation, QuotationTemplate } from '@/types';
import { calculateQuotation, validateQuotationCalculation } from '@/lib/quotationCalculator';
import { formatCurrencyINR } from '@/lib/utils';
import { QuotationPreviewModal } from './QuotationPreviewModal';

interface QuotationFormModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: (quotation: Quotation) => void;
  quotationToEdit?: Quotation | null;
  initialLead?: Lead | null;
  initialOpportunity?: Opportunity | null;
  initialCustomer?: Customer | null;
}

interface EditableLineItem {
  id: string;
  productId?: string;
  productName: string;
  description: string;
  hsnSacCode: string;
  quantity: number;
  unitPrice: number;
  discount: number;
  taxRate: number;
}

const SOLAR_ITEM_PRESETS = [
  {
    name: 'Tier-1 Mono PERC Solar PV Modules (550Wp)',
    description: 'High-efficiency Half-Cut Bifacial/Mono PERC Modules, 144 Cells, IP68 Junction Box, 25-Year Warranty',
    hsn: '85414300',
    unitPrice: 13750,
    unit: 'Nos',
    taxRate: 12,
  },
  {
    name: 'Grid-Tied Solar Inverter (10kW 3-Phase)',
    description: 'Dual MPPT, 98.6% Max Efficiency, Built-in SPD & DC Isolator, Wi-Fi Remote Monitoring, 5-Year Warranty',
    hsn: '85044090',
    unitPrice: 65000,
    unit: 'Nos',
    taxRate: 12,
  },
  {
    name: 'HDG Module Mounting Structure (Wind Spec 150 km/h)',
    description: 'Hot-Dip Galvanized 80-Micron Cold Formed Steel with SS304 Fasteners and Wind Deflectors',
    hsn: '73089090',
    unitPrice: 3200,
    unit: 'Sets',
    taxRate: 18,
  },
  {
    name: 'BOS Kit (DC/ACDB, 4/6 sq.mm Solar Cables, Earthing)',
    description: 'IP65 Polycarbonate Enclosures, Type-II SPDs, Copper Earthing Electrodes & Chemical Compounds',
    hsn: '85371000',
    unitPrice: 28000,
    unit: 'Lot',
    taxRate: 18,
  },
  {
    name: 'Turnkey Solar EPC & DISCOM Net-Metering Liaison',
    description: 'Complete Engineering, Roof Structural Audit, CEIG Inspection, Testing & DISCOM Grid Synchronization',
    hsn: '995423',
    unitPrice: 45000,
    unit: 'Job',
    taxRate: 18,
  },
  {
    name: 'Solar Hybrid Storage Battery (LiFePO4 5.12kWh 48V 100Ah)',
    description: 'Lithium Iron Phosphate Smart BMS Battery, 6000+ Cycles @ 80% DoD, 10-Year Life Design',
    hsn: '85076000',
    unitPrice: 115000,
    unit: 'Nos',
    taxRate: 18,
  },
];

export const QuotationFormModal: React.FC<QuotationFormModalProps> = ({
  isOpen,
  onClose,
  onSuccess,
  quotationToEdit,
  initialLead,
  initialOpportunity,
  initialCustomer,
}) => {
  const { user, profile } = useAuthStore();
  const orgId = profile?.organizationId || 'org_videep_default';

  // Templates
  const [templates, setTemplates] = useState<QuotationTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  
  // CRM Data for pickers
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [opportunities, setOpportunities] = useState<Opportunity[]>([]);

  // Form State
  const [customerId, setCustomerId] = useState<string>('');
  const [customerName, setCustomerName] = useState<string>('');
  const [customerPhone, setCustomerPhone] = useState<string>('');
  const [customerEmail, setCustomerEmail] = useState<string>('');
  const [customerAddress, setCustomerAddress] = useState<string>('');
  const [customerGstin, setCustomerGstin] = useState<string>('');
  const [customerPan, setCustomerPan] = useState<string>('');

  const [opportunityId, setOpportunityId] = useState<string>('');
  const [opportunityNumber, setOpportunityNumber] = useState<string>('');
  const [leadId, setLeadId] = useState<string>('');
  const [leadNumber, setLeadNumber] = useState<string>('');

  const [assignedSalespersonName, setAssignedSalespersonName] = useState<string>('');
  const [validUntil, setValidUntil] = useState<string>('');
  const [notes, setNotes] = useState<string>('');
  const [termsAndConditions, setTermsAndConditions] = useState<string>('');

  // Line Items
  const [items, setItems] = useState<EditableLineItem[]>([
    {
      id: 'item_1',
      productName: 'Tier-1 Mono PERC Solar PV Modules (550Wp)',
      description: 'High-efficiency Half-Cut Bifacial/Mono PERC Modules, 144 Cells, IP68 Junction Box',
      hsnSacCode: '85414300',
      quantity: 18,
      unitPrice: 13750,
      discount: 0,
      taxRate: 13.8, // Composite EPC GST
    },
    {
      id: 'item_2',
      productName: 'Grid-Tied Solar Inverter (10kW 3-Phase)',
      description: 'Dual MPPT, 98.6% Max Efficiency, Built-in SPD & DC Isolator, Wi-Fi Monitoring',
      hsnSacCode: '85044090',
      quantity: 1,
      unitPrice: 65000,
      discount: 5,
      taxRate: 13.8,
    },
  ]);

  // Live calculation
  const [calcResult, setCalcResult] = useState<ReturnType<typeof calculateQuotation>>({
    items: [],
    subtotal: 0,
    totalDiscount: 0,
    taxableAmount: 0,
    totalTax: 0,
    grandTotal: 0,
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewQuotation, setPreviewQuotation] = useState<Quotation | null>(null);

  // Load CRM data & Templates on open
  useEffect(() => {
    if (!isOpen) return;

    const loadInitialData = async () => {
      try {
        const [loadedTemplates, loadedCustomers, loadedOpps] = await Promise.all([
          quotationService.getTemplates(orgId),
          crmService.getCustomers(orgId),
          crmService.getOpportunities(orgId),
        ]);

        setTemplates(loadedTemplates);
        setCustomers(loadedCustomers);
        setOpportunities(loadedOpps);

        const activeTmpl = loadedTemplates.find(t => t.isDefault && t.isActive) || loadedTemplates[0];
        if (activeTmpl && !selectedTemplateId) {
          setSelectedTemplateId(activeTmpl.id);
        }

        // Initialize values
        if (quotationToEdit) {
          setCustomerId(quotationToEdit.customerId);
          setCustomerName(quotationToEdit.customerName);
          setCustomerPhone(quotationToEdit.customerPhone);
          setCustomerEmail(quotationToEdit.customerEmail || '');
          setCustomerAddress(quotationToEdit.customerAddress || '');
          setCustomerGstin(quotationToEdit.customerGstin || '');
          setCustomerPan(quotationToEdit.customerPan || '');
          setOpportunityId(quotationToEdit.opportunityId || '');
          setOpportunityNumber(quotationToEdit.opportunityNumber || '');
          setLeadId(quotationToEdit.leadId || '');
          setLeadNumber(quotationToEdit.leadNumber || '');
          setAssignedSalespersonName(quotationToEdit.assignedSalespersonName);
          setValidUntil(quotationToEdit.validUntil);
          setNotes(quotationToEdit.notes || '');
          setTermsAndConditions(quotationToEdit.termsAndConditions || '');
          setSelectedTemplateId(quotationToEdit.templateId || activeTmpl?.id || '');

          setItems(quotationToEdit.items.map(it => ({
            id: it.id || String(Math.random()),
            productId: it.productId,
            productName: it.productName,
            description: it.description || '',
            hsnSacCode: it.hsnSacCode || '',
            quantity: it.quantity,
            unitPrice: it.unitPrice,
            discount: it.discount || 0,
            taxRate: it.taxRate,
          })));
        } else {
          // Defaults for new quotation
          const defaultDays = activeTmpl?.defaultValidityDays || 15;
          const validDate = new Date(Date.now() + defaultDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          setValidUntil(validDate);
          setAssignedSalespersonName(user?.displayName || 'Videep Sales Rep');

          // Terms from template
          if (activeTmpl) {
            const allTerms = [
              ...activeTmpl.defaultTerms.map((t, idx) => `${idx + 1}. ${t}`),
              ...activeTmpl.defaultConditions.map((c) => `• ${c}`),
            ].join('\n');
            setTermsAndConditions(allTerms);
          }

          // Preload from prop contexts if provided
          if (initialCustomer) {
            handleCustomerSelect(initialCustomer.id, loadedCustomers);
          } else if (initialOpportunity) {
            setOpportunityId(initialOpportunity.id);
            setOpportunityNumber(initialOpportunity.opportunityNumber);
            setCustomerName(initialOpportunity.customerName);
            setCustomerId(initialOpportunity.customerId || '');
          } else if (initialLead) {
            setLeadId(initialLead.id);
            setLeadNumber(initialLead.leadNumber);
            setCustomerName(initialLead.companyName || initialLead.contactPerson);
            setCustomerPhone(initialLead.phone);
            setCustomerEmail(initialLead.email || '');
            setCustomerAddress(`${initialLead.address || ''}, ${initialLead.city || ''}, ${initialLead.state || ''}`);
          }
        }
      } catch (err: any) {
        console.error('Failed to load quotation form dependencies:', err);
      }
    };

    loadInitialData();
  }, [isOpen, quotationToEdit]);

  // Recalculate live totals whenever items change
  useEffect(() => {
    const calc = calculateQuotation(items);
    setCalcResult(calc);
  }, [items]);

  const handleTemplateChange = (templateId: string) => {
    setSelectedTemplateId(templateId);
    const tmpl = templates.find(t => t.id === templateId);
    if (tmpl) {
      const allTerms = [
        ...tmpl.defaultTerms.map((t, idx) => `${idx + 1}. ${t}`),
        ...tmpl.defaultConditions.map((c) => `• ${c}`),
      ].join('\n');
      setTermsAndConditions(allTerms);

      // Optionally update tax rate for items if standard
      setItems(prev => prev.map(it => ({
        ...it,
        taxRate: tmpl.defaultTaxRate || it.taxRate,
      })));
    }
  };

  const handleCustomerSelect = (custId: string, customList?: Customer[]) => {
    setCustomerId(custId);
    const list = customList || customers;
    const found = list.find(c => c.id === custId);
    if (found) {
      setCustomerName(found.companyName || found.name);
      setCustomerPhone(found.phone);
      setCustomerEmail(found.email || '');
      if (found.billingAddress) {
        const addr = found.billingAddress;
        setCustomerAddress(`${addr.street || ''}, ${addr.city || ''}, ${addr.state || ''} - ${addr.pincode || ''}`);
      } else {
        setCustomerAddress('');
      }
      setCustomerGstin(found.gstin || '');
      setCustomerPan(found.pan || '');
    }
  };

  const handleOpportunitySelect = (oppId: string) => {
    setOpportunityId(oppId);
    const found = opportunities.find(o => o.id === oppId);
    if (found) {
      setOpportunityNumber(found.opportunityNumber);
      if (found.customerId) {
        handleCustomerSelect(found.customerId);
      }
    }
  };

  const addItemRow = () => {
    const defaultTax = templates.find(t => t.id === selectedTemplateId)?.defaultTaxRate || 13.8;
    const newItem: EditableLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      productName: '',
      description: '',
      hsnSacCode: '85414300',
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      taxRate: defaultTax,
    };
    setItems(prev => [...prev, newItem]);
  };

  const addPresetItem = (preset: typeof SOLAR_ITEM_PRESETS[0]) => {
    const newItem: EditableLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      productName: preset.name,
      description: preset.description,
      hsnSacCode: preset.hsn,
      quantity: 1,
      unitPrice: preset.unitPrice,
      discount: 0,
      taxRate: preset.taxRate,
    };
    setItems(prev => [...prev, newItem]);
  };

  const updateItemRow = (id: string, updates: Partial<EditableLineItem>) => {
    setItems(prev => prev.map(it => it.id === id ? { ...it, ...updates } : it));
  };

  const removeItemRow = (id: string) => {
    if (items.length <= 1) {
      setError('Quotation must contain at least one line item.');
      return;
    }
    setError(null);
    setItems(prev => prev.filter(it => it.id !== id));
  };

  // Preview construction
  const handleOpenLivePreview = () => {
    if (!customerName.trim()) {
      setError('Please provide a Customer Name before previewing.');
      return;
    }

    const previewObj: Quotation = {
      id: quotationToEdit?.id || 'quote_preview_temp',
      organizationId: orgId,
      quotationNumber: quotationToEdit?.quotationNumber || 'QT-PREVIEW-DRAFT',
      templateId: selectedTemplateId,
      customerId: customerId || 'cust_temp',
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerEmail: customerEmail.trim() || undefined,
      customerAddress: customerAddress.trim() || undefined,
      customerGstin: customerGstin.trim() || undefined,
      customerPan: customerPan.trim() || undefined,
      opportunityId: opportunityId || undefined,
      opportunityNumber: opportunityNumber || undefined,
      leadId: leadId || undefined,
      leadNumber: leadNumber || undefined,
      assignedSalespersonId: user?.uid || 'user_1',
      assignedSalespersonName: assignedSalespersonName.trim() || 'Videep Solar Engineer',
      validUntil: validUntil || new Date().toISOString().split('T')[0],
      items: calcResult.items,
      subtotal: calcResult.subtotal,
      totalDiscount: calcResult.totalDiscount,
      taxableAmount: calcResult.taxableAmount,
      totalTax: calcResult.totalTax,
      grandTotal: calcResult.grandTotal,
      termsAndConditions: termsAndConditions.trim(),
      notes: notes.trim() || undefined,
      status: quotationToEdit?.status || 'DRAFT',
      createdAt: quotationToEdit?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: user?.uid || 'user_1',
    };

    setPreviewQuotation(previewObj);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!customerName.trim()) {
      setError('Customer Name is required.');
      return;
    }
    if (!customerPhone.trim()) {
      setError('Customer Phone is required.');
      return;
    }
    if (items.length === 0) {
      setError('Quotation must have at least one line item.');
      return;
    }
    for (const item of items) {
      if (!item.productName.trim()) {
        setError('All line items must have a product name.');
        return;
      }
      if (item.quantity <= 0) {
        setError(`Quantity for "${item.productName}" must be greater than zero.`);
        return;
      }
      if (item.unitPrice < 0) {
        setError(`Unit price for "${item.productName}" cannot be negative.`);
        return;
      }
    }

    // Mathematical Invariant Enforcement
    const validation = validateQuotationCalculation(
      calcResult.items,
      calcResult.subtotal,
      calcResult.totalDiscount,
      calcResult.taxableAmount,
      calcResult.totalTax,
      calcResult.grandTotal
    );

    if (!validation.isValid) {
      setError(`Mathematical check failed: ${validation.error}`);
      return;
    }

    setSaving(true);
    try {
      if (quotationToEdit) {
        const updated = await quotationService.updateQuotation(
          quotationToEdit.id,
          {
            templateId: selectedTemplateId,
            customerName: customerName.trim(),
            customerPhone: customerPhone.trim(),
            customerEmail: customerEmail.trim() || undefined,
            customerAddress: customerAddress.trim() || undefined,
            customerGstin: customerGstin.trim() || undefined,
            customerPan: customerPan.trim() || undefined,
            assignedSalespersonName: assignedSalespersonName.trim(),
            validUntil,
            items: calcResult.items,
            termsAndConditions,
            notes: notes.trim() || undefined,
          },
          { uid: user?.uid || 'user_1', name: user?.displayName || 'User' }
        );
        onSuccess(updated);
        onClose();
      } else {
        const input: CreateQuotationInput = {
          organizationId: orgId,
          templateId: selectedTemplateId,
          customerId: customerId || `cust_${Date.now()}`,
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          customerAddress: customerAddress.trim() || undefined,
          customerGstin: customerGstin.trim() || undefined,
          customerPan: customerPan.trim() || undefined,
          opportunityId: opportunityId || undefined,
          opportunityNumber: opportunityNumber || undefined,
          leadId: leadId || undefined,
          leadNumber: leadNumber || undefined,
          assignedSalespersonId: user?.uid || 'user_1',
          assignedSalespersonName: assignedSalespersonName.trim() || 'Videep Solar Engineer',
          validUntil,
          items: items.map(it => ({
            productName: it.productName,
            description: it.description,
            hsnSacCode: it.hsnSacCode,
            quantity: Number(it.quantity),
            unitPrice: Number(it.unitPrice),
            discount: Number(it.discount || 0),
            taxRate: Number(it.taxRate || 0),
          })),
          termsAndConditions,
          notes: notes.trim() || undefined,
        };

        const created = await quotationService.createQuotation(input, {
          uid: user?.uid || 'user_1',
          name: user?.displayName || 'User',
        });
        onSuccess(created);
        onClose();
      }
    } catch (err: any) {
      console.error('Failed to save quotation:', err);
      setError(err.message || 'Failed to save quotation. Check parameters and try again.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm overflow-y-auto">
        <div className="bg-card border border-border rounded-xl shadow-2xl w-full max-w-5xl my-6 flex flex-col max-h-[92vh] overflow-hidden animate-in fade-in zoom-in-95 duration-200">
          {/* Header */}
          <div className="flex items-center justify-between p-4 border-b border-border bg-secondary/30">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-lg bg-solar-500/10 border border-solar-500/30 flex items-center justify-center text-solar-500">
                <Calculator className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-foreground">
                  {quotationToEdit ? `Edit Quotation ${quotationToEdit.quotationNumber}` : 'Create Solar Quotation (CPQ)'}
                </h2>
                <p className="text-xs text-muted-foreground">
                  Configure solar bill of materials, composite GST (13.8%), pricing, terms, and generate verified engineering proposal.
                </p>
              </div>
            </div>
            <button
              onClick={onClose}
              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-secondary transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Content */}
          <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-5 space-y-6 text-xs">
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* Template & Customer Row */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-xl border border-border bg-secondary/20">
              {/* Template Picker */}
              <div>
                <label className="block text-muted-foreground font-medium mb-1.5">
                  Quotation Template *
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={(e) => handleTemplateChange(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                >
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>
                      {t.templateName} {t.isDefault ? '(Default)' : ''} {!t.isActive ? '(Inactive)' : ''}
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Controls corporate logo, bank remittance, default tax rate, and legal terms.
                </p>
              </div>

              {/* Customer Selector */}
              <div>
                <label className="block text-muted-foreground font-medium mb-1.5">
                  Select Existing Customer (Optional)
                </label>
                <select
                  value={customerId}
                  onChange={(e) => handleCustomerSelect(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                >
                  <option value="">-- Choose or enter custom client below --</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.companyName || c.name} ({c.phone})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Selecting a CRM customer will auto-fill address and GST details.
                </p>
              </div>

              {/* Opportunity Selector */}
              <div>
                <label className="block text-muted-foreground font-medium mb-1.5">
                  Link Opportunity (Optional)
                </label>
                <select
                  value={opportunityId}
                  onChange={(e) => handleOpportunitySelect(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                >
                  <option value="">-- None / Standalone Quotation --</option>
                  {opportunities.map(o => (
                    <option key={o.id} value={o.id}>
                      {o.opportunityNumber} - {o.customerName} ({o.products})
                    </option>
                  ))}
                </select>
                <p className="text-[10px] text-muted-foreground mt-1">
                  Traces commercial stage progress in CRM pipeline.
                </p>
              </div>
            </div>

            {/* Customer Details Grid */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  Customer / Enterprise Name *
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Apex Textiles Mill / Rajesh Patel"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  Contact Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+91 98765 43210"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  Customer Email
                </label>
                <input
                  type="email"
                  placeholder="contact@clientdomain.com"
                  value={customerEmail}
                  onChange={(e) => setCustomerEmail(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  GSTIN / PAN
                </label>
                <input
                  type="text"
                  placeholder="24ABCDE1234F1Z5"
                  value={customerGstin}
                  onChange={(e) => setCustomerGstin(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none uppercase"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-muted-foreground font-medium mb-1">
                  Installation / Site Address
                </label>
                <input
                  type="text"
                  placeholder="Survey No. 128, GIDC Industrial Estate, Sanand, Ahmedabad, Gujarat"
                  value={customerAddress}
                  onChange={(e) => setCustomerAddress(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  Assigned Solar Salesperson *
                </label>
                <input
                  type="text"
                  required
                  value={assignedSalespersonName}
                  onChange={(e) => setAssignedSalespersonName(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>

              <div>
                <label className="block text-muted-foreground font-medium mb-1">
                  Quotation Valid Until *
                </label>
                <input
                  type="date"
                  required
                  value={validUntil}
                  onChange={(e) => setValidUntil(e.target.value)}
                  className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                />
              </div>
            </div>

            {/* Quick-Add Presets Banner */}
            <div className="p-3 bg-solar-500/5 border border-solar-500/20 rounded-xl space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-solar-400 flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5" />
                  Quick Solar BOM Presets
                </span>
                <span className="text-[10px] text-muted-foreground">Click any preset to add to proposal table</span>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {SOLAR_ITEM_PRESETS.map((preset, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => addPresetItem(preset)}
                    className="px-2.5 py-1 bg-background hover:bg-solar-500 hover:text-slate-950 border border-border hover:border-solar-500 text-[11px] rounded transition-colors flex items-center gap-1 text-muted-foreground hover:font-medium"
                  >
                    <Plus className="h-3 w-3" />
                    <span>{preset.name.split('(')[0]}</span>
                  </button>
                ))}
              </div>
            </div>

            {/* Line Items Table */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-foreground text-sm flex items-center gap-2">
                  <span>Product & Engineering BOM Items</span>
                  <span className="text-xs px-2 py-0.5 rounded-full bg-secondary text-muted-foreground font-normal">
                    {items.length} {items.length === 1 ? 'item' : 'items'}
                  </span>
                </h3>
                <button
                  type="button"
                  onClick={addItemRow}
                  className="px-3 py-1.5 rounded-lg bg-solar-500/10 text-solar-400 border border-solar-500/30 hover:bg-solar-500 hover:text-slate-950 font-medium flex items-center gap-1.5 transition-colors"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Line Item</span>
                </button>
              </div>

              <div className="rounded-xl border border-border overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-secondary/60 text-muted-foreground border-b border-border">
                    <tr>
                      <th className="py-2.5 px-3 font-semibold w-8">#</th>
                      <th className="py-2.5 px-3 font-semibold min-w-[200px]">Item Description & Specs</th>
                      <th className="py-2.5 px-3 font-semibold w-24">HSN/SAC</th>
                      <th className="py-2.5 px-3 font-semibold w-20 text-right">Qty</th>
                      <th className="py-2.5 px-3 font-semibold w-28 text-right">Unit Price (₹)</th>
                      <th className="py-2.5 px-3 font-semibold w-20 text-right">Disc %</th>
                      <th className="py-2.5 px-3 font-semibold w-20 text-right">Tax %</th>
                      <th className="py-2.5 px-3 font-semibold w-28 text-right">Net Amount</th>
                      <th className="py-2.5 px-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {items.map((item, index) => {
                      const calculatedRow = calcResult.items[index];
                      return (
                        <tr key={item.id} className="hover:bg-secondary/20 transition-colors">
                          <td className="py-2 px-3 text-muted-foreground font-mono">{index + 1}</td>
                          <td className="py-2 px-3 space-y-1">
                            <input
                              type="text"
                              required
                              placeholder="Product or service name..."
                              value={item.productName}
                              onChange={(e) => updateItemRow(item.id, { productName: e.target.value })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-medium focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                            <input
                              type="text"
                              placeholder="Specifications, make, model, warranty notes..."
                              value={item.description}
                              onChange={(e) => updateItemRow(item.id, { description: e.target.value })}
                              className="w-full px-2 py-0.5 bg-background border border-input rounded text-[11px] text-muted-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              placeholder="8541"
                              value={item.hsnSacCode}
                              onChange={(e) => updateItemRow(item.id, { hsnSacCode: e.target.value })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-mono text-center focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="1"
                              step="any"
                              required
                              value={item.quantity}
                              onChange={(e) => updateItemRow(item.id, { quantity: Math.max(1, parseFloat(e.target.value) || 0) })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-mono text-right focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="0"
                              step="any"
                              required
                              value={item.unitPrice}
                              onChange={(e) => updateItemRow(item.id, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-mono text-right focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={item.discount}
                              onChange={(e) => updateItemRow(item.id, { discount: Math.min(100, Math.max(0, parseFloat(e.target.value) || 0)) })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-mono text-right focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              step="any"
                              value={item.taxRate}
                              onChange={(e) => updateItemRow(item.id, { taxRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="w-full px-2 py-1 bg-background border border-input rounded text-foreground font-mono text-right focus:ring-1 focus:ring-solar-500 outline-none"
                            />
                          </td>
                          <td className="py-2 px-3 text-right font-mono font-semibold text-foreground">
                            {formatCurrencyINR(calculatedRow?.total || 0)}
                          </td>
                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeItemRow(item.id)}
                              className="p-1 rounded text-muted-foreground hover:text-red-400 hover:bg-red-500/10 transition-colors"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Calculations & Terms Row */}
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-start">
              {/* Terms and Notes Column */}
              <div className="md:col-span-7 space-y-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-muted-foreground font-medium">
                      Terms & Commercial Conditions
                    </label>
                    <button
                      type="button"
                      onClick={() => handleTemplateChange(selectedTemplateId)}
                      className="text-[10px] text-solar-400 hover:underline"
                    >
                      Reset to Template Defaults
                    </button>
                  </div>
                  <textarea
                    rows={6}
                    value={termsAndConditions}
                    onChange={(e) => setTermsAndConditions(e.target.value)}
                    className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground font-sans text-xs focus:ring-1 focus:ring-solar-500 outline-none leading-relaxed"
                    placeholder="Enter project payment milestones, warranty terms, grid approval conditions..."
                  />
                </div>

                <div>
                  <label className="block text-muted-foreground font-medium mb-1">
                    Internal Sales Notes (Optional)
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="e.g. Client requested 3-day turnaround; approved special 5% module discount"
                    className="w-full px-3 py-2 bg-background border border-input rounded-md text-foreground focus:ring-1 focus:ring-solar-500 outline-none"
                  />
                </div>
              </div>

              {/* Verified Calculations Summary Card */}
              <div className="md:col-span-5 rounded-xl border border-border bg-card/90 p-4 space-y-3 shadow-md">
                <div className="flex items-center justify-between pb-2 border-b border-border">
                  <span className="font-bold text-foreground flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-400" />
                    Verified Calculation Summary
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-400 border border-emerald-500/20 font-mono">
                    Math Verified
                  </span>
                </div>

                <div className="space-y-2 text-xs">
                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Gross Item Subtotal (∑ Qty × Rate):</span>
                    <span className="font-mono font-medium text-foreground">{formatCurrencyINR(calcResult.subtotal)}</span>
                  </div>

                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>Total Discount Deductions:</span>
                    <span className="font-mono font-medium text-amber-400">
                      {calcResult.totalDiscount > 0 ? `-${formatCurrencyINR(calcResult.totalDiscount)}` : '₹0.00'}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-muted-foreground pt-1 border-t border-border/50">
                    <span className="font-medium text-foreground">Taxable Value:</span>
                    <span className="font-mono font-bold text-foreground">{formatCurrencyINR(calcResult.taxableAmount)}</span>
                  </div>

                  <div className="flex justify-between items-center text-muted-foreground">
                    <span>GST (Composite Solar EPC):</span>
                    <span className="font-mono font-medium text-foreground">{formatCurrencyINR(calcResult.totalTax)}</span>
                  </div>

                  <div className="pt-2 border-t border-border flex justify-between items-baseline">
                    <div>
                      <div className="text-sm font-bold text-foreground">Grand Total</div>
                      <div className="text-[10px] text-muted-foreground">Incl. GST & Turnkey EPC</div>
                    </div>
                    <div className="text-xl font-black font-mono text-solar-400">
                      {formatCurrencyINR(calcResult.grandTotal)}
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Bottom Actions */}
            <div className="flex items-center justify-between pt-4 border-t border-border">
              <button
                type="button"
                onClick={handleOpenLivePreview}
                className="px-4 py-2 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-medium text-xs flex items-center gap-1.5 transition-colors border border-border"
              >
                <Eye className="h-4 w-4 text-solar-400" />
                <span>Live PDF Document Preview</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-lg bg-secondary text-muted-foreground hover:text-foreground font-medium text-xs transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 text-slate-950 font-bold text-xs shadow-md shadow-amber-500/20 hover:from-amber-400 hover:to-amber-500 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {saving ? (
                    <span>Processing & Validating...</span>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{quotationToEdit ? 'Save Changes' : 'Generate Quotation'}</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </form>
        </div>
      </div>

      {/* Live Preview Modal */}
      {previewQuotation && (
        <QuotationPreviewModal
          isOpen={Boolean(previewQuotation)}
          onClose={() => setPreviewQuotation(null)}
          quotation={previewQuotation}
          template={templates.find(t => t.id === selectedTemplateId) || templates[0]}
        />
      )}
    </>
  );
};
