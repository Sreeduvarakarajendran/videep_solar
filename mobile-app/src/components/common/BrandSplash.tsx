import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, Animated, Platform, StatusBar, ActivityIndicator } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Zap } from 'lucide-react-native';
import { colors } from '../../config/theme';

interface BrandSplashProps {
  statusMessage?: string;
}

export const BrandSplash: React.FC<BrandSplashProps> = ({ 
  statusMessage = 'Checking cloud authentication...' 
}) => {
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const glowOpacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    Animated.loop(
      Animated.parallel([
        Animated.sequence([
          Animated.timing(pulseAnim, {
            toValue: 1.04,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(pulseAnim, {
            toValue: 1,
            duration: 1200,
            useNativeDriver: true,
          }),
        ]),
        Animated.sequence([
          Animated.timing(glowOpacity, {
            toValue: 0.85,
            duration: 1200,
            useNativeDriver: true,
          }),
          Animated.timing(glowOpacity, {
            toValue: 0.4,
            duration: 1200,
            useNativeDriver: true,
          }),
        ]),
      ])
    ).start();
  }, [pulseAnim, glowOpacity]);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 24
  );

  return (
    <View style={[styles.container, { paddingTop: topSafeInset + 16, paddingBottom: Math.max(insets.bottom, 24) }]}>
      {/* 1. Header Brand Container with Authentic Logo */}
      <View style={styles.brandContainer}>
        <Animated.View style={[styles.logoCard, { transform: [{ scale: pulseAnim }] }]}>
          <Image 
            source={require('../../../assets/logo.png')} 
            style={styles.logoImage}
            resizeMode="contain"
          />
        </Animated.View>
        <Text style={styles.brandTitle}>VIDEEP SOLAR</Text>
        <Text style={styles.brandSubtitle}>SYSTEMS PRIVATE LIMITED</Text>
        <View style={styles.badgeContainer}>
          <Zap size={13} color={colors.brand.amber600} style={{ marginRight: 4 }} />
          <Text style={styles.appEdition}>Enterprise Mobile 2.0</Text>
        </View>
      </View>

      {/* 2. Centre Status Area (Pure Native - Fast & Clean) */}
      <View style={styles.pulseContainer}>
        {/* Subtle Brand Emblem Glow */}
        <Animated.View style={[styles.glowBadge, { opacity: glowOpacity, transform: [{ scale: pulseAnim }] }]}>
          <View style={styles.glowInner}>
            <Zap size={32} color={colors.brand.amber500} />
          </View>
        </Animated.View>

        {/* Live Authentication Status Pill */}
        <View style={styles.statusBadgeContainer}>
          <ActivityIndicator size="small" color={colors.brand.amber600} style={{ marginRight: 8 }} />
          <Text style={styles.statusText}>{statusMessage}</Text>
        </View>
      </View>

      {/* 3. Bottom Certification Footer */}
      <View style={styles.footer}>
        <Text style={styles.footerText}>Certified Solar Field Operations</Text>
        <Text style={styles.versionText}>CRM • Site Survey • CPQ Module</Text>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 48,
    paddingHorizontal: 24,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: 20,
  },
  logoCard: {
    paddingHorizontal: 16,
    paddingVertical: 10,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#FFFFFF',
    borderRadius: 16,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.06,
    shadowRadius: 8,
    elevation: 3,
  },
  logoImage: {
    width: 220,
    height: 82,
  },
  brandTitle: {
    fontSize: 24,
    fontWeight: '800',
    color: colors.brand.navy900,
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.amber600,
    letterSpacing: 1.2,
    marginTop: 4,
  },
  badgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.amber100,
    paddingHorizontal: 14,
    paddingVertical: 5,
    borderRadius: 14,
    marginTop: 10,
    borderWidth: 1,
    borderColor: colors.brand.amber500,
  },
  appEdition: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  pulseContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  glowBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    backgroundColor: '#FEF3C7',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    borderWidth: 1.5,
    borderColor: '#FDE68A',
  },
  glowInner: {
    width: 52,
    height: 52,
    borderRadius: 26,
    backgroundColor: '#FFFFFF',
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#D97706',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 4,
  },
  statusBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 24,
    borderWidth: 1,
    borderColor: '#E2E8F0',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 4,
    elevation: 2,
  },
  statusText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.navy900,
    letterSpacing: 0.2,
  },
  footer: {
    alignItems: 'center',
  },
  footerText: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
  },
  versionText: {
    fontSize: 11,
    color: colors.brand.slate500,
    marginTop: 2,
  },
});
