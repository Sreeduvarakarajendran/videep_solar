import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  Modal,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
} from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import {
  User,
  Phone,
  Mail,
  MapPin,
  Zap,
  FileText,
  CheckCircle2,
  X,
  UploadCloud,
  AlertCircle,
  Building,
} from 'lucide-react-native';
import { Button } from '../common/Button';
import { TextInput } from '../common/TextInput';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { colors, radius } from '../../config/theme';
import { leadService } from '../../services/leadService';
import { ElectricityServiceDetailsPdf, ExtractedElectricityServiceDetails, Lead } from '../../types';

export interface InstantLeadModalProps {
  visible: boolean;
  onClose: () => void;
  onLeadCreated: (lead: Lead, nextAction: 'QUOTE' | 'SO_FORM' | 'DETAILS') => void;
  currentUser: { uid: string; name: string; email?: string };
  organizationId: string;
}

const SYSTEM_TYPES = [
  'On-Grid (Net Meter)',
  'Hybrid (Battery + Grid)',
  'Off-Grid (Battery Only)',
];

export const InstantLeadModal: React.FC<InstantLeadModalProps> = ({
  visible,
  onClose,
  onLeadCreated,
  currentUser,
  organizationId,
}) => {
  // Form States
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('Coimbatore');
  const [state, setState] = useState('Tamil Nadu');
  const [pincode, setPincode] = useState('641035');
  const [proposedCapacityKw, setProposedCapacityKw] = useState('4');
  const [systemType, setSystemType] = useState('On-Grid (Net Meter)');
  const [sanctionedLoadKw, setSanctionedLoadKw] = useState('4');
  const [ebConsumerNumber, setEbConsumerNumber] = useState('');
  const [estimatedValue, setEstimatedValue] = useState('260000');
  const [remarks, setRemarks] = useState('');

  // PDF Extraction States
  const [isExtractingPdf, setIsExtractingPdf] = useState(false);
  const [servicePdf, setServicePdf] = useState<ElectricityServiceDetailsPdf | undefined>(undefined);
  const [extractedData, setExtractedData] = useState<ExtractedElectricityServiceDetails | undefined>(undefined);

  // Submitting state
  const [submitting, setSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const resetForm = () => {
    setContactPerson('');
    setPhone('');
    setEmail('');
    setAddress('');
    setCity('Coimbatore');
    setState('Tamil Nadu');
    setPincode('641035');
    setProposedCapacityKw('4');
    setSystemType('On-Grid (Net Meter)');
    setSanctionedLoadKw('4');
    setEbConsumerNumber('');
    setEstimatedValue('260000');
    setRemarks('');
    setServicePdf(undefined);
    setExtractedData(undefined);
    setErrorMessage(null);
  };

  const handleCapacityChange = (val: string) => {
    const cleaned = val.replace(/[^0-9.]/g, '');
    setProposedCapacityKw(cleaned);
    const kw = parseFloat(cleaned);
    if (!isNaN(kw) && kw > 0) {
      setEstimatedValue(String(Math.round(kw * 65000)));
    }
  };

  const handlePickEbPdf = async () => {
    setErrorMessage(null);
    try {
      const res = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf'],
        copyToCacheDirectory: true,
      });

      if (res.canceled || !res.assets || res.assets.length === 0) {
        return;
      }

      const file = res.assets[0];
      setIsExtractingPdf(true);

      const ext = await leadService.extractEbBill({
        name: file.name,
        uri: file.uri,
        size: file.size,
      });

      const now = new Date().toISOString();
      const pdfRecord: ElectricityServiceDetailsPdf = {
        id: `pdf_${Date.now()}`,
        fileName: file.name,
        fileSize: file.size || 0,
        fileUrl: file.uri,
        uploadedAt: now,
        uploadedBy: currentUser.uid,
        uploadedByName: currentUser.name,
        status: 'EXTRACTED',
        extractedData: ext,
      };

      setServicePdf(pdfRecord);
      setExtractedData(ext);

      // Auto-populate form fields from extracted EB document
      if (ext.consumerName && !contactPerson) {
        setContactPerson(ext.consumerName);
      }
      if (ext.consumerNumber) {
        setEbConsumerNumber(ext.consumerNumber);
      }
      if (ext.serviceAddress && !address) {
        setAddress(ext.serviceAddress);
      }
      if (ext.sanctionedLoadKw) {
        setSanctionedLoadKw(String(ext.sanctionedLoadKw));
        setProposedCapacityKw(String(ext.sanctionedLoadKw));
        setEstimatedValue(String(Math.round(ext.sanctionedLoadKw * 65000)));
      }
      if (ext.circle) {
        setRemarks(`TNEB Circle: ${ext.circle}, Section: ${ext.section || '-'}`);
      }

      Alert.alert(
        'EB Bill Parsed Successfully',
        `Consumer: ${ext.consumerNumber} (${ext.consumerName || 'Registered Customer'})\nSanctioned Load: ${ext.sanctionedLoad || '4 KW'}\n\nDetails have been prefilled into the lead form.`
      );
    } catch (err: any) {
      setErrorMessage(err.message || 'Failed to extract EB Bill PDF.');
    } finally {
      setIsExtractingPdf(false);
    }
  };

  const handleSubmit = async () => {
    if (!contactPerson.trim()) {
      setErrorMessage('Customer / Contact Person name is required.');
      return;
    }
    if (!phone.trim() || phone.trim().length < 10) {
      setErrorMessage('A valid 10-digit contact mobile number is required.');
      return;
    }

    setSubmitting(true);
    setErrorMessage(null);

    try {
      const kw = parseFloat(proposedCapacityKw) || 4;
      const load = parseFloat(sanctionedLoadKw) || 4;
      const est = parseFloat(estimatedValue) || (kw * 65000);

      const created = await leadService.createInstantLead(
        {
          organizationId,
          contactPerson: contactPerson.trim(),
          phone: phone.trim(),
          email: email.trim() || undefined,
          address: address.trim() || `${city.trim()}, ${state.trim()}`,
          city: city.trim(),
          state: state.trim(),
          pincode: pincode.trim(),
          systemType,
          discomName: 'TANGEDCO',
          discomConsumerNumber: ebConsumerNumber.trim() || undefined,
          sanctionedLoadKw: load,
          proposedCapacityKw: kw,
          estimatedValue: est,
          remarks: remarks.trim() || undefined,
          serviceDetailsPdf: servicePdf,
        },
        currentUser
      );

      resetForm();
      onClose();

      Alert.alert(
        'Lead Created Successfully! ☀️',
        `Lead #${created.leadNumber} has been synchronized with Desktop CRM and assigned to your account.\n\nChoose your next action:`,
        [
          {
            text: 'Prepare Quote (CPQ)',
            onPress: () => onLeadCreated(created, 'QUOTE'),
          },
          {
            text: 'Fill SO Form & GPS',
            onPress: () => onLeadCreated(created, 'SO_FORM'),
          },
          {
            text: 'View Lead Details',
            onPress: () => onLeadCreated(created, 'DETAILS'),
          },
        ]
      );
    } catch (err: any) {
      setErrorMessage(err.message || 'Unable to create instant lead.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Modal
      visible={visible}
      animationType="slide"
      transparent={true}
      onRequestClose={onClose}
    >
      <View style={styles.modalOverlay}>
        <View style={styles.modalContainer}>
          {/* Header */}
          <View style={styles.header}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>Create Instant Lead</Text>
              <Text style={styles.subtitle}>
                Fast-track onboarding with instant Desktop CRM synchronization
              </Text>
            </View>
            <TouchableOpacity onPress={onClose} style={styles.closeBtn}>
              <X size={20} color={colors.brand.navy900} />
            </TouchableOpacity>
          </View>

          <ScrollView 
            style={styles.scrollArea} 
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            automaticallyAdjustKeyboardInsets={true}
          >
            {/* Error Message Banner */}
            {errorMessage ? (
              <View style={styles.errorBanner}>
                <AlertCircle size={16} color="#DC2626" style={{ marginRight: 6 }} />
                <Text style={styles.errorBannerText}>{errorMessage}</Text>
              </View>
            ) : null}

            {/* 1. EB Bill PDF Fast Track Upload */}
            <Card style={styles.cardSection}>
              <View style={styles.cardHeader}>
                <Zap size={16} color={colors.brand.amber600} style={{ marginRight: 6 }} />
                <Text style={styles.cardTitle}>Option 1: TNEB Bill Fast-Track (Optional)</Text>
              </View>
              <Text style={styles.cardDesc}>
                Upload electricity bill PDF to auto-extract consumer number, sanctioned load, and units consumption.
              </Text>

              {extractedData ? (
                <View style={styles.extractedCard}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                    <CheckCircle2 size={16} color={colors.status.emerald} style={{ marginRight: 6 }} />
                    <Text style={styles.extractedCardTitle}>EB Service Details Extracted</Text>
                  </View>
                  <Text style={styles.extractedCardSub}>
                    Consumer: <Text style={styles.boldNavy}>{extractedData.consumerNumber}</Text> • Load: <Text style={styles.boldAmber}>{extractedData.sanctionedLoad || '4 KW'}</Text>
                  </Text>
                  <Text style={styles.extractedCardSub}>
                    Registered: {extractedData.consumerName || 'TNEB Customer'}
                  </Text>
                </View>
              ) : (
                <TouchableOpacity
                  style={styles.uploadBtn}
                  onPress={handlePickEbPdf}
                  disabled={isExtractingPdf}
                >
                  {isExtractingPdf ? (
                    <ActivityIndicator size="small" color={colors.brand.amber600} style={{ marginRight: 8 }} />
                  ) : (
                    <UploadCloud size={18} color={colors.brand.amber600} style={{ marginRight: 8 }} />
                  )}
                  <Text style={styles.uploadBtnText}>
                    {isExtractingPdf ? 'Extracting EB Bill Details...' : 'Attach & Extract Electricity Bill PDF'}
                  </Text>
                </TouchableOpacity>
              )}
            </Card>

            {/* 2. Customer Contact & Location */}
            <Card style={styles.cardSection}>
              <View style={styles.cardHeader}>
                <User size={16} color={colors.brand.navy900} style={{ marginRight: 6 }} />
                <Text style={styles.cardTitle}>Customer & Contact Profile</Text>
              </View>

              <TextInput
                label="Customer / Contact Person"
                placeholder="e.g. R. Prabhakaran"
                value={contactPerson}
                onChangeText={setContactPerson}
                required
                containerStyle={styles.inputSpacing}
              />

              <TextInput
                label="Primary Mobile Number"
                placeholder="10-digit mobile number"
                value={phone}
                onChangeText={(val) => setPhone(val.replace(/[^0-9]/g, '').slice(0, 10))}
                keyboardType="phone-pad"
                required
                containerStyle={styles.inputSpacing}
              />

              <TextInput
                label="Email Address (Optional)"
                placeholder="customer@example.com"
                value={email}
                onChangeText={setEmail}
                keyboardType="email-address"
                autoCapitalize="none"
                containerStyle={styles.inputSpacing}
              />

              <TextInput
                label="Installation Address"
                placeholder="Door/Street, Area, Landmark"
                value={address}
                onChangeText={setAddress}
                containerStyle={styles.inputSpacing}
              />

              <View style={styles.gridRow}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <TextInput
                    label="City / Town"
                    placeholder="Coimbatore"
                    value={city}
                    onChangeText={setCity}
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 6 }}>
                  <TextInput
                    label="Pincode"
                    placeholder="641035"
                    value={pincode}
                    onChangeText={(v) => setPincode(v.replace(/[^0-9]/g, '').slice(0, 6))}
                    keyboardType="number-pad"
                  />
                </View>
              </View>
            </Card>

            {/* 3. Solar System Technical Specifications */}
            <Card style={styles.cardSection}>
              <View style={styles.cardHeader}>
                <Zap size={16} color={colors.brand.amber600} style={{ marginRight: 6 }} />
                <Text style={styles.cardTitle}>Solar System Specifications</Text>
              </View>

              <Text style={styles.fieldLabel}>System Configuration Type *</Text>
              <View style={styles.systemTypeGroup}>
                {SYSTEM_TYPES.map((sys) => {
                  const isSelected = systemType === sys;
                  return (
                    <TouchableOpacity
                      key={sys}
                      style={[styles.systemTypeBtn, isSelected ? styles.systemTypeBtnActive : null]}
                      onPress={() => setSystemType(sys)}
                    >
                      <Text style={[styles.systemTypeText, isSelected ? styles.systemTypeTextActive : null]}>
                        {sys}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.gridRow}>
                <View style={{ flex: 1, marginRight: 6 }}>
                  <TextInput
                    label="Proposed Capacity (kW) *"
                    placeholder="e.g. 4"
                    value={proposedCapacityKw}
                    onChangeText={handleCapacityChange}
                    keyboardType="decimal-pad"
                    helperText="Typable: 1, 4, 10, 30..."
                  />
                </View>
                <View style={{ flex: 1, marginLeft: 6 }}>
                  <TextInput
                    label="Sanctioned Load (kW)"
                    placeholder="e.g. 4"
                    value={sanctionedLoadKw}
                    onChangeText={(val) => setSanctionedLoadKw(val.replace(/[^0-9.]/g, ''))}
                    keyboardType="decimal-pad"
                  />
                </View>
              </View>

              <TextInput
                label="TNEB Consumer Number"
                placeholder="e.g. 031260043500"
                value={ebConsumerNumber}
                onChangeText={setEbConsumerNumber}
                containerStyle={styles.inputSpacing}
              />

              <TextInput
                label="Estimated Project Cost (₹)"
                placeholder="260000"
                value={estimatedValue}
                onChangeText={(val) => setEstimatedValue(val.replace(/[^0-9]/g, ''))}
                keyboardType="number-pad"
                containerStyle={styles.inputSpacing}
              />

              <TextInput
                label="Field Consultation Notes"
                placeholder="e.g. RCC flat roof, prospective PM Surya Ghar subsidy applicant"
                value={remarks}
                onChangeText={setRemarks}
                multiline
                numberOfLines={2}
                containerStyle={styles.inputSpacing}
              />
            </Card>
          </ScrollView>

          {/* Action Buttons */}
          <View style={styles.footerActions}>
            <Button
              title="Cancel"
              variant="outline"
              size="md"
              onPress={onClose}
              disabled={submitting}
              style={{ flex: 1, marginRight: 8 }}
            />
            <Button
              title={submitting ? 'Creating Lead...' : 'Create Instant Lead ✓'}
              variant="primary"
              size="md"
              loading={submitting}
              disabled={submitting}
              onPress={handleSubmit}
              style={{ flex: 1.5 }}
            />
          </View>
        </View>
      </View>
    </Modal>
  );
};

const styles = StyleSheet.create({
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'flex-end',
  },
  modalContainer: {
    backgroundColor: colors.brand.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '92%',
    paddingTop: 16,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    paddingHorizontal: 20,
    paddingBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
  },
  title: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  subtitle: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  closeBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.brand.slate100,
    marginLeft: 12,
  },
  scrollArea: {
    paddingHorizontal: 16,
  },
  scrollContent: {
    paddingVertical: 14,
    paddingBottom: 30,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    borderWidth: 1,
    borderColor: '#FCA5A5',
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
  },
  errorBannerText: {
    fontSize: 12,
    color: '#B91C1C',
    fontWeight: '600',
    flex: 1,
  },
  cardSection: {
    marginBottom: 14,
    padding: 14,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  cardDesc: {
    fontSize: 11,
    color: colors.brand.slate500,
    marginBottom: 10,
  },
  uploadBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderStyle: 'dashed',
    borderColor: colors.brand.amber600,
    borderRadius: radius.md,
    paddingVertical: 12,
    paddingHorizontal: 16,
  },
  uploadBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  extractedCard: {
    backgroundColor: '#ECFDF5',
    borderWidth: 1,
    borderColor: '#A7F3D0',
    borderRadius: radius.md,
    padding: 10,
  },
  extractedCardTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065F46',
  },
  extractedCardSub: {
    fontSize: 11,
    color: '#047857',
    marginTop: 2,
  },
  inputSpacing: {
    marginBottom: 10,
  },
  gridRow: {
    flexDirection: 'row',
    marginBottom: 10,
  },
  fieldLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
    marginBottom: 6,
  },
  systemTypeGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 12,
  },
  systemTypeBtn: {
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    backgroundColor: colors.brand.slate50,
  },
  systemTypeBtnActive: {
    backgroundColor: colors.brand.navy900,
    borderColor: colors.brand.navy900,
  },
  systemTypeText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate700,
  },
  systemTypeTextActive: {
    color: colors.brand.white,
    fontWeight: '700',
  },
  boldNavy: {
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  boldAmber: {
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  footerActions: {
    flexDirection: 'row',
    padding: 16,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate200,
    backgroundColor: colors.brand.white,
  },
});
