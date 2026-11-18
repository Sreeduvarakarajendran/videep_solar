import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Linking } from 'react-native';
import { 
  MapPin, 
  Phone, 
  MessageSquare, 
  Navigation, 
  FileText, 
  Check, 
  Compass, 
  CheckCircle,
  Zap,
  Calendar,
  UserCheck,
  Calculator,
  ArrowRight,
  Eye,
  Edit3
} from 'lucide-react-native';
import { router } from 'expo-router';
import { AssignmentItem } from '../../services/assignmentService';
import { Badge } from '../common/Badge';
import { Button } from '../common/Button';
import { colors, radius, shadows } from '../../config/theme';
import { sanitizeLeadNumber, sanitizeText } from '../../utils/sanitizer';

export interface AssignmentCardProps {
  assignment: AssignmentItem;
  onPress: () => void;
  onAccept?: () => void;
  onStartVisit?: () => void;
  onPrepareQuote?: () => void;
  onViewQuote?: (quoteId?: string) => void;
  isTechnician?: boolean;
}

export const AssignmentCard: React.FC<AssignmentCardProps> = ({
  assignment,
  onPress,
  onAccept,
  onStartVisit,
  onPrepareQuote,
  onViewQuote,
  isTechnician = true,
}) => {
  const handleCall = () => {
    if (assignment.phoneNumber) {
      Linking.openURL(`tel:${assignment.phoneNumber}`);
    }
  };

  const handleWhatsApp = () => {
    if (assignment.phoneNumber) {
      const cleanPhone = assignment.phoneNumber.replace(/[^0-9]/g, '');
      const url = `whatsapp://send?phone=${cleanPhone.startsWith('91') ? cleanPhone : '91' + cleanPhone}&text=${encodeURIComponent(
        `Hello ${assignment.customerName}, this is regarding your Videep Solar installation site visit.`
      )}`;
      Linking.openURL(url).catch(() => {
        // Fallback to web link
        Linking.openURL(`https://api.whatsapp.com/send?phone=${cleanPhone}&text=${encodeURIComponent(
          `Hello ${assignment.customerName}, this is regarding your Videep Solar site survey.`
        )}`);
      });
    }
  };

  const handleNavigate = () => {
    const destination = assignment.customerAddress || `${assignment.district || assignment.city}, Tamil Nadu`;
    const url = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(destination)}`;
    Linking.openURL(url);
  };

  const getStatusBadge = () => {
    switch (assignment.status) {
      case 'COMPLETED':
      case 'SUBMITTED':
        return <Badge label="COMPLETED" variant="success" />;
      case 'IN_PROGRESS':
        return <Badge label="IN PROGRESS" variant="warning" />;
      case 'VISIT_SCHEDULED':
        return <Badge label="SCHEDULED" variant="info" />;
      default:
        return <Badge label="NEW LEAD" variant="hot" />;
    }
  };

  const isNewAssignment = assignment.status === 'NOT_STARTED';
  const isSurveyCompleted = assignment.status === 'COMPLETED' || assignment.status === 'SUBMITTED';

  // Format date nicely
  const formatDate = (isoString?: string) => {
    if (!isoString) return 'Recent';
    try {
      const d = new Date(isoString);
      return d.toLocaleDateString('en-IN', {
        day: '2-digit',
        month: 'short',
      });
    } catch {
      return isoString.split('T')[0];
    }
  };

  const getCustomerInitial = (name?: string) => {
    if (!name) return 'C';
    return name.trim().charAt(0).toUpperCase();
  };

  return (
    <TouchableOpacity activeOpacity={0.92} onPress={onPress} style={styles.card}>
      {/* 1. Header: Customer Initial Avatar + Customer Info + Status Badge */}
      <View style={styles.headerRow}>
        <View style={styles.customerAvatar}>
          <Text style={styles.customerAvatarText}>
            {getCustomerInitial(assignment.customerName)}
          </Text>
        </View>

        <View style={styles.customerMeta}>
          <Text style={styles.customerName} numberOfLines={1}>
            {sanitizeText(assignment.customerName)}
          </Text>
          <View style={styles.leadIdRow}>
            <Text style={styles.leadNumberText}>{sanitizeLeadNumber(assignment.leadNumber)}</Text>
            <Text style={styles.bulletDot}>•</Text>
            <Text style={styles.cityText} numberOfLines={1}>
              {assignment.district || assignment.city || 'Tamil Nadu'}
            </Text>
          </View>
        </View>

        <View style={styles.statusBadgeWrapper}>
          {getStatusBadge()}
        </View>
      </View>

      {/* 2. Highlight Row: Capacity Chip + Priority Chip + Date */}
      <View style={styles.highlightPillsRow}>
        {assignment.solarPlantCapacity ? (
          <View style={styles.capacityChip}>
            <Zap size={12} color={colors.status.amberDark} style={{ marginRight: 4 }} />
            <Text style={styles.capacityChipText}>{assignment.solarPlantCapacity}</Text>
          </View>
        ) : null}

        {assignment.priority === 'HIGH' ? (
          <View style={styles.priorityChipHigh}>
            <Text style={styles.priorityChipHighText}>HIGH PRIORITY</Text>
          </View>
        ) : (
          <View style={styles.priorityChipNormal}>
            <Text style={styles.priorityChipNormalText}>NORMAL</Text>
          </View>
        )}

        <View style={styles.dateChip}>
          <Calendar size={11} color={colors.brand.slate400} style={{ marginRight: 4 }} />
          <Text style={styles.dateChipText}>{formatDate(assignment.assignmentDate)}</Text>
        </View>
      </View>

      {/* 3. Address Snippet */}
      {assignment.customerAddress ? (
        <View style={styles.addressRow}>
          <MapPin size={13} color={colors.brand.slate400} style={styles.addressIcon} />
          <Text style={styles.addressText} numberOfLines={1}>
            {assignment.customerAddress}
          </Text>
        </View>
      ) : null}

      {/* 4. Salesperson Attribution */}
      {assignment.assignedSalespersonName ? (
        <View style={styles.salesRow}>
          <UserCheck size={12} color={colors.brand.slate400} style={{ marginRight: 5 }} />
          <Text style={styles.salesText}>
            Sales Rep: <Text style={styles.salesHighlight}>{assignment.assignedSalespersonName}</Text>
          </Text>
        </View>
      ) : null}

      {/* 5. Modern Quick Action Pill Buttons */}
      <View style={styles.actionPillsStrip}>
        {assignment.phoneNumber ? (
          <TouchableOpacity style={[styles.actionPillBtn, { flex: 0.85 }]} onPress={handleCall}>
            <View style={[styles.pillIconDot, { backgroundColor: colors.status.blueBg }]}>
              <Phone size={11} color={colors.status.blueDark} />
            </View>
            <Text style={styles.actionPillText} numberOfLines={1}>Call</Text>
          </TouchableOpacity>
        ) : null}

        {assignment.phoneNumber ? (
          <TouchableOpacity style={[styles.actionPillBtn, { flex: 1.35 }]} onPress={handleWhatsApp}>
            <View style={[styles.pillIconDot, { backgroundColor: colors.status.emeraldBg }]}>
              <MessageSquare size={11} color={colors.status.emeraldDark} />
            </View>
            <Text style={styles.actionPillText} numberOfLines={1}>WhatsApp</Text>
          </TouchableOpacity>
        ) : null}

        <TouchableOpacity style={[styles.actionPillBtn, { flex: 0.85 }]} onPress={handleNavigate}>
          <View style={[styles.pillIconDot, { backgroundColor: colors.status.amberBg }]}>
            <Navigation size={11} color={colors.status.amberDark} />
          </View>
          <Text style={styles.actionPillText} numberOfLines={1}>Map</Text>
        </TouchableOpacity>

        <TouchableOpacity style={[styles.actionPillBtn, { flex: 0.95 }]} onPress={onPress}>
          <View style={[styles.pillIconDot, { backgroundColor: colors.brand.slate100 }]}>
            <FileText size={11} color={colors.brand.slate600} />
          </View>
          <Text style={styles.actionPillText} numberOfLines={1}>Details</Text>
        </TouchableOpacity>
      </View>

      {/* 6. Primary Action CTA Button */}
      <View style={styles.primaryActionRow}>
        {isTechnician && isNewAssignment && onAccept ? (
          <Button
            title="Accept Assignment"
            icon={<Check size={16} color="#ffffff" style={{ marginRight: 6 }} />}
            variant="primary"
            size="md"
            onPress={onAccept}
            style={styles.fullWidthBtn}
          />
        ) : !isSurveyCompleted ? (
          <Button
            title="Start Site Survey"
            icon={<Compass size={16} color="#ffffff" style={{ marginRight: 6 }} />}
            variant="primary"
            size="md"
            onPress={onStartVisit || onPress}
            style={styles.fullWidthBtn}
          />
        ) : assignment.rawLead?.quotationId ? (
          <View style={styles.dualActionRow}>
            <Button
              title="View Proposal"
              icon={<Eye size={15} color={colors.brand.navy900} style={{ marginRight: 6 }} />}
              variant="outline"
              size="md"
              onPress={() => {
                if (onViewQuote) onViewQuote(assignment.rawLead.quotationId);
                else router.push(`/quotations/${assignment.rawLead.quotationId}` as any);
              }}
              style={{ flex: 1 }}
            />
            {assignment.rawLead.quotationStatus === 'CHANGES_REQUESTED' ? (
              <Button
                title="Revise Quote"
                icon={<Edit3 size={15} color="#ffffff" style={{ marginRight: 6 }} />}
                variant="primary"
                size="md"
                onPress={() => {
                  router.push({
                    pathname: '/jobs/[id]/prepare-quote',
                    params: { id: assignment.leadId, quoteId: assignment.rawLead.quotationId }
                  });
                }}
                style={{ flex: 1 }}
              />
            ) : null}
          </View>
        ) : (
          <View style={styles.dualActionRow}>
            <Button
              title="Survey Info"
              icon={<CheckCircle size={15} color={colors.brand.slate600} style={{ marginRight: 5 }} />}
              variant="outline"
              size="md"
              onPress={onPress}
              style={{ flex: 1 }}
            />
            <Button
              title="Prepare Quote →"
              icon={<Calculator size={15} color="#ffffff" style={{ marginRight: 6 }} />}
              variant="primary"
              size="md"
              onPress={() => {
                if (onPrepareQuote) onPrepareQuote();
                else router.push({
                  pathname: '/jobs/[id]/prepare-quote',
                  params: { id: assignment.leadId }
                });
              }}
              style={{ flex: 1.4 }}
            />
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl, // Modern 20px radius
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  customerAvatar: {
    width: 42,
    height: 42,
    borderRadius: radius.full,
    backgroundColor: colors.brand.navy900,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
    ...shadows.sm,
  },
  customerAvatarText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.brand.amber500,
  },
  customerMeta: {
    flex: 1,
  },
  customerName: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.brand.slate900,
    letterSpacing: -0.2,
  },
  leadIdRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: 2,
    gap: 6,
  },
  leadNumberText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
  bulletDot: {
    fontSize: 10,
    color: colors.brand.slate400,
  },
  cityText: {
    fontSize: 11,
    color: colors.brand.slate500,
    fontWeight: '500',
  },
  statusBadgeWrapper: {
    alignSelf: 'flex-start',
  },
  highlightPillsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: 6,
    marginBottom: 10,
  },
  capacityChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.status.amberBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  capacityChipText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.status.amberDark,
  },
  priorityChipHigh: {
    backgroundColor: colors.status.roseBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  priorityChipHighText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.status.roseDark,
  },
  priorityChipNormal: {
    backgroundColor: colors.brand.slate100,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  priorityChipNormalText: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  dateChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.slate50,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  dateChipText: {
    fontSize: 10,
    color: colors.brand.slate500,
    fontWeight: '500',
  },
  addressRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 6,
    paddingHorizontal: 2,
  },
  addressIcon: {
    marginRight: 6,
    flexShrink: 0,
  },
  addressText: {
    fontSize: 12,
    color: colors.brand.slate600,
    flex: 1,
  },
  salesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
    paddingHorizontal: 2,
  },
  salesText: {
    fontSize: 11,
    color: colors.brand.slate500,
  },
  salesHighlight: {
    fontWeight: '600',
    color: colors.brand.slate800,
  },
  actionPillsStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: 6,
    marginBottom: 12,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
  },
  actionPillBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.slate50,
    paddingVertical: 7,
    paddingHorizontal: 4,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    gap: 3,
  },
  pillIconDot: {
    width: 18,
    height: 18,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionPillText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.brand.slate800,
  },
  primaryActionRow: {
    marginTop: 2,
  },
  dualActionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fullWidthBtn: {
    width: '100%',
    borderRadius: radius.md,
  },
});
