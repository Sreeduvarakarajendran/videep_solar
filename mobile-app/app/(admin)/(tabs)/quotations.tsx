import React, { useEffect, useState, useMemo } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  FlatList, 
  RefreshControl, 
  Alert, 
  Modal,
  TouchableOpacity,
  ScrollView 
} from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { FileText, XCircle, CheckCircle, CheckCircle2, Share2, MapPin } from 'lucide-react-native';
import { approvalService } from '../../../src/services/approvalService';
import { quotationPdfService } from '../../../src/services/quotationPdfService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { Quotation } from '../../../src/types';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { Badge } from '../../../src/components/common/Badge';
import { TextInput } from '../../../src/components/common/TextInput';
import { colors, radius } from '../../../src/config/theme';
import { sanitizeLeadNumber, sanitizeText } from '../../../src/utils/sanitizer';

export default function AdminQuotationsDeskScreen() {
  const params = useLocalSearchParams<{ filter?: string; location?: string }>();
  const { user, profile, activeLocation, setActiveLocation, getOrganizationId } = useAuthStore();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<string>(params.filter || 'pending');
  const [selectedQuote, setSelectedQuote] = useState<Quotation | null>(null);
  const [rejectRemarks, setRejectRemarks] = useState('');
  const [isRejectModalVisible, setIsRejectModalVisible] = useState(false);
  const [approvingQuoteId, setApprovingQuoteId] = useState<string | null>(null);
  const [sharingQuoteId, setSharingQuoteId] = useState<string | null>(null);
  const [rejectLoading, setRejectLoading] = useState(false);

  useEffect(() => {
    if (params.filter) {
      setStatusFilter(params.filter);
    }
    if (params.location && params.location !== activeLocation) {
      setActiveLocation(params.location);
    }
  }, [params.filter, params.location]);

  const fetchQuotations = async () => {
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const list = await approvalService.getAdminQuotations({
        organizationId: orgId,
        statusFilter: 'all', // Fetch all and filter client-side for immediate tab switching
        locationFilter: activeLocation,
      });
      setQuotations(list);
    } catch (err) {
      console.error('Error fetching admin quotations:', err);
    }
  };

  useEffect(() => {
    fetchQuotations();
  }, [profile?.organizationId, activeLocation]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchQuotations();
    setRefreshing(false);
  };

  const pendingCount = useMemo(() => quotations.filter(q => q.status === 'PENDING_ADMIN_APPROVAL').length, [quotations]);
  const approvedCount = useMemo(() => quotations.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED').length, [quotations]);
  const revisionCount = useMemo(() => quotations.filter(q => q.status === 'CHANGES_REQUESTED' || q.status === 'REJECTED').length, [quotations]);

  const displayedQuotations = useMemo(() => {
    if (statusFilter === 'pending') {
      return quotations.filter(q => q.status === 'PENDING_ADMIN_APPROVAL');
    }
    if (statusFilter === 'approved') {
      return quotations.filter(q => q.status === 'APPROVED' || q.status === 'ACCEPTED');
    }
    if (statusFilter === 'changes_requested' || statusFilter === 'revision') {
      return quotations.filter(q => q.status === 'CHANGES_REQUESTED' || q.status === 'REJECTED');
    }
    return quotations;
  }, [quotations, statusFilter]);

  const handleApprove = async (quote: Quotation) => {
    Alert.alert(
      'Approve Solar Quotation',
      `Are you sure you want to approve quotation ${quote.quotationNumber} for ₹${quote.grandTotal.toLocaleString()}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve Proposal',
          style: 'default',
          onPress: async () => {
            setApprovingQuoteId(quote.id);
            // Optimistic update for instant response
            setQuotations(prev => prev.map(q => q.id === quote.id ? { ...q, status: 'APPROVED', adminApprovalStatus: 'APPROVED' } : q));
            try {
              const orgId = profile?.organizationId || getOrganizationId();
              await approvalService.approveQuotation(quote.id, {
                uid: user?.uid || 'admin',
                name: profile?.name || 'Administrator',
                role: profile?.role || 'ADMIN',
              }, orgId);
              await fetchQuotations();

              Alert.alert(
                'Proposal Approved! 🎉',
                `Quotation ${quote.quotationNumber} approved successfully. Share official 5-Page PDF to customer via WhatsApp?`,
                [
                  { text: 'Later', style: 'cancel' },
                  {
                    text: 'Share PDF on WhatsApp',
                    style: 'default',
                    onPress: async () => {
                      try {
                        const res = await quotationPdfService.generateFivePageQuotationPdf(quote);
                        await quotationPdfService.shareQuotationPdf(res.localUri, { ...quote, status: 'APPROVED' });
                      } catch (shareErr: any) {
                        Alert.alert('Sharing Notice', shareErr.message || 'Could not launch WhatsApp share.');
                      }
                    },
                  },
                ]
              );
            } catch (err: any) {
              Alert.alert('Approval Error', err.message || 'Failed to approve quotation.');
            } finally {
              setApprovingQuoteId(null);
            }
          },
        },
      ]
    );
  };

  const handleShareApprovedPdf = async (quote: Quotation) => {
    setSharingQuoteId(quote.id);
    try {
      const res = await quotationPdfService.generateFivePageQuotationPdf(quote);
      await quotationPdfService.shareQuotationPdf(res.localUri, quote);
    } catch (shareErr: any) {
      Alert.alert('Sharing Notice', shareErr.message || 'Could not share PDF to WhatsApp.');
    } finally {
      setSharingQuoteId(null);
    }
  };

  const handleRejectPrompt = (quote: Quotation) => {
    setSelectedQuote(quote);
    setRejectRemarks('');
    setIsRejectModalVisible(true);
  };

  const submitRejection = async () => {
    if (!rejectRemarks.trim()) {
      Alert.alert('Remarks Mandatory', 'Please provide feedback/reasons for the technician.');
      return;
    }

    if (!selectedQuote) return;

    setRejectLoading(true);
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      await approvalService.rejectQuotation(selectedQuote.id, rejectRemarks.trim(), {
        uid: user?.uid || 'admin',
        name: profile?.name || 'Administrator',
        role: profile?.role || 'ADMIN',
      }, orgId);
      setIsRejectModalVisible(false);
      Alert.alert('Changes Requested', `Quotation ${selectedQuote.quotationNumber} sent back to technician.`);
      await fetchQuotations();
    } catch (err: any) {
      Alert.alert('Rejection Error', err.message || 'Failed to request changes.');
    } finally {
      setRejectLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      {/* Status Filter Tabs */}
      <View style={styles.statusTabsWrapper}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.statusTabsRow}>
          {[
            { id: 'pending', label: `Pending (${pendingCount})` },
            { id: 'approved', label: `Approved (${approvedCount})` },
            { id: 'changes_requested', label: `Changes (${revisionCount})` },
            { id: 'all', label: `All (${quotations.length})` },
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
            {statusFilter === 'pending' ? 'Quotations Awaiting Sign-off'
              : statusFilter === 'approved' ? 'Approved Proposals'
              : statusFilter === 'changes_requested' ? 'Changes Requested'
              : 'All Quotations'}
          </Text>
          {activeLocation && activeLocation !== 'All Locations' && (
            <View style={styles.locationPill}>
              <MapPin size={11} color={colors.brand.amber700} />
              <Text style={styles.locationPillText}>{activeLocation}</Text>
            </View>
          )}
        </View>
        <Badge 
          label={`${displayedQuotations.length} ITEMS`} 
          variant={statusFilter === 'pending' && displayedQuotations.length > 0 ? 'warning' : 'success'} 
        />
      </View>

      <FlatList
        data={displayedQuotations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.quoteTopRow}>
              <View style={styles.quoteRefGroup}>
                <Text style={styles.quoteNumber}>{item.quotationNumber}</Text>
                {item.version && item.version > 1 && (
                  <View style={styles.versionTag}>
                    <Text style={styles.versionTagText}>v{item.version}</Text>
                  </View>
                )}
              </View>
              <Text style={styles.quoteTotal}>₹{item.grandTotal.toLocaleString()}</Text>
            </View>

            <Text style={styles.customerName}>{sanitizeText(item.customerName)}</Text>
            <Text style={styles.leadReference}>Lead: {sanitizeLeadNumber(item.leadNumber || item.leadId)}</Text>
            <Text style={styles.capacityText}>Proposed: <Text style={styles.boldText}>{item.proposedCapacityKw || 5} kWp System</Text></Text>

            <View style={styles.financialStrip}>
              <Text style={styles.financialText}>Taxable: ₹{item.taxableAmount.toLocaleString()}</Text>
              <Text style={styles.financialText}>GST (13.8%): ₹{item.totalTax.toLocaleString()}</Text>
              <Text style={styles.subsidyText}>Subsidy: -₹{(item.subsidyAmountEstimated || 78000).toLocaleString()}</Text>
            </View>

            {item.status === 'CHANGES_REQUESTED' && item.approvalRemarks ? (
              <View style={styles.rejectionBox}>
                <Text style={styles.rejectionTitle}>Feedback Sent to Technician:</Text>
                <Text style={styles.rejectionText}>{item.approvalRemarks}</Text>
              </View>
            ) : item.status === 'APPROVED' ? (
              <View style={styles.approvedBox}>
                <CheckCircle size={14} color={colors.status.emerald} style={{ marginRight: 6 }} />
                <Text style={styles.approvedText}>
                  Approved by {item.approvedByName || 'Admin'} on {item.approvedAt?.split('T')[0] || 'recently'}
                </Text>
              </View>
            ) : null}

            <Button
              title="View Proposal"
              icon={<FileText size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
              variant="outline"
              size="sm"
              onPress={() => router.push(`/quotations/${item.id}` as any)}
              style={styles.viewProposalBtn}
            />

            {item.status === 'PENDING_ADMIN_APPROVAL' && (
              <View style={styles.actionsRow}>
                <Button
                  title="Reject / Changes"
                  icon={<XCircle size={15} color={colors.status.rose} style={{ marginRight: 6 }} />}
                  variant="outline"
                  size="sm"
                  onPress={() => handleRejectPrompt(item)}
                  style={styles.rejectBtn}
                />
                <Button
                  title={approvingQuoteId === item.id ? "Approving..." : "Approve Quote"}
                  icon={approvingQuoteId !== item.id ? <CheckCircle size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} /> : undefined}
                  variant="primary"
                  size="sm"
                  onPress={() => handleApprove(item)}
                  loading={approvingQuoteId === item.id}
                  style={styles.approveBtn}
                />
              </View>
            )}

            {(item.status === 'APPROVED' || item.status === 'ACCEPTED') && (
              <View style={styles.actionsRow}>
                <Button
                  title={sharingQuoteId === item.id ? "Generating PDF..." : "Share Proposal on WhatsApp"}
                  icon={sharingQuoteId !== item.id ? <Share2 size={15} color="#ffffff" style={{ marginRight: 6 }} /> : undefined}
                  variant="primary"
                  size="sm"
                  onPress={() => handleShareApprovedPdf(item)}
                  loading={sharingQuoteId === item.id}
                  style={[styles.approveBtn, { backgroundColor: '#059669', flex: 1 }]}
                />
              </View>
            )}
          </Card>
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
            <CheckCircle2 size={44} color={colors.status.emerald} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>
              {statusFilter === 'pending' ? 'All caught up!' : 'No quotations found'}
            </Text>
            <Text style={styles.emptySubtitle}>
              {statusFilter === 'pending'
                ? 'No solar quotations are currently awaiting admin approval.'
                : `No ${statusFilter.replace('_', ' ')} proposals in ${activeLocation || 'the selected location'}.`}
            </Text>
          </View>
        }
      />

      {/* Reject / Request Changes Modal */}
      <Modal
        visible={isRejectModalVisible}
        transparent
        animationType="fade"
        onRequestClose={() => setIsRejectModalVisible(false)}
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Request Changes / Reject</Text>
            <Text style={styles.modalSubtitle}>
              Provide feedback for the field engineer to correct this quotation.
            </Text>

            <TextInput
              label="Rejection Reason / Required Modifications"
              placeholder="e.g. Structure height needs adjustment to 2.5m elevation..."
              value={rejectRemarks}
              onChangeText={setRejectRemarks}
              multiline
              numberOfLines={3}
              required
            />

            <View style={styles.modalActions}>
              <Button
                title="Cancel"
                variant="outline"
                size="md"
                onPress={() => setIsRejectModalVisible(false)}
                style={{ flex: 1 }}
              />
              <Button
                title="Submit Feedback"
                variant="destructive"
                size="md"
                onPress={submitRejection}
                loading={rejectLoading}
                style={{ flex: 1.4 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
    padding: 16,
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
    fontSize: 16,
    fontWeight: '700',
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
  quoteTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  quoteRefGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  versionTag: {
    backgroundColor: '#d97706',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  versionTagText: {
    color: '#ffffff',
    fontSize: 10,
    fontWeight: '800',
  },
  quoteNumber: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  quoteTotal: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '600',
    color: colors.brand.slate900,
    marginBottom: 2,
  },
  leadReference: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginBottom: 4,
  },
  capacityText: {
    fontSize: 13,
    color: colors.brand.slate700,
    marginBottom: 10,
  },
  boldText: {
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  financialStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.brand.slate100,
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
  },
  financialText: {
    fontSize: 11,
    color: colors.brand.slate600,
  },
  subsidyText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.status.emeraldDark,
  },
  viewProposalBtn: {
    marginBottom: 10,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  rejectBtn: {
    flex: 1,
    borderColor: colors.status.rose,
  },
  approveBtn: {
    flex: 1.5,
    backgroundColor: colors.brand.amber500,
  },
  rejectionBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fecaca',
    borderRadius: radius.md,
    padding: 8,
    marginBottom: 10,
  },
  rejectionTitle: {
    fontSize: 11.5,
    fontWeight: '700',
    color: '#b91c1c',
    marginBottom: 2,
  },
  rejectionText: {
    fontSize: 12,
    color: '#7f1d1d',
  },
  approvedBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    borderRadius: radius.md,
    padding: 8,
    marginBottom: 10,
  },
  approvedText: {
    fontSize: 12,
    fontWeight: '600',
    color: '#065f46',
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    padding: 20,
  },
  modalContent: {
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl,
    padding: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 4,
  },
  modalSubtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    marginBottom: 16,
  },
  modalActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 16,
  },
});
