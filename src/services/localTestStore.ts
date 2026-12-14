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
  PaymentReceipt,
  Dispatch
} from '../types/billing.types';
import type { Product, StockMovement, Location } from '../types/inventory.types';
import { STANDARD_VIDEEP_41_BOM_ITEMS } from '../config/bomConfig';
import type { AppNotification } from '../types/notification.types';
import type { AuditLog } from '../types/audit.types';
import { DEFAULT_ROLE_PERMISSIONS } from '../types/auth.types';
import type { UserProfile, RoleDefinition, Organization, SystemRole, PermissionKey } from '../types/auth.types';
import type { DashboardMetrics } from './analyticsService';

const LOCAL_STORAGE_KEY = 'videep_clean_store_v5';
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
  locations: Location[];
  salesOrders: SalesOrder[];
  dispatches: Dispatch[];
  invoices: Invoice[];
  payments: PaymentReceipt[];
  notifications: AppNotification[];
  auditLogs: AuditLog[];
  users: UserProfile[];
  roles: RoleDefinition[];
  organization: Organization;
}

export const getInitialSyntheticUsers = (
  todayStr: string = new Date().toISOString().slice(0, 10),
  lastWeekStr: string = new Date(Date.now() - 7 * 86400000).toISOString().slice(0, 10),
  lastMonthStr: string = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10)
): UserProfile[] => [
    {
      uid: 'lyhwgeaxHVGuYgoKm0u',
      id: 'lyhwgeaxHVGuYgoKm0u',
      organizationId: 'org_videep_local_test',
      name: 'Videep Super Administrator',
      displayName: 'Videep Super Administrator',
      email: 'admin@videepsolar.com',
      phone: '+91 98250 12345',
      phoneNumber: '+91 98250 12345',
      roleId: 'role_admin',
      role: 'ADMIN',
      active: true,
      status: 'ACTIVE',
      levelName: 'Administrator Level',
      regexRule: '/admin/',
      isTeamMember: false,
      createdAt: lastMonthStr,
      updatedAt: todayStr,
    },
    {
      uid: 'o173rJuHXLtk5ykoLY',
      id: 'o173rJuHXLtk5ykoLY',
      organizationId: 'org_videep_local_test',
      name: 'sreeduvarakarajendran',
      displayName: 'sreeduvarakarajendran',
      email: 'sreeduvarakarajendran@gmail.com',
      phone: '+91 98250 12345',
      phoneNumber: '+91 98250 12345',
      roleId: 'role_admin',
      role: 'ADMIN',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Default)',
      regexRule: 'manual',
      isTeamMember: false,
      createdAt: lastMonthStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_acc_org_videe',
      id: 'user_acc_org_videe',
      organizationId: 'org_videep_local_test',
      name: 'Sunil Mehta',
      displayName: 'Sunil Mehta',
      email: 'sunil.acc@videepsolar.com',
      phone: '+91 98251 00004',
      phoneNumber: '+91 98251 00004',
      roleId: 'role_accounts',
      role: 'ACCOUNTS',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Default)',
      regexRule: 'manual',
      isTeamMember: false,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_inv_org_videe',
      id: 'user_inv_org_videe',
      organizationId: 'org_videep_local_test',
      name: 'Vikram Desai',
      displayName: 'Vikram Desai',
      email: 'vikram.inv@videepsolar.com',
      phone: '+91 98251 00003',
      phoneNumber: '+91 98251 00003',
      roleId: 'role_inventory',
      role: 'INVENTORY',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Default)',
      regexRule: 'manual',
      isTeamMember: false,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_sales_org_vid',
      id: 'user_sales_org_vid',
      organizationId: 'org_videep_local_test',
      name: 'Rahul Sharma',
      displayName: 'Rahul Sharma',
      email: 'rahul.sales@videepsolar.com',
      phone: '+91 98251 00001',
      phoneNumber: '+91 98251 00001',
      roleId: 'role_sales',
      role: 'SALES',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Default)',
      regexRule: 'manual',
      isTeamMember: false,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_tech_org_vide',
      id: 'user_tech_org_vide',
      organizationId: 'org_videep_local_test',
      name: 'Priya Patel',
      displayName: 'Priya Patel',
      email: 'priya.tech@videepsolar.com',
      phone: '+91 98251 00002',
      phoneNumber: '+91 98251 00002',
      roleId: 'role_technical',
      role: 'TECHNICAL',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Default)',
      regexRule: 'manual',
      isTeamMember: false,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_staff_balravi',
      id: 'user_staff_balravi',
      organizationId: 'org_videep_local_test',
      name: 'Balravi',
      displayName: 'Balravi',
      email: 'balravi.operations@videepsolar.com',
      phone: '+91 98251 00011',
      phoneNumber: '+91 98251 00011',
      roleId: 'role_sales',
      role: 'SALES',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Operations)',
      regexRule: '/operation/',
      isTeamMember: true,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_staff_jeyanth',
      id: 'user_staff_jeyanth',
      organizationId: 'org_videep_local_test',
      name: 'Jeyanthi',
      displayName: 'Jeyanthi',
      email: 'jeyanthi.operations@videepsolar.com',
      phone: '+91 98251 00012',
      phoneNumber: '+91 98251 00012',
      roleId: 'role_sales',
      role: 'SALES',
      active: true,
      status: 'ACTIVE',
      levelName: 'Sales Level (Operations)',
      regexRule: '/operation/',
      isTeamMember: true,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_staff_admin_3',
      id: 'user_staff_admin_3',
      organizationId: 'org_videep_local_test',
      name: 'Admin',
      displayName: 'Admin',
      email: 'prabha.admin@videepsolar.com',
      phone: '+91 98251 00013',
      phoneNumber: '+91 98251 00013',
      roleId: 'role_admin',
      role: 'ADMIN',
      active: true,
      status: 'ACTIVE',
      levelName: 'Administrator Level',
      regexRule: '/admin/',
      isTeamMember: true,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
    {
      uid: 'user_staff_prem_4',
      id: 'user_staff_prem_4',
      organizationId: 'org_videep_local_test',
      name: 'Prem',
      displayName: 'Prem',
      email: 'prem.technical@videepsolar.com',
      phone: '+91 98251 00014',
      phoneNumber: '+91 98251 00014',
      roleId: 'role_technical',
      role: 'TECHNICAL',
      active: true,
      status: 'ACTIVE',
      levelName: 'Technical Level',
      regexRule: '/technical/',
      isTeamMember: true,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
    },
  ];

export const getInitialSyntheticRoles = (orgId: string = 'org_videep_local_test'): RoleDefinition[] => {
  const now = new Date().toISOString();
  const baseRoles: SystemRole[] = ['ADMIN', 'MANAGER', 'SALES', 'ACCOUNTS', 'INVENTORY', 'TECHNICAL'];
  return baseRoles.map((role) => ({
    id: `role_${role.toLowerCase()}`,
    organizationId: orgId,
    name: role,
    description: `${role} Role for Videep Solar Systems`,
    isSystemRole: true,
    permissions: [...(DEFAULT_ROLE_PERMISSIONS[role] || [])],
    createdAt: now,
    updatedAt: now,
  }));
};

export const getInitialSyntheticOrganization = (): Organization => ({
  id: 'org_videep_local_test',
  name: 'Videep Solar Systems Private Limited',
  legalName: 'Videep Solar Systems Pvt Ltd',
  gstin: '24AAACV1234F1Z8',
  pan: 'AAACV1234F',
  email: 'admin@videepsolar.com',
  phone: '+91 98250 12345',
  address: {
    street: 'Videep Solar House, Ring Road',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395002',
    country: 'India',
  },
  bankAccounts: [
    {
      id: 'bank_01',
      bankName: 'HDFC Bank',
      accountNumber: '50200012345678',
      ifscCode: 'HDFC0001234',
      branch: 'Ring Road, Surat',
      isPrimary: true,
    },
  ],
  subscription: {
    plan: 'ENTERPRISE',
    status: 'ACTIVE',
    maxUsers: 50,
    validUntil: '2028-12-31',
  },
  settings: {
    currency: 'INR',
    fiscalYearStartMonth: 4,
    solarSplitTaxEnabled: true,
    defaultStateCode: '24',
  },
  createdAt: '2024-04-01T00:00:00.000Z',
  updatedAt: new Date().toISOString(),
  createdBy: 'user_admin',
});

