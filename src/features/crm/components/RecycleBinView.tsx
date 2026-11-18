import React, { useState, useEffect, useMemo } from 'react';
import { 
  Trash2, 
  RotateCcw, 
  Search, 
  AlertTriangle, 
  CheckCircle2, 
  Loader2, 
  ShieldAlert, 
  Eye, 
  Calendar, 
  User, 
  Building2, 
  MapPin, 
  Phone 
} from 'lucide-react';
import { Lead } from '@/types';
import { crmService } from '@/services/crmService';
import { getCanonicalCustomerName } from '../utils/leadUtils';

interface RecycleBinViewProps {
  organizationId: string;
  currentUser: { uid: string; name: string; role?: string };
  onLeadRestored?: (lead: Lead) => void;
  onViewLead?: (lead: Lead) => void;
}

export const RecycleBinView: React.FC<RecycleBinViewProps> = ({
  organizationId,
  currentUser,
  onLeadRestored,
  onViewLead,
}) => {
  const [deletedLeads, setDeletedLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; type: 'success' | 'error' } | null>(null);
  const [confirmPermanentLead, setConfirmPermanentLead] = useState<Lead | null>(null);

  const fetchDeleted = async () => {
    setLoading(true);
    try {
      const list = await crmService.getDeletedLeads(organizationId);
      setDeletedLeads(list);
    } catch (err: any) {
      console.error('Failed to load deleted leads:', err);
      setMessage({ text: err?.message || 'Failed to load Recycle Bin leads.', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDeleted();
  }, [organizationId]);

  const handleRestore = async (lead: Lead) => {
    setActionLoadingId(lead.id);
    setMessage(null);
    try {
      const restored = await crmService.restoreLead(lead.id, currentUser);
      setMessage({ text: `Lead ${lead.leadNumber} (${getCanonicalCustomerName(lead)}) restored successfully!`, type: 'success' });
      setDeletedLeads((prev) => prev.filter((l) => l.id !== lead.id));
      if (onLeadRestored) onLeadRestored(restored);
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to restore lead.', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const handlePermanentDelete = async () => {
    if (!confirmPermanentLead) return;
    const lead = confirmPermanentLead;
    setActionLoadingId(lead.id);
    setMessage(null);
    try {
      await crmService.permanentlyDeleteLead(lead.id, currentUser, { forceCascade: true });
      setMessage({ text: `Lead ${lead.leadNumber} permanently purged.`, type: 'success' });
      setDeletedLeads((prev) => prev.filter((l) => l.id !== lead.id));
      setConfirmPermanentLead(null);
    } catch (err: any) {
      setMessage({ text: err?.message || 'Failed to permanently delete lead.', type: 'error' });
    } finally {
      setActionLoadingId(null);
    }
  };

  const filtered = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return deletedLeads;
    return deletedLeads.filter((l) =>
      (l.leadNumber || '').toLowerCase().includes(q) ||
      (l.contactPerson || '').toLowerCase().includes(q) ||
      (l.companyName || '').toLowerCase().includes(q) ||
      (l.phone || '').includes(q) ||
      (l.city || '').toLowerCase().includes(q) ||
      (l.deletedByName || '').toLowerCase().includes(q)
    );
  }, [deletedLeads, searchQuery]);

  return (
    <div className="space-y-4">
      {/* Header Banner */}
      <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-amber-500/20 text-amber-600 dark:text-amber-400 flex items-center justify-center shrink-0">
            <Trash2 className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-foreground flex items-center gap-2">
              <span>Recycle Bin</span>
              <span className="text-xs px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-700 dark:text-amber-300 font-mono font-semibold">
                {deletedLeads.length} {deletedLeads.length === 1 ? 'Lead' : 'Leads'}
              </span>
            </h2>
            <p className="text-xs text-muted-foreground">
              Soft-deleted leads are preserved here and hidden from active CRM pipelines. Admins can restore them or permanently purge them.
            </p>
          </div>
        </div>

        {/* Search Input */}
        <div className="relative min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-3.5 w-3.5 text-muted-foreground" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search Recycle Bin..."
            className="w-full pl-8 pr-3 py-1.5 bg-background border border-input rounded-xl text-xs text-foreground focus:ring-1 focus:ring-amber-500 outline-none"
          />
        </div>
      </div>

      {/* Status Messages */}
      {message && (
        <div
          className={`p-3 rounded-xl border flex items-center gap-2 text-xs font-medium ${
            message.type === 'success'
              ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-700 dark:text-emerald-400'
              : 'bg-rose-500/10 border-rose-500/30 text-rose-700 dark:text-rose-400'
          }`}
        >
          {message.type === 'success' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertTriangle className="h-4 w-4 shrink-0" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      {/* Loading State */}
      {loading ? (
        <div className="py-16 flex flex-col items-center justify-center gap-2 text-muted-foreground">
          <Loader2 className="h-6 w-6 animate-spin text-amber-500" />
          <span className="text-xs">Loading Recycle Bin...</span>
        </div>
      ) : filtered.length === 0 ? (
        /* Empty State */
        <div className="py-16 text-center rounded-2xl border border-dashed border-border p-8 bg-card/40">
          <Trash2 className="h-10 w-10 text-muted-foreground/40 mx-auto mb-3" />
          <h3 className="text-sm font-bold text-foreground">Recycle Bin is Empty</h3>
          <p className="text-xs text-muted-foreground max-w-sm mx-auto mt-1">
            {searchQuery
              ? 'No deleted leads matched your search query.'
              : 'No leads have been deleted. Active CRM leads remain safe in your pipeline.'}
          </p>
        </div>
      ) : (
        /* Deleted Leads Table / Cards */
        <div className="border border-border rounded-2xl overflow-hidden bg-card shadow-sm">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-muted/50 text-muted-foreground uppercase text-[10px] tracking-wider border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-bold">Lead #</th>
                  <th className="px-4 py-3 font-bold">Customer / Company</th>
                  <th className="px-4 py-3 font-bold">Location</th>
                  <th className="px-4 py-3 font-bold">Deleted By & Date</th>
                  <th className="px-4 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((lead) => {
                  const isLoading = actionLoadingId === lead.id;
                  return (
                    <tr key={lead.id} className="hover:bg-muted/30 transition-colors">
                      <td className="px-4 py-3 font-mono font-bold text-foreground whitespace-nowrap">
                        {lead.leadNumber}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-foreground">{getCanonicalCustomerName(lead)}</div>
                        {lead.companyName && lead.companyName !== getCanonicalCustomerName(lead) && (
                          <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                            <Building2 className="h-3 w-3" />
                            <span>{lead.companyName}</span>
                          </div>
                        )}
                        <div className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3" />
                          <span>{lead.phone}</span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1">
                          <MapPin className="h-3 w-3 text-muted-foreground" />
                          <span>{lead.city}, {lead.state}</span>
                        </div>
                        {lead.pincode && (
                          <span className="text-[10px] font-mono block text-muted-foreground/70">
                            PIN: {lead.pincode}
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-muted-foreground whitespace-nowrap">
                        <div className="flex items-center gap-1 font-medium text-foreground">
                          <User className="h-3 w-3 text-amber-500" />
                          <span>{lead.deletedByName || 'Admin'}</span>
                        </div>
                        <div className="text-[10px] text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Calendar className="h-3 w-3" />
                          <span>
                            {lead.deletedAt ? new Date(lead.deletedAt).toLocaleString('en-IN') : 'Recently'}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5 justify-end">
                          {onViewLead && (
                            <button
                              type="button"
                              onClick={() => onViewLead(lead)}
                              className="px-2.5 py-1 rounded-lg bg-secondary hover:bg-secondary/80 text-foreground font-semibold text-[11px] transition-colors cursor-pointer flex items-center gap-1"
                              title="View Lead Details"
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>View</span>
                            </button>
                          )}

                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => handleRestore(lead)}
                            className="px-3 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] shadow-sm transition-all flex items-center gap-1 cursor-pointer disabled:opacity-50"
                          >
                            {isLoading ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <RotateCcw className="h-3.5 w-3.5" />
                            )}
                            <span>Restore</span>
                          </button>

                          <button
                            type="button"
                            disabled={isLoading}
                            onClick={() => setConfirmPermanentLead(lead)}
                            className="px-2.5 py-1 rounded-lg bg-rose-500/10 hover:bg-rose-500/20 text-rose-600 dark:text-rose-400 font-semibold text-[11px] border border-rose-500/20 transition-all flex items-center gap-1 cursor-pointer"
                            title="Permanently Delete"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                            <span>Purge</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Permanent Delete Confirmation Modal */}
      {confirmPermanentLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
          <div className="bg-card border border-border rounded-2xl shadow-2xl w-full max-w-md p-5 text-foreground space-y-4">
            <div className="flex items-center gap-3 text-rose-600">
              <div className="w-10 h-10 rounded-xl bg-rose-500/10 border border-rose-500/20 flex items-center justify-center shrink-0">
                <ShieldAlert className="h-5 w-5" />
              </div>
              <div>
                <h3 className="text-sm font-bold text-foreground">Permanently Delete Lead?</h3>
                <p className="text-xs text-muted-foreground font-mono">
                  {confirmPermanentLead.leadNumber} • {confirmPermanentLead.contactPerson}
                </p>
              </div>
            </div>

            <div className="p-3 rounded-xl bg-rose-500/5 border border-rose-500/20 text-xs space-y-2 text-muted-foreground">
              <p>
                <strong className="text-foreground">WARNING:</strong> Permanent deletion cannot be undone. All activity timeline entries and temporary records for this lead will be irreversibly removed.
              </p>
              <p className="text-[11px] text-amber-600 dark:text-amber-400">
                * Note: Records attached to confirmed Final Sales Orders or Tax Invoices cannot be purged due to legal and financial retention requirements.
              </p>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-border">
              <button
                type="button"
                onClick={() => setConfirmPermanentLead(null)}
                className="px-4 py-1.5 rounded-xl bg-secondary hover:bg-secondary/80 text-foreground text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={actionLoadingId === confirmPermanentLead.id}
                onClick={handlePermanentDelete}
                className="px-4 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-sm transition-all flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
              >
                {actionLoadingId === confirmPermanentLead.id ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Purging...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Confirm Permanent Delete</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

