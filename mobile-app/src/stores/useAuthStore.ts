import { create } from 'zustand';
import { User } from 'firebase/auth';
import { UserProfile, SystemRole, PermissionKey, DEFAULT_ROLE_PERMISSIONS } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';

interface AuthState {
  user: User | null;
  profile: UserProfile | null;
  role: SystemRole | null;
  permissions: PermissionKey[];
  isLoading: boolean;
  error: string | null;
  activeLocation: string; // e.g. 'All Locations', 'Coimbatore', 'Palani'

  setAuthUser: (user: User | null) => void;
  setProfile: (profile: UserProfile | null) => void;
  setLoading: (loading: boolean) => void;
  setError: (error: string | null) => void;
  setActiveLocation: (loc: string) => void;
  hasPermission: (permission: PermissionKey) => boolean;
  isAdmin: () => boolean;
  isTechnician: () => boolean;
  getOrganizationId: () => string;
  reset: () => void;
}

export const useAuthStore = create<AuthState>((set, get) => ({
  user: null,
  profile: null,
  role: null,
  permissions: [],
  isLoading: true,
  error: null,
  activeLocation: 'All Locations',

  setAuthUser: (user) => set({ user }),

  setProfile: (profile) => {
    const role = profile?.role || null;
    const permissions = role ? DEFAULT_ROLE_PERMISSIONS[role] || [] : [];
    set({
      profile,
      role,
      permissions,
      isLoading: false,
    });
  },

  setLoading: (isLoading) => set({ isLoading }),
  setError: (error) => set({ error }),
  setActiveLocation: (activeLocation) => set({ activeLocation }),

  hasPermission: (permission: PermissionKey) => {
    const { profile, role, permissions } = get();
    if (!profile || profile.active === false) return false;
    if (role === 'ADMIN') return true;
    return permissions.includes(permission);
  },

  isAdmin: () => {
    const { role } = get();
    return role === 'ADMIN' || role === 'MANAGER';
  },

  isTechnician: () => {
    const { role } = get();
    return role === 'TECHNICAL' || (role as string) === 'TECHNICIAN';
  },

  getOrganizationId: () => {
    const { profile } = get();
    return profile?.organizationId || DEFAULT_ORGANIZATION_ID;
  },

  reset: () => set({
    user: null,
    profile: null,
    role: null,
    permissions: [],
    isLoading: false,
    error: null,
  }),
}));
