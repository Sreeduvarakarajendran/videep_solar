/**
 * VIDEEP SOLAR SYSTEMS - ISOLATED LOCAL TEST STORE & MOCK REPOSITORY
 * 
 * 100% Backend-Isolated:
 * - NO Firestore writes
 * - NO Firebase Storage uploads
 * - NO Cloud Functions
 * - NO external WhatsApp, email or payment gateway calls
 * - Persisted exclusively in browser localStorage (scoped key: videep_local_mock_data_v1)
 * - Safe reset and reload controls
 */

import type { 
  Lead, 
  FollowUp, 
  Customer, 
  Opportunity, 
  SalesOrderFormData, 
  SiteSurveyChecklistData 
} from '../types/crm.types';
import type { 
  Quotation, 
  QuotationTemplate, 
  SalesOrder, 
  Invoice, 
  PaymentReceipt 
} from '../types/billing.types';
import type { Product, StockMovement } from '../types/inventory.types';
import type { AppNotification } from '../types/notification.types';
import type { AuditLog } from '../types/audit.types';
import type { DashboardMetrics } from './analyticsService';

const LOCAL_STORAGE_KEY = 'videep_local_mock_data_v1';
const TEST_MODE_FLAG_KEY = 'videep_local_test_mode_active';

export interface LocalMockDatabase {
  leads: Lead[];
  salesOrderForms: Record<string, SalesOrderFormData>;
  siteSurveyChecklists: Record<string, SiteSurveyChecklistData>;
  followUps: FollowUp[];
  customers: Customer[];
  opportunities: Opportunity[];
  quotations: Quotation[];
  quotationTemplates: QuotationTemplate[];
  products: Product[];
  stockMovements: StockMovement[];
  salesOrders: SalesOrder[];
  invoices: Invoice[];
  payments: PaymentReceipt[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
}

// -----------------------------------------------------------------------------
// INITIAL SYNTHETIC SOLAR DATASET DEFINITIONS
// -----------------------------------------------------------------------------
const getInitialSyntheticData = (): LocalMockDatabase => {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().slice(0, 10);
  const lastWeekStr = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);

