import React from 'react';
import { Stack, Redirect } from 'expo-router';
import { useAuthStore } from '../../src/stores/useAuthStore';
import { BrandSplash } from '../../src/components/common/BrandSplash';

export default function SalesRootLayout() {
  const { user, isLoading } = useAuthStore();

  if (isLoading) {
    return <BrandSplash statusMessage="Verifying sales credentials..." />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="(tabs)" />
    </Stack>
  );
}
