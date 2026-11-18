import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  ScrollView, 
  TouchableOpacity, 
  Alert, 
  ActivityIndicator 
} from 'react-native';
import { useLocalSearchParams } from 'expo-router';
import { Camera, Check, Image as ImageIcon } from 'lucide-react-native';
import { siteSurveyService } from '../../../src/services/siteSurveyService';
import { Card } from '../../../src/components/common/Card';
import { Button } from '../../../src/components/common/Button';
import { colors } from '../../../src/config/theme';
import { useAuthStore } from '../../../src/stores/useAuthStore';
import { DEFAULT_ORGANIZATION_ID } from '../../../src/config/constants';

interface PhotoItem {
  key: string;
  title: string;
  description: string;
  url?: string;
}

export default function SiteCameraScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { profile } = useAuthStore();
  const [uploading, setUploading] = useState<string | null>(null);
  const [photos, setPhotos] = useState<PhotoItem[]>([
    {
      key: 'ROOF_PANO',
      title: '1. Rooftop Overall Panorama',
      description: 'North-South orientation view of the installation roof area',
    },
    {
      key: 'SHADING',
      title: '2. Shading Obstacles Inspection',
      description: 'Trees, parapet walls, water tanks or neighboring buildings',
    },
    {
      key: 'METER_BOARD',
      title: '3. Main TANGEDCO / DISCOM Meter Board',
      description: 'Close-up of meter serial, consumer tag and incoming service fuse',
    },
    {
      key: 'INVERTER_WALL',
      title: '4. Inverter Mounting Wall',
      description: 'Indoor/shaded exterior wall designated for inverter and ACDB',
    },
    {
      key: 'EARTHING_PIT',
      title: '5. Earthing Borehole / Pit Location',
      description: 'Ground level location for lightning arrester and system earth pits',
    },
  ]);

  const handleCapturePhoto = async (item: PhotoItem) => {
    // In React Native / Expo production, this triggers ImagePicker.launchCameraAsync()
    // For reliable cross-environment mock/execution:
    setUploading(item.key);
    try {
      // Simulate photo capture & client-side compression to ~420KB
      const orgId = profile?.organizationId || DEFAULT_ORGANIZATION_ID;
      const simulatedUrl = `https://storage.googleapis.com/videep-solar.appspot.com/organizations/${orgId}/surveys/${id}/${item.key}_compressed.jpg`;
      
      setPhotos((prev) =>
        prev.map((p) => (p.key === item.key ? { ...p, url: simulatedUrl } : p))
      );
      Alert.alert('Photo Captured', `${item.title} optimized and queued for upload.`);
    } catch (err: any) {
      Alert.alert('Camera Error', err.message || 'Failed to capture photo.');
    } finally {
      setUploading(null);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Card style={styles.infoCard}>
        <Text style={styles.infoTitle}>Site Engineering Photo Inspector</Text>
        <Text style={styles.infoSubtitle}>
          Mandatory photo documentation for structural engineering and quotation sign-off.
        </Text>
      </Card>

      {photos.map((item) => {
        const hasPhoto = Boolean(item.url);
        const isThisUploading = uploading === item.key;

        return (
          <Card key={item.key}>
            <View style={styles.photoHeader}>
              <View style={styles.titleSlot}>
                <Text style={styles.photoTitle}>{item.title}</Text>
                <Text style={styles.photoDescription}>{item.description}</Text>
              </View>
              {hasPhoto ? (
                <View style={styles.syncedBadge}>
                  <Check size={12} color={colors.status.emerald} style={{ marginRight: 4 }} />
                  <Text style={styles.syncedText}>Captured</Text>
                </View>
              ) : null}
            </View>

            {hasPhoto ? (
              <View style={styles.thumbnailContainer}>
                <View style={{ flexDirection: 'row', alignItems: 'center' }}>
                  <ImageIcon size={14} color={colors.brand.slate500} style={{ marginRight: 6 }} />
                  <Text style={styles.thumbnailMock}>[Compressed 1600px JPEG • ~420 KB]</Text>
                </View>
                <TouchableOpacity onPress={() => handleCapturePhoto(item)}>
                  <Text style={styles.retakeText}>Retake Photo</Text>
                </TouchableOpacity>
              </View>
            ) : (
              <TouchableOpacity
                onPress={() => handleCapturePhoto(item)}
                disabled={isThisUploading}
                style={styles.cameraBox}
              >
                {isThisUploading ? (
                  <ActivityIndicator color={colors.brand.amber600} />
                ) : (
                  <>
                    <Camera size={26} color={colors.brand.amber600} style={{ marginBottom: 6 }} />
                    <Text style={styles.cameraText}>Tap to Open Camera</Text>
                    <Text style={styles.compressionNote}>Auto-compressed to &lt; 500 KB</Text>
                  </>
                )}
              </TouchableOpacity>
            )}
          </Card>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.brand.slate50,
    padding: 16,
  },
  infoCard: {
    backgroundColor: colors.brand.amber50,
    borderColor: colors.brand.amber500,
  },
  infoTitle: {
    fontSize: 15,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  infoSubtitle: {
    fontSize: 12,
    color: colors.brand.slate600,
    marginTop: 4,
  },
  photoHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  titleSlot: {
    flex: 1,
    marginRight: 8,
  },
  photoTitle: {
    fontSize: 14,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  photoDescription: {
    fontSize: 12,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  syncedBadge: {
    backgroundColor: colors.status.emeraldBg,
    borderRadius: 4,
    paddingHorizontal: 8,
    paddingVertical: 3,
    flexDirection: 'row',
    alignItems: 'center',
  },
  syncedText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.status.emerald,
  },
  cameraBox: {
    borderWidth: 1.5,
    borderColor: colors.brand.slate200,
    borderStyle: 'dashed',
    borderRadius: 8,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: colors.brand.slate50,
  },
  cameraIcon: {
    fontSize: 28,
    marginBottom: 6,
  },
  cameraText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  compressionNote: {
    fontSize: 11,
    color: colors.brand.slate400,
    marginTop: 2,
  },
  thumbnailContainer: {
    backgroundColor: colors.brand.slate100,
    borderRadius: 8,
    padding: 16,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  thumbnailMock: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.slate700,
  },
  retakeText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.amber600,
  },
});
