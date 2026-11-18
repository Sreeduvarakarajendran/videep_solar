import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  KeyboardAvoidingView, 
  Platform, 
  ScrollView, 
  TouchableOpacity,
  Image 
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { router } from 'expo-router';
import { AlertCircle } from 'lucide-react-native';
import { authService } from '../../src/services/authService';
import { useAuthStore } from '../../src/stores/useAuthStore';
import { Button } from '../../src/components/common/Button';
import { TextInput } from '../../src/components/common/TextInput';
import { colors } from '../../src/config/theme';

export default function LoginScreen() {
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const { setAuthUser, setProfile } = useAuthStore();

  const handleLogin = async () => {
    if (!email.trim() || !password) {
      setErrorMessage('Please enter both email address and password.');
      return;
    }

    setErrorMessage(null);
    setLoading(true);

    try {
      const user = await authService.login(email.trim(), password);
      setAuthUser(user);

      const profile = await authService.getUserProfile(user.uid, user.email || '', user);

      if (!authService.isAccountActive(profile)) {
        await authService.logout();
        setErrorMessage('This account has been deactivated. Please contact your Videep administrator.');
        setLoading(false);
        return;
      }

      setProfile(profile);

      // Route immediately based on role
      if (profile.role === 'ADMIN' || profile.role === 'MANAGER') {
        router.replace('/(admin)/(tabs)/dashboard');
      } else if (profile.role === 'SALES') {
        router.replace('/(sales)/(tabs)/dashboard' as any);
      } else {
        router.replace('/(tech)/(tabs)/jobs');
      }
    } catch (err: any) {
      console.error('Login error:', err);
      await authService.logout().catch(() => {});
      const code = err?.code || '';
      if (code.includes('user-not-found') || code.includes('wrong-password') || code.includes('invalid-credential')) {
        setErrorMessage('Invalid email or password. Please verify your credentials.');
      } else if (code.includes('too-many-requests')) {
        setErrorMessage('Access temporarily blocked due to multiple failed attempts. Please try again later.');
      } else {
        setErrorMessage(err?.message || 'Login failed. Please check network connection.');
      }
    } finally {
      setLoading(false);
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
            paddingBottom: Math.max(insets.bottom, 24),
          }
        ]} 
        keyboardShouldPersistTaps="handled"
      >
        {/* Brand Header with Actual Company Logo */}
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
          <Text style={styles.formSubtitle}>Enter your work credentials to access assigned jobs.</Text>

          <TextInput
            label="Corporate Email Address"
            placeholder="admin@videepsolar.com or tech email"
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            keyboardType="email-address"
            required
          />

          <TextInput
            label="Password"
            placeholder="••••••••••••"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            required
          />

          <TouchableOpacity 
            style={styles.forgotBtn} 
            onPress={() => router.push('/(auth)/forgot-password')}
          >
            <Text style={styles.forgotText}>Forgot password?</Text>
          </TouchableOpacity>

          <Button
            title="Sign In to Field Portal"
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
});
