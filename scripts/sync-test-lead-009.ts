import { auth, db } from '../src/lib/firebase';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';

async function syncLead() {
  console.log('=== SYNCING ASSIGNED LEAD TO FIRESTORE ===');
  
  // 1. Sign in as Admin
  await signInWithEmailAndPassword(auth, 'admin@videepsolar.com', 'VideepAdmin@2026!');
  console.log('✔ Authenticated as Admin');

  const now = new Date().toISOString();
  const techUid = 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3';
  const techEmail = 'sreeduvaraka2003@gmail.com';
  const techName = 'Sreedhu Varaka';

  const salesOrderForm = {
    customerName: 'Dr. S. Preethi (Dentist)',
    customerContactNumber: '+91 99999 00009',
    billingAddress: '102, Royal Plaza, Kalawad Road, Coimbatore, Tamil Nadu',
    tnebConsumerName: 'Dr. S. Preethi',
    tnebConsumerNumber: '095780101519',
    tnebRegisteredMobileNumber: '+91 99999 00009',
    ebSanctionedLoadAndPhase: '3 Phase, 5 kW',
    tariffCode: 'LA1A / Commercial Clinic',
    averageUnitsPerMonth: '650',
    solarPlantCapacity: '5 kWp',
    expectedUnitsProducedPerMonth: '600',
    expectedBimonthlyBill: '₹6,800',
    panelMakeWattsAndNos: 'Waaree 540W Mono PERC (10 Nos)',
    inverterMakeAndCapacity: 'Growatt 5kW 3-Phase',
    structureRoofTop: 'HDGI Elevated Rooftop Structure',
    totalProjectCost: '290000',
    subsidy: '78000',
    notes: 'Customer requested rooftop installation on RCC flat roof.',
    savedAt: now,
    submittedAt: now,
    submittedBy: 'user_sales_03',
    submittedByName: 'Amit Sharma (Sales)',
  };

  const lead009Data = {
    id: 'test_lead_009',
    leadNumber: 'TEST-LEAD-009',
    organizationId: 'org_videep_solar_main',
    contactPerson: 'Dr. S. Preethi (Dentist)',
    name: 'Dr. S. Preethi (Dentist)',
    companyName: '[TEST] Modern Dental Clinic',
    phone: '+91 99999 00009',
    phoneNumber: '+91 99999 00009',
    email: 'lead9_preethi@example.com',
    address: '102, Royal Plaza, Kalawad Road, Coimbatore, Tamil Nadu',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641001',
    source: 'Digital Ads',
    productInterest: 'Commercial Rooftop',
    status: 'ASSIGNED',
    temperature: 'WARM',
    priority: 'HIGH',
    estimatedValue: 290000,
    assignedTo: 'user_sales_03',
    assignedToName: 'Amit Sharma (Sales)',
    salesExecutiveId: 'user_sales_03',
    salesExecutiveName: 'Amit Sharma (Sales)',
    technicalEngineerId: techUid,
    technicalEngineerName: techName,
    assignedTechnicalId: techUid,
    assignedTechnicalName: techName,
    technicalAssignedAt: now,
    transferredBy: 'user_sales_03',
    transferredByName: 'Amit Sharma (Sales)',
    transferReason: 'Phase 2 Sales Order Form completed. Assigned for Phase 3 Site Survey Checklist.',
    salesOrderFormStatus: 'COMPLETED',
    salesOrderForm,
    siteSurveyFormStatus: 'NOT_STARTED',
    siteSurveyStatus: 'NOT_STARTED',
    isQuotationReady: true,
    requirement: '5 kWp Rooftop Solar for commercial clinic premises',
    ebBill: '₹6,800/mo',
    createdAt: now,
    updatedAt: now,
  };

  // Write with both doc ID 'test_lead_009' and 'TEST-LEAD-009' for robust lookup
  await setDoc(doc(db, 'leads', 'test_lead_009'), lead009Data, { merge: true });
  console.log('✔ Successfully saved test_lead_009 to Firestore');

  await setDoc(doc(db, 'leads', 'TEST-LEAD-009'), { ...lead009Data, id: 'TEST-LEAD-009' }, { merge: true });
  console.log('✔ Successfully saved TEST-LEAD-009 alias doc to Firestore');

  // Also sync a second active lead for Coimbatore
  const leadShanmugam = {
    id: 'lead_cbe_shanmugam_001',
    leadNumber: 'LD-2026-0001',
    organizationId: 'org_videep_solar_main',
    contactPerson: 'S. Shanmugam',
    name: 'S. Shanmugam',
    companyName: 'Shanmugam Textiles',
    phone: '+91 94433 12345',
    phoneNumber: '+91 94433 12345',
    email: 'shanmugam@example.com',
    address: '142, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu',
    city: 'Coimbatore',
    district: 'Coimbatore',
    state: 'Tamil Nadu',
    pincode: '641012',
    source: 'Website Inquiry',
    productInterest: 'Commercial Rooftop',
    status: 'ASSIGNED',
    temperature: 'HOT',
    priority: 'HIGH',
    estimatedValue: 320000,
    assignedTo: 'user_sales_01',
    assignedToName: 'Rajesh Kumar (Sales)',
    salesExecutiveId: 'user_sales_01',
    salesExecutiveName: 'Rajesh Kumar (Sales)',
    technicalEngineerId: techUid,
    technicalEngineerName: techName,
    assignedTechnicalId: techUid,
    assignedTechnicalName: techName,
    technicalAssignedAt: now,
    transferredBy: 'admin',
    transferredByName: 'Admin',
    transferReason: 'Sales order form completed. Assigned for Site Survey.',
    salesOrderFormStatus: 'COMPLETED',
    salesOrderForm: {
      customerName: 'S. Shanmugam',
      customerContactNumber: '+91 94433 12345',
      billingAddress: '142, Cross Cut Road, Gandhipuram, Coimbatore, Tamil Nadu',
      tnebConsumerName: 'S. Shanmugam',
      tnebConsumerNumber: '031200456789',
      tnebRegisteredMobileNumber: '+91 94433 12345',
      ebSanctionedLoadAndPhase: '3 Phase, 10 kW',
      tariffCode: 'LT3B / Commercial',
      averageUnitsPerMonth: '900',
      solarPlantCapacity: '5 kWp',
      expectedUnitsProducedPerMonth: '620',
      expectedBimonthlyBill: '₹9,500',
      panelMakeWattsAndNos: 'Waaree 540W Mono PERC (10 Nos)',
      inverterMakeAndCapacity: 'Growatt 5kW 3-Phase',
      structureRoofTop: 'Elevated GI Structure',
      totalProjectCost: '320000',
      subsidy: '78000',
      notes: 'Textile shop rooftop. Accessible via external staircase.',
      savedAt: now,
      submittedAt: now,
    },
    siteSurveyFormStatus: 'NOT_STARTED',
    siteSurveyStatus: 'NOT_STARTED',
    isQuotationReady: true,
    createdAt: now,
    updatedAt: now,
  };

  await setDoc(doc(db, 'leads', 'lead_cbe_shanmugam_001'), leadShanmugam, { merge: true });
  console.log('✔ Successfully saved lead_cbe_shanmugam_001 to Firestore');
}

syncLead().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
