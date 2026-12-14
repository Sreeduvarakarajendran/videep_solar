import { doc, getDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { localTestStore } from './localTestStore';

export interface PlatformReleaseMetadata {
  webVersion: string;
  windowsVersion: string;
  androidVersion: string;
  androidVersionCode: number;
  releaseNotes: string;
  updatedAt: string;
  updatedBy?: string;
}

const DEFAULT_RELEASE_METADATA: PlatformReleaseMetadata = {
  webVersion: '1.0.0',
  windowsVersion: '1.0.0',
  androidVersion: '1.0.0',
  androidVersionCode: 4,
  releaseNotes: 'Inventory category cleanup, cross-platform auto-updates, and quotation parity.',
  updatedAt: '2026-12-14T00:00:00.000Z',
};

export const releaseService = {
  getInstalledVersionInfo(): { platform: 'Windows Desktop' | 'Web Portal'; version: string; buildId: string } {
    const version = typeof __APP_VERSION__ !== 'undefined' ? __APP_VERSION__ : '1.0.0';
    const buildId = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : version;
    return {
      platform: window.electronAPI ? 'Windows Desktop' : 'Web Portal',
      version,
      buildId,
    };
  },

  async getReleaseMetadata(organizationId: string): Promise<PlatformReleaseMetadata> {
    if (localTestStore.isTestModeActive()) {
      return DEFAULT_RELEASE_METADATA;
    }
    try {
      const snap = await getDoc(doc(db, 'organizations', organizationId));
      if (snap.exists() && snap.data()?.releaseMetadata) {
        return {
          ...DEFAULT_RELEASE_METADATA,
          ...snap.data().releaseMetadata,
        };
      }
    } catch (err) {
      console.warn('[ReleaseService]: Could not load release metadata:', err);
    }
    return DEFAULT_RELEASE_METADATA;
  },

  async updateReleaseMetadata(
    organizationId: string,
    metadata: Partial<PlatformReleaseMetadata>,
    updatedBy: string,
    callerRole?: string
  ): Promise<void> {
    if (callerRole && callerRole !== 'ADMIN') {
      throw new Error('Unauthorized: Only administrators can update release metadata.');
    }
    const orgRef = doc(db, 'organizations', organizationId);
    await updateDoc(orgRef, {
      releaseMetadata: {
        ...DEFAULT_RELEASE_METADATA,
        ...metadata,
        updatedAt: new Date().toISOString(),
        updatedBy,
      },
    });
  },
};
