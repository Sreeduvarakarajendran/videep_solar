import React from 'react';
import { View, Text, StyleSheet, ScrollView, Image } from 'react-native';
import { router } from 'expo-router';
import { authService } from '../../../src/services/authService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { useOfflineSyncStore } from '../../../src/stores/useOfflineSyncStore';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { Badge } from '../../../src/components/common/Badge';
import { colors } from '../../../src/config/theme';

export default function TechnicianProfileTab() {
  const { profile, reset } = useAuthStore();
  const { isOnline, queuedCount } = useOfflineSyncStore();

  const handleLogout = async () => {
    await authService.logout();
    reset();
    router.replace('/(auth)/login');
  };

  return (
    <ScrollView style={styles.container}>
      <Card>
        <View style={styles.profileHeader}>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{profile?.name?.charAt(0) || 'T'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{profile?.name || 'Field Technician'}</Text>
            <Text style={styles.email}>{profile?.email}</Text>
            <Badge label={profile?.role || 'TECHNICAL'} variant="info" style={{ marginTop: 6 }} />
          </View>
        </View>
      </Card>

      {/* Network & Offline Cache Status */}
      <Card>
        <Text style={styles.sectionTitle}>Device & Synchronization Status</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Network Connectivity:</Text>
          <Badge 
            label={isOnline ? 'ONLINE' : 'OFFLINE'} 
            variant={isOnline ? 'success' : 'danger'} 
          />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Queued Offline Actions:</Text>
          <Text style={styles.value}>{queuedCount} pending sync</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Tenant Organization:</Text>
          <Text style={styles.value}>Videep Solar Systems</Text>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Field Operations Guidelines</Text>
        <Text style={styles.guidelineText}>
          1. Always confirm neutral-to-earth voltage on site. V_NE must measure below 3.0V for safe grid synchronization.
        </Text>
        <Text style={styles.guidelineText}>
          2. Never invent or assume roof measurements. If unmeasured, leave blank.
        </Text>
        <Text style={styles.guidelineText}>
          3. Capture high-contrast photos of the main TANGEDCO meter board and proposed inverter mounting surface.
        </Text>
      </Card>

      <View style={styles.brandFooter}>
        <Image
          source={require('../../../assets/videep-logo.png')}
          style={styles.footerLogo}
          resizeMode="contain"
        />
        <Text style={styles.footerText}>Videep Solar Systems • Enterprise Mobile</Text>
      </View>

      <Button
        title="Sign Out of Videep System"
        variant="destructive"
        size="lg"
        onPress={handleLogout}
        style={styles.logoutBtn}
      />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
    padding: 16,
  },
  profileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.amber500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 26,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  profileInfo: {
    flex: 1,
  },
  name: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  email: {
    fontSize: 13,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  sectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 10,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 6,
    alignItems: 'center',
  },
  label: {
    fontSize: 13,
    color: colors.brand.slate600,
  },
  value: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand.slate900,
  },
  guidelineText: {
    fontSize: 12,
    color: colors.brand.slate600,
    lineHeight: 18,
    marginBottom: 8,
  },
  logoutBtn: {
    marginTop: 16,
    marginBottom: 48,
  },
  brandFooter: {
    alignItems: 'center',
    marginVertical: 16,
    paddingVertical: 8,
  },
  footerLogo: {
    width: 140,
    height: 42,
    marginBottom: 4,
  },
  footerText: {
    fontSize: 11,
    color: colors.brand.slate400,
    fontWeight: '500',
  },
});
