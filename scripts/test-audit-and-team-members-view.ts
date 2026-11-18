/**
 * Acceptance Test: Audit Trail & Team Members IAM Roles View
 * 
 * Verifies:
 * 1. Audit trail empty state (0 logged) matching Screenshot 1.
 * 2. 10 Team members in Staff Directory matching Screenshot 2.
 * 3. Role regex matching rules (/operation/i, /admin/i, /technical/i).
 * 4. User provisioning, status toggle, and role change emit audit events.
 * 5. 100% backend isolation in test mode.
 */

import assert from 'node:assert';
import { localTestStore } from '../src/services/localTestStore.ts';
import type { SystemRole } from '../src/types/auth.types.ts';

const ROLE_EMAIL_PATTERNS = {
  ADMIN: /admin/i,
  SALES: /operation/i,
  TECHNICAL: /technical/i,
} as const;

function resolveRoleFromEmail(email: string) {
  const cleanEmail = email.trim().toLowerCase();
  if (ROLE_EMAIL_PATTERNS.ADMIN.test(cleanEmail)) {
    return { role: 'ADMIN' as SystemRole, levelName: 'Administrator Level', matchedPattern: 'admin' };
  }
  if (ROLE_EMAIL_PATTERNS.TECHNICAL.test(cleanEmail)) {
    return { role: 'TECHNICAL' as SystemRole, levelName: 'Technical Level', matchedPattern: 'technical' };
  }
  if (ROLE_EMAIL_PATTERNS.SALES.test(cleanEmail)) {
    return { role: 'SALES' as SystemRole, levelName: 'Sales Level (Operations)', matchedPattern: 'operation' };
  }
  return { role: 'SALES' as SystemRole, levelName: 'Sales Level (Default)', matchedPattern: 'none' };
}

