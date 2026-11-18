import React, { useEffect, useRef } from 'react';
import { View, Animated, StyleSheet, Text, Easing } from 'react-native';
import { colors } from '../../config/theme';

interface LoadingPulseProps {
  message?: string;
  size?: number;
}

export const LoadingPulse: React.FC<LoadingPulseProps> = ({ 
  message = 'Initializing...', 
  size = 72 
}) => {
  const pulseAnim = useRef(new Animated.Value(1)).current;
  const rotateAnim = useRef(new Animated.Value(0)).current;
  const orbitAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    // 1. Smooth Sun breathing pulse
    const pulse = Animated.loop(
      Animated.sequence([
        Animated.timing(pulseAnim, {
          toValue: 1.18,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(pulseAnim, {
          toValue: 0.95,
          duration: 1200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    );

    // 2. Solar corona rays continuous rotation
    const rotate = Animated.loop(
      Animated.timing(rotateAnim, {
        toValue: 1,
        duration: 4000,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    // 3. Counter-orbiting energy photon
    const orbit = Animated.loop(
      Animated.timing(orbitAnim, {
        toValue: 1,
        duration: 2400,
        easing: Easing.linear,
        useNativeDriver: true,
      })
    );

    pulse.start();
    rotate.start();
    orbit.start();

    return () => {
      pulse.stop();
      rotate.stop();
      orbit.stop();
    };
  }, [pulseAnim, rotateAnim, orbitAnim]);

  const spin = rotateAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['0deg', '360deg'],
  });

  const counterSpin = orbitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: ['360deg', '0deg'],
  });

  const auraOpacity = pulseAnim.interpolate({
    inputRange: [0.95, 1.18],
    outputRange: [0.25, 0.55],
  });

  const coreScale = pulseAnim.interpolate({
    inputRange: [0.95, 1.18],
    outputRange: [1, 1.12],
  });

  const rayCount = 8;
  const rays = Array.from({ length: rayCount }, (_, i) => i * (360 / rayCount));

  return (
    <View style={styles.container}>
      <View style={[styles.solarBox, { width: size, height: size }]}>
        {/* 1. Outer Radiant Solar Glow / Aura */}
        <Animated.View
          style={[
            styles.sunGlowAura,
            {
              width: size * 1.15,
              height: size * 1.15,
              borderRadius: (size * 1.15) / 2,
              opacity: auraOpacity,
              transform: [{ scale: pulseAnim }],
            },
          ]}
        />

        {/* 2. Rotating Corona with 8 Radiant Solar Rays */}
        <Animated.View
          style={[
            styles.coronaRing,
            {
              width: size,
              height: size,
              borderRadius: size / 2,
              transform: [{ rotate: spin }],
            },
          ]}
        >
          {rays.map((deg, idx) => (
            <View
              key={idx}
              style={[
                styles.solarRay,
                {
                  transform: [
                    { rotate: `${deg}deg` },
                    { translateY: -size * 0.44 },
                  ],
                },
              ]}
            />
          ))}
        </Animated.View>

        {/* 3. Orbiting Photovoltaic Energy Node */}
        <Animated.View
          style={[
            styles.orbitTrack,
            {
              width: size * 0.82,
              height: size * 0.82,
              borderRadius: (size * 0.82) / 2,
              transform: [{ rotate: counterSpin }],
            },
          ]}
        >
          <View style={styles.photonDot} />
        </Animated.View>

        {/* 4. High-Energy Sun Core */}
        <Animated.View
          style={[
            styles.sunCore,
            {
              width: size * 0.42,
              height: size * 0.42,
              borderRadius: (size * 0.42) / 2,
              transform: [{ scale: coreScale }],
            },
          ]}
        >
          <View style={styles.sunCoreHighlight} />
        </Animated.View>
      </View>

      {/* 5. Polished Status Message */}
      {message ? (
        <View style={styles.messageRow}>
          <View style={styles.onlinePulseDot} />
          <Text style={styles.messageText}>{message}</Text>
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 20,
  },
  solarBox: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  sunGlowAura: {
    position: 'absolute',
    backgroundColor: '#f59e0b',
  },
  coronaRing: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
  },
  solarRay: {
    position: 'absolute',
    width: 3.5,
    height: 9,
    borderRadius: 2,
    backgroundColor: '#f59e0b',
  },
  orbitTrack: {
    position: 'absolute',
    borderWidth: 1.5,
    borderColor: 'rgba(245, 158, 11, 0.35)',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  photonDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: '#ea580c',
    shadowColor: '#ea580c',
    shadowOffset: { width: 0, height: 0 },
    shadowOpacity: 0.8,
    shadowRadius: 4,
    elevation: 3,
    marginTop: -3,
  },
  sunCore: {
    position: 'absolute',
    backgroundColor: '#f59e0b',
    borderWidth: 2.5,
    borderColor: '#fbbf24',
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#f59e0b',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.5,
    shadowRadius: 8,
    elevation: 6,
  },
  sunCoreHighlight: {
    width: '45%',
    height: '45%',
    borderRadius: 999,
    backgroundColor: '#fffbeb',
    opacity: 0.9,
  },
  messageRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 7,
    marginTop: 20,
    backgroundColor: 'rgba(245, 158, 11, 0.08)',
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: 'rgba(245, 158, 11, 0.25)',
  },
  onlinePulseDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
    backgroundColor: '#f59e0b',
  },
  messageText: {
    fontSize: 13,
    color: colors.brand.navy900,
    fontWeight: '700',
    letterSpacing: 0.2,
  },
});
