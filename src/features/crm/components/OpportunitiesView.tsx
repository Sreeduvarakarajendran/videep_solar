import React, { useState } from 'react';
import { 
  Search, 
  IndianRupee, 
  ExternalLink
} from 'lucide-react';
import { Opportunity } from '@/types';
import { crmService } from '@/services/crmService';

interface OpportunitiesViewProps {
  opportunities: Opportunity[];
  onRefresh: () => void;
  currentUser?: { uid: string; name: string };
  onSelectLeadById?: (leadId: string) => void;
}

const STAGES: Opportunity['stage'][] = [
  'QUALIFICATION',
  'PROPOSAL',
  'NEGOTIATION',
  'WON',
  'LOST',
];

export const OpportunitiesView: React.FC<OpportunitiesViewProps> = ({
  opportunities,
  onRefresh,
  onSelectLeadById,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [stageFilter, setStageFilter] = useState<string>('ALL');
  const [selectedOpp, setSelectedOpp] = useState<Opportunity | null>(null);

  const filtered = opportunities.filter((opp) => {
    const q = searchTerm.toLowerCase();
    const matchesSearch = 
      opp.opportunityNumber.toLowerCase().includes(q) ||
      opp.customerName.toLowerCase().includes(q) ||
      opp.leadReference.toLowerCase().includes(q) ||
      opp.products.toLowerCase().includes(q);

    const matchesStage = stageFilter === 'ALL' || opp.stage === stageFilter;
    return matchesSearch && matchesStage;
  });

  const getStageBadge = (stage: Opportunity['stage']) => {
    switch (stage) {
      case 'QUALIFICATION':
        return 'bg-blue-500/10 text-blue-400 border-blue-500/30';
      case 'PROPOSAL':
        return 'bg-purple-500/10 text-purple-400 border-purple-500/30';
      case 'NEGOTIATION':
        return 'bg-amber-500/10 text-amber-400 border-amber-500/30';
      case 'WON':
        return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40 font-bold';
      case 'LOST':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/30';
    }
  };

  const handleUpdateStage = async (oppId: string, newStage: Opportunity['stage'], prob: number) => {
    try {
      await crmService.updateOpportunity(oppId, {
        stage: newStage,
        probability: prob,
      });
      onRefresh();
      if (selectedOpp) {
        setSelectedOpp({ ...selectedOpp, stage: newStage, probability: prob });
      }
    } catch (err) {
      console.error('Error updating stage:', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Search and Filters */}
      <div className="p-3 rounded-xl border border-border bg-card/60 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
        <div className="relative flex-1 min-w-[240px]">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search opportunities by number, customer, lead, products..."
            className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
          />
        </div>

        <div className="flex items-center gap-2">
          <select
            value={stageFilter}
            onChange={(e) => setStageFilter(e.target.value)}
            className="px-3 py-1.5 rounded-md bg-secondary text-xs font-medium text-foreground border border-border focus:outline-none"
          >
            <option value="ALL">All Stages</option>
            {STAGES.map((s) => (
              <option key={s} value={s}>{s}</option>
            ))}
          </select>
        </div>
      </div>

      {/* Opportunities Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Opportunity ID</th>
                <th className="py-3 px-4 font-medium">Customer Profile</th>
                <th className="py-3 px-4 font-medium">Lead Reference</th>
                <th className="py-3 px-4 font-medium">Products / Solar Capacity</th>
                <th className="py-3 px-4 font-medium">Estimated Value</th>
                <th className="py-3 px-4 font-medium">Expected Closing</th>
                <th className="py-3 px-4 font-medium">Assigned Rep</th>
                <th className="py-3 px-4 font-medium">Stage & Probability</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filtered.map((opp) => (
                <tr 
                  key={opp.id} 
                  onClick={() => setSelectedOpp(opp)}
                  className="hover:bg-secondary/30 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-medium text-solar-400">
                    {opp.opportunityNumber}
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground">{opp.customerName}</div>
                  </td>

                  <td className="py-3 px-4">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        if (onSelectLeadById && opp.leadId) onSelectLeadById(opp.leadId);
                      }}
                      className="font-mono text-blue-400 hover:underline flex items-center gap-1"
                    >
                      <span>{opp.leadReference}</span>
                      <ExternalLink className="h-3 w-3" />
                    </button>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">{opp.products}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-bold text-solar-400 text-xs flex items-center gap-0.5">
                      <IndianRupee className="h-3 w-3" />
                      <span>{opp.estimatedValue?.toLocaleString('en-IN') || 0}</span>
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-foreground">
                      {new Date(opp.expectedClosingDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-foreground">{opp.assignedSalespersonName}</div>
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${getStageBadge(opp.stage)}`}>
                        {opp.stage}
                      </span>
                      <span className="font-mono text-[10px] text-muted-foreground">
                        {opp.probability}%
                      </span>
                    </div>
                  </td>
                </tr>
              ))}

              {filtered.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    No opportunities found. When a lead reaches WON status, an opportunity is automatically created here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Opportunity Detail Modal */}
      {selectedOpp && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-xl shadow-2xl max-w-lg w-full p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-xs text-solar-400 font-bold">{selectedOpp.opportunityNumber}</span>
                <h3 className="text-base font-bold text-foreground">{selectedOpp.customerName}</h3>
              </div>
              <button
                onClick={() => setSelectedOpp(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="bg-secondary/30 p-3 rounded-lg border border-border/60 space-y-2">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Lead Reference:</span>
                  <span className="font-mono text-foreground">{selectedOpp.leadReference}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">System Products:</span>
                  <span className="font-semibold text-foreground">{selectedOpp.products}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Estimated Commercial Value:</span>
                  <span className="font-bold text-solar-400">₹{selectedOpp.estimatedValue?.toLocaleString('en-IN')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Assigned Salesperson:</span>
                  <span className="text-foreground">{selectedOpp.assignedSalespersonName}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Expected Closing Date:</span>
                  <span className="text-foreground">{selectedOpp.expectedClosingDate}</span>
                </div>
              </div>

              {selectedOpp.remarks && (
                <div className="p-3 rounded-lg bg-secondary/30 border border-border/60">
                  <span className="text-[10px] text-muted-foreground block mb-1">Remarks & Intent</span>
                  <p className="text-slate-200">{selectedOpp.remarks}</p>
                </div>
              )}

              {/* Stage Progression Selector */}
              <div className="pt-2">
                <label className="block text-[11px] font-semibold text-muted-foreground mb-1.5">
                  Update Stage Progression
                </label>
                <div className="grid grid-cols-5 gap-1.5">
                  {STAGES.map((s) => {
                    const isCurrent = selectedOpp.stage === s;
                    const probMap: Record<Opportunity['stage'], number> = {
                      QUALIFICATION: 30,
                      PROPOSAL: 50,
                      NEGOTIATION: 80,
                      WON: 100,
                      LOST: 0,
                    };
                    return (
                      <button
                        key={s}
                        onClick={() => handleUpdateStage(selectedOpp.id, s, probMap[s])}
                        className={`py-1.5 px-1 rounded text-[10px] font-medium border text-center transition-all ${
                          isCurrent
                            ? 'bg-solar-500 text-navy-950 font-bold border-solar-500'
                            : 'bg-secondary/40 border-border text-muted-foreground hover:bg-secondary hover:text-foreground'
                        }`}
                      >
                        {s}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-3 border-t border-border">
              <button
                onClick={() => setSelectedOpp(null)}
                className="px-4 py-1.5 rounded bg-secondary text-xs font-semibold text-foreground hover:bg-secondary/80"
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
