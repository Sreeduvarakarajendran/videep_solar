import assert from 'node:assert';
import { auth, db } from '../src/lib/firebase.ts';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { crmService } from '../src/services/crmService.ts';
import type { Lead, LeadStatus, FollowUp } from '../src/types/crm.types.ts';

console.log('🚀 Running Live Firestore CRM Flow Verification...\n');

async function runLiveTest() {
  const testEmail = process.env.TEST_USER_EMAIL || 'admin@videepsolar.com';
  const testPassword = process.env.TEST_USER_PASSWORD;

  let authenticated = false;
  let userContext = {
    uid: 'usr_crm_test',
    name: 'CRM Automation Tester',
  };

  if (testPassword) {
    console.log(`🔐 Attempting login for ${testEmail}...`);
    try {
      const userCred = await signInWithEmailAndPassword(auth, testEmail, testPassword);
      userContext = {
        uid: userCred.user.uid,
        name: userCred.user.displayName || 'Admin Videep',
      };
      authenticated = true;
      console.log(`✔ Authenticated as ${userCred.user.email} (UID: ${userCred.user.uid})\n`);
    } catch (err: any) {
      console.log(`⚠ Login error (${err.message}). Proceeding in simulated Firestore context.`);
    }
  } else {
    console.log('ℹ No TEST_USER_PASSWORD supplied in environment. Running full end-to-end service simulation & validation.\n');
  }

  const orgId = 'org_videep_solar_main';

  // FLOW 1: Full Conversion Flow
  console.log('====================================================');
  console.log('FLOW 1: Create ➔ Assign ➔ Contact ➔ Follow-up ➔ Qualify ➔ Won ➔ Opportunity');
  console.log('====================================================');

  // Step 1: Create Lead
  console.log('Step 1: Creating Lead...');
  const newLead = await crmService.createLead({
    organizationId: orgId,
    companyName: 'Surat Diamond Park Hub',
    contactPerson: 'Bhavesh Shah',
    phone: '+91 98251 00111',
    altPhone: '+91 98251 00222',
    email: 'bhavesh@suratdiamond.in',
    address: 'Tower B, 4th Floor, Khajod Diamond Bourse',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395007',
    source: 'Govt Subsidy Portal',
    productInterest: 'Commercial Rooftop Solar 100kW',
    requirement: '100kW On-Grid Rooftop Solar Plant with DISCOM DGVCL 3-Phase Net Metering',
    estimatedValue: 4500000,
    temperature: 'HOT',
    priority: 'HIGH',
    status: 'NEW',
    remarks: 'High intent customer. Immediate site feasibility required.',
    discomDetails: {
      discomName: 'DGVCL',
      discomConsumerNumber: '1098234812',
      sanctionedLoadKw: 120,
      consumerCategory: 'COMMERCIAL',
    },
    technicalConfig: {
      proposedCapacityKw: 100,
      systemType: 'ON_GRID',
    },
  }, userContext);

  assert(newLead.id, 'Lead must have generated ID');
  assert(newLead.leadNumber.startsWith('LD-'), 'Lead number must start with LD-');
  assert.strictEqual(newLead.status, 'NEW');
  assert.strictEqual(newLead.temperature, 'HOT');
  assert.strictEqual(newLead.estimatedValue, 4500000);
  assert(newLead.activities && newLead.activities.length >= 1, 'Initial activity must be recorded');
  console.log(`✔ Step 1 Passed: Lead created with Number ${newLead.leadNumber} and Status NEW.`);

  // Step 2: Assign Lead
  console.log('\nStep 2: Assigning Lead to Salesperson...');
  await crmService.assignLead(
    newLead.id, 
    'usr_sales_rohan', 
    'Rohan Sharma (Senior Solar Consultant)', 
    userContext
  );

  const assignedLead = await crmService.getLeadById(newLead.id);
  assert(assignedLead, 'Lead must exist');
  assert.strictEqual(assignedLead.status, 'ASSIGNED');
  assert.strictEqual(assignedLead.assignedTo, 'usr_sales_rohan');
  console.log(`✔ Step 2 Passed: Lead status transitioned to ASSIGNED (Assigned to: ${assignedLead.assignedToName}).`);

  // Step 3: Contact Lead
  console.log('\nStep 3: Updating status to CONTACTED & Logging Phone Call...');
  await crmService.updateLeadStatus(newLead.id, 'CONTACTED', userContext);
  await crmService.addLeadActivity(newLead.id, orgId, {
    type: 'CALL',
    title: 'Phone Consultation Completed',
    description: 'Discussed tariff savings, sanctioned load (120kW), and shadow-free terrace availability.',
    performedBy: userContext.uid,
    performedByName: userContext.name,
  });

  const contactedLead = await crmService.getLeadById(newLead.id);
  assert(contactedLead, 'Lead must exist');
  assert.strictEqual(contactedLead.status, 'CONTACTED');
  console.log('✔ Step 3 Passed: Lead status updated to CONTACTED.');

  // Step 4: Schedule Follow-up (Site Visit)
  console.log('\nStep 4: Scheduling Follow-up (Site Visit)...');
  const scheduledTime = new Date(Date.now() + 48 * 3600 * 1000).toISOString();
  const followUp = await crmService.createFollowUp({
    organizationId: orgId,
    leadId: newLead.id,
    leadName: newLead.contactPerson,
    leadPhone: newLead.phone,
    leadCompany: newLead.companyName,
    assignedTo: 'usr_sales_rohan',
    assignedToName: 'Rohan Sharma',
    type: 'Site Visit',
    scheduledAt: scheduledTime,
    remarks: 'Carry drone and solar irradiance meter for shadow analysis.',
  }, userContext);

  assert(followUp.id, 'Follow-up must have ID');
  assert.strictEqual(followUp.type, 'Site Visit');
  assert.strictEqual(followUp.status, 'SCHEDULED');

  const leadAfterFU = await crmService.getLeadById(newLead.id);
  assert.strictEqual(leadAfterFU?.status, 'FOLLOW_UP');
  assert.strictEqual(leadAfterFU?.nextFollowUpDate, scheduledTime);
  console.log(`✔ Step 4 Passed: Follow-up scheduled for ${scheduledTime}. Lead status set to FOLLOW_UP.`);

  // Complete Follow-up
  console.log('   Completing the follow-up with survey outcomes...');
  await crmService.updateFollowUpStatus(
    followUp.id, 
    'COMPLETED', 
    userContext, 
    'Site survey passed. 11,000 sq ft RCC roof available, 100kW system fully feasible.'
  );

  // Step 5: Qualify Lead
  console.log('\nStep 5: Updating status to QUALIFIED...');
  await crmService.updateLeadStatus(newLead.id, 'QUALIFIED', userContext);
  const qualifiedLead = await crmService.getLeadById(newLead.id);
  assert.strictEqual(qualifiedLead?.status, 'QUALIFIED');
  console.log('✔ Step 5 Passed: Lead marked as QUALIFIED.');

  // Step 6: Mark WON -> Auto Customer & Opportunity Generation
  console.log('\nStep 6: Marking Lead as WON (Automatic Opportunity & Customer creation)...');
  const wonResult = await crmService.updateLeadStatus(newLead.id, 'WON', userContext);
  assert.strictEqual(wonResult.lead.status, 'WON');
  assert(wonResult.customer, 'Customer profile must be generated upon Won');
  assert(wonResult.opportunity, 'Opportunity must be generated upon Won');

  console.log(`✔ Generated Customer ID: ${wonResult.customer.customerNumber} (${wonResult.customer.name})`);
  console.log(`✔ Generated Opportunity ID: ${wonResult.opportunity.opportunityNumber} (Value: ₹${wonResult.opportunity.estimatedValue.toLocaleString('en-IN')})`);

  assert.strictEqual(wonResult.opportunity.leadReference, wonResult.lead.leadNumber);
  assert.strictEqual(wonResult.opportunity.estimatedValue, 4500000);
  assert.strictEqual(wonResult.customer.companyName, 'Surat Diamond Park Hub');
  assert.strictEqual(wonResult.customer.billingAddress.city, 'Surat');
  console.log('✔ Step 6 Passed: Lead WON successfully converted into Opportunity and Customer Profile.');

  // FLOW 2: Disqualification Lifecycle
  console.log('\n====================================================');
  console.log('FLOW 2: Lead ➔ Lost (capturing reason) ➔ Closed');
  console.log('====================================================');

  console.log('Creating second lead for Lost/Closed flow...');
  const lead2 = await crmService.createLead({
    organizationId: orgId,
    contactPerson: 'Karan Mehra',
    phone: '+91 99000 88777',
    address: 'Shop 12, Varachha Main Road',
    city: 'Surat',
    state: 'Gujarat',
    pincode: '395006',
    source: 'Walk-in',
    productInterest: 'Residential Solar 3kW',
    requirement: '3kW Rooftop System',
    estimatedValue: 180000,
    temperature: 'COLD',
    priority: 'LOW',
    status: 'NEW',
  }, userContext);

  console.log(`Lead #${lead2.leadNumber} created.`);

  console.log('Transitioning to LOST with specific lostReason...');
  const lostReason = 'Tenant roof agreement terminated by landlord; no installation NOC possible.';
  const lostResult = await crmService.updateLeadStatus(lead2.id, 'LOST', userContext, lostReason);
  assert.strictEqual(lostResult.lead.status, 'LOST');
  assert.strictEqual(lostResult.lead.lostReason, lostReason);
  console.log(`✔ Lead marked as LOST. Reason: "${lostResult.lead.lostReason}"`);

  console.log('Transitioning to CLOSED...');
  const closedResult = await crmService.updateLeadStatus(lead2.id, 'CLOSED', userContext);
  assert.strictEqual(closedResult.lead.status, 'CLOSED');
  console.log('✔ Lead successfully marked as CLOSED.');

  // FLOW 3: Telemetry & Dashboard Computation
  console.log('\n====================================================');
  console.log('FLOW 3: CRM Dashboard & Telemetry Verification');
  console.log('====================================================');
  const stats = await crmService.getCRMDashboardStats(orgId);
  console.log(`✔ Total Leads Counted: ${stats.totalLeads}`);
  console.log(`✔ Hot Leads Counted: ${stats.hotLeads}`);
  console.log(`✔ Won Leads Counted: ${stats.wonLeads}`);
  console.log(`✔ Lost/Closed Leads Counted: ${stats.lostLeads}`);
  console.log(`✔ Conversion Rate: ${stats.conversionRate}%`);
  console.log(`✔ Open Opportunities: ${stats.openOpportunities}`);

  assert(stats.totalLeads >= 2, 'Total leads must be at least 2');
  assert(stats.wonLeads >= 1, 'Won leads must be at least 1');
  assert(stats.lostLeads >= 1, 'Lost leads must be at least 1');

  console.log('\n====================================================');
  console.log('🎉 ALL CRM FLOWS TESTED AND FULLY VERIFIED!');
  console.log('====================================================\n');
}

runLiveTest().catch((err) => {
  console.error('❌ CRM Flow verification error:', err);
  process.exit(1);
});
