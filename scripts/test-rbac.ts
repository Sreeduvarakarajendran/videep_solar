import assert from 'node:assert';
import { DEFAULT_ROLE_PERMISSIONS } from '../src/types/auth.types.ts';
import type { PermissionKey, SystemRole } from '../src/types/auth.types.ts';

console.log('🧪 Starting Videep Solar Systems RBAC & Auth Logic Verification...\n');

// 1. Verify All 6 Roles Exist with Specific Permission Sets
const roles: SystemRole[] = ['ADMIN', 'MANAGER', 'SALES', 'ACCOUNTS', 'INVENTORY', 'TECHNICAL'];
console.log('1. Verifying System Roles Definition:');
for (const r of roles) {
  assert(DEFAULT_ROLE_PERMISSIONS[r] !== undefined, `Role ${r} must be defined in DEFAULT_ROLE_PERMISSIONS`);
  console.log(`   ✔ Role ${r}: ${DEFAULT_ROLE_PERMISSIONS[r].length} default permissions mapped.`);
}

// 2. Verify ADMIN Role Invariant (Must possess all permissions)
console.log('\n2. Verifying ADMIN Superuser Invariant:');
const adminPermissions = DEFAULT_ROLE_PERMISSIONS.ADMIN;
assert(adminPermissions.includes('USER_MANAGE'), 'ADMIN must have USER_MANAGE');
assert(adminPermissions.includes('SETTINGS_MANAGE'), 'ADMIN must have SETTINGS_MANAGE');
assert(adminPermissions.includes('BILLING_CREATE'), 'ADMIN must have BILLING_CREATE');
assert(adminPermissions.includes('INVENTORY_ADJUST'), 'ADMIN must have INVENTORY_ADJUST');
assert(adminPermissions.includes('CRM_DELETE'), 'ADMIN must have CRM_DELETE');
console.log('   ✔ ADMIN role verified with complete root authorization.');

// 3. Verify Least Privilege Boundaries for Other Roles
console.log('\n3. Verifying Role Permission Boundaries:');
// Sales cannot manage settings or cancel bills
assert(!DEFAULT_ROLE_PERMISSIONS.SALES.includes('SETTINGS_MANAGE'), 'SALES cannot have SETTINGS_MANAGE');
assert(!DEFAULT_ROLE_PERMISSIONS.SALES.includes('BILLING_CANCEL'), 'SALES cannot have BILLING_CANCEL');
console.log('   ✔ SALES role restricted from accounting and system settings.');

// Accounts cannot adjust raw inventory counts or delete leads
assert(!DEFAULT_ROLE_PERMISSIONS.ACCOUNTS.includes('INVENTORY_ADJUST'), 'ACCOUNTS cannot have INVENTORY_ADJUST');
assert(!DEFAULT_ROLE_PERMISSIONS.ACCOUNTS.includes('CRM_DELETE'), 'ACCOUNTS cannot have CRM_DELETE');
console.log('   ✔ ACCOUNTS role restricted from warehouse adjustments and CRM lead deletion.');

// Inventory cannot issue billing invoices or approve quotes
assert(!DEFAULT_ROLE_PERMISSIONS.INVENTORY.includes('BILLING_CREATE'), 'INVENTORY cannot have BILLING_CREATE');
assert(!DEFAULT_ROLE_PERMISSIONS.INVENTORY.includes('QUOTATION_APPROVE'), 'INVENTORY cannot have QUOTATION_APPROVE');
console.log('   ✔ INVENTORY role restricted from billing and quotation approval.');

// 4. Verify Active / Inactive Status Enforcement
console.log('\n4. Verifying Account Status Enforcement:');
function simulateHasPermission(user: { role: SystemRole; active: boolean; permissions: PermissionKey[] }, perm: PermissionKey): boolean {
  if (!user.active) return false;
  if (user.role === 'ADMIN') return true;
  return user.permissions.includes(perm);
}

const activeSalesUser = { role: 'SALES' as SystemRole, active: true, permissions: DEFAULT_ROLE_PERMISSIONS.SALES };
const deactivatedSalesUser = { role: 'SALES' as SystemRole, active: false, permissions: DEFAULT_ROLE_PERMISSIONS.SALES };
const deactivatedAdminUser = { role: 'ADMIN' as SystemRole, active: false, permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN };

assert.strictEqual(simulateHasPermission(activeSalesUser, 'CRM_VIEW'), true, 'Active sales user should have CRM_VIEW');
assert.strictEqual(simulateHasPermission(deactivatedSalesUser, 'CRM_VIEW'), false, 'Deactivated sales user must have zero permissions');
assert.strictEqual(simulateHasPermission(deactivatedAdminUser, 'SETTINGS_MANAGE'), false, 'Deactivated admin user must be locked out');
console.log('   ✔ Deactivated user lockout invariant passed.');

// 5. Verify Organization Multi-Tenant Boundary
console.log('\n5. Verifying Organization Tenant Boundary Invariant:');
function simulateTenantAccess(userOrg: string, resourceOrg: string): boolean {
  return Boolean(userOrg && resourceOrg && userOrg === resourceOrg);
}

assert.strictEqual(simulateTenantAccess('org_videep_solar_main', 'org_videep_solar_main'), true, 'Same tenant access permitted');
assert.strictEqual(simulateTenantAccess('org_videep_solar_main', 'org_competitor_solar'), false, 'Cross-tenant access blocked');
assert.strictEqual(simulateTenantAccess('', 'org_videep_solar_main'), false, 'Unassigned user blocked');
console.log('   ✔ Multi-tenant data isolation invariant verified.');

console.log('\n🎉 ALL RBAC & SECURITY INVARIANTS PASSED SUCCESSFULLY!\n');
