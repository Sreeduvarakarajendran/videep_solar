import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { LayoutDashboard, Users, FileCheck, Package } from 'lucide-react-native';
import { colors } from '../../../src/config/theme';

export default function AdminTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.brand.white },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.brand.slate900, fontWeight: '700', fontSize: 17 },
        tabBarActiveTintColor: colors.brand.amber600,
        tabBarInactiveTintColor: colors.brand.slate400,
        tabBarStyle: {
          backgroundColor: colors.brand.white,
          borderTopColor: colors.brand.slate100,
          borderTopWidth: 1,
          height: Platform.OS === 'ios' ? 84 : 64,
          paddingBottom: Platform.OS === 'ios' ? 24 : 8,
          paddingTop: 6,
        },
        tabBarLabelStyle: {
          fontSize: 11,
          fontWeight: '600',
        },
      }}
    >
      <Tabs.Screen
        name="dashboard"
        options={{
          headerShown: false,
          title: 'Dashboard',
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size || 22} />,
        }}
      />
      <Tabs.Screen
        name="assignments"
        options={{
          title: 'Technician Route',
          tabBarLabel: 'Technicians',
          tabBarIcon: ({ color, size }) => <Users color={color} size={size || 22} />,
        }}
      />
      <Tabs.Screen
        name="quotations"
        options={{
          title: 'Approvals Desk',
          tabBarLabel: 'Approvals',
          tabBarIcon: ({ color, size }) => <FileCheck color={color} size={size || 22} />,
        }}
      />
      <Tabs.Screen
        name="inventory"
        options={{
          title: 'Warehouse Inventory',
          tabBarLabel: 'Inventory',
          tabBarIcon: ({ color, size }) => <Package color={color} size={size || 22} />,
        }}
      />
    </Tabs>
  );
}
