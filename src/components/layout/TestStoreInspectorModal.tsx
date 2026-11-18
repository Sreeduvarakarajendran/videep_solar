import React, { useState } from 'react';
import { 
  X, 
  Database, 
  Copy, 
  Check, 
  Download, 
  RefreshCw,
  ShieldAlert
} from 'lucide-react';
import { localTestStore } from '@/services/localTestStore';

interface TestStoreInspectorModalProps {
  isOpen: boolean;
  onClose: () => void;
  onDataChanged?: () => void;
}

export const TestStoreInspectorModal: React.FC<TestStoreInspectorModalProps> = ({
  isOpen,
  onClose,
  onDataChanged,
}) => {
  const [activeTab, setActiveTab] = useState<'summary' | 'json'>('summary');
  const [copied, setCopied] = useState(false);

  if (!isOpen) return null;

  const db = localTestStore.getDatabase();
  const stats = localTestStore.getSummaryStats();

  const handleCopyJson = () => {
    navigator.clipboard.writeText(JSON.stringify(db, null, 2));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleExportJson = () => {
    const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(db, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute('href', dataStr);
    downloadAnchor.setAttribute('download', `videep_local_test_store_${Date.now()}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleReload = () => {
    localTestStore.resetToDefaultSyntheticData();
    if (onDataChanged) onDataChanged();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/70 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col overflow-hidden text-slate-800">
        {/* Header */}
        <div className="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="p-1.5 rounded-lg bg-amber-500/10 text-amber-600 border border-amber-500/20">
              <Database className="h-4 w-4" />
            </div>
            <div>
              <h2 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                Local Test Storage Inspector
                <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Backend Isolated
                </span>
              </h2>
              <p className="text-[11px] text-slate-500">
                Key: <code className="font-mono text-slate-700 bg-slate-100 px-1 rounded">videep_local_mock_data_v1</code> • Zero Firestore writes
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleCopyJson}
              className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 border border-slate-300 transition-colors cursor-pointer"
              title="Copy store JSON to clipboard"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy JSON'}</span>
            </button>
            <button
              onClick={handleExportJson}
              className="px-2.5 py-1 text-xs font-semibold rounded bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center gap-1 border border-slate-300 transition-colors cursor-pointer"
              title="Download store JSON"
            >
              <Download className="h-3.5 w-3.5" />
              <span>Export</span>
            </button>
            <button
              onClick={onClose}
              className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="px-5 border-b border-slate-200 flex items-center gap-4 text-xs font-semibold bg-slate-50/50">
          <button
            onClick={() => setActiveTab('summary')}
            className={`py-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'summary'
                ? 'border-amber-500 text-amber-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Collections Summary
          </button>
          <button
            onClick={() => setActiveTab('json')}
            className={`py-2 border-b-2 transition-all cursor-pointer ${
              activeTab === 'json'
                ? 'border-amber-500 text-amber-700 font-bold'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            Raw JSON Inspector
          </button>
        </div>

        {/* Content Body */}
        <div className="p-5 overflow-y-auto flex-1 text-xs">
          {activeTab === 'summary' && (
            <div className="space-y-4">
              <div className="p-3 bg-amber-50 rounded-lg border border-amber-200/80 text-amber-900 text-xs flex items-start gap-2.5">
                <ShieldAlert className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Strict Client-Side Sandboxing Active</p>
                  <p className="text-[11px] text-amber-800 mt-0.5">
                    Modifications to leads, quotations, stock, and invoices in Local Test Mode are executed purely in localStorage. Reloading sample data will restore the default deterministic scenario.
                  </p>
                </div>
              </div>

              {/* Collections Grid */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Leads & Inquiries</span>
                  <span className="text-xl font-bold text-slate-900">{stats.leads}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">CRM Pipeline</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Follow-up Tasks</span>
                  <span className="text-xl font-bold text-slate-900">{stats.followUps}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Scheduled calls</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Quotations</span>
                  <span className="text-xl font-bold text-slate-900">{stats.quotations}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">5-Page Proposals</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Sales Orders</span>
                  <span className="text-xl font-bold text-slate-900">{stats.orders}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Confirmed & Booked</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Catalog SKUs</span>
                  <span className="text-xl font-bold text-slate-900">{stats.products}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Panels & Inverters</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Tax Invoices</span>
                  <span className="text-xl font-bold text-slate-900">{stats.invoices}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Billing register</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Notifications</span>
                  <span className="text-xl font-bold text-slate-900">{stats.notifications}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Alerts & Dispatches</span>
                </div>
                <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
                  <span className="text-[11px] text-slate-500 font-medium block">Audit Trail</span>
                  <span className="text-xl font-bold text-slate-900">{db?.auditLogs?.length || 0}</span>
                  <span className="text-[10px] text-slate-400 block mt-0.5">Activity records</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="text-xs text-slate-500">
                  Storage usage: ~{(JSON.stringify(db).length / 1024).toFixed(1)} KB
                </span>
                <button
                  onClick={handleReload}
                  className="px-3 py-1.5 rounded-lg bg-amber-500 hover:bg-amber-600 text-white font-semibold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  <span>Reload Default Scenario</span>
                </button>
              </div>
            </div>
          )}

          {activeTab === 'json' && (
            <div className="relative">
              <pre className="p-4 rounded-lg bg-slate-900 text-slate-100 font-mono text-[11px] leading-relaxed max-h-[500px] overflow-auto select-text">
                {JSON.stringify(db, null, 2)}
              </pre>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
