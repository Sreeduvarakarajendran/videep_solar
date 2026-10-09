import React, { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc, setDoc } from 'firebase/firestore';
import { auth, db } from '@/lib/firebase';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { UserProfile, Organization, RoleDefinition } from '@/types';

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
          const profileData = { id: userSnapshot.id, ...userSnapshot.data() } as UserProfile;
          setProfile(profileData);

          // Fetch Tenant Organization Document
          if (profileData.organizationId) {
            const orgDocRef = doc(db, 'organizations', profileData.organizationId);
            const orgSnapshot = await getDoc(orgDocRef);
            if (orgSnapshot.exists()) {
              setOrganization({ id: orgSnapshot.id, ...orgSnapshot.data() } as Organization);
            }

            // Fetch Role & Permissions
            if (profileData.roleId) {
              const roleDocRef = doc(db, 'roles', profileData.roleId);
              const roleSnapshot = await getDoc(roleDocRef);
              if (roleSnapshot.exists()) {
                const roleData = roleSnapshot.data() as RoleDefinition;
                setPermissions(roleData.permissions || []);
              }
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
            id: firebaseUser.uid,
            organizationId: defaultOrgId,
            email: firebaseUser.email || 'admin@videepsolar.com',
            displayName: firebaseUser.displayName || (firebaseUser.email?.split('@')[0] ?? 'Admin User'),
            roleId: 'role_admin',
            role: 'ADMIN',
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };

          try {
            await setDoc(doc(db, 'organizations', defaultOrgId), defaultOrg, { merge: true });
            await setDoc(userDocRef, defaultProfile, { merge: true });
          } catch (writeErr) {
            console.warn('Could not write initial setup to Firestore:', writeErr);
          }

          setProfile(defaultProfile);
          setOrganization(defaultOrg);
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
