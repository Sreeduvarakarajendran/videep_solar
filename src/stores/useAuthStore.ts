import { create } from 'zustand';
import { User } from 'firebase/auth';
import { UserProfile, Organization, PermissionKey, SystemRole, DEFAULT_ROLE_PERMISSIONS } from '@/types';

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  organization: Organization | null;
  permissions: PermissionKey[];
  role: SystemRole | null;
  isLoading: boolean;
  error: string | null;

  setAuthUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setOrganization: (org: Organization | null) => void;
  setPermissions: (permissions: PermissionKey[]) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  hasPermission: (permission: PermissionKey) => boolean;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  organization: null,
  permissions: [],
  role: null,
  isLoading: true,
  error: null,

  setAuthUser: (user) => set({ user }),
  
  setProfile: (profile) => {
    const role = profile?.role ?? null;
    // Derive initial baseline permissions if none explicitly configured yet
    const basePermissions = role ? DEFAULT_ROLE_PERMISSIONS[role] || [] : [];
    set({ 
      profile, 
      role,
      permissions: get().permissions.length > 0 ? get().permissions : basePermissions,
    });
  },

  setOrganization: (organization) => set({ organization }),
  setPermissions: (permissions) => set({ permissions }),
  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),

  hasPermission: (permission: PermissionKey) => {
    const { profile, role, permissions } = get();
    // Inactive users have zero permissions
    if (profile && profile.active === false) return false;
    // ADMIN has all permissions
    if (role === 'ADMIN') return true;
    return permissions.includes(permission);
  },

  reset: () => set({
    user: null,
    profile: null,
    organization: null,
    permissions: [],
    role: null,
    isLoading: false,
    error: null,
  }),
}));
