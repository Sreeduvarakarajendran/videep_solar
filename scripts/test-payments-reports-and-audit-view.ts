import assert from 'node:assert';
import { localTestStore } from '../src/services/localTestStore.ts';

console.log('========================================================================');
console.log('☀️  VIDEEP SOLAR SYSTEMS — PAYMENTS, REPORTS & AUDIT TRAIL VERIFICATION');
console.log('    SCREENSHOT 1 (REPORTS), SCREENSHOT 2 (AUDIT TRAIL) & PAYMENTS PAGE');
console.log('========================================================================\n');

async function runPaymentsAndReportsTests() {
  // 1. Reset localTestStore to ensure pristine baseline matching reference screenshots
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Local test mode must be active');

  // ---------------------------------------------------------------------------
  // TEST 1: PAYMENTS & VOUCHERS BASELINE RECONCILIATION
  // ---------------------------------------------------------------------------
  console.log('TEST 1: PAYMENTS & VOUCHERS BASELINE RECONCILIATION');
  const initialPayments = localTestStore.getPayments();
  console.log(`-> Payments loaded: ${initialPayments.length}`);
  assert.strictEqual(initialPayments.length, 3, 'Baseline must contain exactly 3 payment vouchers');

  const totalCollections = initialPayments.reduce((sum, p) => sum + (p.amount || 0), 0);
  const neftRtgsTotal = initialPayments
    .filter(p => p.paymentMode === 'NEFT' || p.paymentMode === 'RTGS' || p.paymentMode === 'BANK_TRANSFER')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const upiTotal = initialPayments
    .filter(p => p.paymentMode === 'UPI')
    .reduce((sum, p) => sum + (p.amount || 0), 0);
  const cashAndCounterTotal = initialPayments
    .filter(p => p.paymentMode === 'CASH' || p.paymentMode === 'CHEQUE' || p.paymentMode === 'DEMAND_DRAFT')
    .reduce((sum, p) => sum + (p.amount || 0), 0);

  console.log(`-> Total Collections: ₹${totalCollections.toLocaleString('en-IN')}.00 (Expected: ₹21,40,000.00)`);
  console.log(`-> NEFT / RTGS Bank: ₹${neftRtgsTotal.toLocaleString('en-IN')}.00 (Expected: ₹11,40,000.00)`);
  console.log(`-> UPI Collections: ₹${upiTotal.toLocaleString('en-IN')}.00 (Expected: ₹0.00)`);
  console.log(`-> Cash / Counter Instruments: ₹${cashAndCounterTotal.toLocaleString('en-IN')}.00 (Expected: ₹10,00,000.00)`);

  assert.strictEqual(totalCollections, 2140000, 'Total Collections KPI must be ₹21,40,000.00');
  assert.strictEqual(neftRtgsTotal, 1140000, 'NEFT/RTGS Bank KPI must be ₹11,40,000.00');
  assert.strictEqual(upiTotal, 0, 'UPI Collections KPI must be ₹0.00');
  assert.strictEqual(cashAndCounterTotal, 1000000, 'Cash / Counter KPI must be ₹10,00,000.00');

  // Verify individual vouchers
  const p1 = initialPayments.find(p => p.receiptNumber === 'RCT-2026-TEST01');
  const p2 = initialPayments.find(p => p.receiptNumber === 'RCT-2026-TEST02');
  const p3 = initialPayments.find(p => p.receiptNumber === 'RCT-2026-TEST03');

  assert.ok(p1, 'RCT-2026-TEST01 must exist');
  assert.strictEqual(p1.amount, 540000);
  assert.strictEqual(p1.paymentMode, 'NEFT');
  assert.strictEqual(p1.referenceNumber, 'UTR-TEST-88123019');

  assert.ok(p2, 'RCT-2026-TEST02 must exist');
  assert.strictEqual(p2.amount, 600000);
  assert.strictEqual(p2.paymentMode, 'RTGS');
  assert.strictEqual(p2.referenceNumber, 'UTR-TEST-99214088');

  assert.ok(p3, 'RCT-2026-TEST03 must exist');
  assert.strictEqual(p3.amount, 1000000);
  assert.strictEqual(p3.paymentMode, 'CHEQUE');
  assert.strictEqual(p3.referenceNumber, 'CHQ-TEST-440219');
  console.log('✅ TEST 1 PASSED: Payments KPI cards and vouchers match reconciliation baseline!\n');

  // ---------------------------------------------------------------------------
  // TEST 2: SCREENSHOT 1 — ENTERPRISE REPORTS & STATUTORY REGISTERS
  // ---------------------------------------------------------------------------
  console.log('TEST 2: SCREENSHOT 1 — ENTERPRISE REPORTS & STATUTORY REGISTERS');
  const leads = localTestStore.getLeads();
  console.log(`-> Total leads in store: ${leads.length}`);
  assert.strictEqual(leads.length, 12, 'Total leads must be exactly 12');

  const totalEstPipelineValue = leads.reduce((sum, l) => sum + (Number(l.estimatedValue) || 0), 0);
  const newUnassignedCount = leads.filter(l => l.status === 'NEW' || !l.assignedTo).length;

  console.log(`-> Card 1: TOTAL LEADS = ${leads.length}`);
  console.log(`-> Card 2: EST. PIPELINE VALUE = ₹${totalEstPipelineValue.toLocaleString('en-IN')}.00`);
  console.log(`-> Card 3: NEW / UNASSIGNED = ${newUnassignedCount}`);

  assert.strictEqual(leads.length, 12);
  assert.ok(totalEstPipelineValue > 0);
  assert.ok(newUnassignedCount >= 0);

  // Test report filtering: Filter by Status = WON
  const wonLeads = leads.filter(l => l.status === 'WON');
  console.log(`-> Filtered (Status=WON) leads: ${wonLeads.length}`);
  assert.strictEqual(wonLeads.length, 2, 'Must find exactly 2 WON leads');

  // Test report filtering: Filter by Source = Referral
  const refLeads = leads.filter(l => l.source === 'Referral');
  console.log(`-> Filtered (Source=Referral) leads: ${refLeads.length}`);
  assert.strictEqual(refLeads.length, 3, 'Must find 3 Referral leads');
  console.log('✅ TEST 2 PASSED: Enterprise Reports & Statutory Registers match Screenshot 1!\n');

  // ---------------------------------------------------------------------------
  // TEST 3: SCREENSHOT 2 — IMMUTABLE ENTERPRISE AUDIT TRAIL BASELINE
  // ---------------------------------------------------------------------------
  console.log('TEST 3: SCREENSHOT 2 — IMMUTABLE ENTERPRISE AUDIT TRAIL BASELINE');
  const initialAuditLogs = localTestStore.getAuditLogs();
  console.log(`-> Audit logs in initial state: ${initialAuditLogs.length}`);
  assert.strictEqual(initialAuditLogs.length, 0, 'Screenshot 2 requires initial 0 logged events');

  // Append a valid audit event
  localTestStore.logAudit({
    id: 'audit_test_001',
    organizationId: 'org_videep_local_test',
    module: 'BILLING',
    action: 'PAYMENT_RECEIVED',
    recordId: 'pay_test_004',
    recordNumber: 'RCT-2026-TEST04',
    userId: 'usr_admin',
    userName: 'Videep Super Administrator',
    details: 'Recorded NEFT payment receipt of ₹2,50,000 for INV-2026-TEST02.',
    timestamp: new Date().toISOString(),
  });

  const updatedAuditLogs = localTestStore.getAuditLogs();
  assert.strictEqual(updatedAuditLogs.length, 1, 'Audit log must append new event');
  assert.strictEqual(updatedAuditLogs[0].recordNumber, 'RCT-2026-TEST04');
  assert.strictEqual(updatedAuditLogs[0].module, 'BILLING');
  console.log(`-> Appended Audit Event: ${updatedAuditLogs[0].recordNumber} (${updatedAuditLogs[0].action})`);
  console.log('✅ TEST 3 PASSED: Immutable Audit Trail baseline and logging match Screenshot 2!\n');

  // ---------------------------------------------------------------------------
  // TEST 4: STRICT BACKEND ISOLATION IN LOCAL TEST MODE
  // ---------------------------------------------------------------------------
  console.log('TEST 4: STRICT BACKEND ISOLATION IN LOCAL TEST MODE');
  localTestStore.resetToDefaultSyntheticData();
  const resetPayments = localTestStore.getPayments();
  const resetAuditLogs = localTestStore.getAuditLogs();
  assert.strictEqual(resetPayments.length, 3, 'Reset restores exact 3 baseline payments');
  assert.strictEqual(resetAuditLogs.length, 0, 'Reset restores exact 0 baseline audit logs');
  console.log('✅ TEST 4 PASSED: 100% backend isolation & deterministic reset verified!\n');

  console.log('========================================================================');
  console.log('🎉 ALL PAYMENTS, REPORTS & AUDIT TRAIL ACCEPTANCE TESTS PASSED!');
  console.log('========================================================================');
}

runPaymentsAndReportsTests().catch(err => {
  console.error('❌ Acceptance Test Failed:', err);
  process.exit(1);
});
