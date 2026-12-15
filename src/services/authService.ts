import { 
  signInWithEmailAndPassword, 
  createUserWithEmailAndPassword,
  getAuth,
  signOut, 
  sendPasswordResetEmail,
  updatePassword,
  confirmPasswordReset as fbConfirmPasswordReset
} from 'firebase/auth';
import { initializeApp, deleteApp, getApp } from 'firebase/app';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc, 
  collection, 
  query, 
  where, 
  getDocs
} from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { resolveLoginIdentifier, normalizePhoneNumber, phoneToInternalEmail, toE164Phone } from '@/lib/authUtils';
import { localTestStore } from './localTestStore';
import { 
  UserProfile, 
  Organization, 
  RoleDefinition, 
  PermissionKey, 
  SystemRole, 
  DEFAULT_ROLE_PERMISSIONS 
} from '@/types';

export const authService = {
  /**
   * Sign in with Login Identifier (Phone Number or Email) and Password
   */
  async login(identifier: string, pass: string) {
    // Resolve phone number or email to internal Firebase Auth email identity
    const resolvedEmail = resolveLoginIdentifier(identifier);
    const userCredential = await signInWithEmailAndPassword(auth, resolvedEmail, pass);
    return userCredential.user;
  },

  /**
   * Change current user password and clear mustChangePassword flag
   */
  async changePassword(newPassword: string) {
    if (!auth.currentUser) throw new Error('No authenticated user session found.');
    await updatePassword(auth.currentUser, newPassword);
    const userDocRef = doc(db, 'users', auth.currentUser.uid);
    await updateDoc(userDocRef, {
      mustChangePassword: false,
      updatedAt: new Date().toISOString(),
    });
  },

  /**
   * Log out current user session
   */
  async logout() {
    await signOut(auth);
  },

  /**
   * Send password reset email
   */
  async sendPasswordReset(email: string) {
    await sendPasswordResetEmail(auth, email);
  },

  /**
   * Confirm password reset with action code
   */
  async confirmPasswordReset(oobCode: string, newPass: string) {
    await fbConfirmPasswordReset(auth, oobCode, newPass);
  },

  /**
   * Fetch user profile from Firestore
   */
  async getUserProfile(uid: string): Promise<UserProfile | null> {
    if (localTestStore.isTestModeActive()) {
      const users = localTestStore.getUsers();
      return users.find(u => u.uid === uid || u.id === uid) || null;
    }
    const docRef = doc(db, 'users', uid);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: snap.id,
      id: snap.id,
      organizationId: data.organizationId,
      name: data.name || data.displayName || 'User',
      displayName: data.name || data.displayName || 'User',
      email: data.email,
      phone: data.phone || data.phoneNumber || '',
      phoneNumber: data.phone || data.phoneNumber || '',
      designation: data.designation || '',
      roleId: data.roleId || `role_${(data.role || 'SALES').toLowerCase()}`,
      role: (data.role || 'SALES') as SystemRole,
      active: data.active !== undefined ? Boolean(data.active) : true,
      status: data.status || 'ACTIVE',
      mustChangePassword: Boolean(data.mustChangePassword),
      isSuperAdmin: Boolean(data.isSuperAdmin),
      allowedLocationIds: data.allowedLocationIds || [],
      lastLoginAt: data.lastLoginAt,
      createdAt: data.createdAt,
      updatedAt: data.updatedAt,
    };
  },

  /**
   * Fetch organization details
   */
  async getOrganization(orgId: string): Promise<Organization | null> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getOrganization(orgId);
    }
    const docRef = doc(db, 'organizations', orgId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Organization;
  },

  /**
   * Update organization details
   */
  async updateOrganization(orgId: string, updates: Partial<Organization>): Promise<Organization> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.updateOrganization(orgId, updates);
    }
    const docRef = doc(db, 'organizations', orgId);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
    const snap = await getDoc(docRef);
    return { id: snap.id, ...snap.data() } as Organization;
  },

  /**
   * Fetch all users belonging to an organization
   */
  async getOrganizationUsers(orgId: string): Promise<UserProfile[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getUsers(orgId);
    }
    const usersRef = collection(db, 'users');
    const q = query(usersRef, where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        uid: d.id,
        id: d.id,
        organizationId: data.organizationId,
        name: data.name || data.displayName || 'User',
        displayName: data.name || data.displayName || 'User',
        email: data.email,
        phone: data.phone || data.phoneNumber || '',
        phoneNumber: data.phone || data.phoneNumber || '',
        roleId: data.roleId,
        role: (data.role || 'SALES') as SystemRole,
        active: data.active !== undefined ? Boolean(data.active) : true,
        status: data.status || 'ACTIVE',
        allowedLocationIds: data.allowedLocationIds || [],
        createdAt: data.createdAt,
        updatedAt: data.updatedAt,
      };
    });
  },

  /**
   * Fetch all role definitions for an organization
   */
  async getRoles(orgId: string): Promise<RoleDefinition[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.getRoles(orgId);
    }
    const rolesRef = collection(db, 'roles');
    const q = query(rolesRef, where('organizationId', '==', orgId));
    const snap = await getDocs(q);
    
    if (snap.empty) {
      // Return default role definitions if none saved in Firestore yet
      return (Object.keys(DEFAULT_ROLE_PERMISSIONS) as SystemRole[]).map((role) => ({
        id: `role_${role.toLowerCase()}`,
        organizationId: orgId,
        name: role,
        description: `${role} Role for Videep Solar Systems`,
        isSystemRole: true,
        permissions: DEFAULT_ROLE_PERMISSIONS[role],
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));
    }

    return snap.docs.map((d) => ({ id: d.id, ...d.data() } as RoleDefinition));
  },

  /**
   * Update role permissions in Firestore
   */
  async updateRolePermissions(roleId: string, orgId: string, roleName: SystemRole, permissions: PermissionKey[]) {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.updateRolePermissions(roleId, orgId, roleName, permissions);
    }
    const docRef = doc(db, 'roles', roleId);
    await setDoc(docRef, {
      organizationId: orgId,
      name: roleName,
      permissions,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  },

  /**
   * Reset role permissions to factory baseline
   */
  async resetRolePermissionsToDefault(orgId: string): Promise<RoleDefinition[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.resetRolePermissionsToDefault(orgId);
    }
    return [];
  },

  /**
   * Update a user profile
   */
  async updateUserProfile(uid: string, updates: Partial<UserProfile>) {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.updateUser(uid, updates);
    }
    const docRef = doc(db, 'users', uid);
    await updateDoc(docRef, {
      ...updates,
      updatedAt: new Date().toISOString(),
    });
  },

  /**
   * Create or provision a new user in organization
   */
  async createUserProfile(user: Omit<UserProfile, 'createdAt' | 'updatedAt'>) {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.createUser(user);
    }
    const docRef = doc(db, 'users', user.uid);
    const now = new Date().toISOString();
    const profileData: UserProfile = {
      ...user,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(docRef, profileData, { merge: true });
    return profileData;
  },

  /**
   * Provision a phone-number employee in Firebase Auth (via secondary app so Admin stays logged in)
   * and create their Firestore user profile with mustChangePassword: true.
   */
  async provisionPhoneEmployee(params: {
    organizationId: string;
    name: string;
    phone: string;
    role: SystemRole;
    initialPassword: string;
  }): Promise<UserProfile> {
    const digits = normalizePhoneNumber(params.phone);
    if (digits.length !== 10) {
      throw new Error('Please enter a valid 10-digit Indian mobile number.');
    }
    if (!params.initialPassword || params.initialPassword.length < 6) {
      throw new Error('Initial temporary password must be at least 6 characters.');
    }

    // Prevent duplicate phone numbers in the organization
    const existingUsers = await this.getOrganizationUsers(params.organizationId);
    const duplicate = existingUsers.find(
      (u) => normalizePhoneNumber(u.phone || u.phoneNumber || '') === digits
    );
    if (duplicate) {
      throw new Error(`Phone number ${digits} is already registered to ${duplicate.name}.`);
    }

    const internalEmail = phoneToInternalEmail(digits);
    const e164 = toE164Phone(digits);

    if (localTestStore.isTestModeActive()) {
      const pseudoUid = `user_${digits}`;
      return localTestStore.createUser({
        uid: pseudoUid,
        id: pseudoUid,
        organizationId: params.organizationId,
        name: params.name.trim(),
        displayName: params.name.trim(),
        email: internalEmail,
        phone: e164,
        phoneNumber: e164,
        roleId: `role_${params.role.toLowerCase()}`,
        role: params.role,
        active: true,
        status: 'ACTIVE',
        mustChangePassword: true,
        isTeamMember: true,
      });
    }

    const primaryConfig = getApp().options;
    const secondaryName = `admin-provisioner-${Date.now()}`;
    const secondaryApp = initializeApp(primaryConfig, secondaryName);
    const secondaryAuth = getAuth(secondaryApp);

    try {
      const cred = await createUserWithEmailAndPassword(secondaryAuth, internalEmail, params.initialPassword);
      const uid = cred.user.uid;
      await signOut(secondaryAuth).catch(() => {});

      const now = new Date().toISOString();
      const profileData: UserProfile = {
        uid,
        id: uid,
        organizationId: params.organizationId,
        name: params.name.trim(),
        displayName: params.name.trim(),
        email: internalEmail,
        phone: e164,
        phoneNumber: e164,
        roleId: `role_${params.role.toLowerCase()}`,
        role: params.role,
        active: true,
        status: 'ACTIVE',
        mustChangePassword: true,
        isTeamMember: true,
        createdAt: now,
        updatedAt: now,
      };
      await setDoc(doc(db, 'users', uid), profileData, { merge: true });
      return profileData;
    } finally {
      await deleteApp(secondaryApp).catch(() => {});
    }
  },

  /**
   * Synchronize pre-configured staff directory
   */
  async syncPreconfiguredStaff(orgId: string): Promise<UserProfile[]> {
    if (localTestStore.isTestModeActive()) {
      return localTestStore.syncPreconfiguredStaff(orgId);
    }
    return [];
  }
};
