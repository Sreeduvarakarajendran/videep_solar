import React, { useEffect, useState } from 'react';
import { Settings, Building2, Sliders, RefreshCw, CheckCircle2, Monitor, Globe, Smartphone } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { authService } from '@/services/authService';
import { releaseService, PlatformReleaseMetadata, DeviceUpdateAggregateSummary } from '@/services/releaseService';
import { Organization } from '@/types';

export const SettingsPage: React.FC = () => {
  const { profile, organization: storeOrg, hasPermission } = useAuthStore();
  const orgId = storeOrg?.id || profile?.organizationId || 'org_videep_local_test';
  const [org, setOrg] = useState<Organization | null>(storeOrg);
  const [releaseMeta, setReleaseMeta] = useState<PlatformReleaseMetadata | null>(null);
  const [deviceSummary, setDeviceSummary] = useState<DeviceUpdateAggregateSummary | null>(null);
  const [liveDiag, setLiveDiag] = useState<any>(null);
  const [checkingUpdate, setCheckingUpdate] = useState(false);
  const [updateCheckMsg, setUpdateCheckMsg] = useState<string | null>(null);
  const installed = releaseService.getInstalledVersionInfo();
  const canManageSettings = hasPermission('SETTINGS_MANAGE');

  useEffect(() => {
    const load = async () => {
      try {
        const [data, rel] = await Promise.all([
          authService.getOrganization(orgId),
          releaseService.getReleaseMetadata(orgId),
        ]);
        if (data) setOrg(data);
        setReleaseMeta(rel);
        if (canManageSettings) {
          const summary = await releaseService.getOrgDeviceUpdateSummary(
            orgId,
            rel.windowsVersion,
            rel.webVersion
          );
          setDeviceSummary(summary);
        }
        if (window.electronAPI?.getUpdateDiagnostics) {
          const diag = await window.electronAPI.getUpdateDiagnostics();
          setLiveDiag(diag);
        }
      } catch (err) {
        console.error('Failed to load organization settings:', err);
      }
    };
    load();
  }, [orgId, canManageSettings]);

  const handleManualUpdateCheck = async () => {
    setCheckingUpdate(true);
    setUpdateCheckMsg(null);
    try {
      if (window.electronAPI?.checkForUpdates) {
        const res = await window.electronAPI.checkForUpdates();
        if (window.electronAPI?.getUpdateDiagnostics) {
          const diag = await window.electronAPI.getUpdateDiagnostics();
          setLiveDiag(diag);
        } else if (res?.diagnostics) {
          setLiveDiag(res.diagnostics);
        }
        if (res?.error) {
          setUpdateCheckMsg(`Update check error: ${res.error}`);
        } else if (res?.updateInfo?.version && res.updateInfo.version !== installed.version) {
          setUpdateCheckMsg(`Update v${res.updateInfo.version} detected! Notification banner is ready.`);
        } else {
          setUpdateCheckMsg(`You are on the latest desktop version (v${installed.version}).`);
        }
      } else {
        const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
        if (res.ok) {
          const data = await res.json();
          if (data?.buildId && data.buildId !== installed.buildId) {
            setUpdateCheckMsg(`New web version v${data.version} is live. Refresh your browser to update.`);
          } else {
            setUpdateCheckMsg(`Web application is up to date (v${installed.version}).`);
          }
        } else {
          setUpdateCheckMsg(`Running Web v${installed.version}.`);
        }
      }
    } catch {
      setUpdateCheckMsg('Unable to check for updates right now. Please check your internet connection.');
    } finally {
      setCheckingUpdate(false);
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Header */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-amber-50 border border-amber-200/80 flex items-center justify-center text-amber-600 shadow-2xs">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              System & Organization Settings
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Company GSTIN profile, fiscal year configurations, user roles & permissions, and solar billing parameters.
            </p>
          </div>
        </div>
      </div>

      {/* 3. Two-Column Card Layout */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Left Card: Company Identity & GST Profile */}
        <div className="p-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Building2 className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Company Identity & GST Profile</h2>
          </div>

          <div className="space-y-3.5 text-xs">
            <div>
              <span className="text-slate-500 block text-xs font-medium">Organization Legal Name</span>
              <span className="font-bold text-slate-900 text-sm mt-1 block">
                {org?.legalName || 'Videep Solar Systems Pvt Ltd'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">GSTIN Number</span>
              <span className="font-mono text-amber-500 font-bold text-sm mt-1 block tracking-wide">
                {org?.gstin || '24AAACV1234F1Z8'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">PAN Number</span>
              <span className="font-mono text-slate-900 font-bold text-sm mt-1 block tracking-wide">
                {org?.pan || 'AAACV1234F'}
              </span>
            </div>

            <div>
              <span className="text-slate-500 block text-xs font-medium">Registered Address</span>
              <span className="text-slate-700 font-medium text-xs mt-1 block leading-relaxed">
                {org?.address 
                  ? `${org.address.street}, ${org.address.city}, ${org.address.state} - ${org.address.pincode}, ${org.address.country}`
                  : 'Videep Solar House, Ring Road, Surat, Gujarat - 395002, India'}
              </span>
            </div>
          </div>
        </div>

        {/* Right Card: Solar Taxation & Business Rules */}
        <div className="p-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
          <div className="flex items-center gap-2 mb-4 pb-3 border-b border-slate-100">
            <Sliders className="h-4 w-4 text-amber-500" />
            <h2 className="text-sm font-bold text-slate-900">Solar Taxation & Business Rules</h2>
          </div>

          <div className="space-y-3 text-xs">
            {/* Rule 1: Solar Composite EPC Tax Split */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Solar Composite EPC Tax Split</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">70% Goods (12%) / 30% Services (18%)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ENABLED
              </span>
            </div>

            {/* Rule 2: Financial Year */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Financial Year</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">April 1 to March 31 (FY 2024-2025)</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                ACTIVE
              </span>
            </div>

            {/* Rule 3: Gapless Legal Counter Lock */}
            <div className="flex items-center justify-between p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80">
              <div>
                <span className="font-bold text-slate-900 block text-xs">Gapless Legal Counter Lock</span>
                <span className="text-[11px] text-slate-500 mt-0.5 block">Atomic sequential number generator</span>
              </div>
              <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                ACTIVE
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* 4. Centralized Software Updates & Cross-Platform Version Status */}
      <div className="p-5 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-100">
          <div className="flex items-center gap-2">
            <CheckCircle2 className="h-4 w-4 text-emerald-600" />
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Software Updates & Cross-Platform Version Status
              </h2>
              <p className="text-[11px] text-slate-500">
                Installed on this device: <strong>{installed.platform} v{installed.version}</strong>
              </p>
            </div>
          </div>

          <button
            onClick={handleManualUpdateCheck}
            disabled={checkingUpdate}
            className="px-3.5 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold flex items-center gap-2 disabled:opacity-50 cursor-pointer self-start sm:self-auto"
          >
            <RefreshCw className={`h-3.5 w-3.5 text-solar-400 ${checkingUpdate ? 'animate-spin' : ''}`} />
            <span>{checkingUpdate ? 'Checking...' : 'CHECK FOR UPDATES NOW'}</span>
          </button>
        </div>

        {updateCheckMsg && (
          <div className="mb-4 p-3 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium">
            {updateCheckMsg}
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Globe className="h-4 w-4 text-sky-600" />
              <div>
                <span className="font-bold text-slate-900 block">Web Portal</span>
                <span className="text-[11px] text-slate-500">Firebase Hosting Auto-Refresh</span>
              </div>
            </div>
            <span className="font-mono font-bold text-slate-800 bg-white px-2 py-1 rounded border border-slate-200">
              v{releaseMeta?.webVersion || '1.0.0'}
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Monitor className="h-4 w-4 text-amber-600" />
              <div>
                <span className="font-bold text-slate-900 block">Windows Desktop</span>
                <span className="text-[11px] text-slate-500">GitHub Releases Auto-Updater</span>
              </div>
            </div>
            <span className="font-mono font-bold text-slate-800 bg-white px-2 py-1 rounded border border-slate-200">
              v{releaseMeta?.windowsVersion || '1.0.0'}
            </span>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Smartphone className="h-4 w-4 text-emerald-600" />
              <div>
                <span className="font-bold text-slate-900 block">Android Mobile</span>
                <span className="text-[11px] text-slate-500">Expo EAS OTA (Build {releaseMeta?.androidVersionCode || 4})</span>
              </div>
            </div>
            <span className="font-mono font-bold text-slate-800 bg-white px-2 py-1 rounded border border-slate-200">
              v{releaseMeta?.androidVersion || '1.0.0'}
            </span>
          </div>
        </div>

        {releaseMeta?.releaseNotes && (
          <p className="mt-3 text-[11px] text-slate-500">
            <strong>Latest Release Notes:</strong> {releaseMeta.releaseNotes}
          </p>
        )}

        <div className="mt-4 pt-4 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-800 mb-2">
            Auto-Update Diagnostics (This Device)
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2 text-[11px] bg-slate-50/80 border border-slate-200/80 rounded-lg p-3">
            <div><span className="text-slate-500">Installed Version:</span> <strong className="text-slate-800">v{liveDiag?.installedVersion || installed.version}</strong></div>
            <div><span className="text-slate-500">Target Version:</span> <strong className="text-slate-800">{liveDiag?.availableVersion ? `v${liveDiag.availableVersion}` : `v${releaseMeta?.windowsVersion || '—'}`}</strong></div>
            <div><span className="text-slate-500">Check Result:</span> <strong className="text-slate-800">{liveDiag?.lastCheckResult || (window.electronAPI ? 'idle' : 'web-polling')}</strong></div>
            <div><span className="text-slate-500">Last Check:</span> <strong className="text-slate-800">{liveDiag?.lastCheckTimestamp || 'Not yet run'}</strong></div>
            <div><span className="text-slate-500">Update Event Emitted:</span> <strong className="text-slate-800">{String(Boolean(liveDiag?.updateAvailableEmitted))}</strong></div>
            <div><span className="text-slate-500">Download Status:</span> <strong className="text-slate-800">{liveDiag?.downloadStatus || 'idle'}</strong></div>
            <div><span className="text-slate-500">Network Status:</span> <strong className="text-slate-800">{liveDiag?.networkStatus || (navigator.onLine ? 'online' : 'offline')}</strong></div>
            <div><span className="text-slate-500">IPC Event Status:</span> <strong className="text-slate-800">{liveDiag?.ipcEventStatus || (window.electronAPI ? 'not-sent' : 'n/a (web)')}</strong></div>
            <div><span className="text-slate-500">Notification Visible:</span> <strong className="text-slate-800">{String(Boolean((window as any).__VIDEEP_UPDATE_BANNER_VISIBLE__))}</strong></div>
            <div className="sm:col-span-2 lg:col-span-3 break-all"><span className="text-slate-500">Update Provider URL:</span> <span className="font-mono text-slate-700">{liveDiag?.updateProviderUrl || 'https://github.com/Sreeduvarakarajendran/videep_solar/releases/latest/download/latest.yml'}</span></div>
            {liveDiag?.errorMessage && (
              <div className="sm:col-span-2 lg:col-span-3 text-rose-700 font-medium">
                Error ({liveDiag?.errorCode || 'ERR'}): {liveDiag.errorMessage}
              </div>
            )}
          </div>
        </div>

        {canManageSettings && deviceSummary && (
          <div className="mt-4 pt-4 border-t border-slate-100">
            <h3 className="text-xs font-bold text-slate-800 mb-2.5">
              Organization Device Update Visibility ({deviceSummary.totalDevices} reported devices)
            </h3>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 text-xs">
              <div className="p-2.5 rounded-lg bg-emerald-50/70 border border-emerald-200/70">
                <span className="text-[10px] text-emerald-700 font-semibold block">On Latest</span>
                <span className="text-base font-bold text-emerald-900">{deviceSummary.onLatestVersion}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-amber-50/70 border border-amber-200/70">
                <span className="text-[10px] text-amber-700 font-semibold block">Update Available</span>
                <span className="text-base font-bold text-amber-900">{deviceSummary.updateAvailable}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-sky-50/70 border border-sky-200/70">
                <span className="text-[10px] text-sky-700 font-semibold block">Downloading</span>
                <span className="text-base font-bold text-sky-900">{deviceSummary.downloading}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200/70">
                <span className="text-[10px] text-indigo-700 font-semibold block">Updated / Ready</span>
                <span className="text-base font-bold text-indigo-900">{deviceSummary.updatedSuccessfully}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-rose-50/70 border border-rose-200/70">
                <span className="text-[10px] text-rose-700 font-semibold block">Update Failures</span>
                <span className="text-base font-bold text-rose-900">{deviceSummary.updateFailures}</span>
              </div>
              <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200">
                <span className="text-[10px] text-slate-600 font-semibold block">Stale (&gt;24h)</span>
                <span className="text-base font-bold text-slate-800">{deviceSummary.notReportingRecently}</span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
