import React, { useState } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import { router } from 'expo-router';
import { authService } from '../../src/services/authService';
import { Button } from '../../src/components/common/Button';
import { TextInput } from '../../src/components/common/TextInput';
import { colors } from '../../src/config/theme';

export default function ForgotPasswordScreen() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleReset = async () => {
    if (!email.trim()) {
      setError('Please enter your corporate email address.');
      return;
    }

    setError(null);
    setLoading(true);

    try {
      await authService.sendPasswordReset(email.trim());
      setSuccess(true);
    } catch (err: any) {
      setError(err?.message || 'Failed to send password reset email.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView contentContainerStyle={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Reset Password</Text>
        <Text style={styles.subtitle}>
          Enter your registered Videep account email to receive a password reset link.
        </Text>

        {success ? (
          <View style={styles.successBox}>
            <Text style={styles.successTitle}>Check your inbox</Text>
            <Text style={styles.successMessage}>
              Password reset link sent to {email}. Follow the email instructions to choose a new password.
            </Text>
            <Button
              title="Return to Sign In"
              onPress={() => router.replace('/(auth)/login')}
              style={styles.returnBtn}
            />
          </View>
        ) : (
          <>
            {error ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{error}</Text>
              </View>
            ) : null}

            <TextInput
              label="Corporate Email Address"
              placeholder="technician@videepsolar.com"
              value={email}
              onChangeText={setEmail}
              autoCapitalize="none"
              keyboardType="email-address"
              required
            />

            <Button
              title="SEND RESET LINK"
              onPress={handleReset}
              loading={loading}
              size="lg"
              style={styles.submitBtn}
            />

            <Button
              title="Back to Sign In"
              variant="outline"
              onPress={() => router.back()}
              size="md"
              style={styles.backBtn}
            />
          </>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
    backgroundColor: colors.brand.slate50,
  },
  card: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    padding: 24,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
  },
  title: {
    fontSize: 20,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  subtitle: {
    fontSize: 13,
    color: colors.brand.slate500,
    marginTop: 6,
    marginBottom: 20,
  },
  submitBtn: {
    marginTop: 8,
  },
  backBtn: {
    marginTop: 12,
  },
  errorBox: {
    backgroundColor: colors.status.roseBg,
    borderColor: colors.status.rose,
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 16,
  },
  errorText: {
    color: colors.status.rose,
    fontSize: 13,
  },
  successBox: {
    backgroundColor: colors.status.emeraldBg,
    borderRadius: 8,
    padding: 16,
    alignItems: 'center',
  },
  successTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.status.emerald,
  },
  successMessage: {
    fontSize: 13,
    color: colors.brand.slate700,
    marginTop: 6,
    textAlign: 'center',
  },
  returnBtn: {
    marginTop: 16,
    width: '100%',
  },
});
