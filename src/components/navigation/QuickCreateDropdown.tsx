import React, { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Plus,
  Users,
  FileText,
  Boxes,
  Receipt,
  CreditCard,
  ChevronDown
} from 'lucide-react';

export const QuickCreateDropdown: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [isOpen]);

  const handleAction = (path: string) => {
    setIsOpen(false);
    navigate(path);
  };

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 hover:bg-amber-100 active:bg-amber-200 text-amber-900 border border-amber-300 font-bold text-xs shadow-xs transition-all cursor-pointer"
        title="Quick Create (Alt + N)"
      >
        <Plus className="h-3.5 w-3.5 stroke-[2.5] text-amber-600" />
        <span>New</span>
        <ChevronDown className={`h-3 w-3 text-amber-700 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''}`} />
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-64 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-40 animate-in fade-in zoom-in-95 duration-150">
          <div className="px-3 py-1.5 border-b border-slate-100 flex items-center justify-between">
            <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
              Quick Create
            </span>
            <span className="text-[10px] font-medium text-solar-600">1-Click Fast Actions</span>
          </div>

          <div className="py-1">
            <button
              onClick={() => handleAction('/crm/leads?action=new')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Users className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">New CRM Lead</div>
                <div className="text-[10px] text-slate-400 truncate">Register fresh solar inquiry</div>
              </div>
            </button>

            <button
              onClick={() => handleAction('/quotations?action=new')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-solar-50 text-solar-600 flex items-center justify-center shrink-0">
                <FileText className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">New Quotation</div>
                <div className="text-[10px] text-slate-400 truncate">Calculate rooftop PV pricing</div>
              </div>
            </button>

            <button
              onClick={() => handleAction('/inventory?action=new-product')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Boxes className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">Add Inventory Product</div>
                <div className="text-[10px] text-slate-400 truncate">Panels, Inverters, BOS SKUs</div>
              </div>
            </button>

            <button
              onClick={() => handleAction('/inventory?action=inward')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Boxes className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">Record Stock Inward</div>
                <div className="text-[10px] text-slate-400 truncate">Receive supplier shipment / GRN</div>
              </div>
            </button>

            <button
              onClick={() => handleAction('/billing/invoices?action=new')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-purple-50 text-purple-600 flex items-center justify-center shrink-0">
                <Receipt className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">Create Tax Invoice</div>
                <div className="text-[10px] text-slate-400 truncate">Split-tax solar GST invoice</div>
              </div>
            </button>

            <button
              onClick={() => handleAction('/billing/payments?action=new')}
              className="w-full flex items-center gap-2.5 px-3 py-2 text-xs text-left text-slate-700 hover:text-navy-900 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <div className="h-7 w-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                <CreditCard className="h-3.5 w-3.5" />
              </div>
              <div className="min-w-0">
                <div className="font-semibold text-navy-900">Record Payment</div>
                <div className="text-[10px] text-slate-400 truncate">Log NEFT, UPI, Cheque receipt</div>
              </div>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
