import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity,
  Image,
  Modal
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AlertCircle, Eye, EyeOff, ShieldAlert, CheckCircle2 } from 'lucide-react-native';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/stores/useAuthStore';
import { Button } from '../../src/components/common/Button';
import { TextInput } from '../../src/components/common/TextInput';
import { colors } from '../../src/config/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // First-Login Password Change State
  const [showPasswordChangeModal, setShowPasswordChangeModal] = useState(false);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [passwordChangeLoading, setPasswordChangeLoading] = useState(false);
  const [passwordChangeError, setPasswordChangeError] = useState<string | null>(null);
  const [passwordChangeSuccess, setPasswordChangeSuccess] = useState(false);

  const { setAuthUser, setProfile, profile } = useAuthStore();

  const navigateToRoleDashboard = (userRole?: string) => {
    if (userRole === 'ADMIN' || userRole === 'MANAGER') {
      router.replace('/(admin)/(tabs)/dashboard');
    } else if (userRole === 'SALES') {
      router.replace('/(sales)/(tabs)/dashboard' as any);
    } else {
      router.replace('/(tech)/(tabs)/jobs');
    }
  };

  const handleLogin = async () => {
    const cleanId = identifier.trim();
    if (!cleanId || !password) {
      setErrorMessage('Please enter both your phone number or email and password.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    try {
      const user = await authService.login(cleanId, password);
      setAuthUser(user);

      const userProfile = await authService.getUserProfile(user.uid, user.email || '', user);

      if (!authService.isAccountActive(userProfile)) {
        await authService.logout();
        setErrorMessage('This account has been deactivated or suspended. Please contact your Videep administrator.');
        setLoading(false);
        return;
      }

      setProfile(userProfile);

      // Check if employee is required to change password on first login
      if (userProfile.mustChangePassword) {
        setShowPasswordChangeModal(true);
        setLoading(false);
        return;
      }

      // Route immediately based on role
      navigateToRoleDashboard(userProfile.role);
    } catch (err: any) {
      console.error('Login error:', err);
      await authService.logout().catch(() => {});
      const msg = err?.message || '';
      const code = err?.code || '';
      const lower = (msg + ' ' + code).toLowerCase();

      if (
        lower.includes('user-not-found') ||
        lower.includes('wrong-password') ||
        lower.includes('invalid-credential') ||
        lower.includes('invalid-login-credentials')
      ) {
        setErrorMessage('Invalid phone number/email or password. Please verify your credentials.');
      } else if (lower.includes('too-many-requests')) {
        setErrorMessage('Access temporarily blocked due to multiple failed attempts. Please try again later.');
      } else if (lower.includes('user-disabled') || lower.includes('deactivated') || lower.includes('suspended')) {
        setErrorMessage('This account has been deactivated. Please contact your Videep administrator.');
      } else if (lower.includes('network') || lower.includes('offline')) {
        setErrorMessage('Network error: Unable to connect to authentication server. Please check your internet connection.');
      } else {
        setErrorMessage(msg || 'Login failed. Please check your connection.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordChangeSubmit = async () => {
    setPasswordChangeError(null);
    if (newPassword.length < 6) {
      setPasswordChangeError('Password must be at least 6 characters long.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordChangeError('Passwords do not match. Please re-enter.');
      return;
    }

    setPasswordChangeLoading(true);
    try {
      await authService.changePassword(newPassword);
      setPasswordChangeSuccess(true);
      if (profile) {
        setProfile({
          ...profile,
          mustChangePassword: false,
        });
      }

      setTimeout(() => {
        setShowPasswordChangeModal(false);
        navigateToRoleDashboard(profile?.role);
      }, 1000);
    } catch (err: any) {
      console.error('Password change error:', err);
      setPasswordChangeError(err?.message || 'Failed to update password. Please try again.');
    } finally {
      setPasswordChangeLoading(false);
    }
  };

  return (
    <KeyboardAvoidingView
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      style={styles.keyboardContainer}
    >
      <ScrollView 
        contentContainerStyle={[
          styles.scrollContainer,
          {
            paddingTop: Math.max(insets.top, 28),
            paddingBottom: Math.max(insets.bottom, 48),
          }
        ]} 
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        automaticallyAdjustKeyboardInsets={true}
      >
        {/* Brand Header with Company Logo */}
        <View style={styles.header}>
          <View style={styles.logoCard}>
            <Image 
              source={require('../../assets/logo.png')} 
              style={styles.logoImage}
              resizeMode="contain"
            />
          </View>
          <Text style={styles.brandTitle}>VIDEEP SOLAR</Text>
          <Text style={styles.brandSubtitle}>ENTERPRISE FIELD PORTAL</Text>
          <Text style={styles.welcomeText}>CRM • Site Survey • Quotation CPQ</Text>
        </View>

        {/* Error Alert Box */}
        {errorMessage ? (
          <View style={styles.errorBox}>
            <AlertCircle size={16} color={colors.status.rose} style={{ marginRight: 8 }} />
            <Text style={styles.errorText}>{errorMessage}</Text>
          </View>
        ) : null}

        {/* Credentials Form Card */}
        <View style={styles.formCard}>
          {/* Solar Amber Top Accent Stripe */}
          <View style={styles.accentStripe} />

          <Text style={styles.formTitle}>Sign In to Field Account</Text>
          <Text style={styles.formSubtitle}>Enter your phone number or email to access assigned jobs.</Text>

          <TextInput
            label="Phone Number or Email Address"
            placeholder="Enter phone number or email address"
            value={identifier}
            onChangeText={setIdentifier}
            autoCapitalize="none"
            keyboardType="default"
            required
          />

          <TextInput
            label="Password"
            placeholder="Enter your password"
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            required
            rightIcon={
              <TouchableOpacity 
                onPress={() => setShowPassword((prev) => !prev)} 
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                {showPassword ? (
                  <EyeOff size={18} color={colors.brand.slate400} />
                ) : (
                  <Eye size={18} color={colors.brand.slate400} />
                )}
              </TouchableOpacity>
            }
          />

          <TouchableOpacity 
            style={styles.forgotBtn} 
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <Button
            title="Sign In"
            variant="primary"
            size="lg"
            loading={loading}
            onPress={handleLogin}
            style={styles.submitBtn}
          />
        </View>

        {/* Footer */}
        <View style={styles.footerNote}>
          <Text style={styles.footerNoteText}>
            Authorized Videep Solar Team Members Only
          </Text>
          <Text style={styles.copyrightText}>
            © 2026 Videep Solar Systems Pvt Ltd. All rights reserved.
          </Text>
        </View>
      </ScrollView>

      {/* Non-dismissible First-Login Password Change Modal */}
      <Modal
        visible={showPasswordChangeModal}
        transparent
        animationType="fade"
      >
        <View style={styles.modalBackdrop}>
          <View style={styles.modalCard}>
            <View style={styles.modalAccentStripe} />

            <View style={styles.modalHeaderRow}>
              <View style={styles.modalIconBox}>
                <ShieldAlert size={22} color={colors.brand.amber600} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.modalTitle}>First Login Password Setup</Text>
                <Text style={styles.modalSubtitle}>
                  Welcome, {profile?.name || 'Employee'}! Please set your password.
                </Text>
              </View>
            </View>

            <Text style={styles.modalDescription}>
              For company security, newly provisioned accounts must replace their initial password before accessing portal records.
            </Text>

            {passwordChangeError ? (
              <View style={styles.errorBox}>
                <AlertCircle size={15} color={colors.status.rose} style={{ marginRight: 6 }} />
                <Text style={styles.errorText}>{passwordChangeError}</Text>
              </View>
            ) : null}

            {passwordChangeSuccess ? (
              <View style={styles.successBox}>
                <CheckCircle2 size={15} color={colors.status.emerald} style={{ marginRight: 6 }} />
                <Text style={styles.successText}>Password updated! Entering portal...</Text>
              </View>
            ) : null}

            <TextInput
              label="New Password"
              placeholder="Enter new password (min. 6 chars)"
              value={newPassword}
              onChangeText={setNewPassword}
              secureTextEntry={!showNewPassword}
              required
              rightIcon={
                <TouchableOpacity 
                  onPress={() => setShowNewPassword((prev) => !prev)}
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  {showNewPassword ? (
                    <EyeOff size={18} color={colors.brand.slate400} />
                  ) : (
                    <Eye size={18} color={colors.brand.slate400} />
                  )}
                </TouchableOpacity>
              }
            />

            <TextInput
              label="Confirm New Password"
              placeholder="Re-enter new password"
              value={confirmPassword}
              onChangeText={setConfirmPassword}
              secureTextEntry={!showNewPassword}
              required
            />

            <Button
              title="Confirm & Set Password"
              variant="primary"
              size="lg"
              loading={passwordChangeLoading}
              disabled={passwordChangeSuccess}
              onPress={handlePasswordChangeSubmit}
              style={{ marginTop: 8 }}
            />
          </View>
        </View>
      </Modal>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  keyboardContainer: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
  },
  scrollContainer: {
    flexGrow: 1,
    justifyContent: 'center',
    padding: 24,
  },
  header: {
    alignItems: 'center',
    marginBottom: 20,
  },
  logoCard: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    marginBottom: 12,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 180,
    height: 60,
  },
  brandTitle: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.brand.navy900,
    letterSpacing: 1.2,
  },
  brandSubtitle: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.amber600,
    letterSpacing: 1.1,
    marginTop: 2,
  },
  welcomeText: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 4,
  },
  formCard: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    padding: 24,
    shadowColor: colors.brand.slate900,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.06,
    shadowRadius: 10,
    elevation: 3,
    position: 'relative',
    overflow: 'hidden',
  },
  accentStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 5,
    backgroundColor: colors.brand.amber500,
  },
  formTitle: {
    fontSize: 17,
    fontWeight: '700',
    color: colors.brand.navy900,
    marginTop: 4,
    marginBottom: 2,
  },
  formSubtitle: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginBottom: 18,
  },
  forgotBtn: {
    alignSelf: 'flex-end',
    marginBottom: 16,
  },
  forgotText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.navy800,
  },
  submitBtn: {
    marginTop: 4,
  },
  errorBox: {
    backgroundColor: colors.status.roseBg,
    borderColor: colors.status.rose,
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
    color: colors.status.rose,
    fontSize: 13,
    fontWeight: '600',
  },
  successBox: {
    backgroundColor: '#ecfdf5',
    borderColor: '#10b981',
    borderWidth: 1,
    borderRadius: 10,
    padding: 12,
    marginBottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
  },
  successText: {
    flex: 1,
    color: '#047857',
    fontSize: 13,
    fontWeight: '600',
  },
  footerNote: {
    alignItems: 'center',
    marginTop: 28,
  },
  footerNoteText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
  },
  copyrightText: {
    fontSize: 10,
    color: colors.brand.slate400,
    marginTop: 3,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.65)',
    justifyContent: 'center',
    padding: 20,
  },
  modalCard: {
    backgroundColor: colors.brand.white,
    borderRadius: 16,
    padding: 22,
    position: 'relative',
    overflow: 'hidden',
  },
  modalAccentStripe: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    height: 4,
    backgroundColor: colors.brand.amber500,
  },
  modalHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  modalIconBox: {
    padding: 8,
    borderRadius: 10,
    backgroundColor: colors.brand.amber100,
    marginRight: 10,
  },
  modalTitle: {
    fontSize: 16,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  modalSubtitle: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 1,
  },
  modalDescription: {
    fontSize: 12,
    color: colors.brand.slate600,
    backgroundColor: colors.brand.slate50,
    padding: 10,
    borderRadius: 8,
    marginBottom: 14,
    lineHeight: 17,
  },
});
