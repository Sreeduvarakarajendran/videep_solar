import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { authService } from '@/services/authService';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { 
  Search, 
  Plus, 
  ChevronDown, 
  Minus, 
  Square, 
  X,
  Sun,
  FileText,
  Users,
  ShoppingBag,
  Receipt,
  Boxes,
  HelpCircle,
  LogOut
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { profile, organization } = useAuthStore();
  const { isOnline } = useUIStore();
  const navigate = useNavigate();

  const [searchQuery, setSearchQuery] = useState('');
  const [isNewMenuOpen, setIsNewMenuOpen] = useState(false);
  const [selectedBranch, setSelectedBranch] = useState('All Branches');
  const [isBranchMenuOpen, setIsBranchMenuOpen] = useState(false);

  const branchMenuRef = useRef<HTMLDivElement>(null);
  const newMenuRef = useRef<HTMLDivElement>(null);

  // Close menus when clicking outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (branchMenuRef.current && !branchMenuRef.current.contains(event.target as Node)) {
        setIsBranchMenuOpen(false);
      }
      if (newMenuRef.current && !newMenuRef.current.contains(event.target as Node)) {
        setIsNewMenuOpen(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const userName = profile?.displayName || profile?.name || profile?.email?.split('@')[0] || 'User';
  const userInitial = userName.charAt(0).toUpperCase();
  const userRole = profile?.role || 'ADMIN';
  const orgName = organization?.name || 'Videep Solar';

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    navigate(`/crm/leads?search=${encodeURIComponent(searchQuery.trim())}`);
  };

  const handleMinimize = () => {
    if (window.electronAPI) window.electronAPI.minimizeWindow();
  };

  const handleMaximize = () => {
    if (window.electronAPI) window.electronAPI.maximizeWindow();
  };

  const handleClose = () => {
    if (window.electronAPI) window.electronAPI.closeWindow();
  };

  return (
    <header className="h-11 border-b border-slate-200 bg-white px-3 flex items-center justify-between select-none shadow-2xs z-20 gap-3">
      {/* Left: Branch Selector & System Status */}
      <div className="flex items-center gap-2 shrink-0">
        {/* Branch Selector Dropdown */}
        <div className="relative" ref={branchMenuRef}>
          <button
            onClick={() => setIsBranchMenuOpen(!isBranchMenuOpen)}
            className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-50 hover:bg-slate-100 border border-slate-200/90 text-[11px] font-semibold text-slate-800 transition-colors cursor-pointer"
          >
            <Sun className="h-3.5 w-3.5 text-amber-500 fill-amber-500 shrink-0" />
            <span className="truncate max-w-[110px] sm:max-w-[150px]">{orgName} - {selectedBranch}</span>
            <ChevronDown className="h-3 w-3 text-slate-400 shrink-0" />
          </button>

          {isBranchMenuOpen && (
            <div className="absolute left-0 mt-1 w-48 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-30 text-xs">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100">
                Operating Branch
              </div>
              {['All Branches', 'Ahmedabad Central', 'Surat Depot', 'Vadodara Project Site'].map((b) => (
                <button
                  key={b}
                  onClick={() => {
                    setSelectedBranch(b);
                    setIsBranchMenuOpen(false);
                  }}
                  className={`w-full text-left px-3 py-1.5 text-xs hover:bg-slate-50 flex items-center justify-between ${
                    selectedBranch === b ? 'font-bold text-amber-600 bg-amber-50/50' : 'text-slate-700'
                  }`}
                >
                  <span>{b}</span>
                  {selectedBranch === b && <span className="w-1.5 h-1.5 rounded-full bg-amber-500" />}
                </button>
              ))}
            </div>
          )}
        </div>

        {/* System Online Status Indicator */}
        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border shrink-0 ${
          isOnline ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'
        }`}>
          <span className={`w-1.5 h-1.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-rose-500'}`} />
          {isOnline ? 'Online' : 'Offline'}
        </span>
      </div>

      {/* Center: Global Search Bar */}
      <form onSubmit={handleSearchSubmit} className="flex-1 min-w-[120px] max-w-xl mx-2">
        <div className="relative flex items-center">
          <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search leads, quotes, inventory, invoices..."
            className="w-full h-8 pl-8 pr-12 text-xs bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 rounded-md text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-1 focus:ring-amber-500/50 focus:border-amber-500 transition-all shadow-2xs"
          />
          <kbd className="absolute right-2 px-1.5 py-0.5 text-[9px] font-semibold text-slate-400 bg-white border border-slate-200 rounded shadow-2xs hidden sm:inline-block">
            ⌘ K
          </kbd>
        </div>
      </form>

      {/* Right: Quick Action Dropdown, Clock, Notifications & User Avatar */}
      <div className="flex items-center gap-2 shrink-0">
        {/* + New Quick Action Dropdown */}
        <div className="relative" ref={newMenuRef}>
          <button
            onClick={() => setIsNewMenuOpen(!isNewMenuOpen)}
            className="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white hover:bg-slate-50 border border-slate-200 text-xs font-bold text-slate-800 shadow-2xs transition-colors cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5 text-amber-600 stroke-[2.5]" />
            <span>New</span>
            <ChevronDown className="h-3 w-3 text-slate-400" />
          </button>

          {isNewMenuOpen && (
            <div className="absolute right-0 mt-1 w-44 bg-white border border-slate-200 rounded-lg shadow-xl py-1 z-30 text-xs">
              <Link
                to="/crm/leads?action=new"
                onClick={() => setIsNewMenuOpen(false)}
                className="px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <Users className="h-3.5 w-3.5 text-blue-500" />
                <span>New Lead</span>
              </Link>
              <Link
                to="/quotations?action=new"
                onClick={() => setIsNewMenuOpen(false)}
                className="px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <FileText className="h-3.5 w-3.5 text-amber-500" />
                <span>New Quotation</span>
              </Link>
              <Link
                to="/sales-orders?action=new"
                onClick={() => setIsNewMenuOpen(false)}
                className="px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <ShoppingBag className="h-3.5 w-3.5 text-indigo-500" />
                <span>New Sales Order</span>
              </Link>
              <Link
                to="/billing/invoices?action=new"
                onClick={() => setIsNewMenuOpen(false)}
                className="px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <Receipt className="h-3.5 w-3.5 text-purple-500" />
                <span>New Invoice</span>
              </Link>
              <Link
                to="/inventory?action=new"
                onClick={() => setIsNewMenuOpen(false)}
                className="px-3 py-1.5 hover:bg-slate-50 flex items-center gap-2 text-slate-700 font-medium"
              >
                <Boxes className="h-3.5 w-3.5 text-teal-500" />
                <span>New Stock Item</span>
              </Link>
            </div>
          )}
        </div>

        {/* Help Circle Icon */}
        <button
          onClick={() => alert('Videep Solar Systems Enterprise v1.0.0\nKeyboard Shortcut: ⌘ K to Search\nContact Support: support@videepsolar.com')}
          className="p-1 rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Help & System Info"
        >
          <HelpCircle className="h-4 w-4" />
        </button>

        {/* Notification Bell with Badge */}
        <NotificationBell />

        {/* User Profile Pill */}
        <Link
          to="/profile"
          className="flex items-center gap-1.5 px-2 py-0.5 rounded-md hover:bg-slate-100 border border-slate-200 text-xs transition-colors shrink-0"
          title="Account Profile"
        >
          <div className="w-5 h-5 rounded-full bg-amber-500 text-white flex items-center justify-center text-[10px] font-bold shrink-0">
            {userInitial}
          </div>
          <span className="font-semibold text-slate-800 text-[11px] truncate max-w-[80px] sm:max-w-[120px]">
            {userName}
          </span>
          <span className="text-[9px] font-bold text-amber-700 bg-amber-100 px-1 rounded uppercase tracking-wider shrink-0">
            {userRole}
          </span>
        </Link>

        {/* Log Out Button */}
        <button
          onClick={async () => {
            if (window.confirm('Log out of Videep Solar Systems?')) {
              await authService.logout();
              navigate('/login');
            }
          }}
          className="p-1 rounded text-slate-400 hover:text-rose-600 hover:bg-slate-100 transition-colors cursor-pointer"
          title="Sign Out"
        >
          <LogOut className="h-3.5 w-3.5" />
        </button>

        {/* Electron Window Native Controls */}
        {window.electronAPI && (
          <div className="flex items-center border-l border-slate-200 pl-1.5 gap-0.5">
            <button
              onClick={handleMinimize}
              className="h-6 w-6 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Minus className="h-3 w-3" />
            </button>
            <button
              onClick={handleMaximize}
              className="h-6 w-6 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Square className="h-2.5 w-2.5" />
            </button>
            <button
              onClick={handleClose}
              className="h-6 w-6 rounded flex items-center justify-center text-slate-500 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3 w-3" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
