import React from 'react';
import { NavLink } from 'react-router-dom';
import { 
  SunMedium, 
  LayoutDashboard, 
  Users, 
  FileText, 
  ShoppingBag, 
  Boxes, 
  Truck, 
  Receipt, 
  CreditCard, 
  BarChart3, 
  ShieldCheck, 
  Settings,
  ChevronLeft,
  ChevronRight
} from 'lucide-react';
import { useUIStore } from '@/stores/useUIStore';
import { useAuthStore } from '@/stores/useAuthStore';
import { PermissionKey } from '@/types';

interface NavItem {
  label: string;
  path: string;
  icon: React.ComponentType<{ className?: string }>;
  permission?: PermissionKey;
}

export const Sidebar: React.FC = () => {
  const { sidebarCollapsed, toggleSidebar } = useUIStore();
  const { hasPermission } = useAuthStore();

  const navItems: NavItem[] = [
    { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard },
    { label: 'CRM & Leads', path: '/crm/leads', icon: Users, permission: 'CRM_LEADS_VIEW' },
    { label: 'Quotations', path: '/quotations', icon: FileText, permission: 'QUOTE_CREATE' },
    { label: 'Sales Orders', path: '/sales-orders', icon: ShoppingBag, permission: 'ORDER_CONFIRM' },
    { label: 'Inventory', path: '/inventory', icon: Boxes, permission: 'INV_STOCK_VIEW' },
    { label: 'Dispatch', path: '/dispatch', icon: Truck, permission: 'DISPATCH_CREATE' },
    { label: 'Invoices', path: '/billing/invoices', icon: Receipt, permission: 'BILLING_VIEW' },
    { label: 'Payments', path: '/billing/payments', icon: CreditCard, permission: 'PAYMENT_RECORD' },
    { label: 'Reports', path: '/reports', icon: BarChart3, permission: 'REPORTS_EXPORT' },
    { label: 'Audit Trail', path: '/audit-logs', icon: ShieldCheck, permission: 'AUDIT_LOG_VIEW' },
    { label: 'Settings', path: '/settings', icon: Settings, permission: 'SETTINGS_MANAGE' },
  ];

  return (
    <aside className={`h-screen border-r border-border bg-card/80 backdrop-blur-xl transition-all duration-300 flex flex-col z-20 ${
      sidebarCollapsed ? 'w-16' : 'w-64'
    }`}>
      {/* Brand Header */}
      <div className="h-14 border-b border-border flex items-center justify-between px-3.5">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="h-9 w-9 rounded-xl bg-gradient-to-tr from-amber-600 via-amber-500 to-yellow-400 flex items-center justify-center shadow-md shadow-amber-500/20 shrink-0">
            <SunMedium className="h-5 w-5 text-slate-950 font-bold" />
          </div>
          {!sidebarCollapsed && (
            <div className="flex flex-col min-w-0">
              <span className="text-sm font-bold tracking-tight text-white truncate">
                VIDEEP SOLAR
              </span>
              <span className="text-[10px] text-solar-400 font-semibold tracking-wider uppercase">
                Enterprise Suite
              </span>
            </div>
          )}
        </div>

        <button
          onClick={toggleSidebar}
          className="text-muted-foreground hover:text-foreground p-1 rounded-md hover:bg-secondary transition-colors"
        >
          {sidebarCollapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
        </button>
      </div>

      {/* Nav List */}
      <nav className="flex-1 overflow-y-auto py-3 px-2 space-y-1">
        {navItems.map((item) => {
          // If item requires permission, check RBAC
          if (item.permission && !hasPermission(item.permission)) {
            return null;
          }

          const Icon = item.icon;
          return (
            <NavLink
              key={item.path}
              to={item.path}
              className={({ isActive }) =>
                `flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-all ${
                  isActive
                    ? 'bg-solar-500/15 text-solar-400 font-semibold border border-solar-500/30 shadow-sm'
                    : 'text-muted-foreground hover:text-foreground hover:bg-secondary/60'
                } ${sidebarCollapsed ? 'justify-center px-0' : ''}`
              }
              title={sidebarCollapsed ? item.label : undefined}
            >
              <Icon className="h-4 w-4 shrink-0" />
              {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
            </NavLink>
          );
        })}
      </nav>

      {/* Footer Info */}
      {!sidebarCollapsed && (
        <div className="p-3 border-t border-border/60 text-[11px] text-muted-foreground">
          <p className="font-medium text-foreground">Videep Solar v1.0.0</p>
          <p className="text-[10px] text-muted-foreground/70">Windows Desktop Edition</p>
        </div>
      )}
    </aside>
  );
};
