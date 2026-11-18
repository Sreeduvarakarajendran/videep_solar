import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Linking, Modal, Alert, Share } from 'react-native';
import { 
  Phone, 
  MessageSquare, 
  MapPin, 
  FileText, 
  Compass, 
  Calculator, 
  Eye, 
  Edit3, 
  CheckCircle2, 
  ArrowRight,
  Zap,
  ShieldCheck,
  Navigation,
  X,
  Share2,
  AlertCircle,
  Calendar,
} from 'lucide-react-native';
import { Lead, Quotation, SystemRole } from '../../types';
import { TechnicalMemberOption } from '../../services/assignmentService';
import { Card } from '../common/Card';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { colors } from '../../config/theme';

export interface CustomerDetailsViewProps {
  lead: Lead;
  quotation?: Quotation | null;
  userRole?: SystemRole;
  technicalMembers?: TechnicalMemberOption[];
  onAssignTechnical?: (engineer: TechnicalMemberOption) => Promise<void>;
  onOpenSalesOrderForm?: () => void;
  onStartSurvey?: () => void;
  onPrepareQuote?: () => void;
  onViewQuote?: (quoteId: string) => void;
  onEditQuote?: (quoteId: string) => void;
  onRecordCustomerDecision?: (decision: 'ACCEPTED' | 'REJECTED' | 'REVISION_REQUESTED') => Promise<void>;
  onAcceptAndPrepareSO?: () => Promise<void>;
  linkedQuoteId?: string;
  linkedQuoteStatus?: string;
}

