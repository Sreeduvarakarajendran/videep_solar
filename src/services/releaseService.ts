import { collection, doc, getDoc, getDocs, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '@/lib/firebase';
import { localTestStore } from './localTestStore';

export interface PlatformReleaseMetadata {
  webVersion: string;
  windowsVersion: string;
  androidVersion: string;
  androidVersionCode: number;
  buildId?: string;
  releaseNotes: string;
  updatedAt: string;
  updatedBy?: string;
  minimumSupportedVersion?: string;
  mandatory?: boolean;
  mandatoryReason?: string;
  downloadUrl?: string;
  updateFeedUrl?: string;
}

export type DeviceUpdateUiStatus =
  | 'Checking for updates'
  | 'You are up to date'
  | 'Update available'
  | 'Downloading update'
  | 'Download complete'
  | 'Ready to install'
  | 'Installing update'
  | 'Update successful'
  | 'Update failed'
  | 'Retry required';

export interface DeviceUpdateRecord {
  deviceId: string;
  userId: string;
  platform: 'Windows Desktop' | 'Web Portal';
  installedVersion: string;
  availableVersion: string | null;
  status: DeviceUpdateUiStatus | string;
  downloadProgress: number;
  lastCheckedAt: string;
  errorCode: string | null;
  errorMessage: string | null;
  networkStatus: string;
}

export interface DeviceUpdateAggregateSummary {
  totalDevices: number;
  onLatestVersion: number;
  updateAvailable: number;
  downloading: number;
  updatedSuccessfully: number;
  updateFailures: number;
  notReportingRecently: number;
  devices: DeviceUpdateRecord[];
}

const DEFAULT_RELEASE_METADATA: PlatformReleaseMetadata = {
  webVersion: '1.0.1',
  windowsVersion: '1.0.1',
  androidVersion: '1.0.0',
  androidVersionCode: 4,
  buildId: '1.0.1',
  releaseNotes: 'Centralized auto-update release v1.0.1',
  updatedAt: '2026-12-15T05:37:10.495Z',
  minimumSupportedVersion: '1.0.0',
  mandatory: false,
  mandatoryReason: '',
  downloadUrl: 'https://github.com/Sreeduvarakarajendran/videep_solar/releases/download/v1.0.1/Videep-Solar-Setup-1.0.1.exe',
  updateFeedUrl: 'https://github.com/Sreeduvarakarajendran/videep_solar/releases/latest/download/latest.yml',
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

  getOrCreateWebDeviceId(): string {
    try {
      const key = 'videep_device_id';
      const existing = window.localStorage.getItem(key);
      if (existing) return existing;
      const generated = `web-${crypto.randomUUID()}`;
      window.localStorage.setItem(key, generated);
      return generated;
    } catch {
      return `web-${Math.random().toString(36).slice(2, 10)}`;
    }
  },

  async reportDeviceUpdateStatus(
    organizationId: string,
    userId: string,
    record: Omit<DeviceUpdateRecord, 'userId'>
  ): Promise<void> {
    if (localTestStore.isTestModeActive() || !organizationId || !userId || !record.deviceId) {
      return;
    }
    try {
      await setDoc(
        doc(db, 'organizations', organizationId, 'deviceUpdates', record.deviceId),
        {
          deviceId: record.deviceId,
          userId,
          platform: record.platform,
          installedVersion: record.installedVersion,
          availableVersion: record.availableVersion ?? null,
          status: record.status,
          downloadProgress: record.downloadProgress ?? 0,
          lastCheckedAt: record.lastCheckedAt || new Date().toISOString(),
          errorCode: record.errorCode ?? null,
          errorMessage: record.errorMessage ? record.errorMessage.slice(0, 240) : null,
          networkStatus: record.networkStatus || 'online',
        },
        { merge: true }
      );
    } catch (err) {
      console.warn('[ReleaseService]: Could not report device update status:', err);
    }
  },

  async getOrgDeviceUpdateSummary(
    organizationId: string,
    latestWindowsVersion: string,
    latestWebVersion: string
  ): Promise<DeviceUpdateAggregateSummary> {
    const empty: DeviceUpdateAggregateSummary = {
      totalDevices: 0,
      onLatestVersion: 0,
      updateAvailable: 0,
      downloading: 0,
      updatedSuccessfully: 0,
      updateFailures: 0,
      notReportingRecently: 0,
      devices: [],
    };
    if (localTestStore.isTestModeActive() || !organizationId) {
      return empty;
    }
    try {
      const snap = await getDocs(collection(db, 'organizations', organizationId, 'deviceUpdates'));
      const nowMs = Date.now();
      const STALE_MS = 24 * 60 * 60 * 1000;
      const devices: DeviceUpdateRecord[] = [];
      let onLatestVersion = 0;
      let updateAvailable = 0;
      let downloading = 0;
      let updatedSuccessfully = 0;
      let updateFailures = 0;
      let notReportingRecently = 0;

      snap.forEach((docSnap) => {
        const d = docSnap.data() as DeviceUpdateRecord;
        devices.push(d);
        const targetLatest = d.platform === 'Windows Desktop' ? latestWindowsVersion : latestWebVersion;
        if (d.installedVersion === targetLatest || d.status === 'You are up to date') {
          onLatestVersion++;
        }
        if (d.status === 'Update available') updateAvailable++;
        if (d.status === 'Downloading update') downloading++;
        if (d.status === 'Update successful' || d.status === 'Ready to install') updatedSuccessfully++;
        if (d.status === 'Update failed' || d.status === 'Retry required') updateFailures++;
        const lastMs = Date.parse(d.lastCheckedAt || '');
        if (!Number.isFinite(lastMs) || nowMs - lastMs > STALE_MS) {
          notReportingRecently++;
        }
      });

      return {
        totalDevices: devices.length,
        onLatestVersion,
        updateAvailable,
        downloading,
        updatedSuccessfully,
        updateFailures,
        notReportingRecently,
        devices,
      };
    } catch (err) {
      console.warn('[ReleaseService]: Could not load org device update summary:', err);
      return empty;
    }
  },
};
