import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  TouchableOpacity,
  useWindowDimensions,
  Alert,
  ActivityIndicator,
  Share,
  Platform,
  StatusBar
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Quotation } from '../../types';
import { quotationPdfService, formatINR } from '../../services/quotationPdfService';
import { colors } from '../../config/theme';
import { sanitizeLeadNumber, sanitizeText } from '../../utils/sanitizer';
import { X, AlertTriangle, Download, MessageSquare, Lock, Send, XCircle, CheckCircle, Edit3 } from 'lucide-react-native';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';

// Asset references for the official 5-page template
const page1Asset = require('../../../assets/quotation-template/page1.jpg');
const page2Asset = require('../../../assets/quotation-template/page2.jpg');
const page3Asset = require('../../../assets/quotation-template/page3.jpg');
const page4Asset = require('../../../assets/quotation-template/page4.jpg');
const page5Asset = require('../../../assets/quotation-template/page5.jpg');

export interface QuotationFivePageViewerProps {
  quotation: Quotation;
  onClose?: () => void;
  onApprove?: () => Promise<void> | void;
  onReject?: () => Promise<void> | void;
  onSubmitForApproval?: () => Promise<void> | void;
  onEdit?: () => void;
  onRecordAcceptance?: () => void;
  currentUserRole?: string;
  initialPage?: number; // 0 for all pages, 1..5 for specific
}

