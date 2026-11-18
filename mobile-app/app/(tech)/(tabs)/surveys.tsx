import React, { useEffect, useState, useMemo } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, TextInput as NativeInput } from 'react-native';
import { router } from 'expo-router';
import { Search, Compass } from 'lucide-react-native';
import { assignmentService, AssignmentItem } from '../../../src/services/assignmentService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { AssignmentCard } from '../../../src/components/assignments/AssignmentCard';
import { colors } from '../../../src/config/theme';

export default function TechnicianSurveysTab() {
  const { user, profile, getOrganizationId } = useAuthStore();
  const [surveys, setSurveys] = useState<AssignmentItem[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'DRAFT' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);

  const fetchSurveys = async () => {
    if (!user?.uid) return;
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const all = await assignmentService.getAssignments({
        organizationId: orgId,
        technicianUid: user.uid,
        isAdmin: false,
      });
      // Show surveys that are in progress or completed
      setSurveys(all);
    } catch (err) {
      console.error('Error fetching technician surveys:', err);
    }
  };

  useEffect(() => {
    fetchSurveys();
  }, [user?.uid, profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchSurveys();
    setRefreshing(false);
  };

  const filtered = useMemo(() => {
    return surveys.filter((item) => {
      if (filter === 'DRAFT' && item.status !== 'DRAFT') return false;
      if (filter === 'IN_PROGRESS' && item.status !== 'IN_PROGRESS' && item.status !== 'VISIT_SCHEDULED') return false;
      if (filter === 'COMPLETED' && item.status !== 'COMPLETED' && item.status !== 'SUBMITTED') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (item.customerName || '').toLowerCase().includes(q);
        const matchLead = (item.leadNumber || '').toLowerCase().includes(q);
        const matchDistrict = (item.district || '').toLowerCase().includes(q);
        return matchName || matchLead || matchDistrict;
      }
      return true;
    });
  }, [surveys, filter, searchQuery]);

  return (
    <View style={styles.container}>
      {/* Search Input */}
      <View style={styles.searchBox}>
        <Search size={16} color={colors.brand.slate400} style={styles.searchIcon} />
        <NativeInput
          style={styles.searchInput}
          placeholder="Search site surveys by customer or lead..."
          placeholderTextColor={colors.brand.slate400}
          value={searchQuery}
          onChangeText={setSearchQuery}
        />
      </View>

      {/* Filter Tabs */}
      <View style={styles.filterRow}>
        {(['ALL', 'DRAFT', 'IN_PROGRESS', 'COMPLETED'] as const).map((tab) => {
          const isActive = filter === tab;
          const label =
            tab === 'ALL'
              ? 'All Surveys'
              : tab === 'DRAFT'
              ? 'Drafts'
              : tab === 'IN_PROGRESS'
              ? 'In Progress'
              : 'Submitted';
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setFilter(tab)}
              style={[styles.tabBtn, isActive ? styles.tabBtnActive : null]}
            >
              <Text style={[styles.tabText, isActive ? styles.tabTextActive : null]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <FlatList
        data={filtered}
        keyExtractor={(item) => item.leadId}
        renderItem={({ item }) => (
          <AssignmentCard
            assignment={item}
            isTechnician={true}
            onPress={() => router.push({
              pathname: '/jobs/[id]',
              params: { id: item.leadId }
            })}
            onStartVisit={() => router.push({
              pathname: '/jobs/[id]/site-survey',
              params: { id: item.leadId }
            })}
          />
        )}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[colors.brand.amber500]}
            tintColor={colors.brand.amber500}
            progressBackgroundColor={colors.brand.white}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <Compass size={40} color={colors.brand.slate400} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No Site Surveys Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery ? `No surveys match "${searchQuery}".` : 'Surveys for assigned customer properties will appear here.'}
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  searchBox: {
    paddingHorizontal: 14,
    paddingTop: 10,
    paddingBottom: 4,
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 26,
    zIndex: 1,
  },
  searchInput: {
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 10,
    paddingLeft: 36,
    paddingRight: 14,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.brand.slate900,
  },
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 14,
    marginVertical: 6,
    gap: 6,
  },
  tabBtn: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: 8,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
  },
  tabBtnActive: {
    backgroundColor: colors.brand.navy900,
    borderColor: colors.brand.navy900,
  },
  tabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  tabTextActive: {
    color: colors.brand.white,
    fontWeight: '700',
  },
  listContent: {
    padding: 14,
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 40,
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    marginTop: 4,
  },
});
