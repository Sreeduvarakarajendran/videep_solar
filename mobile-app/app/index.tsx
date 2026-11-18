import React, { useEffect, useState, useRef } from 'react';
import { onAuthStateChanged } from 'firebase/auth';
import { router } from 'expo-router';
import { auth } from '../src/config/firebase';
import { authService } from '../src/services/authService';
import { useAuthStore } from '../src/stores/useAuthStore';
import { BrandSplash } from '../src/components/common/BrandSplash';

// ============================================================================
// ORIGINAL SPLASH SCREEN TIMING SPECIFICATIONS
// - Minimum splash display time: 2000ms (ensures at least 1 full animation cycle)
// - Role-based switching delay:  400ms  (original router transition delay)
// - Login switching delay:      300ms  (original login transition delay)
// - Total baseline splash duration: 2400ms (exact match to 2400ms breathing loop)
// - Safety fallback timeout:    3500ms (prevents indefinite hanging)
// ============================================================================
const MIN_SPLASH_DURATION = 2000;
const ROLE_TRANSITION_DELAY = 400;
const LOGIN_TRANSITION_DELAY = 300;
const SAFETY_TIMEOUT = 3500;

export default function AppEntryScreen() {
  const [statusMessage, setStatusMessage] = useState('Checking cloud authentication...');
  const { setAuthUser, setProfile, reset } = useAuthStore();
  const startTime = useRef(Date.now()).current;
  const isNavigating = useRef(false);

  useEffect(() => {
    let transitionTimer: ReturnType<typeof setTimeout> | null = null;

    // Helper to calculate remaining time against original minimum splash duration
    const scheduleNavigation = (targetRoute: string, transitionDelay: number) => {
      if (isNavigating.current) return;
      isNavigating.current = true;
      clearTimeout(safetyTimeout);

      const elapsed = Date.now() - startTime;
      const remainingMinDisplay = Math.max(0, MIN_SPLASH_DURATION - elapsed);
      const totalWaitTime = remainingMinDisplay + transitionDelay;

      transitionTimer = setTimeout(() => {
        router.replace(targetRoute as any);
      }, totalWaitTime);
    };

    // Safety fallback: never allow splash screen to hang indefinitely (3500ms)
    const safetyTimeout = setTimeout(() => {
      if (!isNavigating.current && !useAuthStore.getState().user) {
        isNavigating.current = true;
        setStatusMessage('Opening login portal...');
        router.replace('/(auth)/login');
      }
    }, SAFETY_TIMEOUT);

    const unsubscribe = onAuthStateChanged(auth, async (currentUser) => {
      if (!currentUser) {
        reset();
        setStatusMessage('Redirecting to login...');
        scheduleNavigation('/(auth)/login', LOGIN_TRANSITION_DELAY);
        return;
      }

      try {
        setStatusMessage('Resolving role permissions...');
        setAuthUser(currentUser);
        
        const profile = await authService.getUserProfile(currentUser.uid, currentUser.email || '', currentUser);

        if (!authService.isAccountActive(profile)) {
          await authService.logout();
          reset();
          setStatusMessage('Redirecting to login...');
          scheduleNavigation('/(auth)/login', LOGIN_TRANSITION_DELAY);
          return;
        }

        setProfile(profile);

        // Role-Based Router Switching
        let targetRoute = '/(tech)/(tabs)/jobs';
        if (profile.role === 'ADMIN' || profile.role === 'MANAGER') {
          targetRoute = '/(admin)/(tabs)/dashboard';
        } else if (profile.role === 'SALES') {
          targetRoute = '/(sales)/(tabs)/dashboard';
        }

        scheduleNavigation(targetRoute, ROLE_TRANSITION_DELAY);
      } catch (err: any) {
        console.error('Session initialization error:', err);

        const isOffline = 
          err?.code === 'unavailable' ||
          err?.message?.toLowerCase().includes('offline') ||
          err?.message?.toLowerCase().includes('backend didn\'t respond');

        if (isOffline && currentUser) {
          // In offline mode, preserve session and route using role regex
          const email = currentUser.email || '';
          const role = authService.resolveRoleFromEmail(email);
          const offlineProfile = {
            uid: currentUser.uid,
            id: currentUser.uid,
            organizationId: 'org_videep_solar_main',
            name: currentUser.displayName || email.split('@')[0] || 'Videep Employee',
            displayName: currentUser.displayName || email.split('@')[0] || 'Videep Employee',
            email,
            phone: currentUser.phoneNumber || '',
            phoneNumber: currentUser.phoneNumber || '',
            roleId: `role_${role.toLowerCase()}`,
            role,
            active: true,
            status: 'ACTIVE' as const,
            allowedLocationIds: [],
            lastLoginAt: new Date().toISOString(),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          };
          setProfile(offlineProfile);

          let targetRoute = '/(tech)/(tabs)/jobs';
          if (role === 'ADMIN' || role === 'MANAGER') {
            targetRoute = '/(admin)/(tabs)/dashboard';
          } else if (role === 'SALES') {
            targetRoute = '/(sales)/(tabs)/dashboard';
          }

          scheduleNavigation(targetRoute, ROLE_TRANSITION_DELAY);
          return;
        }

        await authService.logout().catch(() => {});
        reset();
        setStatusMessage('Redirecting to login...');
        scheduleNavigation('/(auth)/login', LOGIN_TRANSITION_DELAY);
      }
    });

    return () => {
      clearTimeout(safetyTimeout);
      if (transitionTimer) {
        clearTimeout(transitionTimer);
      }
      unsubscribe();
    };
  }, [setAuthUser, setProfile, reset]);

  return <BrandSplash statusMessage={statusMessage} />;
}
