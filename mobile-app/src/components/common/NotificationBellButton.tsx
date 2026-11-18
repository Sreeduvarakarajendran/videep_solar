import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Modal,
  FlatList,
  StyleSheet,
} from 'react-native';
import { router } from 'expo-router';
import { Bell, X, Check } from 'lucide-react-native';
import { notificationService, MobileNotification } from '../../services/notificationService';
import { useAuthStore } from '../../stores/useAuthStore';
import { colors, radius } from '../../config/theme';

export const NotificationBellButton: React.FC = () => {
  const { user, profile, getOrganizationId } = useAuthStore();
  const [notifications, setNotifications] = useState<MobileNotification[]>([]);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();
    const unsub = notificationService.subscribeToNotifications(user.uid, orgId, (items) => {
      const sorted = [...items].sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
      setNotifications(sorted);
    });
    return () => unsub();
  }, [user?.uid, profile?.organizationId]);

  const unreadCount = notifications.filter((n) => !n.isRead).length;

  const handleOpenItem = async (item: MobileNotification) => {
    if (!item.isRead) {
      notificationService.markAsRead(item.id).catch(() => {});
      setNotifications((prev) => prev.map((n) => (n.id === item.id ? { ...n, isRead: true } : n)));
    }
    setVisible(false);
    if (item.metadata?.leadId) {
      router.push({ pathname: '/jobs/[id]', params: { id: item.metadata.leadId } });
    } else if (item.recordId && item.type === 'LEAD_ASSIGNED') {
      router.push({ pathname: '/jobs/[id]', params: { id: item.recordId } });
    } else if (item.metadata?.quotationId) {
      router.push(`/quotations/${item.metadata.quotationId}` as any);
    }
  };

  return (
    <>
      <TouchableOpacity style={styles.bellBtn} onPress={() => setVisible(true)}>
        <Bell size={18} color={colors.brand.slate700} />
        {unreadCount > 0 ? (
          <View style={styles.badge}>
            <Text style={styles.badgeText}>{unreadCount > 99 ? '99+' : unreadCount}</Text>
          </View>
        ) : null}
      </TouchableOpacity>

      <Modal visible={visible} animationType="slide" transparent onRequestClose={() => setVisible(false)}>
        <View style={styles.overlay}>
          <View style={styles.sheet}>
            <View style={styles.header}>
              <Text style={styles.title}>Notifications ({unreadCount} Unread)</Text>
              <TouchableOpacity onPress={() => setVisible(false)} style={styles.closeBtn}>
                <X size={18} color={colors.brand.slate600} />
              </TouchableOpacity>
            </View>

            <FlatList
              data={notifications}
              keyExtractor={(it) => it.id}
              contentContainerStyle={styles.listContent}
              renderItem={({ item }) => (
                <TouchableOpacity
                  onPress={() => handleOpenItem(item)}
                  style={[styles.row, !item.isRead ? styles.rowUnread : null]}
                >
                  <View style={styles.rowTop}>
                    <Text style={styles.itemTitle} numberOfLines={1}>{item.title}</Text>
                    {!item.isRead ? (
                      <View style={styles.unreadDot} />
                    ) : (
                      <Check size={12} color={colors.brand.slate400} />
                    )}
                  </View>
                  <Text style={styles.itemMsg}>{item.message}</Text>
                  <Text style={styles.itemTime}>
                    {new Date(item.createdAt).toLocaleString('en-IN')}
                  </Text>
                </TouchableOpacity>
              )}
              ListEmptyComponent={
                <Text style={styles.emptyText}>No notifications received yet.</Text>
              }
            />
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  bellBtn: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.brand.slate100,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  badge: {
    position: 'absolute',
    top: -2,
    right: -2,
    minWidth: 16,
    height: 16,
    borderRadius: 8,
    backgroundColor: '#EF4444',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 3,
  },
  badgeText: { fontSize: 9, fontWeight: '800', color: '#fff' },
  overlay: { flex: 1, backgroundColor: 'rgba(15,23,42,0.55)', justifyContent: 'flex-end' },
  sheet: {
    backgroundColor: colors.brand.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '78%',
    paddingBottom: 24,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
  },
  title: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  closeBtn: {
    width: 30,
    height: 30,
    borderRadius: radius.md,
    backgroundColor: colors.brand.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: { padding: 14, gap: 10 },
  row: {
    padding: 12,
    borderRadius: 12,
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
  },
  rowUnread: { backgroundColor: '#FEF3C7', borderColor: '#FCD34D' },
  rowTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  itemTitle: { fontSize: 13, fontWeight: '800', color: colors.brand.navy900, flex: 1, marginRight: 8 },
  unreadDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: '#EF4444' },
  itemMsg: { fontSize: 12, color: colors.brand.slate700, lineHeight: 17 },
  itemTime: { fontSize: 10, color: colors.brand.slate400, marginTop: 6 },
  emptyText: { textAlign: 'center', color: colors.brand.slate500, fontSize: 13, paddingVertical: 28 },
});

