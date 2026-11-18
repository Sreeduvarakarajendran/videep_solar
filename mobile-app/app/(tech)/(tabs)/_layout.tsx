import React from 'react';
import { Platform } from 'react-native';
import { Tabs } from 'expo-router';
import { Briefcase, Compass, FileText, User } from 'lucide-react-native';
import { colors } from '../../../src/config/theme';

export default function TechTabsLayout() {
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
        name="jobs"
        options={{
          headerShown: false,
          title: 'My Jobs',
          tabBarLabel: 'Jobs',
          tabBarIcon: ({ color, size }) => <Briefcase color={color} size={size || 20} />,
        }}
      />
      <Tabs.Screen
        name="surveys"
        options={{
          title: 'Site Surveys',
          tabBarLabel: 'Surveys',
          tabBarIcon: ({ color, size }) => <Compass color={color} size={size || 20} />,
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
          title: 'Field Profile',
          tabBarLabel: 'Profile',
          tabBarIcon: ({ color, size }) => <User color={color} size={size || 20} />,
        }}
      />
    </Tabs>
  );
}
