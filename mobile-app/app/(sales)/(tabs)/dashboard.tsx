import React, { useEffect, useMemo, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  RefreshControl,
  TouchableOpacity,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { ArrowRight, MapPin, Navigation, RefreshCw, Sparkles } from 'lucide-react-native';
import { assignmentService } from '../../../src/services/assignmentService';
import { approvalService } from '../../../src/services/approvalService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { useOfflineSyncStore } from '../../../src/stores/useOfflineSyncStore';
import { Lead, Quotation } from '../../../src/types';
import { KPIStatCard } from '../../../src/components/dashboard/KPIStatCard';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { NotificationBellButton } from '../../../src/components/common/NotificationBellButton';
import { colors, radius, shadows } from '../../../src/config/theme';

type DashboardBucket =
  | 'ALL_ASSIGNED'
  | 'PENDING_SO'
  | 'COMPLETED_SO'
  | 'QUOTE_DRAFTS'
  | 'PENDING_APPROVAL'
  | 'APPROVED_QUOTES'
  | 'CHANGES_REQUESTED';

export default function SalesDashboardScreen() {
  const insets = useSafeAreaInsets();
  const { user, profile, getOrganizationId } = useAuthStore();
  const { queuedCount, refreshQueue } = useOfflineSyncStore();

  const [leads, setLeads] = useState<Lead[]>([]);
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [activeBucket, setActiveBucket] = useState<DashboardBucket>('ALL_ASSIGNED');
  const [refreshing, setRefreshing] = useState(false);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  const loadSnapshot = async () => {
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();
    try {
      const [assignedLeads, myQuotes] = await Promise.all([
        assignmentService.getSalesAssignments({
          organizationId: orgId,
          salesUid: user.uid,
          email: profile?.email || user.email || '',
          isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
        }),
        approvalService.getTechnicianQuotations(user.uid, orgId),
      ]);
      setLeads(assignedLeads);
      setQuotations(myQuotes);
      await refreshQueue();
    } catch (err) {
      console.error('Error loading sales dashboard:', err);
    }
  };

  useEffect(() => {
    loadSnapshot();
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();

    const unsubLeads = assignmentService.subscribeToSalesAssignments(
      {
        organizationId: orgId,
        salesUid: user.uid,
        email: profile?.email || user.email || '',
        isAdmin: profile?.role === 'ADMIN' || profile?.role === 'MANAGER',
      },
      (liveLeads) => setLeads(liveLeads)
    );

    const unsubQuotes = approvalService.subscribeToTechnicianQuotations(
      user.uid,
      orgId,
      (liveQuotes) => setQuotations(liveQuotes)
    );

    return () => {
      unsubLeads();
      unsubQuotes();
    };
  }, [user?.uid, profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await assignmentService.syncPendingOfflineActions();
    await loadSnapshot();
    setRefreshing(false);
  };

  const buckets = useMemo(() => {
    const pendingSo = leads.filter(
      (l) => !l.salesOrderFormStatus || l.salesOrderFormStatus === 'NOT_STARTED' || l.salesOrderFormStatus === 'DRAFT' || l.salesOrderFormStatus === 'NEEDS_CORRECTION'
    );
    const completedSo = leads.filter(
      (l) => l.salesOrderFormStatus === 'COMPLETED' || l.salesOrderFormStatus === 'SUBMITTED'
    );
    const quoteDrafts = quotations.filter((q) => q.status === 'DRAFT');
    const pendingApproval = quotations.filter((q) => q.status === 'PENDING_ADMIN_APPROVAL');
    const approvedQuotes = quotations.filter(
      (q) => q.status === 'APPROVED' || q.adminApprovalStatus === 'APPROVED' || q.status === 'ACCEPTED'
    );
    const changesRequested = quotations.filter(
      (q) => q.status === 'CHANGES_REQUESTED' || q.status === 'REJECTED'
    );
    return {
      assignedCount: leads.length,
      pendingSo,
      completedSo,
      quoteDrafts,
      pendingApproval,
      approvedQuotes,
      changesRequested,
    };
  }, [leads, quotations]);

  const displayedLeads = useMemo(() => {
    if (activeBucket === 'PENDING_SO') return buckets.pendingSo;
    if (activeBucket === 'COMPLETED_SO') return buckets.completedSo;
    return leads;
  }, [activeBucket, buckets, leads]);

  const displayedQuotes = useMemo(() => {
    if (activeBucket === 'QUOTE_DRAFTS') return buckets.quoteDrafts;
    if (activeBucket === 'PENDING_APPROVAL') return buckets.pendingApproval;
    if (activeBucket === 'APPROVED_QUOTES') return buckets.approvedQuotes;
    if (activeBucket === 'CHANGES_REQUESTED') return buckets.changesRequested;
    return [];
  }, [activeBucket, buckets]);

  const showingQuotes =
    activeBucket === 'QUOTE_DRAFTS' ||
    activeBucket === 'PENDING_APPROVAL' ||
    activeBucket === 'APPROVED_QUOTES' ||
    activeBucket === 'CHANGES_REQUESTED';

  return (
    <View style={styles.container}>
      <View style={[styles.headerWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.headerBar}>
          <View style={{ flex: 1 }}>
            <Text style={styles.brandTag}>VIDEEP SOLAR • SALES CRM</Text>
            <Text style={styles.headerTitle}>Hello, {profile?.name || 'Sales Executive'}</Text>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
            <NotificationBellButton />
            <TouchableOpacity onPress={onRefresh} style={styles.syncPill}>
              <RefreshCw size={13} color={colors.brand.amber600} style={{ marginRight: 5 }} />
              <Text style={styles.syncPillText}>
                {queuedCount > 0 ? `${queuedCount} Queued` : 'Live Sync'}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={colors.brand.amber500} />
        }
      >
        {/* 7 Mobile Sales Dashboard Buckets */}
        <Text style={styles.sectionTitle}>Pipeline & Action Buckets</Text>
        <View style={styles.kpiGrid}>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Assigned Leads"
              value={buckets.assignedCount}
              subtitle="Live CRM sync"
              variant="blue"
              onPress={() => setActiveBucket('ALL_ASSIGNED')}
            />
          </View>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Pending SO Forms"
              value={buckets.pendingSo.length}
              subtitle="Phase 2 + GPS"
              variant="amber"
              onPress={() => setActiveBucket('PENDING_SO')}
            />
          </View>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Completed SO Forms"
              value={buckets.completedSo.length}
              subtitle="Ready for quote"
              variant="emerald"
              onPress={() => setActiveBucket('COMPLETED_SO')}
            />
          </View>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Quotation Drafts"
              value={buckets.quoteDrafts.length}
              subtitle="Saved drafts"
              variant="neutral"
              onPress={() => setActiveBucket('QUOTE_DRAFTS')}
            />
          </View>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Pending Admin Approval"
              value={buckets.pendingApproval.length}
              subtitle="Awaiting review"
              variant="indigo"
              onPress={() => setActiveBucket('PENDING_APPROVAL')}
            />
          </View>
          <View style={styles.kpiCell}>
            <KPIStatCard
              title="Approved Quotations"
              value={buckets.approvedQuotes.length}
              subtitle="Ready for survey"
              variant="emerald"
              onPress={() => setActiveBucket('APPROVED_QUOTES')}
            />
          </View>
          <View style={styles.kpiCellFull}>
            <KPIStatCard
              title="Changes Requested"
              value={buckets.changesRequested.length}
              subtitle="Admin feedback — tap to revise"
              variant="rose"
              onPress={() => setActiveBucket('CHANGES_REQUESTED')}
            />
          </View>
        </View>

        <View style={styles.listHeader}>
          <Text style={styles.sectionTitle}>
            {activeBucket.replace(/_/g, ' ')} ({showingQuotes ? displayedQuotes.length : displayedLeads.length})
          </Text>
        </View>

        {showingQuotes ? (
          displayedQuotes.length === 0 ? (
            <Card>
              <Text style={styles.emptyText}>No quotations in this bucket.</Text>
            </Card>
          ) : (
            displayedQuotes.map((q) => (
              <Card key={q.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.itemTitle}>
                    {q.quotationNumber} {q.version && q.version > 1 ? `(v${q.version})` : ''}
                  </Text>
                  <Badge
                    label={q.status}
                    variant={
                      q.status === 'APPROVED'
                        ? 'success'
                        : q.status === 'CHANGES_REQUESTED' || q.status === 'REJECTED'
                        ? 'danger'
                        : 'warning'
                    }
                  />
                </View>
                <Text style={styles.itemSub}>{q.customerName} • {q.plantSize}</Text>
                <Text style={styles.itemAmount}>₹{Number(q.grandTotal || 0).toLocaleString('en-IN')}</Text>
                {q.approvalRemarks ? (
                  <Text style={styles.remarksText}>Admin Note: "{q.approvalRemarks}"</Text>
                ) : null}
                <View style={styles.cardFooterBtns}>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() => router.push(`/quotations/${q.id}` as any)}
                  >
                    <Text style={styles.outlineBtnText}>View Proposal</Text>
                  </TouchableOpacity>
                  {(q.status === 'CHANGES_REQUESTED' || q.status === 'DRAFT') && (
                    <TouchableOpacity
                      style={styles.primaryBtn}
                      onPress={() => router.push(`/jobs/${q.leadId}/prepare-quote?quoteId=${q.id}` as any)}
                    >
                      <Text style={styles.primaryBtnText}>
                        {q.status === 'DRAFT' ? 'Submit Quote' : 'Revise Quote'}
                      </Text>
                    </TouchableOpacity>
                  )}
                </View>
              </Card>
            ))
          )
        ) : displayedLeads.length === 0 ? (
          <Card>
            <Text style={styles.emptyText}>No assigned leads in this view yet.</Text>
          </Card>
        ) : (
          displayedLeads.map((lead) => {
            const hasSalesGps = Boolean(lead.salesLocation || lead.salesPersonGps);
            const hasSiteGps = Boolean(lead.siteLocation || lead.surveyDetails?.siteLatitude);
            return (
              <Card key={lead.id}>
                <View style={styles.rowBetween}>
                  <Text style={styles.leadNum}>{lead.leadNumber || lead.id}</Text>
                  <Badge
                    label={lead.salesOrderFormStatus || 'NOT_STARTED'}
                    variant={lead.salesOrderFormStatus === 'COMPLETED' ? 'success' : 'warning'}
                  />
                </View>
                <Text style={styles.itemTitle}>{lead.contactPerson || lead.name}</Text>
                <Text style={styles.itemSub}>
                  {lead.systemType || 'On-Grid'} • {lead.city}, {lead.state} • {lead.discomDetails?.discomName || 'DISCOM'}
                </Text>

                <View style={styles.gpsMetaRow}>
                  <View style={styles.gpsChip}>
                    <Navigation size={11} color={hasSalesGps ? colors.status.emerald : colors.brand.slate400} style={{ marginRight: 4 }} />
                    <Text style={styles.gpsChipText}>
                      Sales GPS: {hasSalesGps ? 'Captured' : 'Pending'}
                    </Text>
                  </View>
                  <View style={styles.gpsChip}>
                    <MapPin size={11} color={hasSiteGps ? '#9333EA' : colors.brand.slate400} style={{ marginRight: 4 }} />
                    <Text style={styles.gpsChipText}>
                      Survey GPS: {hasSiteGps ? 'Verified' : 'Pending'}
                    </Text>
                  </View>
                </View>

                <View style={styles.cardFooterBtns}>
                  <TouchableOpacity
                    style={styles.outlineBtn}
                    onPress={() => router.push({ pathname: '/jobs/[id]', params: { id: lead.id } })}
                  >
                    <Text style={styles.outlineBtnText}>Open Lead</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.primaryBtn}
                    onPress={() =>
                      router.push({ pathname: '/jobs/[id]/sales-order-form', params: { id: lead.id } })
                    }
                  >
                    <Text style={styles.primaryBtnText}>Phase 2 SO & GPS</Text>
                    <ArrowRight size={13} color="#fff" style={{ marginLeft: 4 }} />
                  </TouchableOpacity>
                </View>
              </Card>
            );
          })
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.brand.slate50 },
  headerWrapper: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    ...shadows.sm,
  },
  headerBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  brandTag: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brand.amber600,
    letterSpacing: 0.8,
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brand.navy900,
    marginTop: 2,
  },
  syncPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 99,
  },
  syncPillText: { fontSize: 11, fontWeight: '700', color: colors.brand.navy900 },
  scroll: { flex: 1 },
  scrollContent: { padding: 14, paddingBottom: 40 },
  sectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brand.navy900,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
    marginBottom: 10,
  },
  kpiGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 16 },
  kpiCell: { width: '48%' },
  kpiCellFull: { width: '100%' },
  listHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  emptyText: { fontSize: 13, color: colors.brand.slate500, textAlign: 'center', paddingVertical: 14 },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 },
  leadNum: { fontSize: 11, fontWeight: '700', color: colors.brand.amber600 },
  itemTitle: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  itemSub: { fontSize: 12, color: colors.brand.slate600, marginTop: 2 },
  itemAmount: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900, marginTop: 6 },
  remarksText: { fontSize: 12, color: colors.status.roseDark, marginTop: 6, fontStyle: 'italic' },
  gpsMetaRow: { flexDirection: 'row', gap: 8, marginTop: 8 },
  gpsChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.slate100,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  gpsChipText: { fontSize: 10, fontWeight: '700', color: colors.brand.navy900 },
  cardFooterBtns: { flexDirection: 'row', gap: 8, marginTop: 12 },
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
    flex: 1.3,
    backgroundColor: colors.brand.amber600,
    borderRadius: radius.md,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  primaryBtnText: { fontSize: 12, fontWeight: '700', color: '#fff' },
});