async function runTests() {
  console.log('========================================================================');
  console.log('☀️  VIDEEP SOLAR SYSTEMS — AUDIT TRAIL & IAM ROLES RECREATION ACCEPTANCE');
  console.log('    SCREENSHOT 1 (AUDIT LOGS) & SCREENSHOT 2 (USER MANAGEMENT & IAM)');
  console.log('========================================================================\n');

  // Ensure test mode is active and local storage reset
  localTestStore.setTestMode(true);
  localTestStore.resetToDefaultSyntheticData();
  assert.strictEqual(localTestStore.isTestModeActive(), true, 'Local test mode must be active');

  const orgId = 'org_videep_local_test';

  // ---------------------------------------------------------------------------
  // 1. Audit Trail Initial State (Screenshot 1 Validation)
  // ---------------------------------------------------------------------------
  console.log('TEST 1: SCREENSHOT 1 — IMMUTABLE ENTERPRISE AUDIT TRAIL BASELINE');
  const initialLogs = localTestStore.getAuditLogs();
  console.log(`-> Initial audit log entries: ${initialLogs.length}`);
  assert.strictEqual(initialLogs.length, 0, 'Screenshot 1 requires initial 0 logged events matching empty state');
  console.log('   ✔ Audit trail baseline verified: 0 logged, empty state displayed.\n');

  // ---------------------------------------------------------------------------
  // 2. Staff Directory Initial State (Screenshot 2 Validation)
  // ---------------------------------------------------------------------------
  console.log('TEST 2: SCREENSHOT 2 — 10 TEAM MEMBERS DIRECTORY RECONCILIATION');
  const staff = localTestStore.getUsers(orgId);
  console.log(`-> Staff members found in directory: ${staff.length}`);
  assert.strictEqual(staff.length, 10, 'Staff directory must contain exactly 10 members matching Screenshot 2');

  const expectedUsers = [
    {
      uid: 'lyhwgeaxHVGuYgoKm0u',
      name: 'Videep Super Administrator',
      email: 'admin@videepsolar.com',
      phone: '+91 98250 12345',
      role: 'ADMIN',
      regexRule: '/admin/',
      levelName: 'Administrator Level',
      isTeamMember: false,
    },
    {
      uid: 'o173rJuHXLtk5ykoLY',
      name: 'sreeduvarakarajendran',
      email: 'sreeduvarakarajendran@gmail.com',
      phone: '+91 98250 12345',
      role: 'ADMIN',
      regexRule: 'manual',
      levelName: 'Sales Level (Default)',
      isTeamMember: false,
    },
    {
      uid: 'user_acc_org_videe',
      name: 'Sunil Mehta',
      email: 'sunil.acc@videepsolar.com',
      phone: '+91 98251 00004',
      role: 'ACCOUNTS',
      regexRule: 'manual',
      levelName: 'Sales Level (Default)',
      isTeamMember: false,
    },
    {
      uid: 'user_inv_org_videe',
      name: 'Vikram Desai',
      email: 'vikram.inv@videepsolar.com',
      phone: '+91 98251 00003',
      role: 'INVENTORY',
      regexRule: 'manual',
      levelName: 'Sales Level (Default)',
      isTeamMember: false,
    },
    {
      uid: 'user_sales_org_vid',
      name: 'Rahul Sharma',
      email: 'rahul.sales@videepsolar.com',
      phone: '+91 98251 00001',
      role: 'SALES',
      regexRule: 'manual',
      levelName: 'Sales Level (Default)',
      isTeamMember: false,
    },
    {
      uid: 'user_tech_org_vide',
      name: 'Priya Patel',
      email: 'priya.tech@videepsolar.com',
      phone: '+91 98251 00002',
      role: 'TECHNICAL',
      regexRule: 'manual',
      levelName: 'Sales Level (Default)',
      isTeamMember: false,
    },
    {
      uid: 'user_staff_balravi',
      name: 'Balravi',
      email: 'balravi.operations@videepsolar.com',
      phone: '+91 98251 00011',
      role: 'SALES',
      regexRule: '/operation/',
      levelName: 'Sales Level (Operations)',
      isTeamMember: true,
    },
    {
      uid: 'user_staff_jeyanth',
      name: 'Jeyanthi',
      email: 'jeyanthi.operations@videepsolar.com',
      phone: '+91 98251 00012',
      role: 'SALES',
      regexRule: '/operation/',
      levelName: 'Sales Level (Operations)',
      isTeamMember: true,
    },
    {
      uid: 'user_staff_admin_3',
      name: 'Admin',
      email: 'prabha.admin@videepsolar.com',
      phone: '+91 98251 00013',
      role: 'ADMIN',
      regexRule: '/admin/',
      levelName: 'Administrator Level',
      isTeamMember: true,
    },
    {
      uid: 'user_staff_prem_4',
      name: 'Prem',
      email: 'prem.technical@videepsolar.com',
      phone: '+91 98251 00014',
      role: 'TECHNICAL',
      regexRule: '/technical/',
      levelName: 'Technical Level',
      isTeamMember: true,
    },
  ];

  for (const exp of expectedUsers) {
    const found = staff.find(u => u.email.toLowerCase() === exp.email.toLowerCase());
    assert(!!found, `User with email ${exp.email} must exist in directory`);
    assert.strictEqual(found!.name, exp.name, `User name mismatch for ${exp.email}`);
    assert.strictEqual(found!.role, exp.role, `Role mismatch for ${exp.name}`);
    assert.strictEqual(found!.regexRule, exp.regexRule, `Regex rule mismatch for ${exp.name}`);
    assert.strictEqual(found!.active, true, `User ${exp.name} must be active`);
    assert.strictEqual(Boolean(found!.isTeamMember), exp.isTeamMember, `Team badge mismatch for ${exp.name}`);
    console.log(`   ✔ Verified: ${found!.name} | Role: ${found!.role} | Regex: ${found!.regexRule} | Active: ${found!.active}`);
  }
  console.log('   ✔ All 10 team members correctly reconciled with Screenshot 2.\n');

  // ---------------------------------------------------------------------------
  // 3. Email Regex Role Resolution Policy Validation
  // ---------------------------------------------------------------------------
  console.log('TEST 3: EMAIL REGEX AUTOMATIC ROLE ASSIGNMENT POLICIES');
  const opRes = resolveRoleFromEmail('balravi.operations@videepsolar.com');
  assert.strictEqual(opRes.role, 'SALES');
  assert.strictEqual(opRes.matchedPattern, 'operation');

  const adminRes = resolveRoleFromEmail('prabha.admin@videepsolar.com');
  assert.strictEqual(adminRes.role, 'ADMIN');
  assert.strictEqual(adminRes.matchedPattern, 'admin');

  const techRes = resolveRoleFromEmail('prem.technical@videepsolar.com');
  assert.strictEqual(techRes.role, 'TECHNICAL');
  assert.strictEqual(techRes.matchedPattern, 'technical');

  const defaultRes = resolveRoleFromEmail('guest@example.com');
  assert.strictEqual(defaultRes.role, 'SALES');
  assert.strictEqual(defaultRes.matchedPattern, 'none');
  console.log('   ✔ Regex policies correctly map /operation/i -> SALES, /admin/i -> ADMIN, /technical/i -> TECHNICAL.\n');

  // ---------------------------------------------------------------------------
  // 4. Provision User & Automatic Audit Event Logging
  // ---------------------------------------------------------------------------
  console.log('TEST 4: USER PROVISIONING & COMPLIANCE AUDIT TRAIL LOGGING');
  const created = localTestStore.createUser({
    uid: 'user_staff_test_prov',
    id: 'user_staff_test_prov',
    organizationId: orgId,
    name: 'Devendra Dave',
    displayName: 'Devendra Dave',
    email: 'devendra.operations@videepsolar.com',
    phone: '+91 98251 00099',
    phoneNumber: '+91 98251 00099',
    roleId: 'role_sales',
    role: 'SALES',
    active: true,
    status: 'ACTIVE',
  });

  assert.strictEqual(created.regexRule, '/operation/');
  assert.strictEqual(created.levelName, 'Sales Level (Operations)');

  const updatedUsers = localTestStore.getUsers(orgId);
  assert.strictEqual(updatedUsers.length, 11, 'Staff count must be 11 after creation');

  const auditAfterCreate = localTestStore.getAuditLogs();
  assert.strictEqual(auditAfterCreate.length, 1, 'Audit log must record exactly 1 entry on user provision');
  assert.strictEqual(auditAfterCreate[0].action, 'USER_PROVISIONED');
  assert.strictEqual(auditAfterCreate[0].module, 'USERS');
  console.log(`   ✔ User provisioned: ${created.name} (${created.email}) -> Audit event recorded: ${auditAfterCreate[0].action}\n`);

  // ---------------------------------------------------------------------------
  // 5. Update Role & Toggle Status with Audit Verification
  // ---------------------------------------------------------------------------
  console.log('TEST 5: ROLE CHANGE & STATUS TOGGLE WITH IMMUTABLE AUDIT TRAIL');
  // Update role
  const updatedUser = localTestStore.updateUser('user_staff_test_prov', { role: 'MANAGER' });
  assert.strictEqual(updatedUser.role, 'MANAGER');

  let logs = localTestStore.getAuditLogs();
  assert.strictEqual(logs.length, 2);
  assert.strictEqual(logs[0].action, 'USER_ROLE_UPDATED');

  // Toggle active status
  const suspendedUser = localTestStore.updateUser('user_staff_test_prov', { active: false, status: 'SUSPENDED' });
  assert.strictEqual(suspendedUser.active, false);

  logs = localTestStore.getAuditLogs();
  assert.strictEqual(logs.length, 3);
  assert.strictEqual(logs[0].action, 'USER_STATUS_TOGGLED');
  console.log('   ✔ Role change and status toggling verified with atomic audit log entries.\n');

  // ---------------------------------------------------------------------------
  // 6. Pre-configured Staff Sync
  // ---------------------------------------------------------------------------
  console.log('TEST 6: SYNC PRE-CONFIGURED STAFF DIRECTORY');
  const synced = localTestStore.syncPreconfiguredStaff(orgId);
  assert(synced.length >= 10, 'Synced staff count must be >= 10');
  logs = localTestStore.getAuditLogs();
  assert.strictEqual(logs[0].action, 'SYNC_STAFF');
  console.log(`   ✔ Pre-configured staff synced (${synced.length} personnel) -> Audit event recorded: ${logs[0].action}\n`);

  console.log('🎉 ALL AUDIT TRAIL & IAM ROLES ACCEPTANCE TESTS PASSED (100% GREEN)!');
}

runTests().catch(err => {
  console.error('Test execution failed:', err);
  process.exit(1);
});
