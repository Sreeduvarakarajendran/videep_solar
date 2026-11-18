import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { 
  Users, 
  ClipboardList, 
  Clock, 
  CheckCircle2, 
  AlertTriangle, 
  FileEdit, 
  MapPin, 
  Zap, 
  FileCheck 
} from 'lucide-react-native';
import { colors, radius, shadows } from '../../config/theme';

export interface KPIStatCardProps {
  title: string;
  value: number | string;
  subtitle?: string;
  variant?: 'amber' | 'emerald' | 'rose' | 'blue' | 'indigo' | 'neutral';
  icon?: React.ReactNode;
  onPress?: () => void;
}

export const KPIStatCard: React.FC<KPIStatCardProps> = ({
  title,
  value,
  subtitle,
  variant = 'neutral',
  icon,
  onPress,
}) => {
  const getThemeConfig = () => {
    switch (variant) {
      case 'amber':
        return {
          textColor: colors.status.amberDark,
          bgColor: colors.status.amberBg,
          dotColor: colors.status.amber,
          defaultIcon: <Zap size={16} color={colors.status.amberDark} />,
        };
      case 'emerald':
        return {
          textColor: colors.status.emeraldDark,
          bgColor: colors.status.emeraldBg,
          dotColor: colors.status.emerald,
          defaultIcon: <CheckCircle2 size={16} color={colors.status.emeraldDark} />,
        };
      case 'rose':
        return {
          textColor: colors.status.roseDark,
          bgColor: colors.status.roseBg,
          dotColor: colors.status.rose,
          defaultIcon: <AlertTriangle size={16} color={colors.status.roseDark} />,
        };
      case 'blue':
        return {
          textColor: colors.status.blueDark,
          bgColor: colors.status.blueBg,
          dotColor: colors.status.blue,
          defaultIcon: <Users size={16} color={colors.status.blueDark} />,
        };
      case 'indigo':
        return {
          textColor: colors.status.indigoDark,
          bgColor: colors.status.indigoBg,
          dotColor: colors.status.indigo,
          defaultIcon: <FileCheck size={16} color={colors.status.indigoDark} />,
        };
      default:
        return {
          textColor: colors.brand.navy800,
          bgColor: colors.brand.slate100,
          dotColor: colors.brand.slate500,
          defaultIcon: <ClipboardList size={16} color={colors.brand.navy800} />,
        };
    }
  };

  const theme = getThemeConfig();

  // Dynamic icon detection if not explicitly passed
  const renderIcon = () => {
    if (icon) return icon;
    const lower = title.toLowerCase();
    if (lower.includes('lead') || lower.includes('assign')) {
      return <Users size={16} color={theme.textColor} />;
    }
    if (lower.includes('survey')) {
      return <ClipboardList size={16} color={theme.textColor} />;
    }
    if (lower.includes('pending') || lower.includes('awaiting')) {
      return <Clock size={16} color={theme.textColor} />;
    }
    if (lower.includes('approved') || lower.includes('complete')) {
      return <CheckCircle2 size={16} color={theme.textColor} />;
    }
    if (lower.includes('reject') || lower.includes('changes')) {
      return <AlertTriangle size={16} color={theme.textColor} />;
    }
    if (lower.includes('draft')) {
      return <FileEdit size={16} color={theme.textColor} />;
    }
    if (lower.includes('visit')) {
      return <MapPin size={16} color={theme.textColor} />;
    }
    return theme.defaultIcon;
  };

  const CardContainer = onPress ? TouchableOpacity : View;

  return (
    <CardContainer 
      style={styles.card}
      {...(onPress ? { activeOpacity: 0.8, onPress } : {})}
    >
      {/* Top Row: Title + Rounded Icon Squircle */}
      <View style={styles.topRow}>
        <Text style={styles.title} numberOfLines={2}>
          {title}
        </Text>
        <View style={[styles.iconBadge, { backgroundColor: theme.bgColor }]}>
          {renderIcon()}
        </View>
      </View>

      {/* Middle: Prominent Bold Metric */}
      <View style={styles.metricRow}>
        <Text style={styles.value}>{value}</Text>
      </View>

      {/* Bottom Row: Modern Pill Badge / Subtitle */}
      {subtitle ? (
        <View style={styles.subtitlePill}>
          <View style={[styles.dot, { backgroundColor: theme.dotColor }]} />
          <Text style={styles.subtitleText} numberOfLines={1}>
            {subtitle}
          </Text>
        </View>
      ) : null}
    </CardContainer>
  );
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl, // 20px modern radius like Reference 2
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    padding: 14,
    marginBottom: 10,
    flex: 1,
    ...shadows.card,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
    minHeight: 34,
  },
  title: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate500,
    letterSpacing: 0.1,
    flex: 1,
    paddingRight: 6,
    lineHeight: 16,
  },
  iconBadge: {
    width: 32,
    height: 32,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  metricRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: 8,
  },
  value: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.brand.slate900,
    letterSpacing: -0.5,
  },
  subtitlePill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.slate50,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    alignSelf: 'flex-start',
    borderWidth: 1,
    borderColor: colors.brand.slate100,
  },
  dot: {
    width: 5,
    height: 5,
    borderRadius: 2.5,
    marginRight: 6,
  },
  subtitleText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
});
