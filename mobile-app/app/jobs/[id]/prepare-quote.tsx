import React, { useEffect, useState, useCallback, useRef } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  Alert,
  Modal,
  TouchableOpacity,
  ActivityIndicator,
  Platform,
  StatusBar,
  KeyboardAvoidingView
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, useGlobalSearchParams, router } from 'expo-router';
import { AlertTriangle, Eye, CheckCircle, Calculator, Zap, Building2, MapPin, RefreshCw } from 'lucide-react-native';
import { doc, getDoc, collection, getDocs, query, where } from 'firebase/firestore';
import { db } from '../../../src/config/firebase';
import { DEFAULT_ORGANIZATION_ID } from '../../../src/config/constants';
import { Lead, Product, Quotation, Page3ProductDetails } from '../../../src/types';
import { quotationService, CalculationInputItem, QuotationCalculationResult, SubmitQuotationOptions } from '../../../src/services/quotationService';
import { DEFAULT_COMPANY_INFO, DEFAULT_COMPANY_LOCATIONS } from '../../../src/config/companyConfig';
import { approvalService } from '../../../src/services/approvalService';
import { inventoryService } from '../../../src/services/inventoryService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { BOMSummaryCard } from '../../../src/components/quotation/BOMSummaryCard';
import { QuotationFivePageViewer } from '../../../src/components/quotation/QuotationFivePageViewer';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { TextInput } from '../../../src/components/common/TextInput';
import { colors } from '../../../src/config/theme';

