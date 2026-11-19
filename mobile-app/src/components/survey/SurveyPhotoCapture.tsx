import React, { useState } from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Alert, 
  ActivityIndicator,
  Linking,
  Platform
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { 
  Camera, 
  Image as ImageIcon, 
  Video, 
  Play, 
  CheckCircle2, 
  AlertCircle, 
  RotateCcw, 
  Trash2, 
  UploadCloud,
  FileCheck
} from 'lucide-react-native';
import { colors, radius, shadows } from '../../config/theme';
import { SurveyMediaItem, SurveyVideoItem, SurveyMediaSubmission } from '../../types';
import { siteSurveyService } from '../../services/siteSurveyService';

export const PHOTO_SLOT_DEFINITIONS: Array<{ slot: 1 | 2 | 3 | 4; label: string; description: string }> = [
  { slot: 1, label: '1. Rooftop Structure & Panorama', description: 'Wide view of full roof surface & mounting feasibility' },
  { slot: 2, label: '2. Shadow Analysis & Obstacles', description: 'South orientation, parapet wall, water tank, tree shadows' },
  { slot: 3, label: '3. EB Meter Board & MSB', description: 'Main EB meter, consumer number plate & distribution board' },
  { slot: 4, label: '4. Inverter & Earthing Pit Location', description: 'Proposed wall for inverter/ACDB & earthing ground' },
];

export const VIDEO_DEFINITION = {
  label: '5. Rooftop Walk-Around & Cable Path Video',
  description: 'Continuous video showing entire rooftop and routing path down to meter board (Max 100MB)',
};

export interface SurveyPhotoCaptureProps {
  leadId: string;
  surveyId: string;
  mediaSubmission: SurveyMediaSubmission;
  onMediaSubmissionChange: (updated: SurveyMediaSubmission) => void;
  // Backward compatibility
  photos?: string[];
  onPhotosChange?: (updated: string[]) => void;
  videos?: string[];
  onVideosChange?: (updated: string[]) => void;
  documents?: any[];
  onDocumentsChange?: (updated: any[]) => void;
}

