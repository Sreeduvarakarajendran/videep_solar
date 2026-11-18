import { resolveRoleFromEmail, authService } from '../src/services/authService';
import { useAuthStore } from '../src/stores/useAuthStore';
import { UserProfile } from '../src/types';

export async function testAuthAndRoles(): Promise<{ name: string; passed: boolean; error?: string }> {
  try {
    // 1. Provisioning pattern helper test (non-hardcoded emails)
    const adminRole = resolveRoleFromEmail('ops.admin@videepsolar.com');
    if (adminRole !== 'ADMIN') throw new Error(`Expected ADMIN, got ${adminRole}`);

    const techRole = resolveRoleFromEmail('prem.technical@videepsolar.com');
    if (techRole !== 'TECHNICAL') throw new Error(`Expected TECHNICAL, got ${techRole}`);

    const salesRole = resolveRoleFromEmail('operation.sales@videepsolar.com');
    if (salesRole !== 'SALES') throw new Error(`Expected SALES, got ${salesRole}`);

    // 2. Account active & organization membership validation
    const activeProfile: UserProfile = {
      uid: 'u1',
      organizationId: 'org_videep_solar_main',
      name: 'Prem Tech',
      email: 'prem@videepsolar.com',
      phone: '9790211303',
      roleId: 'role_technical',
      role: 'TECHNICAL',
      active: true,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    if (!authService.isAccountActive(activeProfile)) {
      throw new Error('Expected active account to be valid');
    }

    const inactiveProfile: UserProfile = {
      ...activeProfile,
      active: false,
    };
    if (authService.isAccountActive(inactiveProfile)) {
      throw new Error('Expected suspended account to be invalid');
    }

    const orglessProfile: UserProfile = {
      ...activeProfile,
      organizationId: '',
    };
    if (authService.isAccountActive(orglessProfile)) {
      throw new Error('Expected account without organization membership to be invalid');
    }

    // 3. Zustand Auth Store Permissions & Role helpers (Technical executes Site Survey only)
    const store = useAuthStore.getState();
    store.setProfile(activeProfile);

    if (!store.isTechnician()) {
      throw new Error('Expected store.isTechnician() to be true');
    }
    if (store.isAdmin()) {
      throw new Error('Expected store.isAdmin() to be false for technician');
    }
    if (store.hasPermission('QUOTATION_CREATE')) {
      throw new Error('Expected technician NOT to have QUOTATION_CREATE permission');
    }
    if (store.hasPermission('SETTINGS_MANAGE')) {
      throw new Error('Expected technician NOT to have SETTINGS_MANAGE permission');
    }

    return { name: 'Authentication & Role Permissions', passed: true };
  } catch (err: any) {
    return { name: 'Authentication & Role Permissions', passed: false, error: err.message };
  }
}
