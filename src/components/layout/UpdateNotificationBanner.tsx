import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, AlertCircle, CheckCircle2, X, RotateCw, ShieldAlert } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { releaseService, PlatformReleaseMetadata } from '@/services/releaseService';

interface UpdateDiagnostics {
  deviceId?: string;
  installedVersion?: string;
  availableVersion?: string | null;
  updateSizeBytes?: number | null;
  osVersion?: string;
  architecture?: string;
  lastCheckTimestamp?: string | null;
  downloadProgress?: number;
  downloadStatus?: string;
  installStatus?: string;
  uiStatus?: string;
  errorCode?: string | null;
  errorMessage?: string | null;
  networkStatus?: string;
}

interface UpdateStatusPayload {
  status: 'checking' | 'available' | 'not-available' | 'downloading' | 'downloaded' | 'error' | 'web-available';
  version?: string;
  sizeBytes?: number | null;
  percent?: number;
  message?: string;
  releaseNotes?: string;
  diagnostics?: UpdateDiagnostics;
}

function formatBytes(bytes?: number | null): string | null {
  if (!bytes || bytes <= 0) return null;
  const mb = bytes / (1024 * 1024);
  return `${mb.toFixed(1)} MB`;
}

export const UpdateNotificationBanner: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const [updateState, setUpdateState] = useState<UpdateStatusPayload | null>(null);
  const [laterVersion, setLaterVersion] = useState<string | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [confirmUnsaved, setConfirmUnsaved] = useState(false);
  const [policy, setPolicy] = useState<PlatformReleaseMetadata | null>(null);
  const [startingDownload, setStartingDownload] = useState(false);

  const installed = releaseService.getInstalledVersionInfo();
  const orgId = organization?.id || profile?.organizationId || '';
  const userId = profile?.id || '';

  useEffect(() => {
    if (!orgId) return;
    releaseService.getReleaseMetadata(orgId).then(setPolicy).catch(() => {});
  }, [orgId]);

  useEffect(() => {
    const api = window.electronAPI;
    if (api?.onUpdateStatus) {
      const handlePayload = (data: UpdateStatusPayload) => {
        if (!data) return;
        if (orgId && userId) {
          const d = data.diagnostics;
          void releaseService.reportDeviceUpdateStatus(orgId, userId, {
            deviceId: d?.deviceId || releaseService.getOrCreateWebDeviceId(),
            platform: 'Windows Desktop',
            installedVersion: d?.installedVersion || installed.version,
            availableVersion: data.version ?? d?.availableVersion ?? null,
            status: d?.uiStatus || data.status,
            downloadProgress: data.percent ?? d?.downloadProgress ?? 0,
            lastCheckedAt: d?.lastCheckTimestamp || new Date().toISOString(),
            errorCode: d?.errorCode ?? null,
            errorMessage: d?.errorMessage ?? data.message ?? null,
            networkStatus: d?.networkStatus || (navigator.onLine ? 'online' : 'offline'),
          });
        }

        if (data.status === 'not-available' || data.status === 'checking') {
          return;
        }
        setDismissed(false);
        setStartingDownload(false);
        setUpdateState(data);
      };

      const unsubscribe = api.onUpdateStatus(handlePayload);

      // Hydrate any update event emitted prior to renderer mount (e.g. startup check)
      api.getLatestUpdateStatus?.().then((cached) => {
        if (cached) handlePayload(cached);
      }).catch(() => {});

      const handleOnline = () => {
        void api.checkForUpdates?.();
      };
      window.addEventListener('online', handleOnline);

      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
        window.removeEventListener('online', handleOnline);
      };
    }

    // Web mode: check /version.json periodically & on reconnect
    const currentBuildId = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
    const checkWebVersion = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        const isUpdate = Boolean(data?.buildId && currentBuildId && data.buildId !== currentBuildId);
        if (orgId && userId) {
          void releaseService.reportDeviceUpdateStatus(orgId, userId, {
            deviceId: releaseService.getOrCreateWebDeviceId(),
            platform: 'Web Portal',
            installedVersion: installed.version,
            availableVersion: data?.version || installed.version,
            status: isUpdate ? 'Update available' : 'You are up to date',
            downloadProgress: 0,
            lastCheckedAt: new Date().toISOString(),
            errorCode: null,
            errorMessage: null,
            networkStatus: 'online',
          });
        }
        if (isUpdate) {
          setDismissed(false);
          setUpdateState({
            status: 'web-available',
            version: data.version,
          });
        }
      } catch {
        // Ignore offline/network errors silently
      }
    };

    const initialTimer = setTimeout(checkWebVersion, 10000);
    const interval = setInterval(checkWebVersion, 30 * 60 * 1000);
    window.addEventListener('online', checkWebVersion);
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener('online', checkWebVersion);
    };
  }, [orgId, userId, installed.version]);

  const isMandatory = Boolean(policy?.mandatory);
  const currentTargetVersion = updateState?.version || updateState?.diagnostics?.availableVersion || null;

  const isVisible = Boolean(
    updateState &&
      !dismissed &&
      !(
        !isMandatory &&
        laterVersion &&
        currentTargetVersion &&
        laterVersion === currentTargetVersion &&
        updateState.status === 'available'
      )
  );

  useEffect(() => {
    (window as any).__VIDEEP_UPDATE_BANNER_VISIBLE__ = isVisible;
  }, [isVisible]);

  if (!isVisible || !updateState) {
    return null;
  }

  const handleUpdateNow = async () => {
    setStartingDownload(true);
    const res = await window.electronAPI?.downloadUpdate?.();
    if (res?.error) {
      setStartingDownload(false);
      setUpdateState({
        status: 'error',
        message: res.error,
        diagnostics: res.diagnostics,
      });
    }
  };

  const handleLater = () => {
    if (isMandatory) return;
    if (currentTargetVersion) {
      setLaterVersion(currentTargetVersion);
    }
    setDismissed(true);
  };

  const handleRestartOrRefresh = async () => {
    const openDialog = document.querySelector('[role="dialog"], .fixed.inset-0.z-50');
    if (openDialog && !confirmUnsaved) {
      setConfirmUnsaved(true);
      return;
    }
    if (updateState.status === 'web-available') {
      window.location.reload();
    } else {
      const res = await window.electronAPI?.quitAndInstall?.();
      if (res?.error) {
        setUpdateState({
          status: 'error',
          message: res.error,
          diagnostics: res.diagnostics,
        });
      }
    }
  };

  const handleRetry = () => {
    setConfirmUnsaved(false);
    setUpdateState({ status: 'checking' });
    window.electronAPI?.checkForUpdates?.().catch(() => {
      setUpdateState({ status: 'error', message: 'Unable to reach update server.' });
    });
  };

  const sizeLabel = formatBytes(updateState.sizeBytes ?? updateState.diagnostics?.updateSizeBytes);
  const displayNotes = updateState.releaseNotes || policy?.releaseNotes;

  return (
    <div className="fixed bottom-4 right-4 z-[100] max-w-sm w-full bg-white border border-slate-200 rounded-xl shadow-2xl p-4 text-xs animate-in fade-in slide-in-from-bottom-4 duration-200 print:hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5 flex-1">
          {updateState.status === 'available' || updateState.status === 'downloading' ? (
            <Download className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
          ) : updateState.status === 'downloaded' || updateState.status === 'web-available' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
          )}

          <div className="space-y-1.5 flex-1">
            {updateState.status === 'available' && (
              <>
                <p className="font-bold text-slate-900 tracking-wide">NEW UPDATE AVAILABLE</p>
                <div className="text-slate-600 space-y-0.5">
                  <div>
                    Current: <span className="font-semibold">v{updateState.diagnostics?.installedVersion || installed.version}</span>
                    {' → '}
                    New: <span className="font-bold text-emerald-700">v{updateState.version || 'Latest'}</span>
                    {sizeLabel ? <span className="text-slate-400"> ({sizeLabel})</span> : null}
                  </div>
                  {displayNotes && <p className="text-slate-500">{displayNotes}</p>}
                  {isMandatory && (
                    <p className="text-amber-700 font-medium flex items-center gap-1 pt-0.5">
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0" />
                      <span>{policy?.mandatoryReason || 'Mandatory security/reliability update required.'}</span>
                    </p>
                  )}
                </div>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleUpdateNow}
                    disabled={startingDownload}
                    className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
                  >
                    <Download className="h-3.5 w-3.5 text-solar-400" />
                    <span>{startingDownload ? 'Starting...' : 'UPDATE NOW'}</span>
                  </button>
                  {!isMandatory && (
                    <button
                      onClick={handleLater}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                    >
                      LATER
                    </button>
                  )}
                </div>
              </>
            )}

            {updateState.status === 'downloading' && (
              <>
                <p className="font-bold text-slate-900">
                  Downloading update ({updateState.percent ?? 0}%)
                </p>
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, updateState.percent ?? 0))}%` }}
                  />
                </div>
                <p className="text-[11px] text-slate-500">Your data and settings remain untouched.</p>
              </>
            )}

            {(updateState.status === 'downloaded' || updateState.status === 'web-available') && (
              <>
                <p className="font-bold text-emerald-700">
                  {updateState.status === 'web-available'
                    ? `NEW WEB UPDATE AVAILABLE ${updateState.version ? `(v${updateState.version})` : ''}`
                    : `READY TO INSTALL (v${updateState.version || ''})`}
                </p>
                {displayNotes && <p className="text-slate-600 font-medium">{displayNotes}</p>}
                <p className="text-slate-500">
                  {confirmUnsaved
                    ? 'A form or dialog appears open. Save any unsaved work before restarting.'
                    : updateState.status === 'web-available'
                    ? 'Your session and Firebase data are preserved. Refresh to load the latest version.'
                    : 'Package verified. Restart safely to apply without uninstalling.'}
                </p>
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleRestartOrRefresh}
                    className="px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="h-3.5 w-3.5 text-solar-400" />
                    <span>
                      {confirmUnsaved
                        ? 'Confirm Restart'
                        : updateState.status === 'web-available'
                        ? 'Refresh Now'
                        : 'RESTART & INSTALL'}
                    </span>
                  </button>
                  {!isMandatory && (
                    <button
                      onClick={handleLater}
                      className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                    >
                      LATER
                    </button>
                  )}
                </div>
              </>
            )}

            {updateState.status === 'error' && (
              <>
                <p className="font-bold text-rose-700">
                  {updateState.diagnostics?.uiStatus || 'Retry required'}
                </p>
                <p className="text-slate-600 break-words">
                  {updateState.message || 'Could not check for or install updates.'}
                </p>
                {updateState.diagnostics && (
                  <div className="mt-1 p-2 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 space-y-0.5">
                    <div>
                      Installed: <span className="font-semibold">v{updateState.diagnostics.installedVersion || installed.version}</span>
                      {updateState.diagnostics.availableVersion ? ` → Target: v${updateState.diagnostics.availableVersion}` : ''}
                    </div>
                    <div>
                      System: {updateState.diagnostics.osVersion || 'win32'} ({updateState.diagnostics.architecture || 'x64'})
                    </div>
                    <div>
                      Network: <span className="font-semibold">{updateState.diagnostics.networkStatus || 'unknown'}</span>
                      {updateState.diagnostics.errorCode ? ` • Code: ${updateState.diagnostics.errorCode}` : ''}
                    </div>
                  </div>
                )}
                <div className="flex items-center gap-2 pt-1">
                  <button
                    onClick={handleRetry}
                    className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="h-3.5 w-3.5" />
                    <span>Retry</span>
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {!isMandatory && (
          <button
            onClick={handleLater}
            className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
            aria-label="Dismiss update notification"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    </div>
  );
};
