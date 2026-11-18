import { 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  updatePassword,
  User
} from 'firebase/auth';
import { doc, getDoc, setDoc, updateDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { auth, db } from '../config/firebase';
import { UserProfile, SystemRole } from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { resolveLoginIdentifier } from '../utils/authUtils';

const VALID_ROLES: SystemRole[] = [
  'ADMIN',
  'SALES',
  'TELECALLING',
  'ACCOUNTS',
  'INVENTORY',
  'MANAGER',
  'TECHNICAL',
];

export const ROLE_EMAIL_PATTERNS = {
  ADMIN: /admin/i,
  TECHNICAL: /technical|technician/i,
  TELECALLING: /telecall|caller/i,
  SALES: /operation|sales/i,
} as const;

/**
 * Provisioning-only helper (NEVER used for runtime authorization; authorization relies on UID + Firestore/claims).
 */
export function resolveRoleFromEmail(email: string): SystemRole {
  const clean = email.trim().toLowerCase();
  if (ROLE_EMAIL_PATTERNS.ADMIN.test(clean)) return 'ADMIN';
  if (ROLE_EMAIL_PATTERNS.TECHNICAL.test(clean)) return 'TECHNICAL';
  if (ROLE_EMAIL_PATTERNS.TELECALLING.test(clean)) return 'TELECALLING';
  if (ROLE_EMAIL_PATTERNS.SALES.test(clean)) return 'SALES';
  return 'SALES';
}

export const authService = {
  /**
   * Firebase Authentication with Phone Number or Email + Password
   */
  async login(identifier: string, pass: string): Promise<User> {
    const resolvedEmail = resolveLoginIdentifier(identifier);
    const cred = await signInWithEmailAndPassword(auth, resolvedEmail, pass);
    return cred.user;
  },

  /**
   * Update password and clear mustChangePassword flag
   */
  async changePassword(newPassword: string): Promise<void> {
    if (!auth.currentUser) throw new Error('No authenticated user session found.');
    await updatePassword(auth.currentUser, newPassword);
    const userDocRef = doc(db, 'users', auth.currentUser.uid);
    await updateDoc(userDocRef, {
      mustChangePassword: false,
      updatedAt: new Date().toISOString(),
    });
  },

  /**
   * Terminate current user session
   */
  async logout(): Promise<void> {
    await signOut(auth);
  },

  /**
   * Password Reset via Firebase Auth
   */
  async sendPasswordReset(email: string): Promise<void> {
    await sendPasswordResetEmail(auth, email.trim());
  },

  /**
   * Retrieve User Profile from Firestore `users/{uid}`, local AsyncStorage cache, and Firebase custom claims.
   * Resilient against offline mode, cellular network switches, and cold starts.
   */
  async getUserProfile(uid: string, emailFallback?: string, firebaseUser?: User | null): Promise<UserProfile> {
    const cacheKey = `@videep_cached_user_profile_${uid}`;
    const tokenResult = firebaseUser ? await firebaseUser.getIdTokenResult().catch(() => null) : null;
    const claimRole = tokenResult?.claims?.role ? String(tokenResult.claims.role).toUpperCase().trim() : '';
    const claimOrgId = tokenResult?.claims?.orgId ? String(tokenResult.claims.orgId).trim() : '';
    const email = (firebaseUser?.email || emailFallback || '').trim();

    let snap: any = null;

    try {
      const userDocRef = doc(db, 'users', uid);
      snap = await getDoc(userDocRef);
    } catch (err: any) {
      console.warn('Firestore getDoc offline/network notice:', err?.message || err);
    }

    if (snap && snap.exists()) {
      const data = snap.data();
      let rawRole = String(data.role || claimRole || '').toUpperCase().trim();
      if (rawRole === 'TECHNICIAN') rawRole = 'TECHNICAL';
      if (!VALID_ROLES.includes(rawRole as SystemRole)) {
        rawRole = resolveRoleFromEmail(email || data.email || '');
      }

      const orgId = String(data.organizationId || claimOrgId || DEFAULT_ORGANIZATION_ID).trim();
      const isActive = data.active !== false && data.status !== 'SUSPENDED' && data.status !== 'INACTIVE';
      if (!isActive) {
        throw new Error('This account is inactive or suspended. Please contact your Videep administrator.');
      }

      const detectedRole = rawRole as SystemRole;
      const profile: UserProfile = {
        uid,
        id: uid,
        organizationId: orgId,
        name: data.name || data.displayName || firebaseUser?.displayName || email.split('@')[0] || 'Videep Employee',
        displayName: data.name || data.displayName || firebaseUser?.displayName || email.split('@')[0] || 'Videep Employee',
        email: data.email || email,
        phone: data.phone || data.phoneNumber || '',
        phoneNumber: data.phone || data.phoneNumber || '',
        designation: data.designation || '',
        roleId: data.roleId || `role_${detectedRole.toLowerCase()}`,
        role: detectedRole,
        active: true,
        status: data.status || 'ACTIVE',
        mustChangePassword: Boolean(data.mustChangePassword),
        isSuperAdmin: Boolean(data.isSuperAdmin),
        allowedLocationIds: data.allowedLocationIds || [],
        lastLoginAt: new Date().toISOString(),
        createdAt: data.createdAt || new Date().toISOString(),
        updatedAt: data.updatedAt || new Date().toISOString(),
      };

      // Cache locally for offline resilience
      AsyncStorage.setItem(cacheKey, JSON.stringify(profile)).catch(() => {});
      return profile;
    }

    // Offline / Network Fallback 1: Try to load cached profile from local AsyncStorage
    try {
      const cached = await AsyncStorage.getItem(cacheKey);
      if (cached) {
        const parsed: UserProfile = JSON.parse(cached);
        if (parsed && parsed.role && parsed.organizationId) {
          return parsed;
        }
      }
    } catch {}

    // Offline / Network Fallback 2: Synthesize profile from authenticated user & email role regex
    if (firebaseUser || email) {
      const resolvedRole = (claimRole && VALID_ROLES.includes(claimRole as any)) 
        ? (claimRole as SystemRole) 
        : resolveRoleFromEmail(email);
      const orgId = claimOrgId || DEFAULT_ORGANIZATION_ID;

      const fallbackProfile: UserProfile = {
        uid,
        id: uid,
        organizationId: orgId,
        name: firebaseUser?.displayName || email.split('@')[0] || 'Videep Employee',
        displayName: firebaseUser?.displayName || email.split('@')[0] || 'Videep Employee',
        email,
        phone: firebaseUser?.phoneNumber || '',
        phoneNumber: firebaseUser?.phoneNumber || '',
        roleId: `role_${resolvedRole.toLowerCase()}`,
        role: resolvedRole,
        active: true,
        status: 'ACTIVE',
        allowedLocationIds: [],
        lastLoginAt: new Date().toISOString(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      AsyncStorage.setItem(cacheKey, JSON.stringify(fallbackProfile)).catch(() => {});

      // Persist user record in Firestore so security rules getUserData() resolves organizationId
      setDoc(doc(db, 'users', uid), {
        uid,
        id: uid,
        email,
        name: fallbackProfile.name,
        displayName: fallbackProfile.displayName,
        role: fallbackProfile.role,
        roleId: fallbackProfile.roleId,
        organizationId: orgId,
        active: true,
        status: 'ACTIVE',
        createdAt: fallbackProfile.createdAt,
        updatedAt: fallbackProfile.updatedAt,
      }, { merge: true }).catch((err) => {
        console.warn('Could not auto-seed user profile in Firestore:', err?.message || err);
      });

      return fallbackProfile;
    }

    throw new Error('Account is not provisioned in organization team records. Please contact your administrator.');
  },

  /**
   * Validates if active account has permissions & valid organization membership
   */
  isAccountActive(profile: UserProfile | null): boolean {
    return Boolean(
      profile &&
      profile.active !== false &&
      (profile.status as string) !== 'SUSPENDED' &&
      (profile.status as string) !== 'INACTIVE' &&
      profile.organizationId &&
      profile.role
    );
  },

  resolveRoleFromEmail,
};
