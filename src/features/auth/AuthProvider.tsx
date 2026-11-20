import React, { useEffect } from 'react';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { UserProfile, Organization, RoleDefinition, DEFAULT_ROLE_PERMISSIONS } from '@/types';
import { isSuperAdminEmail, SUPER_ADMIN_DISPLAY_NAME } from '@/config/superAdmin';

const VALID_ROLES = ['ADMIN', 'SALES', 'TELECALLING', 'ACCOUNTS', 'INVENTORY', 'MANAGER', 'TECHNICAL'] as const;

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { setAuthUser, setProfile, setOrganization, setPermissions, setLoading, setError, reset } = useAuthStore();
  const { setIsOnline, setAppVersion } = useUIStore();

  // Desktop network listeners
  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Get Electron app version if available
    if (window.electronAPI) {
      window.electronAPI.getVersion().then((v) => setAppVersion(v)).catch(() => {});
    }

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [setIsOnline, setAppVersion]);

  // Firebase Auth Observer
  useEffect(() => {
    setLoading(true);

    // Timeout safety fallback: Never leave the app stuck in infinite loading spinner
    const safetyTimeout = setTimeout(() => {
      if (useAuthStore.getState().isLoading) {
        console.warn('Auth state hydration timed out; revealing UI');
        useAuthStore.getState().setLoading(false);
      }
    }, 3500);

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        clearTimeout(safetyTimeout);
        reset();
        return;
      }

      try {
        setAuthUser(firebaseUser);

        // Fetch User Profile Document & Firebase Custom Claims (never trust frontend-supplied role)
        const tokenResult = await firebaseUser.getIdTokenResult().catch(() => null);
        const claimRoleRaw = tokenResult?.claims?.role ? String(tokenResult.claims.role).toUpperCase().trim() : '';
        const claimOrgId = tokenResult?.claims?.orgId ? String(tokenResult.claims.orgId).trim() : '';

        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnapshot = await getDoc(userDocRef);

        if (userSnapshot.exists() || (claimRoleRaw && claimOrgId)) {
          const rawData = userSnapshot.exists() ? userSnapshot.data() : {};
          let resolvedRoleRaw = String(rawData.role || claimRoleRaw || '').toUpperCase().trim();
          if (resolvedRoleRaw === 'TECHNICIAN') resolvedRoleRaw = 'TECHNICAL';
          const resolvedOrgId = String(rawData.organizationId || claimOrgId || '').trim();
          const isActive = rawData.active !== false && rawData.status !== 'SUSPENDED' && rawData.status !== 'INACTIVE';

          if (!VALID_ROLES.includes(resolvedRoleRaw as any)) {
            await signOut(auth);
            reset();
            setError('Access denied: No valid role assigned to your account. Please contact your administrator.');
            return;
          }
          if (!resolvedOrgId) {
            await signOut(auth);
            reset();
            setError('Access denied: Account has no active organization membership.');
            return;
          }
          if (!isActive) {
            await signOut(auth);
            reset();
            setError('Access denied: Your account has been deactivated or suspended.');
            return;
          }

          const typedRole = resolvedRoleRaw as UserProfile['role'];
          const profileData: UserProfile = {
            uid: firebaseUser.uid,
            id: firebaseUser.uid,
            organizationId: resolvedOrgId,
            name: rawData.name || rawData.displayName || firebaseUser.displayName || 'Videep User',
            displayName: rawData.name || rawData.displayName || firebaseUser.displayName || 'Videep User',
            email: rawData.email || firebaseUser.email || '',
            phone: rawData.phone || rawData.phoneNumber || '',
            phoneNumber: rawData.phone || rawData.phoneNumber || '',
            designation: rawData.designation || '',
            roleId: rawData.roleId || `role_${typedRole.toLowerCase()}`,
            role: typedRole,
            active: true,
            status: rawData.status || 'ACTIVE',
            mustChangePassword: Boolean(rawData.mustChangePassword),
            isSuperAdmin: Boolean(rawData.isSuperAdmin),
            allowedLocationIds: rawData.allowedLocationIds || [],
            lastLoginAt: new Date().toISOString(),
            createdAt: rawData.createdAt || new Date().toISOString(),
            updatedAt: rawData.updatedAt || new Date().toISOString(),
          };

          // Fetch Role & Permissions with resilient fallback
          let permissionsLoaded = false;
          if (profileData.roleId) {
            try {
              const roleDocRef = doc(db, 'roles', profileData.roleId);
              const roleSnapshot = await getDoc(roleDocRef);
              if (roleSnapshot.exists()) {
                const roleData = roleSnapshot.data() as RoleDefinition;
                setPermissions(roleData.permissions || DEFAULT_ROLE_PERMISSIONS[profileData.role] || []);
                permissionsLoaded = true;
              }
            } catch (roleErr) {
              console.warn('Could not fetch custom role doc, falling back to default role permissions:', roleErr);
            }
          }
          if (!permissionsLoaded) {
            setPermissions(DEFAULT_ROLE_PERMISSIONS[profileData.role] || []);
          }

          setProfile(profileData);

          // Fetch Tenant Organization Document with resilient fallback
          if (profileData.organizationId) {
            try {
              const orgDocRef = doc(db, 'organizations', profileData.organizationId);
              const orgSnapshot = await getDoc(orgDocRef);
              if (orgSnapshot.exists()) {
                setOrganization({ id: orgSnapshot.id, ...orgSnapshot.data() } as Organization);
              } else {
                setOrganization({
                  id: profileData.organizationId,
                  name: 'Videep Solar Systems',
                } as Organization);
              }
            } catch (orgErr) {
              console.warn('Could not fetch organization doc, using fallback:', orgErr);
              setOrganization({
                id: profileData.organizationId,
                name: 'Videep Solar Systems',
              } as Organization);
            }
          }
        } else {
          // No profile document. Only the designated Primary Super Administrator may be
          // bootstrapped automatically; every other account must be provisioned by an admin.
          if (!isSuperAdminEmail(firebaseUser.email)) {
            await signOut(auth);
            reset();
            setError('Your account has not been provisioned. Please contact your administrator.');
            return;
          }

          // Bootstrap Primary Super Administrator & Organization profile in Firestore
          const defaultOrgId = 'org_videep_solar_main';
          const defaultOrg: Organization = {
            id: defaultOrgId,
            name: 'Videep Solar Systems',
            legalName: 'Videep Solar Systems Private Limited',
            gstin: '24AAACV1234F1Z8',
            pan: 'AAACV1234F',
            email: firebaseUser.email || 'info@videepsolar.com',
            phone: '+91 98250 12345',
            address: {
              street: 'Videep Solar House, Ring Road',
              city: 'Surat',
              state: 'Gujarat',
              pincode: '395002',
              country: 'India',
            },
            bankAccounts: [
              {
                id: 'bank_primary',
                bankName: 'HDFC Bank',
                accountNumber: '50200012345678',
                ifscCode: 'HDFC0001234',
                branch: 'Surat Main Branch',
                isPrimary: true,
              },
            ],
            subscription: {
              plan: 'ENTERPRISE',
              status: 'ACTIVE',
              maxUsers: 50,
              validUntil: '2030-12-31',
            },
            settings: {
              currency: 'INR',
              fiscalYearStartMonth: 4,
              solarSplitTaxEnabled: true,
              defaultStateCode: '24',
            },
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
            createdBy: firebaseUser.uid,
          };

          const defaultProfile: UserProfile = {
            uid: firebaseUser.uid,
            id: firebaseUser.uid,
            organizationId: defaultOrgId,
            name: firebaseUser.displayName || SUPER_ADMIN_DISPLAY_NAME,
            displayName: firebaseUser.displayName || SUPER_ADMIN_DISPLAY_NAME,
            email: firebaseUser.email || '',
            phone: '+91 98250 12345',
            phoneNumber: '+91 98250 12345',
            roleId: 'role_admin',
            role: 'ADMIN',
            active: true,
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          const defaultRole: RoleDefinition = {
            id: 'role_admin',
            organizationId: defaultOrgId,
            name: 'ADMIN',
            description: 'Full Administrator access with all permissions',
            isSystemRole: true,
            permissions: DEFAULT_ROLE_PERMISSIONS.ADMIN,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          try {
            await setDoc(doc(db, 'organizations', defaultOrgId), defaultOrg, { merge: true });
            await setDoc(userDocRef, defaultProfile, { merge: true });
            await setDoc(doc(db, 'roles', 'role_admin'), defaultRole, { merge: true });
          } catch (writeErr) {
            console.warn('Could not write initial setup to Firestore:', writeErr);
          }

          setProfile(defaultProfile);
          setOrganization(defaultOrg);
          setPermissions(DEFAULT_ROLE_PERMISSIONS.ADMIN);
        }
      } catch (err: unknown) {
        console.error('Error hydrating auth state:', err);
        setError(err instanceof Error ? err.message : 'Authentication failed');
      } finally {
        clearTimeout(safetyTimeout);
        setLoading(false);
      }
    });

    return () => {
      clearTimeout(safetyTimeout);
      unsubscribe();
    };
  }, [setAuthUser, setProfile, setOrganization, setPermissions, setLoading, setError, reset]);

  return <>{children}</>;
};
