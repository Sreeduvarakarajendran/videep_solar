import { 
  signInWithEmailAndPassword, 
  signOut, 
  sendPasswordResetEmail,
  confirmPasswordReset as fbConfirmPasswordReset
} from 'firebase/auth';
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
   * Sign in with Email and Password
   */
  async login(email: string, pass: string) {
    const userCredential = await signInWithEmailAndPassword(auth, email, pass);
    return userCredential.user;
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
      roleId: data.roleId || `role_${(data.role || 'SALES').toLowerCase()}`,
      role: (data.role || 'SALES') as SystemRole,
      active: data.active !== undefined ? Boolean(data.active) : true,
      status: data.status || 'ACTIVE',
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
    const docRef = doc(db, 'organizations', orgId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() } as Organization;
  },

  /**
   * Fetch all users belonging to an organization
   */
  async getOrganizationUsers(orgId: string): Promise<UserProfile[]> {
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
    const docRef = doc(db, 'roles', roleId);
    await setDoc(docRef, {
      organizationId: orgId,
      name: roleName,
      permissions,
      updatedAt: new Date().toISOString(),
    }, { merge: true });
  },

  /**
   * Update a user profile
   */
  async updateUserProfile(uid: string, updates: Partial<UserProfile>) {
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
    const docRef = doc(db, 'users', user.uid);
    const now = new Date().toISOString();
    const profileData: UserProfile = {
      ...user,
      createdAt: now,
      updatedAt: now,
    };
    await setDoc(docRef, profileData, { merge: true });
    return profileData;
  }
};
