import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, FlatList, RefreshControl, TouchableOpacity, Alert } from 'react-native';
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

export default function TechnicianQuotationsTab() {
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
      console.error('Error fetching technician quotations:', err);
    }
  };

  useEffect(() => {
    fetchQuotations();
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
      default:
        return <Badge label="AWAITING APPROVAL" variant="warning" />;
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
                {item.version && item.version > 1 && (
                  <View style={styles.versionTag}>
                    <Text style={styles.versionTagText}>v{item.version}</Text>
                  </View>
                )}
              </View>
              {getStatusBadge(item.status)}
            </View>

            <Text style={styles.customerName}>{item.customerName}</Text>
            <Text style={styles.capacityText}>Proposed: {item.proposedCapacityKw || 5} kWp System</Text>

            <View style={styles.priceRow}>
              <Text style={styles.priceLabel}>Contract Value:</Text>
              <Text style={styles.priceValue}>₹{item.grandTotal.toLocaleString()}</Text>
            </View>

            {/* Approval or Rejection Remarks Display */}
            {item.status === 'CHANGES_REQUESTED' && item.approvalRemarks ? (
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

            {/* Quick Action Strip */}
            <View style={styles.cardActionsRow}>
              <Button
                title="View Proposal"
                icon={<FileText size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
                variant="outline"
                size="sm"
                onPress={() => router.push(`/quotations/${item.id}` as any)}
                style={styles.actionBtnItem}
              />

              {item.status === 'CHANGES_REQUESTED' && profile?.role !== 'TECHNICAL' && (
                <Button
                  title={`Revise (Create v${(item.version || 1) + 1})`}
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
            progressBackgroundColor={colors.brand.white}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          <View style={styles.emptyContainer}>
            <FileText size={40} color={colors.brand.slate400} style={{ marginBottom: 12 }} />
            <Text style={styles.emptyTitle}>No quotations prepared</Text>
            <Text style={styles.emptySubtitle}>Quotations prepared after completing site surveys will appear here.</Text>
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
  listContent: {
    paddingBottom: 24,
  },
  topRow: {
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
  quoteNumber: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  versionTag: {
    backgroundColor: '#d97706',
    borderRadius: 4,
    paddingHorizontal: 5,
    paddingVertical: 1,
  },
  versionTagText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  capacityText: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
    marginBottom: 10,
  },
  priceRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
  },
  priceLabel: {
    fontSize: 13,
    color: colors.brand.slate600,
  },
  priceValue: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  rejectionBox: {
    backgroundColor: colors.status.roseBg,
    borderRadius: 6,
    padding: 10,
    marginTop: 10,
    borderLeftWidth: 3,
    borderLeftColor: colors.status.rose,
  },
  rejectionTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.status.rose,
    marginBottom: 2,
  },
  rejectionText: {
    fontSize: 12,
    color: colors.brand.slate800,
    lineHeight: 16,
  },
  approvedBox: {
    backgroundColor: colors.status.emeraldBg,
    borderRadius: 6,
    padding: 8,
    marginTop: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  approvedText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.status.emerald,
  },
  cardActionsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
  },
  actionBtnItem: {
    flex: 1,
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
