import React, { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { UserProfile, Organization, RoleDefinition, DEFAULT_ROLE_PERMISSIONS } from '@/types';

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

    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        reset();
        return;
      }

      try {
        setAuthUser(firebaseUser);

        // Fetch User Profile Document
        const userDocRef = doc(db, 'users', firebaseUser.uid);
        const userSnapshot = await getDoc(userDocRef);

        if (userSnapshot.exists()) {
          const rawData = userSnapshot.data();
          const profileData: UserProfile = {
            uid: firebaseUser.uid,
            id: firebaseUser.uid,
            organizationId: rawData.organizationId || 'org_videep_solar_main',
            name: rawData.name || rawData.displayName || firebaseUser.displayName || 'Videep Admin',
            displayName: rawData.name || rawData.displayName || firebaseUser.displayName || 'Videep Admin',
            email: rawData.email || firebaseUser.email || '',
            phone: rawData.phone || rawData.phoneNumber || '+91 98250 12345',
            phoneNumber: rawData.phone || rawData.phoneNumber || '+91 98250 12345',
            roleId: rawData.roleId || 'role_admin',
            role: rawData.role || 'ADMIN',
            active: rawData.active !== undefined ? Boolean(rawData.active) : true,
            status: rawData.status || 'ACTIVE',
            allowedLocationIds: rawData.allowedLocationIds || [],
            lastLoginAt: new Date().toISOString(),
            createdAt: rawData.createdAt || new Date().toISOString(),
            updatedAt: rawData.updatedAt || new Date().toISOString(),
          };

          // Fetch Role & Permissions
          if (profileData.roleId) {
            const roleDocRef = doc(db, 'roles', profileData.roleId);
            const roleSnapshot = await getDoc(roleDocRef);
            if (roleSnapshot.exists()) {
              const roleData = roleSnapshot.data() as RoleDefinition;
              setPermissions(roleData.permissions || DEFAULT_ROLE_PERMISSIONS[profileData.role] || []);
            } else {
              setPermissions(DEFAULT_ROLE_PERMISSIONS[profileData.role] || []);
            }
          } else {
            setPermissions(DEFAULT_ROLE_PERMISSIONS[profileData.role] || []);
          }

          setProfile(profileData);

          // Fetch Tenant Organization Document
          if (profileData.organizationId) {
            const orgDocRef = doc(db, 'organizations', profileData.organizationId);
            const orgSnapshot = await getDoc(orgDocRef);
            if (orgSnapshot.exists()) {
              setOrganization({ id: orgSnapshot.id, ...orgSnapshot.data() } as Organization);
            }
          }
        } else {
          // Auto-provision initial Admin & Organization profile in Firestore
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
            name: firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'Admin User'),
            displayName: firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'Admin User'),
            email: firebaseUser.email || 'admin@videepsolar.com',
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
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [setAuthUser, setProfile, setOrganization, setPermissions, setLoading, setError, reset]);

  return <>{children}</>;
};
