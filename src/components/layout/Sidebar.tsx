import React from 'react';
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
  Settings,
  ChevronLeft,
  ChevronRight,
  UserCog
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

export const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { hasPermission } = useAuthStore();

  const navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    
    // IAM & Access Control
    { label: 'Team Members', path: '/users', icon: UserCog, permission: 'USER_MANAGE', section: 'IAM' },
    { label: 'Roles & Access', path: '/roles', icon: ShieldCheck, permission: 'SETTINGS_MANAGE', section: 'IAM' },
    { label: 'Permission Matrix', path: '/permissions', icon: Sliders, permission: 'SETTINGS_MANAGE', section: 'IAM' },
    
    // Business Operations
    { label: 'CRM & Leads', path: '/crm/leads', icon: Users, permission: 'CRM_VIEW', section: 'SALES' },
    { label: 'Quotations', path: '/quotations', icon: FileText, permission: 'QUOTATION_VIEW', section: 'SALES' },
    { label: 'Sales Orders', path: '/sales-orders', icon: ShoppingBag, permission: 'SALES_ORDER_VIEW', section: 'SALES' },
    { label: 'Inventory', path: '/inventory', icon: Boxes, permission: 'INVENTORY_VIEW', section: 'INVENTORY' },
    { label: 'Dispatch', path: '/dispatch', icon: Truck, permission: 'INVENTORY_TRANSFER', section: 'INVENTORY' },
    { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'BILLING_VIEW', section: 'FINANCE' },
    { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'PAYMENT_VIEW', section: 'FINANCE' },
    
    // Compliance & System
    { label: 'Reports', path: '/reports', icon: BarChart3, permission: 'REPORT_VIEW', section: 'SYSTEM' },
    { label: 'Audit Trail', path: '/audit-logs', icon: History, permission: 'AUDIT_LOG_VIEW', section: 'SYSTEM' },
    { label: 'Settings', path: '/settings', icon: Settings, permission: 'SETTINGS_MANAGE', section: 'SYSTEM' },
  ];

  return (
    <aside className={`h-screen bg-navy-900 border-r border-navy-800 text-white transition-all duration-300 flex flex-col z-20 select-none shadow-xl ${
      sidebarCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Brand Header */}
      <div className="h-16 border-b border-navy-800 flex items-center justify-between px-3.5 bg-navy-950">
        <div className="flex items-center gap-2 overflow-hidden">
          <div className="bg-white p-1 rounded-lg shrink-0">
            <img 
              src={logoImg} 
              alt="Videep Solar" 
              className="h-8 object-contain"
            />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-xs font-bold tracking-tight text-white uppercase truncate">
                VIDEEP SOLAR
              </span>
              <span className="text-[9px] text-solar-400 font-bold tracking-wider uppercase">
                Enterprise Suite
              </span>
            </div>
          )}
        </div>

        <button
          onClick={toggleSidebar}
          className="text-slate-400 hover:text-white p-1 rounded-md hover:bg-navy-800 transition-colors cursor-pointer"
        >
          {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav Items List */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {navItems.map((item, idx) => {
          if (item.permission && !hasPermission(item.permission)) {
            return null;
          }

          const Icon = item.icon;
          const showSectionHeader = !sidebarCollapsed && item.section && (idx === 0 || navItems[idx - 1]?.section !== item.section);

          return (
            <React.Fragment key={item.path}>
              {showSectionHeader && (
                <div className="pt-3 pb-1 px-3 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                  {item.section}
                </div>
              )}
              <NavLink
                to={item.path}
                className={({ isActive }) =>
                  `flex items-center gap-3 px-3 py-2 rounded-lg text-xs font-semibold transition-all ${
                    isActive
                      ? 'bg-solar-500 text-navy-950 font-bold shadow-md shadow-solar-500/20'
                      : 'text-slate-300 hover:text-white hover:bg-navy-800/80'
                  } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
                }
                title={sidebarCollapsed ? item.label : undefined}
              >
                <Icon className={`h-4 w-4 shrink-0`} />
                {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
              </NavLink>
            </React.Fragment>
          );
        })}
      </nav>

      {/* Footer Info */}
      {!sidebarCollapsed && (
        <div className="p-3 border-t border-navy-800 text-[11px] text-slate-400 bg-navy-950">
          <p className="font-bold text-slate-200">Videep Solar v1.0.0</p>
          <p className="text-[10px] text-slate-500">Windows Desktop Edition</p>
        </div>
      )}
    </aside>
  );
};
