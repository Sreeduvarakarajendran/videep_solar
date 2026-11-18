import React from 'react';
import { 
  TouchableOpacity, 
  Text, 
  ActivityIndicator, 
  StyleSheet, 
  StyleProp,
  ViewStyle, 
  TextStyle,
  Platform 
} from 'react-native';
import { colors, touchTarget } from '../../config/theme';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'outline' | 'export' | 'destructive';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  textStyle?: StyleProp<TextStyle>;
  icon?: React.ReactNode;
}

export const Button: React.FC<ButtonProps> = ({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  style,
  textStyle,
  icon,
}) => {
  const getContainerStyle = (): StyleProp<ViewStyle> => {
    const s: StyleProp<ViewStyle>[] = [styles.base, styles[size]];

    switch (variant) {
      case 'primary':
        s.push(styles.primary);
        break;
      case 'secondary':
        s.push(styles.secondary);
        break;
      case 'outline':
        s.push(styles.outline);
        break;
      case 'export':
        s.push(styles.export);
        break;
      case 'destructive':
        s.push(styles.destructive);
        break;
    }

    if (disabled || loading) {
      s.push(styles.disabled);
    }

    if (style) {
      s.push(style);
    }

    return s;
  };

  const getTextStyle = (): StyleProp<TextStyle> => {
    const ts: StyleProp<TextStyle>[] = [styles.textBase, styles[`${size}Text`]];

    switch (variant) {
      case 'primary':
        ts.push(styles.primaryText);
        break;
      case 'secondary':
        ts.push(styles.secondaryText);
        break;
      case 'outline':
        ts.push(styles.outlineText);
        break;
      case 'export':
        ts.push(styles.exportText);
        break;
      case 'destructive':
        ts.push(styles.destructiveText);
        break;
    }

    if (textStyle) {
      ts.push(textStyle);
    }

    return ts;
  };

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.8}
      style={getContainerStyle()}
    >
      {loading ? (
        <ActivityIndicator 
          size="small"
          color={variant === 'primary' ? colors.brand.navy900 : colors.brand.white} 
        />
      ) : (
        <>
          {icon ? <>{icon}</> : null}
          <Text style={getTextStyle()}>{title}</Text>
        </>
      )}
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  base: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 999,
    minHeight: touchTarget.minHeight,
    minWidth: touchTarget.minWidth,
    paddingHorizontal: 18,
    gap: 8,
  },
  sm: {
    height: 38,
    paddingHorizontal: 14,
  },
  md: {
    height: 48,
    paddingHorizontal: 20,
  },
  lg: {
    height: 54,
    paddingHorizontal: 26,
  },
  primary: {
    backgroundColor: colors.brand.amber500,
    borderWidth: 2,
    borderColor: colors.brand.amber100,
    shadowColor: colors.brand.amber600,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.34,
    shadowRadius: 8,
    elevation: 4,
  },
  secondary: {
    backgroundColor: colors.brand.navy900,
    borderWidth: 1.5,
    borderColor: colors.brand.navy700,
    borderBottomWidth: 3,
    borderBottomColor: colors.brand.navy950,
    shadowColor: colors.brand.navy900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.25,
    shadowRadius: 8,
    elevation: 3,
  },
  outline: {
    backgroundColor: colors.brand.white,
    borderWidth: 1.5,
    borderColor: colors.brand.navy800,
    borderBottomWidth: 3,
    borderBottomColor: colors.brand.slate300,
    shadowColor: colors.brand.slate900,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 1,
  },
  destructive: {
    backgroundColor: colors.status.rose,
    borderWidth: 1.5,
    borderColor: colors.status.roseBg,
    shadowColor: colors.status.rose,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.28,
    shadowRadius: 8,
    elevation: 3,
  },
  export: {
    backgroundColor: colors.status.emeraldDark,
    borderWidth: 1.5,
    borderColor: colors.status.emerald,
    shadowColor: colors.status.emeraldDark,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 3,
  },
  disabled: {
    opacity: 0.55,
  },
  textBase: {
    fontWeight: '700',
    textAlign: 'center',
    fontFamily: Platform.OS === 'ios' ? 'Open Sans' : 'sans-serif',
  },
  smText: {
    fontSize: 13,
  },
  mdText: {
    fontSize: 15,
  },
  lgText: {
    fontSize: 16,
  },
  primaryText: {
    color: colors.brand.white,
  },
  secondaryText: {
    color: colors.brand.white,
  },
  outlineText: {
    color: colors.brand.slate900,
  },
  exportText: {
    color: colors.brand.white,
  },
  destructiveText: {
    color: colors.brand.white,
  },
});
