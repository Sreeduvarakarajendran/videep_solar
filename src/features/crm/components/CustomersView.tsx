import React, { useState } from 'react';
import { 
  Plus, 
  Search, 
  Phone, 
  Mail, 
  Edit2, 
  ChevronRight
} from 'lucide-react';
import { Customer, UserProfile } from '@/types';
import { CustomerModal } from './CustomerModal';

interface CustomersViewProps {
  customers: Customer[];
  onRefresh: () => void;
  organizationId: string;
  currentUser: { uid: string; name: string };
  teamMembers: UserProfile[];
  onSelectLeadById?: (leadId: string) => void;
}

export const CustomersView: React.FC<CustomersViewProps> = ({
  customers,
  onRefresh,
  organizationId,
  currentUser,
  teamMembers,
  onSelectLeadById,
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCustomer, setEditingCustomer] = useState<Customer | null>(null);
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

  const filteredCustomers = customers.filter(c => {
    const q = searchTerm.toLowerCase();
    return (
      c.name.toLowerCase().includes(q) ||
      (c.companyName?.toLowerCase() || '').includes(q) ||
      c.customerNumber.toLowerCase().includes(q) ||
      c.phone.includes(q) ||
      (c.gstin?.toLowerCase() || '').includes(q)
    );
  });

  const handleEdit = (customer: Customer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditingCustomer(customer);
    setIsModalOpen(true);
  };

  return (
    <div className="space-y-6">
      {/* Search and Action Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search customers by name, company, phone, GSTIN..."
            className="w-full pl-9 pr-4 py-1.5 bg-background border border-input rounded-md text-xs text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-1 focus:ring-solar-500"
          />
        </div>

        <button
          onClick={() => {
            setEditingCustomer(null);
            setIsModalOpen(true);
          }}
          className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-solar-500 hover:bg-solar-400 text-navy-950 font-bold text-xs shadow-md shadow-solar-500/20 transition-all self-start sm:self-auto"
        >
          <Plus className="h-4 w-4" />
          <span>New Customer Profile</span>
        </button>
      </div>

      {/* Customer List Table */}
      <div className="rounded-xl border border-border bg-card/60 backdrop-blur-md overflow-hidden shadow-lg">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-secondary/50 text-muted-foreground border-b border-border">
              <tr>
                <th className="py-3 px-4 font-medium">Customer ID</th>
                <th className="py-3 px-4 font-medium">Customer / Company</th>
                <th className="py-3 px-4 font-medium">Contact Details</th>
                <th className="py-3 px-4 font-medium">Billing Location</th>
                <th className="py-3 px-4 font-medium">GSTIN & PAN</th>
                <th className="py-3 px-4 font-medium">Account Rep</th>
                <th className="py-3 px-4 font-medium">Modules Linked</th>
                <th className="py-3 px-4 font-medium text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/50">
              {filteredCustomers.map((cust) => (
                <tr 
                  key={cust.id} 
                  onClick={() => setSelectedCustomer(cust)}
                  className="hover:bg-secondary/30 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-medium text-solar-400">
                    {cust.customerNumber}
                  </td>

                  <td className="py-3 px-4">
                    <div className="font-semibold text-foreground">{cust.name}</div>
                    {cust.companyName && (
                      <div className="text-[11px] text-muted-foreground">{cust.companyName}</div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <div className="flex items-center gap-1 text-[11px] text-foreground">
                      <Phone className="h-3 w-3 text-solar-400" />
                      <span>{cust.phone}</span>
                    </div>
                    {cust.email && (
                      <div className="flex items-center gap-1 text-[10px] text-muted-foreground mt-0.5">
                        <Mail className="h-3 w-3" />
                        <span>{cust.email}</span>
                      </div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <div className="text-foreground">
                      {cust.billingAddress?.city || 'N/A'}, {cust.billingAddress?.state || ''}
                    </div>
                    <div className="text-[10px] text-muted-foreground truncate max-w-xs">
                      {cust.billingAddress?.street}
                    </div>
                  </td>

                  <td className="py-3 px-4 font-mono text-[11px]">
                    {cust.gstin ? (
                      <div className="text-foreground">GST: {cust.gstin}</div>
                    ) : (
                      <span className="text-muted-foreground">GST: Unregistered</span>
                    )}
                    {cust.pan && (
                      <div className="text-muted-foreground text-[10px]">PAN: {cust.pan}</div>
                    )}
                  </td>

                  <td className="py-3 px-4">
                    <span className="text-foreground">{cust.assignedEmployeeName || 'Unassigned'}</span>
                  </td>

                  {/* Future Links Indicators */}
                  <td className="py-3 px-4">
                    <div className="flex flex-wrap gap-1 text-[9px]">
                      {cust.leadId ? (
                        <span 
                          onClick={(e) => {
                            e.stopPropagation();
                            if (onSelectLeadById && cust.leadId) onSelectLeadById(cust.leadId);
                          }}
                          className="px-1.5 py-0.5 rounded bg-blue-500/10 text-blue-400 border border-blue-500/20 hover:underline"
                        >
                          Lead
                        </span>
                      ) : null}
                      <span className="px-1.5 py-0.5 rounded bg-indigo-500/10 text-indigo-400 border border-indigo-500/20" title="Opportunities Link Ready">
                        Opp
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border" title="Quotation Link Ready">
                        Quote
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border" title="Sales Order Link Ready">
                        SO
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border" title="Invoice Link Ready">
                        Inv
                      </span>
                      <span className="px-1.5 py-0.5 rounded bg-secondary text-muted-foreground border border-border" title="Payment Link Ready">
                        Pay
                      </span>
                    </div>
                  </td>

                  <td className="py-3 px-4 text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={(e) => handleEdit(cust, e)}
                        className="p-1 rounded hover:bg-secondary text-muted-foreground hover:text-foreground transition-colors"
                        title="Edit Customer"
                      >
                        <Edit2 className="h-3.5 w-3.5" />
                      </button>
                      <ChevronRight className="h-3.5 w-3.5 text-muted-foreground" />
                    </div>
                  </td>
                </tr>
              ))}

              {filteredCustomers.length === 0 && (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-muted-foreground">
                    No customer profiles found. When a lead is won or you create a customer, it will appear here.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Customer Quick Detail Drawer/Modal */}
      {selectedCustomer && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-navy-950/80 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-xl shadow-2xl max-w-2xl w-full p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div>
                <span className="font-mono text-xs text-solar-400 font-bold">{selectedCustomer.customerNumber}</span>
                <h3 className="text-base font-bold text-foreground">{selectedCustomer.name}</h3>
                {selectedCustomer.companyName && (
                  <p className="text-xs text-muted-foreground">{selectedCustomer.companyName}</p>
                )}
              </div>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary transition-colors"
              >
                ✕
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 text-xs">
              <div className="bg-secondary/30 p-3 rounded-lg border border-border/60 space-y-1.5">
                <span className="text-[10px] font-bold text-solar-400 uppercase">Billing Address</span>
                <p className="text-foreground">{selectedCustomer.billingAddress?.street}</p>
                <p className="text-muted-foreground">
                  {selectedCustomer.billingAddress?.city}, {selectedCustomer.billingAddress?.state} - {selectedCustomer.billingAddress?.pincode}
                </p>
              </div>

              <div className="bg-secondary/30 p-3 rounded-lg border border-border/60 space-y-1.5">
                <span className="text-[10px] font-bold text-solar-400 uppercase">Shipping / Site Address</span>
                <p className="text-foreground">{selectedCustomer.shippingAddress?.street}</p>
                <p className="text-muted-foreground">
                  {selectedCustomer.shippingAddress?.city}, {selectedCustomer.shippingAddress?.state} - {selectedCustomer.shippingAddress?.pincode}
                </p>
              </div>
            </div>

            <div className="bg-secondary/30 p-3 rounded-lg border border-border/60 space-y-2 text-xs">
              <span className="text-[10px] font-bold text-solar-400 uppercase">Tax & Compliance</span>
              <div className="grid grid-cols-2 gap-2 font-mono">
                <div>GSTIN: <span className="text-foreground">{selectedCustomer.gstin || 'Not Provided'}</span></div>
                <div>PAN: <span className="text-foreground">{selectedCustomer.pan || 'Not Provided'}</span></div>
              </div>
              {selectedCustomer.notes && (
                <div className="pt-2 border-t border-border/40 text-[11px] text-muted-foreground">
                  Notes: {selectedCustomer.notes}
                </div>
              )}
            </div>

            {/* Linked Entities Quick Access Bar */}
            <div className="p-3 rounded-lg bg-navy-900 border border-border text-xs space-y-2">
              <span className="text-[10px] font-bold text-muted-foreground uppercase">
                Enterprise Commercial Relations
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-6 gap-2 text-center text-[11px]">
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Leads</span>
                  <span className="text-[10px] text-blue-400">Linked</span>
                </div>
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Opportunities</span>
                  <span className="text-[10px] text-indigo-400">Available</span>
                </div>
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Quotations</span>
                  <span className="text-[10px] text-muted-foreground">Ready</span>
                </div>
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Sales Orders</span>
                  <span className="text-[10px] text-muted-foreground">Ready</span>
                </div>
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Invoices</span>
                  <span className="text-[10px] text-muted-foreground">Ready</span>
                </div>
                <div className="p-2 rounded bg-card border border-border/80">
                  <span className="block font-bold text-foreground">Payments</span>
                  <span className="text-[10px] text-muted-foreground">Ready</span>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-border">
              <button
                onClick={() => {
                  setEditingCustomer(selectedCustomer);
                  setSelectedCustomer(null);
                  setIsModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded bg-solar-500 text-navy-950 font-bold text-xs hover:bg-solar-400"
              >
                Edit Profile
              </button>
              <button
                onClick={() => setSelectedCustomer(null)}
                className="px-3.5 py-1.5 rounded bg-secondary text-foreground text-xs hover:bg-secondary/80"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Customer Create/Edit Modal */}
      {isModalOpen && (
        <CustomerModal
          isOpen={true}
          onClose={() => setIsModalOpen(false)}
          onSuccess={() => {
            onRefresh();
            setIsModalOpen(false);
          }}
          organizationId={organizationId}
          currentUser={currentUser}
          teamMembers={teamMembers}
          initialData={editingCustomer}
        />
      )}
    </div>
  );
};
