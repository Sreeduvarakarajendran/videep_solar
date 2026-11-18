import React from 'react';
import { 
  View, 
  Text, 
  StyleSheet, 
  TouchableOpacity, 
  Image, 
  Alert,
  ScrollView,
  Linking
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import { Camera, Image as ImageIcon, FileText, X, Video, Play } from 'lucide-react-native';
import { colors } from '../../config/theme';
import { SurveyDocumentAttachment } from '../../types';

export interface SurveyPhotoCaptureProps {
  photos: string[];
  onPhotosChange: (updated: string[]) => void;
  videos?: string[];
  onVideosChange?: (updated: string[]) => void;
  documents?: SurveyDocumentAttachment[];
  onDocumentsChange?: (updated: SurveyDocumentAttachment[]) => void;
}

export const SurveyPhotoCapture: React.FC<SurveyPhotoCaptureProps> = ({
  photos = [],
  onPhotosChange,
  videos = [],
  onVideosChange,
  documents = [],
  onDocumentsChange,
}) => {
  const handleTakePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to take rooftop photos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: false,
        quality: 0.7,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const newUri = result.assets[0].uri;
        onPhotosChange([...photos, newUri]);
      }
    } catch (err: any) {
      console.error('Camera capture error:', err);
      Alert.alert('Camera Error', err.message || 'Failed to open camera.');
    }
  };

  const handlePickFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Media library permission is needed to select roof photos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        allowsEditing: false,
        quality: 0.7,
        allowsMultipleSelection: true,
      });

      if (!result.canceled && result.assets) {
        const newUris = result.assets.map(a => a.uri);
        onPhotosChange([...photos, ...newUris]);
      }
    } catch (err: any) {
      console.error('Gallery pick error:', err);
      Alert.alert('Gallery Error', err.message || 'Failed to pick photos.');
    }
  };

  const handleDeletePhoto = (index: number) => {
    Alert.alert('Remove Photo', 'Are you sure you want to remove this site photo?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          const updated = photos.filter((_, idx) => idx !== index);
          onPhotosChange(updated);
        },
      },
    ]);
  };

  const handleRecordVideo = async () => {
    try {
      const { status: camStatus } = await ImagePicker.requestCameraPermissionsAsync();
      if (camStatus !== 'granted') {
        Alert.alert('Permission Required', 'Camera permission is needed to record rooftop survey videos.');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        videoMaxDuration: 60,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const newUri = result.assets[0].uri;
        if (onVideosChange) {
          onVideosChange([...(videos || []), newUri]);
        }
      }
    } catch (err: any) {
      console.error('Camera video capture error:', err);
      Alert.alert('Video Error', err?.message || 'Failed to open video camera.');
    }
  };

  const handlePickVideoFromGallery = async () => {
    try {
      const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Permission Required', 'Media library permission is needed to select site videos.');
        return;
      }

      const result = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Videos,
        allowsEditing: false,
        allowsMultipleSelection: true,
      });

      if (!result.canceled && result.assets) {
        const newUris = result.assets.map((a) => a.uri);
        if (onVideosChange) {
          onVideosChange([...(videos || []), ...newUris]);
        }
      }
    } catch (err: any) {
      console.error('Video pick error:', err);
      Alert.alert('Gallery Error', err?.message || 'Failed to select videos.');
    }
  };

  const handleAddVideoPrompt = () => {
    Alert.alert(
      'Attach Rooftop Video',
      'Select how you want to add site survey video:',
      [
        { text: 'Record Video', onPress: handleRecordVideo },
        { text: 'Pick from Gallery', onPress: handlePickVideoFromGallery },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleDeleteVideo = (index: number) => {
    Alert.alert('Remove Video', 'Are you sure you want to remove this site survey video?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          if (onVideosChange) {
            const updated = (videos || []).filter((_, idx) => idx !== index);
            onVideosChange(updated);
          }
        },
      },
    ]);
  };

  const handlePickDocument = async () => {
    if (!onDocumentsChange) return;
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: ['application/pdf', 'image/*'],
        copyToCacheDirectory: true,
      });
      if (!result.canceled && result.assets && result.assets[0]) {
        const asset = result.assets[0];
        onDocumentsChange([
          ...documents,
          {
            name: asset.name || 'Site Document',
            uri: asset.uri,
            mimeType: asset.mimeType,
            size: asset.size,
            uploadedAt: new Date().toISOString(),
          },
        ]);
      }
    } catch (err: any) {
      console.error('Document pick error:', err);
      Alert.alert('Document Upload Error', err?.message || 'Failed to select site document.');
    }
  };

  const handleRemoveDocument = (index: number) => {
    if (!onDocumentsChange) return;
    onDocumentsChange(documents.filter((_, idx) => idx !== index));
  };

  return (
    <View style={styles.container}>
      <View style={styles.headerRow}>
        <View style={styles.titleGroup}>
          <Camera size={18} color={colors.brand.amber600} style={{ marginRight: 6 }} />
          <Text style={styles.title}>Rooftop Photos, Videos & Docs</Text>
        </View>
        <Text style={styles.countBadge}>
          {photos.length} photos{onVideosChange ? ` • ${(videos || []).length} videos` : ''}{onDocumentsChange ? ` • ${documents.length} docs` : ''}
        </Text>
      </View>

      <Text style={styles.description}>
        Upload shadow analysis, rooftop structure, walk-around video, inverter mounting location, and site documents.
      </Text>

      {/* Buttons */}
      <View style={styles.btnRow}>
        <TouchableOpacity style={styles.actionBtn} onPress={handleTakePhoto}>
          <Camera size={13} color="#fff" style={{ marginRight: 5 }} />
          <Text style={styles.actionBtnText}>Take Photo</Text>
        </TouchableOpacity>
        <TouchableOpacity style={[styles.actionBtn, styles.galleryBtn]} onPress={handlePickFromGallery}>
          <ImageIcon size={13} color="#fff" style={{ marginRight: 5 }} />
          <Text style={styles.actionBtnText}>Photos</Text>
        </TouchableOpacity>
        {onVideosChange && (
          <TouchableOpacity style={[styles.actionBtn, styles.videoBtn]} onPress={handleAddVideoPrompt}>
            <Video size={13} color="#fff" style={{ marginRight: 5 }} />
            <Text style={styles.actionBtnText}>Add Video</Text>
          </TouchableOpacity>
        )}
        {onDocumentsChange && (
          <TouchableOpacity style={[styles.actionBtn, styles.docBtn]} onPress={handlePickDocument}>
            <FileText size={13} color="#fff" style={{ marginRight: 5 }} />
            <Text style={styles.actionBtnText}>Attach Doc</Text>
          </TouchableOpacity>
        )}
      </View>

      {onDocumentsChange && documents.length > 0 && (
        <View style={styles.docList}>
          {documents.map((docItem, idx) => (
            <View key={`${docItem.uri}_${idx}`} style={styles.docChip}>
              <FileText size={14} color={colors.brand.navy900} style={{ marginRight: 6 }} />
              <Text style={styles.docChipName} numberOfLines={1}>
                {docItem.name}
              </Text>
              <TouchableOpacity onPress={() => handleRemoveDocument(idx)} hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}>
                <X size={14} color={colors.status.rose} />
              </TouchableOpacity>
            </View>
          ))}
        </View>
      )}

      {/* Videos Horizontal Strip */}
      {videos && videos.length > 0 ? (
        <View style={styles.videoSection}>
          <Text style={styles.subHeaderLabel}>Captured Site Videos ({videos.length})</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbScroll}>
            {videos.map((uri, index) => (
              <View key={uri + index} style={styles.videoCard}>
                <TouchableOpacity
                  style={styles.videoCardInner}
                  onPress={() => {
                    Linking.openURL(uri).catch(() => {
                      Alert.alert('Preview', 'Unable to play video on this device.');
                    });
                  }}
                >
                  <View style={styles.videoPlayCircle}>
                    <Play size={14} color="#FFFFFF" style={{ marginLeft: 2 }} />
                  </View>
                  <Text style={styles.videoCardText} numberOfLines={1}>
                    Video #{index + 1}
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={styles.deleteBadge}
                  onPress={() => handleDeleteVideo(index)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                >
                  <X size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
        </View>
      ) : null}

      {/* Thumbnails Horizontal Strip */}
      {photos.length > 0 ? (
        <View style={styles.photoSection}>
          {videos && videos.length > 0 ? (
            <Text style={styles.subHeaderLabel}>Captured Site Photos ({photos.length})</Text>
          ) : null}
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.thumbScroll}>
            {photos.map((uri, index) => (
              <View key={uri + index} style={styles.thumbWrapper}>
                <Image source={{ uri }} style={styles.thumbImage} resizeMode="cover" />
                <TouchableOpacity 
                  style={styles.deleteBadge} 
                  onPress={() => handleDeletePhoto(index)}
                >
                  <X size={12} color="#fff" />
                </TouchableOpacity>
              </View>
            ))}
          </ScrollView>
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
  titleGroup: {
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
  countBadge: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate600,
    backgroundColor: colors.brand.slate100,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 10,
  },
  description: {
    fontSize: 11,
    color: colors.brand.slate500,
    lineHeight: 16,
    marginBottom: 12,
  },
  btnRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  actionBtn: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: colors.brand.navy900,
    paddingVertical: 9,
    paddingHorizontal: 8,
    borderRadius: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  galleryBtn: {
    backgroundColor: colors.brand.navy800,
  },
  videoBtn: {
    backgroundColor: '#7E22CE',
  },
  docBtn: {
    backgroundColor: colors.brand.amber600,
  },
  videoSection: {
    marginBottom: 12,
  },
  photoSection: {
    marginTop: 4,
  },
  subHeaderLabel: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.brand.slate600,
    marginBottom: 6,
  },
  videoCard: {
    position: 'relative',
    marginRight: 10,
  },
  videoCardInner: {
    width: 95,
    height: 72,
    borderRadius: 8,
    borderWidth: 1.5,
    borderColor: '#D8B4FE',
    backgroundColor: '#FAF5FF',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 6,
    gap: 4,
  },
  videoPlayCircle: {
    width: 28,
    height: 28,
    borderRadius: 14,
    backgroundColor: '#9333EA',
    alignItems: 'center',
    justifyContent: 'center',
  },
  videoCardText: {
    fontSize: 10,
    fontWeight: '700',
    color: '#581C87',
  },
  docList: {
    gap: 6,
    marginBottom: 10,
  },
  docChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.brand.slate50,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
    borderRadius: 8,
    paddingHorizontal: 10,
    paddingVertical: 8,
  },
  docChipName: {
    flex: 1,
    fontSize: 12,
    fontWeight: '600',
    color: colors.brand.navy900,
    marginRight: 8,
  },
  actionBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.brand.white,
  },
  thumbScroll: {
    flexDirection: 'row',
    paddingVertical: 4,
  },
  thumbWrapper: {
    position: 'relative',
    marginRight: 10,
  },
  thumbImage: {
    width: 80,
    height: 80,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: colors.brand.slate200,
  },
  deleteBadge: {
    position: 'absolute',
    top: -6,
    right: -6,
    backgroundColor: colors.status.rose,
    width: 20,
    height: 20,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteText: {
    color: colors.brand.white,
    fontSize: 11,
    fontWeight: '800',
  },
});
