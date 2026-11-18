import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  TouchableOpacity,
  ScrollView
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { ClipboardList, X, UserCheck, MapPin } from 'lucide-react-native';
import { assignmentService, AssignmentItem } from '../../../src/services/assignmentService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { AssignmentCard } from '../../../src/components/assignments/AssignmentCard';
import { colors, radius } from '../../../src/config/theme';

export default function AdminAssignmentsScreen() {
  const params = useLocalSearchParams<{ 
    technicianUid?: string; 
    technicianName?: string;
    filter?: string;
    location?: string;
  }>();
  const { profile, activeLocation, setActiveLocation, getOrganizationId } = useAuthStore();
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [techFilter, setTechFilter] = useState<string | null>(params.technicianUid || null);
  const [techName, setTechName] = useState<string | null>(params.technicianName || null);
  const [statusFilter, setStatusFilter] = useState<string>(params.filter || 'all');

  useEffect(() => {
    if (params.technicianUid) {
      setTechFilter(params.technicianUid);
      setTechName(params.technicianName || null);
    }
    if (params.filter) {
      setStatusFilter(params.filter);
    }
    if (params.location && params.location !== activeLocation) {
      setActiveLocation(params.location);
    }
  }, [params.technicianUid, params.technicianName, params.filter, params.location]);

  const fetchAssignments = async () => {
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const list = await assignmentService.getAssignments({
        organizationId: orgId,
        isAdmin: true,
        technicianUid: techFilter || undefined,
        locationFilter: activeLocation,
      });
      setAssignments(list);
    } catch (err) {
      console.error('Error fetching admin assignments:', err);
    }
  };

  useEffect(() => {
    fetchAssignments();
  }, [profile?.organizationId, activeLocation, techFilter]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchAssignments();
    setRefreshing(false);
  };

  // Status Filter logic matching Dashboard operations metrics
  const displayedAssignments = useMemo(() => {
    if (!statusFilter || statusFilter === 'all') return assignments;
    if (statusFilter === 'pending') {
      return assignments.filter(a => !a.status || a.status === 'NOT_STARTED');
    }
    if (statusFilter === 'surveys_active') {
      return assignments.filter(a => a.status === 'IN_PROGRESS' || a.status === 'VISIT_SCHEDULED');
    }
    if (statusFilter === 'surveys_completed') {
      return assignments.filter(a => a.status === 'COMPLETED' || a.status === 'SUBMITTED');
    }
    return assignments;
  }, [assignments, statusFilter]);

  const getFilterLabel = (key: string) => {
    switch (key) {
      case 'pending': return 'Pending Visits';
      case 'surveys_active': return 'Active Surveys';
      case 'surveys_completed': return 'Completed Surveys';
      default: return 'All';
    }
  };

  return (
    <View style={styles.container}>
      {/* Active Filter Banners */}
      {techFilter ? (
        <View style={styles.filterBanner}>
          <View style={styles.filterLeft}>
            <UserCheck size={15} color={colors.brand.amber700} />
            <Text style={styles.filterText}>
              Duty Queue: <Text style={styles.filterName}>{techName || 'Technician'}</Text>
            </Text>
          </View>
          <TouchableOpacity 
            style={styles.clearFilterBtn}
            onPress={() => {
              setTechFilter(null);
              setTechName(null);
            }}
          >
            <Text style={styles.clearFilterText}>Clear</Text>
            <X size={13} color={colors.brand.navy900} />
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Quick Status Filter Tabs */}
      <View style={styles.statusTabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusTabsRow}>
          {[
            { id: 'all', label: `All (${assignments.length})` },
            { id: 'pending', label: `Pending (${assignments.filter(a => !a.status || a.status === 'NOT_STARTED').length})` },
            { id: 'surveys_active', label: `Active (${assignments.filter(a => a.status === 'IN_PROGRESS' || a.status === 'VISIT_SCHEDULED').length})` },
            { id: 'surveys_completed', label: `Completed (${assignments.filter(a => a.status === 'COMPLETED' || a.status === 'SUBMITTED').length})` },
          ].map(tab => {
            const isActive = statusFilter === tab.id;
            return (
              <TouchableOpacity
                key={tab.id}
                style={[styles.statusTabBtn, isActive && styles.statusTabBtnActive]}
                onPress={() => setStatusFilter(tab.id)}
              >
                <Text style={[styles.statusTabText, isActive && styles.statusTabTextActive]}>
                  {tab.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>
      </View>

      <View style={styles.headerRow}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
          <Text style={styles.headerTitle}>
            {techName ? `${techName}'s Queue` : 'Field Assignments'}
          </Text>
          {activeLocation && activeLocation !== 'All Locations' && (
            <View style={styles.locationPill}>
              <MapPin size={11} color={colors.brand.amber700} />
              <Text style={styles.locationPillText}>{activeLocation}</Text>
            </View>
          )}
        </View>
        <Text style={styles.headerCount}>{displayedAssignments.length} Jobs</Text>
      </View>

      <FlatList
        data={displayedAssignments}
        keyExtractor={(item) => item.leadId}
        renderItem={({ item }) => (
          <AssignmentCard
            assignment={item}
            isTechnician={false}
            onPress={() => router.push({
              pathname: '/jobs/[id]',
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
            <ClipboardList size={40} color={colors.brand.slate400} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No assignments found</Text>
            <Text style={styles.emptySubtitle}>
              {statusFilter !== 'all' 
                ? `No ${getFilterLabel(statusFilter).toLowerCase()} in ${activeLocation || 'the selected location'}.`
                : 'No technician site visits match the active location filter.'}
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
    padding: 16,
  },
  filterBanner: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.brand.amber50,
    borderWidth: 1,
    borderColor: colors.brand.amber200,
    borderRadius: radius.lg,
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 10,
  },
  filterLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  filterText: {
    fontSize: 12,
    color: colors.brand.slate700,
    fontWeight: '500',
  },
  filterName: {
    fontWeight: '700',
    color: colors.brand.amber800,
  },
  clearFilterBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.brand.amber200,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  clearFilterText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.navy900,
  },
  statusTabsWrapper: {
    marginBottom: 12,
  },
  statusTabsRow: {
    flexDirection: 'row',
    gap: 8,
    paddingVertical: 2,
  },
  statusTabBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: radius.full,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
  },
  statusTabBtnActive: {
    backgroundColor: colors.brand.navy900,
    borderColor: colors.brand.navy900,
  },
  statusTabText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  statusTabTextActive: {
    color: colors.brand.white,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  headerTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  locationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 3,
    backgroundColor: colors.brand.amber100,
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  locationPillText: {
    fontSize: 10.5,
    fontWeight: '700',
    color: colors.brand.amber800,
  },
  headerCount: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  listContent: {
    paddingBottom: 24,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 60,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.slate800,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    textAlign: 'center',
    paddingHorizontal: 32,
  },
});