// -----------------------------------------------------------------------------
// INITIAL SYNTHETIC SOLAR DATASET DEFINITIONS
// -----------------------------------------------------------------------------
const getInitialSyntheticData = (): LocalMockDatabase => {
  const now = new Date();
  const todayStr = now.toISOString().slice(0, 10);
  const yesterdayStr = new Date(now.getTime() - 86400000).toISOString().slice(0, 10);
  const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().slice(0, 10);
  const lastWeekStr = new Date(now.getTime() - 7 * 86400000).toISOString().slice(0, 10);
  const lastMonthStr = new Date(now.getTime() - 30 * 86400000).toISOString().slice(0, 10);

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

  // 41 Standard Videep Installation BOM Products
  const standardBomProducts: Product[] = STANDARD_VIDEEP_41_BOM_ITEMS.map((item) => ({
    id: `prod_bom_${String(item.slNo).padStart(3, '0')}`,
    organizationId: 'org_videep_local_test',
    sku: item.sku,
    name: item.name,
    category: item.category,
    categoryId: `cat_${item.category.toLowerCase().replace(/[^a-z0-9]/g, '_')}`,
    description: item.description,
    unit: item.unit,
    purchasePrice: Math.round(item.unitPrice * 0.8),
    sellingPrice: item.unitPrice,
    taxRate: item.taxRate,
    minStock: 10,
    reorderLevel: 10,
    active: true,
    totalPhysicalStock: item.slNo === 1 ? 48 : (item.slNo === 2 ? 6 : 100),
    totalReservedStock: 0,
    totalAvailableStock: item.slNo === 1 ? 48 : (item.slNo === 2 ? 6 : 100),
    totalDamagedStock: 0,
    totalInTransitStock: 0,
    hsnCode: item.hsn,
    brand: item.name.includes('Adani') ? 'Adani' : (item.name.includes('Deye') ? 'Deye' : 'Videep Standard'),
    status: 'ACTIVE',
    createdAt: lastWeekStr,
    updatedAt: todayStr,
    createdBy: 'user_admin',
  }));

  const allProducts: Product[] = [...products, ...standardBomProducts];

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
      address: '42, Weavers Colony, Coimbatore Corporation',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641001',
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
      customerDisplayName: 'K. Murugan (Factory Manager)',
    },
    {
      id: 'test_lead_002',
      leadNumber: 'TEST-LEAD-002',
      organizationId: 'org_videep_local_test',
      contactPerson: 'S. Ramanathan (Owner)',
      companyName: '[TEST] Sri Murugan Rice Mill',
      phone: '+91 99999 00002',
      email: 'lead2_murugan@example.com',
      address: '15, Rice Mill Complex, GIDC, Surat',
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
      customerDisplayName: 'S. Ramanathan (Owner)',
    },
    {
      id: 'test_lead_003',
      leadNumber: 'TEST-LEAD-003',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. Anandhi Raj (Homeowner)',
      companyName: '[TEST] Anbu Illam Residential',
      phone: '+91 99999 00003',
      email: 'lead3_anandhi@example.com',
      address: '44, Gandhi Road, Anna Nagar, Chennai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600040',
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
      customerDisplayName: 'Dr. Anandhi Raj (Homeowner)',
    },
    {
      id: 'test_lead_004',
      leadNumber: 'TEST-LEAD-004',
      organizationId: 'org_videep_local_test',
      contactPerson: 'V. Sundaresan (Managing Director)',
      companyName: '[TEST] Kovai Cold Storage Logistics',
      phone: '+91 99999 00004',
      email: 'lead4_kovai@example.com',
      address: 'Ring Road, Logistics Hub, Madurai',
      city: 'Madurai',
      state: 'Tamil Nadu',
      pincode: '625001',
      source: 'Govt Subsidy Portal',
      productInterest: 'Commercial Solar PV',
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
      customerDisplayName: 'V. Sundaresan (Managing Director)',
    },
    {
      id: 'test_lead_005',
      leadNumber: 'TEST-LEAD-005',
      organizationId: 'org_videep_local_test',
      contactPerson: 'P. Natarajan (Society President)',
      companyName: '[TEST] Green Valley Apartments',
      phone: '+91 99999 00005',
      email: 'lead5_greenvalley@example.com',
      address: 'Green Valley Society, Bypass Road, Palani',
      city: 'Palani',
      state: 'Tamil Nadu',
      pincode: '624601',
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
      ebBill: '₹18,000/mo',
      requirement: '10 kWp Grid-Tied Solar System for common services',
      remarks: '[TEST RECORD] Project completed, commissioned and billed.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'P. Natarajan (Society President)',
    },
    {
      id: 'test_lead_006',
      leadNumber: 'TEST-LEAD-006',
      organizationId: 'org_videep_local_test',
      contactPerson: 'C. Mahesh (Director)',
      companyName: '[TEST] Ganesh Foundry Works',
      phone: '+91 99999 00006',
      email: 'lead6_ganesh@example.com',
      address: 'Plot 78, Pollachi Industrial Area, Pollachi',
      city: 'Pollachi',
      state: 'Tamil Nadu',
      pincode: '642001',
      source: 'Exhibition',
      productInterest: 'High-Capacity Solar Grid',
      status: 'LOST',
      temperature: 'COLD',
      priority: 'LOW',
      estimatedValue: 3200000,
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      ebBill: '₹1,10,000/mo',
      requirement: '75 kWp Industrial Solar Solution',
      remarks: '[TEST RECORD] Lost to competitor offering lower-tier equipment warranty.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'C. Mahesh (Director)',
    },
    {
      id: 'test_lead_007',
      leadNumber: 'TEST-LEAD-007',
      organizationId: 'org_videep_local_test',
      contactPerson: 'R. Velumani (Partner)',
      companyName: '[TEST] Tirupur Garments Unit 2',
      phone: '+91 99999 00007',
      email: 'lead7_tirupur@example.com',
      address: 'Hospital Road, Charing Cross, Ooty',
      city: 'Ooty',
      state: 'Tamil Nadu',
      pincode: '643001',
      source: 'Cold Call',
      productInterest: 'Rooftop Solar',
      status: 'CONTACTED',
      temperature: 'HOT',
      priority: 'MEDIUM',
      estimatedValue: 980000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_02',
      technicalEngineerName: 'Karan Joshi (Tech)',
      ebBill: '₹32,000/mo',
      requirement: '20 kWp Solar Rooftop installation',
      remarks: '[TEST RECORD] Follow-up call scheduled for next Monday.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'R. Velumani (Partner)',
    },
    {
      id: 'test_lead_008',
      leadNumber: 'TEST-LEAD-008',
      organizationId: 'org_videep_local_test',
      contactPerson: 'G. Krishnan (Proprietor)',
      companyName: '[TEST] Sri Radha Krishna Flour Mill',
      phone: '+91 99999 00008',
      email: 'lead8_radha@example.com',
      address: 'Avinashi Road, Peelamedu, Coimbatore',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641004',
      source: 'Referral',
      productInterest: 'Commercial Solar PV',
      status: 'QUALIFIED',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 620000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹22,000/mo',
      requirement: '12 kWp solar installation for flour mill machinery',
      remarks: '[TEST RECORD] Structural audit of roof completed; proposal preparation underway.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'G. Krishnan (Proprietor)',
    },
    {
      id: 'test_lead_009',
      leadNumber: 'TEST-LEAD-009',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. S. Preethi (Dentist)',
      companyName: '[TEST] Preethi Multi-Speciality Clinic',
      phone: '+91 99999 00009',
      email: 'lead9_preethi@example.com',
      address: 'Kilpauk Garden Road, Kilpauk, Chennai',
      city: 'Chennai',
      state: 'Tamil Nadu',
      pincode: '600010',
      source: 'Website',
      productInterest: 'Rooftop Solar - Commercial',
      status: 'NEW',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 290000,
      assignedTo: 'user_sales_03',
      assignedToName: 'Amit Sharma (Sales)',
      ebBill: '₹9,500/mo',
      requirement: '5 kWp On-Grid Solar System for dental equipment',
      remarks: '[TEST RECORD] Customer requested quotation via website portal inquiry.',
      createdDate: todayStr,
      createdAt: todayStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'Dr. S. Preethi (Dentist)',
    },
    {
      id: 'test_lead_010',
      leadNumber: 'TEST-LEAD-010',
      organizationId: 'org_videep_local_test',
      contactPerson: 'K. Balaji (Works Manager)',
      companyName: '[TEST] Royal Engineering Works',
      phone: '+91 99999 00010',
      email: 'lead10_royal@example.com',
      address: 'Gondal Road, Industrial Area, Rajkot',
      city: 'Rajkot',
      state: 'Gujarat',
      pincode: '360004',
      source: 'Walk-in',
      productInterest: 'Industrial Solar Plant',
      status: 'FOLLOW_UP',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 880000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹31,000/mo',
      requirement: '18 kWp On-Grid Solar Plant with bidirectional meter',
      remarks: '[TEST RECORD] Customer comparing return on investment vs grid tariff escalation.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'K. Balaji (Works Manager)',
    },
    {
      id: 'test_lead_011',
      leadNumber: 'TEST-LEAD-011',
      organizationId: 'org_videep_local_test',
      contactPerson: 'M. Senthil (Owner)',
      companyName: '[TEST] Senthil Polymer Industries',
      phone: '+91 99999 00011',
      email: 'lead11_senthil@example.com',
      address: 'Saravanampatti, Coimbatore',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      pincode: '641035',
      source: 'Cold Call',
      productInterest: 'Commercial Solar PV',
      status: 'CONTACTED',
      temperature: 'WARM',
      priority: 'MEDIUM',
      estimatedValue: 1450000,
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      technicalEngineerId: 'user_tech_02',
      technicalEngineerName: 'Karan Joshi (Tech)',
      ebBill: '₹52,000/mo',
      requirement: '30 kWp Industrial Rooftop Solar Solution',
      remarks: '[TEST RECORD] Preliminary phone discussion held; brochure sent via WhatsApp.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'M. Senthil (Owner)',
    },
    {
      id: 'test_lead_012',
      leadNumber: 'TEST-LEAD-012',
      organizationId: 'org_videep_local_test',
      contactPerson: 'Dr. K. Jayaraman (Medical Director)',
      companyName: '[TEST] Kaveri Specialty Hospital',
      phone: '+91 99999 00012',
      email: 'lead12_kaveri@example.com',
      address: 'K.K. Nagar Main Road, Madurai',
      city: 'Madurai',
      state: 'Tamil Nadu',
      pincode: '625020',
      source: 'Referral',
      productInterest: 'Hospital Solar Backup Solution',
      status: 'WON',
      temperature: 'HOT',
      priority: 'HIGH',
      estimatedValue: 3850000,
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      technicalEngineerId: 'user_tech_01',
      technicalEngineerName: 'Prem Technical Engineer',
      ebBill: '₹1,40,000/mo',
      requirement: '80 kWp Solar Plant with hybrid energy storage system',
      remarks: '[TEST RECORD] Won project, sales order SO-2026-TEST02 issued, advance received.',
      createdDate: lastWeekStr,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
      customerDisplayName: 'Dr. K. Jayaraman (Medical Director)',
    },
  ];

  // 12 Synthetic Customers matching the 12 Leads
  const customers: Customer[] = leads.map((l, idx) => ({
    id: `cust_test_${String(idx + 1).padStart(3, '0')}`,
    customerNumber: `CUST-2026-${String(idx + 1).padStart(3, '0')}`,
    organizationId: l.organizationId,
    leadId: l.id,
    name: l.companyName || l.contactPerson,
    contactPerson: l.contactPerson,
    customerDisplayName: l.contactPerson,
    email: l.email,
    phone: l.phone,
    billingAddress: {
      street: l.address || '',
      city: l.city || '',
      state: l.state || '',
      pincode: l.pincode || '',
      country: 'India',
    },
    shippingAddress: {
      street: l.address || '',
      city: l.city || '',
      state: l.state || '',
      pincode: l.pincode || '',
      country: 'India',
    },
    ebConsumerName: l.ebConsumerName || l.contactPerson,
    ebServiceNumber: l.ebServiceNumber || '',
    status: 'ACTIVE',
    createdAt: l.createdAt,
    updatedAt: l.updatedAt,
    createdBy: 'user_admin',
  }));

  // 6 Synthetic Opportunities (5 open, 1 won)
  const opportunities: Opportunity[] = [
    {
      id: 'opp_test_001',
      opportunityNumber: 'OPP-2026-001',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_001',
      customerName: 'Sundaram Textiles Ltd',
      leadId: 'test_lead_001',
      leadReference: 'TEST-LEAD-001',
      estimatedValue: 1250000,
      products: '25 kWp On-Grid Solar Plant',
      expectedClosingDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      stage: 'PROPOSAL',
      probability: 70,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'opp_test_002',
      opportunityNumber: 'OPP-2026-002',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_002',
      customerName: 'Sri Murugan Rice Mill',
      leadId: 'test_lead_002',
      leadReference: 'TEST-LEAD-002',
      estimatedValue: 750000,
      products: '15 kWp On-Grid Solar Plant',
      expectedClosingDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      stage: 'QUALIFICATION',
      probability: 50,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'opp_test_003',
      opportunityNumber: 'OPP-2026-003',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_004',
      customerName: 'Kovai Cold Storage Logistics',
      leadId: 'test_lead_004',
      leadReference: 'TEST-LEAD-004',
      estimatedValue: 1980000,
      products: '40 kWp Commercial Solar System',
      expectedClosingDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      stage: 'NEGOTIATION',
      probability: 80,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'opp_test_004',
      opportunityNumber: 'OPP-2026-004',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_007',
      customerName: 'Tirupur Garments Unit 2',
      leadId: 'test_lead_007',
      leadReference: 'TEST-LEAD-007',
      estimatedValue: 980000,
      products: '20 kWp Solar Rooftop',
      expectedClosingDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      stage: 'PROPOSAL',
      probability: 60,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'opp_test_005',
      opportunityNumber: 'OPP-2026-005',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_008',
      customerName: 'Sri Radha Krishna Flour Mill',
      leadId: 'test_lead_008',
      leadReference: 'TEST-LEAD-008',
      estimatedValue: 620000,
      products: '12 kWp Commercial Solar PV',
      expectedClosingDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      stage: 'QUALIFICATION',
      probability: 50,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
    {
      id: 'opp_test_006',
      opportunityNumber: 'OPP-2026-006',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_005',
      customerName: 'Green Valley Apartments',
      leadId: 'test_lead_005',
      leadReference: 'TEST-LEAD-005',
      estimatedValue: 540000,
      products: '10 kWp Grid-Tied Solar System',
      expectedClosingDate: lastWeekStr,
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      stage: 'WON',
      probability: 100,
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_admin',
    },
  ];

  // 5 Synthetic Follow-ups scheduled in the future (or completed) so today=0 and overdue=0
  const followUps: FollowUp[] = [
    {
      id: 'fu_test_001',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_001',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      type: 'Call',
      status: 'SCHEDULED',
      scheduledAt: new Date(now.getTime() + 2 * 86400000).toISOString(),
      remarks: 'Follow up on structural feasibility report and pricing proposal.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'fu_test_002',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_002',
      assignedTo: 'user_sales_02',
      assignedToName: 'Pooja Patel (Sales)',
      type: 'Site Visit',
      status: 'SCHEDULED',
      scheduledAt: new Date(now.getTime() + 3 * 86400000).toISOString(),
      remarks: 'Shadow analysis and roof area verification with technical engineer.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_02',
    },
    {
      id: 'fu_test_003',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_004',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      type: 'Meeting',
      status: 'SCHEDULED',
      scheduledAt: new Date(now.getTime() + 4 * 86400000).toISOString(),
      remarks: 'Management presentation for rooftop lease agreement and power purchase terms.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'fu_test_004',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_007',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      type: 'Call',
      status: 'SCHEDULED',
      scheduledAt: new Date(now.getTime() + 5 * 86400000).toISOString(),
      remarks: 'Commercial negotiation regarding 20 kWp solar rooftop scheme.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'fu_test_005',
      organizationId: 'org_videep_local_test',
      leadId: 'test_lead_010',
      assignedTo: 'user_sales_01',
      assignedToName: 'Rajesh Kumar (Sales)',
      type: 'Call',
      status: 'SCHEDULED',
      scheduledAt: new Date(now.getTime() + 6 * 86400000).toISOString(),
      remarks: 'Discuss electricity board load enhancement and net metering timeline.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
  ];

  const salesOrderForms: Record<string, SalesOrderFormData> = {};
  const siteSurveyChecklists: Record<string, SiteSurveyChecklistData> = {};

  // 4 Quotations
  const quotations: Quotation[] = [
    {
      id: 'quote_test_001',
      quotationNumber: 'QT-2024-TEST01',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_003',
      customerName: 'Dr. Anandhi Raj',
      customerPhone: '+91 99999 00003',
      customerEmail: 'lead3_anandhi@example.com',
      customerAddress: '44, Gandhi Road, Anna Nagar, Chennai',
      town: 'Chennai',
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
          productId: 'prod_004',
          productName: 'Deye 3.3kW Single Phase On-Grid Inverter',
          sku: 'SOL-INV-3.3KW-1PH',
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
      ],
      subtotal: 113000,
      totalDiscount: 0,
      taxableAmount: 113000,
      totalTax: 13560,
      grandTotal: 126560,
      nationalSubsidy: 78000,
      stateSubsidy: 0,
      ebCharge: 2500,
      netCost: 51060,
      status: 'DRAFT',
      version: 1,
      notes: '[TEST RECORD] Initial residential CPQ draft with subsidy.',
      termsAndConditions: 'Standard 14 Terms & Conditions apply.',
      createdAt: todayStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_03',
    },
    {
      id: 'quote_test_002',
      quotationNumber: 'QT-2024-TEST02',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_001',
      customerName: 'Sundaram Textiles Limited',
      customerPhone: '+91 99999 00001',
      customerEmail: 'lead1_sundaram@example.com',
      customerAddress: '42, Weavers Colony, Coimbatore Corporation',
      town: 'Coimbatore',
      consumerNumber: '03-126-004-3500',
      plantSize: '25 kW',
      structureType: 'GI High Rise Rooftop',
      solarType: 'On-Grid',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 46,
          unit: 'NOS',
          unitPrice: 12500,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 575000,
          taxRate: 12,
          taxAmount: 69000,
          total: 644000,
        },
        {
          productId: 'prod_003',
          productName: 'Growatt 10kW 3-Phase Solar On-Grid Inverter',
          sku: 'SOL-INV-10KW-ONGRID',
          hsnCode: '85044090',
          quantity: 1,
          unit: 'NOS',
          unitPrice: 68000,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 68000,
          taxRate: 12,
          taxAmount: 8160,
          total: 76160,
        },
      ],
      subtotal: 1098000,
      totalDiscount: 0,
      taxableAmount: 1098000,
      totalTax: 152000,
      grandTotal: 1250000,
      nationalSubsidy: 0,
      stateSubsidy: 0,
      ebCharge: 5000,
      netCost: 1255000,
      status: 'APPROVED',
      version: 1,
      notes: '[TEST RECORD] Approved 25 kW commercial quotation.',
      termsAndConditions: 'Standard 14 Terms & Conditions apply.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'quote_test_003',
      quotationNumber: 'QT-2024-TEST03',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_002',
      customerName: 'Sri Murugan Rice Mill',
      customerPhone: '+91 99999 00002',
      customerEmail: 'lead2_murugan@example.com',
      customerAddress: '15, Rice Mill Complex, GIDC, Surat',
      town: 'Surat',
      consumerNumber: '02-441-209-110',
      plantSize: '15 kW',
      structureType: 'Standard GI Mounting',
      solarType: 'On-Grid',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 28,
          unit: 'NOS',
          unitPrice: 12500,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 350000,
          taxRate: 12,
          taxAmount: 42000,
          total: 392000,
        },
      ],
      subtotal: 660000,
      totalDiscount: 0,
      taxableAmount: 660000,
      totalTax: 90000,
      grandTotal: 750000,
      nationalSubsidy: 0,
      stateSubsidy: 0,
      ebCharge: 3500,
      netCost: 753500,
      status: 'PENDING_ADMIN_APPROVAL',
      version: 1,
      notes: '[TEST RECORD] Awaiting admin approval on proposed pricing.',
      termsAndConditions: 'Standard 14 Terms & Conditions apply.',
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_02',
    },
    {
      id: 'quote_test_004',
      quotationNumber: 'QT-2024-TEST04',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_005',
      customerName: 'Green Valley Apartments',
      customerPhone: '+91 99999 00005',
      customerEmail: 'lead5_greenvalley@example.com',
      customerAddress: 'Green Valley Society, Bypass Road, Palani',
      town: 'Palani',
      consumerNumber: '09-881-224-118',
      plantSize: '10 kW',
      structureType: 'Elevated HDGI',
      solarType: 'On-Grid',
      phase: 'Three Phase',
      assignedSalespersonId: 'user_sales_02',
      assignedSalespersonName: 'Pooja Patel (Sales)',
      validUntil: tomorrowStr,
      items: [
        {
          productId: 'prod_001',
          productName: 'Waaree 550W Mono PERC Solar Panel',
          sku: 'SOL-PNL-550-MONO',
          hsnCode: '85414011',
          quantity: 19,
          unit: 'NOS',
          unitPrice: 12500,
          discountPercent: 0,
          discountAmount: 0,
          taxableAmount: 237500,
          taxRate: 12,
          taxAmount: 28500,
          total: 266000,
        },
      ],
      subtotal: 475000,
      totalDiscount: 0,
      taxableAmount: 475000,
      totalTax: 65000,
      grandTotal: 540000,
      nationalSubsidy: 0,
      stateSubsidy: 0,
      ebCharge: 2500,
      netCost: 542500,
      status: 'ACCEPTED',
      version: 1,
      notes: '[TEST RECORD] Customer accepted proposal; converted to Sales Order.',
      termsAndConditions: 'Standard 14 Terms & Conditions apply.',
      createdAt: lastWeekStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_02',
    },
  ];

  // 3 Sales Orders
  const salesOrders: SalesOrder[] = [
    {
      id: 'so_test_001',
      salesOrderNumber: 'SO-2026-TEST01',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_005',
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
      deliveryAddress: 'Green Valley Society, Bypass Road, Palani',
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
      customerId: 'cust_test_012',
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
      deliveryAddress: 'Kaveri Specialty Hospital, K.K. Nagar Main Road, Madurai',
      expectedDeliveryDate: tomorrowStr,
      assignedSalespersonId: 'user_sales_01',
      assignedSalespersonName: 'Rajesh Kumar (Sales)',
      status: 'CONFIRMED',
      stockStatus: 'SHORTAGE',
      createdAt: yesterdayStr,
      updatedAt: todayStr,
      createdBy: 'user_sales_01',
    },
    {
      id: 'so_test_003',
      salesOrderNumber: 'SO-2026-TEST03',
      organizationId: 'org_videep_local_test',
      customerId: 'cust_test_001',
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
      deliveryAddress: '42, Weavers Colony, Coimbatore Corporation',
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

  // 4 Sample Invoices
  const invoices: Invoice[] = [
    {
      id: 'inv_test_001',
      organizationId: 'org_videep_local_test',
      invoiceNumber: 'INV-2026-TEST01',
      invoiceType: 'TAX_INVOICE',
      salesOrderId: 'so_test_001',
      salesOrderNumber: 'SO-2026-TEST01',
      customerId: 'cust_test_005',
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
      paidAmount: 540000,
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
      customerId: 'cust_test_001',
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
      paidAmount: 600000,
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
      customerId: 'cust_test_012',
      customerName: 'Kaveri Hospital Rooftop',
      customerGstin: '24AAACK9012C1Z3',
      customerPhone: '+91 99999 00012',
      invoiceDate: lastWeekStr,
      dueDate: yesterdayStr,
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
      paidAmount: 1000000,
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
      paidAmount: 0,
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
      customerId: 'cust_test_005',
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
      customerId: 'cust_test_001',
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
      customerId: 'cust_test_012',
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

  // 6 Notifications
  const notifications: AppNotification[] = [
    {
      id: 'notif_001',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'NEW_LEAD_TELECALLING',
      priority: 'HIGH',
      title: 'New High-Value Lead Registered',
      message: 'Sundaram Textiles Ltd (₹12,50,000) registered by Cold Call.',
      read: false,
      createdAt: lastWeekStr,
    },
    {
      id: 'notif_002',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'LOW_STOCK',
      priority: 'URGENT',
      title: 'Low Stock Alert: Adani 440W Bifacial',
      message: 'Stock fell below minimum safety threshold (8 units remaining, reorder level 20).',
      read: false,
      createdAt: yesterdayStr,
    },
    {
      id: 'notif_003',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'QUOTATION_APPROVAL_REQUIRED',
      priority: 'HIGH',
      title: 'Quotation Approval Requested',
      message: 'Quotation QT-2024-TEST03 for Sri Murugan Rice Mill submitted by Pooja Patel.',
      read: false,
      createdAt: yesterdayStr,
    },
    {
      id: 'notif_004',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'PAYMENT_RECEIVED',
      priority: 'MEDIUM',
      title: 'Payment Received: ₹5,40,000',
      message: 'NEFT payment received for INV-2026-TEST01 from Green Valley Apartments.',
      read: true,
      createdAt: lastWeekStr,
    },
    {
      id: 'notif_005',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'SALES_ORDER_CREATED',
      priority: 'HIGH',
      title: 'Sales Order SO-2026-TEST02 Confirmed',
      message: 'Kaveri Hospital Rooftop (₹38,50,000) confirmed. Inventory shortage flag raised.',
      read: false,
      createdAt: yesterdayStr,
    },
    {
      id: 'notif_006',
      organizationId: 'org_videep_local_test',
      userId: 'user_admin',
      type: 'FOLLOWUP_DUE',
      priority: 'MEDIUM',
      title: 'Follow-up Due: Kovai Cold Storage',
      message: 'Commercial presentation meeting scheduled with Rajesh Kumar.',
      read: false,
      createdAt: todayStr,
    },
  ];

  return {
    leads,
    salesOrderForms,
    siteSurveyChecklists,
    followUps,
    customers,
    opportunities,
    quotations,
    quotationTemplates: [],
    products: allProducts,
    stockMovements: [],
    locations: [
      {
        id: 'loc_main_org_videep_local_test',
        organizationId: 'org_videep_local_test',
        name: 'Main Central Warehouse',
        code: 'WH-MAIN',
        type: 'WAREHOUSE',
        address: 'Titanium City Centre, Prahlad Nagar, Ahmedabad, Gujarat',
        city: 'Ahmedabad',
        state: 'Gujarat',
        isPrimary: true,
        isActive: true,
        createdAt: lastWeekStr,
        updatedAt: todayStr,
      },
      {
        id: 'loc_surat_org_videep_local_test',
        organizationId: 'org_videep_local_test',
        name: 'Surat Regional Depot',
        code: 'DEPOT-SURAT',
        type: 'DEPOT',
        address: 'Plot 18, GIDC Industrial Estate, Surat, Gujarat',
        city: 'Surat',
        state: 'Gujarat',
        isPrimary: false,
        isActive: true,
        createdAt: lastWeekStr,
        updatedAt: todayStr,
      },
    ],
    salesOrders,
    dispatches: [],
    invoices,
    payments,
    notifications,
    auditLogs: [],
    users: getInitialSyntheticUsers(todayStr, lastWeekStr, lastMonthStr),
    roles: getInitialSyntheticRoles(),
    organization: getInitialSyntheticOrganization(),
  };
};

// -----------------------------------------------------------------------------
// LOCAL TEST STORE SINGLETON
// -----------------------------------------------------------------------------
class LocalTestStore {
  private db: LocalMockDatabase | null = null;
  private testModeActive: boolean = false; // Default to FALSE: Live Firebase Firestore backend is connected by default

  constructor() {
    this.init();
  }

  private init() {
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        // Clean up all legacy mock stores containing obsolete test data and duplicate leads
        ['videep_local_mock_data_v1', 'videep_local_mock_data_v2', 'videep_local_mock_data_v3', 'videep_clean_store_v4'].forEach(k => {
          try { window.localStorage.removeItem(k); } catch { }
        });

        const storedFlag = window.localStorage.getItem(TEST_MODE_FLAG_KEY);
        // Default to FALSE: Live Firebase Firestore backend is active by default
        this.testModeActive = storedFlag === 'true';

        const storedData = window.localStorage.getItem(LOCAL_STORAGE_KEY);
        if (storedData) {
          this.db = JSON.parse(storedData);

          if (this.db) {
            // Purge any synthetic mock leads/data
            this.db.leads = (this.db.leads || []).filter(l => !l.id.startsWith('test_lead_') && !(l.leadNumber && /^LD-2026-000/.test(l.leadNumber)));
            this.db.customers = (this.db.customers || []).filter(c => !c.id.startsWith('cust_test_'));
            this.db.followUps = (this.db.followUps || []).filter(f => !f.id.startsWith('test_fu_') && !f.id.startsWith('fu_test_'));
            this.db.opportunities = (this.db.opportunities || []).filter(o => !o.id.startsWith('test_opp_') && !o.id.startsWith('opp_test_'));
            this.db.quotations = (this.db.quotations || []).filter(q => !q.id.startsWith('quote_test_'));
            this.db.salesOrders = (this.db.salesOrders || []).filter(s => !s.id.startsWith('so_test_'));
            this.db.invoices = (this.db.invoices || []).filter(i => !i.id.startsWith('inv_test_'));
            this.db.payments = (this.db.payments || []).filter(p => !p.id.startsWith('pay_test_'));

            // Purge any synthetic mock users except the genuine user accounts
            const realEmails = ['admin@videepsolar.com', 'sreeduvarakarajendran@gmail.com', 'sreeduvaraka2003@gmail.com', 'vinothkumarthangavel05@gmail.com'];
            this.db.users = (this.db.users || []).filter(u => realEmails.includes((u.email || '').toLowerCase().trim()));
            if (this.db.users.length < 4) {
              this.db.users = getInitialSyntheticUsers();
            }

            // Deduplicate leads by id and leadNumber
            const seenIds = new Set<string>();
            this.db.leads = (this.db.leads || []).filter(l => {
              const key = (l.leadNumber || l.id || '').toUpperCase();
              if (seenIds.has(key)) return false;
              seenIds.add(key);
              return true;
            });
          }

          if (!this.db?.roles || this.db.roles.length === 0) {
            this.db!.roles = getInitialSyntheticRoles();
          }
          if (!this.db?.organization) {
            this.db!.organization = getInitialSyntheticOrganization();
          }
          this.persist();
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

  public getDatabase(): LocalMockDatabase {
    if (!this.db) {
      this.init();
    }
    return this.db || getInitialSyntheticData();
  }

  public setTestMode(active: boolean) {
    this.testModeActive = active;
    try {
      if (typeof window !== 'undefined' && window.localStorage) {
        window.localStorage.setItem(TEST_MODE_FLAG_KEY, active ? 'true' : 'false');
      }
    } catch { }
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
      locations: [],
      salesOrders: [],
      dispatches: [],
      invoices: [],
      payments: [],
      notifications: [],
      auditLogs: [],
      users: getInitialSyntheticUsers(),
      roles: getInitialSyntheticRoles(),
      organization: getInitialSyntheticOrganization(),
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
  private normalizeLeadData(l: Lead): Lead {
    const isManual = l.nameSource === 'MANUAL';
    const verifiedEbName = l.ebConsumerName?.trim() || l.serviceDetailsPdf?.extractedData?.consumerName?.trim();
    const resolvedName = isManual
      ? (l.customerDisplayName?.trim() || l.contactPerson?.trim() || l.name?.trim() || '')
      : (verifiedEbName || l.customerDisplayName?.trim() || l.contactPerson?.trim() || l.name?.trim() || '');

    return {
      ...l,
      contactPerson: isManual ? (l.contactPerson || resolvedName) : (verifiedEbName || l.contactPerson || resolvedName),
      name: resolvedName || l.name || l.contactPerson,
      customerDisplayName: resolvedName,
      ebConsumerName: verifiedEbName || l.ebConsumerName,
    };
  }

  public getLeads(includeDeleted: boolean = false): Lead[] {
    const all = (this.db?.leads || []).map(l => this.normalizeLeadData(l));
    if (includeDeleted) {
      return [...all];
    }
    return all.filter(l => !l.isDeleted);
  }

  public getDeletedLeads(): Lead[] {
    return (this.db?.leads || []).map(l => this.normalizeLeadData(l)).filter(l => Boolean(l.isDeleted));
  }

  public getLead(id: string, includeDeleted: boolean = false): Lead | null {
    const lead = this.db?.leads.find(l => l.id === id) || null;
    if (!lead) return null;
    if (!includeDeleted && lead.isDeleted) return null;
    return this.normalizeLeadData(lead);
  }

  public createLead(input: any): Lead {
    const id = `test_lead_${Date.now()}`;
    const newLead: Lead = {
      ...input,
      id,
      leadNumber: `LD-2026-${String((this.db?.leads.length || 0) + 1).padStart(3, '0')}`,
      customerDisplayName: input.customerDisplayName || input.ebConsumerName || input.contactPerson,
      name: input.customerDisplayName || input.ebConsumerName || input.contactPerson,
      ebConsumerName: input.ebConsumerName,
      ebServiceNumber: input.ebServiceNumber,
      ebBillDocumentReference: input.ebBillDocumentReference,
      nameSource: input.nameSource || (input.ebConsumerName ? 'EB_BILL' : 'MANUAL'),
      nameVerified: input.nameVerified !== undefined ? input.nameVerified : !!input.ebConsumerName,
      salesOrderFormStatus: input.salesOrderFormStatus || 'NOT_STARTED',
      siteSurveyFormStatus: input.siteSurveyFormStatus || 'NOT_STARTED',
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
    const prev = this.db.leads[idx];
    const updatedLead: Lead = {
      ...prev,
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.db.leads[idx] = updatedLead;

    // Synchronize linked customer if customerId exists
    if (updatedLead.customerId && (updates.contactPerson || updates.customerDisplayName)) {
      const custIdx = this.db.customers?.findIndex(c => c.id === updatedLead.customerId);
      if (custIdx !== -1 && this.db.customers && this.db.customers[custIdx]) {
        this.db.customers[custIdx] = {
          ...this.db.customers[custIdx],
          name: updates.customerDisplayName || updates.contactPerson || this.db.customers[custIdx].name,
          contactPerson: updates.contactPerson || this.db.customers[custIdx].contactPerson,
          customerDisplayName: updates.customerDisplayName || updates.contactPerson || this.db.customers[custIdx].customerDisplayName,
          ebConsumerName: updates.ebConsumerName || this.db.customers[custIdx].ebConsumerName,
          ebServiceNumber: updates.ebServiceNumber || this.db.customers[custIdx].ebServiceNumber,
          ebBillDocumentReference: updates.ebBillDocumentReference || this.db.customers[custIdx].ebBillDocumentReference,
          nameSource: updates.nameSource || this.db.customers[custIdx].nameSource,
          nameVerified: updates.nameVerified !== undefined ? updates.nameVerified : this.db.customers[custIdx].nameVerified,
          updatedAt: new Date().toISOString(),
        };
      }
    }

    // Audit log if customer name changed
    if (updates.contactPerson && prev.contactPerson && updates.contactPerson !== prev.contactPerson) {
      this.logAudit({
        id: `audit_name_change_${Date.now()}`,
        organizationId: updatedLead.organizationId,
        userId: 'system',
        userName: 'System / User',
        module: 'CRM',
        action: 'CUSTOMER_NAME_UPDATE',
        recordId: id,
        timestamp: new Date().toISOString(),
        details: `Customer name updated from "${prev.contactPerson}" to "${updates.contactPerson}" (Source: ${updates.nameSource || 'MANUAL'})`,
      });
    }

    this.persist();
    return this.db.leads[idx];
  }

  public importLeads(
    leadsData: Array<Partial<Lead>>,
    user?: { uid: string; name: string; role?: string }
  ): Lead[] {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators have permission to import lead files.');
    }
    const createdLeads: Lead[] = [];
    for (const data of leadsData) {
      createdLeads.push(this.createLead(data));
    }
    this.logAudit({
      id: `local_audit_${Date.now()}_import`,
      organizationId: leadsData[0]?.organizationId || 'org_videep_local_test',
      userId: user.uid,
      userName: user.name,
      userRole: user.role,
      module: 'CRM',
      action: 'LEADS_IMPORTED',
      recordId: createdLeads[0]?.id || 'import_batch',
      timestamp: new Date().toISOString(),
      details: `Imported ${createdLeads.length} leads in batch`,
    });
    return createdLeads;
  }

  public assignLead(
    leadId: string,
    assignedTo: string,
    assignedToName: string,
    user?: { uid: string; name: string; role?: string }
  ): Lead {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot assign or reassign leads to other users.');
    }
    const lead = this.getLead(leadId);
    if (!lead) throw new Error('Lead not found');
    const newStatus = lead.status === 'NEW' ? 'ASSIGNED' : lead.status;
    const updated = this.updateLead(leadId, {
      assignedTo,
      assignedToName,
      status: newStatus,
      updatedAt: new Date().toISOString(),
    });
    this.logAudit({
      id: `local_audit_${Date.now()}_assign`,
      organizationId: lead.organizationId,
      userId: user?.uid || 'admin',
      userName: user?.name || 'Admin',
      userRole: user?.role || 'ADMIN',
      module: 'CRM',
      action: 'LEAD_ASSIGNED',
      recordId: lead.id,
      recordNumber: lead.leadNumber,
      timestamp: new Date().toISOString(),
      details: `Lead ${lead.leadNumber} assigned to ${assignedToName}`,
    });
    return updated;
  }

  public deleteLead(id: string, currentUser?: { uid: string; name: string; role?: string }): boolean {
    if (currentUser && currentUser.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can delete leads.');
    }
    if (!this.db) return false;
    const lead = this.db.leads.find(l => l.id === id);
    if (!lead) return false;
    const now = new Date().toISOString();
    lead.isDeleted = true;
    lead.deletedAt = now;
    lead.deletedBy = currentUser?.uid || 'usr_admin';
    lead.deletedByName = currentUser?.name || 'Administrator';

    // Cascade delete all related information: quotations, sales orders, invoices, dispatches, payments, follow-ups
    const linkedQuoteIds = (this.db.quotations || [])
      .filter(q => q.leadId === id || q.id === lead.quotationId)
      .map(q => q.id);

    const linkedSoIds = (this.db.salesOrders || [])
      .filter(so => so.leadId === id || so.id === lead.salesOrderId || (so.quotationId && linkedQuoteIds.includes(so.quotationId)))
      .map(so => so.id);

    const linkedInvoiceIds = (this.db.invoices || [])
      .filter(inv => (inv.salesOrderId && linkedSoIds.includes(inv.salesOrderId)) || inv.leadId === id)
      .map(inv => inv.id);

    this.db.quotations = (this.db.quotations || []).filter(q => !linkedQuoteIds.includes(q.id));
    this.db.salesOrders = (this.db.salesOrders || []).filter(so => !linkedSoIds.includes(so.id));
    this.db.invoices = (this.db.invoices || []).filter(inv => !linkedInvoiceIds.includes(inv.id));
    this.db.payments = (this.db.payments || []).filter(p => !p.invoiceId || !linkedInvoiceIds.includes(p.invoiceId));
    this.db.dispatches = (this.db.dispatches || []).filter(d => !linkedSoIds.includes(d.salesOrderId));
    this.db.followUps = (this.db.followUps || []).filter(f => f.leadId !== id);

    lead.quotationId = undefined;
    lead.quotationNumber = undefined;
    lead.salesOrderId = undefined;
    lead.salesOrderNumber = undefined;

    this.logAudit({
      id: `local_audit_${Date.now()}_del`,
      organizationId: lead.organizationId,
      userId: currentUser?.uid || 'usr_admin',
      userName: currentUser?.name || 'Administrator',
      userRole: currentUser?.role || 'ADMIN',
      module: 'CRM',
      action: 'LEAD_DELETE',
      recordId: lead.id,
      recordNumber: lead.leadNumber,
      timestamp: now,
      details: `Lead ${lead.leadNumber} (${lead.contactPerson}) moved to Recycle Bin with cascade deletion of related records by Admin`,
    });
    this.persist();
    return true;
  }

  public restoreLead(id: string, currentUser?: { uid: string; name: string; role?: string }): Lead {
    if (currentUser && currentUser.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can restore leads.');
    }
    if (!this.db) throw new Error('Database not initialized');
    const lead = this.db.leads.find(l => l.id === id);
    if (!lead) throw new Error('Lead not found in Recycle Bin');
    const now = new Date().toISOString();
    lead.isDeleted = false;
    lead.restoredAt = now;
    lead.restoredBy = currentUser?.uid || 'usr_admin';
    lead.restoredByName = currentUser?.name || 'Administrator';
    this.logAudit({
      id: `local_audit_${Date.now()}_restore`,
      organizationId: lead.organizationId,
      userId: currentUser?.uid || 'usr_admin',
      userName: currentUser?.name || 'Administrator',
      userRole: currentUser?.role || 'ADMIN',
      module: 'CRM',
      action: 'LEAD_RESTORE',
      recordId: lead.id,
      recordNumber: lead.leadNumber,
      timestamp: now,
      details: `Lead ${lead.leadNumber} (${lead.contactPerson}) restored from Recycle Bin by Admin`,
    });
    this.persist();
    return lead;
  }

  public permanentlyDeleteLead(
    id: string, 
    currentUser?: { uid: string; name: string; role?: string },
    options?: { forceCascade?: boolean }
  ): boolean {
    if (currentUser && currentUser.role !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators with the ADMIN role can permanently delete leads.');
    }
    if (!this.db) return false;
    const lead = this.db.leads.find(l => l.id === id);
    if (!lead) return false;

    // Financial transaction safeguard if not forcing cascade
    if (!options?.forceCascade) {
      if (lead.salesOrderId) {
        throw new Error('Cannot permanently delete lead: This lead has a confirmed Final Sales Order attached.');
      }
      const hasOrder = (this.db.salesOrders || []).some(so => so.leadId === id);
      if (hasOrder) {
        throw new Error('Cannot permanently delete lead: A linked Sales Order exists for this lead.');
      }
      const hasInvoice = (this.db.invoices || []).some(inv => inv.leadId === id);
      if (hasInvoice) {
        throw new Error('Cannot permanently delete lead: A linked Tax Invoice exists for this lead.');
      }
    }

    // Cascade delete any remaining linked records
    const linkedQuoteIds = (this.db.quotations || [])
      .filter(q => q.leadId === id || q.id === lead.quotationId)
      .map(q => q.id);

    const linkedSoIds = (this.db.salesOrders || [])
      .filter(so => so.leadId === id || so.id === lead.salesOrderId || (so.quotationId && linkedQuoteIds.includes(so.quotationId)))
      .map(so => so.id);

    const linkedInvoiceIds = (this.db.invoices || [])
      .filter(inv => (inv.salesOrderId && linkedSoIds.includes(inv.salesOrderId)) || inv.leadId === id)
      .map(inv => inv.id);

    this.db.quotations = (this.db.quotations || []).filter(q => !linkedQuoteIds.includes(q.id));
    this.db.salesOrders = (this.db.salesOrders || []).filter(so => !linkedSoIds.includes(so.id));
    this.db.invoices = (this.db.invoices || []).filter(inv => !linkedInvoiceIds.includes(inv.id));
    this.db.payments = (this.db.payments || []).filter(p => !p.invoiceId || !linkedInvoiceIds.includes(p.invoiceId));
    this.db.dispatches = (this.db.dispatches || []).filter(d => !linkedSoIds.includes(d.salesOrderId));
    this.db.followUps = (this.db.followUps || []).filter(f => f.leadId !== id);

    this.db.leads = this.db.leads.filter(l => l.id !== id);
    this.logAudit({
      id: `local_audit_${Date.now()}_perm_del`,
      organizationId: lead.organizationId,
      userId: currentUser?.uid || 'usr_admin',
      userName: currentUser?.name || 'Administrator',
      userRole: currentUser?.role || 'ADMIN',
      module: 'CRM',
      action: 'LEAD_PERMANENT_DELETE',
      recordId: lead.id,
      recordNumber: lead.leadNumber,
      timestamp: new Date().toISOString(),
      details: `Lead ${lead.leadNumber} (${lead.contactPerson}) permanently deleted by Admin`,
    });
    this.persist();
    return true;
  }

  public transferLeadToTechnical(
    leadId: string,
    engineerId: string,
    engineerName: string,
    reason: string,
    user?: { uid: string; name: string; role?: string }
  ): Lead {
    if (!this.db) throw new Error('Database not initialized');
    const lead = this.getLead(leadId);
    if (!lead) throw new Error('Lead not found');

    if (!leadId) throw new Error('Lead ID is required.');
    if (!engineerId) throw new Error('Please select a valid Technical Engineer.');

    // 1. Mandatory Sales Order Form Completion Validation
    if (lead.salesOrderFormStatus !== 'COMPLETED' && lead.salesOrderFormStatus !== 'SUBMITTED') {
      throw new Error(
        'Cannot transfer lead: Sales Order Form must be completely filled in and successfully saved before assigning this lead to the Technical Team.'
      );
    }

    const form = lead.salesOrderForm || this.getSalesOrderForm(leadId);
    if (!form) {
      throw new Error('Cannot transfer lead: Sales Order Form data is missing.');
    }
    if (!form.savedAt && !form.submittedAt) {
      throw new Error('Cannot transfer lead: Sales Order Form has not been successfully saved and persisted.');
    }
    if (!form.solarPlantCapacity?.trim()) {
      throw new Error('Cannot transfer lead: Solar Plant Capacity is required on Sales Order Form.');
    }
    if (!form.customerName?.trim() && !lead.contactPerson?.trim() && !lead.name?.trim()) {
      throw new Error('Cannot transfer lead: Customer Name is required on Sales Order Form.');
    }
    if (!form.customerContactNumber?.trim() && !lead.phone?.trim()) {
      throw new Error('Cannot transfer lead: Customer Contact Number is required on Sales Order Form.');
    }
    if (!form.billingAddress?.trim() && !lead.address?.trim()) {
      throw new Error('Cannot transfer lead: Installation/Billing Address is required on Sales Order Form.');
    }

    // 2. User Authorization Check (Admin, Manager, Sales, or Self-Handling Telecalling permitted)
    const isSelfHandlingTelecaller =
      user?.role === 'TELECALLING' && !!lead.telecallingDetails?.selfHandled;
    if (user?.role && !['ADMIN', 'MANAGER', 'SALES'].includes(user.role) && !isSelfHandlingTelecaller) {
      throw new Error('Unauthorized: You do not have permission to assign leads to the Technical Team.');
    }

    const now = new Date().toISOString();
    const updated = this.updateLead(leadId, {
      technicalEngineerId: engineerId,
      technicalEngineerName: engineerName,
      assignedTechnicalId: engineerId,
      assignedTechnicalName: engineerName,
      technicalAssignedAt: now,
      transferredBy: user?.uid || 'admin',
      transferredByName: user?.name || 'Admin',
      transferReason: reason,
      siteSurveyFormStatus: lead.siteSurveyFormStatus || 'NOT_STARTED',
      updatedAt: now,
    });

    this.logAudit({
      id: `local_audit_${Date.now()}_tech_assign`,
      organizationId: lead.organizationId,
      userId: user?.uid || 'admin',
      userName: user?.name || 'Admin',
      userRole: user?.role || 'ADMIN',
      module: 'CRM',
      action: 'LEAD_TRANSFERRED_TECHNICAL',
      recordId: lead.id,
      recordNumber: lead.leadNumber,
      timestamp: now,
      details: `Lead ${lead.leadNumber} transferred to Technical Engineer ${engineerName} for Site Survey`,
    });

    return updated;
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
    const id = input.id || `quote_test_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`;
    const now = new Date().toISOString();
    const versionNum = input.quotationVersion || input.version || 1;
    const newQuote: Quotation = {
      ...input,
      id,
      quotationNumber: input.quotationNumber || `QT-2026-${String((this.db?.quotations.length || 0) + 1).padStart(4, '0')}`,
      status: input.status || 'PENDING_ADMIN_APPROVAL',
      adminApprovalStatus: input.adminApprovalStatus || 'PENDING',
      customerAcceptanceStatus: input.customerAcceptanceStatus || 'AWAITING_CUSTOMER_RESPONSE',
      version: versionNum,
      quotationVersion: versionNum,
      isCurrentVersion: input.isCurrentVersion !== undefined ? input.isCurrentVersion : true,
      createdAt: input.createdAt || now,
      updatedAt: input.updatedAt || now,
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

  public approveQuotation(id: string, adminNotes?: string, user?: { uid: string; name: string; role?: string }): Quotation {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role && !['ADMIN', 'MANAGER'].includes(user.role)) {
      throw new Error('Unauthorized: Only Admin or Manager can approve quotations. Sales representatives cannot approve quotations.');
    }
    const idx = this.db.quotations.findIndex(q => q.id === id || q.quotationNumber === id);
    if (idx === -1) throw new Error(`Quotation ${id} not found`);
    const now = new Date().toISOString();
    const current = this.db.quotations[idx];
    const history = Array.isArray(current.approvalHistory) ? [...current.approvalHistory] : [];
    history.push({
      action: 'ADMIN_APPROVED',
      status: 'APPROVED',
      actorId: user?.uid || 'admin',
      actorName: user?.name || 'Videep Super Administrator',
      actorRole: user?.role || 'ADMIN',
      timestamp: now,
      remarks: adminNotes,
      version: current.quotationVersion || current.version || 1,
    });
    this.db.quotations[idx] = {
      ...current,
      status: 'APPROVED',
      adminApprovalStatus: 'APPROVED',
      adminApprovedAt: now,
      adminApprovedBy: user?.uid || 'admin',
      adminReviewNotes: adminNotes,
      adminReviewedAt: now,
      adminReviewedBy: user?.uid || 'admin',
      adminReviewedByName: user?.name || 'Videep Super Administrator',
      approvalHistory: history,
      updatedAt: now,
    };
    if (current.leadId) {
      const lead = this.getLead(current.leadId);
      if (lead) {
        this.updateLead(current.leadId, {
          adminApprovalStatus: 'APPROVED',
          quotationStatus: 'APPROVED',
          workflowStage: 'ADMIN_APPROVED',
          updatedAt: now,
        });
      }
    }
    // Add local notification with eventKey deduplication
    this.createNotification({
      eventKey: `quote_approved_${current.id}_v${current.quotationVersion || current.version || 1}`,
      title: 'Quotation Approved',
      message: `Quotation #${current.quotationNumber} approved successfully.`,
      type: 'SUCCESS',
      actionUrl: `/quotations?preview=${current.id}`,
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
      adminReviewedByName: 'Videep Super Administrator',
    };
    // Add local notification
    this.createNotification({
      title: 'Quotation Changes Requested',
      message: `Quotation #${this.db.quotations[idx].quotationNumber}: ${reason}`,
      type: 'WARNING',
      actionUrl: `/quotations?preview=${id}`,
    });
    this.persist();
    return this.db.quotations[idx];
  }

  public recordCustomerAcceptance(
    quotationId: string,
    input: {
      decision: 'CUSTOMER_APPROVED' | 'CUSTOMER_REJECTED' | 'REVISION_REQUESTED';
      remarks?: string;
      evidenceUrl?: string;
      acceptedAt?: string;
    },
    user?: { uid: string; name: string; role?: string }
  ): Quotation {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role && !['ADMIN', 'MANAGER', 'SALES', 'TELECALLING'].includes(user.role)) {
      throw new Error(`Unauthorized: Role '${user.role}' cannot record customer quotation response.`);
    }
    const q = this.getQuotation(quotationId);
    if (!q) throw new Error('Quotation not found');
    if (q.isCurrentVersion === false) {
      throw new Error('Cannot record customer acceptance on a superseded quotation version.');
    }
    const now = input.acceptedAt || new Date().toISOString();
    const version = q.quotationVersion || q.version || 1;
    const history = Array.isArray(q.approvalHistory) ? [...q.approvalHistory] : [];
    history.push({
      action: input.decision,
      status: input.decision,
      actorId: user?.uid || 'usr_sales',
      actorName: user?.name || 'User',
      actorRole: user?.role || 'SALES',
      timestamp: now,
      remarks: input.remarks,
      version,
    });
    const nextQuoteStatus: Quotation['status'] =
      input.decision === 'CUSTOMER_APPROVED' ? 'ACCEPTED'
        : input.decision === 'CUSTOMER_REJECTED' ? 'REJECTED'
        : 'CHANGES_REQUESTED';

    const acceptanceDetails = {
      status: input.decision,
      updatedAt: now,
      recordedBy: user?.uid || 'usr_sales',
      recordedByName: user?.name || 'User',
      evidenceNote: input.remarks,
      evidenceUrl: input.evidenceUrl,
      ...(input.decision === 'CUSTOMER_REJECTED' && input.remarks ? { rejectionReason: input.remarks } : {}),
      ...(input.decision === 'REVISION_REQUESTED' && input.remarks ? { revisionNotes: input.remarks } : {}),
    };

    const updatedQuotation = this.updateQuotation(q.id, {
      status: nextQuoteStatus,
      customerAcceptanceStatus: input.decision,
      customerAcceptedAt: input.decision === 'CUSTOMER_APPROVED' ? now : q.customerAcceptedAt,
      customerAcceptedBy: user?.uid,
      customerAcceptedByName: user?.name,
      customerAcceptanceEvidence: input.evidenceUrl,
      customerRevisionNotes: input.decision === 'REVISION_REQUESTED' ? input.remarks : q.customerRevisionNotes,
      customerAcceptanceDetails: acceptanceDetails,
      approvalHistory: history,
      updatedAt: now,
    });

    if (q.leadId) {
      this.updateLead(q.leadId, {
        customerAcceptanceStatus: input.decision,
        customerAcceptanceDetails: acceptanceDetails,
        workflowStage:
          input.decision === 'CUSTOMER_APPROVED' ? 'CUSTOMER_APPROVED'
            : input.decision === 'CUSTOMER_REJECTED' ? 'CUSTOMER_REJECTED'
            : 'REVISION_REQUESTED',
        updatedAt: now,
      });
    }

    this.createNotification({
      eventKey: `cust_${input.decision.toLowerCase()}_${q.id}_v${version}`,
      recipientRole: input.decision === 'CUSTOMER_APPROVED' ? 'TELECALLING' : undefined,
      title: input.decision === 'CUSTOMER_APPROVED'
        ? 'Customer Accepted Quotation — Create Final Sales Order'
        : `Customer Response: ${input.decision}`,
      message: `Quotation #${q.quotationNumber}: ${input.decision}`,
      type: input.decision === 'CUSTOMER_APPROVED' ? 'CUSTOMER_APPROVED' : 'WARNING',
      actionUrl: `/quotations?preview=${q.id}`,
    });

    return updatedQuotation;
  }

  public createFinalSalesOrder(
    quotationId: string,
    user: { uid: string; name: string; role?: string },
    options?: { idempotencyKey?: string; remarks?: string }
  ): { quotation: Quotation; salesOrder: SalesOrder } {
    if (!this.db) throw new Error('Database not initialized');
    if (user.role !== 'SALES' && user.role !== 'TELECALLING' && user.role !== 'ADMIN' && user.role !== 'MANAGER') {
      throw new Error(`Unauthorized: Role '${user.role || 'UNKNOWN'}' is not permitted to create the Final Sales Order.`);
    }

    const quotation = this.getQuotation(quotationId);
    if (!quotation) throw new Error('Quotation not found');
    if (quotation.isCurrentVersion === false) {
      throw new Error('Cannot create Final Sales Order from a superseded quotation version.');
    }
    if (quotation.customerAcceptanceStatus !== 'CUSTOMER_APPROVED') {
      throw new Error('Final Sales Order requires recorded Customer Acceptance (CUSTOMER_APPROVED).');
    }

    const lead = quotation.leadId ? this.getLead(quotation.leadId) : null;
    if (quotation.leadId && !lead) {
      throw new Error('Linked lead reference not found.');
    }
    if (lead && lead.siteSurveyFormStatus !== 'COMPLETED' && lead.siteSurveyStatus !== 'COMPLETED') {
      throw new Error('Site Survey must be submitted (COMPLETED) before creating Final Sales Order.');
    }

    if (quotation.salesOrderId) {
      const existingSo = this.getSalesOrder(quotation.salesOrderId);
      if (existingSo) {
        throw new Error(`Quotation already converted to Sales Order: ${existingSo.salesOrderNumber}. Duplicate conversion prevented.`);
      }
    }
    const existingSo = this.getSalesOrders().find(so => so.quotationId === quotation.id);
    if (existingSo) {
      throw new Error(`A Sales Order (${existingSo.salesOrderNumber}) already exists for this quotation. Duplicate conversion prevented.`);
    }

    const now = new Date().toISOString();
    const salesOrderNumber = `SO-${new Date().getFullYear()}-${String(this.getSalesOrders().length + 1).padStart(4, '0')}`;
    const expectedDelivery = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0];
    const totalQty = (quotation.items || []).reduce((acc, it) => acc + (it.quantity || 0), 0);

    const salesOrder: SalesOrder = {
      id: `so_${quotation.id}`,
      organizationId: quotation.organizationId,
      salesOrderNumber,
      customerId: quotation.customerId,
      customerName: quotation.customerName,
      customerPhone: quotation.customerPhone,
      customerEmail: quotation.customerEmail,
      customerGstin: quotation.customerGstin,
      quotationId: quotation.id,
      quotationNumber: quotation.quotationNumber,
      quotationVersion: quotation.quotationVersion || quotation.version || 1,
      opportunityId: quotation.opportunityId,
      leadId: quotation.leadId,
      siteSurveyId: lead?.siteSurveyId,
      siteSurveySubmittedAt: lead?.siteSurveyChecklist?.completedAt,
      idempotencyKey: options?.idempotencyKey || `so_${quotation.id}`,
      items: quotation.items,
      quantity: totalQty,
      subtotal: quotation.subtotal,
      totalDiscount: quotation.totalDiscount,
      taxableAmount: quotation.taxableAmount,
      totalTax: quotation.totalTax,
      total: quotation.grandTotal,
      deliveryAddress: quotation.customerAddress || 'Client Project Installation Site',
      expectedDeliveryDate: expectedDelivery,
      assignedSalespersonId: quotation.assignedSalespersonId,
      assignedSalespersonName: quotation.assignedSalespersonName,
      remarks: options?.remarks || `Final Sales Order created from Quotation #${quotation.quotationNumber}`,
      status: 'CONFIRMED',
      stockStatus: 'UNCHECKED',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
    };

    this.createSalesOrder(salesOrder);
    const updatedQuotation = this.updateQuotation(quotation.id, {
      status: 'ACCEPTED',
      salesOrderId: salesOrder.id,
      updatedAt: now,
    });
    if (lead) {
      this.updateLead(lead.id, {
        salesOrderId: salesOrder.id,
        workflowStage: 'FINAL_SO_CREATED',
        status: 'WON',
        updatedAt: now,
      });
    }
    this.createNotification({
      eventKey: `final_so_created_${salesOrder.id}`,
      title: `Final Sales Order Created: ${salesOrder.salesOrderNumber}`,
      message: `Sales Order ${salesOrder.salesOrderNumber} created for ${salesOrder.customerName}`,
      type: 'FINAL_SALES_ORDER_CREATED',
      actionUrl: `/sales-orders/${salesOrder.id}`,
    });
    return { quotation: updatedQuotation, salesOrder };
  }

  public acceptQuotationAndCreateSalesOrder(
    quotationId: string,
    user?: { uid: string; name: string; role?: string }
  ): { quotation: Quotation; salesOrder: SalesOrder } {
    const actor = user || { uid: 'usr_admin', name: 'Administrator', role: 'ADMIN' };
    this.recordCustomerAcceptance(quotationId, { decision: 'CUSTOMER_APPROVED' }, actor);
    return this.createFinalSalesOrder(quotationId, actor);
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

  public recordStockInward(productId: string, quantity: number, _reference: string, user?: { uid: string; name: string; role?: string }): Product {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot modify warehouse inventory quantities.');
    }
    const idx = this.db.products.findIndex(p => p.id === productId || p.sku === productId);
    if (idx === -1) throw new Error(`Product ${productId} not found`);
    const current = this.db.products[idx].totalPhysicalStock ?? this.db.products[idx].currentStock ?? 0;
    const updatedStock = current + quantity;
    this.db.products[idx].currentStock = updatedStock;
    this.db.products[idx].totalPhysicalStock = updatedStock;
    if (updatedStock > this.db.products[idx].minStock) {
      this.db.products[idx].status = 'ACTIVE';
    }
    this.persist();
    return this.db.products[idx];
  }

  // ---------------------------------------------------------------------------
  // SALES ORDERS, INVOICES & PAYMENTS METHODS
  // ---------------------------------------------------------------------------
  public getLocations(): Location[] {
    return [...(this.db?.locations || [])];
  }

  public getSalesOrders(): SalesOrder[] {
    return [...(this.db?.salesOrders || [])];
  }

  public getSalesOrder(id: string): SalesOrder | null {
    return this.db?.salesOrders.find(so => so.id === id || so.salesOrderNumber === id) || null;
  }

  public updateSalesOrder(id: string, updates: Partial<SalesOrder>, _user?: { uid: string; name: string; role?: string }): SalesOrder {
    if (!this.db) throw new Error('Database not initialized');
    if (_user?.role === 'SALES' && (updates.status === 'CONFIRMED' || updates.status === 'COMPLETED' || updates.status === 'CANCELLED')) {
      throw new Error('Unauthorized: Sales representatives cannot confirm, complete, or cancel official Sales Orders.');
    }
    const idx = this.db.salesOrders.findIndex(so => so.id === id || so.salesOrderNumber === id);
    if (idx === -1) throw new Error(`Sales order ${id} not found`);
    this.db.salesOrders[idx] = {
      ...this.db.salesOrders[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.salesOrders[idx];
  }

  public createSalesOrder(input: any): SalesOrder {
    if (!this.db) throw new Error('Database not initialized');
    const newOrder: SalesOrder = {
      ...input,
      id: input.id || `so_test_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      salesOrderNumber: input.salesOrderNumber || `SO-2026-${String(this.db.salesOrders.length + 1).padStart(4, '0')}`,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db.salesOrders.unshift(newOrder);
    this.persist();
    return newOrder;
  }

  public reserveStockForSalesOrder(
    input: { organizationId: string; salesOrderId: string; salesOrderNumber: string; locationId: string; items: Array<{ productId: string; productName?: string; quantity: number }> },
    _user?: { uid: string; name: string; role?: string }
  ) {
    if (!this.db) throw new Error('Database not initialized');
    if (_user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot reserve warehouse stock.');
    }
    const so = this.getSalesOrder(input.salesOrderId);
    if (!so) throw new Error(`Sales order ${input.salesOrderNumber} not found`);

    // Check shortages against products
    const shortages: any[] = [];
    for (const item of input.items) {
      const prod = this.db.products.find(p => p.id === item.productId || p.sku === item.productId);
      const available = (prod?.totalPhysicalStock ?? prod?.currentStock ?? 100) - (prod?.totalReservedStock ?? 0);
      if (available < item.quantity) {
        shortages.push({
          productId: item.productId,
          productName: item.productName || prod?.name || item.productId,
          sku: prod?.sku || item.productId,
          requiredQty: item.quantity,
          availableQty: Math.max(0, available),
          shortageQty: item.quantity - Math.max(0, available),
          locationName: 'Main Central Warehouse',
        });
      }
    }

    if (shortages.length > 0) {
      this.updateSalesOrder(input.salesOrderId, { stockStatus: 'SHORTAGE' });
      const err: any = new Error(`Insufficient stock for ${shortages.length} item(s)`);
      err.shortages = shortages;
      err.name = 'ShortageError';
      throw err;
    }

    // Atomically reserve stock
    for (const item of input.items) {
      const prodIdx = this.db.products.findIndex(p => p.id === item.productId || p.sku === item.productId);
      if (prodIdx !== -1) {
        this.db.products[prodIdx].totalReservedStock = (this.db.products[prodIdx].totalReservedStock || 0) + item.quantity;
      }
    }

    this.updateSalesOrder(input.salesOrderId, { stockStatus: 'RESERVED' });
    this.persist();
    return { reservations: [], salesOrderStatus: so.status };
  }

  public releaseStockReservation(salesOrderId: string, _user?: { uid: string; name: string; role?: string }) {
    if (!this.db) throw new Error('Database not initialized');
    if (_user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot release warehouse stock.');
    }
    const so = this.getSalesOrder(salesOrderId);
    if (!so) throw new Error(`Sales order ${salesOrderId} not found`);

    if (so.stockStatus === 'RESERVED' && so.items) {
      for (const item of so.items) {
        if (item.productId) {
          const prodIdx = this.db.products.findIndex(p => p.id === item.productId || p.sku === item.productId);
          if (prodIdx !== -1) {
            this.db.products[prodIdx].totalReservedStock = Math.max(
              0,
              (this.db.products[prodIdx].totalReservedStock || 0) - item.quantity
            );
          }
        }
      }
    }

    this.updateSalesOrder(salesOrderId, { stockStatus: 'UNCHECKED' });
    this.persist();
    return true;
  }

  // ---------------------------------------------------------------------------
  // DISPATCH & LOGISTICS METHODS
  // ---------------------------------------------------------------------------
  public getDispatches(): Dispatch[] {
    return [...(this.db?.dispatches || [])];
  }

  public getDispatch(id: string): Dispatch | null {
    return this.db?.dispatches.find(d => d.id === id || d.dispatchNumber === id) || null;
  }

  public createDispatch(input: any, user: { uid: string; name: string; role?: string }): Dispatch {
    if (!this.db) throw new Error('Database not initialized');
    if (user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot create dispatches.');
    }
    const so = this.getSalesOrder(input.salesOrderId);
    if (!so) throw new Error('Sales order not found');

    const year = new Date().getFullYear();
    const count = (this.db.dispatches?.length || 0) + 1;
    const dispatchNumber = `DSP-${year}-${String(count).padStart(4, '0')}`;
    const now = new Date().toISOString();

    const dispatchItems = (input.items || []).map((it: any) => {
      const soItem = so.items?.find((i: any) => i.productId === it.productId);
      return {
        productId: it.productId,
        productName: soItem?.productName || 'Solar Equipment',
        sku: soItem?.sku || '',
        orderedQuantity: soItem?.quantity || it.dispatchQuantity,
        dispatchQuantity: it.dispatchQuantity,
        scannedSerials: it.scannedSerials || [],
      };
    });

    const totalQty = dispatchItems.reduce((sum: number, it: any) => sum + (it.dispatchQuantity || 0), 0);

    const newDispatch: Dispatch = {
      id: `dsp_test_${Date.now()}`,
      organizationId: input.organizationId || so.organizationId,
      dispatchNumber,
      salesOrderId: so.id,
      salesOrderNumber: so.salesOrderNumber,
      customerId: so.customerId,
      customerName: so.customerName,
      customerPhone: so.customerPhone,
      customerAddress: so.deliveryAddress,
      locationId: input.locationId,
      locationName: this.db.locations.find(l => l.id === input.locationId)?.name || 'Main Warehouse',
      dispatchDate: input.dispatchDate || now.split('T')[0],
      transportDetails: input.transportDetails,
      trackingNumber: input.trackingNumber,
      items: dispatchItems,
      totalQuantity: totalQty,
      remarks: input.remarks,
      status: 'PREPARED',
      createdAt: now,
      updatedAt: now,
      createdBy: user.uid,
      createdByName: user.name,
    };

    this.db.dispatches.unshift(newDispatch);
    this.persist();
    return newDispatch;
  }

  public confirmDispatch(dispatchId: string, _user?: { uid: string; name: string; role?: string }): Dispatch {
    if (!this.db) throw new Error('Database not initialized');
    if (_user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot confirm dispatches.');
    }
    const dsp = this.getDispatch(dispatchId);
    if (!dsp) throw new Error('Dispatch not found');
    if (dsp.status === 'DISPATCHED' || dsp.status === 'DELIVERED') {
      return dsp;
    }

    const so = this.getSalesOrder(dsp.salesOrderId);
    if (so && so.stockStatus !== 'RESERVED' && so.stockStatus !== 'FULFILLED') {
      throw new Error('Cannot confirm dispatch: Stock must be reserved before outward vehicle staging.');
    }

    const now = new Date().toISOString();

    // Deduct physical stock and release reservation
    for (const item of dsp.items) {
      const prodIdx = this.db.products.findIndex(p => p.id === item.productId || p.sku === item.productId);
      if (prodIdx !== -1) {
        const prod = this.db.products[prodIdx];
        prod.totalPhysicalStock = Math.max(0, (prod.totalPhysicalStock || prod.currentStock || 0) - item.dispatchQuantity);
        prod.totalReservedStock = Math.max(0, (prod.totalReservedStock || 0) - item.dispatchQuantity);
      }
    }

    // Update dispatch status
    const dspIdx = this.db.dispatches.findIndex(d => d.id === dispatchId || d.dispatchNumber === dispatchId);
    this.db.dispatches[dspIdx] = {
      ...this.db.dispatches[dspIdx],
      status: 'DISPATCHED',
      updatedAt: now,
    };

    // Update sales order fulfillment status
    if (so) {
      this.updateSalesOrder(so.id, {
        status: 'DISPATCHED',
        stockStatus: 'FULFILLED',
      });
    }

    this.persist();
    return this.db.dispatches[dspIdx];
  }

  public markDelivered(dispatchId: string, _user: { uid: string; name: string }): Dispatch {
    if (!this.db) throw new Error('Database not initialized');
    const dspIdx = this.db.dispatches.findIndex(d => d.id === dispatchId || d.dispatchNumber === dispatchId);
    if (dspIdx === -1) throw new Error('Dispatch not found');

    const now = new Date().toISOString();
    this.db.dispatches[dspIdx] = {
      ...this.db.dispatches[dspIdx],
      status: 'DELIVERED',
      deliveredAt: now,
      updatedAt: now,
    };
    this.persist();
    return this.db.dispatches[dspIdx];
  }

  public cancelDispatch(dispatchId: string, reason: string, _user: { uid: string; name: string }): Dispatch {
    if (!this.db) throw new Error('Database not initialized');
    const dspIdx = this.db.dispatches.findIndex(d => d.id === dispatchId || d.dispatchNumber === dispatchId);
    if (dspIdx === -1) throw new Error('Dispatch not found');

    const now = new Date().toISOString();
    this.db.dispatches[dspIdx] = {
      ...this.db.dispatches[dspIdx],
      status: 'CANCELLED',
      remarks: reason,
      updatedAt: now,
    };
    this.persist();
    return this.db.dispatches[dspIdx];
  }

  public getInvoices(): Invoice[] {
    return [...(this.db?.invoices || [])];
  }

  public createInvoice(input: any, _user?: { uid: string; name: string; role?: string }): Invoice {
    if (_user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot create tax invoices.');
    }
    const so = input.salesOrderId ? this.getSalesOrder(input.salesOrderId) : null;
    const newInv: Invoice = {
      ...input,
      customerName: input.customerName || so?.customerName,
      consigneeName: input.consigneeName || input.customerName || so?.customerName,
      id: `inv_${Date.now()}`,
      invoiceNumber: `INV-2026-${String((this.db?.invoices.length || 0) + 1).padStart(4, '0')}`,
      paidAmount: 0,
      outstandingAmount: input.grandTotal || input.total || 0,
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

  public recordPayment(input: any, user?: { uid: string; name: string; role?: string }): PaymentReceipt {
    if (user?.role === 'SALES') {
      throw new Error('Unauthorized: Sales representatives cannot record payment receipts.');
    }
    const newPay: PaymentReceipt = {
      ...input,
      id: `pay_${Date.now()}`,
      receiptNumber: `RCT-2026-${String((this.db?.payments.length || 0) + 1).padStart(4, '0')}`,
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
    if (input.eventKey && this.db?.notifications) {
      const existing = this.db.notifications.find(n => n.eventKey === input.eventKey);
      if (existing) return existing;
    }
    const newNotif: AppNotification = {
      id: input.eventKey ? `notif_${input.eventKey}` : `notif_test_${Date.now()}`,
      organizationId: input.organizationId || 'org_videep_local_test',
      userId: input.userId || 'admin_user_01',
      recipientUserId: input.recipientUserId || input.userId || 'admin_user_01',
      recipientRole: input.recipientRole,
      eventKey: input.eventKey,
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
    this.setNotificationReadStatus(id, true);
  }

  public setNotificationReadStatus(id: string, isRead: boolean) {
    if (!this.db) return;
    const n = this.db.notifications.find(item => item.id === id);
    if (n) {
      n.read = isRead;
      n.isRead = isRead;
      this.persist();
    }
  }

  public markAllNotificationsRead() {
    if (!this.db) return;
    this.db.notifications.forEach(n => { n.read = true; n.isRead = true; });
    this.persist();
  }

  // ---------------------------------------------------------------------------
  // DEAL CLOSURE & RECONCILIATION
  // ---------------------------------------------------------------------------
  public evaluateDealClosure(salesOrderId: string): {
    isEligible: boolean;
    reason?: string;
    salesOrder: SalesOrder | null;
    invoices: Invoice[];
    isFulfilled: boolean;
    isSettled: boolean;
  } {
    if (!this.db) throw new Error('Database not initialized');
    const so = this.getSalesOrder(salesOrderId);
    if (!so) {
      return {
        isEligible: false,
        reason: `Sales Order ${salesOrderId} not found.`,
        salesOrder: null,
        invoices: [],
        isFulfilled: false,
        isSettled: false,
      };
    }

    const invoices = this.getInvoices().filter(i => {
      if (i.salesOrderId) return i.salesOrderId === so.id;
      return i.salesOrderNumber === so.salesOrderNumber;
    }).filter(i => i.status !== 'CANCELLED');
    const isFulfilled = so.status === 'DISPATCHED' || so.status === 'COMPLETED' || so.stockStatus === 'FULFILLED';
    const isSettled = invoices.length > 0 && invoices.every(i => {
      const outstanding = i.outstandingAmount ?? ((i.grandTotal || 0) - (i.paidAmount || 0));
      return outstanding <= 0 || i.paymentStatus === 'PAID';
    });

    if (!isFulfilled && !isSettled) {
      return {
        isEligible: false,
        reason: 'Order has not been fulfilled and invoices are not fully settled.',
        salesOrder: so,
        invoices,
        isFulfilled,
        isSettled,
      };
    }

    if (!isFulfilled) {
      return {
        isEligible: false,
        reason: 'Sales order items must be reserved, dispatched, and fulfilled before closing deal.',
        salesOrder: so,
        invoices,
        isFulfilled,
        isSettled,
      };
    }

    if (!isSettled) {
      return {
        isEligible: false,
        reason: 'All issued customer invoices must be fully settled and reconciled before closing deal.',
        salesOrder: so,
        invoices,
        isFulfilled,
        isSettled,
      };
    }

    return {
      isEligible: true,
      salesOrder: so,
      invoices,
      isFulfilled: true,
      isSettled: true,
    };
  }

  public closeDeal(input: {
    salesOrderId: string;
    organizationId: string;
    user: { uid: string; name: string; role?: string };
    isCancellation?: boolean;
    cancellationReason?: string;
  }): { salesOrder: SalesOrder; lead?: Lead; auditLog: AuditLog } {
    if (input.user?.role === 'SALES') {
      throw new Error('Sales representatives cannot close or cancel official deals');
    }
    if (!this.db) throw new Error('Database not initialized');
    const so = this.getSalesOrder(input.salesOrderId);
    if (!so) throw new Error(`Sales Order ${input.salesOrderId} not found`);

    const now = new Date().toISOString();
    let updatedSo: SalesOrder;
    let updatedLead: Lead | undefined;

    if (input.isCancellation) {
      if (!input.cancellationReason) {
        throw new Error('A structured cancellation reason is required to cancel a deal.');
      }
      if (so.stockStatus === 'RESERVED') {
        this.releaseStockReservation(so.id, input.user);
      }
      updatedSo = this.updateSalesOrder(so.id, {
        status: 'CANCELLED',
        remarks: `Deal cancelled: ${input.cancellationReason}`,
        updatedAt: now,
      });

      if (so.leadId) {
        const lead = this.getLead(so.leadId);
        if (lead) {
          updatedLead = this.updateLead(lead.id, {
            status: 'CLOSED',
            lostReason: input.cancellationReason,
            updatedAt: now,
          });
        }
      }
    } else {
      const evalResult = this.evaluateDealClosure(input.salesOrderId);
      if (!evalResult.isEligible) {
        throw new Error(`Cannot close deal: ${evalResult.reason}`);
      }

      updatedSo = this.updateSalesOrder(so.id, {
        status: 'COMPLETED',
        remarks: 'Deal closed and reconciled. Fulfillment completed and invoices settled.',
        updatedAt: now,
      });

      if (so.leadId) {
        const lead = this.getLead(so.leadId);
        if (lead) {
          updatedLead = this.updateLead(lead.id, {
            status: 'CLOSED',
            updatedAt: now,
          });
        }
      }
    }

    const auditRecord: AuditLog = {
      id: `local_audit_${Date.now()}_deal`,
      organizationId: input.organizationId,
      userId: input.user.uid,
      userName: input.user.name,
      userRole: input.user.role || 'ADMIN',
      module: 'SALES',
      action: input.isCancellation ? 'DEAL_CANCELLED' : 'DEAL_CLOSED',
      recordId: so.id,
      recordNumber: so.salesOrderNumber,
      timestamp: now,
      details: input.isCancellation
        ? `Deal cancelled for SO ${so.salesOrderNumber}. Reason: ${input.cancellationReason}`
        : `Deal closed and reconciled for SO ${so.salesOrderNumber}. All goods fulfilled and accounts settled.`,
    };
    this.logAudit(auditRecord);

    return { salesOrder: updatedSo, lead: updatedLead, auditLog: auditRecord };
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

  public getCustomers(): Customer[] {
    return [...(this.db?.customers || [])];
  }

  public getCustomer(id: string): Customer | null {
    return this.db?.customers?.find(c => c.id === id) || null;
  }

  public createCustomer(data: Omit<Customer, 'id' | 'customerNumber' | 'createdAt' | 'updatedAt'> & { customerNumber?: string }): Customer {
    if (!this.db) throw new Error('Database not initialized');
    if (!this.db.customers) this.db.customers = [];
    const now = new Date().toISOString();
    const customer: Customer = {
      ...data,
      id: `cust_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      customerNumber: data.customerNumber || `CUST-2026-${String((this.db.customers.length || 0) + 1).padStart(3, '0')}`,
      createdAt: now,
      updatedAt: now,
    };
    this.db.customers.unshift(customer);
    this.persist();
    return customer;
  }

  public updateCustomer(id: string, updates: Partial<Customer>): Customer {
    if (!this.db) throw new Error('Database not initialized');
    if (!this.db.customers) this.db.customers = [];
    const idx = this.db.customers.findIndex(c => c.id === id);
    if (idx === -1) throw new Error(`Customer ${id} not found`);
    this.db.customers[idx] = {
      ...this.db.customers[idx],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    this.persist();
    return this.db.customers[idx];
  }

  public getOpportunities(): Opportunity[] {
    return [...(this.db?.opportunities || [])];
  }

  public getStockMovements(): StockMovement[] {
    return [...(this.db?.stockMovements || [])];
  }

  // ---------------------------------------------------------------------------
  // USER MANAGEMENT & IAM METHODS
  // ---------------------------------------------------------------------------
  public getUsers(orgId?: string): UserProfile[] {
    if (!this.db) this.init();
    if (!this.db!.users || this.db!.users.length === 0) {
      this.db!.users = getInitialSyntheticUsers();
      this.persist();
    }
    if (orgId) {
      return this.db!.users.filter(
        (u) =>
          !u.organizationId ||
          u.organizationId === orgId ||
          u.organizationId === 'org_videep_local_test' ||
          u.organizationId === 'org_videep_solar_main' ||
          u.email?.toLowerCase() === 'sreeduvaraka2003@gmail.com' ||
          u.uid === 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3' ||
          u.email?.toLowerCase() === 'vinothkumarthangavel05@gmail.com'
      );
    }
    return [...(this.db?.users || [])];
  }

  public createUser(user: Omit<UserProfile, 'createdAt' | 'updatedAt'>): UserProfile {
    if (!this.db) this.init();
    if (!this.db!.users) this.db!.users = [];

    const now = new Date().toISOString();
    const emailLower = (user.email || '').toLowerCase();
    let regexRule = user.regexRule;
    let levelName = user.levelName;
    if (!regexRule) {
      if (/admin/i.test(emailLower)) {
        regexRule = '/admin/';
        levelName = 'Administrator Level';
      } else if (/technical/i.test(emailLower)) {
        regexRule = '/technical/';
        levelName = 'Technical Level';
      } else if (/operation/i.test(emailLower)) {
        regexRule = '/operation/';
        levelName = 'Sales Level (Operations)';
      } else {
        regexRule = 'manual';
        levelName = `${user.role} Level (Default)`;
      }
    }

    const newUser: UserProfile = {
      ...user,
      regexRule,
      levelName,
      createdAt: now,
      updatedAt: now,
    };

    this.db!.users.push(newUser);
    this.persist();

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: user.organizationId || 'org_videep_local_test',
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'USERS',
      action: 'USER_PROVISIONED',
      recordId: newUser.uid,
      recordNumber: newUser.email,
      details: `Provisioned user account for ${newUser.name} (${newUser.email}) with role ${newUser.role}`,
      timestamp: now,
      newData: newUser,
    });

    return newUser;
  }

  public updateUser(uid: string, updates: Partial<UserProfile>): UserProfile {
    if (!this.db) this.init();
    if (!this.db!.users || this.db!.users.length === 0) {
      this.db!.users = getInitialSyntheticUsers();
    }

    const idx = this.db!.users.findIndex(u => u.uid === uid || u.id === uid);
    if (idx === -1) {
      throw new Error(`User with UID ${uid} not found in local store.`);
    }

    const existing = this.db!.users[idx];
    const now = new Date().toISOString();
    const updated: UserProfile = {
      ...existing,
      ...updates,
      updatedAt: now,
    };

    this.db!.users[idx] = updated;
    this.persist();

    let actionDesc = 'USER_UPDATED';
    let detailsDesc = `Updated user ${updated.name}`;
    if (updates.role && updates.role !== existing.role) {
      actionDesc = 'USER_ROLE_UPDATED';
      detailsDesc = `Changed role of ${updated.name} from ${existing.role} to ${updates.role}`;
    } else if (updates.active !== undefined && updates.active !== existing.active) {
      actionDesc = 'USER_STATUS_TOGGLED';
      detailsDesc = `${updates.active ? 'Activated' : 'Deactivated'} user account ${updated.name}`;
    }

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: updated.organizationId || 'org_videep_local_test',
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'USERS',
      action: actionDesc,
      recordId: updated.uid,
      recordNumber: updated.email,
      details: detailsDesc,
      timestamp: now,
      previousData: existing,
      newData: updated,
    });

    return updated;
  }

  public syncPreconfiguredStaff(orgId?: string): UserProfile[] {
    if (!this.db) this.init();
    const standardUsers = getInitialSyntheticUsers();
    const existingUids = new Set((this.db!.users || []).map(u => u.uid));

    for (const stdUser of standardUsers) {
      if (!existingUids.has(stdUser.uid)) {
        this.db!.users.push({
          ...stdUser,
          organizationId: orgId || stdUser.organizationId,
        });
      }
    }

    this.persist();

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId || 'org_videep_local_test',
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'USERS',
      action: 'SYNC_STAFF',
      recordId: 'org_users_sync',
      recordNumber: 'ALL_STAFF',
      details: `Synchronized pre-configured staff directory (${this.db!.users.length} active personnel)`,
      timestamp: new Date().toISOString(),
    });

    return [...this.db!.users];
  }

  // ---------------------------------------------------------------------------
  // ROLE & PERMISSION MATRIX METHODS
  // ---------------------------------------------------------------------------
  public getRoles(orgId?: string): RoleDefinition[] {
    if (!this.db) this.init();
    if (!this.db!.roles || this.db!.roles.length === 0) {
      this.db!.roles = getInitialSyntheticRoles(orgId);
      this.persist();
    }
    return [...(this.db?.roles || [])];
  }

  public updateRolePermissions(
    roleId: string,
    orgId: string,
    roleName: SystemRole,
    permissions: PermissionKey[]
  ): RoleDefinition {
    if (!this.db) this.init();
    if (!this.db!.roles || this.db!.roles.length === 0) {
      this.db!.roles = getInitialSyntheticRoles(orgId);
    }

    const idx = this.db!.roles.findIndex(r => r.id === roleId || r.name === roleName);
    const now = new Date().toISOString();
    let updatedRole: RoleDefinition;

    if (idx !== -1) {
      updatedRole = {
        ...this.db!.roles[idx],
        permissions: [...permissions],
        updatedAt: now,
      };
      this.db!.roles[idx] = updatedRole;
    } else {
      updatedRole = {
        id: roleId,
        organizationId: orgId,
        name: roleName,
        description: `${roleName} Role for Videep Solar Systems`,
        isSystemRole: true,
        permissions: [...permissions],
        createdAt: now,
        updatedAt: now,
      };
      this.db!.roles.push(updatedRole);
    }

    this.persist();

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'SETTINGS',
      action: 'ROLE_PERMISSIONS_UPDATED',
      recordId: roleId,
      recordNumber: roleName,
      details: `Updated permission matrix for role ${roleName} (${permissions.length} active permissions)`,
      timestamp: now,
      newData: { roleName, activePermissions: permissions.length },
    });

    return updatedRole;
  }

  public resetRolePermissionsToDefault(orgId?: string): RoleDefinition[] {
    if (!this.db) this.init();
    this.db!.roles = getInitialSyntheticRoles(orgId);
    this.persist();

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId || 'org_videep_local_test',
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'SETTINGS',
      action: 'ROLE_PERMISSIONS_RESET',
      recordId: 'all_roles',
      recordNumber: 'RESET_DEFAULTS',
      details: 'Reset all enterprise roles to factory baseline permission matrix',
      timestamp: new Date().toISOString(),
    });

    return [...this.db!.roles];
  }

  // ---------------------------------------------------------------------------
  // SYSTEM & ORGANIZATION SETTINGS METHODS
  // ---------------------------------------------------------------------------
  public getOrganization(_orgId?: string): Organization {
    if (!this.db) this.init();
    if (!this.db!.organization) {
      this.db!.organization = getInitialSyntheticOrganization();
      this.persist();
    }
    return { ...this.db!.organization };
  }

  public updateOrganization(orgId: string, updates: Partial<Organization>): Organization {
    if (!this.db) this.init();
    if (!this.db!.organization) {
      this.db!.organization = getInitialSyntheticOrganization();
    }

    const now = new Date().toISOString();
    const updated: Organization = {
      ...this.db!.organization,
      ...updates,
      updatedAt: now,
    };

    this.db!.organization = updated;
    this.persist();

    this.logAudit({
      id: `local_audit_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      organizationId: orgId,
      userId: 'user_admin',
      userName: 'Administrator',
      userRole: 'ADMIN',
      module: 'SETTINGS',
      action: 'ORGANIZATION_SETTINGS_UPDATED',
      recordId: orgId,
      recordNumber: updated.gstin || updated.legalName,
      details: `Updated company identity and organization parameters for ${updated.name}`,
      timestamp: now,
      newData: updates,
    });

    return { ...updated };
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
