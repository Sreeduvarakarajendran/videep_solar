import React, { useState, useEffect } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  ActivityIndicator, 
  Alert,
  TextInput as NativeInput 
} from 'react-native';
import * as Location from 'expo-location';
import { MapPin, AlertCircle, RefreshCw, CheckCircle2 } from 'lucide-react-native';
import { colors } from '../../config/theme';

export interface LocationCaptureData {
  latitude: string;
  longitude: string;
  accuracyMeters?: number;
  capturedAt?: string;
  isManual: boolean;
  captureMethod: 'GPS' | 'MANUAL';
}

export interface LocationCaptureProps {
  title?: string;
  description?: string;
  ctaLabel?: string;
  recaptureCtaLabel?: string;
  initialLatitude?: string;
  initialLongitude?: string;
  initialAccuracy?: number;
  initialCapturedAt?: string;
  initialIsManual?: boolean;
  onLocationChange: (data: LocationCaptureData) => void;
  onGpsCaptured?: (data: LocationCaptureData) => void | Promise<void>;
}

export const LocationCapture: React.FC<LocationCaptureProps> = ({
  title = 'Site GPS Geotagging',
  description = "Capture the exact latitude and longitude. Stored independently without modifying the customer's text address.",
  ctaLabel = 'Get Current Location',
  recaptureCtaLabel = 'Get Current Location Again',
  initialLatitude = '',
  initialLongitude = '',
  initialAccuracy,
  initialCapturedAt,
  initialIsManual = false,
  onLocationChange,
  onGpsCaptured,
}) => {
  const [latitude, setLatitude] = useState(initialLatitude);
  const [longitude, setLongitude] = useState(initialLongitude);
  const [accuracy, setAccuracy] = useState<number | undefined>(initialAccuracy);
  const [capturedAt, setCapturedAt] = useState<string | undefined>(initialCapturedAt);
  const [isManual, setIsManual] = useState(initialIsManual);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [permissionDenied, setPermissionDenied] = useState(false);

  // Sync external updates (e.g. from Firestore onSnapshot)
  useEffect(() => {
    if (initialLatitude !== undefined) setLatitude(initialLatitude);
    if (initialLongitude !== undefined) setLongitude(initialLongitude);
    setAccuracy(initialAccuracy);
    setCapturedAt(initialCapturedAt);
    setIsManual(Boolean(initialIsManual));
  }, [initialLatitude, initialLongitude, initialAccuracy, initialCapturedAt, initialIsManual]);

  const captureGps = async () => {
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setPermissionDenied(false);

    try {
      const servicesEnabled = await Location.hasServicesEnabledAsync();
      if (!servicesEnabled) {
        setErrorMsg('Device Location Services (GPS) are turned off. Please enable Location Services or enter coordinates manually below.');
        setLoading(false);
        return;
      }

      // 1. Request foreground permission only (no background tracking)
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        setPermissionDenied(true);
        setErrorMsg('Location permission denied. Tap Retry GPS or enter coordinates manually below (flagged as MANUAL).');
        Alert.alert(
          'Permission Required',
          'GPS permission is needed to record device coordinates. You can grant permission or enter coordinates manually.'
        );
        setLoading(false);
        return;
      }

      // 2. High accuracy reading
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
      });

      const latStr = location.coords.latitude.toFixed(6);
      const lonStr = location.coords.longitude.toFixed(6);
      const acc = Math.round(location.coords.accuracy || 0);
      const now = new Date().toISOString();

      setLatitude(latStr);
      setLongitude(lonStr);
      setAccuracy(acc);
      setCapturedAt(now);
      setIsManual(false);
      setSuccessMsg(`Location captured successfully (±${acc}m GPS).`);

      const payload: LocationCaptureData = {
        latitude: latStr,
        longitude: lonStr,
        accuracyMeters: acc,
        capturedAt: now,
        isManual: false,
        captureMethod: 'GPS',
      };
      onLocationChange(payload);
      if (onGpsCaptured) {
        await onGpsCaptured(payload);
      }
    } catch (err: any) {
      console.error('GPS error:', err);
      setErrorMsg('Unable to retrieve GPS reading. Please retry outdoors or enter coordinates manually.');
    } finally {
      setLoading(false);
    }
  };

  const handleManualLatChange = (text: string) => {
    setLatitude(text);
    setIsManual(true);
    setAccuracy(undefined);
    const now = new Date().toISOString();
    setCapturedAt(now);
    onLocationChange({
      latitude: text,
      longitude,
      accuracyMeters: undefined,
      capturedAt: now,
      isManual: true,
      captureMethod: 'MANUAL',
    });
  };

  const handleManualLonChange = (text: string) => {
    setLongitude(text);
    setIsManual(true);
    setAccuracy(undefined);
    const now = new Date().toISOString();
    setCapturedAt(now);
    onLocationChange({
      latitude,
      longitude: text,
      accuracyMeters: undefined,
      capturedAt: now,
      isManual: true,
      captureMethod: 'MANUAL',
    });
  };

  const hasCoordinates = Boolean(latitude.trim() && longitude.trim());
  const isPoorAccuracy = !isManual && accuracy !== undefined && accuracy > 100;

  return (
    <View style={styles.container}>
      {/* Header */}
      <View style={styles.headerRow}>
        <View style={styles.headerTitleGroup}>
          <MapPin size={18} color={colors.brand.amber600} style={{ marginRight: 6 }} />
          <Text style={styles.title}>{title}</Text>
        </View>
        {isManual && hasCoordinates ? (
          <View style={styles.manualBadge}>
            <Text style={styles.manualBadgeText}>MANUAL FALLBACK</Text>
          </View>
        ) : hasCoordinates ? (
          <View style={styles.gpsBadge}>
            <Text style={styles.gpsBadgeText}>GPS VERIFIED</Text>
          </View>
        ) : null}
      </View>

      <Text style={styles.description}>{description}</Text>

      {errorMsg ? (
        <View style={styles.errorBox}>
          <AlertCircle size={15} color={colors.status.rose} style={{ marginRight: 6 }} />
          <Text style={styles.errorText}>{errorMsg}</Text>
        </View>
      ) : null}

      {successMsg ? (
        <View style={[styles.errorBox, { backgroundColor: '#ECFDF5', borderColor: '#A7F3D0' }]}>
          <CheckCircle2 size={15} color={colors.status.emerald} style={{ marginRight: 6 }} />
          <Text style={[styles.errorText, { color: '#065F46' }]}>{successMsg}</Text>
        </View>
      ) : null}

      {isPoorAccuracy ? (
        <View style={styles.errorBox}>
          <AlertCircle size={15} color={colors.brand.amber600} style={{ marginRight: 6 }} />
          <Text style={[styles.errorText, { color: colors.brand.amber600 }]}>
            Weak GPS accuracy (±{accuracy}m). Move to open sky and tap Recapture for higher precision.
          </Text>
        </View>
      ) : null}

      {/* Primary Capture Action Button */}
      <TouchableOpacity 
        style={[styles.captureBtn, loading ? styles.captureBtnDisabled : null]} 
        onPress={captureGps}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={colors.brand.white} size="small" />
        ) : (
          <>
            {hasCoordinates ? (
              <RefreshCw size={15} color="#fff" style={{ marginRight: 8 }} />
            ) : (
              <MapPin size={15} color="#fff" style={{ marginRight: 8 }} />
            )}
            <Text style={styles.captureBtnText}>
              {permissionDenied ? 'Retry GPS Permission' : hasCoordinates ? recaptureCtaLabel : ctaLabel}
            </Text>
          </>
        )}
      </TouchableOpacity>

      {/* Coordinate Display Cards */}
      <View style={styles.coordsGrid}>
        <View style={styles.coordBox}>
          <Text style={styles.coordLabel}>Latitude</Text>
          <NativeInput
            style={styles.coordInput}
            value={latitude}
            onChangeText={handleManualLatChange}
            placeholder="e.g. 11.016844"
            placeholderTextColor={colors.brand.slate400}
            keyboardType="numeric"
          />
        </View>
        <View style={styles.coordBox}>
          <Text style={styles.coordLabel}>Longitude</Text>
          <NativeInput
            style={styles.coordInput}
            value={longitude}
            onChangeText={handleManualLonChange}
            placeholder="e.g. 76.955832"
            placeholderTextColor={colors.brand.slate400}
            keyboardType="numeric"
          />
        </View>
      </View>

      {/* Telemetry Metadata Strip */}
      {hasCoordinates ? (
        <View style={styles.telemetryStrip}>
          {accuracy !== undefined ? (
            <Text style={styles.telemetryText}>
              Accuracy: <Text style={styles.telemetryBold}>±{accuracy} metres</Text>
            </Text>
          ) : (
            <Text style={styles.telemetryText}>
              Origin: <Text style={styles.telemetryBold}>Manual Input</Text>
            </Text>
          )}

          {capturedAt ? (
            <Text style={styles.telemetryText}>
              Captured: <Text style={styles.telemetryBold}>
                {new Date(capturedAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
              </Text>
            </Text>
          ) : null}
        </View>
      ) : null}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 12,
    padding: 14,
    marginBottom: 14,
  },
  headerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 6,
  },
  headerTitleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  icon: {
    fontSize: 16,
  },
  title: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  gpsBadge: {
    backgroundColor: colors.status.emeraldBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.status.emerald,
  },
  gpsBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.status.emerald,
  },
  manualBadge: {
    backgroundColor: colors.status.amberBg,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: colors.status.amber,
  },
  manualBadgeText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.brand.amber600,
  },
  description: {
    fontSize: 11,
    color: colors.brand.slate500,
    lineHeight: 16,
    marginBottom: 12,
  },
  errorBox: {
    backgroundColor: colors.status.roseBg,
    borderColor: colors.status.rose,
    borderWidth: 1,
    borderRadius: 8,
    padding: 8,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  errorText: {
    flex: 1,
    fontSize: 11,
    color: colors.status.rose,
  },
  captureBtn: {
    backgroundColor: colors.brand.navy900,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 12,
  },
  captureBtnDisabled: {
    opacity: 0.6,
  },
  captureBtnText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.white,
  },
  coordsGrid: {
    flexDirection: 'row',
    gap: 10,
  },
  coordBox: {
    flex: 1,
  },
  coordLabel: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate600,
    marginBottom: 4,
  },
  coordInput: {
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 7,
    fontSize: 13,
    fontWeight: '600',
    color: colors.brand.navy900,
  },
  telemetryStrip: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
  },
  telemetryText: {
    fontSize: 11,
    color: colors.brand.slate500,
  },
  telemetryBold: {
    fontWeight: '700',
    color: colors.brand.slate800,
  },
});