export default function PrepareQuotationScreen() {
  const localParams = useLocalSearchParams<{ id?: string | string[]; quoteId?: string | string[] }>();
  const globalParams = useGlobalSearchParams<{ id?: string | string[]; quoteId?: string | string[] }>();

  const rawId = localParams.id || globalParams.id;
  const leadId = Array.isArray(rawId) ? rawId[0] : (rawId ? String(rawId).trim() : '');

  const rawQuoteId = localParams.quoteId || globalParams.quoteId;
  const effectiveQuoteId = Array.isArray(rawQuoteId) ? rawQuoteId[0] : (rawQuoteId ? String(rawQuoteId).trim() : '');

  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const [lead, setLead] = useState<Lead | null>(null);
  const [existingQuote, setExistingQuote] = useState<Quotation | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [previewVisible, setPreviewVisible] = useState(false);
  const isSubmittingRef = useRef(false);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  const isAdmin = profile?.role === 'ADMIN' || profile?.role === 'MANAGER';

  // BOM Configuration State
  const [capacityKw, setCapacityKw] = useState('5');
  const [panelBrand, setPanelBrand] = useState('Waaree 540W Mono PERC');
  const [inverterBrand, setInverterBrand] = useState('Growatt 5kW On-Grid Inverter');
  const [panelWattage, setPanelWattage] = useState('540');
  const [panelCount, setPanelCount] = useState('10');
  const [panelRate, setPanelRate] = useState('18000');
  const [inverterRate, setInverterRate] = useState('65000');
  const [structureRate, setStructureRate] = useState('45000');
  const [bosRate, setBosRate] = useState('35000');
  const [discountPercent, setDiscountPercent] = useState('0');
  const [revisionNotes, setRevisionNotes] = useState('');

  // Location & Company Profile State
  const [quotationLocation, setQuotationLocation] = useState('COIMBATORE');
  const [companyName, setCompanyName] = useState('VIDEEP SOLAR SYSTEMS');
  const [companyAddress, setCompanyAddress] = useState('SARAVANAMPATTI, COIMBATORE, TAMIL NADU');
  const [companyGstin, setCompanyGstin] = useState('33AWHPJ4746N1Z6');
  const [companyPan, setCompanyPan] = useState('AWHPJ4746N');
  const [contactPerson, setContactPerson] = useState('BALRAVI');
  const [contactDesignation, setContactDesignation] = useState('Operations Head');
  const [contactPhone, setContactPhone] = useState('99244010555');
  const [secondaryPhone, setSecondaryPhone] = useState('7010024251');
  const [contactEmail, setContactEmail] = useState('BALRAVI.OPERATIONS@VIDEEPSOLAR.COM');
  const [approvedBy, setApprovedBy] = useState('BALRAVI');
  const [managingDirector, setManagingDirector] = useState('K JEYANTHI');
  const [managingDirectorPhone, setManagingDirectorPhone] = useState('7010128898');
  const [locationWarning, setLocationWarning] = useState<string | null>(null);

  // Bank Details State (SARAVANAMPATTI, COIMBATORE branch preserved independently)
  const [bankAccountName, setBankAccountName] = useState('VIDEEP SOLAR SYSTEMS');
  const [bankAccountNumber, setBankAccountNumber] = useState('1748010000000750');
  const [bankName, setBankName] = useState('KARUR VYSYA BANK');
  const [bankIfscCode, setBankIfscCode] = useState('KVBL0001748');
  const [bankBranch, setBankBranch] = useState('SARAVANAMPATTI, COIMBATORE');

  // Commercial Terms State
  const [paymentTerms, setPaymentTerms] = useState('20% Advance, 70% Prior to Material Dispatch, 10% Post Net-Metering');
  const [deliveryTerms, setDeliveryTerms] = useState('Within 2-3 weeks from receipt of advance and site clearance');
  const [warrantyTerms, setWarrantyTerms] = useState('25-Year Linear Power Warranty on Modules, 5-Year Replacement Warranty on Inverter');
  const [validityDays, setValidityDays] = useState('15');

  const handleSelectLocation = (locName: string) => {
    setQuotationLocation(locName);
    const matched = DEFAULT_COMPANY_LOCATIONS.find(
      l => l.name.toLowerCase() === locName.toLowerCase() || l.label.toLowerCase() === locName.toLowerCase()
    );
    if (matched) {
      setLocationWarning(null);
      setCompanyAddress(matched.address);
      if (matched.phone) setContactPhone(matched.phone);
      if (matched.secondaryPhone !== undefined) setSecondaryPhone(matched.secondaryPhone || '');
      if (matched.email) setContactEmail(matched.email);
      if (matched.contactPerson) setContactPerson(matched.contactPerson);
      if (matched.designation) setContactDesignation(matched.designation);
      if (matched.gstin) setCompanyGstin(matched.gstin);
      if (matched.approvedBy) setApprovedBy(matched.approvedBy);
      if (matched.managingDirector) setManagingDirector(matched.managingDirector);
      if (matched.managingDirectorPhone) setManagingDirectorPhone(matched.managingDirectorPhone);
    } else {
      setLocationWarning(`Configuration Warning: Location "${locName}" has no pre-configured company profile. Using default corporate address.`);
      setCompanyAddress(`VIDEEP SOLAR SYSTEMS, ${locName.toUpperCase()}, TAMIL NADU`);
    }
  };

  // Page 3 Product Details State (Solar Modules & Inverter)
  const [moduleBrand, setModuleBrand] = useState('Adani / Waaree / Vikram');
  const [moduleModel, setModuleModel] = useState('DCR TOPCon Bifacial');
  const [moduleWattage, setModuleWattage] = useState('620 Wp');
  const [inverterModel, setInverterModel] = useState('On-Grid Inverter');
  const [inverterCapacity, setInverterCapacity] = useState('5 kW');

  // Page 3 Table 10-Row Quantities State (Editable from outside before preview)
  const [qtyModules, setQtyModules] = useState(`${panelCount} Nos`);
  const [qtyInverter, setQtyInverter] = useState('1 Nos');
  const [qtyAcdb, setQtyAcdb] = useState('1 No');
  const [qtyDcdb, setQtyDcdb] = useState('1 No');
  const [qtyLa, setQtyLa] = useState('1 No');
  const [qtyCables, setQtyCables] = useState('As Req');
  const [qtyStructure, setQtyStructure] = useState(`${capacityKw} kW`);
  const [qtyMc4, setQtyMc4] = useState('As Req');
  const [qtyAccessories, setQtyAccessories] = useState('As Req');
  const [qtyEarthing, setQtyEarthing] = useState('3 Nos');

  useEffect(() => {
    setQtyModules(`${panelCount} Nos`);
  }, [panelCount]);

  useEffect(() => {
    setQtyStructure(`${capacityKw} kW`);
  }, [capacityKw]);

  const compilePage3ProductDetails = (): Page3ProductDetails => ({
    solarModules: {
      productName: 'Solar Modules',
      brand: moduleBrand.trim() || 'Adani / Waaree / Vikram',
      model: moduleModel.trim() || 'DCR TOPCon Bifacial',
      wattage: moduleWattage.trim() || `${panelWattage}W`,
      quantity: parseInt(panelCount) || 10,
      specifications: `${moduleBrand} - ${moduleModel} ${moduleWattage}`,
    },
    solarInverter: {
      productName: 'Solar Inverter',
      brand: inverterBrand.trim() || 'Deye / Luminous',
      model: inverterModel.trim() || 'On-Grid Inverter',
      capacity: inverterCapacity.trim() || `${capacityKw} kW`,
      quantity: 1,
      specifications: `${inverterBrand} - ${inverterCapacity} ${inverterModel}`,
    },
    quantities: {
      solarModules: qtyModules.trim() || `${panelCount} Nos`,
      solarInverter: qtyInverter.trim() || '1 Nos',
      acdb: qtyAcdb.trim() || '1 No',
      dcdb: qtyDcdb.trim() || '1 No',
      lightningArrester: qtyLa.trim() || '1 No',
      cables: qtyCables.trim() || 'As Req',
      mountingStructure: qtyStructure.trim() || `${capacityKw} kW`,
      mc4Connectors: qtyMc4.trim() || 'As Req',
      accessories: qtyAccessories.trim() || 'As Req',
      earthing: qtyEarthing.trim() || '3 Nos',
    },
  });

  const [calculation, setCalculation] = useState<QuotationCalculationResult | null>(null);

  const loadLeadAndQuoteData = useCallback(async () => {
    if (!leadId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    let isMounted = true;

    // Timeout safety: if Firestore doesn't resolve within 4 seconds, don't leave user hanging
    const timeoutId = setTimeout(() => {
      if (isMounted) {
        setLoading(false);
      }
    }, 4000);

    try {
      let leadData: Lead | null = null;

      // 1. Try fetching by doc ID
      try {
        const leadSnap = await getDoc(doc(db, 'leads', leadId));
        if (leadSnap.exists()) {
          leadData = { id: leadSnap.id, ...leadSnap.data() } as Lead;
        }
      } catch (err) {
        console.warn('Doc fetch error for leadId:', leadId, err);
      }

      // 2. Fallback: Query by leadNumber if not found by doc ID
      if (!leadData) {
        try {
          const q = query(collection(db, 'leads'), where('leadNumber', '==', leadId));
          const qSnap = await getDocs(q);
          if (!qSnap.empty) {
            const found = qSnap.docs[0];
            leadData = { id: found.id, ...found.data() } as Lead;
          }
        } catch (err) {
          console.warn('Query by leadNumber error:', err);
        }
      }

      // 3. Fetch existing quote if quoteId exists OR if lead already has a linked quotation
      let quoteData: Quotation | null = null;
      const targetQuoteId = effectiveQuoteId || leadData?.quotationId;
      if (targetQuoteId) {
        try {
          const qSnap = await getDoc(doc(db, 'quotations', targetQuoteId));
          if (qSnap.exists()) {
            quoteData = { id: qSnap.id, ...qSnap.data() } as Quotation;
          }
        } catch (err) {
          console.warn('Doc fetch error for quotation:', targetQuoteId, err);
        }
      }

      // 4. Fallback: Query by leadId to prevent duplicate quotation records
      if (!quoteData && leadData?.id) {
        try {
          const qQuotes = query(
            collection(db, 'quotations'),
            where('leadId', '==', leadData.id)
          );
          const qSnap = await getDocs(qQuotes);
          if (!qSnap.empty) {
            const sorted = qSnap.docs
              .map(d => ({ id: d.id, ...d.data() } as Quotation))
              .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
            quoteData = sorted[0];
          }
        } catch (err) {
          console.warn('Query quotation by leadId error:', err);
        }
      }

      if (!isMounted) return;

      if (leadData) {
        setLead(leadData);
        if (leadData.siteSurveyChecklist?.proposedPlantCapacity) {
          const cap = parseFloat(leadData.siteSurveyChecklist.proposedPlantCapacity) || 5;
          setCapacityKw(String(cap));
          setPanelCount(String(Math.ceil((cap * 1000) / 540)));
        } else if (leadData.salesOrderForm?.solarPlantCapacity) {
          const cap = parseFloat(leadData.salesOrderForm.solarPlantCapacity) || 5;
          setCapacityKw(String(cap));
          setPanelCount(String(Math.ceil((cap * 1000) / 540)));
        }
      }

      if (quoteData) {
        setExistingQuote(quoteData);
        if (quoteData.proposedCapacityKw) setCapacityKw(String(quoteData.proposedCapacityKw));
        if (quoteData.discount) setDiscountPercent(String(quoteData.discount));
        if (quoteData.page3ProductDetails?.solarModules) {
          const m = quoteData.page3ProductDetails.solarModules;
          if (m.brand) setModuleBrand(m.brand);
          if (m.model) setModuleModel(m.model);
          if (m.wattage) setModuleWattage(m.wattage);
        }
        if (quoteData.page3ProductDetails?.solarInverter) {
          const inv = quoteData.page3ProductDetails.solarInverter;
          if (inv.brand) setInverterBrand(inv.brand);
          if (inv.model) setInverterModel(inv.model);
          if (inv.capacity) setInverterCapacity(inv.capacity);
        }
        if (quoteData.page3ProductDetails?.quantities) {
          const q = quoteData.page3ProductDetails.quantities;
          if (q.solarModules) setQtyModules(q.solarModules);
          if (q.solarInverter) setQtyInverter(q.solarInverter);
          if (q.acdb) setQtyAcdb(q.acdb);
          if (q.dcdb) setQtyDcdb(q.dcdb);
          if (q.lightningArrester) setQtyLa(q.lightningArrester);
          if (q.cables) setQtyCables(q.cables);
          if (q.mountingStructure) setQtyStructure(q.mountingStructure);
          if (q.mc4Connectors) setQtyMc4(q.mc4Connectors);
          if (q.accessories) setQtyAccessories(q.accessories);
          if (q.earthing) setQtyEarthing(q.earthing);
        }
        if (quoteData.quotationLocation) setQuotationLocation(quoteData.quotationLocation);
        if (quoteData.companyName) setCompanyName(quoteData.companyName);
        if (quoteData.companyAddress) setCompanyAddress(quoteData.companyAddress);
        if (quoteData.companyGstin) setCompanyGstin(quoteData.companyGstin);
        if (quoteData.companyPan) setCompanyPan(quoteData.companyPan);
        if (quoteData.contactPerson) setContactPerson(quoteData.contactPerson);
        if (quoteData.contactDesignation) setContactDesignation(quoteData.contactDesignation);
        if (quoteData.contactPhone) setContactPhone(quoteData.contactPhone);
        if (quoteData.secondaryPhone !== undefined) setSecondaryPhone(quoteData.secondaryPhone);
        if (quoteData.contactEmail) setContactEmail(quoteData.contactEmail);
        if (quoteData.approvedBy) setApprovedBy(quoteData.approvedBy);
        if (quoteData.managingDirector) setManagingDirector(quoteData.managingDirector);
        if (quoteData.managingDirectorPhone) setManagingDirectorPhone(quoteData.managingDirectorPhone);
        if (quoteData.bankAccountName) setBankAccountName(quoteData.bankAccountName);
        if (quoteData.bankAccountNumber) setBankAccountNumber(quoteData.bankAccountNumber);
        if (quoteData.bankName) setBankName(quoteData.bankName);
        if (quoteData.bankIfscCode) setBankIfscCode(quoteData.bankIfscCode);
        if (quoteData.bankBranch) setBankBranch(quoteData.bankBranch);
        if (quoteData.paymentTerms) setPaymentTerms(quoteData.paymentTerms);
        if (quoteData.deliveryTerms) setDeliveryTerms(quoteData.deliveryTerms);
        if (quoteData.warrantyTerms) setWarrantyTerms(quoteData.warrantyTerms);
        if (quoteData.validityDays) setValidityDays(String(quoteData.validityDays));
      }
    } catch (err) {
      console.error('Error in loadLeadAndQuoteData:', err);
    } finally {
      clearTimeout(timeoutId);
      if (isMounted) {
        setLoading(false);
      }
    }
  }, [leadId, effectiveQuoteId]);

  useEffect(() => {
    loadLeadAndQuoteData();
  }, [loadLeadAndQuoteData]);

  useEffect(() => {
    const qty = parseInt(panelCount) || 10;
    const pRate = parseFloat(panelRate) || 18000;
    const invRate = parseFloat(inverterRate) || 65000;
    const structRate = parseFloat(structureRate) || 45000;
    const bRate = parseFloat(bosRate) || 35000;
    const disc = parseFloat(discountPercent) || 0;
    const cap = parseFloat(capacityKw) || 5;

    const items: CalculationInputItem[] = [
      {
        productName: panelBrand.trim() || `Waaree ${panelWattage}W Mono PERC Solar Panels`,
        description: `${panelBrand.trim() || 'Waaree / Adani'} - Tier-1 High Efficiency PV Modules`,
        quantity: qty,
        unitPrice: pRate,
        discount: disc,
        taxRate: 13.8, // 13.8% Composite Solar Supply
      },
      {
        productName: inverterBrand.trim() || `Growatt ${capacityKw}kW 3-Phase Inverter`,
        description: `${inverterBrand.trim() || 'Growatt / Deye'} - String Inverter with Dual MPPT`,
        quantity: 1,
        unitPrice: invRate,
        discount: disc,
        taxRate: 13.8,
      },
      {
        productName: 'HDGI Elevated Rooftop Mounting Structure',
        description: 'Hot Dip Galvanized 80-micron structure with SS304 fasteners',
        quantity: 1,
        unitPrice: structRate,
        discount: disc,
        taxRate: 13.8,
      },
      {
        productName: 'Balance of System (BOS) & Erection Kit',
        description: 'ACDB, DCDB, DC solar cables, copper earthing rods, LA spike',
        quantity: 1,
        unitPrice: bRate,
        discount: disc,
        taxRate: 13.8,
      },
    ];

    const result = quotationService.calculateQuotation(items, cap);
    setCalculation(result);
  }, [capacityKw, panelBrand, inverterBrand, panelWattage, panelCount, panelRate, inverterRate, structureRate, bosRate, discountPercent]);

  const handleSubmit = async (saveAsDraft = false) => {
    if (!lead || !calculation || submitting || isSubmittingRef.current) return;
    if (profile?.role === 'TECHNICAL') {
      Alert.alert('Access Denied', 'Technical Engineers perform Site Surveys only and cannot prepare quotations.');
      return;
    }

    isSubmittingRef.current = true;
    setSubmitting(true);
    try {
      // 1. Check live inventory availability
      const invCheck = await quotationService.checkInventoryAvailability(
        calculation.items.map(it => ({ productId: it.productId, quantity: it.quantity })),
        lead.organizationId
      );

      if (!invCheck.allAvailable && !saveAsDraft) {
        Alert.alert('Stock Notice', `Inventory warning: ${invCheck.shortages.join('; ')}. Proceeding with quotation submission for approval.`);
      }

      // 2. Submit or update quotation
      let quote: Quotation;
      const p3Details = compilePage3ProductDetails();
      const quoteOptions: SubmitQuotationOptions = {
        saveAsDraft,
        page3ProductDetails: p3Details,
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
        paymentTerms,
        deliveryTerms,
        warrantyTerms,
        validityDays: parseInt(validityDays) || 15,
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
      };

      if (existingQuote) {
        quote = await quotationService.updateQuotationWithNewVersion(
          existingQuote,
          calculation,
          {
            uid: user?.uid || 'sales',
            name: profile?.name || 'Sales Executive',
            role: profile?.role,
          },
          revisionNotes.trim() || 'Sales quotation revision after admin review',
          quoteOptions
        );
      } else {
        quote = await quotationService.submitQuotationForApproval(
          lead,
          calculation,
          {
            uid: user?.uid || 'sales',
            name: profile?.name || 'Sales Executive',
            role: profile?.role,
          },
          quoteOptions
        );
      }

      Alert.alert(
        saveAsDraft
          ? 'Quotation Draft Saved'
          : existingQuote
          ? 'Revised Quotation Submitted!'
          : 'Quotation Submitted!',
        saveAsDraft
          ? `Quotation ${quote.quotationNumber} saved as DRAFT.`
          : `Quotation ${quote.quotationNumber} (v${quote.version || 1}) has been queued for Administrator approval.`,
        [
          {
            text: 'OK',
            onPress: () =>
              router.replace(
                (isAdmin
                  ? '/(admin)/(tabs)/quotations'
                  : '/(sales)/(tabs)/quotations') as any
              ),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit quotation.');
    } finally {
      setSubmitting(false);
      setTimeout(() => {
        isSubmittingRef.current = false;
      }, 3000);
    }
  };

  const handleAdminDirectApprove = async () => {
    if (!lead || !calculation) return;

    setSubmitting(true);
    try {
      let quote: Quotation;
      const p3Details = compilePage3ProductDetails();
      const quoteOptions: SubmitQuotationOptions = {
        saveAsDraft: false,
        page3ProductDetails: p3Details,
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
        paymentTerms,
        deliveryTerms,
        warrantyTerms,
        validityDays: parseInt(validityDays) || 15,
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
      };

      if (existingQuote) {
        quote = await quotationService.updateQuotationWithNewVersion(
          existingQuote,
          calculation,
          { uid: user?.uid || 'admin', name: profile?.name || 'Administrator' },
          revisionNotes.trim() || 'Admin pricing update',
          quoteOptions
        );
      } else {
        quote = await quotationService.submitQuotationForApproval(
          lead,
          calculation,
          { uid: user?.uid || 'admin', name: profile?.name || 'Administrator' },
          quoteOptions
        );
      }

      await approvalService.approveQuotation(
        quote.id,
        {
          uid: user?.uid || 'admin',
          name: profile?.name || 'Administrator',
          role: profile?.role || 'ADMIN',
        },
        lead.organizationId
      );

      Alert.alert(
        'Quotation Approved & Certified!',
        `Quotation ${quote.quotationNumber} has been approved and certified. Official 5-page proposal is ready for client dispatch.`,
        [
          {
            text: 'View 5-Page Proposal',
            onPress: () => router.replace(`/quotations/${quote.id}` as any),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Approval Error', err.message || 'Failed to approve quotation.');
    } finally {
      setSubmitting(false);
      setTimeout(() => {
        isSubmittingRef.current = false;
      }, 3000);
    }
  };

  const getDraftQuote = (): Quotation | null => {
    if (!lead || !calculation) return null;
    const plantCap = parseFloat(capacityKw) || 5;
    return {
      id: existingQuote?.id || 'draft_preview_id',
      organizationId: lead.organizationId,
      quotationNumber: existingQuote?.quotationNumber || 'QT-DRAFT',
      version: existingQuote ? (existingQuote.version || 1) + 1 : 1,
      quotationVersion: existingQuote ? (existingQuote.version || 1) + 1 : 1,
      leadId: lead.id,
      leadNumber: lead.leadNumber,
      customerId: lead.customerId || `cust_${lead.id}`,
      customerName: lead.salesOrderForm?.customerName || lead.contactPerson || 'Customer',
      customerPhone: lead.salesOrderForm?.customerContactNumber || lead.phone,
      customerEmail: lead.email,
      customerAddress: lead.salesOrderForm?.billingAddress || lead.address,
      billingAddress: lead.salesOrderForm?.billingAddress || lead.address,
      installationAddress: lead.salesOrderForm?.billingAddress || lead.address,
      town: lead.city || lead.district || 'Coimbatore, Tamil Nadu',
      consumerNumber: lead.siteSurveyChecklist?.consumerNo || lead.salesOrderForm?.tnebConsumerNumber || '095780101519',
      plantSize: `${plantCap} kW`,
      structureType: lead.siteSurveyChecklist?.structureType || 'GI Mounting Structure',
      solarType: 'On-Grid Subsidy Solar Power Plant',
      phase: lead.salesOrderForm?.ebSanctionedLoadAndPhase || (lead.siteSurveyChecklist?.existingEbPhase ? `${lead.siteSurveyChecklist.existingEbPhase} Phase` : '3 Phase, 10 KW'),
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
      paymentTerms,
      deliveryTerms,
      warrantyTerms,
      validityDays: parseInt(validityDays) || 15,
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
      status: existingQuote ? 'CHANGES_REQUESTED' : 'DRAFT',
      adminApprovalStatus: 'PENDING',
      items: calculation.items,
      subtotal: calculation.subtotal,
      discount: calculation.totalDiscount,
      totalDiscount: calculation.totalDiscount,
      taxableAmount: calculation.taxableAmount,
      tax: calculation.totalTax,
      totalTax: calculation.totalTax,
      grandTotal: calculation.grandTotal,
      ebCharge: 0,
      validUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
      proposedCapacityKw: plantCap,
      subsidyAmountEstimated: calculation.subsidyAmountEstimated,
      nationalSubsidy: calculation.subsidyAmountEstimated,
      stateSubsidy: 0,
      netCost: calculation.customerNetPayable,
      customerNetPayable: calculation.customerNetPayable,
      page3ProductDetails: compilePage3ProductDetails(),
      createdAt: existingQuote?.createdAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      createdBy: user?.uid || 'tech',
      createdByName: profile?.name || 'Technician',
    };
  };

  if (loading) {
    return (
      <View style={styles.screenWrapper}>
        <View style={[styles.topBarWrapper, { paddingTop: topSafeInset }]}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backBtnText}>← Back</Text>
            </TouchableOpacity>
            <View style={styles.topBarTitleGroup}>
              <Text style={styles.topBarTitle}>Prepare Solar Quotation</Text>
              <Text style={styles.topBarSubtitle}>Connecting to CPQ Engine...</Text>
            </View>
          </View>
        </View>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color={colors.brand.amber600} />
          <Text style={styles.loadingText}>Initializing Solar CPQ Engine...</Text>
          <Text style={styles.loadingSubtext}>Loading customer parameters & site telemetry...</Text>
        </View>
      </View>
    );
  }

  if (profile?.role === 'TECHNICAL') {
    return (
      <View style={styles.centerContainer}>
        <AlertTriangle size={36} color={colors.status.rose} />
        <Text style={styles.leadNotFoundSubtitle}>
          Access Restricted: Technical Engineers execute Site Surveys only and cannot prepare or revise quotations.
        </Text>
        <Button title="Return to Job Details" variant="outline" size="md" onPress={() => router.back()} style={{ marginTop: 14 }} />
      </View>
    );
  }

  if (!lead) {
    return (
      <View style={styles.screenWrapper}>
        <View style={[styles.topBarWrapper, { paddingTop: topSafeInset }]}>
          <View style={styles.topBar}>
            <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
              <Text style={styles.backBtnText}>← Back to Jobs</Text>
            </TouchableOpacity>
            <View style={styles.topBarTitleGroup}>
              <Text style={styles.topBarTitle}>Prepare Solar Quotation</Text>
              <Text style={styles.topBarSubtitle}>Lead #{leadId || 'N/A'}</Text>
            </View>
          </View>
        </View>
        <View style={styles.centerContainer}>
          <AlertTriangle size={44} color={colors.status.amberDark} style={{ marginBottom: 12 }} />
          <Text style={styles.leadNotFoundTitle}>Customer Lead Not Found</Text>
          <Text style={styles.leadNotFoundSubtitle}>
            Unable to find record for lead #{leadId || 'N/A'}. You can return to your assignments or load customer data to continue.
          </Text>
          <View style={styles.notFoundBtnRow}>
            <Button
              title="← Return to Jobs"
              variant="outline"
              size="md"
              onPress={() => router.back()}
              style={{ flex: 1 }}
            />
            <Button
              title="Load Demo Customer"
              variant="primary"
              size="md"
              onPress={() => {
                setLead({
                  id: leadId || 'DEMO-LEAD-001',
                  organizationId: profile?.organizationId || DEFAULT_ORGANIZATION_ID,
                  leadNumber: leadId || 'LEAD-2026-001',
                  contactPerson: 'S. Shanmugam',
                  name: 'S. Shanmugam',
                  phone: '+91 94433 12345',
                  address: '142, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu',
                  salesOrderForm: {
                    customerName: 'S. Shanmugam',
                    customerContactNumber: '+91 94433 12345',
                    billingAddress: '142, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu',
                    solarPlantCapacity: '5 kW',
                    ebSanctionedLoadAndPhase: '3 Phase, 5 kW',
                    tariffCode: 'LA1A / Domestic',
                    tnebConsumerNumber: '095780101519',
                  } as any,
                  siteSurveyChecklist: {
                    proposedPlantCapacity: '5 kW',
                    typeOfRoof: 'RCC Concrete Flat',
                    shadowFreeAreaTotalSqFt: '520',
                    existingEbPhase: '3',
                    sanctionedLoad: '5 kW',
                    consumerNo: '095780101519',
                    structureType: 'Hot-Dip Galvanized (HDGI)',
                  } as any,
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                  createdBy: user?.uid || 'tech',
                } as any);
              }}
              style={{ flex: 1.4 }}
            />
          </View>
        </View>
      </View>
    );
  }

  const customerName = lead.salesOrderForm?.customerName || lead.contactPerson || lead.name || 'Customer';
  const customerPhone = lead.salesOrderForm?.customerContactNumber || lead.phone || '-';
  const customerAddress = lead.salesOrderForm?.billingAddress || lead.address || 'Tamil Nadu';
  const consumerNumber = lead.siteSurveyChecklist?.consumerNo || lead.salesOrderForm?.tnebConsumerNumber || '-';
  const sanctionedLoad = lead.siteSurveyChecklist?.sanctionedLoad || lead.salesOrderForm?.ebSanctionedLoadAndPhase || '-';
  const existingPhase = lead.siteSurveyChecklist?.existingEbPhase ? `${lead.siteSurveyChecklist.existingEbPhase} Phase` : '-';
  const roofType = lead.siteSurveyChecklist?.typeOfRoof || lead.salesOrderForm?.structureRoofTop || 'RCC Concrete Flat';
  const shadowArea = lead.siteSurveyChecklist?.shadowFreeAreaTotalSqFt || '-';

  return (
    <View style={styles.screenWrapper}>
      {/* Top Safe Area Header Bar */}
      <View style={[styles.topBarWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Back to Job</Text>
          </TouchableOpacity>
          <View style={styles.topBarTitleGroup}>
            <Text style={styles.topBarTitle} numberOfLines={1}>
              {existingQuote ? `Revise Quotation (v${(existingQuote.version || 1) + 1})` : 'Prepare Solar Quotation'}
            </Text>
            <Text style={styles.topBarSubtitle} numberOfLines={1}>
              Lead #{lead.leadNumber || lead.id} • {customerName}
            </Text>
          </View>
        </View>
      </View>

      {/* Form Area with Android & iOS Keyboard Awareness */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView 
          style={styles.container} 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={true}
        >
        {existingQuote && (
          <View style={{ backgroundColor: '#FEF3C7', padding: 12, borderRadius: 10, marginBottom: 12, borderWidth: 1, borderColor: '#FCD34D' }}>
            <Text style={{ fontSize: 13, fontWeight: '700', color: '#92400E' }}>
              ⚠️ Revising Quotation (v{(existingQuote.version || 1) + 1})
            </Text>
            <Text style={{ fontSize: 12, color: '#B45309', marginTop: 2 }}>
              Any modifications to pricing, capacity, or BOM items will require Administrator approval before this revision can be accepted or converted to a Sales Order.
            </Text>
          </View>
        )}

        {/* Customer & Site Telemetry Context Card */}
        <Card>
          <View style={styles.leadHeaderRow}>
            <View style={{ flex: 1 }}>
              <Text style={styles.leadTitle}>{customerName}</Text>
              <Text style={styles.leadSubtitle}>
                Lead #{lead.leadNumber} • {customerPhone}
              </Text>
            </View>
            <View style={styles.capacityBadge}>
              <Zap size={14} color="#D97706" style={{ marginRight: 4 }} />
              <Text style={styles.capacityBadgeText}>{capacityKw} kWp System</Text>
            </View>
          </View>

          <View style={styles.specDivider} />

          {/* Quick Technical Context Strip */}
          <View style={styles.specGrid}>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>TNEB Consumer #:</Text>
              <Text style={styles.specValue}>{consumerNumber}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>Sanctioned Load:</Text>
              <Text style={styles.specValue}>{sanctionedLoad} ({existingPhase})</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>Roof Structure:</Text>
              <Text style={styles.specValue}>{roofType}</Text>
            </View>
            <View style={styles.specItem}>
              <Text style={styles.specLabel}>Shadow-Free Area:</Text>
              <Text style={styles.specValue}>{shadowArea} Sq Ft</Text>
            </View>
          </View>
        </Card>

        {/* Admin Revision Feedback Banner */}
        {existingQuote && (existingQuote.approvalRemarks || existingQuote.rejectionReason) && (
          <View style={styles.revisionAlertCard}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <AlertTriangle size={16} color={colors.status.rose} style={{ marginRight: 6 }} />
              <Text style={styles.revisionAlertTitle}>Administrator Feedback & Changes Requested:</Text>
            </View>
            <Text style={styles.revisionAlertBody}>
              "{existingQuote.approvalRemarks || existingQuote.rejectionReason}"
            </Text>
            {existingQuote.rejectedByName && (
              <Text style={styles.revisionAlertAuthor}>
                Reviewed by: {existingQuote.rejectedByName} • {existingQuote.rejectedAt ? new Date(existingQuote.rejectedAt).toLocaleDateString() : ''}
              </Text>
            )}
          </View>
        )}

        {/* Quotation Location & Company Profile Card */}
        <Card>
          <Text style={[styles.sectionHeader, { color: '#263238', fontWeight: '800' }]}>
            Quotation Location & Company Profile
          </Text>
          <Text style={[styles.sectionSubHeader, { color: '#334155', fontWeight: '500' }]}>
            Select or customize the company location and official contact person rendered on the quotation.
          </Text>

          <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand.navy900, marginBottom: 6 }}>
            Quick Select Location:
          </Text>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
            {DEFAULT_COMPANY_LOCATIONS.map((loc) => {
              const isSelected = quotationLocation.toUpperCase() === loc.name.toUpperCase();
              return (
                <TouchableOpacity
                  key={loc.id}
                  onPress={() => handleSelectLocation(loc.name)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: 20,
                    backgroundColor: isSelected ? colors.brand.amber600 : '#F1F5F9',
                    borderWidth: 1,
                    borderColor: isSelected ? colors.brand.amber700 : '#CBD5E1',
                  }}
                >
                  <Text
                    style={{
                      fontSize: 12,
                      fontWeight: isSelected ? '700' : '600',
                      color: isSelected ? '#FFFFFF' : '#334155',
                    }}
                  >
                    {loc.name} {loc.isDefault ? '★ (Default)' : ''}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          {locationWarning && (
            <View style={{ backgroundColor: '#FEF3C7', padding: 10, borderRadius: 8, marginBottom: 12, borderWidth: 1, borderColor: '#F59E0B', flexDirection: 'row', alignItems: 'center' }}>
              <AlertTriangle size={15} color="#D97706" style={{ marginRight: 6 }} />
              <Text style={{ fontSize: 12, fontWeight: '600', color: '#92400E', flex: 1 }}>{locationWarning}</Text>
            </View>
          )}

          <TextInput
            label="Quotation Location (City / Region)"
            value={quotationLocation}
            onChangeText={setQuotationLocation}
            placeholder="e.g. COIMBATORE"
          />

          <TextInput
            label="Company Name"
            value={companyName}
            onChangeText={setCompanyName}
            placeholder="VIDEEP SOLAR SYSTEMS"
          />

          <TextInput
            label="Company Address"
            value={companyAddress}
            onChangeText={setCompanyAddress}
            placeholder="Address for this quotation location"
            multiline
            numberOfLines={2}
          />

          <View style={styles.row}>
            <TextInput
              label="GSTIN"
              value={companyGstin}
              onChangeText={setCompanyGstin}
              placeholder="33AWHPJ4746N1Z6"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="PAN"
              value={companyPan}
              onChangeText={setCompanyPan}
              placeholder="AWHPJ4746N"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="Contact Person"
              value={contactPerson}
              onChangeText={setContactPerson}
              placeholder="BALRAVI"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Designation"
              value={contactDesignation}
              onChangeText={setContactDesignation}
              placeholder="Operations Head"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="Primary Contact Number"
              value={contactPhone}
              onChangeText={setContactPhone}
              placeholder="99244010555"
              keyboardType="phone-pad"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Secondary Contact Number"
              value={secondaryPhone}
              onChangeText={setSecondaryPhone}
              placeholder="7010024251"
              keyboardType="phone-pad"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="Email Address"
              value={contactEmail}
              onChangeText={setContactEmail}
              placeholder="BALRAVI.OPERATIONS@VIDEEPSOLAR.COM"
              keyboardType="email-address"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Approved By (Signatory)"
              value={approvedBy}
              onChangeText={setApprovedBy}
              placeholder="BALRAVI"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="Managing Director"
              value={managingDirector}
              onChangeText={setManagingDirector}
              placeholder="K JEYANTHI"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="MD Contact Number"
              value={managingDirectorPhone}
              onChangeText={setManagingDirectorPhone}
              placeholder="7010128898"
              keyboardType="phone-pad"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>
        </Card>

        {/* Company Bank Details Card */}
        <Card>
          <Text style={[styles.sectionHeader, { color: '#14532D', fontWeight: '800' }]}>
            Company Bank Details (Page 5)
          </Text>
          <Text style={[styles.sectionSubHeader, { color: '#334155', fontWeight: '500' }]}>
            Official bank account for customer payments. Bank branch is Saravanampatti, Coimbatore.
          </Text>

          <TextInput
            label="Account Name"
            value={bankAccountName}
            onChangeText={setBankAccountName}
            placeholder="VIDEEP SOLAR SYSTEMS"
          />

          <TextInput
            label="Account Number"
            value={bankAccountNumber}
            onChangeText={setBankAccountNumber}
            placeholder="1748010000000750"
            keyboardType="numeric"
          />

          <View style={styles.row}>
            <TextInput
              label="Bank Name"
              value={bankName}
              onChangeText={setBankName}
              placeholder="KARUR VYSYA BANK"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="IFSC Code"
              value={bankIfscCode}
              onChangeText={setBankIfscCode}
              placeholder="KVBL0001748"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <TextInput
            label="Bank Branch"
            value={bankBranch}
            onChangeText={setBankBranch}
            placeholder="SARAVANAMPATTI, COIMBATORE"
          />
          <Text style={{ fontSize: 11, color: '#64748B', fontStyle: 'italic', marginTop: -4 }}>
            * Note: Bank branch is fixed to Saravanampatti, Coimbatore even when quotation location changes.
          </Text>
        </Card>

        {/* Commercial Terms & Validity Card */}
        <Card>
          <Text style={styles.sectionHeader}>Commercial Terms & Validity</Text>
          <Text style={styles.sectionSubHeader}>
            Customize terms and conditions applicable to this quotation before generation.
          </Text>

          <TextInput
            label="Quotation Validity (Days)"
            value={validityDays}
            onChangeText={setValidityDays}
            placeholder="15"
            keyboardType="numeric"
          />

          <TextInput
            label="Payment Terms"
            value={paymentTerms}
            onChangeText={setPaymentTerms}
            placeholder="e.g. 20% Advance, 70% Prior to Dispatch, 10% Post Net-Metering"
            multiline
            numberOfLines={2}
          />

          <TextInput
            label="Delivery Terms"
            value={deliveryTerms}
            onChangeText={setDeliveryTerms}
            placeholder="e.g. Within 2-3 weeks from receipt of advance and site clearance"
          />

          <TextInput
            label="Warranty Terms"
            value={warrantyTerms}
            onChangeText={setWarrantyTerms}
            placeholder="e.g. 25-Year Linear Power Warranty on Modules, 5-Year on Inverter"
          />
        </Card>

        {/* BOM Configuration Controls */}
        <Card>
          <Text style={styles.sectionHeader}>Hardware Sizing & Rate Configuration</Text>
          
          <TextInput
            label="Solar Modules Make & Model (Page 3)"
            placeholder="e.g. Waaree / Adani 540W Mono PERC"
            value={panelBrand}
            onChangeText={setPanelBrand}
          />

          <TextInput
            label="Inverter Make & Model (Page 3)"
            placeholder="e.g. Growatt 5kW 3-Phase Inverter"
            value={inverterBrand}
            onChangeText={setInverterBrand}
          />

          <View style={styles.row}>
            <TextInput
              label="Plant Capacity (kWp)"
              value={capacityKw}
              onChangeText={setCapacityKw}
              keyboardType="numeric"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Panel Quantity (Nos)"
              value={panelCount}
              onChangeText={setPanelCount}
              keyboardType="numeric"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <TextInput
            label="Solar Panels Total Unit Price (₹)"
            value={panelRate}
            onChangeText={setPanelRate}
            keyboardType="numeric"
          />

          <TextInput
            label="Inverter Unit Price (₹)"
            value={inverterRate}
            onChangeText={setInverterRate}
            keyboardType="numeric"
          />

          <TextInput
            label="Structure Unit Price (₹)"
            value={structureRate}
            onChangeText={setStructureRate}
            keyboardType="numeric"
          />

          <TextInput
            label="Commercial Discount (%)"
            placeholder="0"
            value={discountPercent}
            onChangeText={setDiscountPercent}
            keyboardType="numeric"
          />

          {existingQuote ? (
            <TextInput
              label="Revision / Modification Reason (For Admin)"
              placeholder="Explain changes made for version bump (e.g. Adjusted panel rating & structure)"
              value={revisionNotes}
              onChangeText={setRevisionNotes}
              multiline
              numberOfLines={2}
            />
          ) : null}
        </Card>

        {/* Page 3 Proposal Product Details Card */}
        <Card>
          <Text style={styles.sectionHeader}>Page 3 Equipment Details (Solar Modules & Inverter)</Text>
          <Text style={styles.sectionSubHeader}>Configures specifications rendered onto Page 3 of the 5-page proposal</Text>
          
          <Text style={[styles.fieldSubHeader, { color: colors.brand.amber600 }]}>1. Solar Modules (Row 1)</Text>
          <View style={styles.row}>
            <TextInput
              label="Module Brand"
              value={moduleBrand}
              onChangeText={setModuleBrand}
              placeholder="Adani / Waaree / Vikram"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Wattage"
              value={moduleWattage}
              onChangeText={setModuleWattage}
              placeholder="620 Wp"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>
          <TextInput
            label="Module Model / Type"
            value={moduleModel}
            onChangeText={setModuleModel}
            placeholder="DCR TOPCon Bifacial"
          />

          <Text style={[styles.fieldSubHeader, { color: '#9333EA', marginTop: 12 }]}>2. Solar Inverter (Row 2)</Text>
          <View style={styles.row}>
            <TextInput
              label="Inverter Brand"
              value={inverterBrand}
              onChangeText={setInverterBrand}
              placeholder="Deye / Luminous"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="Capacity"
              value={inverterCapacity}
              onChangeText={setInverterCapacity}
              placeholder="5 kW"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>
          <TextInput
            label="Inverter Model / Type"
            value={inverterModel}
            onChangeText={setInverterModel}
            placeholder="On-Grid Inverter"
          />
        </Card>

        {/* Page 3 Proposal Table Quantities (10 Rows - Editable Before Preview) */}
        <Card>
          <Text style={styles.sectionHeader}>Page 3 Proposal Table Quantities</Text>
          <Text style={styles.sectionSubHeader}>
            Edit the quantities displayed in the 10 rows on the official 5-page proposal template
          </Text>

          <View style={styles.row}>
            <TextInput
              label="1. Solar Modules"
              value={qtyModules}
              onChangeText={setQtyModules}
              placeholder="e.g. 10 Nos"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="2. Solar Inverter"
              value={qtyInverter}
              onChangeText={setQtyInverter}
              placeholder="e.g. 1 Nos"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="3. AC Distribution Box (ACDB)"
              value={qtyAcdb}
              onChangeText={setQtyAcdb}
              placeholder="1 No"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="4. DC Distribution Box (DCDB)"
              value={qtyDcdb}
              onChangeText={setQtyDcdb}
              placeholder="1 No"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="5. Lightning Arrester"
              value={qtyLa}
              onChangeText={setQtyLa}
              placeholder="1 No"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="6. AC & DC Cables"
              value={qtyCables}
              onChangeText={setQtyCables}
              placeholder="As Req"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="7. Mounting Structure"
              value={qtyStructure}
              onChangeText={setQtyStructure}
              placeholder="e.g. 10 kW"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="8. MC4 Connector"
              value={qtyMc4}
              onChangeText={setQtyMc4}
              placeholder="As Req"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>

          <View style={styles.row}>
            <TextInput
              label="9. Electrical Accessories"
              value={qtyAccessories}
              onChangeText={setQtyAccessories}
              placeholder="As Req"
              containerStyle={{ flex: 1 }}
            />
            <TextInput
              label="10. Earthing Rod & Compound"
              value={qtyEarthing}
              onChangeText={setQtyEarthing}
              placeholder="3 Nos"
              containerStyle={{ flex: 1, marginLeft: 10 }}
            />
          </View>
        </Card>

        {/* Real-time Calculation BOM Card */}
        {calculation ? <BOMSummaryCard calculation={calculation} /> : null}

        {/* Action CTA Group */}
        <View style={styles.actionButtonGroup}>
          <Button
            title="PREVIEW 5-PAGE PROPOSAL"
            icon={<Eye size={18} color={colors.brand.navy900} style={{ marginRight: 8 }} />}
            variant="outline"
            size="lg"
            onPress={() => setPreviewVisible(true)}
            style={styles.previewBtn}
          />

          {isAdmin ? (
            <>
              <Button
                title={
                  existingQuote
                    ? `APPROVE REVISED QUOTATION (v${(existingQuote.version || 1) + 1})`
                    : 'APPROVE & CERTIFY QUOTATION'
                }
                icon={<CheckCircle size={18} color="#ffffff" style={{ marginRight: 8 }} />}
                variant="primary"
                size="lg"
                onPress={handleAdminDirectApprove}
                loading={submitting}
                style={[styles.submitBtn, { backgroundColor: colors.status.emerald }]}
              />
              <Button
                title="Save for Standard Review Queue"
                variant="outline"
                size="md"
                onPress={() => handleSubmit(false)}
                loading={submitting}
              />
            </>
          ) : (
            <>
              {!existingQuote && (
                <Button
                  title="SAVE QUOTATION DRAFT"
                  variant="outline"
                  size="md"
                  onPress={() => handleSubmit(true)}
                  loading={submitting}
                  style={{ marginBottom: 8 }}
                />
              )}
              <Button
                title={
                  existingQuote
                    ? `SUBMIT REVISED QUOTATION (v${(existingQuote.version || 1) + 1})`
                    : 'SUBMIT FOR ADMIN APPROVAL'
                }
                variant="primary"
                size="lg"
                onPress={() => handleSubmit(false)}
                loading={submitting}
                style={styles.submitBtn}
              />
            </>
          )}
        </View>

        {/* 5-Page In-App Preview Modal */}
        <Modal
          visible={previewVisible}
          animationType="slide"
          presentationStyle="fullScreen"
          onRequestClose={() => setPreviewVisible(false)}
        >
          {getDraftQuote() && (
            <QuotationFivePageViewer
              quotation={getDraftQuote()!}
              onClose={() => setPreviewVisible(false)}
              currentUserRole={profile?.role}
              onSubmitForApproval={() => {
                setPreviewVisible(false);
                handleSubmit(false);
              }}
            />
          )}
        </Modal>
      </ScrollView>
    </KeyboardAvoidingView>
  </View>
);
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  topBarWrapper: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    paddingVertical: 10,
    gap: 12,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: colors.brand.slate100,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  topBarTitleGroup: {
    flex: 1,
  },
  topBarTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  topBarSubtitle: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.brand.slate500,
  },
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 80,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingText: {
    fontSize: 14,
    color: colors.brand.slate500,
    fontWeight: '600',
    marginTop: 10,
  },
  loadingSubtext: {
    fontSize: 12,
    color: colors.brand.slate400,
    marginTop: 6,
    textAlign: 'center',
  },
  leadNotFoundTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 6,
    textAlign: 'center',
  },
  leadNotFoundSubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    textAlign: 'center',
    lineHeight: 18,
    paddingHorizontal: 24,
  },
  notFoundBtnRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 20,
    width: '100%',
    paddingHorizontal: 24,
  },
  leadHeaderRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
  },
  leadTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  leadSubtitle: {
    fontSize: 12,
    color: colors.brand.slate700,
    marginTop: 2,
    fontWeight: '500',
  },
  capacityBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FDE68A',
  },
  capacityBadgeText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  specDivider: {
    height: 1,
    backgroundColor: colors.brand.slate100,
    marginVertical: 10,
  },
  specGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  specItem: {
    width: '48%',
  },
  specLabel: {
    fontSize: 11,
    color: colors.brand.slate600,
    fontWeight: '600',
  },
  specValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate800,
  },
  sectionHeader: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 6,
  },
  sectionSubHeader: {
    fontSize: 11,
    color: colors.brand.slate700,
    marginBottom: 10,
    fontWeight: '500',
  },
  fieldSubHeader: {
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 6,
  },
  row: {
    flexDirection: 'row',
  },
  actionButtonGroup: {
    marginTop: 8,
    marginBottom: 48,
    gap: 12,
  },
  previewBtn: {
    backgroundColor: '#ffffff',
    borderColor: colors.brand.navy900,
  },
  submitBtn: {},
  revisionAlertCard: {
    backgroundColor: '#fff1f2',
    borderColor: '#f43f5e',
    borderWidth: 1,
    borderRadius: 12,
    padding: 14,
    marginBottom: 16,
  },
  revisionAlertTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: '#9f1239',
    marginBottom: 4,
  },
  revisionAlertBody: {
    fontSize: 13,
    color: '#881337',
    lineHeight: 18,
  },
  revisionAlertAuthor: {
    fontSize: 11,
    color: '#be123c',
    fontStyle: 'italic',
    marginTop: 6,
  },
});
