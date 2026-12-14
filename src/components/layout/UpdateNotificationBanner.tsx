import React, { useEffect, useState } from 'react';
import { Download, RefreshCw, AlertCircle, CheckCircle2, X, RotateCw } from 'lucide-react';

interface UpdateDiagnostics {
  installedVersion?: string;
  availableVersion?: string | null;
  osVersion?: string;
  architecture?: string;
  lastCheckTimestamp?: string | null;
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
  percent?: number;
  message?: string;
  releaseNotes?: string;
  diagnostics?: UpdateDiagnostics;
}

export const UpdateNotificationBanner: React.FC = () => {
  const [updateState, setUpdateState] = useState<UpdateStatusPayload | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [confirmUnsaved, setConfirmUnsaved] = useState(false);

  useEffect(() => {
    const api = window.electronAPI;
    if (api?.onUpdateStatus) {
      const unsubscribe = api.onUpdateStatus((data: UpdateStatusPayload) => {
        if (data.status === 'not-available' || data.status === 'checking') {
          return;
        }
        setDismissed(false);
        setUpdateState(data);
      });

      return () => {
        if (typeof unsubscribe === 'function') unsubscribe();
      };
    }

    // Web mode: check /version.json periodically so open browser tabs detect new Firebase Hosting deployments
    const currentBuildId = typeof __APP_BUILD_ID__ !== 'undefined' ? __APP_BUILD_ID__ : '';
    const checkWebVersion = async () => {
      try {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (!res.ok) return;
        const data = await res.json();
        if (data?.buildId && currentBuildId && data.buildId !== currentBuildId) {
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
    return () => {
      clearTimeout(initialTimer);
      clearInterval(interval);
    };
  }, []);

  if (!updateState || dismissed) {
    return null;
  }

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

  return (
    <div className="fixed bottom-4 right-4 z-[100] max-w-sm w-full bg-white border border-slate-200 rounded-xl shadow-2xl p-4 text-xs animate-in fade-in slide-in-from-bottom-4 duration-200 print:hidden">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-start gap-2.5">
          {updateState.status === 'available' || updateState.status === 'downloading' ? (
            <Download className="h-4 w-4 text-amber-500 shrink-0 mt-0.5 animate-bounce" />
          ) : updateState.status === 'downloaded' || updateState.status === 'web-available' ? (
            <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
          )}

          <div className="space-y-1">
            {updateState.status === 'available' && (
              <>
                <p className="font-bold text-slate-900">
                  Update v{updateState.version || 'New'} Available
                </p>
                <p className="text-slate-500">
                  {updateState.releaseNotes || 'Downloading update in the background...'}
                </p>
              </>
            )}

            {updateState.status === 'downloading' && (
              <>
                <p className="font-bold text-slate-900">
                  Downloading Update ({updateState.percent ?? 0}%)
                </p>
                <div className="w-56 h-1.5 bg-slate-100 rounded-full overflow-hidden mt-1">
                  <div
                    className="h-full bg-amber-500 transition-all duration-300"
                    style={{ width: `${Math.min(100, Math.max(0, updateState.percent ?? 0))}%` }}
                  />
                </div>
              </>
            )}

            {(updateState.status === 'downloaded' || updateState.status === 'web-available') && (
              <>
                <p className="font-bold text-slate-900">
                  {updateState.status === 'web-available'
                    ? `New Web Version ${updateState.version ? `v${updateState.version} ` : ''}Available`
                    : `Update v${updateState.version || ''} Ready to Install`}
                </p>
                {updateState.releaseNotes && (
                  <p className="text-slate-600 font-medium">{updateState.releaseNotes}</p>
                )}
                <p className="text-slate-500">
                  {confirmUnsaved
                    ? 'A form or dialog appears open. Save any unsaved work before restarting.'
                    : updateState.status === 'web-available'
                    ? 'Your session and Firebase data are preserved. Refresh to load the latest version.'
                    : 'Your local settings and data are preserved. Restart to apply.'}
                </p>
                <div className="flex items-center gap-2 pt-1.5">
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
                        : 'Restart & Install'}
                    </span>
                  </button>
                  <button
                    onClick={() => setDismissed(true)}
                    className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 font-medium cursor-pointer"
                  >
                    Later
                  </button>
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
                      Installed: <span className="font-semibold">v{updateState.diagnostics.installedVersion || '—'}</span>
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
                <div className="flex items-center gap-2 pt-1.5">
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

        <button
          onClick={() => setDismissed(true)}
          className="p-1 text-slate-400 hover:text-slate-600 rounded cursor-pointer"
          aria-label="Dismiss update notification"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
};
