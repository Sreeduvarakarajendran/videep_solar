import React, { useState } from 'react';
import { 
  AlertTriangle, 
  Database, 
  RotateCcw, 
  Trash2, 
  LogOut,
  Check
} from 'lucide-react';
import { localTestStore } from '@/services/localTestStore';
import { TestStoreInspectorModal } from './TestStoreInspectorModal';

interface LocalTestModeBannerProps {
  onRefreshData?: () => void;
}

export const LocalTestModeBanner: React.FC<LocalTestModeBannerProps> = ({ onRefreshData }) => {
  const [isInspectorOpen, setIsInspectorOpen] = useState(false);
  const [actionNotice, setActionNotice] = useState<string | null>(null);

  const showNotification = (msg: string) => {
    setActionNotice(msg);
    setTimeout(() => setActionNotice(null), 3000);
  };

  const handleReloadSampleData = () => {
    localTestStore.resetToDefaultSyntheticData();
    showNotification('Deterministic sample dataset restored');
    if (onRefreshData) onRefreshData();
  };

  const handleClear = () => {
    if (window.confirm('Clear all local test data? This will reset all local collections to empty in test mode.')) {
      localTestStore.clearAllTestData();
      showNotification('Local test storage cleared');
      if (onRefreshData) onRefreshData();
    }
  };

  const handleExitTestMode = () => {
    if (window.confirm('Exit local test mode and return to live backend services?')) {
      localTestStore.setTestMode(false);
      window.location.reload();
    }
  };

  return (
    <>
      <div className="w-full bg-gradient-to-r from-amber-600 via-orange-600 to-amber-600 text-white px-4 py-2 flex flex-wrap items-center justify-between gap-3 text-xs shadow-md select-none z-30">
        {/* Left Side: Notice & Details */}
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-black/20 flex items-center justify-center shrink-0 border border-white/20">
            <AlertTriangle className="h-4 w-4 text-amber-200" />
          </div>
          <div className="flex flex-col">
            <div className="flex items-center gap-2">
              <span className="font-extrabold tracking-tight text-[12px] text-white uppercase drop-shadow-xs">
                LOCAL TEST MODE — FAKE DATA ONLY — NO BACKEND WRITES
              </span>
              <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-900/90 text-amber-300 border border-amber-400/30 tracking-wider">
                BACKEND ISOLATED
              </span>
            </div>
            <p className="text-[10px] text-amber-100/90 leading-tight">
              All creations, edits, status updates, and deletions are saved strictly in local test storage. Zero Firestore writes or external calls.
            </p>
          </div>
        </div>

        {/* Action Notice Toast */}
        {actionNotice && (
          <div className="px-2.5 py-1 rounded bg-black/40 border border-white/30 text-[11px] font-semibold text-white animate-in fade-in flex items-center gap-1">
            <Check className="h-3 w-3 text-emerald-300" />
            <span>{actionNotice}</span>
          </div>
        )}

        {/* Right Side: Action Controls */}
        <div className="flex items-center gap-2">
          {/* Inspect Store */}
          <button
            onClick={() => setIsInspectorOpen(true)}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/25 hover:bg-black/35 text-white border border-white/25 text-[11px] font-semibold transition-all cursor-pointer shadow-xs"
            title="Inspect contents of isolated local test store"
          >
            <Database className="h-3.5 w-3.5 text-amber-200" />
            <span>Inspect Store</span>
          </button>

          {/* Reload Sample Data */}
          <button
            onClick={handleReloadSampleData}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-white hover:bg-amber-50 text-slate-900 text-[11px] font-bold transition-all cursor-pointer shadow-xs"
            title="Restore deterministic sample dataset"
          >
            <RotateCcw className="h-3.5 w-3.5 text-amber-600" />
            <span>Reload Sample Data</span>
          </button>

          {/* Clear */}
          <button
            onClick={handleClear}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/25 hover:bg-black/35 text-white border border-white/25 text-[11px] font-semibold transition-all cursor-pointer shadow-xs"
            title="Clear all local test data"
          >
            <Trash2 className="h-3.5 w-3.5 text-rose-200" />
            <span>Clear</span>
          </button>

          {/* Exit Test Mode */}
          <button
            onClick={handleExitTestMode}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-black/30 hover:bg-black/45 text-white border border-white/25 text-[11px] font-semibold transition-all cursor-pointer shadow-xs"
            title="Switch from local test mode to live backend"
          >
            <LogOut className="h-3.5 w-3.5 text-amber-200" />
            <span>Exit Test Mode</span>
          </button>
        </div>
      </div>

      {/* Inspector Modal */}
      <TestStoreInspectorModal
        isOpen={isInspectorOpen}
        onClose={() => setIsInspectorOpen(false)}
        onDataChanged={onRefreshData}
      />
    </>
  );
};
