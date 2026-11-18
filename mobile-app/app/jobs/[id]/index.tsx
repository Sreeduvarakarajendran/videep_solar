import React, { useEffect, useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ActivityIndicator, 
  TouchableOpacity,
  Alert,
  Platform,
  StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, collection, query, where, onSnapshot, Unsubscribe } from 'firebase/firestore';
import { db } from '../../../src/config/firebase';
import { Lead, Quotation } from '../../../src/types';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { assignmentService, TechnicalMemberOption } from '../../../src/services/assignmentService';
import { approvalService } from '../../../src/services/approvalService';
import { quotationService } from '../../../src/services/quotationService';
import { CustomerDetailsView } from '../../../src/components/assignments/CustomerDetailsView';
import { colors } from '../../../src/config/theme';

export default function JobDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user, profile, getOrganizationId } = useAuthStore();
  const [lead, setLead] = useState<Lead | null>(null);
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [technicalMembers, setTechnicalMembers] = useState<TechnicalMemberOption[]>([]);
  const [loading, setLoading] = useState(true);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  useEffect(() => {
    if (!id) return;
    let quoteUnsub: Unsubscribe | null = null;

    const leadUnsub = onSnapshot(
      doc(db, 'leads', id),
      (snap) => {
        if (snap.exists()) {
          const leadData = { id: snap.id, ...snap.data() } as Lead;
          setLead(leadData);

          if (quoteUnsub) {
            quoteUnsub();
            quoteUnsub = null;
          }

          if (leadData.quotationId) {
            quoteUnsub = onSnapshot(doc(db, 'quotations', leadData.quotationId), (qSnap) => {
              if (qSnap.exists()) {
                setQuotation({ id: qSnap.id, ...qSnap.data() } as Quotation);
              }
            });
          } else {
            const qQuery = query(collection(db, 'quotations'), where('leadId', '==', id));
            quoteUnsub = onSnapshot(qQuery, (qSnap) => {
              if (!qSnap.empty) {
                const currentDoc =
                  qSnap.docs.find((d) => d.data().isCurrentVersion !== false) || qSnap.docs[0];
                setQuotation({ id: currentDoc.id, ...currentDoc.data() } as Quotation);
              }
            });
          }
        }
        setLoading(false);
      },
      (err) => {
        console.error('Error subscribing to lead details:', err);
        setLoading(false);
      }
    );

    return () => {
      leadUnsub();
      if (quoteUnsub) quoteUnsub();
    };
  }, [id]);

  const role = profile?.role;
  const isSalesOrAdmin = role === 'SALES' || role === 'ADMIN' || role === 'MANAGER';
  const isTechnicalOrAdmin = role === 'TECHNICAL' || role === 'ADMIN' || role === 'MANAGER';

  useEffect(() => {
    if (!isSalesOrAdmin) return;
    const orgId = profile?.organizationId || getOrganizationId();
    assignmentService.getTechnicalTeamMembers(orgId).then(setTechnicalMembers).catch(() => {});
  }, [isSalesOrAdmin, profile?.organizationId]);

  if (loading || !lead) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.brand.amber600} />
        <Text style={styles.loadingText}>Loading Customer & Lead Details...</Text>
      </View>
    );
  }

  const effectiveQuoteId = quotation?.id || lead.quotationId;
  const effectiveQuoteStatus = quotation?.status || lead.quotationStatus;

  return (
    <View style={styles.container}>
      <View style={[styles.topBarWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.topBar}>
          <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
            <Text style={styles.backBtnText}>← Back</Text>
          </TouchableOpacity>
          <Text style={styles.topBarTitle}>
            Lead #{lead.leadNumber || lead.id}
          </Text>
        </View>
      </View>

      <CustomerDetailsView
        lead={lead}
        quotation={quotation}
        userRole={role}
        technicalMembers={technicalMembers}
        onAssignTechnical={
          isSalesOrAdmin
            ? async (engineer) => {
                try {
                  const updated = await assignmentService.assignTechnicalEngineer(
                    lead.id,
                    engineer,
                    {
                      uid: user?.uid || profile?.uid || 'sales',
                      name: profile?.name || 'Sales Executive',
                      role: profile?.role,
                    }
                  );
                  setLead(updated);
                  Alert.alert('Technical Engineer Assigned', `${engineer.name} has been notified and assigned for Site Survey.`);
                } catch (err: any) {
                  Alert.alert('Assignment Failed', err?.message || 'Unable to assign technical engineer.');
                }
              }
            : undefined
        }
        linkedQuoteId={effectiveQuoteId}
        linkedQuoteStatus={effectiveQuoteStatus}
        onOpenSalesOrderForm={
          isSalesOrAdmin
            ? () =>
                router.push({
                  pathname: '/jobs/[id]/sales-order-form',
                  params: { id: lead.id },
                })
            : undefined
        }
        onStartSurvey={
          isTechnicalOrAdmin
            ? () =>
                router.push({
                  pathname: '/jobs/[id]/site-survey',
                  params: { id: lead.id },
                })
            : undefined
        }
        onPrepareQuote={
          isSalesOrAdmin
            ? () =>
                router.push({
                  pathname: '/jobs/[id]/prepare-quote',
                  params: { id: lead.id },
                })
            : undefined
        }
        onViewQuote={(quoteId) => {
          router.push(`/quotations/${quoteId}` as any);
        }}
        onEditQuote={
          isSalesOrAdmin
            ? (quoteId) =>
                router.push({
                  pathname: '/jobs/[id]/prepare-quote',
                  params: { id: lead.id, quoteId },
                })
            : undefined
        }
        onAcceptAndPrepareSO={
          isSalesOrAdmin && effectiveQuoteId
            ? async () => {
                try {
                  const res = await quotationService.acceptAndPrepareSalesOrder(
                    effectiveQuoteId,
                    {
                      uid: user?.uid || profile?.uid || 'sales',
                      name: profile?.name || 'Sales Executive',
                      role: profile?.role,
                    }
                  );
                  Alert.alert(
                    'Sales Order Prepared ✓',
                    `Quotation accepted and Final Sales Order #${res.salesOrderNumber || res.salesOrderId} has been created successfully.`
                  );
                } catch (err: any) {
                  Alert.alert('Preparation Error', err?.message || 'Unable to prepare Final Sales Order.');
                }
              }
            : undefined
        }
        onRecordCustomerDecision={
          isSalesOrAdmin && effectiveQuoteId
            ? async (decision) => {
                try {
                  await approvalService.recordCustomerAcceptance(
                    effectiveQuoteId,
                    decision,
                    {
                      uid: user?.uid || profile?.uid || 'sales',
                      name: profile?.name || 'Sales Executive',
                      role: profile?.role,
                    },
                    undefined,
                    profile?.organizationId || getOrganizationId()
                  );
                  Alert.alert(
                    'Customer Decision Recorded',
                    decision === 'ACCEPTED'
                      ? 'Customer acceptance saved and Telecalling has been notified to create the Final Sales Order.'
                      : 'Customer response has been saved.'
                  );
                } catch (err: any) {
                  Alert.alert('Update Failed', err?.message || 'Unable to record customer response.');
                }
              }
            : undefined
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
  topBarWrapper: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
  },
  topBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 12,
  },
  backBtn: {
    paddingVertical: 6,
    paddingHorizontal: 10,
    borderRadius: 6,
    backgroundColor: colors.brand.slate100,
  },
  backBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  topBarTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.slate50,
  },
  loadingText: {
    marginTop: 12,
    fontSize: 14,
    color: colors.brand.slate500,
  },
});
