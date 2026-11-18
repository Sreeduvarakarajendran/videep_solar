import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { LayoutDashboard, Briefcase, FileText, User } from 'lucide-react-native';
import { colors } from '../../../src/config/theme';

export default function SalesTabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: true,
        headerStyle: { backgroundColor: colors.brand.white },
        headerShadowVisible: false,
        headerTitleStyle: { color: colors.brand.navy900, fontWeight: '700', fontSize: 17 },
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
          title: 'Sales Dashboard',
          tabBarLabel: 'Dashboard',
          tabBarIcon: ({ color, size }) => <LayoutDashboard color={color} size={size || 20} />,
        }}
      />
      <Tabs.Screen
        name="leads"
        options={{
          title: 'Assigned Leads',
          tabBarLabel: 'Leads',
          tabBarIcon: ({ color, size }) => <Briefcase color={color} size={size || 20} />,
        }}
      />
      <Tabs.Screen
        name="quotations"
        options={{
          title: 'My Quotations',
          tabBarLabel: 'Quotations',
          tabBarIcon: ({ color, size }) => <FileText color={color} size={size || 20} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: 'Sales Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size || 20} />,
        }}
      />
    </Tabs>
  );
}

