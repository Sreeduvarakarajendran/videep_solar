import React from 'react';
import { View, StyleSheet, ViewStyle } from 'react-native';
import { colors, radius, shadows } from '../../config/theme';

export interface CardProps {
  children: React.ReactNode;
  style?: ViewStyle;
}

export const Card: React.FC<CardProps> = ({ children, style }) => {
  return <View style={[styles.card, style]}>{children}</View>;
};

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: radius.xl, // 20px modern radius
    borderWidth: 1,
    borderColor: colors.brand.slate100,
    padding: 16,
    marginBottom: 12,
    ...shadows.card,
  },
});
