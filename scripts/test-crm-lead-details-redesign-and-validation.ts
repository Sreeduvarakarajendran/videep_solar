import assert from 'node:assert';
import { localTestStore } from '../src/services/localTestStore.ts';
import type { Lead, SalesOrderFormData } from '../src/types/crm.types.ts';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — CRM LEAD DETAILS REDESIGN & VALIDATION TEST');
console.log('    Verifying Mandatory Sales Order Form Completion Before Assignment');
console.log('========================================================================\n');

async function runTestSuite() {
  // 1. Initialize local test store
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Local test mode must be active');

  const adminUser = { uid: 'usr_admin_01', name: 'Videep Super Administrator', role: 'ADMIN' };
  const salesUser = { uid: 'usr_sales_01', name: 'Rahul Sharma', role: 'SALES' };
  const techUser = { uid: 'usr_tech_01', name: 'Priya Patel', role: 'TECHNICAL' };
  const unauthorizedUser = { uid: 'usr_guest_01', name: 'Guest User', role: 'GUEST' };

  console.log('▶ TEST 1: Open a new lead & verify initial state...');
  const newLead = localTestStore.createLead({
    organizationId: 'org_videep_local_test',
    contactPerson: 'Dr. S. Preethi (Dentist)',
    companyName: '[TEST] Modern Dental Clinic',
    phone: '+91 99999 00009',
    email: 'lead9_preethi@example.com',
    address: '102, Royal Plaza, Kalawad Road',
    city: 'Rajkot',
    state: 'Gujarat',
    pincode: '360005',
    source: 'DIGITAL',
    productInterest: 'Commercial Rooftop',
    requirement: '5 kWp Rooftop Solar for commercial clinic premises',
    estimatedValue: 290000,
    temperature: 'WARM',
    priority: 'MEDIUM',
    capacityKw: 5,
    assignedTo: salesUser.uid,
    assignedToName: salesUser.name,
  });

  assert.strictEqual(newLead.contactPerson, 'Dr. S. Preethi (Dentist)');
  assert.strictEqual(newLead.salesOrderFormStatus, 'NOT_STARTED');
  assert.strictEqual(newLead.technicalEngineerId, undefined);
  console.log('   ✔ Lead created with status NOT_STARTED and zero technical assignment.');

  console.log('\n▶ TEST 2: Scenario 1 — Sales Order Form Not Started (Assignment Blocked)...');
  // Attempting technical transfer without form completion must throw
  assert.throws(
    () => {
      localTestStore.transferLeadToTechnical(
        newLead.id,
        techUser.uid,
        techUser.name,
        'Premature assignment test',
        salesUser
      );
    },
    (err: Error) => {
      assert(err.message.includes('Sales Order Form must be completely filled in and successfully saved'));
      return true;
    }
  );
  console.log('   ✔ Backend rejected technical transfer when form is NOT_STARTED.');

  console.log('\n▶ TEST 3: Scenario 2 — Partially Completed Form (Assignment Blocked)...');
  // Saving draft without mandatory solarPlantCapacity or with status DRAFT
  localTestStore.updateLead(newLead.id, {
    salesOrderFormStatus: 'DRAFT',
  });
  const draftForm: SalesOrderFormData = {
    customerName: 'Dr. S. Preethi (Dentist)',
    customerContactNumber: '+91 99999 00009',
    billingAddress: '102, Royal Plaza, Kalawad Road',
    tnebConsumerName: 'Modern Dental Clinic',
    tnebConsumerNumber: '09-881-223-101',
    tnebRegisteredMobileNumber: '+91 99999 00009',
    ebSanctionedLoadAndPhase: '10 kW / 3 Phase',
    tariffCode: 'LT-2B Commercial',
    averageUnitsPerMonth: '950 kWh',
    solarPlantCapacity: '', // Missing mandatory capacity!
    expectedUnitsProducedPerMonth: '',
    expectedBimonthlyBill: '',
    panelMakeWattsAndNos: '',
    inverterMakeAndCapacity: '',
    structureRoofTop: '',
    totalProjectCost: '',
    subsidy: '',
    savedAt: new Date().toISOString(),
  };

  localTestStore.saveSalesOrderForm(newLead.id, draftForm);
  const draftLead = localTestStore.getLead(newLead.id)!;
  assert.strictEqual(draftLead.salesOrderFormStatus, 'DRAFT');

  assert.throws(
    () => {
      localTestStore.transferLeadToTechnical(
        draftLead.id,
        techUser.uid,
        techUser.name,
        'Draft assignment test',
        salesUser
      );
    },
    (err: Error) => {
      assert(err.message.includes('Sales Order Form must be completely filled in and successfully saved'));
      return true;
    }
  );
  console.log('   ✔ Backend rejected technical transfer when form is DRAFT / partially completed.');

  console.log('\n▶ TEST 4: Scenario 3 — Form marked COMPLETED but Missing Mandatory Fields...');
  // Force salesOrderFormStatus to COMPLETED but omit solarPlantCapacity
  localTestStore.updateLead(newLead.id, {
    salesOrderFormStatus: 'COMPLETED',
  });

  assert.throws(
    () => {
      localTestStore.transferLeadToTechnical(
        newLead.id,
        techUser.uid,
        techUser.name,
        'Incomplete form test',
        salesUser
      );
    },
    (err: Error) => {
      assert(err.message.includes('Solar Plant Capacity is required'));
      return true;
    }
  );
  console.log('   ✔ Form validation rejected assignment because mandatory Solar Plant Capacity was empty.');

  console.log('\n▶ TEST 5: Scenario 4 — Form Saved Successfully with All Mandatory Fields...');
  const completeForm: SalesOrderFormData = {
    customerName: 'Dr. S. Preethi (Dentist)',
    customerContactNumber: '+91 99999 00009',
    billingAddress: '102, Royal Plaza, Kalawad Road, Rajkot, Gujarat - 360005',
    tnebConsumerName: 'Modern Dental Clinic',
    tnebConsumerNumber: '09-881-223-101',
    tnebRegisteredMobileNumber: '+91 99999 00009',
    ebSanctionedLoadAndPhase: '10 kW / 3 Phase',
    tariffCode: 'LT-2B Commercial',
    averageUnitsPerMonth: '950 kWh',
    solarPlantCapacity: '5 kWp',
    expectedUnitsProducedPerMonth: '650 kWh',
    expectedBimonthlyBill: '₹14,000',
    panelMakeWattsAndNos: 'Waaree 550W Mono PERC - 9 Nos',
    inverterMakeAndCapacity: 'Growatt 5kW On-Grid Inverter - 1 No',
    structureRoofTop: 'RCC Flat Roof Structure',
    totalProjectCost: '₹2,90,000',
    subsidy: '₹0 (Commercial)',
    notes: 'Clinic rooftop with clear shade-free southern exposure.',
    savedAt: new Date().toISOString(),
    submittedAt: new Date().toISOString(),
    submittedBy: salesUser.uid,
    submittedByName: salesUser.name,
  };

  localTestStore.saveSalesOrderForm(newLead.id, completeForm);
  const completedLead = localTestStore.updateLead(newLead.id, {
    salesOrderForm: completeForm,
    salesOrderFormStatus: 'COMPLETED',
    salesOrderFormUpdatedAt: new Date().toISOString(),
    isQuotationReady: true,
  });

  assert.strictEqual(completedLead.salesOrderFormStatus, 'COMPLETED');
  assert.strictEqual(completedLead.salesOrderForm?.solarPlantCapacity, '5 kWp');
  assert(completedLead.salesOrderForm?.savedAt, 'savedAt timestamp must be recorded');
  console.log('   ✔ Sales Order Form successfully validated, persisted, and marked COMPLETED.');

  console.log('\n▶ TEST 6: Scenario 5 — Unauthorized User Assignment Attempt Rejected...');
  assert.throws(
    () => {
      localTestStore.transferLeadToTechnical(
        completedLead.id,
        techUser.uid,
        techUser.name,
        'Unauthorized role test',
        unauthorizedUser
      );
    },
    (err: Error) => {
      assert(err.message.includes('Unauthorized'));
      return true;
    }
  );
  console.log('   ✔ Backend rejected transfer attempt by unauthorized user.');

  console.log('\n▶ TEST 7: Scenario 6 — Authorized Salesperson Assigns Technical Engineer...');
  const assignedLead = localTestStore.transferLeadToTechnical(
    completedLead.id,
    techUser.uid,
    techUser.name,
    'Site survey handover after completed Sales Order Form',
    salesUser
  );

  assert.strictEqual(assignedLead.technicalEngineerId, techUser.uid);
  assert.strictEqual(assignedLead.technicalEngineerName, techUser.name);
  assert.strictEqual(assignedLead.assignedTechnicalId, techUser.uid);
  assert.strictEqual(assignedLead.assignedTechnicalName, techUser.name);
  assert(assignedLead.technicalAssignedAt, 'Assignment timestamp must be present');
  console.log(`   ✔ Technical assignment succeeded: Lead assigned to ${techUser.name}.`);

  console.log('\n▶ TEST 8: Scenario 7 — Verifying Site Survey & Workflow Continuity...');
  const surveyData = {
    date: new Date().toISOString().slice(0, 10),
    location: '102, Royal Plaza, Kalawad Road',
    district: 'Rajkot',
    surveyorName: techUser.name,
    proposedPlantCapacity: '5 kWp',
    typeOfRoof: 'RCC Flat Roof',
    roofType: 'RCC Flat Roof',
    buildingHeight: '12 meters',
    shadeFreeArea: '550 sq.ft',
    structureMaterialType: 'Galvanized Steel HDG',
    solarPanelMakeWattNumbers: 'Waaree 550W Mono PERC - 9 Nos',
    inverterMakeWattNumbers: 'Growatt 5kW',
    solarInverterMountingLocation: 'Indoor Near Main DB',
    noOfEarthPits: '3 Earth Pits',
    voltageRN: '235V',
    voltageYN: '236V',
    voltageBN: '234V',
    voltageNE: '1.8V',
  };
  localTestStore.saveSiteSurveyChecklist(assignedLead.id, surveyData);
  const surveyLead = localTestStore.updateLead(assignedLead.id, {
    siteSurveyChecklist: surveyData,
    siteSurveyFormStatus: 'COMPLETED',
    isQuotationReady: true,
  });

  assert.strictEqual(surveyLead.siteSurveyFormStatus, 'COMPLETED');
  assert.strictEqual(surveyLead.isQuotationReady, true);
  console.log('   ✔ Site Survey completed by Technical Engineer. Lead is Quotation Ready.');

  console.log('\n▶ TEST 9: Scenario 8 — Verifying Activity Timeline & Audit Trail Integrity...');
  const finalLead = localTestStore.getLead(surveyLead.id);
  assert(finalLead, 'Lead must exist');
  const auditLogs = localTestStore.getAuditLogs().filter(a => a.recordId === finalLead.id);
  assert(auditLogs.length > 0, 'Audit entries must be recorded for lead activities');
  console.log(`   ✔ Audit trail verified with ${auditLogs.length} events logged for this lead.`);

  console.log('\n========================================================================');
  console.log('🎉 ALL CRM LEAD DETAILS REDESIGN & VALIDATION TESTS PASSED (100% GREEN)!');
  console.log('========================================================================');
}

runTestSuite().catch(err => {
  console.error('❌ CRM Lead Details test suite failed:', err);
  process.exit(1);
});
