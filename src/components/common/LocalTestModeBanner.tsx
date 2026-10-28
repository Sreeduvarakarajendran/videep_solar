import React, { useState } from 'react';
import { 
  ShieldAlert, 
  RotateCcw, 
  Database, 
  X, 
  CheckCircle2, 
  Eye, 
  Trash2 
} from 'lucide-react';
import { localTestStore } from '@/services/localTestStore';
import { toast } from '@/stores/useToastStore';

interface LocalTestModeBannerProps {
  onDataChanged?: () => void;
}

export const LocalTestModeBanner: React.FC<LocalTestModeBannerProps> = ({ onDataChanged }) => {
  const [isTestMode, setIsTestMode] = useState<boolean>(localTestStore.isTestModeActive());
  const [isInspectorOpen, setIsInspectorOpen] = useState<boolean>(false);
  const [stats, setStats] = useState(localTestStore.getSummaryStats());

  const handleResetData = () => {
    localTestStore.resetToDefaultSyntheticData();
    setStats(localTestStore.getSummaryStats());
    toast.success('Local synthetic solar dataset reloaded (12 Leads, 4 Quotes, 8 Products, 4 Invoices). Zero backend calls made.', 'Test Mode Reset');
    if (onDataChanged) onDataChanged();
    window.location.reload();
  };

  const handleClearData = () => {
    localTestStore.clearAllTestData();
    setStats(localTestStore.getSummaryStats());
    toast.warning('Local test store cleared. No production data was affected.', 'Test Store Cleared');
    if (onDataChanged) onDataChanged();
    window.location.reload();
  };

  const handleToggleTestMode = () => {
    const nextState = !isTestMode;
    localTestStore.setTestMode(nextState);
    setIsTestMode(nextState);
    if (nextState) {
      toast.success('Local Test Mode Enabled. All backend writes are now blocked and isolated to local mock storage.', 'Test Mode Active');
    } else {
      toast.info('Local Test Mode Disabled. Reverting to live backend connectivity.', 'Live Mode');
    }
    window.location.reload();
  };

  if (!isTestMode) {
    return (
      <div className="bg-slate-900 text-white px-4 py-1.5 flex items-center justify-between text-xs select-none">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-slate-400" />
          <span className="font-semibold text-slate-300">Live Backend Connected</span>
        </div>
        <button
          onClick={handleToggleTestMode}
          className="px-2.5 py-0.5 rounded bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-[11px] cursor-pointer transition-colors"
        >
          Enable Local Test Mode
        </button>
      </div>
    );
  }

  return (
    <>
      {/* High-Visibility Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-slate-950 px-4 py-2 flex flex-col md:flex-row items-center justify-between gap-2 shadow-md border-b-2 border-amber-600 select-none z-40 sticky top-0">
        <div className="flex items-center gap-3">
          <div className="p-1 rounded-lg bg-black/15 flex items-center justify-center shrink-0">
            <ShieldAlert className="h-5 w-5 text-slate-950 animate-pulse" />
          </div>
          <div>
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-black text-xs sm:text-sm tracking-wider uppercase">
                LOCAL TEST MODE — FAKE DATA ONLY — NO BACKEND WRITES
              </span>
              <span className="px-2 py-0.2 rounded-full bg-black/20 text-slate-950 text-[10px] font-extrabold uppercase">
                Backend Isolated
              </span>
            </div>
            <p className="text-[11px] font-medium text-slate-900/90 hidden sm:block">
              All creations, edits, status updates, and deletions are saved strictly in local test storage. Zero Firestore writes or external calls.
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2 shrink-0 flex-wrap">
          <button
            onClick={() => {
              setStats(localTestStore.getSummaryStats());
              setIsInspectorOpen(true);
            }}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-black/15 hover:bg-black/25 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
            title="Inspect current local mock records"
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Inspect Store</span>
          </button>

          <button
            onClick={handleResetData}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/90 hover:bg-white text-slate-950 font-bold text-xs shadow-xs transition-colors cursor-pointer"
            title="Reload full 12-lead synthetic dataset"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reload Sample Data</span>
          </button>

          <button
            onClick={handleClearData}
            className="flex items-center gap-1.5 px-2 py-1 rounded-lg bg-black/20 hover:bg-black/30 text-slate-950 font-semibold text-xs transition-colors cursor-pointer"
            title="Wipe local mock data"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>Clear</span>
          </button>

          <button
            onClick={handleToggleTestMode}
            className="px-2 py-1 rounded-lg bg-black/30 hover:bg-black/40 text-white font-bold text-[11px] transition-colors cursor-pointer"
            title="Switch to Live Backend Mode"
          >
            Exit Test Mode
          </button>
        </div>
      </div>

      {/* Local Test Data Inspector Modal */}
      {isInspectorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs select-none">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 bg-amber-50 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Database className="h-5 w-5 text-amber-600" />
                <h3 className="text-sm font-bold text-slate-900">
                  Local Mock Repository Inspector
                </h3>
              </div>
              <button
                onClick={() => setIsInspectorOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-amber-100/50 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-amber-50/60 border border-amber-200 text-xs text-amber-950 flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <strong className="block font-bold">Safe Local Test Environment Active</strong>
                  <span>Every button, form, workflow status transition, and calculation in the application operates on this isolated local dataset. No data is sent over the network or saved to Firebase.</span>
                </div>
              </div>

              {/* Statistics Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Synthetic Leads</span>
                  <span className="text-xl font-black text-slate-900 mt-1 block">{stats.leads}</span>
                  <span className="text-[9px] text-slate-400">12 Initial Leads</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Follow-ups</span>
                  <span className="text-xl font-black text-blue-600 mt-1 block">{stats.followUps}</span>
                  <span className="text-[9px] text-slate-400">Overdue & Due Today</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Quotations</span>
                  <span className="text-xl font-black text-amber-600 mt-1 block">{stats.quotations}</span>
                  <span className="text-[9px] text-slate-400">Draft, Review, Approved</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Inventory SKUs</span>
                  <span className="text-xl font-black text-emerald-600 mt-1 block">{stats.products}</span>
                  <span className="text-[9px] text-slate-400">Available & Shortage</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Sales Orders</span>
                  <span className="text-xl font-black text-purple-600 mt-1 block">{stats.orders}</span>
                  <span className="text-[9px] text-slate-400">Confirmed & Reserved</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">Tax Invoices</span>
                  <span className="text-xl font-black text-rose-600 mt-1 block">{stats.invoices}</span>
                  <span className="text-[9px] text-slate-400">Paid, Partial, Overdue</span>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center col-span-2">
                  <span className="text-[10px] uppercase font-bold text-slate-500 block">In-App Notifications</span>
                  <span className="text-xl font-black text-indigo-600 mt-1 block">{stats.notifications}</span>
                  <span className="text-[9px] text-slate-400">Admin Approvals & Reminders</span>
                </div>
              </div>

              {/* Sample Data Details */}
              <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                <span className="font-bold text-slate-900 block text-[11px] uppercase tracking-wider">
                  Test Dataset Key Scenarios
                </span>
                <ul className="list-disc list-inside space-y-1 text-slate-600 text-[11px]">
                  <li><strong>Lead #1 (Sundaram Textiles)</strong>: Complete Sales Order Form and Technical Survey attached. 25kW Quotation pending Admin approval.</li>
                  <li><strong>Lead #2 (Murugan Rice Mill)</strong>: Partially completed draft Order Form. Technical Survey in progress.</li>
                  <li><strong>Lead #3 (Anbu Illam)</strong>: Residential 3kW lead with draft quotation and PM Surya Ghar subsidy applied.</li>
                  <li><strong>Lead #4 (Kovai Cold Storage)</strong>: 40kW commercial negotiation with changes requested by Admin. Overdue follow-up.</li>
                  <li><strong>Inventory</strong>: Waaree 550W panels healthy stock (120 units); Solis 5kW Inverter out of stock (0 units); Adani 440W bifacial low stock (8 units).</li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 border-t border-slate-200 bg-slate-50 flex items-center justify-between">
              <span className="text-[11px] text-slate-500 font-mono">
                Storage: localStorage['videep_local_mock_data_v1']
              </span>
              <div className="flex items-center gap-2">
                <button
                  onClick={handleResetData}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold text-xs transition-colors cursor-pointer"
                >
                  Reload Default Dataset
                </button>
                <button
                  onClick={() => setIsInspectorOpen(false)}
                  className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 font-semibold text-xs transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
