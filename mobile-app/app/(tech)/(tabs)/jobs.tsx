import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  TouchableOpacity, 
  Alert,
  TextInput as NativeInput,
  Image,
  Platform,
  StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  Search, 
  X, 
  ClipboardList, 
  Sun, 
  Bell, 
  SlidersHorizontal,
  Sparkles,
  Zap
} from 'lucide-react-native';
import { assignmentService, AssignmentItem } from '../../../src/services/assignmentService';
import { dashboardService, TechnicianDashboardMetrics } from '../../../src/services/dashboardService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { AssignmentCard } from '../../../src/components/assignments/AssignmentCard';
import { KPIStatCard } from '../../../src/components/dashboard/KPIStatCard';
import { NotificationBellButton } from '../../../src/components/common/NotificationBellButton';
import { colors, radius, shadows } from '../../../src/config/theme';

export default function TechnicianJobsScreen() {
  const { user, profile, getOrganizationId } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [assignments, setAssignments] = useState<AssignmentItem[]>([]);
  const [metrics, setMetrics] = useState<TechnicianDashboardMetrics | null>(null);
  const [filterTab, setFilterTab] = useState<'ALL' | 'NEW' | 'IN_PROGRESS' | 'COMPLETED'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [refreshing, setRefreshing] = useState(false);
  const [showAllStats, setShowAllStats] = useState(false);

  // Guarantee header sits safely below status bar, clock, notch and battery indicator
  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  const fetchData = async () => {
    if (!user?.uid) return;
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const jobs = await assignmentService.getAssignments({
        organizationId: orgId,
        technicianUid: user.uid,
        isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
      });
      setAssignments(jobs);

      // Fast metric computation without duplicate Firestore leads queries
      const rawLeads = jobs.map(j => j.rawLead).filter(Boolean);
      const stats = await dashboardService.getTechnicianDashboardMetrics(user.uid, orgId, rawLeads);
      setMetrics(stats);
    } catch (err) {
      console.error('Error fetching technician jobs & metrics:', err);
    }
  };

  useEffect(() => {
    fetchData();

    // Subscribe to live updates
    const orgId = profile?.organizationId || getOrganizationId();
    const unsubscribe = assignmentService.subscribeToAssignments(
      {
        organizationId: orgId,
        technicianUid: user?.uid,
        isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
      },
      (liveJobs) => {
        setAssignments(liveJobs);
      }
    );

    return () => unsubscribe();
  }, [user?.uid, profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchData();
    setRefreshing(false);
  };

  const handleAcceptAssignment = async (item: AssignmentItem) => {
    try {
      await assignmentService.acceptAssignment(item.leadId, {
        uid: user?.uid || 'tech',
        name: profile?.name || 'Technical Engineer',
      });
      Alert.alert(
        'Assignment Accepted', 
        `Assignment #${item.leadNumber} has been accepted. You can now proceed with the on-site survey.`
      );
      await fetchData();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to accept assignment.');
    }
  };

  const handleStartSiteVisit = async (item: AssignmentItem) => {
    try {
      await assignmentService.startSiteVisit(item.leadId);
      router.push({
        pathname: '/jobs/[id]/site-survey',
        params: { id: item.leadId }
      });
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to start site visit.');
    }
  };

  const filteredAssignments = useMemo(() => {
    return assignments.filter((item) => {
      // Tab filter
      if (filterTab === 'NEW' && item.status !== 'NOT_STARTED') return false;
      if (filterTab === 'IN_PROGRESS' && item.status !== 'IN_PROGRESS' && item.status !== 'VISIT_SCHEDULED') return false;
      if (filterTab === 'COMPLETED' && item.status !== 'COMPLETED' && item.status !== 'SUBMITTED') return false;

      // Search filter
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = (item.customerName || '').toLowerCase().includes(q);
        const matchLead = (item.leadNumber || '').toLowerCase().includes(q);
        const matchPhone = (item.phoneNumber || '').includes(q);
        const matchDistrict = (item.district || '').toLowerCase().includes(q);
        const matchCity = (item.city || '').toLowerCase().includes(q);
        const matchAddress = (item.customerAddress || '').toLowerCase().includes(q);
        return matchName || matchLead || matchPhone || matchDistrict || matchCity || matchAddress;
      }

      return true;
    });
  }, [assignments, filterTab, searchQuery]);

  const getInitials = (name?: string) => {
    if (!name) return 'TE';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={styles.container}>
      {/* 1. Header Bar (Safely Positioned Below Battery & Status Bar) */}
      <View style={[styles.topHeaderWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.topHeader}>
          <View style={styles.brandGroup}>
            <Image
              source={require('../../../assets/videep-logo.png')}
              style={styles.headerLogoImage}
              resizeMode="contain"
            />
          </View>

          <View style={styles.headerRightActions}>
            <NotificationBellButton />
            <View style={styles.avatarCircle}>
              <Text style={styles.avatarText}>{getInitials(profile?.name)}</Text>
              <View style={styles.onlineDot} />
            </View>
          </View>
        </View>
      </View>

      {/* 2. Operations Dashboard Metrics Strip */}
      <View style={styles.dashboardCard}>
        <View style={styles.dashboardHeader}>
          <View style={styles.dashboardTitleRow}>
            <Text style={styles.dashboardTitle}>Field Queue</Text>
            <View style={styles.liveChip}>
              <Sparkles size={10} color={colors.status.emeraldDark} style={{ marginRight: 3 }} />
              <Text style={styles.liveChipText}>Live</Text>
            </View>
          </View>
          <TouchableOpacity 
            onPress={() => setShowAllStats(!showAllStats)}
            style={styles.toggleStatsBtn}
          >
            <Text style={styles.toggleStatsText}>
              {showAllStats ? 'Compact ▲' : 'All 9 Metrics ▼'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Row 1: Primary Pipeline */}
        <View style={styles.kpiRow}>
          <KPIStatCard
            title="New Leads"
            value={metrics?.newAssignments ?? 0}
            variant="rose"
            subtitle="Pending visit"
          />
          <KPIStatCard
            title="Accepted"
            value={metrics?.acceptedAssignments ?? 0}
            variant="amber"
            subtitle="Scheduled"
          />
          <KPIStatCard
            title="Today's Visits"
            value={metrics?.todaySiteVisits ?? 0}
            variant="indigo"
            subtitle="Assigned route"
          />
        </View>

        {/* Expanded Metric Rows */}
        {showAllStats ? (
          <>
            <View style={styles.kpiRow}>
              <KPIStatCard
                title="In Survey"
                value={metrics?.pendingSurveys ?? 0}
                variant="amber"
                subtitle="On-site active"
              />
              <KPIStatCard
                title="Completed"
                value={metrics?.completedSurveys ?? 0}
                variant="emerald"
                subtitle="Certified"
              />
              <KPIStatCard
                title="Draft Quotes"
                value={metrics?.draftQuotations ?? 0}
                variant="indigo"
                subtitle="In preparation"
              />
            </View>

            <View style={styles.kpiRow}>
              <KPIStatCard
                title="Submitted"
                value={metrics?.submittedQuotations ?? 0}
                variant="amber"
                subtitle="Desk review"
              />
              <KPIStatCard
                title="Approved"
                value={metrics?.approvedQuotations ?? 0}
                variant="emerald"
                subtitle="Sales order"
              />
              <KPIStatCard
                title="Revisions"
                value={metrics?.rejectedQuotations ?? 0}
                variant="rose"
                subtitle="Changes needed"
              />
            </View>
          </>
        ) : null}
      </View>

      {/* 3. Search Bar */}
      <View style={styles.searchContainer}>
        <Search size={16} color={colors.brand.slate400} style={styles.searchIcon} />
        <NativeInput
          style={styles.searchInput}
          placeholder="Search customer, lead #, district, phone..."
          placeholderTextColor={colors.brand.slate400}
          value={searchQuery}
          onChangeText={setSearchQuery}
          clearButtonMode="while-editing"
        />
        {searchQuery ? (
          <TouchableOpacity onPress={() => setSearchQuery('')} style={styles.clearBtn}>
            <X size={15} color={colors.brand.slate400} />
          </TouchableOpacity>
        ) : null}
      </View>

      {/* 4. Modern Filter Tabs (Pills) */}
      <View style={styles.filterRow}>
        {(['ALL', 'NEW', 'IN_PROGRESS', 'COMPLETED'] as const).map((tab) => {
          const isActive = filterTab === tab;
          const label = tab === 'ALL' ? 'All Leads' : tab === 'NEW' ? 'New' : tab === 'IN_PROGRESS' ? 'In Progress' : 'Completed';
          return (
            <TouchableOpacity
              key={tab}
              onPress={() => setFilterTab(tab)}
              style={[styles.tabPill, isActive ? styles.tabPillActive : null]}
              activeOpacity={0.8}
            >
              <Text style={[styles.tabPillText, isActive ? styles.tabPillTextActive : null]}>
                {label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {/* 5. Assignments FlatList */}
      <FlatList
        data={filteredAssignments}
        keyExtractor={(item) => item.leadId}
        contentContainerStyle={styles.listContent}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[colors.brand.amber500]}
            tintColor={colors.brand.amber500}
            progressBackgroundColor={colors.brand.white}
          />
        }
        renderItem={({ item }) => (
          <AssignmentCard
            assignment={item}
            onPress={() => {
              router.push({
                pathname: '/jobs/[id]',
                params: { id: item.leadId }
              });
            }}
            onAccept={() => handleAcceptAssignment(item)}
            onStartVisit={() => handleStartSiteVisit(item)}
            isTechnician={true}
          />
        )}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <View style={styles.emptyIconCircle}>
              <ClipboardList size={32} color={colors.brand.slate400} />
            </View>
            <Text style={styles.emptyTitle}>No Assignments Found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery 
                ? `No jobs match "${searchQuery}". Try a different keyword.` 
                : filterTab !== 'ALL'
                ? `No jobs in "${filterTab}" status.`
                : 'You have no assigned leads from sales operations.'}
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
  // Top Header
  topHeaderWrapper: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
    ...shadows.sm,
    zIndex: 10,
  },
  topHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 8,
    paddingBottom: 12,
  },
  brandGroup: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  headerLogoImage: {
    width: 140,
    height: 42,
  },
  headerRightActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  avatarCircle: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    backgroundColor: colors.brand.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: colors.brand.white,
    ...shadows.sm,
  },
  avatarText: {
    color: colors.brand.white,
    fontSize: 12,
    fontWeight: '700',
  },
  onlineDot: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 9,
    height: 9,
    borderRadius: 4.5,
    backgroundColor: colors.status.emerald,
    borderWidth: 1.5,
    borderColor: colors.brand.white,
  },
  // Metrics Strip
  dashboardCard: {
    backgroundColor: colors.brand.white,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dashboardTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dashboardTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.slate800,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.emeraldBg,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  liveChipText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.status.emeraldDark,
  },
  toggleStatsBtn: {
    paddingVertical: 3,
    paddingHorizontal: 8,
    borderRadius: radius.full,
    backgroundColor: colors.brand.slate100,
  },
  toggleStatsText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.brand.slate700,
  },
  kpiRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 4,
  },
  // Search Bar
  searchContainer: {
    marginHorizontal: 16,
    marginTop: 12,
    marginBottom: 8,
    position: 'relative',
    justifyContent: 'center',
  },
  searchIcon: {
    position: 'absolute',
    left: 14,
    zIndex: 1,
  },
  searchInput: {
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: radius.xl,
    paddingLeft: 38,
    paddingRight: 36,
    paddingVertical: 10,
    fontSize: 13,
    color: colors.brand.slate900,
    ...shadows.sm,
  },
  clearBtn: {
    position: 'absolute',
    right: 14,
    top: 11,
    padding: 2,
  },
  // Filter Tabs
  filterRow: {
    flexDirection: 'row',
    paddingHorizontal: 16,
    marginBottom: 10,
    gap: 6,
  },
  tabPill: {
    flex: 1,
    paddingVertical: 7,
    borderRadius: radius.full,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
    ...shadows.sm,
  },
  tabPillActive: {
    backgroundColor: colors.brand.navy900,
    borderColor: colors.brand.navy900,
  },
  tabPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  tabPillTextActive: {
    color: colors.brand.white,
    fontWeight: '700',
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 32,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  emptyIconCircle: {
    width: 64,
    height: 64,
    borderRadius: radius.full,
    backgroundColor: colors.brand.slate100,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    textAlign: 'center',
    lineHeight: 18,
  },
});