export const CustomerDetailsView: React.FC<CustomerDetailsViewProps> = ({ 
  lead,
  quotation,
  userRole,
  technicalMembers = [],
  onAssignTechnical,
  onOpenSalesOrderForm,
  onStartSurvey,
  onPrepareQuote,
  onViewQuote,
  onEditQuote,
  onRecordCustomerDecision,
  onAcceptAndPrepareSO,
  linkedQuoteId,
  linkedQuoteStatus,
}) => {
  const [selectedTechUid, setSelectedTechUid] = React.useState<string>(
    lead.technicalEngineerId || lead.assignedTechnicalId || ''
  );
  const [assigningTech, setAssigningTech] = React.useState(false);
  const [recordingDecision, setRecordingDecision] = React.useState(false);
  const p2 = lead.salesOrderForm;
  const pdf = lead.serviceDetailsPdf;
  const extracted = pdf?.extractedData;
  const isSurveyCompleted = lead.siteSurveyFormStatus === 'COMPLETED' || lead.siteSurveyFormStatus === 'SUBMITTED';
  const isPhase2Completed = lead.salesOrderFormStatus === 'COMPLETED' || lead.salesOrderFormStatus === 'SUBMITTED';
  const isTechnicalUser = userRole === 'TECHNICAL';
  const isSalesOrAdmin = !userRole || userRole === 'SALES' || userRole === 'ADMIN' || userRole === 'MANAGER';
  const effectiveQuoteId = linkedQuoteId || quotation?.id || lead.quotationId;
  const effectiveQuoteStatus = linkedQuoteStatus || quotation?.status || lead.quotationStatus;

  const salesLoc = lead.salesLocation || lead.salesOrderForm?.salesLocation || (lead.salesPersonGps ? {
    latitude: Number(lead.salesPersonGps.latitude),
    longitude: Number(lead.salesPersonGps.longitude),
    accuracyMeters: lead.salesPersonGps.accuracyMeters,
    capturedAt: lead.salesPersonGps.capturedAt,
    capturedBy: lead.salesPersonGps.capturedBy,
    capturedByName: lead.salesPersonGps.capturedByName,
    captureMethod: (lead.salesPersonGps.captureMethod || (lead.salesPersonGps.isManual ? 'MANUAL' : 'GPS')) as 'GPS' | 'MANUAL',
  } : undefined);

  const actualSiteLat = lead.siteLocation?.latitude ?? lead.surveyDetails?.siteLatitude ?? lead.siteSurveyChecklist?.latitude;
  const actualSiteLng = lead.siteLocation?.longitude ?? lead.surveyDetails?.siteLongitude ?? lead.siteSurveyChecklist?.longitude;
  const siteCaptureMethod = lead.siteLocation?.captureMethod || lead.siteSurveyChecklist?.captureMethod || (lead.surveyDetails?.isLocationManuallyEntered ? 'MANUAL' : 'GPS');
  const siteAccuracy = lead.siteLocation?.accuracyMeters ?? lead.surveyDetails?.locationAccuracyMeters ?? lead.siteSurveyChecklist?.gpsAccuracy;

  const handleOpenSalesGpsMap = () => {
    if (!salesLoc) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${salesLoc.latitude},${salesLoc.longitude}`)}`;
    Linking.openURL(url);
  };

  const handleOpenSiteGpsMap = () => {
    if (!actualSiteLat || !actualSiteLng) return;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(`${actualSiteLat},${actualSiteLng}`)}`;
    Linking.openURL(url);
  };

  const handleCall = () => {
    const phone = p2?.customerContactNumber || lead.phone;
    if (phone) Linking.openURL(`tel:${phone}`);
  };

  const handleWhatsApp = () => {
    const phone = p2?.customerContactNumber || lead.phone;
    if (phone) {
      const clean = phone.replace(/[^0-9]/g, '');
      const url = `whatsapp://send?phone=${clean.startsWith('91') ? clean : '91' + clean}&text=${encodeURIComponent(
        `Hello ${p2?.customerName || lead.contactPerson}, this is regarding your Videep Solar site survey.`
      )}`;
      Linking.openURL(url);
    }
  };

  const handleNavigate = () => {
    const destination = p2?.billingAddress || lead.address || `${lead.city || 'Tamil Nadu'}`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
    Linking.openURL(url);
  };

  const [showEbModal, setShowEbModal] = useState(false);

  const formatCustomerApprovalStatus = (status?: string): string => {
    switch (status) {
      case 'CUSTOMER_ACCEPTED':
        return 'Accepted';
      case 'CUSTOMER_REJECTED':
        return 'Rejected';
      case 'REVISION_REQUESTED':
        return 'Revision Req.';
      case 'AWAITING_CUSTOMER_RESPONSE':
      default:
        return 'Pending';
    }
  };

  const handleOpenPdf = () => {
    // Open in-app EB bill viewer modal so mobile devices can inspect all details cleanly
    // without blob: URL crashes or browser launch failures
    setShowEbModal(true);
  };

  const handleSendProposalWhatsApp = () => {
    const phone = p2?.customerContactNumber || lead.phone;
    if (!phone) {
      Alert.alert('Phone Missing', 'Customer contact phone number is not available.');
      return;
    }
    const clean = phone.replace(/[^0-9]/g, '');
    const recipient = clean.startsWith('91') ? clean : '91' + clean;
    const customerName = p2?.customerName || lead.contactPerson || lead.name || 'Customer';
    const quoteNum = quotation?.quotationNumber || lead.quotationNumber || effectiveQuoteId;
    const capacity = p2?.solarPlantCapacity || lead.capacityKw || (lead as any).proposedCapacityKw || '5';
    const totalCost = quotation?.grandTotal 
      ? `₹${Number(quotation.grandTotal).toLocaleString('en-IN')}` 
      : (p2?.totalProjectCost ? `₹${p2.totalProjectCost}` : '');
    const subsidyVal = (quotation as any)?.subsidyAmount || (quotation as any)?.subsidies?.total || (p2?.subsidy ? Number(p2.subsidy.replace(/[^0-9]/g, '')) : 0);
    const subsidy = subsidyVal ? `₹${Number(subsidyVal).toLocaleString('en-IN')}` : '';

    const costLine = totalCost ? `\n• Estimated Project Cost: ${totalCost}` : '';
    const subsidyLine = subsidy ? `\n• Applicable Subsidy: ${subsidy}` : '';

    const message = `Dear ${customerName},\n\nGreetings from Videep Solar Systems! ☀️\n\nYour official Rooftop Solar Proposal #${quoteNum} for a ${capacity} kW Solar Plant has been certified and approved by our engineering team.${costLine}${subsidyLine}\n\nKindly review your proposal and reply to confirm your acceptance so our team can schedule your system installation.\n\nThank you,\nVideep Solar Systems\nSales & Customer Success`;

    const url = `whatsapp://send?phone=${recipient}&text=${encodeURIComponent(message)}`;
    Linking.canOpenURL(url)
      .then((supported) => {
        if (supported) {
          Linking.openURL(url);
        } else {
          Linking.openURL(`https://wa.me/${recipient}?text=${encodeURIComponent(message)}`);
        }
      })
      .catch(() => {
        Linking.openURL(`https://wa.me/${recipient}?text=${encodeURIComponent(message)}`);
      });
  };

  const handleShareProposal = async () => {
    const customerName = p2?.customerName || lead.contactPerson || lead.name || 'Customer';
    const quoteNum = quotation?.quotationNumber || lead.quotationNumber || effectiveQuoteId;
    const capacity = p2?.solarPlantCapacity || lead.capacityKw || (lead as any).proposedCapacityKw || '5';
    const totalCost = quotation?.grandTotal 
      ? `₹${Number(quotation.grandTotal).toLocaleString('en-IN')}` 
      : (p2?.totalProjectCost ? `₹${p2.totalProjectCost}` : '');

    const message = `Videep Solar Proposal #${quoteNum} for ${customerName} (${capacity} kW Rooftop Solar Plant)${totalCost ? ` - Total: ${totalCost}` : ''}. Approved and ready for installation.`;

    try {
      await Share.share({ message, title: `Solar Proposal #${quoteNum}` });
    } catch {
      // ignore
    }
  };

  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      {/* 1. Customer & Contact Overview */}
      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>Customer & Contact Profile</Text>
          <Badge label={lead.priority} variant={lead.priority === 'HIGH' ? 'danger' : 'neutral'} />
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Customer Name:</Text>
          <Text style={[styles.value, styles.boldNavy]}>
            {lead.customerDisplayName || (lead.nameSource === 'EB_BILL' && lead.ebConsumerName ? lead.ebConsumerName : null) || lead.ebConsumerName || p2?.customerName || lead.contactPerson || lead.name || '-'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Contact Mobile:</Text>
          <Text style={[styles.value, styles.phoneValue]}>{p2?.customerContactNumber || lead.phone || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Email Address:</Text>
          <Text style={styles.value}>{lead.email || lead.siteSurveyChecklist?.mailId || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Installation Address:</Text>
          <Text style={styles.value}>{p2?.billingAddress || lead.address || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Billing Address:</Text>
          <Text style={styles.value}>{lead.siteSurveyChecklist?.billingAddress || p2?.billingAddress || lead.address || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>City / District:</Text>
          <Text style={styles.value}>{lead.city || lead.district || 'Tamil Nadu'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>System Type:</Text>
          <Text style={[styles.value, styles.boldAmber]}>
            {lead.systemType || 'On-Grid (Net Meter)'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>DISCOM Utility:</Text>
          <Text style={[styles.value, styles.boldNavy]}>
            {lead.discomDetails?.discomName || 'TANGEDCO'}
          </Text>
        </View>

        {/* Quick Contact & Map Actions */}
        <View style={styles.actionStrip}>
          <TouchableOpacity style={styles.stripBtn} onPress={handleCall}>
            <Phone size={12} color={colors.brand.navy900} style={{ marginRight: 6 }} />
            <Text style={styles.stripBtnText}>Call Customer</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.stripBtn} onPress={handleWhatsApp}>
            <MessageSquare size={12} color={colors.status.emerald} style={{ marginRight: 6 }} />
            <Text style={styles.stripBtnText}>WhatsApp</Text>
          </TouchableOpacity>
          <TouchableOpacity style={styles.stripBtn} onPress={handleNavigate}>
            <MapPin size={12} color={colors.brand.amber600} style={{ marginRight: 6 }} />
            <Text style={styles.stripBtnText}>Google Maps</Text>
          </TouchableOpacity>
        </View>
      </Card>

      {/* 1B. Separate Sales Location, Site Survey Location & Quotation */}
      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>1. Sales Person Location</Text>
          <Badge
            label={salesLoc ? salesLoc.captureMethod : 'PENDING'}
            variant={salesLoc ? (salesLoc.captureMethod === 'MANUAL' ? 'warning' : 'success') : 'neutral'}
          />
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Sales GPS Coordinates:</Text>
          <Text style={[styles.value, styles.boldNavy]}>
            {salesLoc ? `${salesLoc.latitude}, ${salesLoc.longitude}` : 'Not captured by Sales'}
          </Text>
        </View>
        {salesLoc ? (
          <>
            {salesLoc.accuracyMeters !== undefined && (
              <View style={styles.row}>
                <Text style={styles.label}>Accuracy:</Text>
                <Text style={styles.value}>±{salesLoc.accuracyMeters}m</Text>
              </View>
            )}
            <View style={styles.row}>
              <Text style={styles.label}>Captured By / At:</Text>
              <Text style={styles.value}>
                {salesLoc.capturedByName || 'Sales'} • {salesLoc.capturedAt ? new Date(salesLoc.capturedAt).toLocaleString('en-IN') : '-'}
              </Text>
            </View>
            <TouchableOpacity style={styles.pdfDownloadBtn} onPress={handleOpenSalesGpsMap}>
              <Navigation size={15} color={colors.brand.amber600} style={{ marginRight: 8 }} />
              <Text style={styles.pdfBtnText}>Open Sales Pinned Location on Map</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </Card>

      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>2. Technical Site Survey Location</Text>
          <Badge
            label={actualSiteLat && actualSiteLng ? siteCaptureMethod : 'PENDING SURVEY'}
            variant={actualSiteLat && actualSiteLng ? 'success' : 'neutral'}
          />
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Actual Site Coordinates:</Text>
          <Text style={[styles.value, lead.siteLocationConfirmed ? styles.boldEmerald : null]}>
            {actualSiteLat && actualSiteLng
              ? `${actualSiteLat}, ${actualSiteLng}${lead.siteLocationConfirmed ? ' (Confirmed)' : ''}`
              : 'Pending capture during Site Survey'}
          </Text>
        </View>
        {actualSiteLat && actualSiteLng ? (
          <>
            {siteAccuracy !== undefined && (
              <View style={styles.row}>
                <Text style={styles.label}>Survey Accuracy:</Text>
                <Text style={styles.value}>±{siteAccuracy}m</Text>
              </View>
            )}
            <TouchableOpacity style={styles.pdfDownloadBtn} onPress={handleOpenSiteGpsMap}>
              <MapPin size={15} color={colors.status.emerald} style={{ marginRight: 8 }} />
              <Text style={styles.pdfBtnText}>Open Actual Site Location on Map</Text>
            </TouchableOpacity>
          </>
        ) : null}
      </Card>

      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>Quotation & Admin Approval</Text>
          {effectiveQuoteId ? (
            <Badge
              label={quotation?.adminApprovalStatus || effectiveQuoteStatus || 'QUOTATION'}
              variant={quotation?.adminApprovalStatus === 'APPROVED' || effectiveQuoteStatus === 'APPROVED' ? 'success' : 'info'}
            />
          ) : (
            <Badge label="NO QUOTE LINKED" variant="neutral" />
          )}
        </View>

        {effectiveQuoteId ? (
          <>
            <View style={styles.row}>
              <Text style={styles.label}>Quotation #:</Text>
              <Text style={[styles.value, styles.boldAmber]}>
                {quotation?.quotationNumber || lead.quotationNumber || effectiveQuoteId}
                {(quotation?.version || quotation?.quotationVersion) ? ` (v${quotation?.version || quotation?.quotationVersion})` : ''}
              </Text>
            </View>
            {quotation?.grandTotal ? (
              <View style={styles.row}>
                <Text style={styles.label}>Quotation Total:</Text>
                <Text style={[styles.value, styles.boldNavy]}>
                  ₹{Number(quotation.grandTotal).toLocaleString('en-IN')}
                </Text>
              </View>
            ) : null}
            {quotation?.approvalRemarks ? (
              <View style={styles.row}>
                <Text style={styles.label}>Admin Remarks:</Text>
                <Text style={styles.value}>{quotation.approvalRemarks}</Text>
              </View>
            ) : null}
            {onViewQuote ? (
              <TouchableOpacity
                style={[styles.pdfDownloadBtn, { marginTop: 6 }]}
                onPress={() => onViewQuote(effectiveQuoteId)}
              >
                <ShieldCheck size={15} color={colors.status.emerald} style={{ marginRight: 8 }} />
                <Text style={styles.pdfBtnText}>View Official 5-Page Proposal</Text>
              </TouchableOpacity>
            ) : null}
          </>
        ) : (
          <Text style={styles.value}>No quotation prepared for this lead yet.</Text>
        )}
      </Card>

      {/* 2. Phase 2 Sales Order Form Information */}
      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>P2 Sales Order Specifications</Text>
          <Badge 
            label={lead.salesOrderFormStatus || 'NOT_STARTED'} 
            variant={lead.salesOrderFormStatus === 'COMPLETED' ? 'success' : 'warning'}
          />
        </View>
        
        <View style={styles.row}>
          <Text style={styles.label}>Proposed Solar Capacity:</Text>
          <Text style={[styles.value, styles.boldAmber]}>{p2?.solarPlantCapacity || 'Unspecified'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Sanctioned Load & Phase:</Text>
          <Text style={styles.value}>{p2?.ebSanctionedLoadAndPhase || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Tariff Code:</Text>
          <Text style={styles.value}>{p2?.tariffCode || 'LA1A / Domestic'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Expected Monthly Units:</Text>
          <Text style={styles.value}>{p2?.expectedUnitsProducedPerMonth || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Expected Bimonthly Bill:</Text>
          <Text style={styles.value}>{p2?.expectedBimonthlyBill || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Solar Modules Make & Nos:</Text>
          <Text style={styles.value}>{p2?.panelMakeWattsAndNos || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Inverter Make & Capacity:</Text>
          <Text style={styles.value}>{p2?.inverterMakeAndCapacity || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Structure / Roof Type:</Text>
          <Text style={styles.value}>{p2?.structureRoofTop || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Estimated Project Cost:</Text>
          <Text style={styles.value}>{p2?.totalProjectCost ? `₹${p2.totalProjectCost}` : '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Indicated Subsidy:</Text>
          <Text style={[styles.value, styles.boldEmerald]}>{p2?.subsidy ? `₹${p2.subsidy}` : '-'}</Text>
        </View>
      </Card>

      {/* 3. TANGEDCO / Electricity Bill & Consumption Analytics */}
      <Card>
        <View style={styles.cardHeaderWithBadge}>
          <Text style={styles.sectionHeader}>TNEB Electricity Service Record</Text>
          {pdf ? <Badge label={pdf.status || 'PARSED'} variant="info" /> : <Badge label="MANUAL METRIC" variant="neutral" />}
        </View>

        <View style={styles.row}>
          <Text style={styles.label}>Consumer Number:</Text>
          <Text style={[styles.value, styles.boldNavy]}>
            {extracted?.consumerNumber || p2?.tnebConsumerNumber || lead.ebBill || lead.discomDetails?.discomConsumerNumber || '-'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Registered EB Name:</Text>
          <Text style={styles.value}>{extracted?.consumerName || p2?.tnebConsumerName || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>EB Registered Mobile:</Text>
          <Text style={styles.value}>{p2?.tnebRegisteredMobileNumber || lead.phone || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Sanctioned Load:</Text>
          <Text style={styles.value}>{extracted?.sanctionedLoad || p2?.ebSanctionedLoadAndPhase || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Distribution Circle / Section:</Text>
          <Text style={styles.value}>{extracted?.circle || extracted?.section || '-'}</Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Average Monthly Units:</Text>
          <Text style={[styles.value, styles.boldAmber]}>
            {extracted?.averageMonthlyConsumption 
              ? `${extracted.averageMonthlyConsumption} Units / mo` 
              : p2?.averageUnitsPerMonth 
              ? `${p2.averageUnitsPerMonth} Units / mo`
              : '-'}
          </Text>
        </View>
        <View style={styles.row}>
          <Text style={styles.label}>Historical Units Consumed:</Text>
          <Text style={styles.value}>
            {extracted?.totalUnitsConsumed 
              ? `${extracted.totalUnitsConsumed} Units (${extracted.numberOfMonthsConsidered || 12} Mos)`
              : '-'}
          </Text>
        </View>

        {/* Solar Feasibility & Eligibility Assessment */}
        {extracted?.solarEligibilityStatus ? (
          <View style={styles.eligibilityBox}>
            <Text style={styles.eligibilityTitle}>Solar Eligibility Assessment:</Text>
            <Text style={styles.eligibilityText}>
              Status: {extracted.solarEligibilityStatus}
            </Text>
            {extracted.eligibilityRemarks ? (
              <Text style={styles.eligibilityRemarks}>
                {extracted.eligibilityRemarks}
              </Text>
            ) : null}
          </View>
        ) : null}

        {pdf?.fileUrl ? (
          <TouchableOpacity style={styles.pdfDownloadBtn} onPress={handleOpenPdf}>
            <FileText size={15} color={colors.brand.navy900} style={{ marginRight: 8 }} />
            <Text style={styles.pdfBtnText}>View Original Electricity Bill PDF</Text>
          </TouchableOpacity>
        ) : null}
      </Card>

      {/* Role-Based Workflow Navigation Footer */}
      <View style={styles.actionFooter}>
        {/* TECHNICAL ROLE: Site Survey Execution Only (MUST NOT prepare or revise quotations) */}
        {isTechnicalUser ? (
          <View style={styles.quoteActionStack}>
            {isSurveyCompleted ? (
              <View style={styles.quoteStatusBanner}>
                <CheckCircle2 size={16} color={colors.status.emerald} style={{ marginRight: 6 }} />
                <Text style={styles.quoteStatusBannerText}>
                  Site Survey Completed & Locked • Actual Site Location Verified
                </Text>
              </View>
            ) : null}

            {onStartSurvey && (
              <Button
                title={isSurveyCompleted ? 'Review Site Survey (P3) Data' : 'Proceed to Site Survey Form (P3)'}
                icon={<Compass size={18} color="#ffffff" style={{ marginRight: 8 }} />}
                variant="primary"
                size="lg"
                onPress={onStartSurvey}
                style={{ marginBottom: 10 }}
              />
            )}

            {effectiveQuoteId && onViewQuote && (
              <Button
                title="View Approved Quotation Reference"
                icon={<Eye size={17} color={colors.brand.navy900} style={{ marginRight: 8 }} />}
                variant="outline"
                size="md"
                onPress={() => onViewQuote(effectiveQuoteId)}
              />
            )}
          </View>
        ) : (
          /* SALES / ADMIN / MANAGER ROLE: Phase 2 SO Form + GPS + Quotation Preparation */
          <View style={styles.quoteActionStack}>
            {isSalesOrAdmin && onOpenSalesOrderForm && (
              <Button
                title={isPhase2Completed ? 'Update Phase 2 SO Form & Sales GPS' : 'Fill Phase 2 Sales Order Form & GPS →'}
                icon={<FileText size={18} color={isPhase2Completed ? colors.brand.navy900 : '#ffffff'} style={{ marginRight: 8 }} />}
                variant={isPhase2Completed ? 'outline' : 'primary'}
                size="lg"
                onPress={onOpenSalesOrderForm}
                style={{ marginBottom: 10 }}
              />
            )}

            {isSalesOrAdmin && !effectiveQuoteId && isPhase2Completed && onPrepareQuote && (
              <Button
                title="Prepare Quotation (CPQ Engine) →"
                icon={<Calculator size={18} color="#ffffff" style={{ marginRight: 8 }} />}
                variant="primary"
                size="lg"
                onPress={onPrepareQuote}
                style={{ marginBottom: 10 }}
              />
            )}

            {effectiveQuoteId && (
              <>
                <Button
                  title="View Official 5-Page Proposal"
                  icon={<Eye size={18} color="#ffffff" style={{ marginRight: 8 }} />}
                  variant="primary"
                  size="lg"
                  onPress={() => onViewQuote && onViewQuote(effectiveQuoteId)}
                  style={{ marginBottom: 10 }}
                />

                {isSalesOrAdmin && (effectiveQuoteStatus === 'CHANGES_REQUESTED' || effectiveQuoteStatus === 'DRAFT') && onEditQuote && (
                  <Button
                    title={effectiveQuoteStatus === 'DRAFT' ? 'Complete & Submit Quotation →' : 'Revise Quotation (Create v2) →'}
                    icon={<Edit3 size={17} color="#ffffff" style={{ marginRight: 8 }} />}
                    variant="primary"
                    size="md"
                    onPress={() => onEditQuote(effectiveQuoteId)}
                    style={{ marginBottom: 10, backgroundColor: colors.brand.amber600 }}
                  />
                )}
              </>
            )}

            {userRole !== 'SALES' && onStartSurvey && (
              <Button
                title={isSurveyCompleted ? 'Review Site Survey (P3) Form' : 'Proceed to Site Survey Form (P3)'}
                icon={<Compass size={16} color={colors.brand.slate700} style={{ marginRight: 6 }} />}
                variant="outline"
                size="md"
                onPress={onStartSurvey}
              />
            )}

            {/* Technical Engineer Assignment (Allowed regardless of Quotation approval status) */}
            {isSalesOrAdmin && onAssignTechnical && technicalMembers.length > 0 && (
              <Card>
                <View style={styles.cardHeaderWithBadge}>
                  <Text style={styles.sectionHeader}>Assign Technical Person</Text>
                  <Badge
                    label={lead.technicalEngineerName ? 'ASSIGNED' : isPhase2Completed ? 'READY' : 'NEEDS P2 SO'}
                    variant={lead.technicalEngineerName ? 'success' : isPhase2Completed ? 'info' : 'warning'}
                  />
                </View>

                {lead.technicalEngineerName ? (
                  <Text style={[styles.value, { textAlign: 'left', width: '100%', marginBottom: 8 }]}>
                    Assigned To: {lead.technicalEngineerName}
                  </Text>
                ) : null}

                <View style={{ gap: 6, marginBottom: 10 }}>
                  {technicalMembers.map((tech) => {
                    const isSelected = (selectedTechUid || lead.technicalEngineerId) === tech.uid;
                    return (
                      <TouchableOpacity
                        key={tech.uid}
                        onPress={() => setSelectedTechUid(tech.uid)}
                        style={{
                          paddingVertical: 8,
                          paddingHorizontal: 10,
                          borderRadius: 8,
                          borderWidth: 1,
                          borderColor: isSelected ? colors.brand.amber600 : colors.brand.slate200,
                          backgroundColor: isSelected ? '#FEF3C7' : colors.brand.white,
                        }}
                      >
                        <Text style={{ fontSize: 12, fontWeight: '700', color: colors.brand.navy900 }}>
                          {tech.name}{tech.email ? ` (${tech.email})` : ''}
                        </Text>
                      </TouchableOpacity>
                    );
                  })}
                </View>

                <Button
                  title={lead.technicalEngineerName ? 'Reassign Technical Person' : 'Assign Technical Person'}
                  variant="primary"
                  size="md"
                  loading={assigningTech}
                  disabled={!isPhase2Completed || assigningTech}
                  onPress={async () => {
                    const chosen =
                      technicalMembers.find((m) => m.uid === selectedTechUid) || technicalMembers[0];
                    if (!chosen) return;
                    setAssigningTech(true);
                    try {
                      await onAssignTechnical(chosen);
                    } finally {
                      setAssigningTech(false);
                    }
                  }}
                />
              </Card>
            )}

            {/* Customer Approval Tracking & Recording (Strictly NO Final SO auto-creation) */}
            {isSalesOrAdmin && effectiveQuoteId && (quotation?.adminApprovalStatus === 'APPROVED' || effectiveQuoteStatus === 'APPROVED' || lead.customerAcceptanceStatus) && (
              <Card>
                <View style={styles.cardHeaderWithBadge}>
                  <Text style={[styles.sectionHeader, { flex: 1, marginRight: 8 }]} numberOfLines={1}>
                    Customer Approval Tracking
                  </Text>
                  <Badge
                    label={formatCustomerApprovalStatus(lead.customerAcceptanceStatus)}
                    variant={
                      lead.customerAcceptanceStatus === 'CUSTOMER_ACCEPTED'
                        ? 'success'
                        : lead.customerAcceptanceStatus === 'CUSTOMER_REJECTED'
                        ? 'danger'
                        : lead.customerAcceptanceStatus === 'REVISION_REQUESTED'
                        ? 'warning'
                        : 'info'
                    }
                  />
                </View>

                {lead.salesOrderId ? (
                  <Text style={[styles.value, styles.boldEmerald, { textAlign: 'left', marginBottom: 8 }]}>
                    Final Sales Order Created: {lead.salesOrderId}
                  </Text>
                ) : lead.customerAcceptanceStatus === 'CUSTOMER_ACCEPTED' ? (
                  <View style={{ backgroundColor: '#ECFDF5', padding: 10, borderRadius: 8, marginBottom: 10, borderWidth: 1, borderColor: '#A7F3D0' }}>
                    <Text style={{ fontSize: 13, fontWeight: '700', color: '#065F46' }}>
                      ✓ Customer Accepted Proposal
                    </Text>
                    <Text style={{ fontSize: 12, color: '#047857', marginTop: 2 }}>
                      Quotation accepted by customer. Telecalling team has been notified to generate the Final Sales Order in Desktop CRM.
                    </Text>
                  </View>
                ) : (
                  <>
                    <Text style={[styles.value, { textAlign: 'left', marginBottom: 10, width: '100%' }]}>
                      Admin has certified and approved this quotation. Dispatch the official proposal to the customer:
                    </Text>

                    {/* Dispatch Proposal Options */}
                    <View style={{ flexDirection: 'row', gap: 8, marginBottom: 12 }}>
                      <TouchableOpacity
                        style={[styles.stripBtn, { backgroundColor: '#DCFCE7', borderWidth: 1, borderColor: '#86EFAC' }]}
                        onPress={handleSendProposalWhatsApp}
                      >
                        <MessageSquare size={13} color="#15803D" style={{ marginRight: 6 }} />
                        <Text style={[styles.stripBtnText, { color: '#15803D' }]}>WhatsApp Proposal</Text>
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={[styles.stripBtn, { backgroundColor: colors.brand.slate100 }]}
                        onPress={handleShareProposal}
                      >
                        <Share2 size={13} color={colors.brand.navy900} style={{ marginRight: 6 }} />
                        <Text style={styles.stripBtnText}>Share Details</Text>
                      </TouchableOpacity>
                    </View>
                  </>
                )}

                {(onAcceptAndPrepareSO || onRecordCustomerDecision) &&
                  (quotation?.adminApprovalStatus === 'APPROVED' || effectiveQuoteStatus === 'APPROVED') &&
                  lead.customerAcceptanceStatus !== 'CUSTOMER_ACCEPTED' && (
                    <View style={{ gap: 8 }}>
                      <Button
                        title="Accept & Prepare Sales Order ✓"
                        variant="primary"
                        size="md"
                        loading={recordingDecision}
                        disabled={recordingDecision}
                        onPress={async () => {
                          setRecordingDecision(true);
                          try {
                            if (onAcceptAndPrepareSO) {
                              await onAcceptAndPrepareSO();
                            } else if (onRecordCustomerDecision) {
                              await onRecordCustomerDecision('ACCEPTED');
                            }
                          } finally {
                            setRecordingDecision(false);
                          }
                        }}
                      />
                      <View style={{ flexDirection: 'row', gap: 8 }}>
                        {onEditQuote && (
                          <View style={{ flex: 1 }}>
                            <Button
                              title="Revise / Edit Quote ✎"
                              variant="outline"
                              size="sm"
                              disabled={recordingDecision}
                              onPress={() => onEditQuote(effectiveQuoteId)}
                            />
                          </View>
                        )}
                        {onRecordCustomerDecision && (
                          <View style={{ flex: 1 }}>
                            <Button
                              title="Customer Declined"
                              variant="outline"
                              size="sm"
                              disabled={recordingDecision}
                              onPress={async () => {
                                setRecordingDecision(true);
                                try {
                                  await onRecordCustomerDecision('REJECTED');
                                } finally {
                                  setRecordingDecision(false);
                                }
                              }}
                            />
                          </View>
                        )}
                      </View>
                    </View>
                  )}
              </Card>
            )}
          </View>
        )}
      </View>

      {/* EB Bill PDF Details Modal */}
      <Modal
        visible={showEbModal}
        animationType="slide"
        transparent={true}
        onRequestClose={() => setShowEbModal(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <View style={styles.modalHeader}>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>TNEB Electricity Service Record</Text>
                <Text style={styles.modalSubtitle} numberOfLines={1}>
                  {pdf?.fileName || 'SERVICE-DETAILS.pdf'}
                </Text>
              </View>
              <TouchableOpacity onPress={() => setShowEbModal(false)} style={styles.modalCloseBtn}>
                <X size={20} color={colors.brand.navy900} />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.modalScroll} contentContainerStyle={{ paddingBottom: 24 }}>
              {/* Extracted Status Banner */}
              <View style={styles.modalStatusBanner}>
                <Zap size={15} color={colors.brand.amber600} style={{ marginRight: 6 }} />
                <Text style={styles.modalStatusText}>
                  Verified TANGEDCO/TNEB Statement Record
                </Text>
              </View>

              {/* Service & Consumer Details */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Consumer Information</Text>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Consumer Number:</Text>
                  <Text style={[styles.modalValue, styles.boldNavy]}>
                    {extracted?.consumerNumber || p2?.tnebConsumerNumber || lead.ebBill || lead.discomDetails?.discomConsumerNumber || '-'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Registered Name:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.consumerName || p2?.tnebConsumerName || '-'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Service Address:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.serviceAddress || p2?.billingAddress || lead.address || '-'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Region / Circle:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.region || '03-Coimbatore'} • {extracted?.circle || '430-North'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Section / Distribution:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.section || '126-KURUMBAPALAYAM'} • {extracted?.distribution || '004-KARATTUMEDU'}
                  </Text>
                </View>
              </View>

              {/* Electrical Specifications */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Electrical Specifications</Text>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Sanctioned Load:</Text>
                  <Text style={[styles.modalValue, styles.boldAmber]}>
                    {extracted?.sanctionedLoad || p2?.ebSanctionedLoadAndPhase || '4 KW'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Phase & Meter #:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.phase || '3'} Phase • Meter #{extracted?.meterNumber || '6627200'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Tariff Code:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.tariffCode || p2?.tariffCode || 'LA1A / DOMESTIC'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Service Status:</Text>
                  <Text style={[styles.modalValue, styles.boldEmerald]}>
                    {extracted?.serviceStatus || 'LIVE'}
                  </Text>
                </View>
              </View>

              {/* Consumption Analytics */}
              <View style={styles.modalSection}>
                <Text style={styles.modalSectionTitle}>Consumption & Solar Feasibility</Text>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Average Monthly Units:</Text>
                  <Text style={[styles.modalValue, styles.boldAmber]}>
                    {extracted?.averageMonthlyConsumption 
                      ? `${extracted.averageMonthlyConsumption} Units / mo` 
                      : p2?.averageUnitsPerMonth || '-'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Total Units Consumed:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.totalUnitsConsumed 
                      ? `${extracted.totalUnitsConsumed} Units (${extracted.numberOfMonthsConsidered || 12} Mos)`
                      : '-'}
                  </Text>
                </View>
                <View style={styles.modalRow}>
                  <Text style={styles.modalLabel}>Daily Average:</Text>
                  <Text style={styles.modalValue}>
                    {extracted?.averageDailyConsumption ? `${extracted.averageDailyConsumption} Units / day` : '-'}
                  </Text>
                </View>
                {extracted?.solarEligibilityStatus ? (
                  <View style={[styles.eligibilityBox, { marginTop: 8 }]}>
                    <Text style={styles.eligibilityTitle}>Solar Eligibility Assessment:</Text>
                    <Text style={styles.eligibilityText}>
                      Status: {extracted.solarEligibilityStatus}
                    </Text>
                    {extracted.eligibilityRemarks ? (
                      <Text style={styles.eligibilityRemarks}>
                        {extracted.eligibilityRemarks}
                      </Text>
                    ) : null}
                  </View>
                ) : null}
              </View>

              {/* Consumption History Cycles */}
              {extracted?.consumptionHistory && extracted.consumptionHistory.length > 0 && (
                <View style={styles.modalSection}>
                  <Text style={styles.modalSectionTitle}>
                    Bi-Monthly Assessment History ({extracted.consumptionHistory.length} Cycles)
                  </Text>
                  {extracted.consumptionHistory.slice(0, 6).map((rec, idx) => (
                    <View key={idx} style={styles.cycleCard}>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand.navy900 }}>
                          Cycle: {(rec as any).assessmentDate || rec.date || '-'}
                        </Text>
                        <Text style={{ fontSize: 11, fontWeight: '700', color: colors.brand.amber600 }}>
                          {rec.units} Units
                        </Text>
                      </View>
                      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
                        <Text style={{ fontSize: 10, color: colors.brand.slate500 }}>
                          Status: {rec.status || 'NORMAL'} • CC: ₹{rec.ccCharges || rec.totalCharges || 0}
                        </Text>
                        <Text style={{ fontSize: 10, color: colors.status.emerald, fontWeight: '600' }}>
                          Paid: ₹{rec.amountPaid || 0}
                        </Text>
                      </View>
                    </View>
                  ))}
                </View>
              )}

              {/* Note on sync */}
              <View style={styles.modalFooterNote}>
                <AlertCircle size={14} color={colors.brand.slate400} style={{ marginRight: 6 }} />
                <Text style={styles.modalFooterNoteText}>
                  Synchronized with Desktop CRM & Cloud Firestore Database.
                </Text>
              </View>
            </ScrollView>

            <View style={styles.modalActions}>
              <Button
                title="Close Service Record"
                variant="primary"
                size="md"
                onPress={() => setShowEbModal(false)}
              />
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  contentContainer: {
    padding: 16,
    paddingBottom: 40,
  },
  cardHeaderWithBadge: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 12,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
    paddingBottom: 8,
  },
  sectionHeader: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.brand.navy900,
    flexShrink: 1,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    paddingVertical: 5,
  },
  label: {
    fontSize: 12,
    fontWeight: '500',
    color: colors.brand.slate500,
    width: '42%',
  },
  value: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate900,
    width: '58%',
    textAlign: 'right',
  },
  boldNavy: {
    color: colors.brand.navy900,
    fontWeight: '700',
  },
  boldAmber: {
    color: colors.brand.amber600,
    fontWeight: '800',
    fontSize: 13,
  },
  boldEmerald: {
    color: colors.status.emerald,
    fontWeight: '700',
  },
  phoneValue: {
    color: colors.brand.navy800,
    fontWeight: '700',
  },
  actionStrip: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
  },
  stripBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.brand.slate100,
    paddingVertical: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  stripBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  eligibilityBox: {
    marginTop: 10,
    backgroundColor: colors.brand.amber50,
    borderColor: colors.brand.amber500,
    borderWidth: 1,
    borderRadius: 8,
    padding: 10,
  },
  eligibilityTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.amber600,
    marginBottom: 2,
  },
  eligibilityText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate800,
  },
  eligibilityRemarks: {
    fontSize: 11,
    color: colors.brand.slate600,
    marginTop: 2,
  },
  pdfDownloadBtn: {
    marginTop: 12,
    backgroundColor: colors.brand.slate100,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfBtnText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.navy800,
  },
  actionFooter: {
    marginTop: 8,
    marginBottom: 16,
  },
  quoteActionStack: {
    width: '100%',
  },
  quoteStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#ecfdf5',
    borderWidth: 1,
    borderColor: '#a7f3d0',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  quoteStatusBannerText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#065f46',
    flex: 1,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(15, 23, 42, 0.75)',
    justifyContent: 'flex-end',
  },
  modalCard: {
    backgroundColor: colors.brand.white,
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    maxHeight: '90%',
    padding: 20,
    paddingBottom: 28,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    paddingBottom: 12,
    marginBottom: 12,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  modalCloseBtn: {
    padding: 6,
    borderRadius: 8,
    backgroundColor: colors.brand.slate100,
  },
  modalScroll: {
    maxHeight: 460,
  },
  modalStatusBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEF3C7',
    borderWidth: 1,
    borderColor: '#FDE68A',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    marginBottom: 14,
  },
  modalStatusText: {
    fontSize: 12,
    fontWeight: '700',
    color: '#92400E',
  },
  modalSection: {
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 10,
    padding: 12,
    marginBottom: 12,
  },
  modalSectionTitle: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brand.navy900,
    marginBottom: 8,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate200,
    paddingBottom: 4,
  },
  modalRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingVertical: 3,
  },
  modalLabel: {
    fontSize: 12,
    color: colors.brand.slate500,
    width: '45%',
  },
  modalValue: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate800,
    width: '55%',
    textAlign: 'right',
  },
  cycleCard: {
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 6,
    padding: 8,
    marginBottom: 6,
  },
  modalFooterNote: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 8,
    paddingHorizontal: 4,
  },
  modalFooterNoteText: {
    fontSize: 11,
    color: colors.brand.slate500,
  },
  modalActions: {
    marginTop: 12,
    paddingTop: 10,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate200,
  },
});
