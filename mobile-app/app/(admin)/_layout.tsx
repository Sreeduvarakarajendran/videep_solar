import React from 'react';
import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '../../src/stores/useAuthStore';
import { BrandSplash } from '../../src/components/common/BrandSplash';

export default function AdminRootLayout() {
  const { user, role, isLoading } = useAuthStore();

  if (isLoading) {
    return <BrandSplash statusMessage="Verifying administrator credentials..." />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (role !== 'ADMIN' && role !== 'MANAGER') {
    return <Redirect href="/(tech)/(tabs)/jobs" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
