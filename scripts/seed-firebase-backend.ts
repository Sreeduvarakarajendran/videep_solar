import { auth, db } from '../src/lib/firebase';
import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword 
} from 'firebase/auth';
import { 
  doc, 
  setDoc, 
  getDoc,
  collection,
  getDocs,
  query,
  where 
} from 'firebase/firestore';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types';
import type { SystemRole } from '../src/types/auth.types';

export const MASTER_ORG_ID = 'org_videep_solar_main';

async function seedFirebaseBackend() {
  console.log('========================================================================');
  console.log('☀️  VIDEEP SOLAR SYSTEMS — FIREBASE DATABASE & BACKEND INITIALIZER');
  console.log('========================================================================\n');

  const now = new Date().toISOString();

  // ---------------------------------------------------------------------------
  // 0. AUTHENTICATION & ROOT ADMIN USER
  // ---------------------------------------------------------------------------
  console.log('▶ [0/9] Authenticating Master Admin Account with Firebase Auth...');
  const adminEmail = 'admin@videepsolar.com';
  const adminPassword = 'VideepAdmin@2026!';
  let adminUid = '';

  try {
    const cred = await signInWithEmailAndPassword(auth, adminEmail, adminPassword);
    adminUid = cred.user.uid;
    console.log(`  ✔ Signed in as master admin (${adminEmail}, UID: ${adminUid}).`);
  } catch (err: any) {
    if (err.code === 'auth/user-not-found' || err.code === 'auth/invalid-credential') {
      console.log(`  ℹ User ${adminEmail} does not exist yet. Creating master admin account...`);
      const newCred = await createUserWithEmailAndPassword(auth, adminEmail, adminPassword);
      adminUid = newCred.user.uid;
      console.log(`  ✔ Created master admin user (${adminEmail}, UID: ${adminUid}).`);
    } else {
      throw err;
    }
  }

  // Set the admin profile document in /users
  console.log('▶ [1/9] Initializing Root Admin User Profile (/users)...');
  const adminProfile = {
    uid: adminUid,
    id: adminUid,
    organizationId: MASTER_ORG_ID,
    name: 'Videep Super Administrator',
    displayName: 'Videep Super Administrator',
    email: adminEmail,
    phone: '+91 98250 12345',
    phoneNumber: '+91 98250 12345',
    role: 'ADMIN' as SystemRole,
    roleId: `role_admin_${MASTER_ORG_ID}`,
    active: true,
    status: 'ACTIVE',
    allowedLocationIds: [
      `loc_main_${MASTER_ORG_ID}`,
      `loc_surat_${MASTER_ORG_ID}`,
      `loc_cbe_${MASTER_ORG_ID}`
    ],
    lastLoginAt: now,
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'users', adminUid), adminProfile, { merge: true });
  console.log(`  ✔ Master admin profile established in /users/${adminUid}.\n`);

  // ---------------------------------------------------------------------------
  // 1. MASTER ORGANIZATION
  // ---------------------------------------------------------------------------
  console.log('▶ [2/9] Initializing Master Tenant Organization (/organizations)...');
  const orgRef = doc(db, 'organizations', MASTER_ORG_ID);
  const orgData = {
    id: MASTER_ORG_ID,
    name: 'Videep Solar Systems Private Limited',
    legalName: 'Videep Solar Systems Pvt Ltd',
    gstin: '24AAACV1234A1Z7',
    pan: 'AAACV1234A',
    email: 'contact@videepsolar.com',
    phone: '+91 98250 12345',
    address: {
      street: '402, Titanium City Centre, Prahlad Nagar',
      city: 'Ahmedabad',
      state: 'Gujarat',
      stateCode: '24',
      pincode: '380015',
      country: 'India',
    },
    bankAccounts: [
      {
        id: 'bank_primary',
        bankName: 'HDFC Bank Ltd',
        accountName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
        accountNumber: '50200088992211',
        ifscCode: 'HDFC0001234',
        branch: 'Prahlad Nagar Branch, Ahmedabad',
        isPrimary: true,
      }
    ],
    subscription: {
      plan: 'ENTERPRISE',
      status: 'ACTIVE',
      maxUsers: 50,
      validUntil: '2030-12-31T23:59:59.000Z',
    },
    settings: {
      currency: 'INR',
      fiscalYearStartMonth: 4, // April
      solarSplitTaxEnabled: true, // 70/30 composite goods & services GST rule
      defaultStateCode: '24',
      defaultSolarGSTRate: 13.8,
    },
    createdAt: now,
    updatedAt: now,
    createdBy: adminUid,
  };
  await setDoc(orgRef, orgData, { merge: true });
  console.log(`  ✔ Organization '${orgData.name}' (${MASTER_ORG_ID}) configured.\n`);

  // ---------------------------------------------------------------------------
  // 2. SYSTEM ROLES & PERMISSION MATRIX
  // ---------------------------------------------------------------------------
  console.log('▶ [3/9] Configuring RBAC Roles & Permission Matrix (/roles)...');
  const roles: Array<{
    id: string;
    organizationId: string;
    name: SystemRole;
    code: SystemRole;
    description: string;
    permissions: any;
    isSystemRole: boolean;
    createdAt: string;
    updatedAt: string;
  }> = [
    {
      id: `role_admin_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'ADMIN',
      code: 'ADMIN',
      description: 'Full unrestricted tenant access, user management, audit logs and financial approval.',
      permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `role_manager_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'MANAGER',
      code: 'MANAGER',
      description: 'Oversees lead assignment, customer accounts, proposal discounts and quota achievement.',
      permissions: DEFAULT_ROLE_PERMISSIONS.MANAGER,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `role_sales_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'SALES',
      code: 'SALES',
      description: 'Lead generation, follow-ups, customer requirement intake, quotation drafts and client visits.',
      permissions: DEFAULT_ROLE_PERMISSIONS.SALES,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `role_technical_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'TECHNICAL',
      code: 'TECHNICAL',
      description: 'Technical site feasibility, roof shadow analysis, solar BOM engineering and commissioning.',
      permissions: DEFAULT_ROLE_PERMISSIONS.TECHNICAL,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `role_inventory_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'INVENTORY',
      code: 'INVENTORY',
      description: 'Warehouse stock receipts, inter-depot transfers, equipment dispatch and material reserves.',
      permissions: DEFAULT_ROLE_PERMISSIONS.INVENTORY,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `role_accounts_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'ACCOUNTS',
      code: 'ACCOUNTS',
      description: 'Tax invoices, GST compliance filings, milestone payment reconciliation and aging receivables.',
      permissions: DEFAULT_ROLE_PERMISSIONS.ACCOUNTS,
      isSystemRole: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const role of roles) {
    await setDoc(doc(db, 'roles', role.id), role, { merge: true });
  }
  console.log(`  ✔ Seeded ${roles.length} system security roles into /roles collection.\n`);

  // ---------------------------------------------------------------------------
  // 2B. OPERATIONAL TEAM MEMBERS
  // ---------------------------------------------------------------------------
  console.log('▶ [3B/9] Provisioning Standard Operational Team Members (/users)...');
  const teamUsers = [
    {
      uid: `user_sales_${MASTER_ORG_ID}`,
      id: `user_sales_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Rahul Sharma',
      displayName: 'Rahul Sharma',
      email: 'rahul.sales@videepsolar.com',
      phone: '+91 98251 00001',
      phoneNumber: '+91 98251 00001',
      role: 'SALES' as SystemRole,
      roleId: `role_sales_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`, `loc_surat_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_tech_${MASTER_ORG_ID}`,
      id: `user_tech_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Priya Patel',
      displayName: 'Priya Patel',
      email: 'priya.tech@videepsolar.com',
      phone: '+91 98251 00002',
      phoneNumber: '+91 98251 00002',
      role: 'TECHNICAL' as SystemRole,
      roleId: `role_technical_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_inv_${MASTER_ORG_ID}`,
      id: `user_inv_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Vikram Desai',
      displayName: 'Vikram Desai',
      email: 'vikram.inv@videepsolar.com',
      phone: '+91 98251 00003',
      phoneNumber: '+91 98251 00003',
      role: 'INVENTORY' as SystemRole,
      roleId: `role_inventory_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`, `loc_surat_${MASTER_ORG_ID}`, `loc_cbe_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_acc_${MASTER_ORG_ID}`,
      id: `user_acc_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Sunil Mehta',
      displayName: 'Sunil Mehta',
      email: 'sunil.acc@videepsolar.com',
      phone: '+91 98251 00004',
      phoneNumber: '+91 98251 00004',
      role: 'ACCOUNTS' as SystemRole,
      roleId: `role_accounts_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    // Required Pre-Configured Operational Team Accounts:
    {
      uid: `user_balravi_ops_${MASTER_ORG_ID}`,
      id: `user_balravi_ops_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Balravi',
      displayName: 'Balravi',
      email: 'balravi.operations@videepsolar.com',
      phone: '+91 98251 00011',
      phoneNumber: '+91 98251 00011',
      role: 'SALES' as SystemRole, // Regex 'operation' in email -> Sales Level
      roleId: `role_sales_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`, `loc_surat_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_jeyanthi_ops_${MASTER_ORG_ID}`,
      id: `user_jeyanthi_ops_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Jeyanthi',
      displayName: 'Jeyanthi',
      email: 'jeyanthi.operations@videepsolar.com',
      phone: '+91 98251 00012',
      phoneNumber: '+91 98251 00012',
      role: 'SALES' as SystemRole, // Regex 'operation' in email -> Sales Level
      roleId: `role_sales_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`, `loc_surat_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_prabha_admin_${MASTER_ORG_ID}`,
      id: `user_prabha_admin_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Admin',
      displayName: 'Admin (Prabha)',
      email: 'prabha.admin@videepsolar.com',
      phone: '+91 98251 00013',
      phoneNumber: '+91 98251 00013',
      role: 'ADMIN' as SystemRole, // Regex 'admin' in email -> Admin Level
      roleId: `role_admin_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`, `loc_surat_${MASTER_ORG_ID}`, `loc_cbe_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
    {
      uid: `user_prem_tech_${MASTER_ORG_ID}`,
      id: `user_prem_tech_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Prem',
      displayName: 'Prem',
      email: 'prem.technical@videepsolar.com',
      phone: '+91 98251 00014',
      phoneNumber: '+91 98251 00014',
      role: 'TECHNICAL' as SystemRole, // Regex 'technical' in email -> Technical Level
      roleId: `role_technical_${MASTER_ORG_ID}`,
      active: true,
      status: 'ACTIVE',
      allowedLocationIds: [`loc_main_${MASTER_ORG_ID}`],
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const usr of teamUsers) {
    await setDoc(doc(db, 'users', usr.uid), usr, { merge: true });
  }
  console.log(`  ✔ Seeded ${teamUsers.length} standard team members into /users.\n`);

  // ---------------------------------------------------------------------------
  // 3. WAREHOUSE DEPOTS & LOCATIONS
  // ---------------------------------------------------------------------------
  console.log('▶ [3/8] Setting Up Multi-Depot Distribution Locations...');
  const locations = [
    {
      id: `loc_main_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Main Central Depot (Ahmedabad)',
      code: 'WH-MAIN',
      type: 'WAREHOUSE',
      address: 'Plot 45, GIDC Industrial Estate, Vatva, Ahmedabad',
      city: 'Ahmedabad',
      state: 'Gujarat',
      isPrimary: true,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `loc_surat_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Surat Regional Hub',
      code: 'HUB-SURAT',
      type: 'BRANCH',
      address: 'Near Khajod Diamond Bourse, Ring Road, Surat',
      city: 'Surat',
      state: 'Gujarat',
      isPrimary: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `loc_cbe_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Coimbatore Distribution Centre',
      code: 'HUB-CBE',
      type: 'BRANCH',
      address: 'Trichy Road, Singanallur, Coimbatore',
      city: 'Coimbatore',
      state: 'Tamil Nadu',
      isPrimary: false,
      isActive: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const loc of locations) {
    await setDoc(doc(db, 'locations', loc.id), loc, { merge: true });
  }
  console.log(`  ✔ Configured ${locations.length} warehouse distribution depots into /locations.\n`);

  // ---------------------------------------------------------------------------
  // 4. PRODUCT CATEGORIES
  // ---------------------------------------------------------------------------
  console.log('▶ [4/8] Seeding Solar Equipment Product Categories...');
  const categories = [
    {
      id: `cat_mod_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Solar PV Modules',
      code: 'MODULES',
      description: 'Tier-1 Mono PERC, Bifacial & TopCon Solar Photovoltaic Panels',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `cat_inv_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Solar Inverters',
      code: 'INVERTERS',
      description: 'Grid-Tied On-Grid, Hybrid & Micro Inverters',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `cat_str_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Mounting Structures',
      code: 'STRUCTURES',
      description: 'HDG Galvanized Steel, Aluminium Rails & Rooftop Hardware',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `cat_bos_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      name: 'Electrical BOS & Cables',
      code: 'BOS_ELECTRICAL',
      description: 'Solar DC & AC Cables, ACDB, DCDB, MC4 Connectors & Lightning Arresters',
      active: true,
      createdAt: now,
      updatedAt: now,
    },
  ];

  for (const cat of categories) {
    await setDoc(doc(db, 'categories', cat.id), cat, { merge: true });
  }
  console.log(`  ✔ Seeded ${categories.length} product categories into /categories.\n`);

  // ---------------------------------------------------------------------------
  // 5. SOLAR HARDWARE PRODUCTS & INVENTORY STOCK
  // ---------------------------------------------------------------------------
  console.log('▶ [5/8] Seeding Standard Solar Product Catalog & Warehouse Stock...');
  const products = [
    {
      id: `prod_waaree_545_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      sku: 'SOL-MOD-WAAREE-545',
      name: 'Waaree 545W Mono PERC Bifacial Solar PV Module',
      category: 'Solar PV Modules',
      categoryId: `cat_mod_${MASTER_ORG_ID}`,
      description: '144 Half-Cut cells, 21.3% efficiency, IP68 junction box, 25-year performance warranty.',
      unit: 'NOS',
      hsnCode: '85414300',
      purchasePrice: 9800,
      sellingPrice: 12500,
      taxRate: 12,
      minStock: 50,
      reorderLevel: 100,
      active: true,
      createdAt: now,
      updatedAt: now,
      initialQty: 480, // Physical stock in main depot
    },
    {
      id: `prod_havells_5kw_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      sku: 'SOL-INV-HAVELLS-5KW',
      name: 'Havells Enviro 5kW 3-Phase On-Grid Solar Inverter',
      category: 'Solar Inverters',
      categoryId: `cat_inv_${MASTER_ORG_ID}`,
      description: 'Dual MPPT, 98.3% efficiency, integrated WiFi datalogger, 5-year warranty.',
      unit: 'NOS',
      hsnCode: '85044090',
      purchasePrice: 38000,
      sellingPrice: 47500,
      taxRate: 12,
      minStock: 10,
      reorderLevel: 25,
      active: true,
      createdAt: now,
      updatedAt: now,
      initialQty: 35,
    },
    {
      id: `prod_growatt_10kw_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      sku: 'SOL-INV-GROWATT-10KW',
      name: 'Growatt 10kW On-Grid Dual MPPT Inverter (MID 10KTL3-X)',
      category: 'Solar Inverters',
      categoryId: `cat_inv_${MASTER_ORG_ID}`,
      description: 'Commercial 3-Phase inverter, Type II SPD, OLED & Touch button display.',
      unit: 'NOS',
      hsnCode: '85044090',
      purchasePrice: 65000,
      sellingPrice: 82000,
      taxRate: 12,
      minStock: 5,
      reorderLevel: 15,
      active: true,
      createdAt: now,
      updatedAt: now,
      initialQty: 18,
    },
    {
      id: `prod_str_hdg_1kw_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      sku: 'SOL-STR-HDG-MOD',
      name: 'Heavy Duty Galvanized Steel Rooftop Mounting Kit (per kW)',
      category: 'Mounting Structures',
      categoryId: `cat_str_${MASTER_ORG_ID}`,
      description: 'Hot-Dip Galvanized (80 microns), wind resistant up to 150 km/h, includes clamps & SS304 fasteners.',
      unit: 'SET',
      hsnCode: '73089090',
      purchasePrice: 2800,
      sellingPrice: 3800,
      taxRate: 18,
      minStock: 20,
      reorderLevel: 50,
      active: true,
      createdAt: now,
      updatedAt: now,
      initialQty: 120,
    },
    {
      id: `prod_cbl_4mm_dc_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      sku: 'SOL-CBL-4MM-DC',
      name: 'Polycab 4 sq.mm Tinned Copper Solar DC Cable (100m Drum)',
      category: 'Electrical BOS & Cables',
      categoryId: `cat_bos_${MASTER_ORG_ID}`,
      description: 'UV resistant, halogen-free, EN 50618 certified, rated 1.5kV DC.',
      unit: 'SET',
      hsnCode: '85444999',
      purchasePrice: 4200,
      sellingPrice: 5600,
      taxRate: 18,
      minStock: 15,
      reorderLevel: 40,
      active: true,
      createdAt: now,
      updatedAt: now,
      initialQty: 60,
    },
  ];

  for (const prod of products) {
    const { initialQty, ...prodRecord } = prod;
    await setDoc(doc(db, 'products', prod.id), prodRecord, { merge: true });

    // Initialize physical inventory stock for Main Depot
    const stockId = `${MASTER_ORG_ID}_loc_main_${MASTER_ORG_ID}_${prod.id}`;
    const stockRecord = {
      id: stockId,
      organizationId: MASTER_ORG_ID,
      locationId: `loc_main_${MASTER_ORG_ID}`,
      locationName: 'Main Central Depot (Ahmedabad)',
      productId: prod.id,
      productName: prod.name,
      sku: prod.sku,
      category: prod.category,
      unit: prod.unit,
      physicalStock: initialQty,
      reservedStock: 0,
      availableStock: initialQty,
      averageUnitCost: prod.purchasePrice,
      totalValuation: initialQty * prod.purchasePrice,
      updatedAt: now,
    };
    await setDoc(doc(db, 'locationStock', stockId), stockRecord, { merge: true });
  }
  console.log(`  ✔ Seeded ${products.length} products & established real-time inventory balances in /locationStock.\n`);

  // ---------------------------------------------------------------------------
  // 6. CORPORATE QUOTATION TEMPLATES
  // ---------------------------------------------------------------------------
  console.log('▶ [6/8] Seeding Quotation Templates with Composite 13.8% GST...');
  const templates = [
    {
      id: `tmpl_standard_3kw_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      templateName: 'Standard 3kW On-Grid Residential Rooftop Kit',
      isDefault: true,
      isActive: true,
      companyInfo: {
        name: 'VIDEEP SOLAR SYSTEMS PVT LTD',
        tagline: 'Clean Energy & High-Performance Solar EPC Solutions',
        address: '402, Titanium City Centre, Prahlad Nagar, Ahmedabad, Gujarat - 380015',
        phone: '+91 98250 12345',
        email: 'sales@videepsolar.com',
        website: 'https://videepsolar.com',
        gstin: '24AAACV1234A1Z7',
        pan: 'AAACV1234A',
        bankDetails: {
          bankName: 'HDFC Bank Ltd',
          accountName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
          accountNumber: '50200088992211',
          ifscCode: 'HDFC0001234',
          branch: 'Prahlad Nagar Branch, Ahmedabad',
        },
      },
      defaultTerms: [
        'Payment Terms: 20% advance upon order booking, 70% against delivery of solar modules & inverter, 10% post-commissioning & net-metering.',
        'Delivery & Installation: 21 to 30 days from date of technical site clearance and advance receipt.',
        'Performance Guarantee: 25 Years linear power output warranty on Tier-1 Bifacial PV modules.',
        'Inverter Warranty: 5 Years standard manufacturer warranty, extendable to 10 years.',
        'Net Metering Liaison: Documentation, CEIG inspection & Discom portal approvals handled by Videep Solar.',
      ],
      defaultConditions: [
        'Quotation pricing valid for 15 days from issue date.',
        'Client to arrange unobstructed shadow-free roof area and permanent water connection for regular panel maintenance.',
        'Discom meter replacement fees or deposit variations (if levied directly) shall be paid by customer.',
      ],
      defaultValidityDays: 15,
      defaultTaxRate: 13.8, // India composite solar EPC rule (70% Goods @ 12% + 30% Services @ 18%)
      signatureInfo: {
        signatoryName: 'Authorized Solar Engineering Signatory',
        signatoryDesignation: 'Head of Commercial EPC Projects',
      },
      footerText: 'CIN: U40106GJ2020PTC112345 • GEDA Empanelled Rooftop Solar Channel Partner',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: `tmpl_commercial_10kw_${MASTER_ORG_ID}`,
      organizationId: MASTER_ORG_ID,
      templateName: 'Commercial 10kW On-Grid 3-Phase Industrial Kit',
      isDefault: false,
      isActive: true,
      companyInfo: {
        name: 'VIDEEP SOLAR SYSTEMS PVT LTD',
        tagline: 'Industrial Rooftop & Commercial Mega-Watt EPC Engineering',
        address: '402, Titanium City Centre, Prahlad Nagar, Ahmedabad, Gujarat - 380015',
        phone: '+91 98250 12345',
        email: 'industrial@videepsolar.com',
        website: 'https://videepsolar.com',
        gstin: '24AAACV1234A1Z7',
        pan: 'AAACV1234A',
        bankDetails: {
          bankName: 'HDFC Bank Ltd',
          accountName: 'VIDEEP SOLAR SYSTEMS PVT LTD',
          accountNumber: '50200088992211',
          ifscCode: 'HDFC0001234',
          branch: 'Prahlad Nagar Branch, Ahmedabad',
        },
      },
      defaultTerms: [
        'Commercial Terms: 25% Advance, 65% on dispatch against Proforma Invoice, 10% after trial run and synchronization.',
        'Structural Design: Certified wind engineering report for 150 km/h wind loads included.',
        'Remote Monitoring: Web & Mobile real-time telemetry dashboard with string-level power monitoring included.',
      ],
      defaultConditions: [
        'Validity: 20 Days.',
        'Grid Synchronization requires valid HT/LT consumer connection with active power factor correction.',
      ],
      defaultValidityDays: 20,
      defaultTaxRate: 13.8,
      signatureInfo: {
        signatoryName: 'VP Engineering & Industrial Projects',
        signatoryDesignation: 'Chief EPC Engineer',
      },
      footerText: 'Videep Solar Systems • Industrial Turnkey Solar Projects & Asset Management',
      createdAt: now,
      updatedAt: now,
    }
  ];

  for (const tmpl of templates) {
    await setDoc(doc(db, 'quotationTemplates', tmpl.id), tmpl, { merge: true });
  }
  console.log(`  ✔ Seeded ${templates.length} quotation templates with composite GST rules.\n`);

  // ---------------------------------------------------------------------------
  // 7. INITIAL SAMPLE CUSTOMERS & QUALIFIED LEADS
  // ---------------------------------------------------------------------------
  console.log('▶ [7/8] Seeding Initial Customers & Live Sales Pipeline...');
  
  // Sample Customer 1
  const custId = `cust_patel_textiles_${MASTER_ORG_ID}`;
  const customer = {
    id: custId,
    organizationId: MASTER_ORG_ID,
    customerNumber: 'CUST-2026-0001',
    name: 'Bhavesh Bhai Patel',
    companyName: 'Patel Textiles & Weaving Mill',
    customerType: 'Commercial',
    phone: '+91 98251 44556',
    email: 'bhavesh@pateltextiles.in',
    gstin: '24AABCP1122D1Z4',
    billingAddress: {
      street: 'Plot 102, GIDC Sachin Textile Hub',
      city: 'Surat',
      state: 'Gujarat',
      pincode: '394230',
    },
    shippingAddress: {
      street: 'Unit 4 Rooftop, GIDC Sachin',
      city: 'Surat',
      state: 'Gujarat',
      pincode: '394230',
    },
    totalRevenue: 0,
    outstandingReceivables: 0,
    status: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'customers', custId), customer, { merge: true });

  // Sample Lead 1 (Converted to Opportunity)
  const leadId = `lead_demo_001_${MASTER_ORG_ID}`;
  const lead = {
    id: leadId,
    organizationId: MASTER_ORG_ID,
    leadNumber: 'LD-2026-0001',
    name: 'Bhavesh Bhai Patel',
    contactPerson: 'Bhavesh Bhai Patel',
    companyName: 'Patel Textiles & Weaving Mill',
    phone: '+91 98251 44556',
    email: 'bhavesh@pateltextiles.in',
    address: 'Plot 102, GIDC Sachin Textile Hub',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '394230',
    source: 'Website Inquiry',
    customerType: 'Commercial',
    systemType: 'On-Grid',
    capacityKw: 10,
    estimatedValue: 550000,
    status: 'QUALIFIED',
    siteSurveyStatus: 'COMPLETED',
    roofAnalysisRemarks: 'RCC flat roof, south-facing, shadow-free 1200 sqft available. Suitable for 10kW.',
    priority: 'HIGH',
    temperature: 'HOT',
    assignedTo: 'system_admin',
    assignedToName: 'Admin Videep',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'leads', leadId), lead, { merge: true });

  // Sample Opportunity linked to Lead & Customer
  const oppId = `opp_demo_001_${MASTER_ORG_ID}`;
  const opportunity = {
    id: oppId,
    organizationId: MASTER_ORG_ID,
    opportunityNumber: 'OPP-2026-0001',
    title: '10kW Commercial Solar Rooftop - Patel Textiles',
    leadId: leadId,
    leadNumber: 'LD-2026-0001',
    customerId: custId,
    customerName: customer.name,
    customerPhone: customer.phone,
    capacityKw: 10,
    systemType: 'On-Grid',
    expectedValue: 550000,
    stage: 'QUALIFIED',
    probability: 80,
    assignedTo: 'system_admin',
    assignedToName: 'Admin Videep',
    expectedClosingDate: '2026-11-15T00:00:00.000Z',
    createdAt: now,
    updatedAt: now,
  };
  await setDoc(doc(db, 'opportunities', oppId), opportunity, { merge: true });
  console.log(`  ✔ Seeded customer (${customer.customerNumber}), qualified lead (${lead.leadNumber}), and opportunity (${opportunity.opportunityNumber}).\n`);

  // ---------------------------------------------------------------------------
  // 8. ATOMIC DOCUMENT SEQUENCES & ROUND-ROBIN SETTINGS
  // ---------------------------------------------------------------------------
  console.log('▶ [8/10] Establishing Atomic Document Sequences & Sales Assignment Settings...');
  const currentYear = new Date().getFullYear().toString();
  const sequences = [
    { id: `${MASTER_ORG_ID}_LEAD_${currentYear}`, prefix: 'LD', currentSequence: 1 },
    { id: `${MASTER_ORG_ID}_CUST_${currentYear}`, prefix: 'CUST', currentSequence: 1 },
    { id: `${MASTER_ORG_ID}_OPP_${currentYear}`, prefix: 'OPP', currentSequence: 1 },
    { id: `${MASTER_ORG_ID}_QUOT_${currentYear}`, prefix: 'QUOT', currentSequence: 0 },
    { id: `${MASTER_ORG_ID}_SO_${currentYear}`, prefix: 'SO', currentSequence: 0 },
    { id: `${MASTER_ORG_ID}_INV_${currentYear}`, prefix: 'INV', currentSequence: 0 },
    { id: `${MASTER_ORG_ID}_PI_${currentYear}`, prefix: 'PI', currentSequence: 0 },
    { id: `${MASTER_ORG_ID}_DC_${currentYear}`, prefix: 'DC', currentSequence: 0 },
    { id: `${MASTER_ORG_ID}_RCT_${currentYear}`, prefix: 'RCT', currentSequence: 0 },
  ];

  for (const seq of sequences) {
    try {
      console.log(`    Writing sequence: ${seq.id}`);
      await setDoc(doc(db, 'documentSequences', seq.id), {
        organizationId: MASTER_ORG_ID,
        prefix: seq.prefix,
        year: currentYear,
        currentSequence: seq.currentSequence,
        updatedAt: now,
      }, { merge: true });
    } catch (err: any) {
      console.error(`    ❌ Failed on sequence ${seq.id}:`, err.message);
      throw err;
    }
  }

  // Sales Assignment Round-Robin Pointer in documentSequences
  await setDoc(doc(db, 'documentSequences', `assign_ptr_${MASTER_ORG_ID}`), {
    organizationId: MASTER_ORG_ID,
    roundRobinIndex: 0,
    currentPointer: 0,
    eligibleUserIds: [`user_sales_${MASTER_ORG_ID}`, adminUid],
    updatedAt: now,
  }, { merge: true });

  try {
    console.log(`    Writing notification...`);
    const notifId = `notif_welcome_${Date.now()}`;
    await setDoc(doc(db, 'notifications', notifId), {
      id: notifId,
      organizationId: MASTER_ORG_ID,
      userId: adminUid,
      title: 'Cloud Backend Database Online',
      message: 'Master Firebase Firestore schema, multi-tenant isolation, and CPQ catalog ready for operation.',
      type: 'SYSTEM',
      read: false,
      isRead: false,
      createdAt: now,
      updatedAt: now,
    }, { merge: true });
  } catch (err: any) {
    console.error(`    ❌ Failed on notifications:`, err.message);
    throw err;
  }
  console.log(`  ✔ Initialized document sequences, sales assignment pointer, and welcome notification.\n`);

  // ---------------------------------------------------------------------------
  // 9. AUDIT LOG INITIALIZATION
  // ---------------------------------------------------------------------------
  console.log('▶ [9/10] Recording System Initialization Security Audit Log...');
  const auditId = `audit_init_${Date.now()}`;
  const auditRecord = {
    id: auditId,
    organizationId: MASTER_ORG_ID,
    action: 'SYSTEM_DATABASE_INITIALIZATION',
    module: 'SETTINGS',
    recordId: MASTER_ORG_ID,
    recordNumber: 'SYS-INIT',
    userId: adminUid,
    userName: 'Videep Super Administrator',
    timestamp: now,
    details: 'Live Firebase Firestore database initialized with root collections, RBAC matrix, warehouse depots, product catalog, quotation templates, and document sequences.',
    newData: {
      tenantOrg: MASTER_ORG_ID,
      seededRolesCount: roles.length,
      seededLocationsCount: locations.length,
      seededProductsCount: products.length,
      seededTemplatesCount: templates.length,
    }
  };
  await setDoc(doc(db, 'auditLogs', auditId), auditRecord);
  console.log(`  ✔ Initial audit record logged into /auditLogs (${auditId}).\n`);

  console.log('========================================================================');
  console.log('🎉 FIREBASE BACKEND AND DATABASE STRUCTURE INITIALIZED SUCCESSFULLY!');
  console.log('   Live Database URL: https://console.firebase.google.com/project/videep-solar/firestore');
  console.log('========================================================================');
}

// Execute seeder
seedFirebaseBackend()
  .then(() => {
    console.log('\n✅ Seeding process completed.');
    process.exit(0);
  })
  .catch((err) => {
    console.error('\n❌ Error during database seeding:', err);
    process.exit(1);
  });