export const QuotationFivePageViewer: React.FC<QuotationFivePageViewerProps> = ({
  quotation,
  onClose,
  onApprove,
  onReject,
  onSubmitForApproval,
  onEdit,
  onRecordAcceptance,
  currentUserRole,
  initialPage = 0,
}) => {
  const { width: windowWidth } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const [activeTab, setActiveTab] = useState<number>(initialPage);
  const [zoomLevel, setZoomLevel] = useState<number>(1.0);
  const [downloading, setDownloading] = useState(false);
  const [sharing, setSharing] = useState(false);
  const [cachedLocalUri, setCachedLocalUri] = useState<string | null>(null);

  // Guarantee header sits safely below status bar, notch and battery indicator
  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 20
  );

  const isAdmin = currentUserRole?.toUpperCase() === 'ADMIN' || 
                  currentUserRole?.toUpperCase() === 'MANAGER' || 
                  currentUserRole?.toUpperCase() === 'SUPER_ADMIN';

  // Responsive page width and height calculation (aspect ratio 682 x 1024)
  const baseWidth = Math.min(windowWidth - 32, 540);
  const pageWidth = Math.round(baseWidth * zoomLevel);
  const pageHeight = Math.round((pageWidth * 1024) / 682);
  const fontScale = pageWidth / 682;

  // Extracted customer & financial data
  const customerName = sanitizeText(quotation.customerName || 'Customer');
  const customerPhone = quotation.customerPhone || 'N/A';
  const customerEmail = quotation.customerEmail || '—';
  const town = quotation.town || quotation.customerAddress || 'Coimbatore, Tamil Nadu';
  const consumerNumber = quotation.consumerNumber || '095780101519';
  const plantSize = quotation.plantSize || `${quotation.proposedCapacityKw || 5} kW`;
  // Clean capacity number to avoid duplicate "kW kW" collisions on pre-printed template
  const capacityKw = plantSize.replace(/[^0-9.]/g, '') || `${quotation.proposedCapacityKw || 5}`;
  const structureType = quotation.structureType || 'GI Mounting Structure';
  const solarType = quotation.solarType || 'On-Grid Subsidy Solar Power Plant';
  const phase = quotation.phase || '3 Phase, 10 KW';

  const subtotal = quotation.subtotal || quotation.taxableAmount || (quotation.grandTotal ? Math.round(quotation.grandTotal / 1.138) : 0);
  const ebCharge = quotation.ebCharge || 0;
  const grandTotal = quotation.grandTotal || 0;
  const nationalSubsidy = quotation.nationalSubsidy !== undefined ? quotation.nationalSubsidy : (quotation.subsidyAmountEstimated || 78000);
  const stateSubsidy = quotation.stateSubsidy || 0;
  const netCost = quotation.netCost !== undefined ? quotation.netCost : Math.max(0, grandTotal - (nationalSubsidy + stateSubsidy));

  // Dynamic Company, Contact, Location & Bank details
  const quotationLocation = quotation.quotationLocation || 'COIMBATORE';
  const companyName = quotation.companyName || 'VIDEEP SOLAR SYSTEMS';
  const companyAddress = quotation.companyAddress || 'SARAVANAMPATTI, COIMBATORE, TAMIL NADU';
  const companyGstin = quotation.companyGstin || '33AWHPJ4746N1Z6';
  const contactPerson = quotation.contactPerson || 'BALRAVI';
  const contactDesignation = quotation.contactDesignation || 'Operations Head';
  const contactPhone = quotation.contactPhone || '99244010555';
  const secondaryPhone = quotation.secondaryPhone || '7010024251';
  const contactEmail = quotation.contactEmail || 'BALRAVI.OPERATIONS@VIDEEPSOLAR.COM';

  const bankAccountName = quotation.bankAccountName || 'VIDEEP SOLAR SYSTEMS';
  const bankAccountNumber = quotation.bankAccountNumber || '1748010000000750';
  const bankName = quotation.bankName || 'KARUR VYSYA BANK';
  const bankIfscCode = quotation.bankIfscCode || 'KVBL0001748';
  const bankBranch = quotation.bankBranch || 'SARAVANAMPATTI, COIMBATORE';

  const normPhone = (contactPhone || '').replace(/\D/g, '');
  const isCoimbatorePhone = !normPhone || normPhone.endsWith('99244010555') || normPhone === '99244010555';

  const isDefaultCoimbatore = (quotationLocation.toUpperCase() === 'COIMBATORE') &&
    bankAccountNumber === '1748010000000750' &&
    bankIfscCode === 'KVBL0001748' &&
    companyGstin === '33AWHPJ4746N1Z6' &&
    isCoimbatorePhone;

  const approvedBy = quotation.approvedBy || 'BALRAVI';
  const managingDirector = quotation.managingDirector || 'K JEYANTHI';
  const managingDirectorPhone = quotation.managingDirectorPhone || '7010128898';

  // BOM quantities & Page 3 overrides
  const p3 = quotation.page3ProductDetails;
  const p3Quantities = p3?.quantities;

  const moduleItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('module') || it.productName?.toLowerCase().includes('panel')
  );
  const modulesQty = p3?.solarModules?.quantity || moduleItem?.quantity || 7;

  const inverterItem = quotation.items?.find((it) =>
    it.productName?.toLowerCase().includes('inverter')
  );
  const inverterQty = p3?.solarInverter?.quantity || inverterItem?.quantity || 1;

  // Handlers
  const handleZoomIn = () => setZoomLevel((prev) => Math.min(prev + 0.2, 1.8));
  const handleZoomOut = () => setZoomLevel((prev) => Math.max(prev - 0.2, 0.7));
  const handleResetZoom = () => setZoomLevel(1.0);

  const handleDownloadPdf = async () => {
    setDownloading(true);
    try {
      const res = await quotationPdfService.generateFivePageQuotationPdf(quotation);
      setCachedLocalUri(res.localUri);
      Alert.alert(
        'PDF Saved Successfully',
        `Official 5-page proposal generated:\n\nFile: ${res.fileName}\nPath: ${res.localUri}`,
        [{ text: 'OK' }]
      );
    } catch (err: any) {
      Alert.alert('Download Failed', err.message || 'Could not generate quotation PDF.');
    } finally {
      setDownloading(false);
    }
  };

  const handleShareProposal = async () => {
    // Non-negotiable strict check: Quotation must be APPROVED before sharing to client
    if (quotation.status !== 'APPROVED' && quotation.status !== 'ACCEPTED') {
      Alert.alert(
        'Proposal Locked for Sharing',
        `Quotation ${quotation.quotationNumber} is currently in '${quotation.status}' status.\n\nStrict Videep Policy: Proposals cannot be sent to customers until authorized by the Administrator.`,
        [{ text: 'Understood' }]
      );
      return;
    }

    setSharing(true);
    try {
      let uri = cachedLocalUri;
      if (!uri) {
        const res = await quotationPdfService.generateFivePageQuotationPdf(quotation);
        uri = res.localUri;
        setCachedLocalUri(uri);
      }
      await quotationPdfService.shareQuotationPdf(uri, quotation);
    } catch (err: any) {
      Alert.alert('Sharing Error', err.message || 'Failed to share quotation.');
    } finally {
      setSharing(false);
    }
  };

  const getStatusBadge = () => {
    switch (quotation.status) {
      case 'APPROVED':
      case 'ACCEPTED':
        return <Badge label="APPROVED BY ADMIN" variant="success" />;
      case 'CHANGES_REQUESTED':
      case 'REJECTED':
        return <Badge label="CHANGES REQUESTED" variant="danger" />;
      default:
        return <Badge label="AWAITING ADMIN APPROVAL" variant="warning" />;
    }
  };

  const shouldShowPage = (p: number) => activeTab === 0 || activeTab === p;

  return (
    <View style={styles.container}>
      {/* 1. Header Toolbar (Safely Positioned Below Battery & Status Bar) */}
      <View style={[styles.header, { paddingTop: topSafeInset + 6 }]}>
        <View style={styles.headerLeft}>
          <Text style={styles.headerTitle}>Official 5-Page Solar Proposal</Text>
          <View style={styles.refRow}>
            <Text style={styles.refText}>REF: {quotation.quotationNumber}</Text>
            {quotation.version && quotation.version > 1 && (
              <View style={styles.versionPill}>
                <Text style={styles.versionPillText}>v{quotation.version}</Text>
              </View>
            )}
            <View style={{ marginLeft: 8 }}>{getStatusBadge()}</View>
          </View>
        </View>

        {onClose && (
          <TouchableOpacity onPress={onClose} style={styles.closeBtn} accessibilityLabel="Close Viewer">
            <X size={18} color="#0f172a" />
          </TouchableOpacity>
        )}
      </View>

      {/* 2. Page Selector & Zoom Toolbar */}
      <View style={styles.controlsBar}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.tabsScroll}>
          {[
            { id: 0, label: 'All Pages' },
            { id: 1, label: '1. Cover & Price' },
            { id: 2, label: '2. Warranty' },
            { id: 3, label: '3. Equipment BOM' },
            { id: 4, label: '4. Commercial' },
            { id: 5, label: '5. Bank & QR' },
          ].map((tab) => (
            <TouchableOpacity
              key={tab.id}
              style={[styles.tabPill, activeTab === tab.id && styles.tabPillActive]}
              onPress={() => setActiveTab(tab.id)}
            >
              <Text style={[styles.tabPillText, activeTab === tab.id && styles.tabPillTextActive]}>
                {tab.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>

        <View style={styles.zoomControls}>
          <TouchableOpacity onPress={handleZoomOut} style={styles.zoomBtn}>
            <Text style={styles.zoomBtnText}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleResetZoom} style={styles.zoomLevelBtn}>
            <Text style={styles.zoomLevelText}>{Math.round(zoomLevel * 100)}%</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={handleZoomIn} style={styles.zoomBtn}>
            <Text style={styles.zoomBtnText}>+</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* 2.5 Rejection Remarks Alert Banner */}
      {(quotation.status === 'CHANGES_REQUESTED' || quotation.status === 'REJECTED') &&
        (quotation.approvalRemarks || quotation.rejectionReason) && (
          <View style={styles.rejectionBanner}>
            <View style={{ flexDirection: 'row', alignItems: 'center', marginBottom: 4 }}>
              <AlertTriangle size={15} color="#ef4444" style={{ marginRight: 6 }} />
              <Text style={styles.rejectionBannerTitle}>Administrator Feedback & Revision Notes:</Text>
            </View>
            <Text style={styles.rejectionBannerText}>
              "{quotation.approvalRemarks || quotation.rejectionReason}"
            </Text>
            {quotation.rejectedByName && (
              <Text style={styles.rejectionAuthorText}>
                Reviewer: {quotation.rejectedByName} • {quotation.rejectedAt ? new Date(quotation.rejectedAt).toLocaleDateString() : ''}
              </Text>
            )}
          </View>
        )}

      {/* 3. High-Fidelity Document Canvas Area */}
      <ScrollView
        style={styles.documentViewport}
        contentContainerStyle={styles.documentScrollContent}
        showsVerticalScrollIndicator={true}
      >
        {/* =========================================================================
            PAGE 1: COVER, CUSTOMER DETAILS & FINANCIAL BREAKDOWN
            ========================================================================= */}
        {shouldShowPage(1) && (
          <View style={[styles.pageWrapper, { width: pageWidth, height: pageHeight }]}>
            <Image source={page1Asset} style={styles.pageImage} resizeMode="cover" />

            {/* Quotation Reference Badge (Top Right Sub-header) */}
            <View
              style={[
                styles.overlayRefBadge,
                {
                  top: '2.2%',
                  right: '4%',
                  paddingHorizontal: 8 * fontScale,
                  paddingVertical: 2 * fontScale,
                },
              ]}
            >
              <Text style={[styles.refBadgeText, { fontSize: Math.max(8, 10 * fontScale) }]}>
                REF: {quotation.quotationNumber}
                {quotation.version && quotation.version > 1 ? ` (v${quotation.version})` : ''}
              </Text>
            </View>

            {/* CUSTOMER DETAILS TABLE OVERLAYS (9 Rows at Left 44.5%, Width 51%) */}
            <View style={[styles.overlayRow, { top: '25.78%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custTextBold, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {customerName}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '28.61%', left: '44.5%', width: '51%', height: '2.64%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {customerPhone}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '31.35%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {customerEmail}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '34.18%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {town}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '37.01%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custTextBold, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {consumerNumber}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '39.84%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custTextEmerald, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {plantSize}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '42.68%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {structureType}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '45.51%', left: '44.5%', width: '51%', height: '2.83%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {solarType}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '48.44%', left: '44.5%', width: '51%', height: '2.73%' }]}>
              <Text style={[styles.custText, { fontSize: Math.max(9, 11 * fontScale) }]} numberOfLines={1}>
                {phase}
              </Text>
            </View>

            {/* COST DETAILS TABLE OVERLAYS (3 Rows at Left 56.5%, Width 39.5%) */}
            {/* Row 1: Subtotal */}
            <View style={[styles.overlayRowEnd, { top: '56.54%', left: '56.5%', width: '39.5%', height: '3.32%' }]}>
              <Text style={[styles.costAmountText, { fontSize: Math.max(9, 11 * fontScale) }]}>
                {formatINR(subtotal)}
              </Text>
            </View>

            {/* Row 2: EB Charge */}
            <View style={[styles.overlayRowEnd, { top: '59.96%', left: '56.5%', width: '39.5%', height: '3.03%' }]}>
              <Text style={[styles.costAmountText, { fontSize: Math.max(9, 11 * fontScale) }]}>
                {ebCharge > 0 ? formatINR(ebCharge) : 'Included'}
              </Text>
            </View>

            {/* Row 3: Grand Total */}
            <View style={[styles.overlayRowEnd, { top: '63.09%', left: '56.5%', width: '39.5%', height: '3.71%' }]}>
              <Text style={[styles.grandTotalAmount, { fontSize: Math.max(10, 13 * fontScale) }]}>
                {formatINR(grandTotal)}
              </Text>
            </View>

            {/* SUBSIDY & NET COST OVERLAYS (3 Rows at Left 56.5%, Width 39.5%) */}
            {/* Row 1: National Subsidy */}
            <View style={[styles.overlayRowEnd, { top: '71.88%', left: '56.5%', width: '39.5%', height: '3.32%' }]}>
              <Text style={[styles.subsidyAmount, { fontSize: Math.max(9, 11 * fontScale) }]}>
                {formatINR(nationalSubsidy)}
              </Text>
            </View>

            {/* Row 2: State Subsidy */}
            <View style={[styles.overlayRowEnd, { top: '75.29%', left: '56.5%', width: '39.5%', height: '3.12%' }]}>
              <Text style={[styles.subsidyAmount, { fontSize: Math.max(9, 11 * fontScale) }]}>
                {stateSubsidy > 0 ? formatINR(stateSubsidy) : '0.00'}
              </Text>
            </View>

            {/* Row 3: Net Cost Highlight Box */}
            <View style={[styles.overlayRowEnd, { top: '78.52%', left: '56.5%', width: '39.5%', height: '4.30%' }]}>
              <Text style={[styles.netCostAmount, { fontSize: Math.max(11, 14 * fontScale) }]}>
                {formatINR(netCost)}
              </Text>
            </View>

            {/* COMPANY DETAILS OVERLAYS (Bottom Right, Left 64%, Width 31%) */}
            <View style={[styles.overlayRow, { top: '88.3%', left: '64%', width: '31%', height: '2.3%', backgroundColor: '#FFFFFF', paddingHorizontal: 2 }]}>
              <Text style={[styles.companyText, { fontSize: Math.max(7, 8.5 * fontScale) }]} numberOfLines={1}>
                {companyAddress}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '91.0%', left: '64%', width: '31%', height: '2.3%', backgroundColor: '#FFFFFF', paddingHorizontal: 2 }]}>
              <Text style={[styles.companyTextBold, { fontSize: Math.max(7, 8.5 * fontScale) }]} numberOfLines={1}>
                {contactPerson ? `${contactPerson} (${contactDesignation}): ` : ''}{contactPhone}
              </Text>
            </View>
            <View style={[styles.overlayRow, { top: '93.7%', left: '64%', width: '31%', height: '2.3%', backgroundColor: '#FFFFFF', paddingHorizontal: 2 }]}>
              <Text style={[styles.companyText, { fontSize: Math.max(7, 8.5 * fontScale) }]} numberOfLines={1}>
                {contactEmail}
              </Text>
            </View>
          </View>
        )}

        {/* =========================================================================
            PAGE 2: WARRANTY — OFFICIAL TIER-1 POWER & SYSTEM PERFORMANCE GUARANTEE
            ========================================================================= */}
        {shouldShowPage(2) && (
          <View style={[styles.pageWrapper, { width: pageWidth, height: pageHeight }]}>
            <Image source={page2Asset} style={styles.pageImage} resizeMode="cover" />
          </View>
        )}

        {/* =========================================================================
            PAGE 3: PROPOSAL FOR SOLAR SYSTEM — EQUIPMENT BOM SPECIFICATION TABLE
            ========================================================================= */}
        {shouldShowPage(3) && (
          <View style={[styles.pageWrapper, { width: pageWidth, height: pageHeight }]}>
            <Image source={page3Asset} style={styles.pageImage} resizeMode="cover" />

            {/* Header Capacity Badge (seamlessly centered inside clean banner gap) */}
            <View 
              style={[
                styles.overlayRowCenter, 
                { 
                  top: '11.33%', 
                  left: '54.98%', 
                  width: '15.69%', 
                  height: '2.64%', 
                }
              ]}
            >
              <Text style={[styles.bomCapacityBadge, { fontSize: Math.max(11, 14 * fontScale) }]}>
                {capacityKw} kW
              </Text>
            </View>

            {/* Dynamic Quantity Column (All 10 rows with 100% identical Open Sans font, size, weight, and center alignment) */}
            {/* Master template page3.jpg pre-prints official product names, specifications, brand logos, and photos */}
            {[
              { top: '20.21%', height: '7.62%', text: p3Quantities?.solarModules || `${modulesQty} Nos` },
              { top: '28.12%', height: '6.54%', text: p3Quantities?.solarInverter || `${inverterQty} Nos` },
              { top: '35.06%', height: '7.32%', text: p3Quantities?.acdb || '1 No' },
              { top: '42.68%', height: '7.42%', text: p3Quantities?.dcdb || '1 No' },
              { top: '50.39%', height: '7.32%', text: p3Quantities?.lightningArrester || '1 No' },
              { top: '58.11%', height: '4.98%', text: p3Quantities?.cables || 'As Req' },
              { top: '63.48%', height: '6.25%', text: p3Quantities?.mountingStructure || `${capacityKw} kW` },
              { top: '70.12%', height: '4.88%', text: p3Quantities?.mc4Connectors || 'As Req' },
              { top: '75.39%', height: '4.88%', text: p3Quantities?.accessories || 'As Req' },
              { top: '80.66%', height: '4.79%', text: p3Quantities?.earthing || '3 Nos' },
            ].map((item, idx) => (
              <View
                key={idx}
                style={[
                  styles.overlayRowCenter,
                  {
                    top: item.top as any,
                    left: '87.83%',
                    width: '9.53%',
                    height: item.height as any,
                  }
                ]}
              >
                <Text style={[styles.bomQtyText, { fontSize: Math.max(9, 11 * fontScale) }]}>
                  {item.text}
                </Text>
              </View>
            ))}
          </View>
        )}

        {/* =========================================================================
            PAGE 4: PAYMENT TERMS & 14 COMMERCIAL TERMS & CONDITIONS
            ========================================================================= */}
        {shouldShowPage(4) && (
          <View style={[styles.pageWrapper, { width: pageWidth, height: pageHeight }]}>
            <Image source={page4Asset} style={styles.pageImage} resizeMode="cover" />
          </View>
        )}

        {/* =========================================================================
            PAGE 5: BANK DETAILS & UPI QR CODE
            ========================================================================= */}
        {shouldShowPage(5) && (
          <View style={[styles.pageWrapper, { width: pageWidth, height: pageHeight }]}>
            <Image source={page5Asset} style={styles.pageImage} resizeMode="cover" />

            {/* When default Coimbatore is selected and unmodified, do NOT draw white rectangles over the template.
                Only draw overlays when NOT default Coimbatore (e.g. Tirunelveli, Chennai, or custom bank details) */}
            {!isDefaultCoimbatore && (
              <>
                {/* Dynamic Bank Details Overlays (Only if bank details changed from default) */}
                {(bankAccountNumber !== '1748010000000750' || bankIfscCode !== 'KVBL0001748' || bankName !== 'KARUR VYSYA BANK') && (
                  <>
                    <View style={[styles.overlayRow, { top: '28.5%', left: '36%', width: '60%', height: '4.2%', backgroundColor: '#FFFFFF', paddingHorizontal: 6, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8.5, 11 * fontScale) }} numberOfLines={1}>
                        {bankAccountName}
                      </Text>
                    </View>
                    <View style={[styles.overlayRow, { top: '32.9%', left: '36%', width: '60%', height: '4.2%', backgroundColor: '#FFFFFF', paddingHorizontal: 6, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8.5, 11 * fontScale), letterSpacing: 0.5 }} numberOfLines={1}>
                        {bankAccountNumber}
                      </Text>
                    </View>
                    <View style={[styles.overlayRow, { top: '37.3%', left: '36%', width: '60%', height: '4.2%', backgroundColor: '#FFFFFF', paddingHorizontal: 6, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8.5, 11 * fontScale), letterSpacing: 0.5 }} numberOfLines={1}>
                        {bankIfscCode}
                      </Text>
                    </View>
                    <View style={[styles.overlayRow, { top: '41.7%', left: '36%', width: '60%', height: '4.2%', backgroundColor: '#FFFFFF', paddingHorizontal: 6, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8.5, 11 * fontScale) }} numberOfLines={1}>
                        {bankName}
                      </Text>
                    </View>
                    <View style={[styles.overlayRow, { top: '46.1%', left: '36%', width: '60%', height: '4.4%', backgroundColor: '#FFFFFF', paddingHorizontal: 6, justifyContent: 'center' }]}>
                      <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8, 10.5 * fontScale) }} numberOfLines={1}>
                        {bankBranch}
                      </Text>
                    </View>
                  </>
                )}

                {/* Dynamic Contact No - Row 1 aligned with Phone Icon 1 */}
                <View style={[styles.overlayRow, { top: '57.3%', left: '11.8%', width: '33.0%', height: '2.5%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                  <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8, 10 * fontScale) }} numberOfLines={1}>
                    {contactPhone}
                  </Text>
                </View>

                {/* Dynamic Contact No - Row 2 aligned with Phone Icon 2 */}
                <View style={[styles.overlayRow, { top: '60.5%', left: '11.8%', width: '33.0%', height: '2.5%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                  <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8, 10 * fontScale) }} numberOfLines={1}>
                    {secondaryPhone || '7010024251'}
                  </Text>
                </View>

                {/* Dynamic Mail ID Box (Mask email text area only, preserving pre-printed green header & envelope icon) */}
                <View style={[styles.overlayRow, { top: '68.8%', left: '11.2%', width: '33.5%', height: '2.8%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                  <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(7.5, 9.5 * fontScale) }} numberOfLines={1}>
                    {contactEmail}
                  </Text>
                </View>

                {/* Dynamic Approved By if not default Balravi */}
                {approvedBy && approvedBy.toUpperCase() !== 'BALRAVI' && (
                  <View style={[styles.overlayRow, { top: '57.1%', left: '54.8%', width: '20.0%', height: '2.6%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8, 10 * fontScale) }} numberOfLines={1}>
                      {approvedBy}
                    </Text>
                  </View>
                )}

                {/* Dynamic Managing Director if not default K Jeyanthi */}
                {managingDirector && managingDirector.toUpperCase() !== 'K JEYANTHI' && (
                  <View style={[styles.overlayRow, { top: '64.8%', left: '54.8%', width: '20.0%', height: '2.6%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(8, 10 * fontScale) }} numberOfLines={1}>
                      {managingDirector}
                    </Text>
                  </View>
                )}

                {/* Dynamic MD Contact Number if not 7010128898 */}
                {managingDirectorPhone && managingDirectorPhone.replace(/\D/g, '') !== '7010128898' && (
                  <View style={[styles.overlayRow, { top: '68.5%', left: '54.8%', width: '20.0%', height: '2.6%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(7.5, 9.5 * fontScale) }} numberOfLines={1}>
                      {managingDirectorPhone}
                    </Text>
                  </View>
                )}

                {/* Dynamic Location Pill - Line 1 only if company name changed from default */}
                {companyName && companyName.toUpperCase() !== 'VIDEEP SOLAR SYSTEMS' && (
                  <View style={[styles.overlayRow, { top: '76.0%', left: '13.8%', width: '21.0%', height: '2.0%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '700', color: '#002244', fontSize: Math.max(7.5, 9 * fontScale) }} numberOfLines={1}>
                      {companyName}
                    </Text>
                  </View>
                )}

                {/* Dynamic Location Pill - Mask ONLY Line 2 (COIMBATORE -> {LOCATION}) with white background */}
                {quotationLocation.toUpperCase() !== 'COIMBATORE' && (
                  <View style={[styles.overlayRow, { top: '78.0%', left: '13.8%', width: '21.0%', height: '2.0%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '900', color: '#002244', fontSize: Math.max(8, 9.5 * fontScale), textTransform: 'uppercase' }} numberOfLines={1}>
                      {quotationLocation}
                    </Text>
                  </View>
                )}

                {/* Dynamic GST Pill - Mask ONLY Line 2 if GSTIN was customized from default 33AWHPJ4746N1Z6 */}
                {companyGstin && companyGstin.replace(/\s+/g, '').toUpperCase() !== '33AWHPJ4746N1Z6' && (
                  <View style={[styles.overlayRow, { top: '78.0%', left: '64.5%', width: '22.0%', height: '2.0%', backgroundColor: '#FFFFFF', paddingHorizontal: 4, justifyContent: 'center' }]}>
                    <Text style={{ fontFamily: 'OpenSans-Bold', fontWeight: '900', color: '#002244', fontSize: Math.max(7.5, 9 * fontScale), letterSpacing: 0.5, textTransform: 'uppercase' }} numberOfLines={1}>
                      {companyGstin}
                    </Text>
                  </View>
                )}
              </>
            )}
          </View>
        )}
      </ScrollView>

      {/* 4. Bottom Sticky Action Bar */}
      <View style={styles.bottomBar}>
        <View style={styles.primaryActionRow}>
          <TouchableOpacity
            style={[styles.actionBtn, styles.downloadBtn]}
            onPress={handleDownloadPdf}
            disabled={downloading}
          >
            {downloading ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                <Download size={15} color="#fff" style={{ marginRight: 6 }} />
                <Text style={styles.actionBtnText}>Download PDF</Text>
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.actionBtn,
              styles.shareBtn,
              (quotation.status !== 'APPROVED' && quotation.status !== 'ACCEPTED') && styles.shareBtnDisabled,
            ]}
            onPress={handleShareProposal}
            disabled={sharing}
          >
            {sharing ? (
              <ActivityIndicator size="small" color="#fff" />
            ) : (
              <>
                {quotation.status === 'APPROVED' || quotation.status === 'ACCEPTED' ? (
                  <MessageSquare size={15} color="#fff" style={{ marginRight: 6 }} />
                ) : (
                  <Lock size={15} color="#fff" style={{ marginRight: 6 }} />
                )}
                <Text style={styles.actionBtnText}>
                  {quotation.status === 'APPROVED' || quotation.status === 'ACCEPTED'
                    ? 'Share (WhatsApp)'
                    : 'Share (Requires Approval)'}
                </Text>
              </>
            )}
          </TouchableOpacity>
        </View>

        {/* Workflow submission or Admin decision buttons */}
        {quotation.status === 'CHANGES_REQUESTED' && onEdit && (
          <View style={styles.secondaryActionRow}>
            <Button
              title="Edit / Revise Proposal (Create v2) →"
              icon={<Edit3 size={16} color="#ffffff" style={{ marginRight: 6 }} />}
              variant="primary"
              size="md"
              onPress={onEdit}
              style={{ backgroundColor: colors.brand.amber600 }}
            />
          </View>
        )}

        {(quotation.status === 'DRAFT' || quotation.status === 'CHANGES_REQUESTED') && onSubmitForApproval && (
          <View style={styles.secondaryActionRow}>
            <Button
              title="Submit Proposal for Admin Approval"
              icon={<Send size={16} color="#ffffff" style={{ marginRight: 6 }} />}
              variant="primary"
              size="md"
              onPress={onSubmitForApproval}
            />
          </View>
        )}

        {isAdmin && quotation.status === 'PENDING_ADMIN_APPROVAL' && (
          <View style={styles.adminActionRow}>
            {onReject && (
              <Button
                title="Request Changes"
                icon={<XCircle size={15} color={colors.status.rose} style={{ marginRight: 6 }} />}
                variant="outline"
                size="sm"
                onPress={onReject}
                style={styles.adminDecisionBtn}
              />
            )}
            {onApprove && (
              <Button
                title="Approve Quotation"
                icon={<CheckCircle size={15} color="#ffffff" style={{ marginRight: 6 }} />}
                variant="primary"
                size="sm"
                onPress={onApprove}
                style={styles.adminDecisionBtn}
              />
            )}
          </View>
        )}

        {isAdmin && onEdit && quotation.status !== 'APPROVED' && (
          <View style={{ marginTop: 8 }}>
            <Button
              title="Modify / Edit Hardware Sizing & Rates"
              icon={<Edit3 size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
              variant="outline"
              size="sm"
              onPress={onEdit}
            />
          </View>
        )}

        {(quotation.status === 'APPROVED' || quotation.adminApprovalStatus === 'APPROVED') && 
         quotation.customerAcceptanceStatus !== 'CUSTOMER_APPROVED' && 
         onRecordAcceptance && (
          <View style={{ marginTop: 8 }}>
            <Button
              title="Record Customer Acceptance & Final Order →"
              icon={<CheckCircle size={15} color="#ffffff" style={{ marginRight: 6 }} />}
              variant="primary"
              size="md"
              onPress={onRecordAcceptance}
              style={{ backgroundColor: '#16a34a' }}
            />
          </View>
        )}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Dark backdrop to emphasize white PDF sheets
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingBottom: 10,
    backgroundColor: '#1e293b',
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  headerLeft: {
    flex: 1,
  },
  headerTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: '#ffffff',
  },
  refRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 4,
  },
  refText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#94a3b8',
  },
  versionPill: {
    backgroundColor: '#d97706',
    borderRadius: 4,
    paddingHorizontal: 6,
    paddingVertical: 1,
    marginLeft: 6,
  },
  versionPillText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#ffffff',
  },
  closeBtn: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#334155',
    justifyContent: 'center',
    alignItems: 'center',
    marginLeft: 12,
  },
  closeBtnText: {
    fontSize: 14,
    color: '#ffffff',
    fontWeight: '700',
  },
  controlsBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: '#1e293b',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#334155',
  },
  tabsScroll: {
    flex: 1,
    marginRight: 8,
  },
  tabPill: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 14,
    backgroundColor: '#334155',
    marginRight: 6,
  },
  tabPillActive: {
    backgroundColor: colors.brand.amber500,
  },
  tabPillText: {
    fontSize: 11,
    fontWeight: '600',
    color: '#94a3b8',
  },
  tabPillTextActive: {
    color: '#0f172a',
    fontWeight: '700',
  },
  zoomControls: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#334155',
    borderRadius: 14,
    paddingHorizontal: 4,
    paddingVertical: 2,
  },
  zoomBtn: {
    paddingHorizontal: 8,
    paddingVertical: 4,
  },
  zoomBtnText: {
    color: '#ffffff',
    fontSize: 14,
    fontWeight: '700',
  },
  zoomLevelBtn: {
    paddingHorizontal: 6,
    paddingVertical: 4,
  },
  zoomLevelText: {
    color: '#94a3b8',
    fontSize: 11,
    fontWeight: '700',
  },
  documentViewport: {
    flex: 1,
  },
  documentScrollContent: {
    alignItems: 'center',
    paddingVertical: 16,
    paddingBottom: 32,
  },
  pageWrapper: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    overflow: 'hidden',
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.35,
    shadowRadius: 10,
    elevation: 8,
    position: 'relative',
  },
  pageImage: {
    width: '100%',
    height: '100%',
  },

  // Overlays
  overlayRefBadge: {
    position: 'absolute',
    backgroundColor: 'rgba(255, 255, 255, 0.94)',
    borderRadius: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  refBadgeText: {
    color: '#0f172a',
    fontWeight: '800',
  },
  overlayRow: {
    position: 'absolute',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  overlayRowCenter: {
    position: 'absolute',
    justifyContent: 'center',
    alignItems: 'center',
  },
  overlayRowBetween: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 6,
  },
  overlayRowEnd: {
    position: 'absolute',
    flexDirection: 'row',
    justifyContent: 'flex-end',
    alignItems: 'center',
    paddingRight: 6,
  },
  custText: {
    color: '#0f172a',
    fontWeight: '500',
  },
  custTextBold: {
    color: '#0f172a',
    fontWeight: '700',
  },
  custTextEmerald: {
    color: '#064e3b',
    fontWeight: '800',
  },
  currencySym: {
    color: '#64748b',
    fontWeight: '600',
  },
  costAmountText: {
    color: '#0f172a',
    fontWeight: '600',
  },
  grandTotalSym: {
    color: '#1e293b',
    fontWeight: '800',
  },
  grandTotalAmount: {
    color: '#020617',
    fontWeight: '900',
  },
  subsidySym: {
    color: '#047857',
    fontWeight: '600',
  },
  subsidyAmount: {
    color: '#065f46',
    fontWeight: '700',
  },
  netCostSym: {
    color: '#020617',
    fontWeight: '900',
  },
  netCostAmount: {
    color: '#020617',
    fontWeight: '900',
  },
  companyText: {
    color: '#0f172a',
    fontWeight: '500',
  },
  companyTextBold: {
    color: '#0f172a',
    fontWeight: '700',
  },
  bomCapacityBadge: {
    color: '#FFE600',
    fontWeight: '900',
    textAlign: 'center',
    textShadowColor: 'rgba(0, 0, 0, 0.6)',
    textShadowOffset: { width: 0, height: 1 },
    textShadowRadius: 2,
  },
  bomQtyText: {
    color: '#0f172a',
    fontWeight: '700',
    textAlign: 'center',
  },

  // Bottom Floating Bar
  bottomBar: {
    backgroundColor: '#1e293b',
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 24,
    borderTopWidth: 1,
    borderTopColor: '#334155',
  },
  primaryActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    paddingVertical: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  downloadBtn: {
    backgroundColor: '#2563eb', // Indigo / Blue
  },
  shareBtn: {
    backgroundColor: '#059669', // Emerald / WhatsApp Green
  },
  shareBtnDisabled: {
    backgroundColor: '#475569',
    opacity: 0.8,
  },
  actionBtnText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  secondaryActionRow: {
    marginTop: 10,
  },
  adminActionRow: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 10,
  },
  adminDecisionBtn: {
    flex: 1,
  },
  rejectionBanner: {
    backgroundColor: '#fff1f2',
    borderLeftWidth: 4,
    borderLeftColor: '#e11d48',
    padding: 12,
    marginHorizontal: 16,
    marginVertical: 8,
    borderRadius: 6,
  },
  rejectionBannerTitle: {
    color: '#9f1239',
    fontSize: 12,
    fontWeight: '700',
    marginBottom: 4,
  },
  rejectionBannerText: {
    color: '#881337',
    fontSize: 13,
    fontWeight: '500',
    lineHeight: 18,
  },
  rejectionAuthorText: {
    color: '#be123c',
    fontSize: 11,
    fontStyle: 'italic',
    marginTop: 4,
  },
});
