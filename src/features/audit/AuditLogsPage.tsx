import React from 'react';
import { ShieldCheck } from 'lucide-react';

export const AuditLogsPage: React.FC = () => {
  const mockLogs = [
    {
      id: 'log_1',
      userName: 'Admin User',
      userRole: 'ADMIN',
      module: 'INVENTORY',
      action: 'STOCK_ADJUST',
      targetDocumentId: 'prod_waaree_540w_central_wh',
      timestamp: '2024-10-08 14:32:10',
      note: 'GRN received: +50 Waaree 540W Bifacial Panels',
    },
    {
      id: 'log_2',
      userName: 'Suresh Kumar',
      userRole: 'SALES',
      module: 'BILLING',
      action: 'CREATE',
      targetDocumentId: 'QT-2425-00109',
      timestamp: '2024-10-08 11:15:02',
      note: 'Generated 50kW On-Grid solar quotation for Apex Textiles',
    },
    {
      id: 'log_3',
      userName: 'Pooja Patel',
      userRole: 'ACCOUNTS',
      module: 'BILLING',
      action: 'STATUS_CHANGE',
      targetDocumentId: 'INV-2425-00045',
      timestamp: '2024-10-07 16:45:21',
      note: 'Recorded payment receipt RCT-2425-00078 (₹15,00,000 NEFT)',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-solar-500" />
            Immutable Audit Trail & Compliance Log
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Tamper-proof record of all create, update, delete, and stock modification actions.
          </p>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Timestamp</th>
                <th className="py-3 px-4 font-medium">User & Role</th>
                <th className="py-3 px-4 font-medium">Module</th>
                <th className="py-3 px-4 font-medium">Action</th>
                <th className="py-3 px-4 font-medium">Target Record</th>
                <th className="py-3 px-4 font-medium">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {mockLogs.map((log) => (
                <tr key={log.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 px-4 text-muted-foreground font-mono">{log.timestamp}</td>
                  <td className="py-3 px-4">
                    <span className="font-semibold text-foreground">{log.userName}</span>
                    <span className="ml-1.5 px-1.5 py-0.5 rounded bg-secondary text-[10px] text-muted-foreground">
                      {log.userRole}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-foreground font-medium">{log.module}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-solar-500/10 text-solar-400 border border-solar-500/20">
                      {log.action}
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-muted-foreground">{log.targetDocumentId}</td>
                  <td className="py-3 px-4 text-foreground">{log.note}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
