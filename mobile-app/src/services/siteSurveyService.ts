import { doc, getDoc, updateDoc } from 'firebase/firestore';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { db, storage } from '../config/firebase';
import { 
  SiteSurveyChecklistData, 
  SiteSurveyFormStatus, 
  Lead, 
  GeoLocationRecord,
  SurveyMediaItem,
  SurveyVideoItem,
  SurveyMediaSubmission
} from '../types';
import { DEFAULT_ORGANIZATION_ID } from '../config/constants';
import { notificationService } from './notificationService';
import { offlineStorageService } from './offlineStorageService';
import { ref, uploadBytesResumable, getDownloadURL } from 'firebase/storage';

export interface SurveyValidationResult {
  isValid: boolean;
  errors: string[];
}

export const siteSurveyService = {
  /**
   * Generates AsyncStorage key for local survey draft
   */
  getDraftKey(leadId: string): string {
    return `@videep_survey_draft_${leadId}`;
  },

  /**
   * Save incomplete survey draft locally in AsyncStorage
   */
  async saveLocalDraft(leadId: string, data: Partial<SiteSurveyChecklistData>): Promise<void> {
    const key = this.getDraftKey(leadId);
    await AsyncStorage.setItem(key, JSON.stringify({
      ...data,
      savedAt: new Date().toISOString(),
    }));
  },

  /**
   * Retrieve incomplete survey draft from local AsyncStorage
   */
  async getLocalDraft(leadId: string): Promise<Partial<SiteSurveyChecklistData> | null> {
    const key = this.getDraftKey(leadId);
    const stored = await AsyncStorage.getItem(key);
    if (!stored) return null;
    try {
      return JSON.parse(stored);
    } catch {
      return null;
    }
  },

  /**
   * Clear local draft once survey has been submitted to cloud
   */
  async clearLocalDraft(leadId: string): Promise<void> {
    const key = this.getDraftKey(leadId);
    await AsyncStorage.removeItem(key);
  },

  /**
   * Validates survey payload before final submission
   * Strictly enforces Non-Invention: unmeasured fields may be empty, but proposedPlantCapacity is mandatory
   * Enforces 4 photos + 1 video when isFinalSubmit is true
   */
  validateSurvey(
    data: Partial<SiteSurveyChecklistData>,
    options?: { isFinalSubmit?: boolean }
  ): SurveyValidationResult {
    const errors: string[] = [];

    if (!data.proposedPlantCapacity || !data.proposedPlantCapacity.trim()) {
      errors.push('Proposed Solar Plant Capacity is mandatory on Site Survey.');
    }

    if (data.voltageNE) {
      const v = parseFloat(data.voltageNE.replace(/[^0-9.]/g, ''));
      if (!isNaN(v) && v > 5.0) {
        errors.push(`Neutral-to-Earth voltage is critically high (${v}V > 5.0V). Earthing pit rectification required.`);
      } else if (!isNaN(v) && v >= 3.0) {
        // High neutral-earth voltage warning
        console.warn(`[SAFETY] High Neutral-Earth Voltage detected: ${v}V (threshold: 3.0V).`);
      }
    }

    // Strict Media Submission Validation on Final Submission
    if (options?.isFinalSubmit) {
      const mediaSubmission = data.mediaSubmission;
      const photos = mediaSubmission?.photos || [];
      const video = mediaSubmission?.video;

      if (photos.length !== 4) {
        errors.push(`Site Survey requires exactly 4 photographs (1 per section). Currently provided: ${photos.length}.`);
      } else {
        const slotsPresent = new Set(photos.map((p) => p.slot));
        for (const s of [1, 2, 3, 4] as const) {
          if (!slotsPresent.has(s)) {
            errors.push(`Photo slot ${s} is missing.`);
          }
        }
      }

      if (!video || !video.url) {
        errors.push('Site Survey requires exactly 1 rooftop walk-around inspection video.');
      }
    }

    return {
      isValid: errors.length === 0,
      errors,
    };
  },

  /**
   * Save Draft to both Local AsyncStorage and Cloud Firestore
   */
  async saveCloudDraft(
    leadId: string,
    payload: Partial<SiteSurveyChecklistData>,
    currentUser: { uid: string; name: string }
  ): Promise<Lead> {
    await this.saveLocalDraft(leadId, payload);

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) {
      throw new Error('Lead record not found in database.');
    }

    const lead = snap.data() as Lead;
    const now = new Date().toISOString();

    const siteSurveyChecklist: SiteSurveyChecklistData = {
      ...(lead.siteSurveyChecklist || {}),
      ...payload,
      savedAt: now,
      surveyorName: payload.surveyorName || currentUser.name,
    } as SiteSurveyChecklistData;

    const cleanChecklist = JSON.parse(JSON.stringify(siteSurveyChecklist));

    const updates: any = {
      siteSurveyChecklist: cleanChecklist,
      siteSurveyChecklistData: cleanChecklist,
      siteSurveyFormStatus: 'DRAFT' as SiteSurveyFormStatus,
      siteSurveyStatus: 'DRAFT',
      siteSurveyUpdatedAt: now,
      updatedAt: now,
    };

    if (payload.latitude && payload.longitude) {
      const latNum = parseFloat(payload.latitude);
      const lngNum = parseFloat(payload.longitude);
      if (!isNaN(latNum) && !isNaN(lngNum) && !(latNum === 0 && lngNum === 0)) {
        const siteLoc: GeoLocationRecord = {
          latitude: latNum,
          longitude: lngNum,
          accuracyMeters: payload.gpsAccuracy,
          capturedAt: now,
          capturedBy: currentUser.uid,
          capturedByName: currentUser.name,
          captureMethod: payload.captureMethod || 'GPS',
          addressLabel: payload.location || lead.city || '',
        };
        updates.siteLocation = siteLoc;
        updates['siteSurveyChecklist.siteLocation'] = siteLoc;
        updates['surveyDetails.siteLatitude'] = latNum;
        updates['surveyDetails.siteLongitude'] = lngNum;
        updates['surveyDetails.locationCapturedAt'] = now;
        updates['surveyDetails.isLocationManuallyEntered'] = siteLoc.captureMethod === 'MANUAL';
        if (payload.gpsAccuracy !== undefined) updates['surveyDetails.locationAccuracyMeters'] = payload.gpsAccuracy;
      }
    }

    await updateDoc(leadRef, updates);
    return { ...lead, ...updates };
  },

  /**
   * Persists Phase 3 Site Survey Checklist to Firestore as COMPLETED (Actual Site Location only — never touches Sales GPS)
   */
  async submitSiteSurvey(
    leadId: string,
    payload: Partial<SiteSurveyChecklistData> & { siteLocationConfirmed?: boolean; locationConfirmed?: boolean },
    currentUser: { uid: string; name: string; role?: string }
  ): Promise<Lead> {
    const validation = this.validateSurvey(payload, { isFinalSubmit: true });
    if (!validation.isValid) {
      throw new Error(`Validation Error: ${validation.errors.join(' ')}`);
    }

    const latNum = payload.latitude !== undefined ? parseFloat(payload.latitude) : NaN;
    const lngNum = payload.longitude !== undefined ? parseFloat(payload.longitude) : NaN;
    const hasCoords = !isNaN(latNum) && !isNaN(lngNum) && !(latNum === 0 && lngNum === 0);

    const leadRef = doc(db, 'leads', leadId);
    const snap = await getDoc(leadRef);
    if (!snap.exists()) {
      throw new Error('Lead record not found in database.');
    }

    const lead = snap.data() as Lead;
    const isLocked =
      lead.siteSurveyFormStatus === 'COMPLETED' ||
      lead.siteSurveyStatus === 'COMPLETED' ||
      Boolean(lead.siteSurveyChecklist?.completedAt);
    if (isLocked && currentUser.role !== 'ADMIN' && currentUser.role !== 'MANAGER') {
      throw new Error('Site Survey has already been submitted and is locked. Duplicate submission is prevented.');
    }

    const now = new Date().toISOString();
    const siteSurveyId = lead.siteSurveyId || `survey_${leadId}`;
    const locationConfirmed = Boolean(
      payload.siteLocationConfirmed ||
      payload.locationConfirmed ||
      hasCoords
    );

    const siteLocation: GeoLocationRecord | undefined = hasCoords
      ? {
          latitude: latNum,
          longitude: lngNum,
          accuracyMeters: payload.gpsAccuracy,
          capturedAt: now,
          capturedBy: currentUser.uid,
          capturedByName: currentUser.name,
          captureMethod: payload.captureMethod || 'GPS',
          addressLabel: payload.location || lead.city || '',
        }
      : lead.siteLocation;

    const mediaSubmission: SurveyMediaSubmission | undefined = payload.mediaSubmission
      ? {
          ...payload.mediaSubmission,
          mediaCompleted: true,
          submittedAt: now,
          submittedBy: currentUser.uid,
          submittedByName: currentUser.name,
        }
      : undefined;

    const photoUrls = mediaSubmission?.photos?.map((p) => p.url) || payload.photos || [];
    const videoUrls = mediaSubmission?.video?.url ? [mediaSubmission.video.url] : (payload.videos || []);

    const siteSurveyChecklist: SiteSurveyChecklistData = {
      ...(lead.siteSurveyChecklist || {}),
      ...payload,
      date: payload.date || now.split('T')[0],
      location: payload.location || lead.city || 'Site',
      district: payload.district || lead.city || 'Tamil Nadu',
      latitude: hasCoords ? String(latNum) : (payload.latitude || ''),
      longitude: hasCoords ? String(lngNum) : (payload.longitude || ''),
      gpsAccuracy: payload.gpsAccuracy,
      captureMethod: payload.captureMethod || 'GPS',
      ...(siteLocation ? { siteLocation } : {}),
      surveyorName: payload.surveyorName || currentUser.name,
      customerName: payload.customerName || lead.contactPerson || '',
      contactNumber: payload.contactNumber || lead.phone || '',
      address: payload.address || lead.address || '',
      proposedPlantCapacity: payload.proposedPlantCapacity!,
      photos: photoUrls,
      videos: videoUrls,
      ...(mediaSubmission ? { mediaSubmission } : {}),
      savedAt: now,
      completedAt: now,
      completedBy: currentUser.uid,
      completedByName: currentUser.name,
    } as SiteSurveyChecklistData;

    // Strip undefined keys
    const cleanChecklist = JSON.parse(JSON.stringify(siteSurveyChecklist));

    const updates: any = {
      siteSurveyId,
      siteSurveyChecklist: cleanChecklist,
      siteSurveyChecklistData: cleanChecklist,
      siteSurveyFormStatus: 'COMPLETED' as SiteSurveyFormStatus,
      siteSurveyStatus: 'COMPLETED',
      siteSurveyUpdatedAt: now,
      siteSurveyMediaStatus: 'COMPLETED',
      siteLocationConfirmed: locationConfirmed,
      ...(siteLocation ? { siteLocation } : {}),
      ...(locationConfirmed ? { siteLocationConfirmedAt: lead.siteLocationConfirmedAt || now } : {}),
      ...(mediaSubmission ? { mediaSubmission } : {}),
      photos: photoUrls,
      videos: videoUrls,
      workflowStage: 'SURVEY_COMPLETED',
      isQuotationReady: true,
      updatedAt: now,
    };

    if (siteLocation) {
      updates['surveyDetails.siteLatitude'] = siteLocation.latitude;
      updates['surveyDetails.siteLongitude'] = siteLocation.longitude;
      updates['surveyDetails.locationCapturedAt'] = siteLocation.capturedAt;
      updates['surveyDetails.isLocationManuallyEntered'] = siteLocation.captureMethod === 'MANUAL';
      if (siteLocation.accuracyMeters !== undefined) {
        updates['surveyDetails.locationAccuracyMeters'] = siteLocation.accuracyMeters;
      }
    }

    if (photoUrls.length > 0) {
      updates['surveyDetails.sitePhotoUrls'] = photoUrls;
    }
    if (videoUrls.length > 0) {
      updates['surveyDetails.siteVideoUrls'] = videoUrls;
    }

    try {
      await updateDoc(leadRef, updates);
      await this.clearLocalDraft(leadId);
    } catch (err) {
      await offlineStorageService.enqueueMutation({
        type: 'SUBMIT_SURVEY',
        leadId,
        payload: updates,
      });
      throw err;
    }

    try {
      await notificationService.notifySiteSurveySubmitted({
        organizationId: lead.organizationId || DEFAULT_ORGANIZATION_ID,
        leadId,
        leadNumber: lead.leadNumber || leadId,
        customerName: lead.contactPerson || lead.name || 'Customer',
        salesUserId: lead.assignedTo || lead.telecallingDetails?.assignedSalespersonId,
        surveyorName: currentUser.name,
      });
    } catch (notifErr) {
      console.warn('Could not dispatch mobile site survey submitted notification:', notifErr);
    }

    return { ...lead, ...updates };
  },

  /**
   * Uploads survey photo or video to Firebase Storage with resumable progress tracking
   * Logical path: site-surveys/{leadId}/{surveyId}/photos/ or site-surveys/{leadId}/{surveyId}/videos/
   */
  async uploadSurveyMediaItem(params: {
    leadId: string;
    surveyId: string;
    type: 'photo' | 'video';
    slot?: 1 | 2 | 3 | 4;
    label: string;
    uri: string;
    fileSizeBytes?: number;
    mimeType?: string;
    onProgress?: (percent: number) => void;
  }): Promise<SurveyMediaItem | SurveyVideoItem> {
    const { leadId, surveyId, type, slot, label, uri, onProgress } = params;
    const now = Date.now();

    // Size limit check
    const maxPhotoBytes = 15 * 1024 * 1024; // 15MB
    const maxVideoBytes = 100 * 1024 * 1024; // 100MB

    let blob: Blob;
    try {
      const resp = await fetch(uri);
      blob = await resp.blob();
    } catch (fetchErr: any) {
      throw new Error(`Failed to read media file for upload: ${fetchErr?.message || 'File access error'}`);
    }

    const actualSize = blob.size || params.fileSizeBytes || 0;
    const detectedType = blob.type || params.mimeType || (type === 'video' ? 'video/mp4' : 'image/jpeg');

    if (type === 'photo' && actualSize > maxPhotoBytes) {
      throw new Error(`Photo size (${(actualSize / (1024 * 1024)).toFixed(1)}MB) exceeds maximum limit of 15MB.`);
    }

    if (type === 'video' && actualSize > maxVideoBytes) {
      throw new Error(`Video size (${(actualSize / (1024 * 1024)).toFixed(1)}MB) exceeds maximum limit of 100MB.`);
    }

    const ext = type === 'video' 
      ? (detectedType.includes('quicktime') ? 'mov' : 'mp4') 
      : (detectedType.includes('png') ? 'png' : 'jpg');

    const fileName = type === 'video'
      ? `video_${now}.${ext}`
      : `photo_slot_${slot || 1}_${now}.${ext}`;

    const subDir = type === 'video' ? 'videos' : 'photos';
    const storagePath = `site-surveys/${leadId}/${surveyId}/${subDir}/${fileName}`;
    const storageRef = ref(storage, storagePath);

    // Resumable upload with retry loop
    let lastError: any = null;
    for (let attempt = 1; attempt <= 3; attempt++) {
      try {
        const uploadTask = uploadBytesResumable(storageRef, blob, {
          contentType: detectedType,
          customMetadata: {
            leadId,
            surveyId,
            mediaType: type,
            slot: slot ? String(slot) : 'video',
            label,
          },
        });

        if (onProgress) {
          uploadTask.on('state_changed', (snapshot) => {
            if (snapshot.totalBytes > 0) {
              const pct = Math.round((snapshot.bytesTransferred / snapshot.totalBytes) * 100);
              onProgress(Math.min(100, Math.max(0, pct)));
            }
          });
        }

        const snapshot = await uploadTask;
        const downloadUrl = await getDownloadURL(snapshot.ref);

        if (type === 'video') {
          const videoItem: SurveyVideoItem = {
            url: downloadUrl,
            storagePath,
            fileName,
            fileSizeBytes: actualSize,
            contentType: detectedType,
            uploadedAt: new Date().toISOString(),
          };
          return videoItem;
        } else {
          const photoItem: SurveyMediaItem = {
            slot: (slot || 1) as 1 | 2 | 3 | 4,
            label,
            url: downloadUrl,
            storagePath,
            fileName,
            fileSizeBytes: actualSize,
            contentType: detectedType,
            uploadedAt: new Date().toISOString(),
          };
          return photoItem;
        }
      } catch (err: any) {
        lastError = err;
        console.warn(`[UPLOAD] Attempt ${attempt} failed for ${storagePath}:`, err?.message || err);
        if (attempt < 3) {
          await new Promise((res) => setTimeout(res, 1000 * attempt));
        }
      }
    }

    throw new Error(`Upload failed after 3 attempts: ${lastError?.message || 'Storage error'}`);
  },

  /**
   * Legacy upload survey photo (kept for backward compatibility)
   */
  async uploadSurveyPhoto(
    leadId: string,
    category: string,
    fileBlobOrUri: any,
    organizationId: string = DEFAULT_ORGANIZATION_ID
  ): Promise<string> {
    const filename = `${category}_${Date.now()}.jpg`;
    const storagePath = `organizations/${organizationId}/surveys/${leadId}/${filename}`;
    const storageRef = ref(storage, storagePath);

    let blob: any = fileBlobOrUri;
    if (typeof fileBlobOrUri === 'string') {
      const resp = await fetch(fileBlobOrUri);
      blob = await resp.blob();
    }

    const snapshot = await uploadBytesResumable(storageRef, blob, {
      contentType: 'image/jpeg',
    });

    return await getDownloadURL(snapshot.ref);
  }
};
