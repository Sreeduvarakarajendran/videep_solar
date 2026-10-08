import React, { useEffect } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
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
          // New/unprovisioned user fallback
          setProfile({
            id: firebaseUser.uid,
            organizationId: 'org_videep_solar_demo',
            email: firebaseUser.email || '',
            displayName: firebaseUser.displayName || 'Videep Solar Staff',
            roleId: 'role_admin',
            role: 'ADMIN',
            status: 'ACTIVE',
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          });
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
