import React from 'react';
import { View, Text, StyleSheet, ViewStyle, TextStyle } from 'react-native';
import { colors } from '../../config/theme';

export interface BadgeProps {
  label?: string;
  text?: string;
  variant?: 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'hot' | 'warm' | 'cold';
  style?: ViewStyle;
  textStyle?: TextStyle;
}

export const Badge: React.FC<BadgeProps> = ({
  label,
  text,
  variant = 'neutral',
  style,
  textStyle,
}) => {
  const displayLabel = label || text || '';
  const getBadgeStyle = () => {
    switch (variant) {
      case 'success':
        return { bg: colors.status.emeraldBg, text: colors.status.emerald };
      case 'warning':
      case 'warm':
        return { bg: colors.status.amberBg, text: colors.brand.amber600 };
      case 'danger':
      case 'hot':
        return { bg: colors.status.roseBg, text: colors.status.rose };
      case 'info':
        return { bg: colors.status.blueBg, text: colors.status.blue };
      case 'cold':
        return { bg: colors.brand.slate100, text: colors.brand.slate600 };
      default:
        return { bg: colors.brand.slate100, text: colors.brand.slate800 };
    }
  };

  const scheme = getBadgeStyle();

  return (
    <View style={[styles.badge, { backgroundColor: scheme.bg }, style]}>
      <Text style={[styles.text, { color: scheme.text }, textStyle]}>
        {displayLabel}
      </Text>
    </View>
  );
};

const styles = StyleSheet.create({
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 9999,
    alignSelf: 'flex-start',
    alignItems: 'center',
    justifyContent: 'center',
  },
  text: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
});
