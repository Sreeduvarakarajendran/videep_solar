import React, { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { useUIStore } from '@/stores/useUIStore';
import {
  Search,
  LayoutDashboard,
  Users,
  FileText,
  ShoppingBag,
  Boxes,
  Truck,
  Receipt,
  CreditCard,
  BarChart3,
  History,
  Settings,
  ShieldCheck,
  UserCog,
  PlusCircle,
  FileSpreadsheet,
  Sparkles,
  CornerDownLeft,
  X
} from 'lucide-react';

interface PaletteItem {
  id: string;
  title: string;
  subtitle?: string;
  category: 'Navigation' | 'Actions' | 'Workflow';
  icon: React.ComponentType<{ className?: string }>;
  path?: string;
  action?: () => void;
  shortcut?: string;
  keywords?: string[];
}

export const CommandPalette: React.FC = () => {
  const { activeQuickSearch, setActiveQuickSearch } = useUIStore();
  const navigate = useNavigate();
  const [query, setQuery] = useState('');
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLDivElement>(null);

  // Focus input when opened
  useEffect(() => {
    if (activeQuickSearch) {
      setQuery('');
      setSelectedIndex(0);
      setTimeout(() => {
        inputRef.current?.focus();
      }, 50);
    }
  }, [activeQuickSearch]);

  const items: PaletteItem[] = useMemo(() => {
    const list: PaletteItem[] = [
      // Quick Actions
      {
        id: 'act-new-lead',
        title: 'New CRM Lead',
        subtitle: 'Capture fresh solar inquiry or prospect details',
        category: 'Actions',
        icon: PlusCircle,
        path: '/crm/leads?action=new',
        keywords: ['lead', 'customer', 'prospect', 'inquiry', 'add', 'create', 'new'],
      },
      {
        id: 'act-new-quote',
        title: 'New Solar Quotation',
        subtitle: 'Design rooftop PV system & generate quote',
        category: 'Actions',
        icon: FileText,
        path: '/quotations?action=new',
        keywords: ['quote', 'quotation', 'proposal', 'solar', 'pv', 'estimate', 'create'],
      },
      {
        id: 'act-new-product',
        title: 'Add Inventory Product',
        subtitle: 'Register new solar panels, inverters or BOS item',
        category: 'Actions',
        icon: Boxes,
        path: '/inventory?action=new-product',
        keywords: ['inventory', 'product', 'panel', 'inverter', 'bos', 'sku', 'stock', 'add'],
      },
      {
        id: 'act-stock-inward',
        title: 'Record Stock Inward',
        subtitle: 'Receive warehouse inventory delivery with GRN',
        category: 'Actions',
        icon: Boxes,
        path: '/inventory?action=inward',
        keywords: ['inward', 'grn', 'stock', 'warehouse', 'receive', 'delivery'],
      },
      {
        id: 'act-new-invoice',
        title: 'Create Tax Invoice',
        subtitle: 'Generate compliant split-GST solar tax invoice',
        category: 'Actions',
        icon: Receipt,
        path: '/billing/invoices?action=new',
        keywords: ['invoice', 'billing', 'bill', 'tax', 'gst', 'payment', 'create'],
      },
      {
        id: 'act-record-payment',
        title: 'Record Customer Payment',
        subtitle: 'Log NEFT/RTGS, UPI, cheque or bank collection',
        category: 'Actions',
        icon: CreditCard,
        path: '/billing/payments?action=new',
        keywords: ['payment', 'receipt', 'collect', 'money', 'bank', 'cheque', 'upi'],
      },
      {
        id: 'act-import-leads',
        title: 'Import Leads from Excel',
        subtitle: 'Bulk upload .xlsx or .csv leads with dual-team assignment',
        category: 'Actions',
        icon: FileSpreadsheet,
        path: '/crm/leads?action=import',
        keywords: ['import', 'excel', 'xlsx', 'csv', 'upload', 'leads', 'bulk'],
      },

      // Navigation Pages
      {
        id: 'nav-dashboard',
        title: 'Executive Dashboard',
        subtitle: 'Live solar metrics, pipeline KPIs & analytics',
        category: 'Navigation',
        icon: LayoutDashboard,
        path: '/dashboard',
        shortcut: 'G D',
        keywords: ['dashboard', 'home', 'kpi', 'metrics', 'analytics', 'overview'],
      },
      {
        id: 'nav-crm',
        title: 'CRM & Lead Management',
        subtitle: 'Leads pipeline, customer records & follow-up queue',
        category: 'Navigation',
        icon: Users,
        path: '/crm/leads',
        shortcut: 'G L',
        keywords: ['crm', 'leads', 'pipeline', 'customers', 'followup', 'calls'],
      },
      {
        id: 'nav-quotations',
        title: 'Solar Quotations & Proposals',
        subtitle: 'BOM pricing, GST split, subsidy & WhatsApp dispatch',
        category: 'Navigation',
        icon: FileText,
        path: '/quotations',
        shortcut: 'G Q',
        keywords: ['quotes', 'quotations', 'pricing', 'subsidy', 'proposals'],
      },
      {
        id: 'nav-sales-orders',
        title: 'Sales Orders & Bookings',
        subtitle: 'Confirmed project orders & stock reservations',
        category: 'Navigation',
        icon: ShoppingBag,
        path: '/sales-orders',
        shortcut: 'G S',
        keywords: ['orders', 'sales', 'contracts', 'projects', 'booking'],
      },
      {
        id: 'nav-inventory',
        title: 'Inventory & Warehouses',
        subtitle: 'Multi-location physical stock, serial numbers & reserves',
        category: 'Navigation',
        icon: Boxes,
        path: '/inventory',
        shortcut: 'G I',
        keywords: ['inventory', 'stock', 'warehouse', 'panels', 'inverters', 'materials'],
      },
      {
        id: 'nav-dispatch',
        title: 'Dispatch & Logistics',
        subtitle: 'Delivery challans, gate passes & field dispatch',
        category: 'Navigation',
        icon: Truck,
        path: '/dispatch',
        keywords: ['dispatch', 'delivery', 'transport', 'shipping', 'challan'],
      },
      {
        id: 'nav-invoices',
        title: 'Invoices & Billing',
        subtitle: '70/30 split tax invoices & customer outstanding',
        category: 'Navigation',
        icon: Receipt,
        path: '/billing/invoices',
        shortcut: 'G B',
        keywords: ['invoices', 'billing', 'gst', 'accounts', 'outstanding'],
      },
      {
        id: 'nav-payments',
        title: 'Payments & Collections',
        subtitle: 'Money receipts, bank reconciliation & ledger',
        category: 'Navigation',
        icon: CreditCard,
        path: '/billing/payments',
        shortcut: 'G P',
        keywords: ['payments', 'collections', 'receipts', 'finance'],
      },
      {
        id: 'nav-reports',
        title: 'Reports & Business Analytics',
        subtitle: 'Sales pipeline, inventory aging & financial exports',
        category: 'Navigation',
        icon: BarChart3,
        path: '/reports',
        shortcut: 'G R',
        keywords: ['reports', 'analytics', 'export', 'charts', 'revenue'],
      },
      {
        id: 'nav-audit',
        title: 'Audit Trail Logs',
        subtitle: 'Security event logs, user activities & compliance',
        category: 'Navigation',
        icon: History,
        path: '/audit-logs',
        keywords: ['audit', 'logs', 'security', 'compliance', 'history'],
      },
      {
        id: 'nav-team',
        title: 'Team Members & IAM',
        subtitle: 'Staff user accounts, departments & access status',
        category: 'Navigation',
        icon: UserCog,
        path: '/users',
        keywords: ['users', 'staff', 'employees', 'team', 'members'],
      },
      {
        id: 'nav-roles',
        title: 'Roles & Permission Matrix',
        subtitle: 'RBAC policies, granular permissions & assignments',
        category: 'Navigation',
        icon: ShieldCheck,
        path: '/roles',
        keywords: ['roles', 'permissions', 'access', 'security', 'matrix'],
      },
      {
        id: 'nav-settings',
        title: 'Company & System Settings',
        subtitle: 'Organization profile, GSTIN, bank accounts & defaults',
        category: 'Navigation',
        icon: Settings,
        path: '/settings',
        keywords: ['settings', 'configuration', 'company', 'organization', 'gst'],
      },
    ];

    return list;
  }, []);

  const filteredItems = useMemo(() => {
    if (!query.trim()) return items;
    const cleanQuery = query.toLowerCase().trim();

    return items.filter((item) => {
      const matchTitle = item.title.toLowerCase().includes(cleanQuery);
      const matchSub = item.subtitle?.toLowerCase().includes(cleanQuery) ?? false;
      const matchCategory = item.category.toLowerCase().includes(cleanQuery);
      const matchKeywords = item.keywords?.some((k) => k.toLowerCase().includes(cleanQuery)) ?? false;
      return matchTitle || matchSub || matchCategory || matchKeywords;
    });
  }, [items, query]);

  useEffect(() => {
    setSelectedIndex(0);
  }, [filteredItems]);

  const handleSelect = (item: PaletteItem) => {
    setActiveQuickSearch(false);
    if (item.action) {
      item.action();
    } else if (item.path) {
      navigate(item.path);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev < filteredItems.length - 1 ? prev + 1 : 0));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setSelectedIndex((prev) => (prev > 0 ? prev - 1 : filteredItems.length - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      if (filteredItems[selectedIndex]) {
        handleSelect(filteredItems[selectedIndex]);
      }
    } else if (e.key === 'Escape') {
      e.preventDefault();
      setActiveQuickSearch(false);
    }
  };

  if (!activeQuickSearch) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] bg-slate-900/40 backdrop-blur-xs p-4 select-none animate-in fade-in duration-200"
      onClick={() => setActiveQuickSearch(false)}
    >
      <div
        className="w-full max-w-2xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[75vh] animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        {/* Search Input Bar */}
        <div className="flex items-center gap-3 px-4 py-3.5 border-b border-slate-100 bg-slate-50/50">
          <Search className="h-5 w-5 text-solar-500 shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Type a command or search anything... (e.g. 'new lead', 'inventory', 'quotes')"
            className="flex-1 bg-transparent text-sm text-navy-950 placeholder:text-slate-400 focus:outline-none font-medium"
          />
          {query ? (
            <button
              onClick={() => setQuery('')}
              className="p-1 rounded-md text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 transition-colors cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          ) : (
            <kbd className="hidden sm:inline-flex items-center gap-1 px-2 py-0.5 text-[10px] font-semibold text-slate-500 bg-slate-100 border border-slate-200 rounded">
              ESC
            </kbd>
          )}
        </div>

        {/* Results List */}
        <div
          ref={listRef}
          className="flex-1 overflow-y-auto p-2 space-y-1 divide-y divide-slate-50"
        >
          {filteredItems.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs flex flex-col items-center gap-2">
              <Search className="h-8 w-8 text-slate-300 stroke-1" />
              <p className="font-semibold text-slate-600">No matching commands or pages found</p>
              <p className="text-[11px] text-slate-400">Try searching for &quot;lead&quot;, &quot;quotation&quot;, &quot;invoice&quot;, or &quot;inventory&quot;.</p>
            </div>
          ) : (
            filteredItems.map((item, index) => {
              const Icon = item.icon;
              const isSelected = index === selectedIndex;

              return (
                <div
                  key={item.id}
                  onClick={() => handleSelect(item)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  className={`group flex items-center justify-between px-3.5 py-2.5 rounded-xl cursor-pointer transition-all ${
                    isSelected
                      ? 'bg-solar-50 border border-solar-200/80 text-navy-950 shadow-xs'
                      : 'hover:bg-slate-50 text-slate-700 border border-transparent'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div
                      className={`h-9 w-9 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                        item.category === 'Actions'
                          ? isSelected
                            ? 'bg-solar-500 text-navy-950 font-bold'
                            : 'bg-solar-100 text-solar-800'
                          : isSelected
                          ? 'bg-navy-900 text-solar-400'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </div>

                    <div className="flex flex-col min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold truncate text-navy-900">
                          {item.title}
                        </span>
                        <span
                          className={`text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded ${
                            item.category === 'Actions'
                              ? 'bg-amber-100 text-amber-800'
                              : 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {item.category}
                        </span>
                      </div>
                      {item.subtitle && (
                        <span className="text-[11px] text-slate-500 truncate mt-0.5 font-normal">
                          {item.subtitle}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 ml-3">
                    {item.shortcut && (
                      <kbd className="hidden sm:inline-block px-2 py-0.5 text-[10px] font-mono text-slate-500 bg-slate-100 border border-slate-200 rounded">
                        {item.shortcut}
                      </kbd>
                    )}
                    {isSelected && (
                      <CornerDownLeft className="h-4 w-4 text-solar-600 animate-in fade-in" />
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer info bar */}
        <div className="px-4 py-2.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono shadow-2xs">↑↓</kbd> Navigate
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono shadow-2xs">↵</kbd> Select
            </span>
            <span className="flex items-center gap-1">
              <kbd className="px-1.5 py-0.5 text-[10px] bg-white border border-slate-200 rounded font-mono shadow-2xs">ESC</kbd> Close
            </span>
          </div>
          <span className="font-semibold text-solar-600 flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5" /> Videep Quick Command
          </span>
        </div>
      </div>
    </div>
  );
};