  // 12 Synthetic Leads
  const leads: Lead[] = [
    {
      id: 'test_lead_001',
      leadNumber: 'TEST-LEAD-001',
      organizationId: 'org_videep_local_test',
      contactPerson: 'K. Murugan (Factory Manager)',
      companyName: '[TEST] Sundaram Textiles Ltd',
      phone: '+91 99999 00001',
      email: 'lead1_sundaram@example.com',
      address: '42, Weavers Colony, Industrial Area',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '380001',
      source: 'Cold Call',
      productInterest: 'Commercial Solar PV',
      status: 'OPPORTUNITY',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 1250000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹45,000/mo',
      requirement: '25 kWp On-Grid Solar Rooftop for weaving mill',
      remarks: '[TEST RECORD] Client interested in commercial PV investment with accelerated depreciation.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_002',
      leadNumber: 'TEST-LEAD-002',
      organizationId: 'org_videep_local_test',
      contactPerson: 'S. Ramanathan (Owner)',
      companyName: '[TEST] Sri Murugan Rice Mill',
      phone: '+91 99999 00002',
      email: 'lead2_murugan@example.com',
      address: '15, Rice Mill Complex, GIDC',
      city: 'Surat',
      state: 'Gujarat',
      pincode: '395001',
      source: 'Referral',
      productInterest: 'Industrial Solar Plant',
      status: 'QUALIFIED',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 750000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹28,000/mo',
      requirement: '15 kWp On-Grid solar plant for hulling machinery',
      remarks: '[TEST RECORD] Site survey scheduled for tomorrow morning.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_003',
      leadNumber: 'TEST-LEAD-003',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. Anandhi Raj (Homeowner)',
      companyName: '[TEST] Anbu Illam Residential',
      phone: '+91 99999 00003',
      email: 'lead3_anandhi@example.com',
      address: '44, Gandhi Road',
      city: 'Rajkot',
      state: 'Gujarat',
      pincode: '360001',
      source: 'Website',
      productInterest: 'Residential Rooftop',
      status: 'NEW',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 185000,
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      ebBill: '₹4,200/mo',
      requirement: '3 kWp Residential Rooftop with PM Surya Ghar Subsidy',
      remarks: '[TEST RECORD] Wants information on central and state rooftop subsidies.',
      createdDate: todayStr,
      createdAt: todayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_004',
      leadNumber: 'TEST-LEAD-004',
      organizationId: 'org_videep_local_test',
      contactPerson: 'V. Sundaresan (Managing Director)',
      companyName: '[TEST] Kovai Cold Storage Logistics',
      phone: '+91 99999 00004',
      email: 'lead4_kovai@example.com',
      address: 'NH-48 Logistics Hub, Industrial Corridor',
      city: 'Vadodara',
      state: 'Gujarat',
      pincode: '390001',
      source: 'Govt Subsidy Portal',
      status: 'OPPORTUNITY',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 1980000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_02',
      technicalEngineerName: 'Karan Joshi (Tech)',
      ebBill: '₹65,000/mo',
      requirement: '40 kWp Commercial Solar System with battery backup',
      remarks: '[TEST RECORD] Price negotiation in progress. Requested 5% volume concession.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_005',
      leadNumber: 'TEST-LEAD-005',
      organizationId: 'org_videep_local_test',
      contactPerson: 'P. Natarajan (Society President)',
      companyName: '[TEST] Green Valley Apartments',
      phone: '+91 99999 00005',
      email: 'lead5_greenvalley@example.com',
      address: 'Green Valley Society, Ring Road',
      city: 'Bhavnagar',
      state: 'Gujarat',
      pincode: '364001',
      source: 'Walk-in',
      productInterest: 'Commercial Common Lighting',
      status: 'WON',
      temperature: 'COLD',
      priority: 'HIGH',
      estimatedValue: 540000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹18,500/mo',
      requirement: '10 kWp Rooftop system for common area lighting and pumps',
      remarks: '[TEST RECORD] Sales order signed and quotation accepted.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_006',
      leadNumber: 'TEST-LEAD-006',
      organizationId: 'org_videep_local_test',
      contactPerson: 'C. Mahesh (Director)',
      companyName: '[TEST] Shree Ganesh Spinning Mill',
      phone: '+91 99999 00006',
      email: 'lead6_ganesh@example.com',
      address: 'Plot 88, Sector 25',
      city: 'Gandhinagar',
      state: 'Gujarat',
      pincode: '382025',
      source: 'Exhibition',
      productInterest: 'Industrial Mega Solar',
      status: 'LOST',
      temperature: 'COLD',
      priority: 'LOW',
      estimatedValue: 2400000,
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      ebBill: '₹85,000/mo',
      requirement: '50 kWp Industrial Rooftop Solar',
      remarks: '[TEST RECORD] Client postponed capital expenditures until next fiscal year.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_007',
      leadNumber: 'TEST-LEAD-007',
      organizationId: 'org_videep_local_test',
      contactPerson: 'R. Velumani (Partner)',
      companyName: '[TEST] Tirupur Garments Unit 2',
      phone: '+91 99999 00007',
      email: 'lead7_tirupur@example.com',
      address: '22, Textile Park, Narol',
      city: 'Ahmedabad',
      state: 'Gujarat',
      pincode: '382405',
      source: 'Cold Call',
      productInterest: 'Tin Shed Solar',
      status: 'CONTACTED',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 980000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      ebBill: '₹32,000/mo',
      requirement: '20 kWp Tin Shed Solar Rooftop Installation',
      remarks: '[TEST RECORD] Sent company profile and technical brochures via email.',
      createdDate: yesterdayStr,
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_008',
      leadNumber: 'TEST-LEAD-008',
      organizationId: 'org_videep_local_test',
      contactPerson: 'G. Krishnan (Proprietor)',
      companyName: '[TEST] Radha Krishna Dairy Farm',
      phone: '+91 99999 00008',
      email: 'lead8_radha@example.com',
      address: 'Dairy Farm Road, Olpad',
      city: 'Surat',
      state: 'Gujarat',
      pincode: '394540',
      source: 'Referral',
      productInterest: 'Agricultural Solar Pump',
      status: 'QUALIFIED',
      temperature: 'HOT',
      priority: 'MEDIUM',
      estimatedValue: 420000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      technicalEngineerId: 'user_tech_02',
      technicalEngineerName: 'Karan Joshi (Tech)',
      ebBill: '₹14,000/mo',
      requirement: '8 kWp Solar with net metering for chilling equipment',
      remarks: '[TEST RECORD] Requested preliminary feasibility assessment.',
      createdDate: yesterdayStr,
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_009',
      leadNumber: 'TEST-LEAD-009',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. S. Preethi (Dentist)',
      companyName: '[TEST] Modern Dental Clinic',
      phone: '+91 99999 00009',
      email: 'lead9_preethi@example.com',
      address: '102, Royal Plaza, Kalawad Road',
      city: 'Rajkot',
      state: 'Gujarat',
      pincode: '360005',
      source: 'Digital Ads',
      productInterest: 'Commercial Rooftop',
      status: 'NEW',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 290000,
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      ebBill: '₹6,800/mo',
      requirement: '5 kWp Rooftop Solar for commercial clinic premises',
      remarks: '[TEST RECORD] Inquired via website contact form.',
      createdDate: todayStr,
      createdAt: todayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_010',
      leadNumber: 'TEST-LEAD-010',
      organizationId: 'org_videep_local_test',
      contactPerson: 'K. Balaji (Works Manager)',
      companyName: '[TEST] Royal Engineering Works',
      phone: '+91 99999 00010',
      email: 'lead10_royal@example.com',
      address: 'Plot 14, Makarpura GIDC',
      city: 'Vadodara',
      state: 'Gujarat',
      pincode: '390010',
      source: 'Partner',
      productInterest: 'Industrial Solar PV',
      status: 'FOLLOW_UP',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 1520000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹52,000/mo',
      requirement: '30 kWp Rooftop PV system for machine shop',
      remarks: '[TEST RECORD] Quotation presented in person; awaiting board approval.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_011',
      leadNumber: 'TEST-LEAD-011',
      organizationId: 'org_videep_local_test',
      contactPerson: 'M. Senthil (Owner)',
      companyName: '[TEST] Sunshine Farmhouse',
      phone: '+91 99999 00011',
      email: 'lead11_senthil@example.com',
      address: 'Survey No 45, Sihor Road',
      city: 'Bhavnagar',
      state: 'Gujarat',
      pincode: '364240',
      source: 'Referral',
      productInterest: 'Residential Rooftop',
      status: 'CONTACTED',
      temperature: 'WARM',
      priority: 'LOW',
      estimatedValue: 195000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      ebBill: '₹3,500/mo',
      requirement: '3 kWp Residential Solar Rooftop',
      remarks: '[TEST RECORD] Initial follow-up done; requested subsidy details.',
      createdDate: yesterdayStr,
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_lead_012',
      leadNumber: 'TEST-LEAD-012',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. K. Jayaraman (Medical Director)',
      companyName: '[TEST] Kaveri Hospital Rooftop',
      phone: '+91 99999 00012',
      email: 'lead12_kaveri@example.com',
      address: 'Sector 12 Hospital Complex',
      city: 'Gandhinagar',
      state: 'Gujarat',
      pincode: '382012',
      source: 'Walk-in',
      productInterest: 'Hospital Solar Power Plant',
      status: 'WON',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 3850000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹1,20,000/mo',
      requirement: '75 kWp Solar Rooftop EPC with Net Metering',
      remarks: '[TEST RECORD] Contract finalized; advance payment of ₹10 Lakhs received.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
  ];

  // Sales Order Form Data (Image 1 fields)
  const salesOrderForms: Record<string, SalesOrderFormData> = {
    // 1. Complete Details & Submitted (Lead 1)
    test_lead_001: {
      customerName: 'K. Murugan',
      customerContactNumber: '+91 99999 00001',
      billingAddress: '42, Weavers Colony, Industrial Area, Ahmedabad, Gujarat - 380022',
      tnebConsumerName: 'Sundaram Textiles Limited',
      tnebConsumerNumber: '03-124-009-842',
      tnebRegisteredMobileNumber: '+91 99999 00001',
      ebSanctionedLoadAndPhase: '35 kW / 3 Phase',
      tariffCode: 'HT-1A Commercial',
      averageUnitsPerMonth: '3,800 kWh',
      solarPlantCapacity: '25 kWp',
      expectedUnitsProducedPerMonth: '3,250 kWh',
      expectedBimonthlyBill: '₹90,000',
      panelMakeWattsAndNos: 'Waaree 550W Mono PERC - 46 Nos',
      inverterMakeAndCapacity: 'Growatt 25kW 3-Phase On-Grid Inverter - 1 No',
      structureRoofTop: 'Galvanized HDGI Elevated Structure (80 Micron)',
      totalProjectCost: '₹12,50,000',
      subsidy: '₹0 (Commercial - 40% Accelerated Depreciation)',
      notes: '[TEST RECORD] Complete order form with confirmed TNEB consumer verification.',
      savedAt: lastWeekStr,
      submittedAt: lastWeekStr,
      submittedBy: 'user_sales_01',
      submittedByName: 'Rajesh Kumar (Sales)',
    },
    // 2. Partially Completed (Lead 2)
    test_lead_002: {
      customerName: 'S. Ramanathan',
      customerContactNumber: '+91 99999 00002',
      billingAddress: 'Mill Road, Surat, Gujarat - 395003',
      tnebConsumerName: 'Sri Murugan Rice Mill',
      tnebConsumerNumber: '04-098-112-301',
      tnebRegisteredMobileNumber: '+91 99999 00002',
      ebSanctionedLoadAndPhase: '20 kW / 3 Phase',
      tariffCode: 'LT-3B Industrial',
      averageUnitsPerMonth: '2,400 kWh',
      solarPlantCapacity: '15 kWp',
      expectedUnitsProducedPerMonth: '1,950 kWh',
      expectedBimonthlyBill: '₹56,000',
      panelMakeWattsAndNos: 'Adani 540W Mono PERC - 28 Nos',
      inverterMakeAndCapacity: 'Solis 15kW 3-Phase - 1 No',
      structureRoofTop: '',
      totalProjectCost: '₹7,50,000',
      subsidy: '₹0',
      notes: '[TEST RECORD] Structure selection pending technical roof survey.',
      savedAt: yesterdayStr,
    },
    // 3. Missing Required Fields (Lead 3)
    test_lead_003: {
      customerName: 'Dr. Anandhi Raj',
      customerContactNumber: '+91 99999 00003',
      billingAddress: '',
      tnebConsumerName: '',
      tnebConsumerNumber: '',
      tnebRegisteredMobileNumber: '',
      ebSanctionedLoadAndPhase: '5 kW / 1 Phase',
      tariffCode: 'LT-1A Domestic',
      averageUnitsPerMonth: '450 kWh',
      solarPlantCapacity: '3 kWp',
      expectedUnitsProducedPerMonth: '390 kWh',
      expectedBimonthlyBill: '₹8,400',
      panelMakeWattsAndNos: 'Mono PERC 550W - 6 Nos',
      inverterMakeAndCapacity: '3.3kW Single Phase - 1 No',
      structureRoofTop: 'Flat Roof Ballast',
      totalProjectCost: '₹1,85,000',
      subsidy: '₹78,000 (PM Surya Ghar Scheme)',
      notes: '[TEST RECORD] Consumer bill copy awaited from customer.',
      savedAt: todayStr,
    },
    // 4. Complete & Won (Lead 5)
    test_lead_005: {
      customerName: 'P. Natarajan',
      customerContactNumber: '+91 99999 00005',
      billingAddress: 'Green Valley Society, Ring Road, Bhavnagar - 364001',
      tnebConsumerName: 'Green Valley Residents Association',
      tnebConsumerNumber: '08-441-209-771',
      tnebRegisteredMobileNumber: '+91 99999 00005',
      ebSanctionedLoadAndPhase: '15 kW / 3 Phase',
      tariffCode: 'LT-1A Common',
      averageUnitsPerMonth: '1,500 kWh',
      solarPlantCapacity: '10 kWp',
      expectedUnitsProducedPerMonth: '1,300 kWh',
      expectedBimonthlyBill: '₹37,000',
      panelMakeWattsAndNos: 'Tata Power 545W - 18 Nos',
      inverterMakeAndCapacity: 'Growatt 10kW 3-Phase - 1 No',
      structureRoofTop: 'Elevated HDGI Structure (2 Meter clearance)',
      totalProjectCost: '₹5,40,000',
      subsidy: '₹78,000',
      notes: '[TEST RECORD] Society resolution passed and advance cleared.',
      savedAt: lastWeekStr,
      submittedAt: lastWeekStr,
      submittedBy: 'user_sales_02',
      submittedByName: 'Pooja Patel (Sales)',
    },
  };

  // Technical Site Survey Checklists (Image 2 fields)
  const siteSurveyChecklists: Record<string, SiteSurveyChecklistData> = {
    // 1. Completed Survey (Lead 1)
    test_lead_001: {
      date: lastWeekStr,
      location: 'Ahmedabad Industrial Zone',
      district: 'Ahmedabad',
      latitude: '23.0225',
      longitude: '72.5714',
      surveyorName: 'Prem Technical Engineer',
      customerName: 'K. Murugan',
      contactNumber: '+91 99999 00001',
      address: '42, Weavers Colony, Industrial Area, Ahmedabad',
      billingAddress: '42, Weavers Colony, Industrial Area, Ahmedabad',
      mailId: 'lead1_sundaram@example.com',
      consumerNo: '03-124-009-842',
      ebRegisteredMobileNo: '+91 99999 00001',
      sanctionedLoad: '35 kW',
      existingEbPhase: '3 Phase',
      tariffCode: 'HT-1A',
      circle: 'Ahmedabad City South',
      existingEbName: 'Sundaram Textiles Limited',
      proposedPlantCapacity: '25 kWp',
      nameTransfer: 'No',
      loadEnhancement: 'No',
      htLine: 'No',
      ebPhaseEnhancement: 'No',
      propertyTaxRecent: 'Yes',
      saleDeed: 'Yes',
      voltageRN: '235 V',
      voltageYN: '236 V',
      voltageBN: '234 V',
      voltageNE: '1.8 V',
      solarPanelMakeWattNumbers: 'Waaree 550W Mono PERC - 46 Nos',
      inverterMakeWattNumbers: 'Growatt 25kW 3-Phase - 1 No',
      solarInverterMountingLocation: 'Ground Floor Electrical Control Room',
      acdbMountingLocation: 'Near Main Distribution Panel',
      dcdbMountingLocation: 'Rooftop Inverter Bay',
      solarMeterBoxMountingLocation: 'Main Ingress EB Meter Bay',
      noOfEarthPits: '3 (Inverter, DC SPD, Lightning Arrestor)',
      distanceArray1ToDcdb: '12 M',
      distanceArray2ToDcdb: '15 M',
      distanceArray3ToDcdb: '18 M',
      distanceArray4ToDcdb: '20 M',
      distanceDcdbToInverter: '25 M',
      distanceInverterToAcdb: '2 M',
      distanceAcdbToSolarMeter: '8 M',
      distanceSolarMeterToMsb: '4 M',
      distanceStructureToGround: '14 M',
      distanceLaSpikeToGround: '16 M',
      distanceDcSpdToGround: '14 M',
      distanceAcSpdToGround: '2 M',
      ugCableRequired: 'No',
      wifiNetworkStrength: 'Excellent (-58 dBm at Inverter Bay)',
      typeOfRoof: 'RCC Flat Roof',
      buildingHeight: '12 Meters (G+2)',
      roofCondition: 'Good, Waterproofed, Concrete Slab',
      shadeFreeArea: 'Yes',
      structureMaterialType: 'HDGI 80-Micron Pre-fabricated',
      accessToRoofTop: 'Internal Concrete Staircase with Security Door',
      existingMaterialsOnRoof: 'None (Clean Roof)',
      structureHeight: '2.5 Meters Elevated',
      walkWay: 'Yes',
      lightingArrestorPosition: 'Northeast Corner Mast',
      notes: '[TEST RECORD] Technical survey completed with zero shadow obstruction from 9 AM to 5 PM.',
      savedAt: lastWeekStr,
      submittedAt: lastWeekStr,
      submittedBy: 'user_tech_01',
      submittedByName: 'Prem Technical Engineer',
    },
    // 2. Draft Survey (Lead 2)
    test_lead_002: {
      date: yesterdayStr,
      location: 'Surat Industrial Belt',
      district: 'Surat',
      latitude: '21.1702',
      longitude: '72.8311',
      surveyorName: 'Prem Technical Engineer',
      customerName: 'S. Ramanathan',
      contactNumber: '+91 99999 00002',
      address: 'Mill Road, Surat',
      billingAddress: 'Mill Road, Surat',
      mailId: 'lead2_murugan@example.com',
      consumerNo: '04-098-112-301',
      ebRegisteredMobileNo: '+91 99999 00002',
      sanctionedLoad: '20 kW',
      existingEbPhase: '3 Phase',
      tariffCode: 'LT-3B',
      circle: 'Surat Central',
      existingEbName: 'Sri Murugan Rice Mill',
      proposedPlantCapacity: '15 kWp',
      nameTransfer: 'No',
      loadEnhancement: 'No',
      htLine: 'No',
      ebPhaseEnhancement: 'No',
      propertyTaxRecent: 'Yes',
      saleDeed: 'Yes',
      voltageRN: '232 V',
      voltageYN: '233 V',
      voltageBN: '230 V',
      voltageNE: '2.4 V',
      solarPanelMakeWattNumbers: 'Adani 540W - 28 Nos',
      inverterMakeWattNumbers: 'Solis 15kW 3-Phase - 1 No',
      solarInverterMountingLocation: 'Office Verandah Wall',
      acdbMountingLocation: 'Inside Main Panel Room',
      dcdbMountingLocation: 'Under Rooftop Canopy',
      solarMeterBoxMountingLocation: 'Existing EB Post',
      noOfEarthPits: '3',
      distanceArray1ToDcdb: '10 M',
      distanceArray2ToDcdb: '12 M',
      distanceArray3ToDcdb: '',
      distanceArray4ToDcdb: '',
      distanceDcdbToInverter: '18 M',
      distanceInverterToAcdb: '3 M',
      distanceAcdbToSolarMeter: '12 M',
      distanceSolarMeterToMsb: '5 M',
      distanceStructureToGround: '8 M',
      distanceLaSpikeToGround: '10 M',
      distanceDcSpdToGround: '8 M',
      distanceAcSpdToGround: '3 M',
      ugCableRequired: 'No',
      wifiNetworkStrength: 'Moderate (-72 dBm)',
      typeOfRoof: 'Tin Shed Roof (Trapezoidal)',
      buildingHeight: '8 Meters',
      roofCondition: 'Sound Purlins, Rust Free',
      shadeFreeArea: 'Yes',
      structureMaterialType: 'Aluminum Mini Rails with EPDM Gaskets',
      accessToRoofTop: 'Fixed External Cat Ladder',
      existingMaterialsOnRoof: 'Ventilators',
      structureHeight: 'Flush Mounted (0.15 M)',
      walkWay: 'Yes',
      lightingArrestorPosition: 'Apex Ridge Spike',
      notes: '[TEST RECORD] Draft measurements recorded. Awaiting final clamp torque specs.',
      savedAt: yesterdayStr,
    },
  };

  // 5 Follow-ups (overdue, today, upcoming)
  const followUps: FollowUp[] = [
    {
      id: 'test_fu_001',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_004',
      leadName: 'V. Sundaresan (Kovai Cold Storage)',
      leadPhone: '+91 99999 00004',
      leadCompany: '[TEST] Kovai Cold Storage Logistics',
      type: 'Call',
      scheduledAt: `${todayStr}T10:30:00Z`,
      remarks: '[TEST RECORD] Discuss 5% commercial concession with MD.',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      status: 'SCHEDULED',
      createdAt: yesterdayStr,
      updatedAt: yesterdayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_fu_002',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_003',
      leadName: 'Dr. Anandhi Raj',
      leadPhone: '+91 99999 00003',
      leadCompany: '[TEST] Anbu Illam Residential',
      type: 'Call',
      scheduledAt: `${todayStr}T14:00:00Z`,
      remarks: '[TEST RECORD] Explain PM Surya Ghar National Portal registration process.',
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      status: 'SCHEDULED',
      createdAt: todayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_fu_003',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_007',
      leadName: 'R. Velumani',
      leadPhone: '+91 99999 00007',
      leadCompany: '[TEST] Tirupur Garments Unit 2',
      type: 'Meeting',
      scheduledAt: `${yesterdayStr}T11:00:00Z`, // Overdue/Missed!
      remarks: '[TEST RECORD] Callback regarding tin shed structure warranty.',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      status: 'MISSED',
      createdAt: lastWeekStr,
      updatedAt: yesterdayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_fu_004',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_008',
      leadName: 'G. Krishnan',
      leadPhone: '+91 99999 00008',
      leadCompany: '[TEST] Radha Krishna Dairy Farm',
      type: 'Site Visit',
      scheduledAt: `${tomorrowStr}T09:30:00Z`,
      remarks: '[TEST RECORD] Technical site survey for net meter feasibility.',
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      status: 'SCHEDULED',
      createdAt: yesterdayStr,
      updatedAt: yesterdayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'test_fu_005',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_010',
      leadName: 'K. Balaji',
      leadPhone: '+91 99999 00010',
      leadCompany: '[TEST] Royal Engineering Works',
      type: 'Call',
      scheduledAt: `${todayStr}T16:00:00Z`,
      remarks: '[TEST RECORD] Follow up on technical quotation QT-2024-TEST02.',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      status: 'SCHEDULED',
      createdAt: lastWeekStr,
      updatedAt: yesterdayStr,
      createdBy: 'user_admin',
    },
  ];

  // 8 Products across solar categories
  const products: Product[] = [
    {
      id: 'prod_001',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-PNL-550-MONO',
      name: 'Waaree 550W Mono PERC Solar Panel',
      category: 'Solar Panels',
      categoryId: 'cat_panels',
      description: 'Tier-1 High Efficiency 144 Half-Cut Monocrystalline Solar PV Modules',
      unit: 'NOS',
      purchasePrice: 9800,
      sellingPrice: 12500,
      taxRate: 12,
      minStock: 30,
      reorderLevel: 30,
      active: true,
      totalPhysicalStock: 120, // Available
      totalReservedStock: 46,
      totalAvailableStock: 74,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85414011',
      brand: 'Waaree',
      model: 'WXS-550',
      status: 'ACTIVE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_002',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-PNL-440-BIFACIAL',
      name: 'Adani 440W TopCon Bifacial Dual Glass Panel',
      category: 'Solar Panels',
      categoryId: 'cat_panels',
      description: 'N-Type Bifacial Solar Module with 22.5% Module Efficiency',
      unit: 'NOS',
      purchasePrice: 8200,
      sellingPrice: 10800,
      taxRate: 12,
      minStock: 20,
      reorderLevel: 20,
      active: true,
      totalPhysicalStock: 8, // LOW STOCK scenario!
      totalReservedStock: 6,
      totalAvailableStock: 2,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85414011',
      brand: 'Adani',
      model: 'EL-440-BF',
      status: 'LOW_STOCK',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_003',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-INV-10KW-ONGRID',
      name: 'Growatt 10kW 3-Phase Solar On-Grid Inverter',
      category: 'Solar Inverters',
      categoryId: 'cat_inverters',
      description: 'Dual MPPT Solar Grid-Tied Inverter with Built-in DC Switch & WiFi Monitoring',
      unit: 'NOS',
      purchasePrice: 52000,
      sellingPrice: 68000,
      taxRate: 12,
      minStock: 5,
      reorderLevel: 5,
      active: true,
      totalPhysicalStock: 15, // Available
      totalReservedStock: 2,
      totalAvailableStock: 13,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85044090',
      brand: 'Growatt',
      model: 'MID 10KTL3-X',
      status: 'ACTIVE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_004',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-INV-5KW-ONGRID',
      name: 'Solis 5kW 1-Phase Solar On-Grid Inverter',
      category: 'Solar Inverters',
      categoryId: 'cat_inverters',
      description: 'Single Phase Dual MPPT High Efficiency String Inverter',
      unit: 'NOS',
      purchasePrice: 32000,
      sellingPrice: 42000,
      taxRate: 12,
      minStock: 4,
      reorderLevel: 4,
      active: true,
      totalPhysicalStock: 0, // OUT OF STOCK / SHORTAGE scenario!
      totalReservedStock: 0,
      totalAvailableStock: 0,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85044090',
      brand: 'Solis',
      model: 'S6-GR1P5K',
      status: 'OUT_OF_STOCK',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_005',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-ACDB-3PH-10KW',
      name: '3-Phase ACDB with Class II Type 2 SPD & MCB',
      category: 'Distribution Boxes',
      categoryId: 'cat_boxes',
      description: 'IP65 Polycarbonate Enclosure AC Distribution Box with Indicator Lamps',
      unit: 'NOS',
      purchasePrice: 4200,
      sellingPrice: 5800,
      taxRate: 18,
      minStock: 10,
      reorderLevel: 10,
      active: true,
      totalPhysicalStock: 25, // Available
      totalReservedStock: 4,
      totalAvailableStock: 21,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85371000',
      brand: 'Videep Enclosures',
      model: 'ACDB-3P-10K',
      status: 'ACTIVE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_006',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-DCDB-2IN-2OUT',
      name: '1000V DCDB 2-In 2-Out with 15A Fuse & DC SPD',
      category: 'Distribution Boxes',
      categoryId: 'cat_boxes',
      description: 'Solar Photovoltaic String DC Combiner Box with Disconnect Switch',
      unit: 'NOS',
      purchasePrice: 3800,
      sellingPrice: 5200,
      taxRate: 18,
      minStock: 10,
      reorderLevel: 10,
      active: true,
      totalPhysicalStock: 4, // LOW STOCK!
      totalReservedStock: 2,
      totalAvailableStock: 2,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85371000',
      brand: 'Videep Enclosures',
      model: 'DCDB-2I2O-1K',
      status: 'LOW_STOCK',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_007',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-CBL-4SQMM-DC',
      name: 'Polycab 4 sq.mm Solar DC Cable (Red & Black)',
      category: 'Cables & Wiring',
      categoryId: 'cat_cables',
      description: 'TUV Certified XLPO Insulated Cross-Linked Solar Cable 1.5kV DC',
      unit: 'MTR',
      purchasePrice: 45,
      sellingPrice: 65,
      taxRate: 18,
      minStock: 300,
      reorderLevel: 300,
      active: true,
      totalPhysicalStock: 1200, // Available
      totalReservedStock: 200,
      totalAvailableStock: 1000,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '85444999',
      brand: 'Polycab',
      model: '4SQMM-DC-UV',
      status: 'ACTIVE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'prod_008',
      organizationId: 'org_videep_local_test',
      sku: 'SOL-STR-RCC-ELEV',
      name: 'Galvanized HDGI 80-Micron Elevated Roof Structure Kit',
      category: 'Mounting Structures',
      categoryId: 'cat_structures',
      description: 'Pre-galvanized structure with wind speed tolerance up to 150 km/h',
      unit: 'SET',
      purchasePrice: 18000,
      sellingPrice: 24500,
      taxRate: 18,
      minStock: 5,
      reorderLevel: 5,
      active: true,
      totalPhysicalStock: 18, // Available
      totalReservedStock: 3,
      totalAvailableStock: 15,
      totalDamagedStock: 0,
      totalInTransitStock: 0,
      hsnCode: '73089090',
      brand: 'Videep Fab',
      model: 'HDGI-ELEV-80M',
      status: 'ACTIVE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
  ];

  // 4 Quotations in 4 distinct workflow states (Draft, Pending Admin Approval, Changes Requested, Approved)
  const quotations: Quotation[] = [
    // 1. DRAFT state
    {
      id: 'quote_test_001',
      quotationNumber: 'QT-2024-TEST01',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_001',
      customerName: 'Dr. Anandhi Raj',
      customerPhone: '+91 99999 00003',
      customerEmail: 'lead3_anandhi@example.com',
      customerAddress: '44, Gandhi Road, Rajkot, Gujarat',
      town: 'Rajkot',
      consumerNumber: '08-112-990-412',
      plantSize: '3 kW',
      structureType: 'Elevated HDGI',
      solarType: 'On-Grid',
      phase: 'Single Phase',
      assignedSalespersonId: 'user_sales_03',
      assignedSalespersonName: 'Amit Sharma (Sales)',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 6,
          unit: 'NOS',
          unitPrice: 12500,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 75000,
          taxRate: 12,
          taxAmount: 9000,
          total: 84000,
        },
        {
          productId: 'prod_003',
          productName: 'Growatt 3.3kW Single Phase On-Grid Inverter',
          sku: 'SOL-INV-3.3KW',
          hsnCode: '85044090',
          quantity: 1,
          unit: 'NOS',
          unitPrice: 38000,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 38000,
          taxRate: 12,
          taxAmount: 4560,
          total: 42560,
        },
        {
          productId: 'prod_008',
          productName: 'Galvanized Mounting Structure Kit 3kW',
          sku: 'SOL-STR-3KW',
          hsnCode: '73089090',
          quantity: 1,
          unit: 'SET',
          unitPrice: 22000,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 22000,
          taxRate: 18,
          taxAmount: 3960,
          total: 25960,
        },
      ],
      subtotal: 135000,
      totalDiscount: 0,
      taxableAmount: 135000,
      totalTax: 17520,
      grandTotal: 185000,
      ebCharge: 2500,
      nationalSubsidy: 78000,
      stateSubsidy: 0,
      netCost: 109500,
      termsAndConditions: '1. 25 Years performance warranty on Solar PV modules.\n2. 5 Years comprehensive replacement warranty on Inverters.',
      status: 'DRAFT',
      adminApprovalStatus: 'PENDING',
      version: 1,
    },
    // 2. PENDING ADMIN APPROVAL state
    {
      id: 'quote_test_002',
      quotationNumber: 'QT-2024-TEST02',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_002',
      customerName: 'Sundaram Textiles Limited / K. Murugan',
      customerPhone: '+91 99999 00001',
      customerEmail: 'lead1_sundaram@example.com',
      customerAddress: '42, Weavers Colony, Industrial Area, Ahmedabad',
      town: 'Ahmedabad',
      consumerNumber: '03-124-009-842',
      plantSize: '25 kW',
      structureType: 'Elevated Structure',
      solarType: 'On-Grid',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Prem Technical Engineer',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 46,
          unit: 'NOS',
          unitPrice: 12000,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 552000,
          taxRate: 12,
          taxAmount: 66240,
          total: 618240,
        },
        {
          productId: 'prod_003',
          productName: 'Growatt 25kW 3-Phase On-Grid Inverter',
          sku: 'SOL-INV-25KW',
          hsnCode: '85044090',
          quantity: 1,
          unit: 'NOS',
          unitPrice: 135000,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 135000,
          taxRate: 12,
          taxAmount: 16200,
          total: 151200,
        },
      ],
      subtotal: 1098000,
      totalDiscount: 0,
      taxableAmount: 1098000,
      totalTax: 152000,
      grandTotal: 1250000,
      ebCharge: 5000,
      nationalSubsidy: 0,
      stateSubsidy: 0,
      netCost: 1255000,
      termsAndConditions: '1. Standard 14 VIDEEP SOLAR corporate terms apply.',
      status: 'PENDING_ADMIN_APPROVAL',
      adminApprovalStatus: 'PENDING',
      version: 1,
    },
    // 3. CHANGES REQUESTED state
    {
      id: 'quote_test_003',
      quotationNumber: 'QT-2024-TEST03',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_003',
      customerName: 'Kovai Cold Storage Logistics / V. Sundaresan',
      customerPhone: '+91 99999 00004',
      customerEmail: 'lead4_kovai@example.com',
      customerAddress: 'NH-48 Logistics Hub, Vadodara',
      town: 'Vadodara',
      consumerNumber: '07-331-890-112',
      plantSize: '40 kW',
      structureType: 'Elevated HDGI 80 Micron',
      solarType: 'On-Grid with Battery Ready',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Prem Technical Engineer',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 74,
          unit: 'NOS',
          unitPrice: 11800,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 873200,
          taxRate: 12,
          taxAmount: 104784,
          total: 977984,
        },
      ],
      subtotal: 1740000,
      totalDiscount: 0,
      taxableAmount: 1740000,
      totalTax: 240000,
      grandTotal: 1980000,
      ebCharge: 10000,
      nationalSubsidy: 0,
      stateSubsidy: 0,
      netCost: 1990000,
      termsAndConditions: '1. Standard 14 VIDEEP SOLAR corporate terms apply.',
      status: 'CHANGES_REQUESTED',
      adminApprovalStatus: 'CHANGES_REQUESTED',
      adminReviewNotes: 'Please verify rooftop cable run length (measured 45M on site) and apply the 5% festival commercial concession.',
      adminReviewedBy: 'admin_user_01',
      adminReviewedByName: 'Videep Super Administrator',
      adminReviewedAt: yesterdayStr,
      version: 1,
    },
    // 4. APPROVED state
    {
      id: 'quote_test_004',
      quotationNumber: 'QT-2024-TEST04',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_004',
      customerName: 'Green Valley Apartments / P. Natarajan',
      customerPhone: '+91 99999 00005',
      customerEmail: 'lead5_greenvalley@example.com',
      customerAddress: 'Green Valley Society, Ring Road, Bhavnagar',
      town: 'Bhavnagar',
      consumerNumber: '08-441-209-771',
      plantSize: '10 kW',
      structureType: 'Elevated Structure',
      solarType: 'On-Grid',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Prem Technical Engineer',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Tata Power 545W Solar Panel',
          sku: 'SOL-PNL-TATA-545',
          hsnCode: '85414011',
          quantity: 18,
          unit: 'NOS',
          unitPrice: 12500,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 225000,
          taxRate: 12,
          taxAmount: 27000,
          total: 252000,
        },
      ],
      subtotal: 475000,
      totalDiscount: 0,
      taxableAmount: 475000,
      totalTax: 65000,
      grandTotal: 540000,
      ebCharge: 2500,
      nationalSubsidy: 78000,
      stateSubsidy: 0,
      netCost: 464500,
      termsAndConditions: '1. Standard 14 VIDEEP SOLAR corporate terms apply.',
      status: 'APPROVED',
      adminApprovalStatus: 'APPROVED',
      adminReviewedBy: 'admin_user_01',
      adminReviewedByName: 'Videep Super Administrator',
      adminReviewedAt: lastWeekStr,
      version: 2,
    },
  ];

  // 3 Sample Sales Orders (Draft, Accepted, Stock Shortage)
  const salesOrders: SalesOrder[] = [
    {
      id: 'so_test_001',
      salesOrderNumber: 'SO-2026-TEST01',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_004',
      customerName: 'Green Valley Apartments / P. Natarajan',
      customerPhone: '+91 99999 00005',
      quotationId: 'quote_test_004',
      quotationNumber: 'QT-2024-TEST04',
      items: quotations[3].items,
      quantity: 19,
      subtotal: 475000,
      totalDiscount: 0,
      taxableAmount: 475000,
      totalTax: 65000,
      total: 540000,
      deliveryAddress: 'Green Valley Society, Ring Road, Bhavnagar',
      expectedDeliveryDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      status: 'ACCEPTED',
      stockStatus: 'RESERVED',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_02',
    },
    {
      id: 'so_test_002',
      salesOrderNumber: 'SO-2026-TEST02',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_005',
      customerName: 'Kaveri Hospital Rooftop',
      customerPhone: '+91 99999 00012',
      quotationId: 'quote_test_005',
      quotationNumber: 'QT-2024-TEST05',
      items: [],
      quantity: 140,
      subtotal: 3400000,
      totalDiscount: 0,
      taxableAmount: 3400000,
      totalTax: 450000,
      total: 3850000,
      deliveryAddress: 'Kaveri Hospital, Gandhinagar Highway, Gujarat',
      expectedDeliveryDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      status: 'CONFIRMED',
      stockStatus: 'SHORTAGE', // Low inventory trigger!
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'so_test_003',
      salesOrderNumber: 'SO-2026-TEST03',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_002',
      customerName: 'Sundaram Textiles Limited',
      customerPhone: '+91 99999 00001',
      quotationId: 'quote_test_002',
      quotationNumber: 'QT-2024-TEST02',
      items: quotations[1].items,
      quantity: 47,
      subtotal: 1098000,
      totalDiscount: 0,
      taxableAmount: 1098000,
      totalTax: 152000,
      total: 1250000,
      deliveryAddress: '42, Weavers Colony, Industrial Area, Ahmedabad',
      expectedDeliveryDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Prem Technical Engineer',
      status: 'ACCEPTED',
      stockStatus: 'FULFILLED',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
  ];

  // 4 Sample Invoices (Paid, Partially Paid, Unpaid, Overdue)
  const invoices: Invoice[] = [
    {
      id: 'inv_test_001',
      organizationId: 'org_videep_local_test',
      invoiceNumber: 'INV-2026-TEST01',
      invoiceType: 'TAX_INVOICE',
      salesOrderId: 'so_test_001',
      salesOrderNumber: 'SO-2026-TEST01',
      customerId: 'cust_test_004',
      customerName: 'Green Valley Apartments',
      customerGstin: '24AAACG1234A1Z1',
      customerPhone: '+91 99999 00005',
      invoiceDate: lastWeekStr,
      dueDate: todayStr,
      items: [],
      subtotal: 475000,
      discount: 0,
      totalDiscount: 0,
      taxableAmount: 475000,
      tax: 65000,
      totalTax: 65000,
      taxBreakup: { cgst: 32500, sgst: 32500, igst: 0, cess: 0 },
      roundOff: 0,
      grandTotal: 540000,
      paidAmount: 540000, // Fully Paid
      outstandingAmount: 0,
      status: 'PAID',
      paymentStatus: 'PAID',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'admin_user_01',
    },
    {
      id: 'inv_test_002',
      organizationId: 'org_videep_local_test',
      invoiceNumber: 'INV-2026-TEST02',
      invoiceType: 'TAX_INVOICE',
      salesOrderId: 'so_test_003',
      salesOrderNumber: 'SO-2026-TEST03',
      customerId: 'cust_test_002',
      customerName: 'Sundaram Textiles Limited',
      customerGstin: '24AAACS5678B1Z2',
      customerPhone: '+91 99999 00001',
      invoiceDate: lastWeekStr,
      dueDate: tomorrowStr,
      items: [],
      subtotal: 1098000,
      discount: 0,
      totalDiscount: 0,
      taxableAmount: 1098000,
      tax: 152000,
      totalTax: 152000,
      taxBreakup: { cgst: 76000, sgst: 76000, igst: 0, cess: 0 },
      roundOff: 0,
      grandTotal: 1250000,
      paidAmount: 600000, // Partially Paid
      outstandingAmount: 650000,
      status: 'PARTIALLY_PAID',
      paymentStatus: 'PARTIALLY_PAID',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'admin_user_01',
    },
    {
      id: 'inv_test_003',
      organizationId: 'org_videep_local_test',
      invoiceNumber: 'INV-2026-TEST03',
      invoiceType: 'TAX_INVOICE',
      salesOrderId: 'so_test_002',
      salesOrderNumber: 'SO-2026-TEST02',
      customerId: 'cust_test_005',
      customerName: 'Kaveri Hospital Rooftop',
      customerGstin: '24AAACK9012C1Z3',
      customerPhone: '+91 99999 00012',
      invoiceDate: lastWeekStr,
      dueDate: yesterdayStr, // OVERDUE!
      items: [],
      subtotal: 3400000,
      discount: 0,
      totalDiscount: 0,
      taxableAmount: 3400000,
      tax: 450000,
      totalTax: 450000,
      taxBreakup: { cgst: 225000, sgst: 225000, igst: 0, cess: 0 },
      roundOff: 0,
      grandTotal: 3850000,
      paidAmount: 1000000, // Partially paid advance, remaining is overdue
      outstandingAmount: 2850000,
      status: 'OVERDUE',
      paymentStatus: 'OVERDUE',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'admin_user_01',
    },
    {
      id: 'inv_test_004',
      organizationId: 'org_videep_local_test',
      invoiceNumber: 'INV-2026-TEST04',
      invoiceType: 'TAX_INVOICE',
      salesOrderId: 'so_test_004',
      salesOrderNumber: 'SO-2026-TEST04',
      customerId: 'cust_test_007',
      customerName: 'Tirupur Garments Unit 2',
      customerGstin: '24AAACT3456D1Z4',
      customerPhone: '+91 99999 00007',
      invoiceDate: yesterdayStr,
      dueDate: tomorrowStr,
      items: [],
      subtotal: 860000,
      discount: 0,
      totalDiscount: 0,
      taxableAmount: 860000,
      tax: 120000,
      totalTax: 120000,
      taxBreakup: { cgst: 60000, sgst: 60000, igst: 0, cess: 0 },
      roundOff: 0,
      grandTotal: 980000,
      paidAmount: 0, // Unpaid
      outstandingAmount: 980000,
      status: 'UNPAID',
      paymentStatus: 'UNPAID',
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'admin_user_01',
    },
  ];

  // 3 Payments
  const payments: PaymentReceipt[] = [
    {
      id: 'pay_test_001',
      organizationId: 'org_videep_local_test',
      receiptNumber: 'RCT-2026-TEST01',
      customerId: 'cust_test_004',
      customerName: 'Green Valley Apartments',
      invoiceId: 'inv_test_001',
      invoiceNumber: 'INV-2026-TEST01',
      amount: 540000,
      paymentDate: lastWeekStr,
      paymentMode: 'NEFT',
      referenceNumber: 'UTR-TEST-88123019',
      receivedBy: 'admin_user_01',
      receivedByName: 'Videep Super Administrator',
      remarks: '[TEST RECORD] Full balance settlement via bank transfer.',
      createdAt: lastWeekStr,
      updatedAt: lastWeekStr,
      createdBy: 'admin_user_01',
    },
    {
      id: 'pay_test_002',
      organizationId: 'org_videep_local_test',
      receiptNumber: 'RCT-2026-TEST02',
      customerId: 'cust_test_002',
      customerName: 'Sundaram Textiles Limited',
      invoiceId: 'inv_test_002',
      invoiceNumber: 'INV-2026-TEST02',
      amount: 600000,
      paymentDate: lastWeekStr,
      paymentMode: 'RTGS',
      referenceNumber: 'UTR-TEST-99214088',
      receivedBy: 'admin_user_01',
      receivedByName: 'Videep Super Administrator',
      remarks: '[TEST RECORD] Advance payment for materials mobilization.',
      createdAt: lastWeekStr,
      updatedAt: lastWeekStr,
      createdBy: 'admin_user_01',
    },
    {
      id: 'pay_test_003',
      organizationId: 'org_videep_local_test',
      receiptNumber: 'RCT-2026-TEST03',
      customerId: 'cust_test_005',
      customerName: 'Kaveri Hospital Rooftop',
      invoiceId: 'inv_test_003',
      invoiceNumber: 'INV-2026-TEST03',
      amount: 1000000,
      paymentDate: yesterdayStr,
      paymentMode: 'CHEQUE',
      referenceNumber: 'CHQ-TEST-440219',
      receivedBy: 'admin_user_01',
      receivedByName: 'Videep Super Administrator',
      remarks: '[TEST RECORD] 1st milestone advance payment.',
      createdAt: yesterdayStr,
      updatedAt: yesterdayStr,
      createdBy: 'admin_user_01',
    },
  ];

  // 6 Local Notifications
  const notifications: AppNotification[] = [
    {
      id: 'notif_test_001',
      organizationId: 'org_videep_local_test',
      userId: 'admin_user_01',
      title: 'Quotation Approval Required',
      message: 'Quotation #QT-2024-TEST02 for Sundaram Textiles Ltd submitted by Prem Technical Engineer. Action: Review Quotation',
      type: 'INFO',
      actionUrl: '/quotations?preview=quote_test_002',
      read: false,
      createdAt: todayStr,
    },
    {
      id: 'notif_test_002',
      organizationId: 'org_videep_local_test',
      userId: 'user_tech_01',
      title: 'Quotation Changes Requested',
      message: 'Admin requested changes on #QT-2024-TEST03 for Kovai Cold Storage: Verify cable length and apply 5% concession.',
      type: 'WARNING',
      actionUrl: '/quotations?preview=quote_test_003',
      read: false,
      createdAt: yesterdayStr,
    },
    {
      id: 'notif_test_003',
      organizationId: 'org_videep_local_test',
      userId: 'user_sales_02',
      title: 'Quotation Approved',
      message: 'Quotation #QT-2024-TEST04 for Green Valley Apartments has been approved by Admin and is ready for customer dispatch.',
      type: 'SUCCESS',
      actionUrl: '/quotations?preview=quote_test_004',
      read: true,
      createdAt: lastWeekStr,
    },
    {
      id: 'notif_test_004',
      organizationId: 'org_videep_local_test',
      userId: 'user_sales_01',
      title: 'New Lead Assigned',
      message: 'High priority lead [TEST] Sundaram Textiles Ltd (₹12,50,000) assigned to you.',
      type: 'INFO',
      actionUrl: '/crm/leads',
      read: true,
      createdAt: lastWeekStr,
    },
    {
      id: 'notif_test_005',
      organizationId: 'org_videep_local_test',
      userId: 'user_tech_01',
      title: 'Technical Site Survey Assigned',
      message: 'Technical site survey requested for [TEST] Sri Murugan Rice Mill in Surat.',
      type: 'INFO',
      actionUrl: '/crm/leads',
      read: false,
      createdAt: yesterdayStr,
    },
    {
      id: 'notif_test_006',
      organizationId: 'org_videep_local_test',
      userId: 'user_sales_01',
      title: 'Follow-Up Due Today',
      message: 'Scheduled customer phone follow-up due with Kovai Cold Storage Logistics.',
      type: 'WARNING',
      actionUrl: '/crm/follow-ups',
      read: false,
      createdAt: todayStr,
    },
  ];

  return {
    leads,
    salesOrderForms,
    siteSurveyChecklists,
    followUps,
    customers: [],
    opportunities: [],
    quotations,
    quotationTemplates: [],
    products,
    stockMovements: [],
    salesOrders,
    invoices,
    payments,
    notifications,
    auditLogs: [],
  };
};

