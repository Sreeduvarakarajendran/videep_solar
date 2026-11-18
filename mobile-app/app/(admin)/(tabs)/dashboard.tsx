import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  RefreshControl, 
  TouchableOpacity,
  Modal,
  Image,
  Platform,
  StatusBar,
  ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { 
  LogOut, 
  ChevronDown, 
  FileCheck, 
  Users, 
  Package, 
  Compass, 
  Sun, 
  CheckCircle2, 
  Clock, 
  AlertTriangle,
  ArrowUpRight,
  Sparkles,
  MapPin,
  X,
  ClipboardList
} from 'lucide-react-native';
import { dashboardService, AdminDashboardMetrics } from '../../../src/services/dashboardService';
import { assignmentService } from '../../../src/services/assignmentService';
import { authService } from '../../../src/services/authService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { KPIStatCard } from '../../../src/components/dashboard/KPIStatCard';
import { NotificationBellButton } from '../../../src/components/common/NotificationBellButton';
import { colors, radius, shadows } from '../../../src/config/theme';

export default function AdminDashboardScreen() {
  const { profile, reset, activeLocation, setActiveLocation, getOrganizationId } = useAuthStore();
  const insets = useSafeAreaInsets();
  const [metrics, setMetrics] = useState<AdminDashboardMetrics | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [showLocationDropdown, setShowLocationDropdown] = useState(false);

  // Guarantee header sits safely below status bar, clock, notch and battery indicator
  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  const LOCATIONS = ['All Locations', 'Coimbatore', 'Chennai', 'Palani', 'Madurai', 'Pollachi', 'Ooty'];

  // On-duty field engineers with persistent IDs matching CRM backend
  const FIELD_TEAM = [
    { uid: 'hnW1ylXHU7WX1aPtXgAg2SjWeuF3', name: 'Sreedhu', fullName: 'Sreedhu Varaka', role: 'Sr. Tech', initials: 'SR', color: '#F59E0B', hub: 'Coimbatore', coverage: ['Coimbatore', 'Palani', 'Pollachi'] },
    { uid: 'tech_vignesh_02', name: 'Vignesh', fullName: 'Vignesh Solar Eng', role: 'Solar Eng.', initials: 'VG', color: '#10B981', hub: 'Coimbatore', coverage: ['Coimbatore', 'Chennai'] },
    { uid: 'tech_ramesh_03', name: 'Ramesh', fullName: 'Ramesh Field Lead', role: 'Field Lead', initials: 'RM', color: '#2563EB', hub: 'Madurai', coverage: ['Madurai', 'Palani'] },
    { uid: 'tech_karthik_04', name: 'Karthik', fullName: 'Karthik Surveyor', role: 'Surveyor', initials: 'KT', color: '#6366F1', hub: 'Chennai', coverage: ['Chennai', 'Coimbatore'] },
    { uid: 'tech_suresh_05', name: 'Suresh', fullName: 'Suresh Tech II', role: 'Tech II', initials: 'SU', color: '#EC4899', hub: 'Ooty', coverage: ['Ooty', 'Coimbatore', 'Pollachi'] },
  ];

  const visibleTeam = activeLocation && activeLocation !== 'All Locations'
    ? FIELD_TEAM.filter(m => m.coverage.some(c => c.toLowerCase() === activeLocation.toLowerCase()))
    : FIELD_TEAM;

  const [selectedTechnician, setSelectedTechnician] = useState<any | null>(null);
  const [technicianTasks, setTechnicianTasks] = useState<any[]>([]);
  const [loadingTasks, setLoadingTasks] = useState(false);

  const handleTechnicianPress = async (member: any) => {
    setSelectedTechnician(member);
    setLoadingTasks(true);
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const list = await assignmentService.getAssignments({
        organizationId: orgId,
        technicianUid: member.uid,
        isAdmin: true,
        locationFilter: activeLocation,
      });
      setTechnicianTasks(list);
    } catch (err) {
      console.error('Error fetching technician tasks:', err);
    } finally {
      setLoadingTasks(false);
    }
  };

  const fetchMetrics = async () => {
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const data = await dashboardService.getAdminDashboardMetrics(orgId, activeLocation);
      setMetrics(data);
    } catch (err) {
      console.error('Error fetching admin dashboard metrics:', err);
    }
  };

  useEffect(() => {
    fetchMetrics();
  }, [profile?.organizationId, activeLocation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchMetrics();
    setRefreshing(false);
  };

  const handleLogout = async () => {
    await authService.logout();
    reset();
    router.replace('/(auth)/login');
  };

  const getInitials = (name?: string) => {
    if (!name) return 'AD';
    const parts = name.trim().split(' ');
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  };

  return (
    <View style={styles.screenWrapper}>
      {/* 1. TOP HEADER (Safely Anchored Below Battery & Status Bar) */}
      <View style={[styles.headerWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.topHeader}>
          {/* Left: Official Videep Solar Logo */}
          <View style={styles.brandRow}>
            <Image
              source={require('../../../assets/videep-logo.png')}
              style={styles.brandLogoImage}
              resizeMode="contain"
            />
          </View>

          {/* Right: Circular Action Buttons & User Profile Avatar */}
          <View style={styles.headerActions}>
            <NotificationBellButton />

            <TouchableOpacity 
              style={styles.circleActionBtn}
              onPress={handleLogout}
              accessibilityLabel="Sign Out"
            >
              <LogOut size={17} color={colors.status.rose} />
            </TouchableOpacity>

            <View style={styles.avatarContainer}>
              <Text style={styles.avatarInitials}>{getInitials(profile?.name)}</Text>
              <View style={styles.onlineIndicator} />
            </View>
          </View>
        </View>
      </View>

      {/* 2. Scrollable Body Content */}
      <ScrollView
        style={styles.container}
        contentContainerStyle={styles.contentContainer}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl 
            refreshing={refreshing} 
            onRefresh={onRefresh} 
            colors={[colors.brand.amber500]}
            tintColor={colors.brand.amber500}
            progressBackgroundColor={colors.brand.white}
          />
        }
      >
        {/* 2. OVERVIEW SECTION WITH LOCATION FILTER (Dual Hero Split Cards) */}
        <View style={styles.sectionHeader}>
        <View>
          <Text style={styles.sectionTitle}>Overview</Text>
          <Text style={styles.sectionCaption}>Real-time solar installation pipeline</Text>
        </View>

        {/* Filter Dropdown Pill (Like 'Last 30 days v' in Reference 2) */}
        <TouchableOpacity 
          style={styles.filterPill}
          onPress={() => setShowLocationDropdown(true)}
          activeOpacity={0.8}
        >
          <MapPin size={13} color={colors.brand.amber600} style={{ marginRight: 4 }} />
          <Text style={styles.filterPillText} numberOfLines={1}>
            {activeLocation || 'All Locations'}
          </Text>
          <ChevronDown size={14} color={colors.brand.slate500} style={{ marginLeft: 4 }} />
        </TouchableOpacity>
      </View>

      {/* Split Hero Cards (Featured Dark Card + Crisp White Card) */}
      <View style={styles.heroSplitGrid}>
        {/* Featured Card A: Solid Deep Navy with Gold Amber Accent (Pending Approvals) */}
        <TouchableOpacity 
          style={styles.featuredCard}
          activeOpacity={0.9}
          onPress={() => router.push('/(admin)/(tabs)/quotations')}
        >
          <View style={styles.featuredCardHeader}>
            <View style={styles.featuredIconPill}>
              <Clock size={14} color={colors.brand.amber500} />
              <Text style={styles.featuredIconPillText}>Approvals</Text>
            </View>
            <ArrowUpRight size={18} color={colors.brand.slate400} />
          </View>

          <Text style={styles.featuredMetricNumber}>
            {metrics?.pendingQuotations ?? 0}
          </Text>

          <View style={styles.featuredFooterRow}>
            <View style={styles.featuredBadge}>
              <Text style={styles.featuredBadgeText}>
                {(metrics?.pendingQuotations ?? 0) > 0 ? 'Requires Sign-off' : 'All Clear'}
              </Text>
            </View>
            <Text style={styles.featuredSubtext}>Desk Queue</Text>
          </View>
        </TouchableOpacity>

        {/* Hero Card B: Crisp Modern White Card (Completed & Approved Pipeline) */}
        <TouchableOpacity 
          style={styles.whiteHeroCard}
          activeOpacity={0.9}
          onPress={() => router.push('/(admin)/(tabs)/quotations')}
        >
          <View style={styles.featuredCardHeader}>
            <View style={styles.whiteCardIconPill}>
              <CheckCircle2 size={14} color={colors.status.emerald} />
              <Text style={styles.whiteCardIconPillText}>Approved</Text>
            </View>
            <ArrowUpRight size={18} color={colors.brand.slate400} />
          </View>

          <Text style={styles.whiteHeroMetricNumber}>
            {metrics?.approvedQuotations ?? 0}+
          </Text>

          <View style={styles.featuredFooterRow}>
            <View style={styles.whiteCardTrendBadge}>
              <Text style={styles.whiteCardTrendText}>Ready for Order</Text>
            </View>
            <Text style={styles.whiteHeroSubtext}>Certified</Text>
          </View>
        </TouchableOpacity>
      </View>

      {/* 3. FIELD TEAM AVATAR STRIP (Matching '157 new customer today!' in Reference 2) */}
      <View style={styles.teamSection}>
        <View style={styles.teamHeaderRow}>
          <Text style={styles.teamSectionTitle}>
            {activeLocation && activeLocation !== 'All Locations'
              ? `Field Technicians (${activeLocation})`
              : 'Field Technicians On-Duty'}
          </Text>
          <Text style={styles.teamCountBadge}>
            {visibleTeam.length} {visibleTeam.length === 1 ? 'Tech' : 'Techs'} Active
          </Text>
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.teamScroll}>
          {visibleTeam.map((member, index) => (
            <TouchableOpacity 
              key={index} 
              style={styles.teamMemberItem}
              onPress={() => handleTechnicianPress(member)}
            >
              <View style={[styles.teamAvatarCircle, { borderColor: member.color }]}>
                <Text style={[styles.teamAvatarInitials, { color: member.color }]}>
                  {member.initials}
                </Text>
                <View style={styles.teamOnlineDot} />
              </View>
              <Text style={styles.teamMemberName} numberOfLines={1}>
                {member.name}
              </Text>
              <Text style={styles.teamMemberRole} numberOfLines={1}>
                {member.role}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      {/* 4. QUICK ACTIONS (4 Modern Square-Rounded Cards Matching Reference 2) */}
      <View style={styles.quickActionsSection}>
        <Text style={styles.quickActionsTitle}>Quick Actions</Text>
        <View style={styles.quickActionsGrid}>
          {/* Action 1: Pending Quotations Desk */}
          <TouchableOpacity 
            style={styles.quickActionItem}
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/quotations', params: { filter: 'pending', location: activeLocation } })}
          >
            <View style={[styles.quickActionIconCircle, { backgroundColor: colors.status.amberBg }]}>
              <FileCheck size={22} color={colors.status.amberDark} />
            </View>
            <Text style={styles.quickActionLabel}>Approvals</Text>
          </TouchableOpacity>

          {/* Action 2: Technician Assignments */}
          <TouchableOpacity 
            style={styles.quickActionItem}
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { location: activeLocation } })}
          >
            <View style={[styles.quickActionIconCircle, { backgroundColor: colors.status.blueBg }]}>
              <Users size={22} color={colors.status.blueDark} />
            </View>
            <Text style={styles.quickActionLabel}>Technicians</Text>
          </TouchableOpacity>

          {/* Action 3: Multi-Warehouse Inventory */}
          <TouchableOpacity 
            style={styles.quickActionItem}
            activeOpacity={0.85}
            onPress={() => router.push('/(admin)/(tabs)/inventory')}
          >
            <View style={[styles.quickActionIconCircle, { backgroundColor: colors.status.indigoBg }]}>
              <Package size={22} color={colors.status.indigoDark} />
            </View>
            <Text style={styles.quickActionLabel}>Inventory</Text>
          </TouchableOpacity>

          {/* Action 4: Route & Field Navigation */}
          <TouchableOpacity 
            style={styles.quickActionItem}
            activeOpacity={0.85}
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { location: activeLocation } })}
          >
            <View style={[styles.quickActionIconCircle, { backgroundColor: colors.status.emeraldBg }]}>
              <Compass size={22} color={colors.status.emeraldDark} />
            </View>
            <Text style={styles.quickActionLabel}>Route Map</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 5. DETAILED OPERATIONS PIPELINE (Modern KPI Stat Grid) */}
      <View style={styles.metricsSection}>
        <View style={styles.metricsHeaderRow}>
          <Text style={styles.metricsSectionTitle}>Operations Breakdown</Text>
          <View style={styles.liveSyncBadge}>
            <Sparkles size={12} color={colors.brand.amber600} style={{ marginRight: 4 }} />
            <Text style={styles.liveSyncText}>Live Synced</Text>
          </View>
        </View>

        <View style={styles.gridRow}>
          <KPIStatCard
            title="Total Assignments"
            value={metrics?.totalAssignments ?? 0}
            subtitle="Field assigned leads"
            variant="blue"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { location: activeLocation } })}
          />
          <KPIStatCard
            title="Pending Assignments"
            value={metrics?.pendingAssignments ?? 0}
            subtitle="Awaiting site visit"
            variant="amber"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { filter: 'pending', location: activeLocation } })}
          />
        </View>

        <View style={styles.gridRow}>
          <KPIStatCard
            title="Active Surveys"
            value={metrics?.activeSurveys ?? 0}
            subtitle="In progress on-site"
            variant="amber"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { filter: 'surveys_active', location: activeLocation } })}
          />
          <KPIStatCard
            title="Completed Surveys"
            value={metrics?.completedSurveys ?? 0}
            subtitle="Certified & quote ready"
            variant="emerald"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/assignments', params: { filter: 'surveys_completed', location: activeLocation } })}
          />
        </View>

        <View style={styles.gridRow}>
          <KPIStatCard
            title="Revision Required"
            value={metrics?.rejectedQuotations ?? 0}
            subtitle="Sent back to technician"
            variant="rose"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/quotations', params: { filter: 'changes_requested' } })}
          />
          <KPIStatCard
            title="Approved Total"
            value={metrics?.approvedQuotations ?? 0}
            subtitle="Sales order ready"
            variant="indigo"
            onPress={() => router.push({ pathname: '/(admin)/(tabs)/quotations', params: { filter: 'approved' } })}
          />
        </View>
      </View>
      </ScrollView>

      {/* Location Selector Modal */}
      <Modal
        visible={showLocationDropdown}
        transparent={true}
        animationType="fade"
        onRequestClose={() => setShowLocationDropdown(false)}
      >
        <TouchableOpacity 
          style={styles.modalOverlay}
          activeOpacity={1}
          onPress={() => setShowLocationDropdown(false)}
        >
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>Filter by District / Location</Text>
            {LOCATIONS.map((loc) => {
              const isSelected = activeLocation === loc;
              return (
                <TouchableOpacity
                  key={loc}
                  style={[styles.modalItem, isSelected ? styles.modalItemSelected : null]}
                  onPress={() => {
                    setActiveLocation(loc);
                    setShowLocationDropdown(false);
                  }}
                >
                  <Text style={[styles.modalItemText, isSelected ? styles.modalItemTextSelected : null]}>
                    {loc}
                  </Text>
                  {isSelected && <CheckCircle2 size={16} color={colors.brand.amber600} />}
                </TouchableOpacity>
              );
            })}
          </View>
        </TouchableOpacity>
      </Modal>

      {/* Technician Assigned Duty Modal */}
      <Modal
        visible={Boolean(selectedTechnician)}
        transparent={true}
        animationType="slide"
        onRequestClose={() => setSelectedTechnician(null)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.dutyModalContent}>
            {/* Header */}
            <View style={styles.dutyHeaderRow}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
                <View style={[styles.teamAvatarCircle, { borderColor: selectedTechnician?.color || colors.brand.amber500, width: 44, height: 44 }]}>
                  <Text style={[styles.teamAvatarInitials, { color: selectedTechnician?.color || colors.brand.amber500, fontSize: 16 }]}>
                    {selectedTechnician?.initials}
                  </Text>
                  <View style={styles.teamOnlineDot} />
                </View>
                <View>
                  <Text style={styles.dutyTechName}>{selectedTechnician?.fullName || selectedTechnician?.name}</Text>
                  <Text style={styles.dutyTechRole}>{selectedTechnician?.role} • On-Duty Field Assigned</Text>
                </View>
              </View>
              <TouchableOpacity onPress={() => setSelectedTechnician(null)} style={styles.dutyCloseBtn}>
                <X size={18} color={colors.brand.slate600} />
              </TouchableOpacity>
            </View>

            {/* Content: List of active assigned tasks */}
            <View style={styles.dutyBody}>
              <View style={styles.dutySectionTitleRow}>
                <Text style={styles.dutySectionTitle}>Active Field Assignments</Text>
                <Text style={styles.dutyBadge}>{technicianTasks.length} Assigned</Text>
              </View>

              {loadingTasks ? (
                <View style={{ padding: 24, alignItems: 'center' }}>
                  <ActivityIndicator size="small" color={colors.brand.amber500} />
                  <Text style={{ marginTop: 8, fontSize: 12, color: colors.brand.slate500 }}>Fetching live tasks...</Text>
                </View>
              ) : technicianTasks.length === 0 ? (
                <View style={{ padding: 20, alignItems: 'center' }}>
                  <ClipboardList size={32} color={colors.brand.slate300} style={{ marginBottom: 8 }} />
                  <Text style={{ fontSize: 13, fontWeight: '600', color: colors.brand.slate600 }}>No active field tasks assigned</Text>
                  <Text style={{ fontSize: 11, color: colors.brand.slate400, marginTop: 4, textAlign: 'center' }}>
                    Assign leads from desktop CRM software or mobile Admin desk.
                  </Text>
                </View>
              ) : (
                <ScrollView style={{ maxHeight: 260 }}>
                  {technicianTasks.map((t) => (
                    <TouchableOpacity
                      key={t.leadId}
                      style={styles.dutyTaskCard}
                      onPress={() => {
                        setSelectedTechnician(null);
                        router.push({
                          pathname: '/jobs/[id]',
                          params: { id: t.leadId }
                        });
                      }}
                    >
                      <View style={{ flex: 1, paddingRight: 8 }}>
                        <Text style={styles.dutyTaskCustName} numberOfLines={1}>{t.customerName}</Text>
                        <Text style={styles.dutyTaskAddress} numberOfLines={1}>{t.city || t.address || 'Site Visit'}</Text>
                      </View>
                      <View style={{ alignItems: 'flex-end', gap: 4 }}>
                        <View style={styles.dutyCapacityPill}>
                          <Text style={styles.dutyCapacityText}>{t.capacity || '5 kWp'}</Text>
                        </View>
                        <Text style={styles.dutyStatusText}>{t.status.replace(/_/g, ' ')}</Text>
                      </View>
                    </TouchableOpacity>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Footer CTA: Route to Assignments screen */}
            <TouchableOpacity
              style={styles.dutyRouteBtn}
              onPress={() => {
                const techUid = selectedTechnician?.uid;
                const techName = selectedTechnician?.fullName || selectedTechnician?.name;
                setSelectedTechnician(null);
                router.push({
                  pathname: '/(admin)/(tabs)/assignments',
                  params: { technicianUid: techUid, technicianName: techName, location: activeLocation }
                });
              }}
            >
              <Text style={styles.dutyRouteBtnText}>Open Field Route & Navigation →</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  screenWrapper: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  headerWrapper: {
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
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  contentContainer: {
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 40,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  brandLogoImage: {
    width: 145,
    height: 44,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  circleActionBtn: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    ...shadows.sm,
  },
  notificationDot: {
    position: 'absolute',
    top: 7,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.brand.amber500,
  },
  avatarContainer: {
    width: 38,
    height: 38,
    borderRadius: radius.full,
    backgroundColor: colors.brand.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
    borderWidth: 2,
    borderColor: colors.brand.white,
    ...shadows.sm,
  },
  avatarInitials: {
    color: colors.brand.white,
    fontSize: 13,
    fontWeight: '700',
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: -1,
    right: -1,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.status.emerald,
    borderWidth: 2,
    borderColor: colors.brand.white,
  },
  // 2. Overview Section
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.brand.slate900,
    letterSpacing: -0.3,
  },
  sectionCaption: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  filterPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.white,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    ...shadows.sm,
  },
  filterPillText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate800,
    maxWidth: 110,
  },
  // Hero Split Grid
  heroSplitGrid: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 20,
  },
  featuredCard: {
    flex: 1,
    backgroundColor: colors.brand.navy900,
    borderRadius: radius.xl,
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 140,
    ...shadows.featured,
  },
  featuredCardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  featuredIconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  featuredIconPillText: {
    color: colors.brand.white,
    fontSize: 11,
    fontWeight: '600',
  },
  featuredMetricNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.brand.white,
    letterSpacing: -0.5,
    marginVertical: 4,
  },
  featuredFooterRow: {
    flexDirection: 'column',
    alignItems: 'flex-start',
    gap: 6,
    marginTop: 6,
  },
  featuredBadge: {
    backgroundColor: colors.brand.amber500,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  featuredBadgeText: {
    color: colors.brand.navy950,
    fontSize: 10,
    fontWeight: '700',
  },
  featuredSubtext: {
    color: colors.brand.slate400,
    fontSize: 10,
    fontWeight: '500',
  },
  whiteHeroCard: {
    flex: 1,
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl,
    padding: 16,
    justifyContent: 'space-between',
    minHeight: 140,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    ...shadows.card,
  },
  whiteCardIconPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    backgroundColor: colors.status.emeraldBg,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
  },
  whiteCardIconPillText: {
    color: colors.status.emeraldDark,
    fontSize: 11,
    fontWeight: '600',
  },
  whiteHeroMetricNumber: {
    fontSize: 32,
    fontWeight: '800',
    color: colors.brand.slate900,
    letterSpacing: -0.5,
    marginVertical: 4,
  },
  whiteCardTrendBadge: {
    backgroundColor: colors.status.emeraldBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  whiteCardTrendText: {
    color: colors.status.emeraldDark,
    fontSize: 10,
    fontWeight: '700',
  },
  whiteHeroSubtext: {
    color: colors.brand.slate400,
    fontSize: 10,
    fontWeight: '500',
  },
  // 3. Team Avatars Strip
  teamSection: {
    marginBottom: 20,
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl,
    paddingVertical: 14,
    paddingHorizontal: 14,
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    ...shadows.card,
  },
  teamHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  teamSectionTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  teamCountBadge: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.status.emeraldDark,
    backgroundColor: colors.status.emeraldBg,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  teamScroll: {
    flexDirection: 'row',
  },
  teamMemberItem: {
    alignItems: 'center',
    marginRight: 16,
    width: 60,
  },
  teamAvatarCircle: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.brand.slate50,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    position: 'relative',
    marginBottom: 6,
  },
  teamAvatarInitials: {
    fontSize: 13,
    fontWeight: '700',
  },
  teamOnlineDot: {
    position: 'absolute',
    bottom: 0,
    right: 0,
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.status.emerald,
    borderWidth: 2,
    borderColor: colors.brand.white,
  },
  teamMemberName: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate800,
    textAlign: 'center',
  },
  teamMemberRole: {
    fontSize: 9,
    color: colors.brand.slate400,
    textAlign: 'center',
    marginTop: 1,
  },
  // 4. Quick Actions (4-pack modern buttons)
  quickActionsSection: {
    marginBottom: 20,
  },
  quickActionsTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.slate900,
    marginBottom: 12,
  },
  quickActionsGrid: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 8,
  },
  quickActionItem: {
    flex: 1,
    backgroundColor: colors.brand.white,
    borderRadius: radius.lg,
    paddingVertical: 14,
    paddingHorizontal: 6,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    ...shadows.card,
  },
  quickActionIconCircle: {
    width: 46,
    height: 46,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 8,
  },
  quickActionLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate800,
    textAlign: 'center',
  },
  // 5. Operations Pipeline
  metricsSection: {
    marginBottom: 10,
  },
  metricsHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  metricsSectionTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  liveSyncBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.amber50,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
    borderWidth: 1,
    borderColor: colors.brand.amber100,
  },
  liveSyncText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  gridRow: {
    flexDirection: 'row',
    gap: 10,
  },
  // Modal
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  modalCard: {
    width: '100%',
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl,
    padding: 20,
    ...shadows.floating,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 16,
  },
  modalItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
  },
  modalItemSelected: {
    backgroundColor: colors.brand.amber50,
    paddingHorizontal: 8,
    borderRadius: radius.md,
  },
  modalItemText: {
    fontSize: 14,
    color: colors.brand.slate700,
    fontWeight: '500',
  },
  modalItemTextSelected: {
    color: colors.brand.amber600,
    fontWeight: '700',
  },
  dutyModalContent: {
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl,
    padding: 20,
    width: '92%',
    maxWidth: 420,
    ...shadows.card,
  },
  dutyHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingBottom: 14,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
  },
  dutyTechName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brand.slate900,
  },
  dutyTechRole: {
    fontSize: 11,
    fontWeight: '500',
    color: colors.brand.slate500,
    marginTop: 2,
  },
  dutyCloseBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.brand.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  dutyBody: {
    marginTop: 14,
  },
  dutySectionTitleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  dutySectionTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.slate700,
  },
  dutyBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.amber600,
    backgroundColor: colors.brand.amber50,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  dutyTaskCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: radius.lg,
    padding: 12,
    marginBottom: 8,
  },
  dutyTaskCustName: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  dutyTaskAddress: {
    fontSize: 11,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  dutyCapacityPill: {
    backgroundColor: colors.brand.amber100,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
  },
  dutyCapacityText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brand.amber800,
  },
  dutyStatusText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.brand.slate500,
    textTransform: 'uppercase',
  },
  dutyRouteBtn: {
    backgroundColor: colors.brand.amber500,
    borderRadius: radius.lg,
    paddingVertical: 12,
    alignItems: 'center',
    marginTop: 14,
  },
  dutyRouteBtnText: {
    color: colors.brand.navy950,
    fontSize: 12,
    fontWeight: '800',
  },
});
