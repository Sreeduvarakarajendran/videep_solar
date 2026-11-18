import React from 'react';
import { Stack } from 'expo-router';
import { colors } from '../../../src/config/theme';

export default function JobStackLayout() {
  return (
    <Stack
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.brand.white },
        headerTitleStyle: { color: colors.brand.navy900, fontWeight: '700', fontSize: 16 },
        headerTintColor: colors.brand.amber600,
      }}
    >
      <Stack.Screen name="index" options={{ title: 'Job Overview' }} />
      <Stack.Screen name="sales-order-form" options={{ title: 'Phase 2: Sales Order' }} />
      <Stack.Screen name="site-survey" options={{ headerShown: false }} />
      <Stack.Screen name="camera" options={{ title: 'Site Photo Inspector' }} />
      <Stack.Screen name="prepare-quote" options={{ headerShown: false }} />
    </Stack>
  );
}
