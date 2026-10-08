import React, { useState } from 'react';
import { 
  Users, 
  Plus, 
  Search, 
  Filter, 
  Phone, 
  ChevronRight,
  SunMedium
} from 'lucide-react';
import { Lead } from '@/types';
import { formatCapacityKw } from '@/lib/utils';

export const LeadsPage: React.FC = () => {
  const [searchTerm, setSearchTerm] = useState('');

  // Sample seed data demonstrating the refined configurable solar fields
  const mockLeads: Partial<Lead>[] = [
    {
      id: 'lead_1',
      leadNumber: 'LD-24-00101',
      firstName: 'Rajesh',
      lastName: 'Patel',
      companyName: 'Patel Agro Industries',
      phone: '+91 98250 12345',
      address: {
        street: 'GIDC Industrial Estate',
        city: 'Surat',
        state: 'Gujarat',
        pincode: '395006',
        country: 'India',
      },
      source: 'GOVT_SUBSIDY_PORTAL',
      status: 'QUALIFIED',
      discomDetails: {
        discomName: 'DGVCL',
        discomConsumerNumber: '1098234812',
        serviceConnectionNumber: 'SR-4819',
        meterNumber: 'MTR-90234',
        consumerCategory: 'COMMERCIAL',
        sanctionedLoadKw: 25,
      },
      technicalConfig: {
        proposedCapacityKw: 20,
        systemType: 'ON_GRID',
        gridPhase: 'THREE_PHASE',
        inverterPhase: 'THREE_PHASE',
        panelWattage: 540,
        panelQuantity: 37,
      },
      regulatoryConfig: {
        subsidyEligible: true,
        subsidyStatus: 'ELIGIBLE_PENDING_APPLICATION',
        subsidySchemeName: 'PM Surya Ghar Scheme',
        mnreReferenceNumber: 'MNRE-2024-GJ-8910',
      },
      nextFollowUpDate: '2024-10-15',
    },
    {
      id: 'lead_2',
      leadNumber: 'LD-24-00102',
      firstName: 'Anjali',
      lastName: 'Deshmukh',
      phone: '+91 97120 98765',
      address: {
        street: 'Green Meadows Villa #14',
        city: 'Vadodara',
        state: 'Gujarat',
        pincode: '390002',
        country: 'India',
      },
      source: 'WALK_IN',
      status: 'SITE_SURVEY_SCHEDULED',
      discomDetails: {
        discomName: 'MGVCL',
        discomConsumerNumber: '891023741',
        consumerCategory: 'RESIDENTIAL',
        sanctionedLoadKw: 5,
      },
      technicalConfig: {
        proposedCapacityKw: 5,
        systemType: 'HYBRID',
        gridPhase: 'SINGLE_PHASE',
        inverterPhase: 'SINGLE_PHASE',
        batteryCapacityAh: 150,
        batteryQuantity: 4,
      },
      regulatoryConfig: {
        subsidyEligible: true,
        subsidyStatus: 'APPLIED',
        subsidySchemeName: 'State Rooftop Subsidy',
      },
      nextFollowUpDate: '2024-10-12',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2">
            <Users className="h-6 w-6 text-solar-500" />
            CRM & Lead Management
          </h1>
          <p className="text-xs text-muted-foreground mt-1">
            Capture prospective leads, DISCOM details, solar feasibility surveys, and subsidy applications.
          </p>
        </div>

        <button className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-amber-500 to-amber-600 hover:from-amber-400 hover:to-amber-500 text-slate-950 font-semibold text-xs shadow-md shadow-amber-500/20 transition-all">
          <Plus className="h-4 w-4" />
          <span>New Solar Lead</span>
        </button>
      </div>

      {/* Filter and Search Bar */}
      <div className="p-3 rounded-xl border border-border bg-card/60 backdrop-blur-md flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search leads by name, phone, or DISCOM consumer number..."
            className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
          />
        </div>
        <div className="flex items-center gap-2">
          <button className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-secondary text-xs font-medium text-foreground hover:bg-secondary/80 border border-border">
            <Filter className="h-3.5 w-3.5" />
            <span>Filter Status</span>
          </button>
        </div>
      </div>

      {/* Leads Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Lead Number</th>
                <th className="py-3 px-4 font-medium">Customer & Contact</th>
                <th className="py-3 px-4 font-medium">DISCOM / Connection</th>
                <th className="py-3 px-4 font-medium">Proposed Solar Capacity</th>
                <th className="py-3 px-4 font-medium">Subsidy Status</th>
                <th className="py-3 px-4 font-medium">Stage</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {mockLeads.map((lead) => (
                <tr key={lead.id} className="hover:bg-secondary/40 transition-colors">
                  <td className="py-3 px-4 font-mono font-medium text-solar-400">
                    {lead.leadNumber}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground">
                      {lead.firstName} {lead.lastName}
                    </div>
                    {lead.companyName && (
                      <div className="text-[11px] text-muted-foreground">{lead.companyName}</div>
                    )}
                    <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-0.5">
                      <Phone className="h-3 w-3 text-solar-400" />
                      <span>{lead.phone}</span>
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-foreground">
                      {lead.discomDetails?.discomName || 'N/A'} - {lead.discomDetails?.consumerCategory || 'Residential'}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      Consumer No: <span className="font-mono">{lead.discomDetails?.discomConsumerNumber || 'N/A'}</span>
                    </div>
                    <div className="text-[10px] text-muted-foreground">
                      Load: {lead.discomDetails?.sanctionedLoadKw} kW
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-bold text-foreground flex items-center gap-1">
                      <SunMedium className="h-3.5 w-3.5 text-solar-500" />
                      <span>{formatCapacityKw(lead.technicalConfig?.proposedCapacityKw || 0)}</span>
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {lead.technicalConfig?.systemType} • {lead.technicalConfig?.gridPhase}
                    </div>
                  </td>
                  <td className="py-3 px-4">
                    {lead.regulatoryConfig?.subsidyEligible ? (
                      <div>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
                          {lead.regulatoryConfig.subsidyStatus}
                        </span>
                        {lead.regulatoryConfig.mnreReferenceNumber && (
                          <div className="text-[10px] text-muted-foreground font-mono mt-1">
                            Ref: {lead.regulatoryConfig.mnreReferenceNumber}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-[11px] text-muted-foreground">Ineligible / Commercial</span>
                    )}
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-medium bg-solar-500/10 text-solar-400 border border-solar-500/30">
                      {lead.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button className="px-2.5 py-1 rounded bg-secondary text-foreground hover:bg-solar-500 hover:text-slate-950 font-medium text-xs inline-flex items-center gap-1 transition-all">
                      <span>View</span>
                      <ChevronRight className="h-3 w-3" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
