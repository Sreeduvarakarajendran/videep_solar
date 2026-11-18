import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, Alert } from 'react-native';
import { router } from 'expo-router';
import { CheckCircle, FileText, Edit3, Share2 } from 'lucide-react-native';
import { approvalService } from '../../../src/services/approvalService';
import { quotationPdfService } from '../../../src/services/quotationPdfService';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { Quotation } from '../../../src/types';
import { Card } from '../../../src/components/common/Card';
import { Badge } from '../../../src/components/common/Badge';
import { Button } from '../../../src/components/common/Button';
import { colors } from '../../../src/config/theme';

export default function SalesQuotationsTab() {
  const { user, profile, getOrganizationId } = useAuthStore();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const fetchQuotations = async () => {
    if (!user?.uid) return;
    try {
      const orgId = profile?.organizationId || getOrganizationId();
      const list = await approvalService.getTechnicianQuotations(user.uid, orgId);
      setQuotations(list);
    } catch (err) {
      console.error('Error fetching sales quotations:', err);
    }
  };

  useEffect(() => {
    fetchQuotations();
    if (!user?.uid) return;
    const orgId = profile?.organizationId || getOrganizationId();
    const unsub = approvalService.subscribeToTechnicianQuotations(user.uid, orgId, (live) => {
      setQuotations(live);
    });
    return () => unsub();
  }, [user?.uid, profile?.organizationId]);

  const onRefresh = async () => {
    setRefreshing(true);
    await fetchQuotations();
    setRefreshing(false);
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'APPROVED':
      case 'ACCEPTED':
        return <Badge label="APPROVED BY ADMIN" variant="success" />;
      case 'CHANGES_REQUESTED':
      case 'REJECTED':
        return <Badge label="CHANGES REQUESTED" variant="danger" />;
      case 'DRAFT':
        return <Badge label="DRAFT" variant="neutral" />;
      default:
        return <Badge label="AWAITING ADMIN APPROVAL" variant="warning" />;
    }
  };

  const handleShareQuote = async (item: Quotation) => {
    try {
      const res = await quotationPdfService.generateFivePageQuotationPdf(item);
      await quotationPdfService.shareQuotationPdf(res.localUri, item);
    } catch (err: any) {
      Alert.alert('Sharing Notice', err.message || 'Failed to share quotation.');
    }
  };

  return (
    <View style={styles.container}>
      <FlatList
        data={quotations}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <Card>
            <View style={styles.topRow}>
              <View style={styles.quoteRefGroup}>
                <Text style={styles.quoteNumber}>{item.quotationNumber}</Text>
                {item.version && item.version > 1 ? (
                  <View style={styles.versionTag}>
                    <Text style={styles.versionTagText}>v{item.version}</Text>
                  </View>
                ) : null}
              </View>
              {getStatusBadge(item.status)}
            </View>

            <Text style={styles.customerName}>{item.customerName}</Text>
            <Text style={styles.capacityText}>Proposed: {item.proposedCapacityKw || 5} kWp System</Text>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Contract Value:</Text>
              <Text style={styles.priceValue}>₹{Number(item.grandTotal || 0).toLocaleString()}</Text>
            </View>

            {(item.status === 'CHANGES_REQUESTED' || item.status === 'REJECTED') && item.approvalRemarks ? (
              <View style={styles.rejectionBox}>
                <Text style={styles.rejectionTitle}>Admin Feedback / Required Changes:</Text>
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

            <View style={styles.cardActionsRow}>
              <Button
                title="View Proposal"
                icon={<FileText size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
                variant="outline"
                size="sm"
                onPress={() => router.push(`/quotations/${item.id}` as any)}
                style={styles.actionBtnItem}
              />

              {(item.status === 'CHANGES_REQUESTED' || item.status === 'DRAFT') && (
                <Button
                  title={item.status === 'DRAFT' ? 'Complete & Submit' : `Revise (v${(item.version || 1) + 1})`}
                  icon={<Edit3 size={15} color="#ffffff" style={{ marginRight: 6 }} />}
                  variant="primary"
                  size="sm"
                  onPress={() => router.push(`/jobs/${item.leadId}/prepare-quote?quoteId=${item.id}` as any)}
                  style={styles.actionBtnItem}
                />
              )}

              {item.status === 'APPROVED' && (
                <Button
                  title="Share Proposal"
                  icon={<Share2 size={15} color="#ffffff" style={{ marginRight: 6 }} />}
                  variant="primary"
                  size="sm"
                  onPress={() => handleShareQuote(item)}
                  style={[styles.actionBtnItem, { backgroundColor: '#059669' }]}
                />
              )}
            </View>
          </Card>
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            colors={[colors.brand.amber500]}
            tintColor={colors.brand.amber500}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FileText size={40} color={colors.brand.slate400} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No quotations prepared yet</Text>
            <Text style={styles.emptySubtitle}>
              Complete a lead's Phase 2 Sales Order Form, then prepare your CPQ quotation for Admin approval.
            </Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.brand.slate50 },
  listContent: { padding: 14, paddingBottom: 40 },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  quoteRefGroup: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  quoteNumber: { fontSize: 13, fontWeight: '800', color: colors.brand.navy900 },
  versionTag: { backgroundColor: '#FEF3C7', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4 },
  versionTagText: { fontSize: 10, fontWeight: '800', color: colors.brand.amber600 },
  customerName: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  capacityText: { fontSize: 12, color: colors.brand.slate600, marginTop: 2 },
  priceRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 10 },
  priceLabel: { fontSize: 12, color: colors.brand.slate500 },
  priceValue: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  rejectionBox: { backgroundColor: '#FFF1F2', borderRadius: 8, padding: 10, marginTop: 10 },
  rejectionTitle: { fontSize: 11, fontWeight: '800', color: colors.status.roseDark },
  rejectionText: { fontSize: 12, color: colors.brand.navy900, marginTop: 2 },
  approvedBox: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#ECFDF5', borderRadius: 8, padding: 8, marginTop: 10 },
  approvedText: { fontSize: 11, fontWeight: '700', color: '#065F46', flex: 1 },
  cardActionsRow: { flexDirection: 'row', gap: 8, marginTop: 12 },
  actionBtnItem: { flex: 1 },
  emptyContainer: { alignItems: 'center', padding: 32 },
  emptyTitle: { fontSize: 15, fontWeight: '800', color: colors.brand.navy900 },
  emptySubtitle: { fontSize: 12, color: colors.brand.slate500, textAlign: 'center', marginTop: 6 },
});