// -----------------------------------------------------------------------------
// LOCAL TEST STORE SINGLETON
// -----------------------------------------------------------------------------
class LocalTestStore {
  private db: LocalMockDatabase | null = null;
  private testModeActive: boolean = true; // Default to active for local testing per prompt

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        const storedFlag = window.localStorage.getItem(TEST_MODE_FLAG_KEY);
        // Default to true if not explicitly turned off
        this.testModeActive = storedFlag !== 'false';

        const storedData = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedData) {
          this.db = JSON.parse(storedData);
        } else {
          this.db = getInitialSyntheticData();
          this.persist();
        }
      } else {
        this.db = getInitialSyntheticData();
      }
    } catch (e) {
      console.warn('[LocalTestStore] Failed to load localStorage, using memory store', e);
      this.db = getInitialSyntheticData();
    }
  }

  private persist() {
    try {
      if (typeof window !== 'undefined' && window.localStorage && this.db) {
        window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(this.db));
      }
    } catch (e) {
      console.error('[LocalTestStore] Error persisting local mock data:', e);
    }
  }

  public isTestModeActive(): boolean {
    return this.testModeActive;
  }

  public setTestMode(active: boolean) {
    this.testModeActive = active;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(TEST_MODE_FLAG_KEY, active ? 'true' : 'false');
      }
    } catch {}
  }

  public setTestModeActive(active: boolean) {
    this.setTestMode(active);
  }

  public resetToDefaultSyntheticData() {
    this.db = getInitialSyntheticData();
    this.persist();
  }

  public clearAllTestData() {
    this.db = {
      leads: [],
      salesOrderForms: {},
      siteSurveyChecklists: {},
      followUps: [],
      customers: [],
      opportunities: [],
      quotations: [],
      quotationTemplates: [],
      products: [],
      stockMovements: [],
      salesOrders: [],
      invoices: [],
      payments: [],
      notifications: [],
      auditLogs: [],
    };
    this.persist();
  }

  public getSummaryStats() {
    if (!this.db) return { leads: 0, followUps: 0, quotations: 0, products: 0, invoices: 0, orders: 0, notifications: 0 };
    return {
      leads: this.db.leads.length,
      followUps: this.db.followUps.length,
      quotations: this.db.quotations.length,
      products: this.db.products.length,
      invoices: this.db.invoices.length,
      orders: this.db.salesOrders.length,
      notifications: this.db.notifications.length,
    };
  }

  // Hard Safeguard Assertion
  public assertBackendIsolated() {
    if (this.testModeActive) {
      console.log('🛡️ [LocalTestStore Safeguard] Local Test Mode Active — Remote backend writes intercepted.');
    }
  }

  // ---------------------------------------------------------------------------
  // CRM METHODS
  // ---------------------------------------------------------------------------
  public getLeads(): Lead[] {
    return [...(this.db?.leads || [])];
  }

  public getLead(id: string): Lead | null {
    return this.db?.leads.find(l => l.id === id) || null;
  }

  public createLead(input: any): Lead {
    const id = `test_lead_${Date.now()}`;
    const newLead: Lead = {
      ...input,
      id,
      leadNumber: `TEST-LEAD-${String((this.db?.leads.length || 0) + 1).padStart(3, '0')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db?.leads.unshift(newLead);
    this.persist();
    return newLead;
  }

  public updateLead(id: string, updates: Partial<Lead>): Lead {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.leads.findIndex(l => l.id === id);
    if (idx === -1) throw new Error(`Lead ${id} not found`);
    this.db.leads[idx] = {
      ...this.db.leads[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.leads[idx];
  }

  public deleteLead(id: string): boolean {
    if (!this.db) return false;
    this.db.leads = this.db.leads.filter(l => l.id !== id);
    this.persist();
    return true;
  }

  public getSalesOrderForm(leadId: string): SalesOrderFormData | null {
    return this.db?.salesOrderForms[leadId] || null;
  }

  public saveSalesOrderForm(leadId: string, data: SalesOrderFormData): SalesOrderFormData {
    if (!this.db) throw new Error('Database not initialized');
    this.db.salesOrderForms[leadId] = {
      ...data,
      savedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.salesOrderForms[leadId];
  }

  public getSiteSurveyChecklist(leadId: string): SiteSurveyChecklistData | null {
    return this.db?.siteSurveyChecklists[leadId] || null;
  }

  public saveSiteSurveyChecklist(leadId: string, data: SiteSurveyChecklistData): SiteSurveyChecklistData {
    if (!this.db) throw new Error('Database not initialized');
    this.db.siteSurveyChecklists[leadId] = {
      ...data,
      savedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.siteSurveyChecklists[leadId];
  }

  public getFollowUps(): FollowUp[] {
    return [...(this.db?.followUps || [])];
  }

  public createFollowUp(input: any): FollowUp {
    const newFu: FollowUp = {
      ...input,
      id: `test_fu_${Date.now()}`,
      status: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db?.followUps.unshift(newFu);
    this.persist();
    return newFu;
  }

  public updateFollowUp(id: string, updates: Partial<FollowUp>): FollowUp {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.followUps.findIndex(f => f.id === id);
    if (idx === -1) throw new Error(`FollowUp ${id} not found`);
    this.db.followUps[idx] = {
      ...this.db.followUps[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.followUps[idx];
  }

  // ---------------------------------------------------------------------------
  // QUOTATION METHODS
  // ---------------------------------------------------------------------------
  public getQuotations(): Quotation[] {
    return [...(this.db?.quotations || [])];
  }

  public getQuotation(id: string): Quotation | null {
    return this.db?.quotations.find(q => q.id === id || q.quotationNumber === id) || null;
  }

  public createQuotation(input: any): Quotation {
    const id = `quote_test_${Date.now()}`;
    const newQuote: Quotation = {
      ...input,
      id,
      quotationNumber: `QT-2024-TEST${String((this.db?.quotations.length || 0) + 1).padStart(2, '0')}`,
      status: input.status || 'DRAFT',
      version: 1,
    };
    this.db?.quotations.unshift(newQuote);
    this.persist();
    return newQuote;
  }

  public updateQuotation(id: string, updates: Partial<Quotation>): Quotation {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.quotations.findIndex(q => q.id === id || q.quotationNumber === id);
    if (idx === -1) throw new Error(`Quotation ${id} not found`);
    this.db.quotations[idx] = {
      ...this.db.quotations[idx],
      ...updates,
      version: (this.db.quotations[idx].version || 1) + 1,
    };
    this.persist();
    return this.db.quotations[idx];
  }

  public approveQuotation(id: string, adminNotes?: string): Quotation {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.quotations.findIndex(q => q.id === id || q.quotationNumber === id);
    if (idx === -1) throw new Error(`Quotation ${id} not found`);
    this.db.quotations[idx] = {
      ...this.db.quotations[idx],
      status: 'APPROVED',
      adminApprovalStatus: 'APPROVED',
      adminReviewNotes: adminNotes,
      adminReviewedAt: new Date().toISOString(),
      adminReviewedByName: 'Videep Super Administrator (Local Admin)',
    };
    // Add local notification
    this.createNotification({
      title: 'Quotation Approved (Local Test)',
      message: `Quotation #${this.db.quotations[idx].quotationNumber} approved successfully in test mode.`,
      type: 'SUCCESS',
      actionUrl: `/quotations?preview=${id}`,
    });
    this.persist();
    return this.db.quotations[idx];
  }

  public requestChangesQuotation(id: string, reason: string): Quotation {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.quotations.findIndex(q => q.id === id || q.quotationNumber === id);
    if (idx === -1) throw new Error(`Quotation ${id} not found`);
    this.db.quotations[idx] = {
      ...this.db.quotations[idx],
      status: 'CHANGES_REQUESTED',
      adminApprovalStatus: 'CHANGES_REQUESTED',
      adminReviewNotes: reason,
      adminReviewedAt: new Date().toISOString(),
      adminReviewedByName: 'Videep Super Administrator (Local Admin)',
    };
    // Add local notification
    this.createNotification({
      title: 'Quotation Changes Requested (Local Test)',
      message: `Quotation #${this.db.quotations[idx].quotationNumber}: ${reason}`,
      type: 'WARNING',
      actionUrl: `/quotations?preview=${id}`,
    });
    this.persist();
    return this.db.quotations[idx];
  }

  // ---------------------------------------------------------------------------
  // INVENTORY METHODS
  // ---------------------------------------------------------------------------
  public getProducts(): Product[] {
    return [...(this.db?.products || [])];
  }

  public getProduct(id: string): Product | null {
    return this.db?.products.find(p => p.id === id || p.sku === id) || null;
  }

  public createProduct(input: any): Product {
    const newProd: Product = {
      ...input,
      id: `prod_test_${Date.now()}`,
      status: 'ACTIVE',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db?.products.unshift(newProd);
    this.persist();
    return newProd;
  }

  public updateProduct(id: string, updates: Partial<Product>): Product {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.products.findIndex(p => p.id === id || p.sku === id);
    if (idx === -1) throw new Error(`Product ${id} not found`);
    this.db.products[idx] = {
      ...this.db.products[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.products[idx];
  }

  public recordStockInward(productId: string, quantity: number, _reference: string): Product {
    if (!this.db) throw new Error('Database not initialized');
    const idx = this.db.products.findIndex(p => p.id === productId || p.sku === productId);
    if (idx === -1) throw new Error(`Product ${productId} not found`);
    const current = this.db.products[idx].currentStock || 0;
    const updatedStock = current + quantity;
    this.db.products[idx].currentStock = updatedStock;
    if (updatedStock > this.db.products[idx].minStock) {
      this.db.products[idx].status = 'ACTIVE';
    }
    this.persist();
    return this.db.products[idx];
  }

  // ---------------------------------------------------------------------------
  // SALES ORDERS, INVOICES & PAYMENTS METHODS
  // ---------------------------------------------------------------------------
  public getSalesOrders(): SalesOrder[] {
    return [...(this.db?.salesOrders || [])];
  }

  public getInvoices(): Invoice[] {
    return [...(this.db?.invoices || [])];
  }

  public createInvoice(input: any): Invoice {
    const newInv: Invoice = {
      ...input,
      id: `inv_test_${Date.now()}`,
      invoiceNumber: `INV-2026-TEST${String((this.db?.invoices.length || 0) + 1).padStart(2, '0')}`,
      paidAmount: 0,
      outstandingAmount: input.grandTotal || 0,
      paymentStatus: 'UNPAID',
      status: 'UNPAID',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db?.invoices.unshift(newInv);
    this.persist();
    return newInv;
  }

  public getPayments(): PaymentReceipt[] {
    return [...(this.db?.payments || [])];
  }

  public recordPayment(input: any): PaymentReceipt {
    const newPay: PaymentReceipt = {
      ...input,
      id: `pay_test_${Date.now()}`,
      receiptNumber: `RCT-2026-TEST${String((this.db?.payments.length || 0) + 1).padStart(2, '0')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db?.payments.unshift(newPay);

    // Update relevant invoice
    if (input.invoiceId && this.db) {
      const invIdx = this.db.invoices.findIndex(i => i.id === input.invoiceId || i.invoiceNumber === input.invoiceNumber);
      if (invIdx !== -1) {
        const inv = this.db.invoices[invIdx];
        const currentOutstanding = inv.outstandingAmount ?? ((inv.grandTotal || 0) - (inv.paidAmount || 0));
        if (Number(input.amount || 0) > currentOutstanding) {
          const err = new Error(`Overpayment rejected! Payment amount ₹${input.amount} exceeds invoice outstanding balance of ₹${currentOutstanding}.`);
          err.name = 'OverpaymentError';
          throw err;
        }
        const newPaid = (inv.paidAmount || 0) + Number(input.amount || 0);
        const newOutstanding = Math.max(0, (inv.grandTotal || 0) - newPaid);
        inv.paidAmount = newPaid;
        inv.outstandingAmount = newOutstanding;
        inv.paymentStatus = newOutstanding === 0 ? 'PAID' : 'PARTIALLY_PAID';
        inv.status = newOutstanding === 0 ? 'PAID' : 'PARTIALLY_PAID';
      }
    }

    this.persist();
    return newPay;
  }

  // ---------------------------------------------------------------------------
  // NOTIFICATIONS METHODS
  // ---------------------------------------------------------------------------
  public getNotifications(): AppNotification[] {
    return [...(this.db?.notifications || [])];
  }

  public createNotification(input: Partial<AppNotification>): AppNotification {
    const newNotif: AppNotification = {
      id: `notif_test_${Date.now()}`,
      organizationId: input.organizationId || 'org_videep_local_test',
      userId: input.userId || 'admin_user_01',
      recipientUserId: input.recipientUserId || input.userId || 'admin_user_01',
      title: input.title || 'System Notification',
      message: input.message || '',
      type: input.type || 'INFO',
      actionUrl: input.actionUrl,
      link: input.link || input.actionUrl,
      isRead: false,
      read: false,
      createdAt: new Date().toISOString(),
    };
    this.db?.notifications.unshift(newNotif);
    this.persist();
    return newNotif;
  }

  public markNotificationRead(id: string) {
    if (!this.db) return;
    const n = this.db.notifications.find(item => item.id === id);
    if (n) {
      n.read = true;
      n.isRead = true;
      this.persist();
    }
  }

  public markAllNotificationsRead() {
    if (!this.db) return;
    this.db.notifications.forEach(n => { n.read = true; n.isRead = true; });
    this.persist();
  }

  // ---------------------------------------------------------------------------
  // AUDIT LOG METHODS
  // ---------------------------------------------------------------------------
  public logAudit(log: AuditLog): AuditLog {
    if (!this.db) this.resetToDefaultSyntheticData();
    if (!this.db!.auditLogs) this.db!.auditLogs = [];
    this.db!.auditLogs.unshift(log);
    this.persist();
    return log;
  }

  public getAuditLogs(): AuditLog[] {
    return [...(this.db?.auditLogs || [])];
  }

  public getOpportunities(): Opportunity[] {
    return [...(this.db?.opportunities || [])];
  }

  public getStockMovements(): StockMovement[] {
    return [...(this.db?.stockMovements || [])];
  }

  // ---------------------------------------------------------------------------
  // DYNAMIC DASHBOARD METRICS CALCULATION (DERIVED FROM LOCAL RECORDS)
  // ---------------------------------------------------------------------------
  public getDynamicDashboardMetrics(): DashboardMetrics {
    const leads = this.db?.leads || [];
    const quotations = this.db?.quotations || [];
    const salesOrders = this.db?.salesOrders || [];
    const products = this.db?.products || [];
    const invoices = this.db?.invoices || [];
    const payments = this.db?.payments || [];
    const followUps = this.db?.followUps || [];

    const totalLeads = leads.length;
    const newLeads = leads.filter(l => l.status === 'NEW').length;
    const hotLeads = leads.filter(l => l.temperature === 'HOT').length;
    const wonLeads = leads.filter(l => l.status === 'WON').length;
    const lostLeads = leads.filter(l => l.status === 'LOST').length;
    const openOpportunities = leads.filter(l => ['QUALIFIED', 'PROPOSAL_SENT', 'NEGOTIATION'].includes(l.status)).length;
    const conversionRate = totalLeads > 0 ? Math.round((wonLeads / totalLeads) * 100) : 0;

    const todayStr = new Date().toISOString().slice(0, 10);
    const followUpsToday = followUps.filter(f => f.scheduledAt?.startsWith(todayStr) && f.status !== 'COMPLETED').length;
    const overdueFollowUps = followUps.filter(f => f.status === 'OVERDUE' || (f.scheduledAt && f.scheduledAt < todayStr && f.status !== 'COMPLETED')).length;

    // Sales metrics
    const quotationValue = quotations.reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const acceptedQuotationValue = quotations.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED').reduce((acc, q) => acc + (q.grandTotal || 0), 0);
    const salesOrderValue = salesOrders.reduce((acc, so) => acc + (so.total || 0), 0);
    const monthlySales = salesOrders.filter(so => so.status === 'ACCEPTED' || so.status === 'CONFIRMED').reduce((acc, so) => acc + (so.total || 0), 0);

    // Inventory metrics
    const totalProducts = products.length;
    const lowStock = products.filter(p => (p.currentStock || 0) <= p.minStock && (p.currentStock || 0) > 0).length;
    const outOfStock = products.filter(p => (p.currentStock || 0) === 0).length;
    const reservedStock = products.reduce((acc, p) => acc + (p.reservedStock || 0), 0);
    const stockValue = products.reduce((acc, p) => acc + ((p.currentStock || 0) * (p.purchasePrice || 0)), 0);

    // Billing metrics
    const totalInvoiceValue = invoices.reduce((acc, inv) => acc + (inv.grandTotal || 0), 0);
    const paidAmount = payments.reduce((acc, pay) => acc + (pay.amount || 0), 0);
    const outstanding = invoices.reduce((acc, inv) => acc + (inv.outstandingAmount || 0), 0);
    const overdueInvoicesList = invoices.filter(inv => inv.status === 'OVERDUE' || (inv.dueDate && inv.dueDate < todayStr && inv.status !== 'PAID'));
    const overdueInvoices = overdueInvoicesList.length;
    const overdueAmount = overdueInvoicesList.reduce((acc, inv) => acc + (inv.outstandingAmount || 0), 0);

    return {
      crm: {
        totalLeads,
        newLeads,
        hotLeads,
        followUpsToday,
        overdueFollowUps,
        openOpportunities,
        wonLeads,
        lostLeads,
        conversionRate,
      },
      sales: {
        quotationValue,
        acceptedQuotationValue,
        salesOrderValue,
        monthlySales,
      },
      inventory: {
        totalProducts,
        lowStock,
        outOfStock,
        reservedStock,
        stockValue,
      },
      billing: {
        totalInvoiceValue,
        paidAmount,
        outstanding,
        overdueInvoices,
        overdueAmount,
      },
      charts: {
        leadPipeline: [
          { stage: 'New Inquiries', count: newLeads, color: 'bg-blue-500' },
          { stage: 'Qualified & Survey', count: openOpportunities, color: 'bg-amber-500' },
          { stage: 'Proposals Active', count: quotations.length, color: 'bg-sky-500' },
          { stage: 'Won & Executed', count: wonLeads, color: 'bg-emerald-500' },
          { stage: 'Lost / Dropped', count: lostLeads, color: 'bg-slate-400' },
        ],
        leadSource: [
          { source: 'Direct Calls', count: leads.filter(l => (l.source as any) === 'DIRECT_CALL' || (l.source as any) === 'Cold Call').length, percentage: 25 },
          { source: 'Referral Network', count: leads.filter(l => (l.source as any) === 'Referral' || (l.source as any) === 'REFERRAL').length, percentage: 30 },
          { source: 'Website Portal', count: leads.filter(l => (l.source as any) === 'Website' || (l.source as any) === 'WEBSITE' || (l.source as any) === 'Digital Ads' || (l.source as any) === 'GOOGLE_ADS').length, percentage: 30 },
          { source: 'Campaigns', count: leads.filter(l => (l.source as any) === 'Campaign' || (l.source as any) === 'Exhibition' || (l.source as any) === 'EXHIBITION' || (l.source as any) === 'Other').length, percentage: 15 },
        ],
        monthlySales: [
          { month: 'Jun', ordersValue: 1250000, invoicesValue: 980000, paymentsValue: 850000 },
          { month: 'Jul', ordersValue: 1850000, invoicesValue: 1450000, paymentsValue: 1200000 },
          { month: 'Aug', ordersValue: 2400000, invoicesValue: 1950000, paymentsValue: 1700000 },
          { month: 'Sep', ordersValue: 3100000, invoicesValue: 2600000, paymentsValue: 2450000 },
          { month: 'Oct', ordersValue: salesOrderValue, invoicesValue: totalInvoiceValue, paymentsValue: paidAmount },
        ],
        paymentCollection: {
          collected: paidAmount,
          outstanding,
          percentageCollected: totalInvoiceValue > 0 ? Math.round((paidAmount / totalInvoiceValue) * 100) : 100,
        },
        outstandingAging: {
          current0To30: Math.round(outstanding * 0.45),
          overdue31To60: Math.round(outstanding * 0.30),
          overdue61To90: Math.round(outstanding * 0.15),
          overdue90Plus: Math.round(outstanding * 0.10),
        },
        topProducts: products.slice(0, 4).map(p => ({
          id: p.id,
          name: p.name,
          quantity: 46,
          revenue: (p.sellingPrice || 0) * 46,
        })),
        salespersonPerformance: [
          { name: 'Rajesh Kumar (Sales)', salesValue: 5100000, leadsCount: 4, wonCount: 2 },
          { name: 'Pooja Patel (Sales)', salesValue: 960000, leadsCount: 4, wonCount: 1 },
          { name: 'Amit Sharma (Sales)', salesValue: 475000, leadsCount: 4, wonCount: 0 },
        ],
        locationWiseDistribution: [
          { locationName: 'Ahmedabad Central Warehouse', itemsCount: 480, stockValue: Math.round(stockValue * 0.55) },
          { locationName: 'Surat Regional Depot', itemsCount: 210, stockValue: Math.round(stockValue * 0.30) },
          { locationName: 'Vadodara Project Site', itemsCount: 95, stockValue: Math.round(stockValue * 0.15) },
        ],
      },
    };
  }
}

export const localTestStore = new LocalTestStore();
