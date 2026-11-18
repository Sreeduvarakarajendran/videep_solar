import React, { useMemo } from 'react';
import { NavLink } from 'react-router-dom';
import logoImg from '@/assets/logo.png';
import { 
  LayoutDashboard, 
  Users, 
  ShieldCheck, 
  Sliders, 
  FileText, 
  ShoppingBag, 
  Boxes, 
  Truck, 
  Receipt, 
  CreditCard, 
  BarChart3, 
  History, 
  UserCheck,
  ChevronLeft,
  ChevronRight,
  Settings
} from 'lucide-react';
import { useUIStore } from '@/stores/useUIStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { PermissionKey } from '@/types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionKey;
  section?: string;
}

const NAV_ITEMS: NavItem[] = [
  // Dashboard (standalone top item)
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },

  // 1. SALES & PIPELINE
  { label: 'CRM & Leads', path: '/crm/leads', icon: Users, permission: 'CRM_VIEW', section: 'SALES & PIPELINE' },
  { label: 'Quotations', path: '/quotations', icon: FileText, permission: 'QUOTATION_VIEW', section: 'SALES & PIPELINE' },
  { label: 'Sales Orders', path: '/sales-orders', icon: ShoppingBag, permission: 'SALES_ORDER_VIEW', section: 'SALES & PIPELINE' },

  // 2. SUPPLY CHAIN
  { label: 'Inventory', path: '/inventory', icon: Boxes, permission: 'INVENTORY_VIEW', section: 'SUPPLY CHAIN' },
  { label: 'Dispatch', path: '/dispatch', icon: Truck, permission: 'INVENTORY_TRANSFER', section: 'SUPPLY CHAIN' },

  // 3. FINANCIALS
  { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'BILLING_VIEW', section: 'FINANCE' },
  { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'PAYMENT_VIEW', section: 'FINANCE' },

  // 4. GOVERNANCE
  { label: 'Reports', path: '/reports', icon: BarChart3, permission: 'REPORT_VIEW', section: 'GOVERNANCE' },
  { label: 'Audit Trail', path: '/audit-logs', icon: History, permission: 'AUDIT_LOG_VIEW', section: 'GOVERNANCE' },

  // 5. ADMINISTRATION
  { label: 'Team Members', path: '/users', icon: UserCheck, permission: 'USER_MANAGE', section: 'ADMINISTRATION' },
  { label: 'Roles & Access', path: '/roles', icon: ShieldCheck, permission: 'SETTINGS_MANAGE', section: 'ADMINISTRATION' },
  { label: 'Permission Matrix', path: '/permissions', icon: Sliders, permission: 'SETTINGS_MANAGE', section: 'ADMINISTRATION' },
  { label: 'Company Settings', path: '/settings', icon: Settings, permission: 'SETTINGS_MANAGE', section: 'ADMINISTRATION' },
];

export const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { profile, hasPermission } = useAuthStore();

  const userName = profile?.displayName || profile?.name || profile?.email?.split('@')[0] || 'User';
  const userInitial = userName.charAt(0).toUpperCase();
  const userRole = profile?.role || 'ADMIN';

  const visibleItems = useMemo(
    () => NAV_ITEMS.filter(item => !item.permission || hasPermission(item.permission)),
    [hasPermission]
  );

  return (
    <aside className={`h-full bg-white border-r border-slate-200 text-slate-700 transition-all duration-300 flex flex-col z-20 select-none ${
      sidebarCollapsed ? 'w-16' : 'w-[195px]'
    }`}>
      {/* Brand Header */}
      <div className={`h-12 border-b border-slate-100 flex items-center justify-between ${sidebarCollapsed ? 'px-2' : 'px-3'} bg-white`}>
        <div className="flex items-center overflow-hidden">
          <img 
            src={logoImg} 
            alt="Videep Solar" 
            className={`${sidebarCollapsed ? 'h-6 max-w-[26px] object-cover object-left' : 'h-[34px] max-w-[118px] object-contain'} w-auto transition-all`}
          />
        </div>

        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-slate-700 p-1 rounded hover:bg-slate-100 transition-colors cursor-pointer shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500"
          title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
        >
          {sidebarCollapsed ? <ChevronRight className="h-3.5 w-3.5" /> : <ChevronLeft className="h-3.5 w-3.5" />}
        </button>
      </div>

      {/* Current User Card */}
      {!sidebarCollapsed && (
        <div className="p-2.5 mx-2 my-2 rounded-lg bg-slate-50 border border-slate-200/80 flex items-center gap-2">
          <div className="w-7 h-7 rounded-full bg-amber-500 text-white flex items-center justify-center text-xs font-bold shrink-0 shadow-xs">
            {userInitial}
          </div>
          <div className="flex flex-col min-w-0 flex-1">
            <span className="text-[11px] font-semibold text-slate-800 truncate leading-tight">
              {userName}
            </span>
            <span className="text-[9px] font-bold text-amber-700 bg-amber-100/90 px-1.5 py-0.2 rounded w-fit uppercase tracking-wider mt-0.5">
              {userRole}
            </span>
          </div>
        </div>
      )}

      {/* Nav Items List */}
      <nav className="flex-1 overflow-y-auto py-1 px-2 space-y-0.5">
        {visibleItems.map((item, idx) => {
          const Icon = item.icon;
          const showSectionHeader = !sidebarCollapsed && item.section && (idx === 0 || visibleItems[idx - 1]?.section !== item.section);

          return (
            <React.Fragment key={item.path}>
              {showSectionHeader && (
                <div className="pt-2.5 pb-1 px-2 text-[9px] font-bold text-slate-400 uppercase tracking-wider">
                  {item.section}
                </div>
              )}
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-2.5 py-1.5 rounded-md text-[11px] font-medium transition-all focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-500 ${
                    isActive
                      ? 'bg-amber-50/80 text-amber-700 font-bold border border-amber-500/40 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
                  } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
                }
                title={sidebarCollapsed ? item.label : undefined}
              >
                {({ isActive }) => (
                  <>
                    <Icon className={`h-3.5 w-3.5 shrink-0 ${
                      isActive ? 'text-amber-600' : 'text-slate-500'
                    }`} />
                    {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                  </>
                )}
              </NavLink>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Sidebar Footer with Live Status */}
      <div className={`border-t border-slate-100 bg-slate-50/50 ${sidebarCollapsed ? 'p-2 flex justify-center' : 'p-2.5 flex items-center justify-between text-[10px] text-slate-500'}`}>
        {!sidebarCollapsed ? (
          <>
            <div>
              <p className="font-semibold text-slate-700 leading-tight">Videep Solar v1.0.0</p>
              <p className="text-[9px] text-slate-400">Enterprise 2.0</p>
            </div>
            <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full text-[9px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
              Live
            </span>
          </>
        ) : (
          <div className="w-6 h-6 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center" title="System Online & Live">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          </div>
        )}
      </div>
    </aside>
  );
};