export const SurveyPhotoCapture: React.FC<SurveyPhotoCaptureProps> = ({
  leadId,
  surveyId,
  mediaSubmission,
  onMediaSubmissionChange,
  onPhotosChange,
  onVideosChange,
}) => {
  // Track upload progress per slot: 'slot1', 'slot2', 'slot3', 'slot4', 'video'
  const [uploadProgress, setUploadProgress] = useState<Record<string, number>>({});
  const [uploadErrors, setUploadErrors] = useState<Record<string, string>>({});
  const [isUploading, setIsUploading] = useState<Record<string, boolean>>({});

  const photos = mediaSubmission.photos || [];
  const video = mediaSubmission.video;

  const getPhotoForSlot = (slot: 1 | 2 | 3 | 4): SurveyMediaItem | undefined => {
    return photos.find((p) => p.slot === slot);
  };

  const handleUploadPhotoSlot = async (slot: 1 | 2 | 3 | 4, label: string, localUri: string) => {
    const key = `slot_${slot}`;
    setIsUploading((prev) => ({ ...prev, [key]: true }));
    setUploadProgress((prev) => ({ ...prev, [key]: 0 }));
    setUploadErrors((prev) => ({ ...prev, [key]: '' }));

    try {
      const uploadedItem = await siteSurveyService.uploadSurveyMediaItem({
        leadId,
        surveyId,
        type: 'photo',
        slot,
        label,
        uri: localUri,
        onProgress: (pct) => {
          setUploadProgress((prev) => ({ ...prev, [key]: pct }));
        },
      }) as SurveyMediaItem;

      const otherPhotos = photos.filter((p) => p.slot !== slot);
      const newPhotos = [...otherPhotos, uploadedItem].sort((a, b) => a.slot - b.slot);

      const updatedSubmission: SurveyMediaSubmission = {
        ...mediaSubmission,
        photos: newPhotos,
        mediaCompleted: newPhotos.length === 4 && Boolean(mediaSubmission.video?.url),
      };

      onMediaSubmissionChange(updatedSubmission);
      if (onPhotosChange) {
        onPhotosChange(newPhotos.map((p) => p.url));
      }
    } catch (err: any) {
      console.error(`Upload error for slot ${slot}:`, err);
      setUploadErrors((prev) => ({ ...prev, [key]: err?.message || 'Upload failed' }));
      Alert.alert('Upload Failed', `Could not upload photo for Slot ${slot}: ${err?.message || 'Network error'}. You can retry.`);
    } finally {
      setIsUploading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleCapturePhoto = async (slot: 1 | 2 | 3 | 4, label: string, useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Camera permission is required to take site photos.');
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          allowsEditing: false,
        });

        if (!result.canceled && result.assets && result.assets[0]) {
          await handleUploadPhotoSlot(slot, label, result.assets[0].uri);
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Gallery access is required to select photos.');
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Images,
          quality: 0.8,
          allowsEditing: false,
        });

        if (!result.canceled && result.assets && result.assets[0]) {
          await handleUploadPhotoSlot(slot, label, result.assets[0].uri);
        }
      }
    } catch (err: any) {
      Alert.alert('Error', err?.message || 'Failed to select photo.');
    }
  };

  const handleRemovePhoto = (slot: 1 | 2 | 3 | 4) => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove this photo slot?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const newPhotos = photos.filter((p) => p.slot !== slot);
          const updatedSubmission: SurveyMediaSubmission = {
            ...mediaSubmission,
            photos: newPhotos,
            mediaCompleted: false,
          };
          onMediaSubmissionChange(updatedSubmission);
          if (onPhotosChange) {
            onPhotosChange(newPhotos.map((p) => p.url));
          }
          setUploadProgress((prev) => ({ ...prev, [`slot_${slot}`]: 0 }));
          setUploadErrors((prev) => ({ ...prev, [`slot_${slot}`]: '' }));
        },
      },
    ]);
  };

  const handleUploadVideo = async (localUri: string) => {
    const key = 'video';
    setIsUploading((prev) => ({ ...prev, [key]: true }));
    setUploadProgress((prev) => ({ ...prev, [key]: 0 }));
    setUploadErrors((prev) => ({ ...prev, [key]: '' }));

    try {
      const uploadedVideo = await siteSurveyService.uploadSurveyMediaItem({
        leadId,
        surveyId,
        type: 'video',
        label: VIDEO_DEFINITION.label,
        uri: localUri,
        onProgress: (pct) => {
          setUploadProgress((prev) => ({ ...prev, [key]: pct }));
        },
      }) as SurveyVideoItem;

      const updatedSubmission: SurveyMediaSubmission = {
        ...mediaSubmission,
        video: uploadedVideo,
        mediaCompleted: photos.length === 4 && Boolean(uploadedVideo?.url),
      };

      onMediaSubmissionChange(updatedSubmission);
      if (onVideosChange) {
        onVideosChange([uploadedVideo.url]);
      }
    } catch (err: any) {
      console.error('Video upload error:', err);
      setUploadErrors((prev) => ({ ...prev, [key]: err?.message || 'Video upload failed' }));
      Alert.alert('Video Upload Failed', `${err?.message || 'Network error'}. You can retry.`);
    } finally {
      setIsUploading((prev) => ({ ...prev, [key]: false }));
    }
  };

  const handleCaptureVideo = async (useCamera: boolean) => {
    try {
      if (useCamera) {
        const { status } = await ImagePicker.requestCameraPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Camera permission is required to record video.');
          return;
        }

        const result = await ImagePicker.launchCameraAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
          videoMaxDuration: 120, // 2 minutes max
          quality: 0.7,
        });

        if (!result.canceled && result.assets && result.assets[0]) {
          await handleUploadVideo(result.assets[0].uri);
        }
      } else {
        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
        if (status !== 'granted') {
          Alert.alert('Permission Denied', 'Gallery access is required to select video.');
          return;
        }

        const result = await ImagePicker.launchImageLibraryAsync({
          mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        });

        if (!result.canceled && result.assets && result.assets[0]) {
          await handleUploadVideo(result.assets[0].uri);
        }
      }
    } catch (err: any) {
      Alert.alert('Video Capture Error', err?.message || 'Failed to select video.');
    }
  };

  const handleRemoveVideo = () => {
    Alert.alert('Remove Video', 'Are you sure you want to remove the site inspection video?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const updatedSubmission: SurveyMediaSubmission = {
            ...mediaSubmission,
            video: undefined,
            mediaCompleted: false,
          };
          onMediaSubmissionChange(updatedSubmission);
          if (onVideosChange) {
            onVideosChange([]);
          }
          setUploadProgress((prev) => ({ ...prev, video: 0 }));
          setUploadErrors((prev) => ({ ...prev, video: '' }));
        },
      },
    ]);
  };

  const isAllMediaComplete = photos.length === 4 && Boolean(video?.url);

  return (
    <View style={styles.container}>
      {/* Header Banner */}
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <View style={styles.iconCircle}>
            <Camera size={16} color="#9333EA" />
          </View>
          <View>
            <Text style={styles.title}>Mandatory Site Survey Media</Text>
            <Text style={styles.subTitle}>Exactly 4 Photographs + 1 Walk-Around Video</Text>
          </View>
        </View>

        <View style={[styles.statusPill, isAllMediaComplete ? styles.statusPillSuccess : styles.statusPillPending]}>
          {isAllMediaComplete ? (
            <>
              <CheckCircle2 size={12} color="#15803D" style={{ marginRight: 4 }} />
              <Text style={styles.statusPillSuccessText}>4/4 Photos • 1/1 Video</Text>
            </>
          ) : (
            <>
              <AlertCircle size={12} color="#B45309" style={{ marginRight: 4 }} />
              <Text style={styles.statusPillPendingText}>
                {photos.length}/4 Photos • {video?.url ? '1/1' : '0/1'} Video
              </Text>
            </>
          )}
        </View>
      </View>

      <Text style={styles.infoNotice}>
        Upload all 4 designated photo views and the continuous walk-around video. Survey submission is strictly locked until all 5 media files are uploaded to Firebase Cloud Storage.
      </Text>

      {/* 4 Photo Slots */}
      <View style={styles.photoSlotsContainer}>
        {PHOTO_SLOT_DEFINITIONS.map((def) => {
          const item = getPhotoForSlot(def.slot);
          const key = `slot_${def.slot}`;
          const uploading = isUploading[key];
          const progress = uploadProgress[key] || 0;
          const error = uploadErrors[key];

          return (
            <View key={def.slot} style={[styles.slotCard, item ? styles.slotCardCompleted : null]}>
              <View style={styles.slotHeader}>
                <View style={styles.slotLabelGroup}>
                  <Text style={styles.slotTitle}>{def.label}</Text>
                  <Text style={styles.slotDesc}>{def.description}</Text>
                </View>

                {item ? (
                  <View style={styles.badgeSuccess}>
                    <CheckCircle2 size={11} color="#15803D" style={{ marginRight: 3 }} />
                    <Text style={styles.badgeSuccessText}>Uploaded</Text>
                  </View>
                ) : uploading ? (
                  <View style={styles.badgeUploading}>
                    <ActivityIndicator size="small" color="#9333EA" style={{ marginRight: 4 }} />
                    <Text style={styles.badgeUploadingText}>{progress}%</Text>
                  </View>
                ) : (
                  <View style={styles.badgeRequired}>
                    <Text style={styles.badgeRequiredText}>Required</Text>
                  </View>
                )}
              </View>

              {/* Preview or Empty State */}
              {item ? (
                <View style={styles.previewContainer}>
                  <Image source={{ uri: item.url }} style={styles.previewImage} resizeMode="cover" />
                  <View style={styles.previewOverlay}>
                    <TouchableOpacity
                      style={styles.replaceBtn}
                      onPress={() => {
                        Alert.alert('Replace Photo', `Choose new photo for ${def.label}:`, [
                          { text: 'Take Photo (Camera)', onPress: () => handleCapturePhoto(def.slot, def.label, true) },
                          { text: 'Choose from Gallery', onPress: () => handleCapturePhoto(def.slot, def.label, false) },
                          { text: 'Cancel', style: 'cancel' },
                        ]);
                      }}
                      disabled={uploading}
                    >
                      <RotateCcw size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.replaceBtnText}>Replace</Text>
                    </TouchableOpacity>

                    <TouchableOpacity
                      style={styles.deleteBtn}
                      onPress={() => handleRemovePhoto(def.slot)}
                      disabled={uploading}
                    >
                      <Trash2 size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                      <Text style={styles.deleteBtnText}>Remove</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ) : uploading ? (
                <View style={styles.uploadingBox}>
                  <UploadCloud size={24} color="#9333EA" />
                  <Text style={styles.uploadingText}>Uploading photo to Cloud Storage...</Text>
                  <View style={styles.progressBarBg}>
                    <View style={[styles.progressBarFill, { width: `${progress}%` }]} />
                  </View>
                  <Text style={styles.progressPercentText}>{progress}%</Text>
                </View>
              ) : (
                <View style={styles.actionButtonsRow}>
                  <TouchableOpacity
                    style={styles.actionBtnCamera}
                    onPress={() => handleCapturePhoto(def.slot, def.label, true)}
                  >
                    <Camera size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
                    <Text style={styles.actionBtnText}>Take Photo</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.actionBtnGallery}
                    onPress={() => handleCapturePhoto(def.slot, def.label, false)}
                  >
                    <ImageIcon size={14} color="#475569" style={{ marginRight: 6 }} />
                    <Text style={styles.actionBtnGalleryText}>Gallery</Text>
                  </TouchableOpacity>
                </View>
              )}

              {error ? (
                <View style={styles.errorBox}>
                  <AlertCircle size={12} color="#DC2626" style={{ marginRight: 4 }} />
                  <Text style={styles.errorText}>{error}</Text>
                </View>
              ) : null}
            </View>
          );
        })}
      </View>

      {/* Video Slot */}
      <View style={[styles.videoSlotCard, video?.url ? styles.videoSlotCompleted : null]}>
        <View style={styles.slotHeader}>
          <View style={styles.slotLabelGroup}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
              <Video size={16} color="#7E22CE" />
              <Text style={styles.videoSlotTitle}>{VIDEO_DEFINITION.label}</Text>
            </View>
            <Text style={styles.slotDesc}>{VIDEO_DEFINITION.description}</Text>
          </View>

          {video?.url ? (
            <View style={styles.badgeSuccess}>
              <CheckCircle2 size={11} color="#15803D" style={{ marginRight: 3 }} />
              <Text style={styles.badgeSuccessText}>Uploaded</Text>
            </View>
          ) : isUploading['video'] ? (
            <View style={styles.badgeUploading}>
              <ActivityIndicator size="small" color="#9333EA" style={{ marginRight: 4 }} />
              <Text style={styles.badgeUploadingText}>{uploadProgress['video'] || 0}%</Text>
            </View>
          ) : (
            <View style={styles.badgeRequired}>
              <Text style={styles.badgeRequiredText}>Mandatory</Text>
            </View>
          )}
        </View>

        {video?.url ? (
          <View style={styles.videoPreviewCard}>
            <View style={styles.videoInfoRow}>
              <View style={styles.videoPlayCircle}>
                <Play size={18} color="#FFFFFF" style={{ marginLeft: 2 }} />
              </View>
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.videoFileName} numberOfLines={1}>{video.fileName}</Text>
                <Text style={styles.videoFileSize}>
                  Size: {(video.fileSizeBytes / (1024 * 1024)).toFixed(1)} MB • Cloud Verified
                </Text>
              </View>
            </View>

            <View style={styles.videoActionRow}>
              <TouchableOpacity
                style={styles.videoPreviewBtn}
                onPress={() => {
                  Linking.openURL(video.url).catch(() => {
                    Alert.alert('Preview', 'Unable to play video on this device player.');
                  });
                }}
              >
                <Play size={12} color="#7E22CE" style={{ marginRight: 4 }} />
                <Text style={styles.videoPreviewBtnText}>Preview Video</Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={styles.replaceBtn}
                onPress={() => {
                  Alert.alert('Replace Video', 'Choose new rooftop walk-around video:', [
                    { text: 'Record Video (Camera)', onPress: () => handleCaptureVideo(true) },
                    { text: 'Choose from Gallery', onPress: () => handleCaptureVideo(false) },
                    { text: 'Cancel', style: 'cancel' },
                  ]);
                }}
              >
                <RotateCcw size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.replaceBtnText}>Replace</Text>
              </TouchableOpacity>

              <TouchableOpacity style={styles.deleteBtn} onPress={handleRemoveVideo}>
                <Trash2 size={12} color="#FFFFFF" style={{ marginRight: 4 }} />
                <Text style={styles.deleteBtnText}>Remove</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : isUploading['video'] ? (
          <View style={styles.uploadingBox}>
            <UploadCloud size={24} color="#7E22CE" />
            <Text style={styles.uploadingText}>Uploading video to Cloud Storage (may take ~15-30s)...</Text>
            <View style={styles.progressBarBg}>
              <View style={[styles.progressBarFill, { width: `${uploadProgress['video'] || 0}%`, backgroundColor: '#7E22CE' }]} />
            </View>
            <Text style={styles.progressPercentText}>{uploadProgress['video'] || 0}%</Text>
          </View>
        ) : (
          <View style={styles.actionButtonsRow}>
            <TouchableOpacity
              style={[styles.actionBtnCamera, { backgroundColor: '#7E22CE' }]}
              onPress={() => handleCaptureVideo(true)}
            >
              <Video size={14} color="#FFFFFF" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnText}>Record Video</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.actionBtnGallery}
              onPress={() => handleCaptureVideo(false)}
            >
              <ImageIcon size={14} color="#475569" style={{ marginRight: 6 }} />
              <Text style={styles.actionBtnGalleryText}>Choose Video</Text>
            </TouchableOpacity>
          </View>
        )}

        {uploadErrors['video'] ? (
          <View style={styles.errorBox}>
            <AlertCircle size={12} color="#DC2626" style={{ marginRight: 4 }} />
            <Text style={styles.errorText}>{uploadErrors['video']}</Text>
          </View>
        ) : null}
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.brand.white,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 14,
    padding: 14,
    marginBottom: 16,
    ...shadows.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    flexWrap: 'wrap',
    gap: 8,
    marginBottom: 8,
    paddingBottom: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.brand.slate100,
  },
  titleGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flex: 1,
  },
  iconCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: '#F3E8FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.brand.navy900,
  },
  subTitle: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.brand.slate500,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: radius.full,
    borderWidth: 1,
  },
  statusPillSuccess: {
    backgroundColor: '#DCFCE7',
    borderColor: '#86EFAC',
  },
  statusPillSuccessText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#15803D',
  },
  statusPillPending: {
    backgroundColor: '#FEF3C7',
    borderColor: '#FCD34D',
  },
  statusPillPendingText: {
    fontSize: 10,
    fontWeight: '800',
    color: '#B45309',
  },
  infoNotice: {
    fontSize: 11,
    color: colors.brand.slate500,
    lineHeight: 16,
    marginBottom: 12,
  },
  photoSlotsContainer: {
    gap: 10,
    marginBottom: 12,
  },
  slotCard: {
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 10,
    padding: 10,
  },
  slotCardCompleted: {
    borderColor: '#86EFAC',
    backgroundColor: '#F0FDF4',
  },
  slotHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 8,
  },
  slotLabelGroup: {
    flex: 1,
    paddingRight: 8,
  },
  slotTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.navy900,
  },
  slotDesc: {
    fontSize: 10,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  badgeSuccess: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DCFCE7',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#86EFAC',
  },
  badgeSuccessText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#15803D',
  },
  badgeUploading: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#D8B4FE',
  },
  badgeUploadingText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#7E22CE',
  },
  badgeRequired: {
    backgroundColor: '#FEE2E2',
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 6,
    borderWidth: 1,
    borderColor: '#FCA5A5',
  },
  badgeRequiredText: {
    fontSize: 9,
    fontWeight: '700',
    color: '#B91C1C',
  },
  actionButtonsRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 4,
  },
  actionBtnCamera: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.brand.navy900,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnText: {
    fontSize: 11,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  actionBtnGallery: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: colors.brand.slate300,
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  actionBtnGalleryText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate700,
  },
  previewContainer: {
    marginTop: 4,
    borderRadius: 8,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    backgroundColor: '#000000',
  },
  previewImage: {
    width: '100%',
    height: 140,
  },
  previewOverlay: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    padding: 8,
    backgroundColor: '#FFFFFF',
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate200,
  },
  replaceBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#475569',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  replaceBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  deleteBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#DC2626',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
  },
  deleteBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#FFFFFF',
  },
  uploadingBox: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 14,
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E2E8F0',
  },
  uploadingText: {
    fontSize: 11,
    fontWeight: '600',
    color: colors.brand.slate700,
    marginTop: 6,
    marginBottom: 8,
  },
  progressBarBg: {
    width: '85%',
    height: 6,
    backgroundColor: '#E2E8F0',
    borderRadius: 3,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 6,
    backgroundColor: '#9333EA',
    borderRadius: 3,
  },
  progressPercentText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.brand.slate500,
    marginTop: 4,
  },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FEE2E2',
    padding: 6,
    borderRadius: 6,
    marginTop: 6,
  },
  errorText: {
    fontSize: 10,
    color: '#DC2626',
    fontWeight: '600',
    flex: 1,
  },
  videoSlotCard: {
    backgroundColor: '#FAF5FF',
    borderWidth: 1.5,
    borderColor: '#D8B4FE',
    borderRadius: 10,
    padding: 10,
  },
  videoSlotCompleted: {
    backgroundColor: '#F0FDF4',
    borderColor: '#86EFAC',
  },
  videoSlotTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: '#581C87',
  },
  videoPreviewCard: {
    backgroundColor: '#FFFFFF',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#E9D5FF',
    padding: 10,
    marginTop: 4,
  },
  videoInfoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 8,
  },
  videoPlayCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: '#7E22CE',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoFileName: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate900,
  },
  videoFileSize: {
    fontSize: 10,
    color: colors.brand.slate500,
    marginTop: 2,
  },
  videoActionRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 6,
    borderTopWidth: 1,
    borderTopColor: colors.brand.slate100,
    paddingTop: 8,
  },
  videoPreviewBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#F3E8FF',
    borderWidth: 1,
    borderColor: '#D8B4FE',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: 6,
    marginRight: 'auto',
  },
  videoPreviewBtnText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#7E22CE',
  },
});
