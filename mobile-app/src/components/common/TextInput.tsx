import React, { useState } from 'react';
import { 
  View, 
  TextInput as RNTextInput, 
  Text, 
  StyleSheet, 
  TextInputProps as RNTextInputProps,
  ViewStyle 
} from 'react-native';
import { colors } from '../../config/theme';

export interface TextInputProps extends RNTextInputProps {
  label?: string;
  error?: string;
  helperText?: string;
  required?: boolean;
  containerStyle?: ViewStyle;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

export const TextInput = React.forwardRef<any, TextInputProps>(({
  label,
  error,
  helperText,
  required = false,
  containerStyle,
  leftIcon,
  rightIcon,
  style,
  onFocus,
  onBlur,
  ...rest
}, ref) => {
  const [isFocused, setIsFocused] = useState(false);

  return (
    <View style={[styles.container, containerStyle]}>
      {label ? (
        <Text style={styles.label}>
          {label}
          {required ? <Text style={styles.requiredAsterisk}> *</Text> : null}
        </Text>
      ) : null}

      <View
        style={[
          styles.inputContainer,
          rest.multiline ? { minHeight: 80, alignItems: 'flex-start', paddingTop: 8 } : null,
          isFocused ? styles.inputFocused : null,
          error ? styles.inputError : null,
        ]}
      >
        {leftIcon ? <View style={styles.iconSlot}>{leftIcon}</View> : null}
        <RNTextInput
          ref={ref}
          underlineColorAndroid="transparent"
          placeholderTextColor={rest.placeholderTextColor || colors.brand.slate500}
          textAlignVertical={rest.multiline ? 'top' : 'center'}
          style={[
            styles.input, 
            rest.multiline ? { height: '100%', minHeight: 64 } : null,
            style
          ]}
          onFocus={(e) => {
            setIsFocused(true);
            onFocus?.(e);
          }}
          onBlur={(e) => {
            setIsFocused(false);
            onBlur?.(e);
          }}
          {...rest}
        />
        {rightIcon ? <View style={styles.iconSlot}>{rightIcon}</View> : null}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    marginBottom: 16,
  },
  label: {
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand.slate800,
    marginBottom: 6,
  },
  requiredAsterisk: {
    color: colors.status.rose,
    fontWeight: '700',
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.white,
    borderWidth: 1.5,
    borderColor: colors.brand.slate200,
    borderRadius: 8,
    minHeight: 48,
    paddingHorizontal: 12,
  },
  inputFocused: {
    borderColor: colors.brand.amber500,
  },
  inputError: {
    borderColor: colors.status.rose,
  },
  iconSlot: {
    marginRight: 8,
  },
  input: {
    flex: 1,
    fontSize: 15,
    color: colors.brand.slate900,
    paddingVertical: 10,
  },
  errorText: {
    fontSize: 12,
    color: colors.status.rose,
    marginTop: 4,
    fontWeight: '500',
  },
  helperText: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 4,
  },
});
