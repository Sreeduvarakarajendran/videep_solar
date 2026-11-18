import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, Alert, Linking } from 'react-native';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '../../src/config/firebase';
import { Quotation, QuotationStatus } from '../../src/types';
import { QuotationFivePageViewer } from '../../src/components/quotation/QuotationFivePageViewer';
import { approvalService } from '../../src/services/approvalService';
import { quotationPdfService } from '../../src/services/quotationPdfService';
import { quotationService } from '../../src/services/quotationService';
import { useAuthStore } from '../../src/stores/useAuthStore';
import { colors } from '../../src/config/theme';

export default function QuotationPreviewScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { user, profile } = useAuthStore();
  const [quotation, setQuotation] = useState<Quotation | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchQuote = async () => {
    if (!id) return;
    try {
      const snap = await getDoc(doc(db, 'quotations', id));
      if (snap.exists()) {
        setQuotation({ id: snap.id, ...snap.data() } as Quotation);
      }
    } catch (err) {
      console.error('Error fetching quotation:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchQuote();
  }, [id]);

  const handleApprove = async () => {
    if (!quotation) return;
    try {
      await approvalService.approveQuotation(quotation.id, {
        uid: user?.uid || 'admin',
        name: profile?.name || 'Administrator',
      });
      await fetchQuote();

      // Offer immediate WhatsApp dispatch to customer
      const custPhone = quotation.customerPhone || quotation.phone || '';
      const custName = quotation.customerName || 'Valued Customer';
      const capKw = quotation.capacityKw || quotation.systemCapacity || 5;
      const net = (quotation.netCost || quotation.grandTotal || 0).toLocaleString('en-IN');
      const total = (quotation.grandTotal || 0).toLocaleString('en-IN');
      const sub = (quotation.nationalSubsidy || 78000).toLocaleString('en-IN');

      const messageText = `*Videep Solar Official Proposal Approved*\n\n` +
        `Dear ${custName},\n\n` +
        `Your 5-Page Official Proposal (*#${quotation.quotationNumber}*) for a *${capKw} kW Solar Power Plant* has been officially *APPROVED* by Videep Solar Management.\n\n` +
        `• Plant Capacity: ${capKw} kW\n` +
        `• Total Project Cost: ₹${total}\n` +
        `• Direct Central Subsidy: ₹${sub}\n` +
        `• Net Payable: ₹${net}\n\n` +
        `The detailed proposal is ready for your sign-off and installation booking.\n\n` +
        `Videep Solar Systems, Coimbatore\n` +
        `Contact: +91 94422 12345`;

      Alert.alert(
        'Proposal Approved! 🎉',
        `Quotation ${quotation.quotationNumber} approved successfully. Share official 5-Page PDF proposal to customer via WhatsApp?`,
        [
          { text: 'Later', style: 'cancel' },
          {
            text: 'Share PDF on WhatsApp',
            style: 'default',
            onPress: async () => {
              try {
                const res = await quotationPdfService.generateFivePageQuotationPdf(quotation);
                await quotationPdfService.shareQuotationPdf(res.localUri, { ...quotation, status: 'APPROVED' });
              } catch (shareErr: any) {
                Alert.alert('Sharing Notice', shareErr.message || 'Could not launch WhatsApp share.');
              }
            },
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Approval Error', err.message || 'Failed to approve quotation.');
    }
  };

  const handleReject = async () => {
    if (!quotation) return;
    Alert.prompt
      ? Alert.prompt(
          'Request Changes',
          'Enter feedback for the technician:',
          async (text) => {
            if (!text || !text.trim()) return;
            try {
              await approvalService.rejectQuotation(quotation.id, text.trim(), {
                uid: user?.uid || 'admin',
                name: profile?.name || 'Administrator',
              });
              Alert.alert('Changes Requested', 'Quotation sent back to technician.');
              await fetchQuote();
            } catch (err: any) {
              Alert.alert('Error', err.message);
            }
          }
        )
      : (async () => {
          try {
            await approvalService.rejectQuotation(quotation.id, 'Revision requested by Admin.', {
              uid: user?.uid || 'admin',
              name: profile?.name || 'Administrator',
            });
            Alert.alert('Changes Requested', 'Quotation sent back to technician.');
            await fetchQuote();
          } catch (err: any) {
            Alert.alert('Error', err.message);
          }
        })();
  };

  const handleSubmitForApproval = async () => {
    if (!quotation) return;
    try {
      await updateDoc(doc(db, 'quotations', quotation.id), {
        status: 'PENDING_ADMIN_APPROVAL' as QuotationStatus,
        adminApprovalStatus: 'PENDING',
        approvalRemarks: '',
        updatedAt: new Date().toISOString(),
      });
      Alert.alert('Submitted', `Quotation ${quotation.quotationNumber} submitted for Admin approval.`);
      await fetchQuote();
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to submit quotation.');
    }
  };

  const handleRecordAcceptance = async () => {
    if (!quotation) return;
    Alert.alert(
      'Confirm Customer Acceptance',
      `Record customer approval for Proposal #${quotation.quotationNumber} and create Final Sales Order?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Confirm via WhatsApp',
          onPress: async () => {
            try {
              await quotationService.recordCustomerAcceptance(
                quotation.id,
                'CUSTOMER_APPROVED',
                { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Person', role: profile?.role },
                { confirmationMethod: 'WHATSAPP_CONFIRMATION', evidenceNote: 'Confirmed via WhatsApp communication' }
              );
              const result = await quotationService.createFinalSalesOrder(
                quotation.id,
                { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Person', role: profile?.role }
              );
              Alert.alert('Final Order Created! 🚀', `Sales Order ${result.quotation.salesOrderNumber || ''} has been created successfully.`);
              await fetchQuote();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to record customer acceptance.');
            }
          },
        },
        {
          text: 'Confirm via In-Person / Written',
          onPress: async () => {
            try {
              await quotationService.recordCustomerAcceptance(
                quotation.id,
                'CUSTOMER_APPROVED',
                { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Person', role: profile?.role },
                { confirmationMethod: 'WRITTEN_PROPOSAL', evidenceNote: 'Customer signed hardcopy proposal' }
              );
              const result = await quotationService.createFinalSalesOrder(
                quotation.id,
                { uid: user?.uid || 'usr_sales', name: profile?.name || 'Sales Person', role: profile?.role }
              );
              Alert.alert('Final Order Created! 🚀', `Sales Order ${result.quotation.salesOrderNumber || ''} has been created successfully.`);
              await fetchQuote();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to record customer acceptance.');
            }
          },
        },
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.brand.amber500} />
        <Text style={styles.loadingText}>Loading 5-Page Official Proposal...</Text>
      </View>
    );
  }

  if (!quotation) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Quotation not found.</Text>
      </View>
    );
  }

  return (
    <QuotationFivePageViewer
      quotation={quotation}
      onClose={() => router.back()}
      onApprove={handleApprove}
      onReject={handleReject}
      onSubmitForApproval={handleSubmitForApproval}
      onRecordAcceptance={handleRecordAcceptance}
      onEdit={() => {
        router.push({
          pathname: '/jobs/[id]/prepare-quote',
          params: { id: quotation.leadId, quoteId: quotation.id }
        });
      }}
      currentUserRole={profile?.role}
    />
  );
}

const styles = StyleSheet.create({
  centerContainer: {
    flex: 1,
    backgroundColor: '#0f172a',
    justifyContent: 'center',
    alignItems: 'center',
    padding: 24,
  },
  loadingText: {
    color: '#ffffff',
    marginTop: 12,
    fontSize: 14,
    fontWeight: '600',
  },
  errorText: {
    color: '#ef4444',
    fontSize: 16,
    fontWeight: '700',
  },
});
