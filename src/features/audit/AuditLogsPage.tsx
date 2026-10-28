import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Filter, 
  RefreshCw, 
  Download, 
  FileSpreadsheet, 
  Eye, 
  X, 
  Lock,
  Database,
  Layers
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { auditService } from '@/services/auditService';
import type { AuditLog, AuditLogFilter, AuditModule } from '@/types/audit.types';
import { exportToCSV, exportToExcel } from '@/lib/exportUtils';

export const AuditLogsPage: React.FC = () => {
  const { organization } = useAuthStore();
  const orgId = organization?.id || 'org_videep_solar';

  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);

  // Filters
  const [moduleFilter, setModuleFilter] = useState<AuditModule | 'ALL'>('ALL');
  const [actionFilter, setActionFilter] = useState('ALL');
  const [searchTerm, setSearchTerm] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const filter: AuditLogFilter = {
        module: moduleFilter !== 'ALL' ? moduleFilter : undefined,
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        search: searchTerm || undefined,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        limit: 100,
      };
      const fetched = await auditService.getAuditLogs(orgId, filter);
      setLogs(fetched);
    } catch (err) {
      console.error('Failed to fetch audit logs:', err);
    } finally {
      setLoading(false);
    }
  }, [orgId, moduleFilter, actionFilter, searchTerm, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const resetFilters = () => {
    setModuleFilter('ALL');
    setActionFilter('ALL');
    setSearchTerm('');
    setStartDate('');
    setEndDate('');
  };

  const handleExportCSV = () => {
    if (logs.length === 0) return;
    const headers = ['Timestamp', 'User', 'Role', 'Module', 'Action', 'Record ID', 'Record #', 'Details'];
    const rows = logs.map(l => [
      l.timestamp,
      l.userName,
      l.userRole || '-',
      l.module,
      l.action,
      l.recordId,
      l.recordNumber || '-',
      l.details || '-'
    ]);
    exportToCSV(`audit_trail_${new Date().toISOString().slice(0, 10)}`, headers, rows);
  };

  const handleExportExcel = () => {
    if (logs.length === 0) return;
    const headers = ['Timestamp', 'User', 'Role', 'Module', 'Action', 'Record ID', 'Record #', 'Details'];
    const rows = logs.map(l => [
      l.timestamp,
      l.userName,
      l.userRole || '-',
      l.module,
      l.action,
      l.recordId,
      l.recordNumber || '-',
      l.details || '-'
    ]);
    exportToExcel(`audit_trail_${new Date().toISOString().slice(0, 10)}`, 'Audit Trail', headers, rows);
  };

  const getModuleBadgeColor = (module: string) => {
    switch (module) {
      case 'CRM':
        return 'bg-blue-50 text-blue-700 border-blue-200';
      case 'SALES':
        return 'bg-amber-50 text-amber-700 border-amber-200';
      case 'INVENTORY':
        return 'bg-emerald-50 text-emerald-700 border-emerald-200';
      case 'DISPATCH':
        return 'bg-purple-50 text-purple-700 border-purple-200';
      case 'BILLING':
        return 'bg-rose-50 text-rose-700 border-rose-200';
      case 'USERS':
      case 'SETTINGS':
        return 'bg-slate-100 text-slate-700 border-slate-300';
      default:
        return 'bg-slate-100 text-slate-600 border-slate-200';
    }
  };

  return (
    <div className="space-y-6 select-none pb-12">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <div className="p-2 rounded-xl bg-solar-500/10 border border-solar-500/20 text-solar-500">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-navy-900">
                Immutable Audit Trail & Compliance Log
              </h1>
              <p className="text-xs text-slate-500">
                Tamper-proof ledger of all CRM assignments, stock reservations, dispatch approvals, invoices, and permission changes
              </p>
            </div>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handleExportCSV}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            title="Export CSV"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>CSV</span>
          </button>

          <button
            onClick={handleExportExcel}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 hover:bg-emerald-100/60 text-emerald-800 text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
            title="Export Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>

          <button
            onClick={fetchLogs}
            disabled={loading}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-xs cursor-pointer disabled:opacity-50 transition-all"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-solar-400' : 'text-slate-400'}`} />
            <span>Refresh</span>
          </button>
        </div>
      </div>

      {/* Security Guarantee Banner */}
      <div className="p-3.5 rounded-xl border border-emerald-200 bg-emerald-50/50 flex items-center justify-between text-xs text-emerald-900">
        <div className="flex items-center gap-2">
          <Lock className="h-4 w-4 text-emerald-700 shrink-0" />
          <span>
            <strong>Append-Only Security Guarantee:</strong> Cloud Firestore security rules strictly prohibit any <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-300 text-emerald-950">update</code> or <code className="font-mono font-bold bg-white px-1.5 py-0.5 rounded border border-emerald-300 text-emerald-950">delete</code> operations on audit entries.
          </span>
        </div>
        <span className="text-[11px] font-semibold text-emerald-700 uppercase tracking-wider shrink-0 hidden md:block">
          ISO 27001 / SOC-2 Compliant
        </span>
      </div>

      {/* Filter Bar */}
      <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs font-bold text-navy-900">
            <Filter className="h-4 w-4 text-solar-500" />
            <span>Filter Audit Trail</span>
          </div>
          <button
            onClick={resetFilters}
            className="text-[11px] font-semibold text-slate-500 hover:text-rose-600 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <X className="h-3 w-3" />
            Reset Filters
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-3 text-xs">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Module</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs bg-white"
            >
              <option value="ALL">All Modules</option>
              <option value="CRM">CRM & Leads</option>
              <option value="SALES">Sales & Quotations</option>
              <option value="INVENTORY">Inventory & Depots</option>
              <option value="DISPATCH">Dispatch & Logistics</option>
              <option value="BILLING">Billing & Accounts</option>
              <option value="USERS">Users & IAM</option>
              <option value="SETTINGS">Settings</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Action Type</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs bg-white"
            >
              <option value="ALL">All Actions</option>
              <option value="CREATE">Create Record</option>
              <option value="UPDATE">Update Record</option>
              <option value="ASSIGN">Assign Lead / Task</option>
              <option value="STATUS">Status Change</option>
              <option value="STOCK_RESERVE">Stock Reservation</option>
              <option value="STOCK_ADJUST">Stock Adjustment</option>
              <option value="DISPATCH">Dispatch Confirmation</option>
              <option value="INVOICE">Invoice Generation</option>
              <option value="PAYMENT">Payment Receipt</option>
              <option value="PERMISSION">Permission / Role Change</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Start Date</label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">End Date</label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">Search Keywords</label>
            <div className="relative">
              <Search className="h-3.5 w-3.5 absolute left-2.5 top-2 text-slate-400" />
              <input
                type="text"
                placeholder="User, doc#, note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200 focus:outline-hidden focus:ring-1 focus:ring-solar-500 text-xs"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Audit Log Records Table */}
      <div className="rounded-2xl border border-slate-200 bg-white shadow-xs overflow-hidden">
        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-2">
            <RefreshCw className="h-6 w-6 text-solar-500 animate-spin" />
            <p className="text-xs font-semibold text-slate-600">Loading immutable audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-16 text-center text-slate-400">
            <Database className="h-10 w-10 mx-auto text-slate-300 mb-2 stroke-[1.5]" />
            <p className="text-sm font-semibold text-navy-900">No audit log records found</p>
            <p className="text-xs text-slate-400 mt-1">Actions performed in the system will automatically append here</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 border-b border-slate-200 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3.5">Timestamp</th>
                  <th className="py-3 px-3.5">User & Role</th>
                  <th className="py-3 px-3.5">Module</th>
                  <th className="py-3 px-3.5">Action</th>
                  <th className="py-3 px-3.5">Target Record</th>
                  <th className="py-3 px-3.5">Details</th>
                  <th className="py-3 px-3.5 text-center">Diff / Changes</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="py-3 px-3.5 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                      {new Date(log.timestamp).toLocaleString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                        second: '2-digit'
                      })}
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <div className="font-semibold text-navy-900">{log.userName}</div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-slate-100 text-[10px] text-slate-600 font-mono">
                        {log.userRole || 'STAFF'}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getModuleBadgeColor(log.module)}`}>
                        {log.module}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 whitespace-nowrap">
                      <span className="font-mono font-semibold text-navy-900 text-xs">
                        {log.recordNumber || log.recordId}
                      </span>
                    </td>
                    <td className="py-3 px-3.5 text-slate-600 max-w-xs truncate">
                      {log.details || '-'}
                    </td>
                    <td className="py-3 px-3.5 text-center whitespace-nowrap">
                      {log.previousData || log.newData ? (
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-solar-50 text-solar-700 hover:bg-solar-100/70 border border-solar-200 cursor-pointer transition-colors"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View State</span>
                        </button>
                      ) : (
                        <span className="text-slate-300 text-[11px]">-</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="p-3 bg-slate-50 border-t border-slate-200 text-xs text-slate-500 flex justify-between items-center">
              <span>Showing <strong>{logs.length}</strong> immutable audit entries</span>
              <span className="text-[10px] text-slate-400">Organization: {organization?.name || 'Videep Solar Systems'}</span>
            </div>
          </div>
        )}
      </div>

      {/* State Inspection Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-navy-950/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-3xl w-full border border-slate-200 shadow-2xl overflow-hidden flex flex-col max-h-[85vh]">
            {/* Modal Header */}
            <div className="p-4 border-b border-slate-200 bg-slate-50 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-navy-900 flex items-center gap-2">
                  <Layers className="h-4 w-4 text-solar-500" />
                  Audit State Inspection: {selectedLog.action}
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Record: <span className="font-mono font-semibold text-navy-900">{selectedLog.recordNumber || selectedLog.recordId}</span> • by <span className="font-semibold text-navy-900">{selectedLog.userName}</span> at {new Date(selectedLog.timestamp).toLocaleString('en-IN')}
                </p>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200 cursor-pointer transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 overflow-y-auto space-y-4 text-xs">
              {selectedLog.details && (
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="font-bold text-[10px] text-slate-400 uppercase block mb-1">Details & Remarks</span>
                  <span className="text-slate-700">{selectedLog.details}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Previous State */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[10px] uppercase tracking-wider text-rose-700 flex items-center gap-1">
                    Previous State (Before Action)
                  </span>
                  <div className="p-3 rounded-xl bg-slate-900 text-slate-200 font-mono text-[11px] overflow-x-auto max-h-72 border border-slate-800">
                    {selectedLog.previousData ? (
                      <pre>{JSON.stringify(selectedLog.previousData, null, 2)}</pre>
                    ) : (
                      <span className="text-slate-500 italic">No previous state recorded (Initial Creation)</span>
                    )}
                  </div>
                </div>

                {/* New State */}
                <div className="space-y-1.5">
                  <span className="font-bold text-[10px] uppercase tracking-wider text-emerald-700 flex items-center gap-1">
                    New State (After Action)
                  </span>
                  <div className="p-3 rounded-xl bg-slate-900 text-emerald-300 font-mono text-[11px] overflow-x-auto max-h-72 border border-slate-800">
                    {selectedLog.newData ? (
                      <pre>{JSON.stringify(selectedLog.newData, null, 2)}</pre>
                    ) : (
                      <span className="text-slate-500 italic">No new state recorded</span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-slate-50 border-t border-slate-200 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
