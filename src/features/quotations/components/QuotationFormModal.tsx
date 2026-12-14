import React, { useState, useEffect } from 'react';
import { 
  X, 
  Plus, 
  Trash2, 
  Sparkles, 
  Eye, 
  Check, 
  ShieldCheck, 
  AlertCircle,
  AlertTriangle,
  Boxes,
  Send,
  Zap,
  Info,
  MapPin,
  Landmark,
  ChevronDown,
  ChevronUp,
  Layers
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { quotationService, CreateQuotationInput } from '@/services/quotationService';
import { crmService } from '@/services/crmService';
import { inventoryService } from '@/services/inventoryService';
import { Customer, Opportunity, Lead, Quotation, QuotationTemplate, Product, QuotationStatus, Page3ProductDetails } from '@/types';
import { calculateQuotation, validateQuotationCalculation } from '@/lib/quotationCalculator';
import { formatCurrencyINR } from '@/lib/utils';
import { QuotationPreviewModal } from './QuotationPreviewModal';
import { getCanonicalCustomerName } from '@/features/crm/utils/leadUtils';
import { 
  DEFAULT_COMPANY_LOCATIONS, 
  DEFAULT_BANK_DETAILS, 
  CompanyLocationConfig 
} from '@/config/companyConfig';
import { 
  STANDARD_VIDEEP_41_BOM_ITEMS, 
  StandardBOMItem 
} from '@/config/bomConfig';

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

// Official 10-Item Proposal BOM Presets from Attached Page 3 Template
const TEMPLATE_10_BOM_PRESETS = [
  {
    name: 'Solar Modules (620 Wp DCR TOPCon Bifacial)',
    description: 'Adani / Waaree / Vikram - DCR 620 Wp TOPCon Bifacial Panel (Goldi / Adani / as per availability)',
    hsn: '85414300',
    unitPrice: 16500,
    quantity: 7,
    unit: 'Nos',
    taxRate: 18,
  },
  {
    name: 'Solar Inverter (On-Grid 5kW)',
    description: 'Deye / Luminous - 5 kW On-Grid Inverter (Deye / Luminous / as per availability)',
    hsn: '85044090',
    unitPrice: 58000,
    quantity: 1,
    unit: 'Nos',
    taxRate: 18,
  },
  {
    name: 'AC Distribution Box with SPD (ACDB)',
    description: 'Havells / L&T - 5 kW AC Distribution Box with SPD',
    hsn: '85371000',
    unitPrice: 7500,
    quantity: 1,
    unit: 'No',
    taxRate: 18,
  },
  {
    name: 'DC Distribution Box (DCDB)',
    description: 'Havells / L&T - DC Distribution Box with SPD',
    hsn: '85371000',
    unitPrice: 8200,
    quantity: 1,
    unit: 'No',
    taxRate: 18,
  },
  {
    name: 'Lightning Arrester',
    description: 'Havells / L&T - 5 Spike Copper Bonded Lightning Arrester',
    hsn: '85354030',
    unitPrice: 8168,
    quantity: 1,
    unit: 'No',
    taxRate: 18,
  },
  {
    name: 'AC Cable and DC Cable (6 sqmm)',
    description: 'Copper multi-strand UV protected 6 sqmm solar DC cables and AC grid cable',
    hsn: '85444990',
    unitPrice: 9500,
    quantity: 1,
    unit: 'Lot',
    taxRate: 18,
  },
  {
    name: 'Mounting Structure (GI Only)',
    description: 'JSW / Tata Steel - GI Mounting Structure (for rooftop / as per site condition)',
    hsn: '73089090',
    unitPrice: 22000,
    quantity: 1,
    unit: 'Set',
    taxRate: 18,
  },
  {
    name: 'MC4 Connector (Stäubli)',
    description: 'Original Stäubli MC4 Connectors with IP68 weatherproof sealing',
    hsn: '85366990',
    unitPrice: 1200,
    quantity: 4,
    unit: 'Pair',
    taxRate: 18,
  },
  {
    name: 'Solar Electrical Accessories',
    description: 'Cable ties, conduits, lugs, glands, warning labels, and fasteners',
    hsn: '85389000',
    unitPrice: 4500,
    quantity: 1,
    unit: 'Lot',
    taxRate: 18,
  },
  {
    name: 'Earthing Rod and Chemical Compound',
    description: 'Chemical earthing electrode rods with bentonite backfill compound',
    hsn: '85359090',
    unitPrice: 4200,
    quantity: 3,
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
  const orgId = initialLead?.organizationId || initialCustomer?.organizationId || profile?.organizationId || 'org_videep_solar_main';

  // Loaded metadata
  const [templates, setTemplates] = useState<QuotationTemplate[]>([]);
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [_opportunities, setOpportunities] = useState<Opportunity[]>([]);
  const [inventoryProducts, setInventoryProducts] = useState<Product[]>([]);

  // Customer & CRM Form State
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

  // Five-Page Template Dynamic Specifications
  const [plantSize, setPlantSize] = useState<string>('4.3 kW');
  const [solarType, setSolarType] = useState<string>('On-Grid Subsidy Solar Power Plant');
  const [structureType, setStructureType] = useState<string>('GI Mounting Structure');
  const [phase, setPhase] = useState<string>('3 Phase, 10 KW');
  const [town, setTown] = useState<string>('Coimbatore, Tamil Nadu');
  const [consumerNumber, setConsumerNumber] = useState<string>('095780101519');
  const [ebCharge, setEbCharge] = useState<number | string>(0);
  const [nationalSubsidy, setNationalSubsidy] = useState<number | string>(78000);
  const [stateSubsidy, setStateSubsidy] = useState<number | string>(22000);

  // Line Items
  const [items, setItems] = useState<EditableLineItem[]>([]);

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

  // Page 3 Product Details (Solar Modules & Inverter Specifications)
  const [moduleName, setModuleName] = useState('Solar Modules');
  const [moduleBrand, setModuleBrand] = useState('Adani / Waaree / Vikram');
  const [moduleModel, setModuleModel] = useState('DCR TOPCon Bifacial');
  const [moduleWattage, setModuleWattage] = useState('620 Wp');
  const [moduleQuantity, setModuleQuantity] = useState<number | string>(7);
  const [moduleSpecs, setModuleSpecs] = useState('Adani / Waaree / Vikram - DCR 620 Wp TOPCon Bifacial Panel (Goldi / Adani / as per availability)');

  const [inverterName, setInverterName] = useState('Solar Inverter');
  const [inverterBrand, setInverterBrand] = useState('Deye / Luminous');
  const [inverterModel, setInverterModel] = useState('On-Grid Inverter');
  const [inverterCapacity, setInverterCapacity] = useState('5 kW');
  const [inverterQuantity, setInverterQuantity] = useState<number | string>(1);
  const [inverterSpecs, setInverterSpecs] = useState('Deye / Luminous - 5 kW On-Grid Inverter (Deye / Luminous / as per availability)');

  const getCompiledPage3ProductDetails = (): Page3ProductDetails => ({
    solarModules: {
      productName: moduleName.trim() || 'Solar Modules',
      brand: moduleBrand.trim() || 'Adani / Waaree / Vikram',
      model: moduleModel.trim() || 'DCR TOPCon Bifacial',
      wattage: moduleWattage.trim() || '620 Wp',
      quantity: Number(moduleQuantity) || 7,
      specifications: moduleSpecs.trim() || `${moduleBrand} - ${moduleModel} ${moduleWattage}`,
    },
    solarInverter: {
      productName: inverterName.trim() || 'Solar Inverter',
      brand: inverterBrand.trim() || 'Deye / Luminous',
      model: inverterModel.trim() || 'On-Grid Inverter',
      capacity: inverterCapacity.trim() || '5 kW',
      quantity: Number(inverterQuantity) || 1,
      specifications: inverterSpecs.trim() || `${inverterBrand} - ${inverterCapacity} ${inverterModel}`,
    },
  });

  // Configurable Locations & Company Details State
  const [locations, setLocations] = useState<CompanyLocationConfig[]>(DEFAULT_COMPANY_LOCATIONS);
  const [quotationLocation, setQuotationLocation] = useState<string>('COIMBATORE');
  const [companyName, setCompanyName] = useState<string>('VIDEEP SOLAR SYSTEMS');
  const [companyAddress, setCompanyAddress] = useState<string>('SARAVANAMPATTI, COIMBATORE, TAMIL NADU');
  const [companyGstin, setCompanyGstin] = useState<string>('33AWHPJ4746N1Z6');
  const [companyPan, setCompanyPan] = useState<string>('AWHPJ4746N');
  const [contactPerson, setContactPerson] = useState<string>('BALRAVI');
  const [contactDesignation, setContactDesignation] = useState<string>('Operations');
  const [contactPhone, setContactPhone] = useState<string>('99244010555');
  const [secondaryPhone, setSecondaryPhone] = useState<string>('7010024251');
  const [contactEmail, setContactEmail] = useState<string>('BALRAVI.OPERATIONS@VIDEEPSOLAR.COM');
  const [approvedBy, setApprovedBy] = useState<string>('BALRAVI');
  const [managingDirector, setManagingDirector] = useState<string>('K JEYANTHI');
  const [managingDirectorPhone, setManagingDirectorPhone] = useState<string>('7010128898');
  const [locationWarning, setLocationWarning] = useState<string | null>(null);

  // Bank Details State
  const [bankAccountName, setBankAccountName] = useState<string>(DEFAULT_BANK_DETAILS.accountName);
  const [bankAccountNumber, setBankAccountNumber] = useState<string>(DEFAULT_BANK_DETAILS.accountNumber);
  const [bankName, setBankName] = useState<string>(DEFAULT_BANK_DETAILS.bankName);
  const [bankIfscCode, setBankIfscCode] = useState<string>(DEFAULT_BANK_DETAILS.ifscCode);
  const [bankBranch, setBankBranch] = useState<string>(DEFAULT_BANK_DETAILS.branch);

  // Commercial Terms State
  const [deliveryTerms, setDeliveryTerms] = useState<string>('Turnkey installation will be completed within 21 to 30 working days from date of advance receipt and site readiness.');
  const [warrantyTerms, setWarrantyTerms] = useState<string>('25 Years linear performance warranty on Solar Modules, 5 Years on Inverter, 5 Years workmanship.');
  const [paymentTerms, setPaymentTerms] = useState<string>('20% advance upon booking, 70% against delivery of modules & inverter, 10% post-commissioning.');
  const [validityDays, setValidityDays] = useState<number>(15);

  // Collapsible section visibility
  const [isCompanySectionOpen, setIsCompanySectionOpen] = useState<boolean>(true);
  const [isBankSectionOpen, setIsBankSectionOpen] = useState<boolean>(false);

  const handleLocationChange = (locName: string) => {
    setQuotationLocation(locName);
    const matched = locations.find(
      (l) => l.name.toLowerCase() === locName.toLowerCase() || l.label.toLowerCase() === locName.toLowerCase()
    );
    if (matched) {
      setLocationWarning(null);
      setCompanyAddress(matched.address);
      if (matched.contactPerson) setContactPerson(matched.contactPerson);
      if (matched.designation) setContactDesignation(matched.designation);
      if (matched.phone) setContactPhone(matched.phone);
      if (matched.secondaryPhone !== undefined) setSecondaryPhone(matched.secondaryPhone || '');
      if (matched.email) setContactEmail(matched.email);
      if (matched.gstin) setCompanyGstin(matched.gstin);
      if (matched.approvedBy) setApprovedBy(matched.approvedBy);
      if (matched.managingDirector) setManagingDirector(matched.managingDirector);
      if (matched.managingDirectorPhone) setManagingDirectorPhone(matched.managingDirectorPhone);
      // NOTE: Bank branch is strictly SARAVANAMPATTI, COIMBATORE irrespective of quotation location
    } else {
      setLocationWarning(`Configuration Warning: Location "${locName}" has no pre-configured company profile. Using default corporate address.`);
      setCompanyAddress(`VIDEEP SOLAR SYSTEMS, ${locName.toUpperCase()}, TAMIL NADU`);
    }
  };

  // Load CRM data & Templates on open
  useEffect(() => {
    if (!isOpen) return;

    const loadInitialData = async () => {
      try {
        const [loadedTemplates, loadedCustomers, loadedOpps, loadedProds, loadedLocations] = await Promise.all([
          quotationService.getTemplates(orgId),
          crmService.getCustomers(orgId).catch(() => []),
          crmService.getOpportunities(orgId).catch(() => []),
          inventoryService.getProducts(orgId).catch(() => []),
          quotationService.getCompanyLocations(orgId).catch(() => DEFAULT_COMPANY_LOCATIONS),
        ]);

        setTemplates(loadedTemplates);
        setCustomers(loadedCustomers);
        setOpportunities(loadedOpps);
        setInventoryProducts(loadedProds);
        const rawLocs = loadedLocations && loadedLocations.length > 0 ? loadedLocations : DEFAULT_COMPANY_LOCATIONS;
        // Normalize locations: Coimbatore is strictly the default company profile
        const validLocs = rawLocs.map(l => ({
          ...l,
          isDefault: l.name.toUpperCase() === 'COIMBATORE' || l.label?.toUpperCase() === 'COIMBATORE',
        }));
        setLocations(validLocs);

        const activeTmpl = loadedTemplates.find(t => t.isDefault && t.isActive) || loadedTemplates[0];
        if (activeTmpl && !selectedTemplateId) {
          setSelectedTemplateId(activeTmpl.id);
        }

        // Initialize values
        if (quotationToEdit) {
          if (quotationToEdit.quotationLocation) setQuotationLocation(quotationToEdit.quotationLocation);
          if (quotationToEdit.companyName) setCompanyName(quotationToEdit.companyName);
          if (quotationToEdit.companyAddress) setCompanyAddress(quotationToEdit.companyAddress);
          if (quotationToEdit.companyGstin) setCompanyGstin(quotationToEdit.companyGstin);
          if (quotationToEdit.companyPan) setCompanyPan(quotationToEdit.companyPan);
          if (quotationToEdit.contactPerson) setContactPerson(quotationToEdit.contactPerson);
          if (quotationToEdit.contactDesignation) setContactDesignation(quotationToEdit.contactDesignation);
          if (quotationToEdit.contactPhone) setContactPhone(quotationToEdit.contactPhone);
          if (quotationToEdit.secondaryPhone !== undefined) setSecondaryPhone(quotationToEdit.secondaryPhone);
          if (quotationToEdit.contactEmail) setContactEmail(quotationToEdit.contactEmail);
          if (quotationToEdit.approvedBy) setApprovedBy(quotationToEdit.approvedBy);
          if (quotationToEdit.managingDirector) setManagingDirector(quotationToEdit.managingDirector);
          if (quotationToEdit.managingDirectorPhone) setManagingDirectorPhone(quotationToEdit.managingDirectorPhone);
          if (quotationToEdit.paymentTerms) setPaymentTerms(quotationToEdit.paymentTerms);

          if (quotationToEdit.bankAccountName) setBankAccountName(quotationToEdit.bankAccountName);
          if (quotationToEdit.bankAccountNumber) setBankAccountNumber(quotationToEdit.bankAccountNumber);
          if (quotationToEdit.bankName) setBankName(quotationToEdit.bankName);
          if (quotationToEdit.bankIfscCode) setBankIfscCode(quotationToEdit.bankIfscCode);
          if (quotationToEdit.bankBranch) setBankBranch(quotationToEdit.bankBranch);

          if (quotationToEdit.deliveryTerms) setDeliveryTerms(quotationToEdit.deliveryTerms);
          if (quotationToEdit.warrantyTerms) setWarrantyTerms(quotationToEdit.warrantyTerms);
          if (quotationToEdit.validityDays) setValidityDays(quotationToEdit.validityDays);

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

          // Template dynamic fields
          setPlantSize(quotationToEdit.plantSize || '4.3 kW');
          setSolarType(quotationToEdit.solarType || 'On-Grid Subsidy Solar Power Plant');
          setStructureType(quotationToEdit.structureType || 'GI Mounting Structure');
          setPhase(quotationToEdit.phase || '3 Phase, 10 KW');
          setTown(quotationToEdit.town || quotationToEdit.customerAddress || 'Coimbatore, Tamil Nadu');
          setConsumerNumber(quotationToEdit.consumerNumber || '095780101519');
          setEbCharge(quotationToEdit.ebCharge || 0);
          setNationalSubsidy(quotationToEdit.nationalSubsidy !== undefined ? quotationToEdit.nationalSubsidy : 78000);
          setStateSubsidy(quotationToEdit.stateSubsidy !== undefined ? quotationToEdit.stateSubsidy : 22000);

          if (quotationToEdit.page3ProductDetails?.solarModules) {
            const m = quotationToEdit.page3ProductDetails.solarModules;
            if (m.productName) setModuleName(m.productName);
            if (m.brand) setModuleBrand(m.brand);
            if (m.model) setModuleModel(m.model);
            if (m.wattage) setModuleWattage(m.wattage);
            if (m.quantity !== undefined) setModuleQuantity(m.quantity);
            if (m.specifications) setModuleSpecs(m.specifications);
          }
          if (quotationToEdit.page3ProductDetails?.solarInverter) {
            const inv = quotationToEdit.page3ProductDetails.solarInverter;
            if (inv.productName) setInverterName(inv.productName);
            if (inv.brand) setInverterBrand(inv.brand);
            if (inv.model) setInverterModel(inv.model);
            if (inv.capacity) setInverterCapacity(inv.capacity);
            if (inv.quantity !== undefined) setInverterQuantity(inv.quantity);
            if (inv.specifications) setInverterSpecs(inv.specifications);
          }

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
          // Defaults for new quotation: Coimbatore MUST be selected by default
          const coimbatoreLoc = validLocs?.find(l => l.name.toUpperCase() === 'COIMBATORE' || l.label?.toUpperCase() === 'COIMBATORE');
          const defLoc = coimbatoreLoc || validLocs?.find(l => l.isDefault) || validLocs?.[0] || DEFAULT_COMPANY_LOCATIONS[0];
          if (defLoc) {
            setQuotationLocation('COIMBATORE');
            setCompanyAddress(defLoc.address);
            if (defLoc.contactPerson) setContactPerson(defLoc.contactPerson);
            if (defLoc.designation) setContactDesignation(defLoc.designation);
            if (defLoc.phone) setContactPhone(defLoc.phone);
            if (defLoc.secondaryPhone !== undefined) setSecondaryPhone(defLoc.secondaryPhone || '');
            if (defLoc.email) setContactEmail(defLoc.email);
            if (defLoc.gstin) setCompanyGstin(defLoc.gstin);
            if (defLoc.approvedBy) setApprovedBy(defLoc.approvedBy);
            if (defLoc.managingDirector) setManagingDirector(defLoc.managingDirector);
            if (defLoc.managingDirectorPhone) setManagingDirectorPhone(defLoc.managingDirectorPhone);
          }
          setBankBranch(DEFAULT_BANK_DETAILS.branch);

          const defaultDays = activeTmpl?.defaultValidityDays || 15;
          const validDate = new Date(Date.now() + defaultDays * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
          setValidUntil(validDate);
          setAssignedSalespersonName(user?.displayName || 'BALRAVI (Operations)');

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
            const soForm = initialLead.salesOrderForm;
            const survey = initialLead.siteSurveyChecklist;

            setLeadId(initialLead.id);
            setLeadNumber(initialLead.leadNumber);
            setCustomerId(initialLead.customerId || (initialLead.id ? `cust_${initialLead.id}` : ''));
            setCustomerName(getCanonicalCustomerName(initialLead) || soForm?.customerName || initialLead.companyName || initialLead.contactPerson);
            setCustomerPhone(soForm?.customerContactNumber || initialLead.phone);
            setCustomerEmail(survey?.mailId || initialLead.email || '');
            setCustomerAddress(survey?.address || soForm?.billingAddress || initialLead.address || '');
            setTown(initialLead.city || survey?.location || survey?.district || 'Coimbatore, Tamil Nadu');
            setConsumerNumber(survey?.consumerNo || soForm?.tnebConsumerNumber || initialLead.ebBill || initialLead.discomDetails?.discomConsumerNumber || '095780101519');
            setPlantSize(survey?.proposedPlantCapacity || soForm?.solarPlantCapacity || (initialLead.capacityKw ? `${initialLead.capacityKw} kW` : '4.3 kW'));
            setStructureType(survey?.structureMaterialType || soForm?.structureRoofTop || 'GI Mounting Structure');
            setPhase(survey?.existingEbPhase || soForm?.ebSanctionedLoadAndPhase || '3 Phase, 10 KW');

            if (soForm?.subsidy) {
              const digits = parseInt(soForm.subsidy.replace(/\D/g, ''), 10);
              if (!isNaN(digits) && digits > 0) {
                setNationalSubsidy(Math.min(78000, digits));
                setStateSubsidy(Math.max(0, digits - 78000));
              }
            }
          }

          // Default to the 10 official template presets
          setItems(TEMPLATE_10_BOM_PRESETS.map((p, i) => ({
            id: `item_preset_${i}_${Date.now()}`,
            productName: p.name,
            description: p.description,
            hsnSacCode: p.hsn,
            quantity: p.quantity,
            unitPrice: p.unitPrice,
            discount: 0,
            taxRate: p.taxRate,
          })));
        }
      } catch (err: unknown) {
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

  // Stock check helper
  const getStockStatus = (item: EditableLineItem) => {
    if (inventoryProducts.length === 0) return { inInventory: false, available: 0, isShortage: false };
    const query = item.productName.toLowerCase();
    const match = inventoryProducts.find(p => 
      (item.productId && p.id === item.productId) ||
      p.name.toLowerCase() === query ||
      p.name.toLowerCase().includes(query) ||
      query.includes(p.name.toLowerCase())
    );
    if (!match) return { inInventory: false, available: 0, isShortage: false };
    const available = match.totalAvailableStock ?? (match.totalPhysicalStock - match.totalReservedStock);
    const isShortage = available < item.quantity;
    return {
      inInventory: true,
      available,
      isShortage,
      shortageQty: isShortage ? item.quantity - available : 0,
      matchName: match.name,
    };
  };

  const addItemRow = () => {
    const defaultTax = templates.find(t => t.id === selectedTemplateId)?.defaultTaxRate || 18;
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

  const addPresetItem = (preset: typeof TEMPLATE_10_BOM_PRESETS[0]) => {
    const newItem: EditableLineItem = {
      id: `item_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      productName: preset.name,
      description: preset.description,
      hsnSacCode: preset.hsn,
      quantity: preset.quantity,
      unitPrice: preset.unitPrice,
      discount: 0,
      taxRate: preset.taxRate,
    };
    setItems(prev => [...prev, newItem]);
  };

  const loadAll10TemplatePresets = () => {
    setItems(TEMPLATE_10_BOM_PRESETS.map((p, i) => ({
      id: `item_preset_${i}_${Date.now()}`,
      productName: p.name,
      description: p.description,
      hsnSacCode: p.hsn,
      quantity: p.quantity,
      unitPrice: p.unitPrice,
      discount: 0,
      taxRate: p.taxRate,
    })));
  };

  const loadAll41BOMItems = () => {
    setItems(STANDARD_VIDEEP_41_BOM_ITEMS.map((p, i) => ({
      id: `bom_item_${p.slNo}_${Date.now()}_${i}`,
      productName: p.name,
      description: p.description,
      hsnSacCode: p.hsn,
      quantity: p.defaultQty,
      unitPrice: p.unitPrice,
      discount: 0,
      taxRate: p.taxRate,
    })));
  };

  const addSingleBOMItem = (bomItem: StandardBOMItem) => {
    const newItem: EditableLineItem = {
      id: `bom_item_${bomItem.slNo}_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      productName: bomItem.name,
      description: bomItem.description,
      hsnSacCode: bomItem.hsn,
      quantity: bomItem.defaultQty,
      unitPrice: bomItem.unitPrice,
      discount: 0,
      taxRate: bomItem.taxRate,
    };
    setItems(prev => [...prev, newItem]);
  };

  const updateItemRow = (id: string, updates: Partial<EditableLineItem>) => {
    setItems(prev => prev.map(item => (item.id === id ? { ...item, ...updates } : item)));
  };

  const removeItemRow = (id: string) => {
    setItems(prev => prev.filter(item => item.id !== id));
  };

  const handleOpenLivePreview = () => {
    const mockQuote: Quotation = {
      id: quotationToEdit?.id || 'preview_quotation',
      organizationId: orgId,
      quotationNumber: quotationToEdit?.quotationNumber || 'QT-DRAFT-PREVIEW',
      templateId: selectedTemplateId,
      customerId: customerId || 'cust_preview',
      customerName: customerName || 'Sample Customer',
      customerPhone: customerPhone || '+91 99244 01055',
      customerEmail: customerEmail || 'customer@example.com',
      customerAddress: customerAddress || 'Saravanampatti, Coimbatore',
      town,
      consumerNumber,
      plantSize,
      solarType,
      structureType,
      phase,
      nationalSubsidy: Number(nationalSubsidy) || 0,
      stateSubsidy: Number(stateSubsidy) || 0,
      ebCharge: Number(ebCharge) || 0,
      netCost: Math.max(0, calcResult.grandTotal - ((Number(nationalSubsidy) || 0) + (Number(stateSubsidy) || 0))),
      customerGstin,
      customerPan,
      opportunityId,
      opportunityNumber,
      leadId,
      leadNumber,
      assignedSalespersonId: user?.uid || 'usr_eng',
      assignedSalespersonName: assignedSalespersonName || 'BALRAVI (Operations)',
      validUntil,
      quotationLocation,
      companyName,
      companyAddress,
      companyGstin,
      companyPan,
      contactPerson,
      contactDesignation,
      contactPhone,
      secondaryPhone,
      contactEmail,
      approvedBy,
      managingDirector,
      managingDirectorPhone,
      bankAccountName,
      bankAccountNumber,
      bankName,
      bankIfscCode,
      bankBranch,
      deliveryTerms,
      warrantyTerms,
      paymentTerms,
      validityDays,
      companyProfileSnapshot: {
        location: quotationLocation,
        companyName,
        companyAddress,
        companyGstin,
        companyPan,
        contactPerson,
        contactDesignation,
        contactPhone,
        secondaryPhone,
        contactEmail,
        approvedBy,
        managingDirector,
        managingDirectorPhone,
        bankDetails: {
          accountName: bankAccountName,
          accountNumber: bankAccountNumber,
          bankName,
          ifscCode: bankIfscCode,
          branch: bankBranch,
        },
      },
      page3ProductDetails: getCompiledPage3ProductDetails(),
      items: calcResult.items,
      subtotal: calcResult.subtotal,
      totalDiscount: calcResult.totalDiscount,
      taxableAmount: calcResult.taxableAmount,
      totalTax: calcResult.totalTax,
      grandTotal: calcResult.grandTotal,
      termsAndConditions,
      notes,
      status: quotationToEdit?.status || 'DRAFT',
      version: quotationToEdit?.version || 1,
      createdAt: quotationToEdit?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: user?.uid || 'usr_eng',
    };
    setPreviewQuotation(mockQuote);
  };

  const handleSave = async (targetStatus: QuotationStatus = 'DRAFT') => {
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
      const parsedNatSubsidy = Number(nationalSubsidy) || 0;
      const parsedStateSubsidy = Number(stateSubsidy) || 0;
      const parsedEbCharge = Number(ebCharge) || 0;
      const calculatedNetCost = Math.max(0, calcResult.grandTotal - (parsedNatSubsidy + parsedStateSubsidy));

      const isApprovedEdit = quotationToEdit?.status === 'APPROVED';
      const effectiveTargetStatus: QuotationStatus = isApprovedEdit 
        ? (profile?.role === 'ADMIN' ? targetStatus : 'PENDING_ADMIN_APPROVAL')
        : targetStatus;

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
            town: town.trim(),
            consumerNumber: consumerNumber.trim(),
            plantSize: plantSize.trim(),
            solarType: solarType.trim(),
            structureType: structureType.trim(),
            phase: phase.trim(),
            nationalSubsidy: parsedNatSubsidy,
            stateSubsidy: parsedStateSubsidy,
            ebCharge: parsedEbCharge,
            netCost: calculatedNetCost,
            status: effectiveTargetStatus,
            page3ProductDetails: getCompiledPage3ProductDetails(),
            items: calcResult.items,
            termsAndConditions,
            notes: notes.trim() || undefined,
            quotationLocation,
            companyName: companyName.trim(),
            companyAddress: companyAddress.trim(),
            companyGstin: companyGstin.trim(),
            companyPan: companyPan.trim(),
            contactPerson: contactPerson.trim(),
            contactDesignation: contactDesignation.trim(),
            contactPhone: contactPhone.trim(),
            secondaryPhone: secondaryPhone.trim(),
            contactEmail: contactEmail.trim(),
            approvedBy: approvedBy.trim(),
            managingDirector: managingDirector.trim(),
            managingDirectorPhone: managingDirectorPhone.trim(),
            bankAccountName: bankAccountName.trim(),
            bankAccountNumber: bankAccountNumber.trim(),
            bankName: bankName.trim(),
            bankIfscCode: bankIfscCode.trim(),
            bankBranch: bankBranch.trim(),
            deliveryTerms: deliveryTerms.trim(),
            warrantyTerms: warrantyTerms.trim(),
            paymentTerms: paymentTerms.trim(),
            validityDays: Number(validityDays) || 15,
            companyProfileSnapshot: {
              location: quotationLocation,
              companyName: companyName.trim(),
              companyAddress: companyAddress.trim(),
              companyGstin: companyGstin.trim(),
              companyPan: companyPan.trim(),
              contactPerson: contactPerson.trim(),
              contactDesignation: contactDesignation.trim(),
              contactPhone: contactPhone.trim(),
              secondaryPhone: secondaryPhone.trim(),
              contactEmail: contactEmail.trim(),
              approvedBy: approvedBy.trim(),
              managingDirector: managingDirector.trim(),
              managingDirectorPhone: managingDirectorPhone.trim(),
              bankDetails: {
                accountName: bankAccountName.trim(),
                accountNumber: bankAccountNumber.trim(),
                bankName: bankName.trim(),
                ifscCode: bankIfscCode.trim(),
                branch: bankBranch.trim(),
              },
            },
          },
          { uid: user?.uid || 'usr_eng', name: user?.displayName || 'BALRAVI (Operations)' }
        );
        onSuccess(updated);
        onClose();
      } else {
        const input: CreateQuotationInput = {
          organizationId: orgId,
          templateId: selectedTemplateId,
          customerId: customerId || initialLead?.customerId || (initialLead?.id ? `cust_${initialLead.id}` : `cust_${Date.now()}`),
          customerName: customerName.trim(),
          customerPhone: customerPhone.trim(),
          customerEmail: customerEmail.trim() || undefined,
          customerAddress: customerAddress.trim() || undefined,
          town: town.trim(),
          consumerNumber: consumerNumber.trim(),
          plantSize: plantSize.trim(),
          solarType: solarType.trim(),
          structureType: structureType.trim(),
          phase: phase.trim(),
          nationalSubsidy: parsedNatSubsidy,
          stateSubsidy: parsedStateSubsidy,
          ebCharge: parsedEbCharge,
          netCost: calculatedNetCost,
          customerGstin: customerGstin.trim() || undefined,
          customerPan: customerPan.trim() || undefined,
          opportunityId: opportunityId || undefined,
          opportunityNumber: opportunityNumber || undefined,
          leadId: leadId || initialLead?.id || undefined,
          leadNumber: leadNumber || initialLead?.leadNumber || undefined,
          assignedSalespersonId: user?.uid || 'usr_eng',
          assignedSalespersonName: assignedSalespersonName.trim() || 'BALRAVI (Operations)',
          validUntil,
          status: targetStatus,
          quotationLocation,
          companyName: companyName.trim(),
          companyAddress: companyAddress.trim(),
          companyGstin: companyGstin.trim(),
          companyPan: companyPan.trim(),
          contactPerson: contactPerson.trim(),
          contactDesignation: contactDesignation.trim(),
          contactPhone: contactPhone.trim(),
          secondaryPhone: secondaryPhone.trim(),
          contactEmail: contactEmail.trim(),
          approvedBy: approvedBy.trim(),
          managingDirector: managingDirector.trim(),
          managingDirectorPhone: managingDirectorPhone.trim(),
          bankAccountName: bankAccountName.trim(),
          bankAccountNumber: bankAccountNumber.trim(),
          bankName: bankName.trim(),
          bankIfscCode: bankIfscCode.trim(),
          bankBranch: bankBranch.trim(),
          deliveryTerms: deliveryTerms.trim(),
          warrantyTerms: warrantyTerms.trim(),
          paymentTerms: paymentTerms.trim(),
          validityDays: Number(validityDays) || 15,
          companyProfileSnapshot: {
            location: quotationLocation,
            companyName: companyName.trim(),
            companyAddress: companyAddress.trim(),
            companyGstin: companyGstin.trim(),
            companyPan: companyPan.trim(),
            contactPerson: contactPerson.trim(),
            contactDesignation: contactDesignation.trim(),
            contactPhone: contactPhone.trim(),
            secondaryPhone: secondaryPhone.trim(),
            contactEmail: contactEmail.trim(),
            approvedBy: approvedBy.trim(),
            managingDirector: managingDirector.trim(),
            managingDirectorPhone: managingDirectorPhone.trim(),
            bankDetails: {
              accountName: bankAccountName.trim(),
              accountNumber: bankAccountNumber.trim(),
              bankName: bankName.trim(),
              ifscCode: bankIfscCode.trim(),
              branch: bankBranch.trim(),
            },
          },
          items: items.map(it => ({
            productId: it.productId,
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
          page3ProductDetails: getCompiledPage3ProductDetails(),
        };

        const created = await quotationService.createQuotation(
          input,
          { uid: user?.uid || 'usr_eng', name: user?.displayName || 'Technical Engineer' }
        );
        onSuccess(created);
        onClose();
      }
    } catch (err: unknown) {
      console.error('Failed to save quotation:', err);
      setError(err instanceof Error ? err.message : 'Failed to save quotation.');
    } finally {
      setSaving(false);
    }
  };

  if (!isOpen) return null;

  return (
    <>
      <div 
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-navy-950/80 backdrop-blur-sm overflow-y-auto animate-in fade-in duration-200"
        role="dialog"
        aria-modal="true"
      >
        <div className="bg-card border border-border rounded-xl shadow-2xl max-w-5xl w-full my-4 flex flex-col max-h-[92vh] overflow-hidden text-xs">
          
          {/* Header */}
          <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-600">
                <Zap className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  {quotationToEdit 
                    ? `Edit 5-Page Quotation (${quotationToEdit.quotationNumber})` 
                    : 'Prepare 5-Page Official Solar Proposal'}
                </h2>
                <p className="text-[11px] text-slate-500">
                  Replicating official Videep Solar 5-page template with real warehouse stock checks.
                </p>
              </div>
            </div>

            <button
              onClick={onClose}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-5 w-5" />
            </button>
          </div>

          {/* Form Scrollable Body */}
          <div className="p-5 overflow-y-auto space-y-5 flex-1">
            {quotationToEdit?.status === 'APPROVED' && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-amber-800 text-xs flex items-start gap-2.5">
                <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <span className="font-bold">Revising Approved Quotation:</span> Saving changes will create a new version (v{(quotationToEdit.quotationVersion || quotationToEdit.version || 1) + 1}) and require <strong>Administrator approval</strong> before it can be accepted or converted to a Sales Order.
                </div>
              </div>
            )}
            {error && (
              <div className="p-3 bg-red-500/10 border border-red-500/30 rounded-lg text-red-400 flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{error}</span>
              </div>
            )}

            {/* SECTION 0A: Quotation Location & Company Information */}
            <div className="p-4 rounded-xl border border-solar-500/40 bg-solar-500/10 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-amber-500/20 text-[#D97706]">
                    <MapPin className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#263238] dark:text-slate-100 uppercase tracking-wider flex items-center gap-1.5">
                      <span>Quotation Location & Company Profile</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/40 text-amber-900 dark:text-amber-200 border border-amber-300 dark:border-amber-700 font-semibold normal-case">
                        Searchable & Fully Editable
                      </span>
                    </h3>
                    <p className="text-[11px] text-[#53616B] dark:text-slate-300 font-medium">
                      Select branch location to auto-populate company address and contact details without changing bank branch.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label className="text-[11px] font-bold text-[#263238] dark:text-slate-200 whitespace-nowrap">
                    Branch Location:
                  </label>
                  <select
                    value={quotationLocation}
                    onChange={(e) => handleLocationChange(e.target.value)}
                    className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-amber-400 dark:border-amber-600 rounded-lg text-[#17365D] dark:text-sky-300 font-bold text-xs outline-none focus:ring-2 focus:ring-solar-500 cursor-pointer shadow-xs"
                  >
                    {locations.map((loc) => (
                      <option key={loc.id} value={loc.name.toUpperCase()}>
                        {loc.name.toUpperCase()} {loc.isDefault ? '(Default)' : ''}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setIsCompanySectionOpen(!isCompanySectionOpen)}
                    className="p-1 rounded text-[#53616B] dark:text-slate-400 hover:text-[#263238] dark:hover:text-white hover:bg-amber-500/15 transition-colors"
                    title={isCompanySectionOpen ? 'Collapse' : 'Expand'}
                  >
                    {isCompanySectionOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              {locationWarning && (
                <div className="p-3 bg-amber-500/15 border border-amber-500/40 rounded-lg text-amber-900 dark:text-amber-200 text-xs flex items-center gap-2 animate-in fade-in">
                  <AlertCircle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span className="font-semibold">{locationWarning}</span>
                </div>
              )}

              {isCompanySectionOpen && (
                <div className="pt-2 border-t border-solar-500/20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 animate-in fade-in duration-200">
                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Company Name *</label>
                    <input
                      type="text"
                      value={companyName}
                      onChange={(e) => setCompanyName(e.target.value)}
                      placeholder="VIDEEP SOLAR SYSTEMS"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-bold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Contact Person (Signatory) *</label>
                    <input
                      type="text"
                      value={contactPerson}
                      onChange={(e) => setContactPerson(e.target.value)}
                      placeholder="BALRAVI"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-semibold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Designation</label>
                    <input
                      type="text"
                      value={contactDesignation}
                      onChange={(e) => setContactDesignation(e.target.value)}
                      placeholder="Operations Head"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Primary Contact *</label>
                    <input
                      type="tel"
                      value={contactPhone}
                      onChange={(e) => setContactPhone(e.target.value)}
                      placeholder="99244010555"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Secondary Contact</label>
                    <input
                      type="tel"
                      value={secondaryPhone}
                      onChange={(e) => setSecondaryPhone(e.target.value)}
                      placeholder="7010024251"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Email Address *</label>
                    <input
                      type="email"
                      value={contactEmail}
                      onChange={(e) => setContactEmail(e.target.value)}
                      placeholder="BALRAVI.OPERATIONS@VIDEEPSOLAR.COM"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Approved By</label>
                    <input
                      type="text"
                      value={approvedBy}
                      onChange={(e) => setApprovedBy(e.target.value)}
                      placeholder="BALRAVI"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-semibold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Managing Director</label>
                    <input
                      type="text"
                      value={managingDirector}
                      onChange={(e) => setManagingDirector(e.target.value)}
                      placeholder="K JEYANTHI"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-semibold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">MD Contact Number</label>
                    <input
                      type="tel"
                      value={managingDirectorPhone}
                      onChange={(e) => setManagingDirectorPhone(e.target.value)}
                      placeholder="7010128898"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">Company Address (for Location) *</label>
                    <input
                      type="text"
                      value={companyAddress}
                      onChange={(e) => setCompanyAddress(e.target.value)}
                      placeholder="SARAVANAMPATTI, COIMBATORE, TAMIL NADU"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#263238] dark:text-slate-200 font-semibold text-[11px] mb-1">GSTIN *</label>
                    <input
                      type="text"
                      value={companyGstin}
                      onChange={(e) => setCompanyGstin(e.target.value)}
                      placeholder="33AWHPJ4746N1Z6"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500 uppercase"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 0B: Company Bank Details */}
            <div className="p-4 rounded-xl border border-emerald-500/30 bg-emerald-500/5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div className="p-1.5 rounded-lg bg-emerald-600/20 text-[#15803D]">
                    <Landmark className="h-4 w-4" />
                  </div>
                  <div>
                    <h3 className="text-xs font-bold text-[#14532D] dark:text-emerald-300 uppercase tracking-wider flex items-center gap-2">
                      <span>Company Bank Details (Page 5 Payment Gateway)</span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-900/40 text-[#14532D] dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700 font-semibold normal-case">
                        Fixed Branch: Saravanampatti, Coimbatore
                      </span>
                    </h3>
                    <p className="text-[11px] text-[#53616B] dark:text-slate-300 font-medium">
                      Karur Vysya Bank details rendered on Page 5 of official proposal for customer payment remittance.
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsBankSectionOpen(!isBankSectionOpen)}
                  className="p-1 rounded text-[#14532D] dark:text-emerald-400 hover:text-[#0b331b] dark:hover:text-emerald-200 hover:bg-emerald-500/15 transition-colors"
                  title={isBankSectionOpen ? 'Collapse' : 'Expand'}
                >
                  {isBankSectionOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                </button>
              </div>

              {isBankSectionOpen && (
                <div className="pt-2 border-t border-emerald-500/20 grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-3 animate-in fade-in duration-200">
                  <div>
                    <label className="block text-[#14532D] dark:text-emerald-300 font-semibold text-[11px] mb-1">Account Name *</label>
                    <input
                      type="text"
                      value={bankAccountName}
                      onChange={(e) => setBankAccountName(e.target.value)}
                      placeholder="VIDEEP SOLAR SYSTEMS"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-bold outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#14532D] dark:text-emerald-300 font-semibold text-[11px] mb-1">Account Number *</label>
                    <input
                      type="text"
                      value={bankAccountNumber}
                      onChange={(e) => setBankAccountNumber(e.target.value)}
                      placeholder="1748010000000750"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-black outline-none focus:ring-1 focus:ring-emerald-500 text-emerald-600 dark:text-emerald-400"
                    />
                  </div>

                  <div>
                    <label className="block text-[#14532D] dark:text-emerald-300 font-semibold text-[11px] mb-1">Bank Name *</label>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="KARUR VYSYA BANK"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-bold outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>

                  <div>
                    <label className="block text-[#14532D] dark:text-emerald-300 font-semibold text-[11px] mb-1">IFSC Code *</label>
                    <input
                      type="text"
                      value={bankIfscCode}
                      onChange={(e) => setBankIfscCode(e.target.value)}
                      placeholder="KVBL0001748"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-emerald-500 uppercase"
                    />
                  </div>

                  <div>
                    <label className="block text-[#14532D] dark:text-emerald-300 font-semibold text-[11px] mb-1">Bank Branch *</label>
                    <input
                      type="text"
                      value={bankBranch}
                      onChange={(e) => setBankBranch(e.target.value)}
                      placeholder="SARAVANAMPATTI, COIMBATORE"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-medium outline-none focus:ring-1 focus:ring-emerald-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* SECTION 1: Customer Details */}
            <div className="p-4 rounded-xl border border-border bg-slate-50 dark:bg-slate-900/40 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-solar-500" />
                <span>1. Customer & Site Contact Details</span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Customer Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Manoj K"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-medium outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Mobile Number *
                  </label>
                  <input
                    type="tel"
                    required
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="9677260669"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Email ID
                  </label>
                  <input
                    type="email"
                    value={customerEmail}
                    onChange={(e) => setCustomerEmail(e.target.value)}
                    placeholder="client@gmail.com"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Town / District
                  </label>
                  <input
                    type="text"
                    value={town}
                    onChange={(e) => setTown(e.target.value)}
                    placeholder="Polachery, Vandalur"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Installation / Billing Address
                  </label>
                  <input
                    type="text"
                    value={customerAddress}
                    onChange={(e) => setCustomerAddress(e.target.value)}
                    placeholder="Villa No: 54, DABC Gardenia, Polachery, Vandalur-600127"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    TNEB Consumer Number *
                  </label>
                  <input
                    type="text"
                    value={consumerNumber}
                    onChange={(e) => setConsumerNumber(e.target.value)}
                    placeholder="095780101519"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Valid Until Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 2: 5-Page Template Specifications & Subsidies */}
            <div className="p-4 rounded-xl border border-solar-500/40 bg-solar-500/10 space-y-3">
              <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-solar-500" />
                  <span>2. Five-Page Template Specifications (Page 1 Cover & Pricing)</span>
                </span>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 normal-case font-normal">
                  Overlaid directly onto official Videep Solar template
                </span>
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Plant Size / Capacity *
                  </label>
                  <input
                    type="text"
                    required
                    value={plantSize}
                    onChange={(e) => setPlantSize(e.target.value)}
                    placeholder="4.3 kW or 5 kW"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-bold outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Structure Type
                  </label>
                  <input
                    type="text"
                    value={structureType}
                    onChange={(e) => setStructureType(e.target.value)}
                    placeholder="Elevated Structure, South: 6ft, North: 8ft"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Solar System Type
                  </label>
                  <input
                    type="text"
                    value={solarType}
                    onChange={(e) => setSolarType(e.target.value)}
                    placeholder="On-Grid Subsidy Solar Power Plant"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    EB Grid Phase & Load
                  </label>
                  <input
                    type="text"
                    value={phase}
                    onChange={(e) => setPhase(e.target.value)}
                    placeholder="3 Phase, 10 KW"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div>
                  <label className="block text-emerald-700 dark:text-emerald-300 font-bold text-[11px] mb-1">
                    National Subsidy (₹)
                  </label>
                  <input
                    type="number"
                    value={nationalSubsidy}
                    onChange={(e) => setNationalSubsidy(e.target.value)}
                    placeholder="78000"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-emerald-400 dark:border-emerald-600 rounded text-emerald-800 dark:text-emerald-300 font-mono font-bold outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-emerald-700 dark:text-emerald-300 font-bold text-[11px] mb-1">
                    State Subsidy (₹)
                  </label>
                  <input
                    type="number"
                    value={stateSubsidy}
                    onChange={(e) => setStateSubsidy(e.target.value)}
                    placeholder="22000"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-emerald-400 dark:border-emerald-600 rounded text-emerald-800 dark:text-emerald-300 font-mono font-bold outline-none focus:ring-1 focus:ring-emerald-500"
                  />
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    EB Liaison Charges (₹)
                  </label>
                  <input
                    type="number"
                    value={ebCharge}
                    onChange={(e) => setEbCharge(e.target.value)}
                    placeholder="0"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>

                <div className="bg-emerald-500/15 border border-emerald-500/40 p-2.5 rounded-lg flex flex-col justify-center">
                  <span className="text-[10px] text-slate-700 dark:text-slate-300 font-medium">Calculated Net Cost:</span>
                  <span className="font-mono text-sm font-black text-emerald-800 dark:text-emerald-300">
                    {formatCurrencyINR(Math.max(0, calcResult.grandTotal - ((Number(nationalSubsidy) || 0) + (Number(stateSubsidy) || 0))))}
                  </span>
                </div>
              </div>
            </div>

            {/* SECTION 3: Page 3 Proposal Product Details (Solar Modules & Inverter Specifications) */}
            <div className="p-4 rounded-xl border border-purple-500/30 bg-purple-500/10 space-y-4">
              <h3 className="text-xs font-bold text-purple-700 dark:text-purple-300 uppercase tracking-wider flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <Sparkles className="h-4 w-4 text-purple-500" />
                  <span>3. Page 3 Equipment Proposal Details (Solar Modules & Inverter)</span>
                </span>
                <span className="text-[10px] text-slate-600 dark:text-slate-400 normal-case font-normal">
                  Rendered directly onto Page 3 Equipment Specification Table
                </span>
              </h3>

              {/* Solar Modules Sub-card */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-solar-500" />
                    <span>Solar Modules (Row 1)</span>
                  </h4>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-medium">Row 1 Specification & Quantity</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Product Name</label>
                    <input
                      type="text"
                      value={moduleName}
                      onChange={(e) => setModuleName(e.target.value)}
                      placeholder="Solar Modules"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Brand</label>
                    <input
                      type="text"
                      value={moduleBrand}
                      onChange={(e) => setModuleBrand(e.target.value)}
                      placeholder="Adani / Waaree / Vikram"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Model / Type</label>
                    <input
                      type="text"
                      value={moduleModel}
                      onChange={(e) => setModuleModel(e.target.value)}
                      placeholder="DCR TOPCon Bifacial"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Wattage</label>
                    <input
                      type="text"
                      value={moduleWattage}
                      onChange={(e) => setModuleWattage(e.target.value)}
                      placeholder="620 Wp"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Quantity (Nos)</label>
                    <input
                      type="number"
                      value={moduleQuantity}
                      onChange={(e) => setModuleQuantity(e.target.value)}
                      placeholder="7"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Technical Specifications Description</label>
                  <input
                    type="text"
                    value={moduleSpecs}
                    onChange={(e) => setModuleSpecs(e.target.value)}
                    placeholder="Adani / Waaree / Vikram - DCR 620 Wp TOPCon Bifacial Panel (Goldi / Adani / as per availability)"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>

              {/* Solar Inverter Sub-card */}
              <div className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-purple-500" />
                    <span>Solar Inverter (Row 2)</span>
                  </h4>
                  <span className="text-[10px] text-slate-500 dark:text-slate-400 font-mono font-medium">Row 2 Specification & Quantity</span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3">
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Product Name</label>
                    <input
                      type="text"
                      value={inverterName}
                      onChange={(e) => setInverterName(e.target.value)}
                      placeholder="Solar Inverter"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Brand</label>
                    <input
                      type="text"
                      value={inverterBrand}
                      onChange={(e) => setInverterBrand(e.target.value)}
                      placeholder="Deye / Luminous"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Model / Type</label>
                    <input
                      type="text"
                      value={inverterModel}
                      onChange={(e) => setInverterModel(e.target.value)}
                      placeholder="On-Grid Inverter"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Capacity</label>
                    <input
                      type="text"
                      value={inverterCapacity}
                      onChange={(e) => setInverterCapacity(e.target.value)}
                      placeholder="5 kW"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Quantity (Nos)</label>
                    <input
                      type="number"
                      value={inverterQuantity}
                      onChange={(e) => setInverterQuantity(e.target.value)}
                      placeholder="1"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono font-bold outline-none focus:ring-1 focus:ring-solar-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Technical Specifications Description</label>
                  <input
                    type="text"
                    value={inverterSpecs}
                    onChange={(e) => setInverterSpecs(e.target.value)}
                    placeholder="Deye / Luminous - 5 kW On-Grid Inverter (Deye / Luminous / as per availability)"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>
            </div>

            {/* SECTION 4: Equipment Line Items & Warehouse Stock Check */}
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <h3 className="text-xs font-bold text-slate-900 dark:text-white uppercase tracking-wider flex items-center gap-1.5">
                    <Boxes className="h-4 w-4 text-solar-500" />
                    <span>4. Proposal Equipment BOM & Warehouse Stock Availability</span>
                  </h3>
                  <span className="px-2 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[10px] font-bold border border-slate-200 dark:border-slate-700">
                    {items.length} Items
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={loadAll41BOMItems}
                    className="px-2.5 py-1 rounded bg-amber-500/20 hover:bg-amber-500/30 text-amber-800 dark:text-amber-300 text-[11px] font-bold border border-amber-500/40 transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
                    title="Load complete 41-item site installation Bill of Materials"
                  >
                    <Layers className="h-3 w-3 text-amber-600 dark:text-amber-400" />
                    <span>Load 41-Item Master BOM</span>
                  </button>

                  <button
                    type="button"
                    onClick={loadAll10TemplatePresets}
                    className="px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-[11px] font-bold border border-slate-300 dark:border-slate-600 transition-colors flex items-center gap-1 cursor-pointer"
                  >
                    <Sparkles className="h-3 w-3 text-amber-500" />
                    <span>Load 10 Proposal Presets</span>
                  </button>

                  <button
                    type="button"
                    onClick={addItemRow}
                    className="px-2.5 py-1 rounded bg-solar-500 text-slate-950 text-[11px] font-bold hover:bg-solar-400 transition-colors flex items-center gap-1 shadow-xs cursor-pointer"
                  >
                    <Plus className="h-3 w-3" />
                    <span>Add Item</span>
                  </button>
                </div>
              </div>

              {/* Stock Check Info Callout */}
              <div className="p-2.5 bg-amber-50/80 dark:bg-slate-800/80 rounded-lg border border-amber-200 dark:border-slate-700 flex items-start gap-2 text-[11px] text-slate-800 dark:text-slate-200">
                <Info className="h-3.5 w-3.5 text-amber-600 dark:text-solar-400 shrink-0 mt-0.5" />
                <span>
                  <strong>Phase 5 Live Inventory Connected:</strong> Every item is checked against physical on-hand minus active reserved stock. Shortages are highlighted below without blocking quotation preparation. Stock is reserved only upon Sales Order acceptance.
                </span>
              </div>

              {/* Table */}
              <div className="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 overflow-hidden shadow-2xs">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-100 dark:bg-slate-800 text-slate-800 dark:text-slate-200 font-bold border-b border-slate-200 dark:border-slate-700">
                    <tr>
                      <th className="py-2.5 px-3">Product Name & Stock Status</th>
                      <th className="py-2.5 px-2 w-20 text-center">HSN</th>
                      <th className="py-2.5 px-2 w-16 text-center">Qty</th>
                      <th className="py-2.5 px-3 w-28 text-right">Unit Price (₹)</th>
                      <th className="py-2.5 px-2 w-16 text-right">GST %</th>
                      <th className="py-2.5 px-3 w-28 text-right">Total (₹)</th>
                      <th className="py-2.5 px-2 w-10 text-center"></th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {items.map((item, index) => {
                      const stockInfo = getStockStatus(item);
                      const calculatedRow = calcResult.items[index];

                      return (
                        <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              required
                              value={item.productName}
                              onChange={(e) => updateItemRow(item.id, { productName: e.target.value })}
                              placeholder="e.g. Solar Modules (620 Wp DCR TOPCon Bifacial)"
                              className="w-full px-2 py-1 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-medium outline-none focus:ring-1 focus:ring-solar-500 mb-1"
                            />
                            
                            {/* Stock Availability Badge */}
                            <div className="flex items-center gap-2">
                              {stockInfo.inInventory ? (
                                stockInfo.isShortage ? (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-500/15 text-rose-700 dark:text-rose-300 border border-rose-500/30 flex items-center gap-1">
                                    <AlertTriangle className="h-3 w-3 text-rose-600 dark:text-rose-400" />
                                    <span>Stock Shortage: Avail {stockInfo.available} (Need {item.quantity})</span>
                                  </span>
                                ) : (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-500/15 text-emerald-800 dark:text-emerald-300 border border-emerald-500/30 flex items-center gap-1">
                                    <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
                                    <span>In Stock: Available {stockInfo.available}</span>
                                  </span>
                                )
                              ) : (
                                <span className="text-[10px] text-slate-600 dark:text-slate-400 font-medium italic">
                                  Standard BOM component
                                </span>
                              )}
                            </div>
                          </td>

                          <td className="py-2 px-2 text-center">
                            <input
                              type="text"
                              value={item.hsnSacCode}
                              onChange={(e) => updateItemRow(item.id, { hsnSacCode: e.target.value })}
                              className="w-full px-1.5 py-1 bg-background border border-input rounded text-foreground font-mono text-center outline-none focus:ring-1 focus:ring-solar-500 text-[11px]"
                            />
                          </td>

                          <td className="py-2 px-2 text-center">
                            <input
                              type="number"
                              min="1"
                              value={item.quantity}
                              onChange={(e) => updateItemRow(item.id, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                              className="w-full px-1.5 py-1 bg-background border border-input rounded text-foreground font-mono text-center font-bold outline-none focus:ring-1 focus:ring-solar-500 text-[11px]"
                            />
                          </td>

                          <td className="py-2 px-3 text-right">
                            <input
                              type="number"
                              min="0"
                              value={item.unitPrice}
                              onChange={(e) => updateItemRow(item.id, { unitPrice: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="w-full px-1.5 py-1 bg-background border border-input rounded text-foreground font-mono text-right outline-none focus:ring-1 focus:ring-solar-500 text-[11px]"
                            />
                          </td>

                          <td className="py-2 px-2 text-right">
                            <input
                              type="number"
                              min="0"
                              max="100"
                              value={item.taxRate}
                              onChange={(e) => updateItemRow(item.id, { taxRate: Math.max(0, parseFloat(e.target.value) || 0) })}
                              className="w-full px-1.5 py-1 bg-background border border-input rounded text-foreground font-mono text-right outline-none focus:ring-1 focus:ring-solar-500 text-[11px]"
                            />
                          </td>

                          <td className="py-2 px-3 text-right font-mono font-bold text-foreground">
                            {formatCurrencyINR(calculatedRow?.total || 0)}
                          </td>

                          <td className="py-2 px-2 text-center">
                            <button
                              type="button"
                              onClick={() => removeItemRow(item.id)}
                              className="p-1 rounded text-muted-foreground hover:text-rose-400 hover:bg-rose-500/10 transition-colors"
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

            {/* Quick Add from 41-Item Master Catalog & Presets */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 p-2.5 rounded-lg bg-secondary/30 border border-border/60">
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-slate-200 flex items-center gap-1">
                  <Boxes className="h-3.5 w-3.5 text-amber-400" />
                  <span>Add from 41-Item BOM Catalog:</span>
                </span>
                
                <select
                  onChange={(e) => {
                    const sl = parseInt(e.target.value);
                    const found = STANDARD_VIDEEP_41_BOM_ITEMS.find(it => it.slNo === sl);
                    if (found) {
                      addSingleBOMItem(found);
                      e.target.value = '';
                    }
                  }}
                  defaultValue=""
                  className="px-2.5 py-1 rounded bg-background border border-input text-foreground text-xs outline-none focus:ring-1 focus:ring-amber-500 font-medium max-w-xs"
                >
                  <option value="" disabled>Select item from 41-item BOM list...</option>
                  {STANDARD_VIDEEP_41_BOM_ITEMS.map((item) => (
                    <option key={item.slNo} value={item.slNo}>
                      #{item.slNo} {item.name} ({item.unit}) - ₹{item.unitPrice}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex flex-wrap items-center gap-1">
                <span className="text-[10px] text-slate-700 dark:text-slate-300 font-bold mr-0.5">Quick Presets:</span>
                {TEMPLATE_10_BOM_PRESETS.slice(0, 4).map((p, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => addPresetItem(p)}
                    className="px-2 py-0.5 rounded bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-[10px] text-slate-800 dark:text-slate-200 hover:text-slate-950 dark:hover:text-white font-medium border border-slate-300 dark:border-slate-600 transition-colors cursor-pointer"
                  >
                    + {p.name.split('(')[0]}
                  </button>
                ))}
              </div>
            </div>

            {/* SECTION 4: Financial Summary & Terms */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-border">
              {/* Terms & Commercials */}
              <div className="space-y-2">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Payment Terms</label>
                    <input
                      type="text"
                      value={paymentTerms}
                      onChange={(e) => setPaymentTerms(e.target.value)}
                      placeholder="20% advance, 70% delivery, 10% net-metering"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:ring-1 focus:ring-solar-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Delivery Terms</label>
                    <input
                      type="text"
                      value={deliveryTerms}
                      onChange={(e) => setDeliveryTerms(e.target.value)}
                      placeholder="21 to 30 working days"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:ring-1 focus:ring-solar-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Warranty Terms</label>
                    <input
                      type="text"
                      value={warrantyTerms}
                      onChange={(e) => setWarrantyTerms(e.target.value)}
                      placeholder="25 Years Modules, 5 Years Inverter"
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:ring-1 focus:ring-solar-500 font-medium"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">Validity (Days)</label>
                    <input
                      type="number"
                      min="1"
                      value={validityDays}
                      onChange={(e) => setValidityDays(parseInt(e.target.value) || 15)}
                      className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 font-mono text-[11px] outline-none focus:ring-1 focus:ring-solar-500 font-bold"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Terms & Conditions (Page 4 Clauses)
                  </label>
                  <textarea
                    rows={3}
                    value={termsAndConditions}
                    onChange={(e) => setTermsAndConditions(e.target.value)}
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:ring-1 focus:ring-solar-500 font-sans leading-relaxed"
                  />
                </div>
                <div>
                  <label className="block text-slate-800 dark:text-slate-200 font-semibold text-[11px] mb-1">
                    Notes & Remarks
                  </label>
                  <input
                    type="text"
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder="Special remarks or site survey caveats"
                    className="w-full px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded text-slate-900 dark:text-slate-100 text-[11px] outline-none focus:ring-1 focus:ring-solar-500"
                  />
                </div>
              </div>

              {/* Calculations Card */}
              <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900/60 shadow-2xs space-y-2">
                <div className="flex items-center justify-between pb-2 border-b border-slate-200 dark:border-slate-700">
                  <span className="font-bold text-slate-900 dark:text-white flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                    Verified Cost Summary
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded bg-emerald-500/10 text-emerald-800 dark:text-emerald-300 border border-emerald-500/20 font-mono font-bold">
                    Math Verified
                  </span>
                </div>

                <div className="space-y-1.5 text-xs">
                  <div className="flex justify-between items-center text-slate-700 dark:text-slate-300 font-medium">
                    <span>Taxable Subtotal:</span>
                    <span className="font-mono text-slate-900 dark:text-white font-bold">
                      {formatCurrencyINR(calcResult.taxableAmount)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-slate-700 dark:text-slate-300 font-medium">
                    <span>Composite GST:</span>
                    <span className="font-mono text-slate-900 dark:text-white font-bold">
                      {formatCurrencyINR(calcResult.totalTax)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-sm font-bold text-slate-900 dark:text-white pt-1.5 border-t border-slate-200 dark:border-slate-700">
                    <span>Total Project Cost (Incl GST):</span>
                    <span className="font-mono font-black text-amber-700 dark:text-solar-400">
                      {formatCurrencyINR(calcResult.grandTotal)}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-xs text-emerald-700 dark:text-emerald-400 font-bold pt-1">
                    <span>Total Subsidy (National + State):</span>
                    <span className="font-mono font-bold">
                      -{formatCurrencyINR((Number(nationalSubsidy) || 0) + (Number(stateSubsidy) || 0))}
                    </span>
                  </div>

                  <div className="flex justify-between items-center text-sm font-black text-emerald-800 dark:text-emerald-300 pt-1 border-t border-emerald-500/30">
                    <span>Final Net Customer Cost:</span>
                    <span className="font-mono">
                      {formatCurrencyINR(Math.max(0, calcResult.grandTotal - ((Number(nationalSubsidy) || 0) + (Number(stateSubsidy) || 0))))}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer Actions */}
          <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleOpenLivePreview}
              className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-amber-700 font-bold text-xs flex items-center gap-1.5 border border-slate-200 shadow-2xs transition-colors cursor-pointer"
            >
              <Eye className="h-3.5 w-3.5" />
              <span>Preview 5-Page Quotation</span>
            </button>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onClose}
                className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
              >
                Cancel
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('DRAFT')}
                className="px-3.5 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-slate-800 font-bold text-xs border border-slate-200 shadow-2xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                {saving ? 'Saving Draft...' : 'Save as Draft'}
              </button>

              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('PENDING_ADMIN_APPROVAL')}
                className="px-4 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-xs transition-all flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                <span>{saving ? 'Submitting...' : 'Submit to Admin for Approval'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Live 5-Page Preview Modal */}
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
