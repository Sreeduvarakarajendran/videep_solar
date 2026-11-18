import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  RefreshControl,
  TouchableOpacity,
  TextInput as NativeInput,
} from 'react-native';
import { router } from 'expo-router';
import { Search, ArrowRight, FileText, Plus } from 'lucide-react-native';
import { assignmentService } from '../../../src/services/assignmentService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { Lead } from '../../../src/types';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { colors, radius } from '../../../src/config/theme';
import { InstantLeadModal } from '../../../src/components/leads/InstantLeadModal';

export default function SalesLeadsTab() {
  const { user, profile, getOrganizationId } = useAuthStore();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PENDING_SO' | 'READY_QUOTE'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  const loadLeads = async () => {
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();
    try {
      const list = await assignmentService.getSalesAssignments({
        organizationId: orgId,
        salesUid: user.uid,
        email: profile?.email || user.email || '',
        isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
      });
      setLeads(list);
    } catch (err) {
      console.error('Error loading sales leads:', err);
    }
  };

  useEffect(() => {
    loadLeads();
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();
    const unsub = assignmentService.subscribeToSalesAssignments(
      {
        organizationId: orgId,
        salesUid: user.uid,
        email: profile?.email || user.email || '',
        isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
      },
      (live) => setLeads(live)
    );
    return () => unsub();
  }, [user?.uid, profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await loadLeads();
    setRefreshing(false);
  };

  const filtered = useMemo(() => {
    return leads.filter((l) => {
      if (filter === 'PENDING_SO' && (l.salesOrderFormStatus === 'COMPLETED' || l.salesOrderFormStatus === 'SUBMITTED')) {
        return false;
      }
      if (filter === 'READY_QUOTE' && l.salesOrderFormStatus !== 'COMPLETED' && l.salesOrderFormStatus !== 'SUBMITTED') {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        return (
          (l.contactPerson || l.name || '').toLowerCase().includes(q) ||
          (l.leadNumber || '').toLowerCase().includes(q) ||
          (l.phone || '').includes(q) ||
          (l.city || '').toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [leads, filter, searchQuery]);

  const handleLeadCreated = (createdLead: Lead, nextAction: 'QUOTE' | 'SO_FORM' | 'DETAILS') => {
    loadLeads();
    if (nextAction === 'QUOTE') {
      router.push({ pathname: '/jobs/[id]/prepare-quote', params: { id: createdLead.id } });
    } else if (nextAction === 'SO_FORM') {
      router.push({ pathname: '/jobs/[id]/sales-order-form', params: { id: createdLead.id } });
    } else {
      router.push({ pathname: '/jobs/[id]', params: { id: createdLead.id } });
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View style={styles.searchBox}>
          <Search size={16} color={colors.brand.slate400} style={styles.searchIcon} />
          <NativeInput
            style={styles.searchInput}
            placeholder="Search leads by name, phone, city..."
            placeholderTextColor={colors.brand.slate400}
            value={searchQuery}
            onChangeText={setSearchQuery}
          />
        </View>

        <TouchableOpacity
          style={styles.newLeadBtn}
          onPress={() => setIsModalOpen(true)}
        >
          <Plus size={16} color="#ffffff" style={{ marginRight: 4 }} />
          <Text style={styles.newLeadBtnText}>New Lead</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.filterRow}>
        {(['ALL', 'PENDING_SO', 'READY_QUOTE'] as const).map((tab) => {
          const label = tab === 'ALL' ? 'All Assigned' : tab === 'PENDING_SO' ? 'Pending SO Form' : 'Ready for Quote';
          const active = filter === tab;
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setFilter(tab)}
              style={[styles.tabBtn, active ? styles.tabBtnActive : null]}
            >
              <Text style={[styles.tabText, active ? styles.tabTextActive : null]}>{label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.id}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand.amber500} />}
        contentContainerStyle={styles.listContent}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.rowBetween}>
              <Text style={styles.leadNum}>{item.leadNumber || item.id}</Text>
              <Badge
                label={item.salesOrderFormStatus || 'NOT_STARTED'}
                variant={item.salesOrderFormStatus === 'COMPLETED' ? 'success' : 'warning'}
              />
            </View>
            <Text style={styles.customerName}>{item.contactPerson || item.name}</Text>
            <Text style={styles.subText}>
              {item.phone} • {item.city}, {item.state}
            </Text>
            <Text style={styles.subText}>
              System: {item.systemType || 'On-Grid'} • DISCOM: {item.discomDetails?.discomName || 'TANGEDCO'}
            </Text>

            <View style={styles.btnRow}>
              <TouchableOpacity
                style={styles.outlineBtn}
                onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: item.id } })}
              >
                <Text style={styles.outlineBtnText}>Details</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.primaryBtn}
                onPress={() => router.push({ pathname: '/jobs/[id]/sales-order-form', params: { id: item.id } })}
              >
                <FileText size={13} color="#fff" style={{ marginRight: 4 }} />
                <Text style={styles.primaryBtnText}>SO Form & GPS</Text>
                <ArrowRight size={13} color="#fff" style={{ marginLeft: 4 }} />
              </TouchableOpacity>
            </View>
          </Card>
        )}
        ListEmptyComponent={
          <View style={styles.emptyBox}>
            <Text style={styles.emptyTitle}>No Assigned Leads Found</Text>
            <Text style={styles.emptySub}>Leads assigned to your account in Desktop CRM appear here live.</Text>
          </View>
        }
      />

      <InstantLeadModal
        visible={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onLeadCreated={handleLeadCreated}
        currentUser={{
          uid: user?.uid || 'sales',
          name: profile?.name || 'Sales Executive',
          email: profile?.email || user?.email || '',
        }}
        organizationId={profile?.organizationId || getOrganizationId()}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.brand.slate50 },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
    marginTop: 14,
    marginBottom: 8,
    gap: 8,
  },
  searchBox: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.white,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    paddingHorizontal: 12,
  },
  newLeadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.amber600,
    paddingVertical: 10,
    paddingHorizontal: 12,
    borderRadius: radius.lg,
    shadowColor: colors.brand.amber600,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
    elevation: 2,
  },
  newLeadBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#ffffff',
  },
  searchIcon: { marginRight: 8 },
  searchInput: { flex: 1, height: 40, fontSize: 13, color: colors.brand.navy900 },
  filterRow: { flexDirection: 'row', paddingHorizontal: 14, gap: 8, marginBottom: 8 },
  tabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 99,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
  },
  tabBtnActive: { backgroundColor: colors.brand.navy900, borderColor: colors.brand.navy900 },
  tabText: { fontSize: 11, fontWeight: '700', color: colors.brand.slate600 },
  tabTextActive: { color: colors.brand.white },
  listContent: { padding: 14, paddingTop: 4, paddingBottom: 40 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 4 },
  leadNum: { fontSize: 11, fontWeight: '700', color: colors.brand.amber600 },
  customerName: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  subText: { fontSize: 12, color: colors.brand.slate600, marginTop: 2 },
  btnRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  outlineBtn: {
    flex: 1,
    borderWidth: 1,
    borderColor: colors.brand.slate300,
    borderRadius: radius.md,
    paddingVertical: 8,
    alignItems: 'center',
  },
  outlineBtnText: { fontSize: 12, fontWeight: '700', color: colors.brand.navy900 },
  primaryBtn: {
    flex: 1.4,
    backgroundColor: colors.brand.amber600,
    borderRadius: radius.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 12, fontWeight: '700', color: '#fff' },
  emptyBox: { alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  emptySub: { fontSize: 12, color: colors.brand.slate500, textAlign: 'center', marginTop: 6 },
});
