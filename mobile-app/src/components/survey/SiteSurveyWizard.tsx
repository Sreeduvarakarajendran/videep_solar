import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  KeyboardAvoidingView,
  TouchableOpacity, 
  Alert,
  Modal,
  TextInput as NativeInput,
  Linking,
  Platform
} from 'react-native';
import { Lead, SiteSurveyChecklistData, SurveyMediaSubmission } from '../../types';
import { siteSurveyService } from '../../services/siteSurveyService';
import { SurveyPhotoCapture } from './SurveyPhotoCapture';
import { TextInput } from '../common/TextInput';
import { Button } from '../common/Button';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { 
  AlertTriangle, 
  AlertCircle,
  CheckCircle, 
  Save, 
  Eye, 
  Check, 
  X,
  Calendar,
  Zap,
  Sun,
  Building2,
  CheckCircle2,
  MapPin,
  Navigation
} from 'lucide-react-native';
import { router } from 'expo-router';
import { colors, radius, shadows } from '../../config/theme';

export interface SiteSurveyWizardProps {
  lead: Lead;
  currentUser: { uid: string; name: string; role?: string };
  onSuccess: (updatedLead: Lead) => void;
}

type TabType = 'general' | 'electrical' | 'solar' | 'structural';

export const SiteSurveyWizard: React.FC<SiteSurveyWizardProps> = ({
  lead,
  currentUser,
  onSuccess,
}) => {
  const [activeTab, setActiveTab] = useState<TabType>('general');
  const [previewOpen, setPreviewOpen] = useState(false);
  const [savingDraft, setSavingDraft] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [draftNotice, setDraftNotice] = useState<string | null>(null);

  const existingSurvey: Partial<SiteSurveyChecklistData> = lead.siteSurveyChecklist || {};
  const p2 = lead.salesOrderForm;
  const pdfExtracted = lead.serviceDetailsPdf?.extractedData;

  const salesLat = lead.salesLocation?.latitude ?? lead.salesPersonGps?.latitude;
  const salesLng = lead.salesLocation?.longitude ?? lead.salesPersonGps?.longitude;

  // TAB 1: General & EB Connection
  const [date, setDate] = useState(existingSurvey.date || new Date().toISOString().split('T')[0]);
  const [location, setLocation] = useState(existingSurvey.location || pdfExtracted?.section?.replace(/^[0-9]+-/, '') || lead.city || '');
  const [district, setDistrict] = useState(existingSurvey.district || pdfExtracted?.region?.replace(/^[0-9]+-/, '') || lead.city || 'Coimbatore');
  const [latitude, setLatitude] = useState(
    existingSurvey.latitude ||
    (salesLat !== undefined ? String(salesLat) : '') ||
    (lead.surveyDetails?.siteLatitude ? String(lead.surveyDetails.siteLatitude) : '')
  );
  const [longitude, setLongitude] = useState(
    existingSurvey.longitude ||
    (salesLng !== undefined ? String(salesLng) : '') ||
    (lead.surveyDetails?.siteLongitude ? String(lead.surveyDetails.siteLongitude) : '')
  );
  const [gpsAccuracy, setGpsAccuracy] = useState<number | undefined>(
    existingSurvey.gpsAccuracy || lead.salesLocation?.accuracyMeters || lead.salesPersonGps?.accuracyMeters
  );
  const [isManualGps, setIsManualGps] = useState(false);

  const [surveyorName, setSurveyorName] = useState(existingSurvey.surveyorName || lead.technicalEngineerName || currentUser.name);
  const [customerName, setCustomerName] = useState(existingSurvey.customerName || pdfExtracted?.consumerName || p2?.customerName || lead.contactPerson || '');
  const [contactNumber, setContactNumber] = useState(existingSurvey.contactNumber || p2?.customerContactNumber || lead.phone || '');
  const [address, setAddress] = useState(existingSurvey.address || pdfExtracted?.serviceAddress || p2?.billingAddress || lead.address || '');
  const [billingAddress, setBillingAddress] = useState(existingSurvey.billingAddress || pdfExtracted?.serviceAddress || p2?.billingAddress || lead.address || '');
  const [mailId, setMailId] = useState(existingSurvey.mailId || lead.email || '');
  const [consumerNo, setConsumerNo] = useState(existingSurvey.consumerNo || pdfExtracted?.consumerNumber || p2?.tnebConsumerNumber || '');
  const [ebRegisteredMobileNo, setEbRegisteredMobileNo] = useState(existingSurvey.ebRegisteredMobileNo || p2?.tnebRegisteredMobileNumber || lead.phone || '');
  const [sanctionedLoad, setSanctionedLoad] = useState(existingSurvey.sanctionedLoad || pdfExtracted?.sanctionedLoad || p2?.ebSanctionedLoadAndPhase || '');
  const [existingEbPhase, setExistingEbPhase] = useState(existingSurvey.existingEbPhase || (pdfExtracted?.phase ? `${pdfExtracted.phase} Phase` : p2?.ebSanctionedLoadAndPhase?.includes('3') ? '3 Phase' : 'Single Phase'));
  const [tariffCode, setTariffCode] = useState(existingSurvey.tariffCode || pdfExtracted?.tariffCode || p2?.tariffCode || 'LA1A / Domestic');
  const [circle, setCircle] = useState(existingSurvey.circle || pdfExtracted?.circle || '');
  const [existingEbName, setExistingEbName] = useState(existingSurvey.existingEbName || pdfExtracted?.consumerName || p2?.tnebConsumerName || lead.contactPerson || '');
  const [proposedPlantCapacity, setProposedPlantCapacity] = useState(existingSurvey.proposedPlantCapacity || p2?.solarPlantCapacity || (lead.capacityKw ? `${lead.capacityKw} kW` : ''));

  const [averageMonthlyConsumption, setAverageMonthlyConsumption] = useState(
    existingSurvey.averageMonthlyConsumption || 
    (pdfExtracted?.averageMonthlyConsumption ? String(pdfExtracted.averageMonthlyConsumption) : '')
  );
  const [totalUnitsConsumed, setTotalUnitsConsumed] = useState(
    existingSurvey.totalUnitsConsumed || 
    (pdfExtracted?.totalUnitsConsumed ? String(pdfExtracted.totalUnitsConsumed) : '')
  );
  const [numberOfMonthsConsidered, setNumberOfMonthsConsidered] = useState(
    existingSurvey.numberOfMonthsConsidered || 
    (pdfExtracted?.numberOfMonthsConsidered ? String(pdfExtracted.numberOfMonthsConsidered) : '')
  );
  const [solarEligibilityStatus, setSolarEligibilityStatus] = useState(
    existingSurvey.solarEligibilityStatus || 
    pdfExtracted?.solarEligibilityStatus || 
    'Pending Technical Verification'
  );
  const [solarEligibilityRemarks, setSolarEligibilityRemarks] = useState(
    existingSurvey.solarEligibilityRemarks || 
    pdfExtracted?.eligibilityRemarks || 
    ''
  );

  const [nameTransfer, setNameTransfer] = useState<'Yes' | 'No' | ''>(existingSurvey.nameTransfer || 'No');
  const [loadEnhancement, setLoadEnhancement] = useState<'Yes' | 'No' | ''>(existingSurvey.loadEnhancement || 'No');
  const [htLine, setHtLine] = useState<'Yes' | 'No' | ''>(existingSurvey.htLine || 'No');
  const [ebPhaseEnhancement, setEbPhaseEnhancement] = useState<'Yes' | 'No' | ''>(existingSurvey.ebPhaseEnhancement || 'No');
  const [propertyTaxRecent, setPropertyTaxRecent] = useState<'Yes' | 'No' | ''>(existingSurvey.propertyTaxRecent || 'Yes');
  const [saleDeed, setSaleDeed] = useState<'Yes' | 'No' | ''>(existingSurvey.saleDeed || 'Yes');

  // TAB 2: Electrical Information
  const [voltageRN, setVoltageRN] = useState(existingSurvey.voltageRN || '');
  const [voltageYN, setVoltageYN] = useState(existingSurvey.voltageYN || '');
  const [voltageBN, setVoltageBN] = useState(existingSurvey.voltageBN || '');
  const [voltageNE, setVoltageNE] = useState(existingSurvey.voltageNE || '');

  // TAB 3: Solar Plant Informations
  const [solarPanelMakeWattNumbers, setSolarPanelMakeWattNumbers] = useState(existingSurvey.solarPanelMakeWattNumbers || p2?.panelMakeWattsAndNos || '');
  const [inverterMakeWattNumbers, setInverterMakeWattNumbers] = useState(existingSurvey.inverterMakeWattNumbers || p2?.inverterMakeAndCapacity || '');
  const [solarInverterMountingLocation, setSolarInverterMountingLocation] = useState(existingSurvey.solarInverterMountingLocation || '');
  const [acdbMountingLocation, setAcdbMountingLocation] = useState(existingSurvey.acdbMountingLocation || '');
  const [dcdbMountingLocation, setDcdbMountingLocation] = useState(existingSurvey.dcdbMountingLocation || '');
  const [solarMeterBoxMountingLocation, setSolarMeterBoxMountingLocation] = useState(existingSurvey.solarMeterBoxMountingLocation || '');
  const [noOfEarthPits, setNoOfEarthPits] = useState(existingSurvey.noOfEarthPits || '3');

  const [distanceArray1ToDcdb, setDistanceArray1ToDcdb] = useState(existingSurvey.distanceArray1ToDcdb || '');
  const [distanceArray2ToDcdb, setDistanceArray2ToDcdb] = useState(existingSurvey.distanceArray2ToDcdb || '');
  const [distanceArray3ToDcdb, setDistanceArray3ToDcdb] = useState(existingSurvey.distanceArray3ToDcdb || '');
  const [distanceArray4ToDcdb, setDistanceArray4ToDcdb] = useState(existingSurvey.distanceArray4ToDcdb || '');
  const [distanceDcdbToInverter, setDistanceDcdbToInverter] = useState(existingSurvey.distanceDcdbToInverter || '');
  const [distanceInverterToAcdb, setDistanceInverterToAcdb] = useState(existingSurvey.distanceInverterToAcdb || '');
  const [distanceAcdbToSolarMeter, setDistanceAcdbToSolarMeter] = useState(existingSurvey.distanceAcdbToSolarMeter || '');
  const [distanceSolarMeterToMsb, setDistanceSolarMeterToMsb] = useState(existingSurvey.distanceSolarMeterToMsb || '');
  const [distanceStructureToGround, setDistanceStructureToGround] = useState(existingSurvey.distanceStructureToGround || '');
  const [distanceLaSpikeToGround, setDistanceLaSpikeToGround] = useState(existingSurvey.distanceLaSpikeToGround || '');
  const [distanceDcSpdToGround, setDistanceDcSpdToGround] = useState(existingSurvey.distanceDcSpdToGround || '');
  const [distanceAcSpdToGround, setDistanceAcSpdToGround] = useState(existingSurvey.distanceAcSpdToGround || '');
  const [ugCableRequired, setUgCableRequired] = useState<'Yes' | 'No' | ''>((existingSurvey.ugCableRequired as any) || 'No');
  const [wifiNetworkStrength, setWifiNetworkStrength] = useState(existingSurvey.wifiNetworkStrength || 'Good (4 Bars)');

  // TAB 4: Structural Informations
  const [shadowFreeAreaLength, setShadowFreeAreaLength] = useState(existingSurvey.shadowFreeAreaLength || '');
  const [shadowFreeAreaBreadth, setShadowFreeAreaBreadth] = useState(existingSurvey.shadowFreeAreaBreadth || '');
  const [shadowFreeAreaTotalSqFt, setShadowFreeAreaTotalSqFt] = useState(existingSurvey.shadowFreeAreaTotalSqFt || '');

  const [typeOfRoof, setTypeOfRoof] = useState(existingSurvey.typeOfRoof || p2?.structureRoofTop || 'RCC Flat Slab');
  const [buildingHeight, setBuildingHeight] = useState(existingSurvey.buildingHeight || 'G+1 (20 Feet)');
  const [parapetWallHeightFeet, setParapetWallHeightFeet] = useState(existingSurvey.parapetWallHeightFeet || '');
  const [roofCondition, setRoofCondition] = useState(existingSurvey.roofCondition || 'Good RCC slab');
  const [shadeFreeArea, setShadeFreeArea] = useState<'Yes' | 'No' | ''>(existingSurvey.shadeFreeArea || 'Yes');
  const [structureMaterialType, setStructureMaterialType] = useState(existingSurvey.structureMaterialType || 'HDGI 80 Micron');
  const [structureType, setStructureType] = useState(existingSurvey.structureType || 'Rooftop Ballasted / Anchor');
  const [structureHeight, setStructureHeight] = useState(existingSurvey.structureHeight || 'South: 6 Feet, North: 8 Feet');
  const [structureTiltAngleDegrees, setStructureTiltAngleDegrees] = useState(existingSurvey.structureTiltAngleDegrees || '11 Degrees');
  const [structureFoundation, setStructureFoundation] = useState(existingSurvey.structureFoundation || 'Chemical Anchor Fastener');
  const [craneAccessAvailable, setCraneAccessAvailable] = useState<'Yes' | 'No'>(existingSurvey.craneAccessAvailable || 'No');
  const [waterPressureAvailableForCleaning, setWaterPressureAvailableForCleaning] = useState<'Yes' | 'No'>(existingSurvey.waterPressureAvailableForCleaning || 'Yes');
  const [accessToRoofTop, setAccessToRoofTop] = useState(existingSurvey.accessToRoofTop || 'Staircase');
  const [existingMaterialsOnRoof, setExistingMaterialsOnRoof] = useState(existingSurvey.existingMaterialsOnRoof || 'None');
  const [walkWay, setWalkWay] = useState<'Yes' | 'No' | ''>(existingSurvey.walkWay === true || existingSurvey.walkWay === 'Yes' ? 'Yes' : 'No');
  const [lightingArrestorPosition, setLightingArrestorPosition] = useState(existingSurvey.lightingArrestorPosition || 'Highest point parapet');
  const [notes, setNotes] = useState(existingSurvey.notes || '');

  // Photos, Videos & Documents
  const [mediaSubmission, setMediaSubmission] = useState<SurveyMediaSubmission>(() => {
    if (existingSurvey.mediaSubmission) return existingSurvey.mediaSubmission;
    const initialPhotos = (existingSurvey.photos || lead.surveyDetails?.sitePhotoUrls || []).map((url, idx) => ({
      slot: ((idx % 4) + 1) as 1 | 2 | 3 | 4,
      label: `Photo ${((idx % 4) + 1)}`,
      url,
      storagePath: '',
      fileName: `photo_${idx + 1}.jpg`,
      fileSizeBytes: 0,
      contentType: 'image/jpeg',
      uploadedAt: new Date().toISOString(),
    })).slice(0, 4);

    const initialVideoUrl = existingSurvey.videos?.[0] || (lead.surveyDetails as any)?.siteVideoUrls?.[0];
    const initialVideo = initialVideoUrl ? {
      url: initialVideoUrl,
      storagePath: '',
      fileName: 'video.mp4',
      fileSizeBytes: 0,
      contentType: 'video/mp4',
      uploadedAt: new Date().toISOString(),
    } : undefined;

    return {
      mediaCompleted: initialPhotos.length === 4 && Boolean(initialVideo?.url),
      submittedAt: '',
      submittedBy: '',
      submittedByName: '',
      photos: initialPhotos,
      video: initialVideo,
    };
  });
  const [photos, setPhotos] = useState<string[]>(existingSurvey.photos || lead.surveyDetails?.sitePhotoUrls || []);
  const [videos, setVideos] = useState<string[]>(existingSurvey.videos || (lead.surveyDetails as any)?.siteVideoUrls || []);
  const [documents, setDocuments] = useState(existingSurvey.documents || []);

  const isMediaComplete = (mediaSubmission.photos || []).length === 4 && Boolean(mediaSubmission.video?.url);
  const isSurveyLocked = lead.siteSurveyStatus === 'COMPLETED' || lead.siteSurveyFormStatus === 'COMPLETED';

  // Auto-calculate Shadow Free Area Sq Ft
  useEffect(() => {
    const l = parseFloat(shadowFreeAreaLength);
    const b = parseFloat(shadowFreeAreaBreadth);
    if (!isNaN(l) && !isNaN(b) && l > 0 && b > 0) {
      setShadowFreeAreaTotalSqFt(String(Math.round(l * b)));
    }
  }, [shadowFreeAreaLength, shadowFreeAreaBreadth]);

  // Check local offline draft on mount
  useEffect(() => {
    siteSurveyService.getLocalDraft(lead.id).then((draft) => {
      if (draft && draft.savedAt) {
        setDraftNotice(`Loaded offline draft from ${new Date(draft.savedAt).toLocaleTimeString()}`);
      }
    });
  }, [lead.id]);

  const compileFormData = (): Partial<SiteSurveyChecklistData> => ({
    date: date.trim(),
    location: location.trim(),
    district: district.trim(),
    latitude: latitude.trim(),
    longitude: longitude.trim(),
    gpsAccuracy,
    captureMethod: isManualGps ? 'MANUAL' : 'GPS',
    surveyorName: surveyorName.trim(),
    customerName: customerName.trim(),
    contactNumber: contactNumber.trim(),
    address: address.trim(),
    billingAddress: billingAddress.trim(),
    mailId: mailId.trim(),
    consumerNo: consumerNo.trim(),
    ebRegisteredMobileNo: ebRegisteredMobileNo.trim(),
    sanctionedLoad: sanctionedLoad.trim(),
    existingEbPhase: existingEbPhase.trim(),
    tariffCode: tariffCode.trim(),
    circle: circle.trim(),
    existingEbName: existingEbName.trim(),
    proposedPlantCapacity: proposedPlantCapacity.trim(),
    nameTransfer,
    loadEnhancement,
    htLine,
    ebPhaseEnhancement,
    propertyTaxRecent,
    saleDeed,

    voltageRN: voltageRN.trim(),
    voltageYN: voltageYN.trim(),
    voltageBN: voltageBN.trim(),
    voltageNE: voltageNE.trim(),

    solarPanelMakeWattNumbers: solarPanelMakeWattNumbers.trim(),
    inverterMakeWattNumbers: inverterMakeWattNumbers.trim(),
    solarInverterMountingLocation: solarInverterMountingLocation.trim(),
    acdbMountingLocation: acdbMountingLocation.trim(),
    dcdbMountingLocation: dcdbMountingLocation.trim(),
    solarMeterBoxMountingLocation: solarMeterBoxMountingLocation.trim(),
    noOfEarthPits: noOfEarthPits.trim(),
    distanceArray1ToDcdb: distanceArray1ToDcdb.trim(),
    distanceArray2ToDcdb: distanceArray2ToDcdb.trim(),
    distanceArray3ToDcdb: distanceArray3ToDcdb.trim(),
    distanceArray4ToDcdb: distanceArray4ToDcdb.trim(),
    distanceDcdbToInverter: distanceDcdbToInverter.trim(),
    distanceInverterToAcdb: distanceInverterToAcdb.trim(),
    distanceAcdbToSolarMeter: distanceAcdbToSolarMeter.trim(),
    distanceSolarMeterToMsb: distanceSolarMeterToMsb.trim(),
    distanceStructureToGround: distanceStructureToGround.trim(),
    distanceLaSpikeToGround: distanceLaSpikeToGround.trim(),
    distanceDcSpdToGround: distanceDcSpdToGround.trim(),
    distanceAcSpdToGround: distanceAcSpdToGround.trim(),
    ugCableRequired,
    wifiNetworkStrength: wifiNetworkStrength.trim(),

    shadowFreeAreaLength: shadowFreeAreaLength.trim(),
    shadowFreeAreaBreadth: shadowFreeAreaBreadth.trim(),
    shadowFreeAreaTotalSqFt: shadowFreeAreaTotalSqFt.trim(),
    typeOfRoof: typeOfRoof.trim(),
    roofCondition: roofCondition.trim(),
    buildingHeight: buildingHeight.trim(),
    parapetWallHeightFeet: parapetWallHeightFeet.trim(),
    shadeFreeArea,
    structureMaterialType: structureMaterialType.trim(),
    structureType: structureType.trim(),
    structureHeight: structureHeight.trim(),
    structureTiltAngleDegrees: structureTiltAngleDegrees.trim(),
    structureFoundation: structureFoundation.trim(),
    craneAccessAvailable,
    waterPressureAvailableForCleaning,
    accessToRoofTop: accessToRoofTop.trim(),
    existingMaterialsOnRoof: existingMaterialsOnRoof.trim(),
    walkWay,
    lightingArrestorPosition: lightingArrestorPosition.trim(),
    notes: notes.trim(),

    serviceDetailsPdfId: lead.serviceDetailsPdf?.id,
    serviceDetailsPdfName: lead.serviceDetailsPdf?.fileName,
    averageMonthlyConsumption: averageMonthlyConsumption.trim(),
    totalUnitsConsumed: totalUnitsConsumed.trim(),
    numberOfMonthsConsidered: numberOfMonthsConsidered.trim(),
    solarEligibilityStatus: solarEligibilityStatus.trim(),
    solarEligibilityRemarks: solarEligibilityRemarks.trim(),

    mediaSubmission,
    photos: (mediaSubmission.photos || []).map((p) => p.url),
    videos: mediaSubmission.video?.url ? [mediaSubmission.video.url] : [],
    documents,
  });

  const handleSaveDraft = async () => {
    setSavingDraft(true);
    try {
      const data = compileFormData();
      await siteSurveyService.saveCloudDraft(lead.id, data, currentUser);
      setDraftNotice('Draft saved to cloud & offline cache.');
      setTimeout(() => setDraftNotice(null), 3000);
      Alert.alert('Draft Saved', 'Site Survey progress saved successfully.');
    } catch (err: any) {
      console.error('Failed to save draft:', err);
      Alert.alert('Draft Save Notice', 'Saved to local device cache. Cloud sync will occur when online.');
    } finally {
      setSavingDraft(false);
    }
  };

  const handleFinalSubmit = async () => {
    if (isSurveyLocked && currentUser.role !== 'ADMIN' && currentUser.role !== 'MANAGER') {
      Alert.alert('Survey Locked', 'This site survey has already been submitted and certified. Contact Admin to request revisions.');
      return;
    }

    if (!isMediaComplete) {
      Alert.alert(
        'Mandatory Media Incomplete',
        `Site Survey requires exactly 4 photographs and 1 video before submission.\n\n` +
        `• Photos uploaded: ${(mediaSubmission.photos || []).length} / 4\n` +
        `• Video uploaded: ${mediaSubmission.video?.url ? '1 / 1 (Ready)' : '0 / 1 (Missing)'}\n\n` +
        `Please open the Structural Informations tab and upload all 5 required media files.`
      );
      return;
    }

    const data = compileFormData();
    const validation = siteSurveyService.validateSurvey(data, { isFinalSubmit: true });

    if (!validation.isValid) {
      Alert.alert('Validation Error', validation.errors.join('\n'));
      return;
    }

    setSubmitting(true);
    try {
      const updated = await siteSurveyService.submitSiteSurvey(lead.id, data, currentUser);
      setPreviewOpen(false);
      Alert.alert(
        'Site Survey Certified! ☀️',
        `Site Survey and 5 Media Files (4 Photos + 1 Video) for ${customerName} have been certified and synchronized live to Desktop CRM & Sales.`,
        [
          {
            text: 'Back to Assignment Details',
            style: 'default',
            onPress: () => onSuccess(updated),
          },
        ]
      );
    } catch (err: any) {
      Alert.alert('Submission Error', err.message || 'Failed to submit site survey.');
    } finally {
      setSubmitting(false);
    }
  };

  // Neutral-to-Earth Voltage Safety Threshold
  const vneVal = parseFloat(voltageNE.replace(/[^0-9.]/g, ''));
  const isVneHigh = !isNaN(vneVal) && vneVal >= 3.0;

  return (
    <View style={styles.container}>
      {/* Draft Notification Banner */}
      {draftNotice ? (
        <View style={styles.draftBanner}>
          <Text style={styles.draftText}>{draftNotice}</Text>
        </View>
      ) : null}

      {/* 4-Tab Scrollable Segmented Header Matching Desktop CRM */}
      <ScrollView 
        horizontal 
        showsHorizontalScrollIndicator={false}
        style={styles.tabBar}
        contentContainerStyle={styles.tabBarScroll}
      >
        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'general' ? styles.tabItemActive : null]}
          onPress={() => setActiveTab('general')}
        >
          <Calendar size={14} color={activeTab === 'general' ? '#9333EA' : colors.brand.slate500} style={{ marginRight: 5 }} />
          <Text style={[styles.tabLabel, activeTab === 'general' ? styles.tabLabelActive : null]}>
            General & Connection
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'electrical' ? styles.tabItemActive : null]}
          onPress={() => setActiveTab('electrical')}
        >
          <Zap size={14} color={activeTab === 'electrical' ? '#9333EA' : colors.brand.slate500} style={{ marginRight: 5 }} />
          <Text style={[styles.tabLabel, activeTab === 'electrical' ? styles.tabLabelActive : null]}>
            Electrical Informations
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'solar' ? styles.tabItemActive : null]}
          onPress={() => setActiveTab('solar')}
        >
          <Sun size={14} color={activeTab === 'solar' ? '#9333EA' : colors.brand.slate500} style={{ marginRight: 5 }} />
          <Text style={[styles.tabLabel, activeTab === 'solar' ? styles.tabLabelActive : null]}>
            Solar Plant Informations
          </Text>
        </TouchableOpacity>

        <TouchableOpacity 
          style={[styles.tabItem, activeTab === 'structural' ? styles.tabItemActive : null]}
          onPress={() => setActiveTab('structural')}
        >
          <Building2 size={14} color={activeTab === 'structural' ? '#9333EA' : colors.brand.slate500} style={{ marginRight: 5 }} />
          <Text style={[styles.tabLabel, activeTab === 'structural' ? styles.tabLabelActive : null]}>
            Structural Informations
          </Text>
        </TouchableOpacity>
      </ScrollView>

      {/* EB PDF Connection & Consumption Banner (Matching Desktop CRM Screenshot) */}
      {lead.serviceDetailsPdf && (
        <View style={styles.ebPdfBanner}>
          <View style={styles.ebPdfLeft}>
            <View style={styles.ebPdfIconCircle}>
              <Zap size={15} color="#9333EA" />
            </View>
            <View style={styles.ebPdfTextGroup}>
              <Text style={styles.ebPdfFileName} numberOfLines={1}>
                Electricity Service PDF Attached: {lead.serviceDetailsPdf.fileName}
              </Text>
              <Text style={styles.ebPdfDetailsText} numberOfLines={1}>
                Consumer: <Text style={styles.ebPdfBold}>{consumerNo || '—'}</Text> • Sanctioned: <Text style={styles.ebPdfBold}>{sanctionedLoad || '—'}</Text> • Avg: <Text style={styles.ebPdfPurple}>{averageMonthlyConsumption ? `${averageMonthlyConsumption} Units` : '—'}</Text>
              </Text>
            </View>
          </View>
          <View style={styles.ebPdfBadge}>
            <Text style={styles.ebPdfBadgeText}>
              {solarEligibilityStatus || 'Pending Technical Verification'}
            </Text>
          </View>
        </View>
      )}

      {/* Tab Contents ScrollView with Keyboard Awareness */}
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        style={{ flex: 1 }}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 88 : 0}
      >
        <ScrollView 
          style={styles.formScroll} 
          contentContainerStyle={[styles.formScrollContent, { paddingBottom: 80 }]}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          automaticallyAdjustKeyboardInsets={true}
        >
        
        {/* ========================================================================= */}
        {/* TAB 1: GENERAL & EB CONNECTION */}
        {/* ========================================================================= */}
        {activeTab === 'general' ? (
          <View>
            {/* Installation Site Location (Passed from Sales Order Form) */}
            <View style={styles.siteCoordsCard}>
              <View style={styles.siteCoordsHeader}>
                <View style={styles.siteCoordsTitleRow}>
                  <MapPin size={16} color="#7E22CE" />
                  <Text style={styles.siteCoordsTitle}>Installation Site Coordinates</Text>
                </View>
                <Badge text="From Sales Form" variant="info" />
              </View>

              <Text style={styles.siteCoordsSub}>
                Coordinates and location passed from the initial Sales Order Form. Open directly in Google Maps for turn-by-turn navigation, then complete the survey fields below.
              </Text>

              <View style={styles.siteCoordsDataBox}>
                <View style={styles.siteCoordsRow}>
                  <Text style={styles.siteCoordsLabel}>Latitude:</Text>
                  <Text style={styles.siteCoordsValue}>{latitude || 'Not Captured'}</Text>
                </View>
                <View style={styles.siteCoordsRow}>
                  <Text style={styles.siteCoordsLabel}>Longitude:</Text>
                  <Text style={styles.siteCoordsValue}>{longitude || 'Not Captured'}</Text>
                </View>
                <View style={styles.siteCoordsRow}>
                  <Text style={styles.siteCoordsLabel}>System & DISCOM:</Text>
                  <Text style={styles.siteCoordsValue}>
                    {lead.systemType || 'On-Grid'} • {lead.discomDetails?.discomName || 'TANGEDCO'}
                  </Text>
                </View>
                {(lead.address || lead.city) ? (
                  <View style={styles.siteAddressBlock}>
                    <Text style={styles.siteCoordsLabel}>Site Address:</Text>
                    <Text style={styles.siteCoordsAddressText}>
                      {lead.address || `${lead.city || ''}, ${lead.state || ''}`}
                    </Text>
                  </View>
                ) : null}
              </View>

              {latitude && longitude ? (
                <TouchableOpacity
                  style={styles.siteNavButton}
                  onPress={() => {
                    const url = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${latitude},${longitude}`)}`;
                    Linking.openURL(url).catch((err) => Alert.alert('Map Error', 'Could not open map: ' + (err?.message || 'Unknown error')));
                  }}
                  accessibilityLabel="Navigate to Site via Google Maps"
                >
                  <Navigation size={14} color="#FFFFFF" />
                  <Text style={styles.siteNavButtonText}>Open in Google Maps / Navigate to Site</Text>
                </TouchableOpacity>
              ) : null}
            </View>

            <Card>
              <Text style={styles.cardTitle}>General Site Particulars</Text>
              <TextInput label="Survey Date (YYYY-MM-DD)" value={date} onChangeText={setDate} required />
              <TextInput label="Site Location / Town" value={location} onChangeText={setLocation} required />
              <TextInput label="District" value={district} onChangeText={setDistrict} required />
              <TextInput label="Technical Surveyor Name" value={surveyorName} onChangeText={setSurveyorName} required />
              <TextInput label="Customer Name" value={customerName} onChangeText={setCustomerName} required />
              <TextInput label="Contact Phone Number" value={contactNumber} onChangeText={setContactNumber} keyboardType="phone-pad" required />
              <TextInput label="Installation Physical Address" value={address} onChangeText={setAddress} multiline required />
              <TextInput label="Billing Address" value={billingAddress} onChangeText={setBillingAddress} multiline />
              <TextInput label="Customer Email" value={mailId} onChangeText={setMailId} keyboardType="email-address" />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>TNEB Electricity Connection Details</Text>
              <TextInput label="Consumer Number (12 Digits)" value={consumerNo} onChangeText={setConsumerNo} keyboardType="numeric" required />
              <TextInput label="EB Registered Mobile Number" value={ebRegisteredMobileNo} onChangeText={setEbRegisteredMobileNo} keyboardType="phone-pad" />
              <TextInput label="Sanctioned Load (kW / HP)" value={sanctionedLoad} onChangeText={setSanctionedLoad} required />
              
              {/* Existing EB Phase Dropdown */}
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Existing EB Phase</Text>
                <View style={styles.segmentRow}>
                  {['Single Phase', '3 Phase'].map((ph) => (
                    <TouchableOpacity
                      key={ph}
                      style={[styles.segmentBtn, existingEbPhase === ph ? styles.segmentBtnActive : null]}
                      onPress={() => setExistingEbPhase(ph)}
                    >
                      <Text style={[styles.segmentBtnText, existingEbPhase === ph ? styles.segmentBtnTextActive : null]}>
                        {ph}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput label="Tariff Code" value={tariffCode} onChangeText={setTariffCode} required />
              <TextInput label="EB Distribution Circle / Section" value={circle} onChangeText={setCircle} />
              <TextInput label="Existing Name on EB Bill" value={existingEbName} onChangeText={setExistingEbName} required />
              
              {/* Proposed Plant Capacity (MANDATORY) */}
              <TextInput 
                label="Proposed Plant Capacity (Mandatory)" 
                placeholder="e.g. 4.3 kW" 
                value={proposedPlantCapacity} 
                onChangeText={setProposedPlantCapacity} 
                required 
              />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Site Legal & Discom Pre-requisites</Text>
              
              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Name Transfer Required?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, nameTransfer === v ? styles.miniBtnActive : null]}
                      onPress={() => setNameTransfer(v as any)}
                    >
                      <Text style={[styles.miniBtnText, nameTransfer === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Sanctioned Load Enhancement Needed?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, loadEnhancement === v ? styles.miniBtnActive : null]}
                      onPress={() => setLoadEnhancement(v as any)}
                    >
                      <Text style={[styles.miniBtnText, loadEnhancement === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>High Tension (HT) Line Crossing Site?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, htLine === v ? styles.miniBtnActive : null]}
                      onPress={() => setHtLine(v as any)}
                    >
                      <Text style={[styles.miniBtnText, htLine === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>EB Phase Conversion Needed?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, ebPhaseEnhancement === v ? styles.miniBtnActive : null]}
                      onPress={() => setEbPhaseEnhancement(v as any)}
                    >
                      <Text style={[styles.miniBtnText, ebPhaseEnhancement === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Recent Property Tax Receipt Available?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, propertyTaxRecent === v ? styles.miniBtnActive : null]}
                      onPress={() => setPropertyTaxRecent(v as any)}
                    >
                      <Text style={[styles.miniBtnText, propertyTaxRecent === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Registered Sale Deed Copy Available?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, saleDeed === v ? styles.miniBtnActive : null]}
                      onPress={() => setSaleDeed(v as any)}
                    >
                      <Text style={[styles.miniBtnText, saleDeed === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>
            </Card>
          </View>
        ) : null}

        {/* ========================================================================= */}
        {/* TAB 2: ELECTRICAL INFORMATIONS */}
        {/* ========================================================================= */}
        {activeTab === 'electrical' ? (
          <View>
            <Card>
              <Text style={styles.cardTitle}>Live Electrical Multimeter Measurements</Text>
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', marginTop: 4, marginBottom: 12 }}>
                <AlertTriangle size={15} color={colors.brand.amber600} style={{ marginRight: 6, marginTop: 2, flexShrink: 0 }} />
                <Text style={[styles.nonInventionWarning, { flex: 1, marginTop: 0, marginBottom: 0 }]}>
                  Strict Non-Invention Rule: Do not invent values. If not physically measured with a multimeter, leave blank.
                </Text>
              </View>

              <TextInput 
                label="Red-Neutral Voltage (V_RN)" 
                placeholder="e.g. 230 V" 
                value={voltageRN} 
                onChangeText={setVoltageRN} 
              />
              <TextInput 
                label="Yellow-Neutral Voltage (V_YN)" 
                placeholder="e.g. 230 V" 
                value={voltageYN} 
                onChangeText={setVoltageYN} 
              />
              <TextInput 
                label="Blue-Neutral Voltage (V_BN)" 
                placeholder="e.g. 230 V" 
                value={voltageBN} 
                onChangeText={setVoltageBN} 
              />

              {/* Neutral to Earth Voltage with Safety Threshold Warning */}
              <View style={styles.inputGroup}>
                <TextInput 
                  label="Neutral-to-Earth Voltage (V_NE)" 
                  placeholder="e.g. 1.8 V" 
                  value={voltageNE} 
                  onChangeText={setVoltageNE} 
                />

                {isVneHigh ? (
                  <View style={styles.safetyAlertCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
                      <AlertTriangle size={16} color={colors.status.rose} style={{ marginRight: 6 }} />
                      <Text style={styles.safetyAlertTitle}>CRITICAL GROUNDING ALERT</Text>
                    </View>
                    <Text style={styles.safetyAlertText}>
                      Neutral-to-Earth Voltage ({voltageNE}) is ≥ 3.0V (threshold: 3.0V). High earthing resistance detected. Grounding enhancement or dedicated chemical earthing pit required prior to inverter commissioning.
                    </Text>
                  </View>
                ) : voltageNE ? (
                  <View style={styles.safetyPassCard}>
                    <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                      <CheckCircle size={15} color={colors.status.emerald} style={{ marginRight: 6 }} />
                      <Text style={styles.safetyPassText}>Grounding Normal: V_NE is within safe limit (&lt; 3.0V)</Text>
                    </View>
                  </View>
                ) : null}
              </View>
            </Card>
          </View>
        ) : null}

        {/* ========================================================================= */}
        {/* TAB 3: SOLAR PLANT & HARDWARE CABLE DISTANCES */}
        {/* ========================================================================= */}
        {activeTab === 'solar' ? (
          <View>
            <Card>
              <Text style={styles.cardTitle}>Solar Equipment Hardware Ratings</Text>
              <TextInput 
                label="Solar Panel Make, Watts & Nos" 
                placeholder="e.g. DCR Mono Bifacial 540W - 8 Nos" 
                value={solarPanelMakeWattNumbers} 
                onChangeText={setSolarPanelMakeWattNumbers} 
              />
              <TextInput 
                label="Inverter Make & Capacity" 
                placeholder="e.g. Deye 5kW On-Grid 3-Phase" 
                value={inverterMakeWattNumbers} 
                onChangeText={setInverterMakeWattNumbers} 
              />
              <TextInput 
                label="Inverter Mounting Location" 
                placeholder="e.g. Staircase head room wall" 
                value={solarInverterMountingLocation} 
                onChangeText={setSolarInverterMountingLocation} 
              />
              <TextInput 
                label="ACDB Mounting Location" 
                placeholder="e.g. Near Inverter / Wall mount" 
                value={acdbMountingLocation} 
                onChangeText={setAcdbMountingLocation} 
              />
              <TextInput 
                label="DCDB Mounting Location" 
                placeholder="e.g. Underneath solar array column" 
                value={dcdbMountingLocation} 
                onChangeText={setDcdbMountingLocation} 
              />
              <TextInput 
                label="Solar Bi-directional Meter Box Location" 
                placeholder="e.g. Main EB Meter board ground floor" 
                value={solarMeterBoxMountingLocation} 
                onChangeText={setSolarMeterBoxMountingLocation} 
              />
              <TextInput 
                label="Number of Dedicated Earth Pits" 
                placeholder="Default: 3" 
                value={noOfEarthPits} 
                onChangeText={setNoOfEarthPits} 
                keyboardType="numeric" 
              />
            </Card>

            <Card>
              <Text style={styles.cardTitle}>Cable Runs & Physical Distances (Metres)</Text>
              <TextInput label="Array 1 to DCDB Distance (Mtrs)" value={distanceArray1ToDcdb} onChangeText={setDistanceArray1ToDcdb} keyboardType="numeric" />
              <TextInput label="Array 2 to DCDB Distance (Mtrs)" value={distanceArray2ToDcdb} onChangeText={setDistanceArray2ToDcdb} keyboardType="numeric" />
              <TextInput label="Array 3 to DCDB Distance (Mtrs)" value={distanceArray3ToDcdb} onChangeText={setDistanceArray3ToDcdb} keyboardType="numeric" />
              <TextInput label="Array 4 to DCDB Distance (Mtrs)" value={distanceArray4ToDcdb} onChangeText={setDistanceArray4ToDcdb} keyboardType="numeric" />
              <TextInput label="DCDB to Inverter Distance (Mtrs)" value={distanceDcdbToInverter} onChangeText={setDistanceDcdbToInverter} keyboardType="numeric" />
              <TextInput label="Inverter to ACDB Distance (Mtrs)" value={distanceInverterToAcdb} onChangeText={setDistanceInverterToAcdb} keyboardType="numeric" />
              <TextInput label="ACDB to Solar Meter Distance (Mtrs)" value={distanceAcdbToSolarMeter} onChangeText={setDistanceAcdbToSolarMeter} keyboardType="numeric" />
              <TextInput label="Solar Meter to Main MSB (Mtrs)" value={distanceSolarMeterToMsb} onChangeText={setDistanceSolarMeterToMsb} keyboardType="numeric" />
              <TextInput label="Structure to Ground (Earthing Mtrs)" value={distanceStructureToGround} onChangeText={setDistanceStructureToGround} keyboardType="numeric" />
              <TextInput label="Lightning Arrester Spike to Ground (Mtrs)" value={distanceLaSpikeToGround} onChangeText={setDistanceLaSpikeToGround} keyboardType="numeric" />
              <TextInput label="DC SPD to Ground (Mtrs)" value={distanceDcSpdToGround} onChangeText={setDistanceDcSpdToGround} keyboardType="numeric" />
              <TextInput label="AC SPD to Ground (Mtrs)" value={distanceAcSpdToGround} onChangeText={setDistanceAcSpdToGround} keyboardType="numeric" />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Underground (UG) Cable Trenching Required?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, ugCableRequired === v ? styles.miniBtnActive : null]}
                      onPress={() => setUgCableRequired(v as any)}
                    >
                      <Text style={[styles.miniBtnText, ugCableRequired === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput 
                label="Inverter Site WiFi Signal Strength" 
                placeholder="e.g. Good (4 Bars) / Dongle Required" 
                value={wifiNetworkStrength} 
                onChangeText={setWifiNetworkStrength} 
              />
            </Card>
          </View>
        ) : null}

        {/* ========================================================================= */}
        {/* TAB 4: STRUCTURAL & ROOFTOP FEASIBILITY */}
        {/* ========================================================================= */}
        {activeTab === 'structural' ? (
          <View>
            <Card>
              <Text style={styles.cardTitle}>Rooftop Dimensions & Shadow Analysis</Text>
              
              <View style={styles.dimensionRow}>
                <View style={styles.dimBox}>
                  <Text style={styles.dimLabel}>Length (Feet)</Text>
                  <NativeInput
                    style={styles.dimInput}
                    placeholder="e.g. 35"
                    placeholderTextColor={colors.brand.slate400}
                    value={shadowFreeAreaLength}
                    onChangeText={setShadowFreeAreaLength}
                    keyboardType="numeric"
                  />
                </View>
                <View style={styles.dimBox}>
                  <Text style={styles.dimLabel}>Breadth (Feet)</Text>
                  <NativeInput
                    style={styles.dimInput}
                    placeholder="e.g. 20"
                    placeholderTextColor={colors.brand.slate400}
                    value={shadowFreeAreaBreadth}
                    onChangeText={setShadowFreeAreaBreadth}
                    keyboardType="numeric"
                  />
                </View>
              </View>

              <View style={styles.sqftDisplayBox}>
                <Text style={styles.sqftLabel}>Total Shadow-Free Area:</Text>
                <Text style={styles.sqftValue}>
                  {shadowFreeAreaTotalSqFt ? `${shadowFreeAreaTotalSqFt} Sq Ft` : 'Enter dimensions above'}
                </Text>
              </View>

              <TextInput label="Type of Roof" value={typeOfRoof} onChangeText={setTypeOfRoof} required />
              <TextInput label="Roof Condition" value={roofCondition} onChangeText={setRoofCondition} required />
              <TextInput label="Building Height" value={buildingHeight} onChangeText={setBuildingHeight} required />
              <TextInput label="Parapet Wall Height (Feet)" value={parapetWallHeightFeet} onChangeText={setParapetWallHeightFeet} keyboardType="numeric" />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>100% Shadow-Free Area Confirmed?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, shadeFreeArea === v ? styles.miniBtnActive : null]}
                      onPress={() => setShadeFreeArea(v as any)}
                    >
                      <Text style={[styles.miniBtnText, shadeFreeArea === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput label="Structure Material Type" value={structureMaterialType} onChangeText={setStructureMaterialType} required />
              <TextInput label="Mounting Structure Type" value={structureType} onChangeText={setStructureType} required />
              <TextInput label="Structure Height Clearance" value={structureHeight} onChangeText={setStructureHeight} />
              <TextInput label="Optimal Tilt Angle" value={structureTiltAngleDegrees} onChangeText={setStructureTiltAngleDegrees} />
              <TextInput label="Foundation / Fastening Type" value={structureFoundation} onChangeText={setStructureFoundation} />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Hydraulic Crane Access Available?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, craneAccessAvailable === v ? styles.miniBtnActive : null]}
                      onPress={() => setCraneAccessAvailable(v as any)}
                    >
                      <Text style={[styles.miniBtnText, craneAccessAvailable === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Water Tap Pressure for Panel Cleaning?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, waterPressureAvailableForCleaning === v ? styles.miniBtnActive : null]}
                      onPress={() => setWaterPressureAvailableForCleaning(v as any)}
                    >
                      <Text style={[styles.miniBtnText, waterPressureAvailableForCleaning === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput label="Access to Rooftop" value={accessToRoofTop} onChangeText={setAccessToRoofTop} required />
              <TextInput label="Existing Obstacles / Materials on Roof" value={existingMaterialsOnRoof} onChangeText={setExistingMaterialsOnRoof} />

              <View style={styles.toggleRow}>
                <Text style={styles.toggleLabel}>Elevated Walkway Platform Required?</Text>
                <View style={styles.miniSegment}>
                  {['No', 'Yes'].map(v => (
                    <TouchableOpacity 
                      key={v} 
                      style={[styles.miniBtn, walkWay === v ? styles.miniBtnActive : null]}
                      onPress={() => setWalkWay(v as any)}
                    >
                      <Text style={[styles.miniBtnText, walkWay === v ? styles.miniBtnTextActive : null]}>{v}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
              </View>

              <TextInput label="Lightning Arrester Optimal Position" value={lightingArrestorPosition} onChangeText={setLightingArrestorPosition} />
              <TextInput label="Engineer Site Notes & Feasibility Remarks" value={notes} onChangeText={setNotes} multiline />
            </Card>

            {/* Dedicated Mandatory 4 Photos + 1 Video Capture Section */}
            <SurveyPhotoCapture
              leadId={lead.id}
              surveyId={lead.siteSurveyId || `survey_${lead.id}`}
              mediaSubmission={mediaSubmission}
              onMediaSubmissionChange={setMediaSubmission}
              photos={photos}
              onPhotosChange={setPhotos}
              videos={videos}
              onVideosChange={setVideos}
              documents={documents}
              onDocumentsChange={setDocuments}
            />
          </View>
        ) : null}

        {/* Desktop-Matched 3-Button Footer Actions */}
        <View style={styles.actionButtonsStrip}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={() => router.back()}
            disabled={savingDraft || submitting}
          >
            <Text style={styles.cancelBtnText}>Cancel</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.saveDraftBtn}
            onPress={handleSaveDraft}
            disabled={savingDraft || submitting}
          >
            <Save size={14} color="#B45309" style={{ marginRight: 5 }} />
            <Text style={styles.saveDraftBtnText}>
              {savingDraft ? 'Saving...' : 'Save Draft'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.validateCompleteBtn, 
              (!isMediaComplete || submitting) ? { opacity: 0.85, backgroundColor: isMediaComplete ? '#9333EA' : '#64748B' } : null
            ]}
            onPress={() => setPreviewOpen(true)}
            disabled={savingDraft || submitting}
          >
            <Text style={styles.validateCompleteBtnText}>
              {isMediaComplete ? 'Validate & Complete' : `Media Pending (${(mediaSubmission.photos || []).length}/4 Photos • ${mediaSubmission.video?.url ? '1/1' : '0/1'} Video)`}
            </Text>
          </TouchableOpacity>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>

      {/* ========================================================================= */}
      {/* SURVEY PREVIEW MODAL */}
      {/* ========================================================================= */}
      <Modal visible={previewOpen} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Site Survey Summary Verification</Text>
              <TouchableOpacity onPress={() => setPreviewOpen(false)} style={styles.modalCloseBtn}>
                <X size={18} color={colors.brand.slate600} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalBody}>
              <Text style={styles.previewSection}>Customer & Location</Text>
              <Text style={styles.previewLine}>• Customer: <Text style={styles.bold}>{customerName}</Text></Text>
              <Text style={styles.previewLine}>• Consumer #: <Text style={styles.bold}>{consumerNo}</Text></Text>
              <Text style={styles.previewLine}>• Proposed Capacity: <Text style={styles.boldAmber}>{proposedPlantCapacity || 'NOT SPECIFIED'}</Text></Text>
              <Text style={styles.previewLine}>• Coordinates: {latitude && longitude ? `${latitude}, ${longitude}` : 'Not Captured'}</Text>
              <Text style={styles.previewLine}>• Address: {address}</Text>

              <Text style={styles.previewSection}>Electrical Telemetry</Text>
              <Text style={styles.previewLine}>• Phase: {existingEbPhase}</Text>
              <Text style={styles.previewLine}>• Voltages: RN: {voltageRN || '—'} | YN: {voltageYN || '—'} | BN: {voltageBN || '—'}</Text>
              <Text style={[styles.previewLine, isVneHigh ? styles.roseText : null]}>
                • Neutral-Earth: {voltageNE || '—'} {isVneHigh ? '(Exceeds 3.0V Safety Limit)' : ''}
              </Text>

              <Text style={styles.previewSection}>Structural & Roof</Text>
              <Text style={styles.previewLine}>• Roof: {typeOfRoof} ({roofCondition})</Text>
              <Text style={styles.previewLine}>• Shadow Free Area: {shadowFreeAreaTotalSqFt || '0'} Sq Ft</Text>
              <Text style={styles.previewLine}>• Structure: {structureMaterialType} ({structureTiltAngleDegrees})</Text>

              <Text style={styles.previewSection}>Survey Media Verification (4 Photos + 1 Video)</Text>
              <Text style={styles.previewLine}>
                • Photographs: <Text style={(mediaSubmission.photos || []).length === 4 ? styles.emeraldText : styles.boldAmber}>
                  {(mediaSubmission.photos || []).length}/4 Uploaded {(mediaSubmission.photos || []).length === 4 ? '✓' : '(4 Required)'}
                </Text>
              </Text>
              <Text style={styles.previewLine}>
                • Walk-Around Video: <Text style={mediaSubmission.video?.url ? styles.emeraldText : styles.boldAmber}>
                  {mediaSubmission.video?.url ? '1/1 Uploaded (Verified ✓)' : '0/1 (Missing - 1 Required)'}
                </Text>
              </Text>

              {!isMediaComplete ? (
                <View style={styles.mediaWarningBox}>
                  <AlertCircle size={14} color="#B45309" style={{ marginRight: 6 }} />
                  <Text style={styles.mediaWarningText}>
                    Submission is locked: You must upload all 4 photos and 1 video before certifying this survey.
                  </Text>
                </View>
              ) : null}
            </ScrollView>

            <View style={styles.modalFooter}>
              <Button
                title="Edit Details"
                variant="outline"
                size="md"
                onPress={() => setPreviewOpen(false)}
                style={{ flex: 1 }}
              />
              <Button
                title={isMediaComplete ? "Confirm & Certify" : "Media Incomplete"}
                variant="primary"
                size="md"
                loading={submitting}
                disabled={!isMediaComplete || submitting}
                onPress={handleFinalSubmit}
                style={{ flex: 1.5, opacity: isMediaComplete ? 1 : 0.6 }}
              />
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  draftBanner: {
    backgroundColor: colors.brand.amber100,
    paddingVertical: 6,
    paddingHorizontal: 16,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.amber500,
    alignItems: 'center',
  },
  draftText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  tabBar: {
    backgroundColor: colors.brand.white,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    flexGrow: 0,
    height: 48,
  },
  tabBarScroll: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    height: 48,
  },
  tabItem: {
    height: 48,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderBottomWidth: 2.5,
    borderBottomColor: 'transparent',
  },
  tabItemActive: {
    borderBottomColor: '#9333EA',
  },
  tabLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate500,
  },
  tabLabelActive: {
    color: '#9333EA',
    fontWeight: '700',
  },
  ebPdfBanner: {
    backgroundColor: '#FAF5FF',
    borderBottomWidth: 1,
    borderBottomColor: '#E9D5FF',
    paddingHorizontal: 14,
    paddingVertical: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  ebPdfLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
    gap: 8,
  },
  ebPdfIconCircle: {
    width: 28,
    height: 28,
    borderRadius: radius.full,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  ebPdfTextGroup: {
    flex: 1,
  },
  ebPdfFileName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  ebPdfDetailsText: {
    fontSize: 10,
    color: colors.brand.slate600,
    marginTop: 1,
  },
  ebPdfBold: {
    fontWeight: '700',
    color: colors.brand.slate800,
  },
  ebPdfPurple: {
    fontWeight: '700',
    color: '#7E22CE',
  },
  ebPdfBadge: {
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: radius.sm,
  },
  ebPdfBadgeText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#92400E',
  },
  formScroll: {
    flex: 1,
  },
  formScrollContent: {
    padding: 14,
    paddingBottom: 48,
  },
  cardTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
    paddingBottom: 6,
  },
  nonInventionWarning: {
    fontSize: 11,
    color: colors.brand.amber600,
    backgroundColor: colors.brand.amber50,
    padding: 8,
    borderRadius: 6,
    marginBottom: 12,
    lineHeight: 16,
  },
  inputGroup: {
    marginBottom: 12,
  },
  inputLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
    marginBottom: 6,
  },
  segmentRow: {
    flexDirection: 'row',
    gap: 8,
  },
  segmentBtn: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    paddingVertical: 9,
    borderRadius: 8,
    alignItems: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.brand.navy900,
    borderColor: colors.brand.navy900,
  },
  segmentBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
  },
  segmentBtnTextActive: {
    color: colors.brand.white,
    fontWeight: '700',
  },
  toggleRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
  },
  toggleLabel: {
    fontSize: 12,
    color: colors.brand.slate700,
    fontWeight: '500',
    flex: 1,
    paddingRight: 8,
  },
  miniSegment: {
    flexDirection: 'row',
    gap: 4,
  },
  miniBtn: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    backgroundColor: colors.brand.slate100,
  },
  miniBtnActive: {
    backgroundColor: colors.brand.navy900,
  },
  miniBtnText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  miniBtnTextActive: {
    color: colors.brand.white,
    fontWeight: '700',
  },
  safetyAlertCard: {
    backgroundColor: colors.status.roseBg,
    borderColor: colors.status.rose,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
    marginTop: 6,
  },
  safetyAlertTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.status.rose,
    marginBottom: 4,
  },
  safetyAlertText: {
    fontSize: 11,
    color: colors.status.rose,
    lineHeight: 16,
  },
  safetyPassCard: {
    backgroundColor: colors.status.emeraldBg,
    padding: 8,
    borderRadius: 6,
    marginTop: 6,
  },
  safetyPassText: {
    fontSize: 11,
    color: colors.status.emerald,
    fontWeight: '700',
  },
  dimensionRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 8,
  },
  dimBox: {
    flex: 1,
  },
  dimLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
    marginBottom: 4,
  },
  dimInput: {
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
    fontSize: 13,
    color: colors.brand.slate900,
  },
  sqftDisplayBox: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    backgroundColor: colors.brand.slate100,
    padding: 10,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  sqftLabel: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
  },
  sqftValue: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  actionButtonsStrip: {
    marginTop: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  cancelBtn: {
    paddingVertical: 12,
    paddingHorizontal: 14,
    borderRadius: radius.md,
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cancelBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.slate600,
  },
  saveDraftBtn: {
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 12,
    borderRadius: radius.md,
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    alignItems: 'center',
    justifyContent: 'center',
  },
  saveDraftBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#B45309',
  },
  validateCompleteBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    paddingHorizontal: 10,
    borderRadius: radius.md,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  validateCompleteBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.white,
  },
  draftBtn: {
    width: '100%',
  },
  previewBtn: {
    width: '100%',
  },
  submitBtn: {
    width: '100%',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.6)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    maxHeight: '85%',
    padding: 18,
    shadowColor: colors.brand.slate900,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    elevation: 6,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    paddingBottom: 10,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  modalCloseBtn: {
    padding: 4,
  },
  modalCloseText: {
    fontSize: 16,
    color: colors.brand.slate400,
    fontWeight: '700',
  },
  modalBody: {
    marginBottom: 14,
  },
  previewSection: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.brand.amber600,
    textTransform: 'uppercase',
    marginTop: 10,
    marginBottom: 4,
  },
  previewLine: {
    fontSize: 12,
    color: colors.brand.slate700,
    lineHeight: 18,
  },
  bold: {
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  boldAmber: {
    fontWeight: '800',
    color: colors.brand.amber600,
  },
  roseText: {
    color: colors.status.rose,
    fontWeight: '700',
  },
  emeraldText: {
    color: '#15803D',
    fontWeight: '800',
  },
  mediaWarningBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FCD34D',
    borderRadius: 8,
    padding: 10,
    marginTop: 10,
  },
  mediaWarningText: {
    fontSize: 11,
    color: '#92400E',
    fontWeight: '700',
    flex: 1,
    lineHeight: 16,
  },
  modalFooter: {
    flexDirection: 'row',
    gap: 8,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
    paddingTop: 12,
  },
  siteCoordsCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1.5,
    borderColor: '#D8B4FE',
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  siteCoordsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
  },
  siteCoordsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flex: 1,
    flexShrink: 1,
  },
  siteCoordsTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#581C87',
    flexShrink: 1,
  },
  siteCoordsSub: {
    fontSize: 11,
    color: '#6B21A8',
    marginBottom: 10,
    lineHeight: 16,
  },
  siteCoordsDataBox: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    padding: 10,
    marginBottom: 10,
  },
  siteCoordsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 3.5,
  },
  siteCoordsLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  siteCoordsValue: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate900,
    fontFamily: Platform.OS === 'ios' ? 'Menlo' : 'monospace',
  },
  siteAddressBlock: {
    paddingVertical: 5,
    borderTopWidth: 1,
    borderTopColor: '#F3E8FF',
    marginTop: 3,
    gap: 3,
  },
  siteCoordsAddressText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate900,
    lineHeight: 16,
    flexWrap: 'wrap',
  },
  siteNavButton: {
    backgroundColor: '#7E22CE',
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  siteNavButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '800',
  },
});
