import React, { useEffect, useRef } from 'react';
import { View, Text, StyleSheet, Image, Animated, Platform, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '../../config/theme';
import { ElectricLogo } from './ElectricLogo';

interface BrandSplashProps {
  statusMessage?: string;
}

export const BrandSplash: React.FC<BrandSplashProps> = ({ 
  statusMessage = 'Checking cloud authentication...' 
}) => {
  const insets = useSafeAreaInsets();
  const pulseAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.05,
          duration: 1000,
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 1,
          duration: 1000,
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [pulseAnim]);

  const topSafeInset = Math.max(
    insets.top,
    Platform.OS === 'android' ? (StatusBar.currentHeight || 28) : 24
  );

  return (
    <View style={[styles.container, { paddingTop: topSafeInset, paddingBottom: Math.max(insets.bottom, 24) }]}>
      {/* 1. Header Brand Container */}
      <View style={styles.brandContainer}>
        {/* Actual Videep Solar Company Logo Asset */}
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
          <Text style={styles.appEdition}>Enterprise Mobile 2.0</Text>
        </View>
      </View>

      {/* 2. Centre Animation & Live Status Area */}
      <View style={styles.pulseContainer}>
        {/* React Bits ElectricLogo WebGL Animation */}
        <ElectricLogo
          color={colors.brand.amber500}
          glowColor={colors.brand.amber200}
          scale={0.65}
          strands={3}
          bend={0.4}
          crackle={0.8}
          arcs={0.5}
          speed={1.5}
          intensity={0.8}
          glow={0.8}
          thickness={1.3}
          flicker={0.25}
          fill={0}
          interactive={false}
          cursorIntensity={0}
          cursorRadius={80}
          theme="light"
          width={220}
          height={170}
        />

        {/* Live Authentication Status Pill */}
        <View style={styles.statusBadgeContainer}>
          <View style={styles.activeDot} />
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
    backgroundColor: colors.brand.slate50,
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 56,
    paddingHorizontal: 24,
  },
  brandContainer: {
    alignItems: 'center',
    marginTop: 36,
  },
  logoCard: {
    paddingHorizontal: 12,
    paddingVertical: 8,
    marginBottom: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoImage: {
    width: 180,
    height: 70,
  },
  brandTitle: {
    fontSize: 22,
    fontWeight: '800',
    color: colors.brand.navy900,
    letterSpacing: 1.5,
  },
  brandSubtitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.amber600,
    letterSpacing: 1.2,
    marginTop: 3,
  },
  badgeContainer: {
    backgroundColor: colors.brand.amber100,
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 8,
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
  statusBadgeContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.amber50,
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginTop: 8,
    borderWidth: 1,
    borderColor: colors.brand.amber200,
    shadowColor: colors.brand.amber500,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
    elevation: 2,
  },
  activeDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.brand.amber600,
    marginRight: 8,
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
    color: colors.brand.slate400,
    marginTop: 2,
  },
});
