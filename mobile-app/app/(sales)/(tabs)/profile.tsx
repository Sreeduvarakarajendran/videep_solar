import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, Alert } from 'react-native';
import { router } from 'expo-router';
import { authService } from '../../../src/services/authService';
import { assignmentService } from '../../../src/services/assignmentService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { useOfflineSyncStore } from '../../../src/stores/useOfflineSyncStore';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { Badge } from '../../../src/components/common/Badge';
import { colors } from '../../../src/config/theme';

export default function SalesProfileTab() {
  const { profile, reset } = useAuthStore();
  const { isOnline, queuedCount, refreshQueue } = useOfflineSyncStore();
  const [syncing, setSyncing] = useState(false);

  const handleSyncNow = async () => {
    setSyncing(true);
    try {
      const res = await assignmentService.syncPendingOfflineActions();
      await refreshQueue();
      Alert.alert('Offline Queue Sync', `Synced: ${res.synced}, Remaining/Failed: ${res.failed}`);
    } catch (err: any) {
      Alert.alert('Sync Notice', err?.message || 'Unable to reach Firestore right now.');
    } finally {
      setSyncing(false);
    }
  };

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
            <Text style={styles.avatarText}>{profile?.name?.charAt(0) || 'S'}</Text>
          </View>
          <View style={styles.profileInfo}>
            <Text style={styles.name}>{profile?.name || 'Sales Executive'}</Text>
            <Text style={styles.email}>{profile?.email}</Text>
            <Badge label={profile?.role || 'SALES'} variant="info" style={{ marginTop: 6 }} />
          </View>
        </View>
      </Card>

      <Card>
        <Text style={styles.sectionTitle}>Synchronization & Identity</Text>
        <View style={styles.row}>
          <Text style={styles.label}>Firebase Auth UID:</Text>
          <Text style={styles.value} numberOfLines={1}>{profile?.uid || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Connectivity:</Text>
          <Badge label={isOnline ? 'ONLINE' : 'OFFLINE'} variant={isOnline ? 'success' : 'danger'} />
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Queued Offline Actions:</Text>
          <Text style={styles.value}>{queuedCount} pending sync</Text>
        </View>
        <Button
          title="Flush Offline Sync Queue Now"
          variant="outline"
          size="md"
          loading={syncing}
          onPress={handleSyncNow}
          style={{ marginTop: 10 }}
        />
      </Card>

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
  container: { flex: 1, backgroundColor: colors.brand.slate50, padding: 16 },
  profileHeader: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  avatar: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: colors.brand.amber500,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: { fontSize: 26, fontWeight: '800', color: colors.brand.navy900 },
  profileInfo: { flex: 1 },
  name: { fontSize: 18, fontWeight: '700', color: colors.brand.navy900 },
  email: { fontSize: 13, color: colors.brand.slate500 },
  sectionTitle: { fontSize: 14, fontWeight: '800', color: colors.brand.navy900, marginBottom: 10 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 6 },
  label: { fontSize: 12, color: colors.brand.slate500 },
  value: { fontSize: 12, fontWeight: '700', color: colors.brand.navy900, maxWidth: '58%' },
  logoutBtn: { marginTop: 16, marginBottom: 40 },
});
