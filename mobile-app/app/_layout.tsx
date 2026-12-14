import React, { useEffect } from 'react';
import { AppState } from 'react-native';
import { Stack } from 'expo-router';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { colors } from '../src/config/theme';
import { checkForOTAUpdateSafely } from '../src/services/updateService';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 60 * 5, // 5 min cache
      retry: 1,
    },
  },
});

export default function RootLayout() {
  useEffect(() => {
    const timer = setTimeout(() => {
      checkForOTAUpdateSafely();
    }, 3000);

    const sub = AppState.addEventListener('change', (nextState) => {
      if (nextState === 'active') {
        checkForOTAUpdateSafely();
      }
    });

    return () => {
      clearTimeout(timer);
      sub.remove();
    };
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar style="dark" />
      <QueryClientProvider client={queryClient}>
        <Stack
          screenOptions={{
            headerShown: false,
            contentStyle: { backgroundColor: colors.brand.slate50 },
          }}
        >
          <Stack.Screen name="index" />
          <Stack.Screen name="(auth)" />
          <Stack.Screen name="(admin)" />
          <Stack.Screen name="(sales)" />
          <Stack.Screen name="(tech)" />
          <Stack.Screen name="jobs/[id]" />
          <Stack.Screen name="quotations/[id]" options={{ presentation: 'fullScreenModal' }} />
        </Stack>
      </QueryClientProvider>
    </SafeAreaProvider>
  );
}

