import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShieldCheck, 
  Search, 
  Download, 
  FileSpreadsheet, 
  Eye, 
  X, 
  Lock,
  RefreshCw
} from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';
import { auditService } from '@/services/auditService';
import type { AuditLog, AuditLogFilter, AuditModule } from '@/types/audit.types';
import { exportToCSV, exportToExcel } from '@/lib/exportUtils';
import { useDebounce } from '@/lib/useDebounce';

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
  const debouncedSearchTerm = useDebounce(searchTerm, 250);
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const fetchLogs = useCallback(async () => {
    try {
      setLoading(true);
      const filter: AuditLogFilter = {
        module: moduleFilter !== 'ALL' ? moduleFilter : undefined,
        action: actionFilter !== 'ALL' ? actionFilter : undefined,
        search: debouncedSearchTerm || undefined,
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
  }, [orgId, moduleFilter, actionFilter, debouncedSearchTerm, startDate, endDate]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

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
      default:
        return 'bg-slate-100 text-slate-700 border-slate-300';
    }
  };

  return (
    <div className="space-y-4 max-w-[1600px] mx-auto p-4 md:p-6 bg-[#f8fafc] text-slate-800 min-h-screen">
      {/* 2. Header Card */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-lg bg-emerald-50 border border-emerald-200/80 flex items-center justify-center text-emerald-600 shadow-2xs">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight text-slate-900 flex items-center gap-2">
              Immutable Enterprise Audit Trail
            </h1>
            <p className="text-xs text-slate-500 mt-0.5">
              Tamper-proof compliance log capturing all creation, modification, stock movements, and financial settlements.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2 self-start sm:self-auto flex-wrap">
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 border border-slate-200 text-xs font-medium">
            <Lock className="h-3.5 w-3.5 text-slate-500" />
            <span>Append-Only Ledger (Read-Only)</span>
          </div>

          <button
            onClick={handleExportCSV}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-pointer disabled:opacity-50 transition-all"
            title="Download CSV"
          >
            <Download className="h-3.5 w-3.5 text-slate-500" />
            <span>CSV</span>
          </button>

          <button
            onClick={handleExportExcel}
            disabled={logs.length === 0}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200/90 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold shadow-2xs cursor-pointer disabled:opacity-50 transition-all"
            title="Download Excel"
          >
            <FileSpreadsheet className="h-3.5 w-3.5 text-emerald-600" />
            <span>Excel</span>
          </button>
        </div>
      </div>

      {/* 3. Filter Card */}
      <div className="p-4 rounded-xl border border-slate-200/90 bg-white shadow-2xs">
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3 text-xs items-end">
          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">MODULE</label>
            <select
              value={moduleFilter}
              onChange={(e) => setModuleFilter(e.target.value as any)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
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
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">ACTION TYPE</label>
            <select
              value={actionFilter}
              onChange={(e) => setActionFilter(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500 cursor-pointer"
            >
              <option value="ALL">All Actions</option>
              <option value="CREATE">Create Record</option>
              <option value="UPDATE">Update Record</option>
              <option value="ASSIGN">Assign Lead / Task</option>
              <option value="STATUS">Status Change</option>
              <option value="STOCK_RESERVE">Stock Reservation</option>
              <option value="DISPATCH">Dispatch Confirmation</option>
              <option value="INVOICE">Invoice Generation</option>
              <option value="PAYMENT">Payment Receipt</option>
            </select>
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">FROM DATE</label>
            <input
              type="date"
              placeholder="dd/mm/yyyy"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div>
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">TO DATE</label>
            <input
              type="date"
              placeholder="dd/mm/yyyy"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 bg-white shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
            />
          </div>

          <div className="md:col-span-1">
            <label className="block text-[10px] uppercase font-bold text-slate-400 mb-1">KEYWORD SEARCH</label>
            <div className="relative">
              <Search className="absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
              <input
                type="text"
                placeholder="User, doc #, details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-8 pr-2.5 py-1.5 rounded-lg border border-slate-200/90 text-xs text-slate-800 placeholder:text-slate-400 shadow-2xs focus:outline-none focus:ring-1 focus:ring-amber-500"
              />
            </div>
          </div>

          <div>
            <button
              onClick={fetchLogs}
              disabled={loading}
              className="w-full flex items-center justify-center gap-1.5 px-4 py-1.5 rounded-lg bg-[#0f172a] hover:bg-[#1e293b] text-white font-bold text-xs shadow-xs transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin text-amber-400' : 'text-slate-300'}`} />
              <span>Apply Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Recorded Audit Events Card */}
      <div className="rounded-xl border border-slate-200/90 bg-white shadow-2xs overflow-hidden">
        <div className="p-3.5 border-b border-slate-100 flex items-center gap-2">
          <h2 className="text-sm font-bold text-slate-900">Recorded Audit Events</h2>
          <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200">
            {logs.length} logged
          </span>
        </div>

        {loading ? (
          <div className="py-20 flex flex-col items-center justify-center space-y-2">
            <RefreshCw className="h-6 w-6 text-amber-500 animate-spin" />
            <p className="text-xs font-semibold text-slate-600">Loading immutable audit logs...</p>
          </div>
        ) : logs.length === 0 ? (
          <div className="py-20 text-center text-xs text-slate-400 font-normal">
            No audit log entries found matching filter conditions.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50/80 text-slate-600 border-b border-slate-200/80 font-semibold text-[11px]">
                <tr>
                  <th className="py-3 px-4">Timestamp</th>
                  <th className="py-3 px-4">User & Role</th>
                  <th className="py-3 px-4">Module</th>
                  <th className="py-3 px-4">Action</th>
                  <th className="py-3 px-4">Target Record</th>
                  <th className="py-3 px-4">Details</th>
                  <th className="py-3 px-4 text-center">Diff / State</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {logs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 whitespace-nowrap text-slate-500 font-mono text-[11px]">
                      {new Date(log.timestamp).toLocaleString('en-IN', {
                        year: 'numeric',
                        month: 'short',
                        day: '2-digit',
                        hour: '2-digit',
                        minute: '2-digit',
                      })}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <div className="font-semibold text-slate-900">{log.userName}</div>
                      <span className="inline-block mt-0.5 px-1.5 py-0.2 rounded bg-slate-100 text-[10px] text-slate-600 font-mono">
                        {log.userRole || 'STAFF'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${getModuleBadgeColor(log.module)}`}>
                        {log.module}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono text-[10px] font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      <span className="font-mono font-bold text-amber-600 text-xs">
                        {log.recordNumber || log.recordId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-600 max-w-xs truncate">
                      {log.details || '-'}
                    </td>
                    <td className="py-3.5 px-4 text-center whitespace-nowrap">
                      {log.previousData || log.newData ? (
                        <button
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-semibold bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 shadow-2xs cursor-pointer transition-colors"
                        >
                          <Eye className="h-3 w-3" />
                          <span>View State</span>
                        </button>
                      ) : (
                        <span className="text-slate-400 text-[11px]">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* State Diff Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm overflow-y-auto">
          <div className="bg-white border border-slate-200 rounded-xl shadow-2xl max-w-2xl w-full p-6 text-slate-900 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-emerald-600" />
                <h3 className="text-base font-bold">Audit Event Snapshot</h3>
                <span className="font-mono text-xs text-amber-600 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
                  {selectedLog.recordNumber || selectedLog.recordId}
                </span>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 rounded-lg hover:bg-slate-100 text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="text-xs space-y-2">
              <p><strong>Actor:</strong> {selectedLog.userName} ({selectedLog.userRole || 'STAFF'})</p>
              <p><strong>Action:</strong> <code className="font-mono font-bold bg-slate-100 px-1 py-0.5 rounded">{selectedLog.action}</code> on <strong>{selectedLog.module}</strong></p>
              <p><strong>Details:</strong> {selectedLog.details}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2">
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">Previous State</h4>
                <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono overflow-x-auto text-slate-700 max-h-60">
                  {selectedLog.previousData ? JSON.stringify(selectedLog.previousData, null, 2) : 'None (Record Created)'}
                </pre>
              </div>
              <div>
                <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider mb-1">New State</h4>
                <pre className="p-3 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-mono overflow-x-auto text-slate-700 max-h-60">
                  {selectedLog.newData ? JSON.stringify(selectedLog.newData, null, 2) : 'None (Record Deleted)'}
                </pre>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
