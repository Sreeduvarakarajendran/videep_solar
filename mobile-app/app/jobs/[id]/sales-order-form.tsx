import React, { useEffect, useRef, useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  KeyboardAvoidingView,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Platform,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLocalSearchParams, router } from 'expo-router';
import { doc, onSnapshot } from 'firebase/firestore';
import { CheckCircle2, FileText, Save, Sparkles, X } from 'lucide-react-native';
import { db } from '../../../src/config/firebase';
import { Lead, SalesOrderFormStatus } from '../../../src/types';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { useOfflineSyncStore } from '../../../src/stores/useOfflineSyncStore';
import { salesOrderFormService, SalesLocationInput } from '../../../src/services/salesOrderFormService';
import { LocationCapture } from '../../../src/components/survey/LocationCapture';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { TextInput } from '../../../src/components/common/TextInput';
import { colors, radius, shadows } from '../../../src/config/theme';

export default function SalesOrderFormScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { user, profile } = useAuthStore();
  const { refreshQueue } = useOfflineSyncStore();

  const [lead, setLead] = useState<Lead | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  // Form fields matching Desktop SalesOrderFormModal
  const [customerName, setCustomerName] = useState('');
  const [customerContactNumber, setCustomerContactNumber] = useState('');
  const [billingAddress, setBillingAddress] = useState('');
  const [tnebConsumerName, setTnebConsumerName] = useState('');
  const [tnebConsumerNumber, setTnebConsumerNumber] = useState('');
  const [tnebRegisteredMobileNumber, setTnebRegisteredMobileNumber] = useState('');
  const [ebSanctionedLoadAndPhase, setEbSanctionedLoadAndPhase] = useState('');
  const [tariffCode, setTariffCode] = useState('');
  const [averageUnitsPerMonth, setAverageUnitsPerMonth] = useState('');
  const [solarPlantCapacity, setSolarPlantCapacity] = useState('');
  const [expectedUnitsProducedPerMonth, setExpectedUnitsProducedPerMonth] = useState('');
  const [expectedBimonthlyBill, setExpectedBimonthlyBill] = useState('');
  const [panelMakeWattsAndNos, setPanelMakeWattsAndNos] = useState('');
  const [inverterMakeAndCapacity, setInverterMakeAndCapacity] = useState('');
  const [structureRoofTop, setStructureRoofTop] = useState('');
  const [totalProjectCost, setTotalProjectCost] = useState('');
  const [subsidy, setSubsidy] = useState('');
  const [notes, setNotes] = useState('');
  const [totalUnitsConsumed, setTotalUnitsConsumed] = useState('');
  const [numberOfMonthsConsidered, setNumberOfMonthsConsidered] = useState('');
  const [solarEligibilityStatus, setSolarEligibilityStatus] = useState('');
  const [solarEligibilityRemarks, setSolarEligibilityRemarks] = useState('');

  // Strictly separate Sales Person Device Location
  const [salesLocation, setSalesLocation] = useState<SalesLocationInput>({});
  const [syncNotice, setSyncNotice] = useState<string | null>(null);
  const hasHydratedFormRef = useRef(false);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  useEffect(() => {
    hasHydratedFormRef.current = false;
  }, [id]);

  useEffect(() => {
    if (!id) return;
    const unsub = onSnapshot(
      doc(db, 'leads', id),
      (snap) => {
        if (snap.exists()) {
          const data = { id: snap.id, ...snap.data() } as Lead;
          setLead(data);
          const existing = data.salesOrderForm;
          const ext = data.serviceDetailsPdf?.extractedData;

          if (!hasHydratedFormRef.current) {
            setCustomerName(existing?.customerName || ext?.consumerName || data.contactPerson || data.name || '');
            setCustomerContactNumber(existing?.customerContactNumber || data.phone || '');
            setBillingAddress(existing?.billingAddress || ext?.serviceAddress || data.address || '');
            setTnebConsumerName(existing?.tnebConsumerName || ext?.consumerName || data.contactPerson || '');
            setTnebConsumerNumber(existing?.tnebConsumerNumber || ext?.consumerNumber || data.discomDetails?.discomConsumerNumber || '');
            setTnebRegisteredMobileNumber(existing?.tnebRegisteredMobileNumber || data.phone || '');
            setEbSanctionedLoadAndPhase(
              existing?.ebSanctionedLoadAndPhase ||
                (ext?.sanctionedLoad ? `${ext.sanctionedLoad}, ${ext.phase || '3'} Phase` : '') ||
                (data.discomDetails?.sanctionedLoadKw ? `${data.discomDetails.sanctionedLoadKw} KW` : '')
            );
            setTariffCode(existing?.tariffCode || ext?.tariffCode || 'LA1A/ Domestic');
            setAverageUnitsPerMonth(
              existing?.averageUnitsPerMonth ||
                (ext?.averageMonthlyConsumption ? `${ext.averageMonthlyConsumption} Units` : '') ||
                (data.discomDetails?.avgMonthlyUnits ? `${data.discomDetails.avgMonthlyUnits} Units` : '')
            );
            setTotalUnitsConsumed(existing?.totalUnitsConsumed || (ext?.totalUnitsConsumed ? String(ext.totalUnitsConsumed) : ''));
            setNumberOfMonthsConsidered(existing?.numberOfMonthsConsidered || (ext?.numberOfMonthsConsidered ? String(ext.numberOfMonthsConsidered) : ''));
            setSolarEligibilityStatus(existing?.solarEligibilityStatus || ext?.solarEligibilityStatus || '');
            setSolarEligibilityRemarks(existing?.solarEligibilityRemarks || ext?.eligibilityRemarks || '');

            setSolarPlantCapacity(existing?.solarPlantCapacity || (data.capacityKw ? `${data.capacityKw} kW` : ''));
            setExpectedUnitsProducedPerMonth(existing?.expectedUnitsProducedPerMonth || '');
            setExpectedBimonthlyBill(existing?.expectedBimonthlyBill || '');
            setPanelMakeWattsAndNos(existing?.panelMakeWattsAndNos || '');
            setInverterMakeAndCapacity(existing?.inverterMakeAndCapacity || '');
            setStructureRoofTop(existing?.structureRoofTop || data.roofAnalysisRemarks || '');
            setTotalProjectCost(existing?.totalProjectCost || (data.estimatedValue ? `₹${data.estimatedValue.toLocaleString('en-IN')}` : ''));
            setSubsidy(existing?.subsidy || '');
            setNotes(existing?.notes || '');
            hasHydratedFormRef.current = true;
          }

          const prevLoc = data.salesLocation || existing?.salesLocation || data.salesPersonGps;
          if (prevLoc && prevLoc.latitude !== undefined && prevLoc.longitude !== undefined) {
            setSalesLocation({
              latitude: String(prevLoc.latitude),
              longitude: String(prevLoc.longitude),
              accuracyMeters: prevLoc.accuracyMeters,
              capturedAt: prevLoc.capturedAt,
              captureMethod: prevLoc.captureMethod || (prevLoc.isManual ? 'MANUAL' : 'GPS'),
            });
          }
        }
        setLoading(false);
      },
      () => setLoading(false)
    );
    return () => unsub();
  }, [id]);

  const handleAutofillFromPdf = () => {
    const ext = lead?.serviceDetailsPdf?.extractedData;
    if (!ext) return;
    if (ext.consumerName) {
      setCustomerName(ext.consumerName);
      setTnebConsumerName(ext.consumerName);
    }
    if (ext.consumerNumber) setTnebConsumerNumber(ext.consumerNumber);
    if (ext.serviceAddress) setBillingAddress(ext.serviceAddress);
    if (ext.sanctionedLoad) setEbSanctionedLoadAndPhase(`${ext.sanctionedLoad}, ${ext.phase || '3'} Phase`);
    if (ext.tariffCode) setTariffCode(ext.tariffCode);
    if (ext.averageMonthlyConsumption) setAverageUnitsPerMonth(`${ext.averageMonthlyConsumption} Units`);
    if (ext.totalUnitsConsumed) setTotalUnitsConsumed(String(ext.totalUnitsConsumed));
    if (ext.numberOfMonthsConsidered) setNumberOfMonthsConsidered(String(ext.numberOfMonthsConsidered));
    if (ext.solarEligibilityStatus) setSolarEligibilityStatus(ext.solarEligibilityStatus);
    if (ext.eligibilityRemarks) setSolarEligibilityRemarks(ext.eligibilityRemarks);
    Alert.alert('PDF Autofilled', 'Customer EB bill details have been populated.');
  };

  const handleSave = async (targetStatus: SalesOrderFormStatus) => {
    if (!lead || submitting) return;
    setSubmitting(true);
    try {
      const updated = await salesOrderFormService.saveSalesOrderForm(
        lead.id,
        {
          customerName,
          customerContactNumber,
          billingAddress,
          tnebConsumerName,
          tnebConsumerNumber,
          tnebRegisteredMobileNumber,
          ebSanctionedLoadAndPhase,
          tariffCode,
          averageUnitsPerMonth,
          solarPlantCapacity,
          expectedUnitsProducedPerMonth,
          expectedBimonthlyBill,
          panelMakeWattsAndNos,
          inverterMakeAndCapacity,
          structureRoofTop,
          totalProjectCost,
          subsidy,
          notes,
          totalUnitsConsumed,
          numberOfMonthsConsidered,
          solarEligibilityStatus,
          solarEligibilityRemarks,
        },
        salesLocation,
        targetStatus,
        {
          uid: user?.uid || 'sales',
          name: profile?.name || 'Sales Executive',
          role: profile?.role,
        }
      );

      setLead(updated);
      if (targetStatus === 'DRAFT') {
        Alert.alert('Draft Saved', 'Initial Sales Order Form saved and synced.');
      } else {
        Alert.alert(
          'Phase 2 Form Completed!',
          'Initial Sales Order Form and Sales GPS coordinates have been synced to Desktop CRM. Ready to prepare Quotation?',
          [
            {
              text: 'Back to Lead',
              style: 'cancel',
              onPress: () => router.back(),
            },
            {
              text: 'Prepare Quotation →',
              onPress: () =>
                router.replace({
                  pathname: '/jobs/[id]/prepare-quote',
                  params: { id: lead.id },
                }),
            },
          ]
        );
      }
    } catch (err: any) {
      await refreshQueue();
      Alert.alert(
        'Sync / Validation Notice',
        err?.message || 'Unable to save to cloud right now. Valid changes have been queued for offline sync.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loading || !lead) {
    return (
      <View style={styles.centerContainer}>
        <ActivityIndicator size="large" color={colors.brand.amber600} />
        <Text style={styles.loadingText}>Loading Phase 2 Sales Order Form...</Text>
      </View>
    );
  }

  if (profile?.role === 'TECHNICAL') {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.restrictedTitle}>Read-Only for Technical Role</Text>
        <Text style={styles.restrictedText}>
          Phase 2 Sales Order Form and Sales GPS are managed by the Sales Person. Technical Engineers execute the Site Survey only.
        </Text>
        <Button title="Go Back" variant="outline" size="md" onPress={() => router.back()} style={{ marginTop: 16 }} />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={[styles.headerWrapper, { paddingTop: topSafeInset }]}>
        <View style={styles.headerBar}>
          <View style={styles.headerLeftGroup}>
            <View style={styles.amberIconBox}>
              <FileText size={20} color="#D97706" />
            </View>
            <View style={styles.headerTextGroup}>
              <Text style={styles.headerTitle}>INITIAL SALES ORDER FORM (P2)</Text>
              <Text style={styles.headerSubtitle} numberOfLines={1}>
                Lead #{lead.leadNumber || lead.id} • {lead.salesOrderFormStatus || 'NOT_STARTED'}
              </Text>
            </View>
          </View>
          <TouchableOpacity onPress={() => router.back()} style={styles.closeBtn}>
            <X size={18} color={colors.brand.slate600} />
          </TouchableOpacity>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView 
          style={styles.scroll} 
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={true}
        >
        {/* EB Bill PDF Banner */}
        {lead.serviceDetailsPdf ? (
          <View style={styles.pdfBanner}>
            <View style={{ flex: 1 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 2 }}>
                <Sparkles size={14} color="#D97706" style={{ marginRight: 6 }} />
                <Text style={styles.pdfTitle} numberOfLines={1}>
                  EB Bill PDF: {lead.serviceDetailsPdf.fileName}
                </Text>
              </View>
              <Text style={styles.pdfSub}>
                Consumer: {lead.serviceDetailsPdf.extractedData?.consumerNumber || '—'} • Avg: {lead.serviceDetailsPdf.extractedData?.averageMonthlyConsumption || '—'} Units
              </Text>
            </View>
            <TouchableOpacity style={styles.autofillBtn} onPress={handleAutofillFromPdf}>
              <Text style={styles.autofillBtnText}>Autofill</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Dedicated Sales Person Location Capture */}
        <LocationCapture
          title="Sales Person Location"
          description="Tap Get Current Location to record your current Latitude, Longitude, GPS Accuracy & Timestamp directly onto the Sales Order Form."
          ctaLabel="Get Current Location"
          recaptureCtaLabel="Get Current Location Again"
          initialLatitude={salesLocation.latitude !== undefined ? String(salesLocation.latitude) : ''}
          initialLongitude={salesLocation.longitude !== undefined ? String(salesLocation.longitude) : ''}
          initialAccuracy={salesLocation.accuracyMeters}
          initialCapturedAt={salesLocation.capturedAt}
          initialIsManual={salesLocation.captureMethod === 'MANUAL'}
          onLocationChange={(loc) =>
            setSalesLocation({
              latitude: loc.latitude,
              longitude: loc.longitude,
              accuracyMeters: loc.accuracyMeters,
              capturedAt: loc.capturedAt,
              captureMethod: loc.captureMethod,
            })
          }
          onGpsCaptured={async (loc) => {
            if (!lead) return;
            try {
              const savedLoc = await salesOrderFormService.saveSalesLocationOnly(
                lead.id,
                {
                  latitude: loc.latitude,
                  longitude: loc.longitude,
                  accuracyMeters: loc.accuracyMeters,
                  capturedAt: loc.capturedAt,
                  captureMethod: loc.captureMethod,
                },
                {
                  uid: user?.uid || 'sales',
                  name: profile?.name || 'Sales Executive',
                  role: profile?.role,
                }
              );
              setSyncNotice(
                `Saved to Firestore & synced live to Desktop CRM (${savedLoc.latitude}, ${savedLoc.longitude} • ±${savedLoc.accuracyMeters ?? 0}m)`
              );
            } catch (err: any) {
              await refreshQueue();
              setSyncNotice(
                err?.message || 'GPS captured locally; offline sync queued.'
              );
            }
          }}
        />
        {syncNotice ? (
          <View style={[styles.pdfBanner, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
            <Text style={[styles.pdfSub, { color: '#065F46', fontWeight: '700' }]}>{syncNotice}</Text>
          </View>
        ) : null}

        <Card>
          <Text style={styles.cardTitle}>Customer & DISCOM Details</Text>
          <TextInput label="Customer Name" value={customerName} onChangeText={setCustomerName} required />
          <TextInput label="Customer Contact Number" value={customerContactNumber} onChangeText={setCustomerContactNumber} keyboardType="phone-pad" required />
          <TextInput label="Billing / Installation Address" value={billingAddress} onChangeText={setBillingAddress} multiline required />
          <TextInput label="TNEB Consumer Name" value={tnebConsumerName} onChangeText={setTnebConsumerName} />
          <TextInput label="TNEB Consumer Number" value={tnebConsumerNumber} onChangeText={setTnebConsumerNumber} />
          <TextInput label="EB Registered Mobile" value={tnebRegisteredMobileNumber} onChangeText={setTnebRegisteredMobileNumber} keyboardType="phone-pad" />
          <TextInput label="EB Sanctioned Load & Phase" value={ebSanctionedLoadAndPhase} onChangeText={setEbSanctionedLoadAndPhase} placeholder="e.g. 3 Phase, 5 KW" />
          <TextInput label="Tariff Code" value={tariffCode} onChangeText={setTariffCode} />
          <TextInput label="Average Units / Month" value={averageUnitsPerMonth} onChangeText={setAverageUnitsPerMonth} />
        </Card>

        <Card>
          <Text style={styles.cardTitle}>Proposed Solar Plant & Commercials</Text>
          <TextInput label="Proposed Solar Plant Capacity" value={solarPlantCapacity} onChangeText={setSolarPlantCapacity} placeholder="e.g. 5 kW" required />
          <TextInput label="Expected Monthly Generation (Units)" value={expectedUnitsProducedPerMonth} onChangeText={setExpectedUnitsProducedPerMonth} />
          <TextInput label="Expected Bimonthly Bill" value={expectedBimonthlyBill} onChangeText={setExpectedBimonthlyBill} />
          <TextInput label="Panel Make, Watts & Nos" value={panelMakeWattsAndNos} onChangeText={setPanelMakeWattsAndNos} />
          <TextInput label="Inverter Make & Capacity" value={inverterMakeAndCapacity} onChangeText={setInverterMakeAndCapacity} />
          <TextInput label="Structure - Roof Top" value={structureRoofTop} onChangeText={setStructureRoofTop} />
          <TextInput label="Total Project Cost" value={totalProjectCost} onChangeText={setTotalProjectCost} />
          <TextInput label="Subsidy Details" value={subsidy} onChangeText={setSubsidy} />
          <TextInput label="Sales Consultation Notes" value={notes} onChangeText={setNotes} multiline numberOfLines={3} />
        </Card>

        <View style={styles.footerActions}>
          <Button
            title="Save Draft"
            icon={<Save size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
            variant="outline"
            size="md"
            loading={submitting}
            onPress={() => handleSave('DRAFT')}
            style={styles.actionBtn}
            textStyle={styles.actionBtnText}
          />
          <Button
            title="Validate & Complete"
            variant="primary"
            size="md"
            loading={submitting}
            onPress={() => handleSave('COMPLETED')}
            style={styles.actionBtn}
            textStyle={styles.actionBtnText}
          />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  </View>
);
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 14,
    color: colors.brand.slate500,
  },
  restrictedTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brand.navy900,
    marginBottom: 8,
  },
  restrictedText: {
    fontSize: 13,
    color: colors.brand.slate600,
    textAlign: 'center',
  },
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
    paddingHorizontal: 14,
    paddingVertical: 10,
  },
  headerLeftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 10,
  },
  amberIconBox: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTextGroup: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  headerSubtitle: {
    fontSize: 11,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    backgroundColor: colors.brand.slate100,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    padding: 16,
    paddingBottom: 40,
  },
  pdfBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#EFF6FF',
    borderColor: '#BFDBFE',
    borderWidth: 1,
    borderRadius: 10,
    padding: 10,
    marginBottom: 14,
    gap: 10,
  },
  pdfTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  pdfSub: {
    fontSize: 11,
    color: colors.brand.slate600,
  },
  autofillBtn: {
    backgroundColor: '#2563EB',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
  },
  autofillBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#fff',
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 12,
  },
  footerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginTop: 12,
    paddingBottom: 24,
  },
  actionBtn: {
    flex: 1,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 6,
  },
  actionBtnText: {
    fontSize: 13,
    fontWeight: '700',
    textAlign: 'center',
  },
});
