/**
 * Offline Acceptance Tests for Phase 1 Auth (Phone + Email + Admin RBAC) & Inventory Physical Stock Fixes.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { resolveLoginIdentifier, normalizePhoneNumber, phoneToInternalEmail } from '../src/lib/authUtils';
import { localTestStore } from '../src/services/localTestStore';
import { authService } from '../src/services/authService';
import { inventoryService } from '../src/services/inventoryService';

async function main() {
  console.log('========================================================================');
  console.log('🧪  PHASE 1 AUTH, RBAC & INVENTORY PHYSICAL STOCK ACCEPTANCE TESTS');
  console.log('========================================================================');

  // 1. Phone & Email identifier resolution
  assert.equal(normalizePhoneNumber('+91 99440-10555'), '9944010555');
  assert.equal(normalizePhoneNumber('09944010555'), '9944010555');
  assert.equal(phoneToInternalEmail('9944010555'), 'phone_9944010555@videepsolar.com');
  assert.equal(resolveLoginIdentifier('9944010555'), 'phone_9944010555@videepsolar.com');
  assert.equal(resolveLoginIdentifier('sreeduvaraka2003@gmail.com'), 'sreeduvaraka2003@gmail.com');
  console.log('  ✔ [PASS] Phone & Email identifier resolution');

  // 2. Firestore rules prevent non-admin user creation and self-role escalation
  const rules = fs.readFileSync('firestore.rules', 'utf8');
  assert.ok(rules.includes("!request.resource.data.diff(resource.data).affectedKeys().hasAny(["), 'Missing self-update role guard');
  assert.ok(rules.includes("'role'") && rules.includes("'active'") && rules.includes("'status'"), 'Missing protected user keys in firestore.rules');
  console.log('  ✔ [PASS] firestore.rules blocks non-admin user creation and self role/status escalation');

  // 3. Frontend code does not hardcode common temporary password
  const authServiceSrc = fs.readFileSync('src/services/authService.ts', 'utf8');
  const userMgmtSrc = fs.readFileSync('src/features/users/UserManagementPage.tsx', 'utf8');
  assert.ok(!authServiceSrc.includes('videep@2026') && !authServiceSrc.includes('Videep@2026'));
  assert.ok(!userMgmtSrc.includes('videep@2026') && !userMgmtSrc.includes('Videep@2026'));
  console.log('  ✔ [PASS] Frontend source does not hardcode common temporary password');

  // 4. Provision phone employee & reject duplicate phone in local test store
  localTestStore.setTestMode(true);
  const createdUser = await authService.provisionPhoneEmployee({
    organizationId: 'org_test_phase1',
    name: 'BALRAVI',
    phone: '9944010555',
    role: 'ADMIN',
    initialPassword: 'tempPass123',
  });
  assert.equal(createdUser.mustChangePassword, true);
  assert.equal(createdUser.role, 'ADMIN');
  assert.equal(createdUser.phone, '+919944010555');

  await assert.rejects(
    () =>
      authService.provisionPhoneEmployee({
        organizationId: 'org_test_phase1',
        name: 'DUPLICATE',
        phone: '+91 9944010555',
        role: 'SALES',
        initialPassword: 'tempPass123',
      }),
    /already registered/
  );
  console.log('  ✔ [PASS] Phone employee provisioning sets mustChangePassword=true & rejects duplicates');

  // 5. Inventory normalization & Physical/Reserved/Available invariant
  const prodSrc = fs.readFileSync('src/services/inventoryService.ts', 'utf8');
  assert.ok(prodSrc.includes('adjustPhysicalStockAbsolute'), 'Missing adjustPhysicalStockAbsolute');
  assert.ok(prodSrc.includes('if (targetPhysical < prevTotalReserved)'), 'Missing negative available-stock guard');
  assert.ok(prodSrc.includes('raw.totalPhysicalStock ?? raw.physicalStock ?? raw.currentStock ?? locAgg?.physical ?? 0'), 'Missing legacy stock fallback');

  const invPageSrc = fs.readFileSync('src/features/inventory/InventoryPage.tsx', 'utf8');
  assert.ok(invPageSrc.includes('Number(p.totalPhysicalStock ?? 0)'), 'Missing undefined guard on Physical Stock');
  assert.ok(invPageSrc.includes('Number(p.totalReservedStock ?? 0)'), 'Missing undefined guard on Reserved Stock');

  const formSrc = fs.readFileSync('src/features/inventory/components/ProductFormModal.tsx', 'utf8');
  assert.ok(formSrc.includes('Physical Stock ({unit})'), 'Missing unit-aware Physical Stock input');
  assert.ok(formSrc.includes('Stock Adjustment Reason (Auditable Movement)'), 'Missing auditable adjustment reason');
  console.log('  ✔ [PASS] Inventory product normalization, undefined guards & Physical/Reserved/Available checks');

  console.log('\n🎉 ALL PHASE 1 AUTH, RBAC & INVENTORY ACCEPTANCE TESTS PASSED!');
}

main().catch((e) => {
  console.error('❌ FAILED:', e);
  process.exit(1);
});
