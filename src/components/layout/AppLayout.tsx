import React from 'react';
import { Outlet, Link } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Navbar } from './Navbar';
import { ChangePasswordModal } from '@/features/auth/components/ChangePasswordModal';
import { UpdateNotificationBanner } from './UpdateNotificationBanner';

export const AppLayout: React.FC = () => {
  return (
    <div className="flex h-screen w-screen overflow-hidden bg-slate-50 text-slate-800 select-none">
      {/* Non-dismissible First-Login Password Change Modal */}
      <ChangePasswordModal />
      {/* Electron Desktop Auto-Update Notification */}
      <UpdateNotificationBanner />

      {/* Main Workspace: Sidebar on left, Content on right */}
      <Sidebar />
      <div className="flex flex-col flex-1 min-w-0 overflow-hidden">
        <Navbar />
        <main className="flex-1 overflow-y-auto bg-[#f8fafc] flex flex-col min-h-0">
          <div className="flex-1">
            <Outlet />
          </div>
          <footer className="py-2.5 px-6 border-t border-slate-200/80 bg-white/70 text-xs text-slate-500 flex flex-wrap items-center justify-between gap-3 print:hidden shrink-0">
            <span className="text-[11px] text-slate-400">
              © {new Date().getFullYear()} VIDEEP SOLAR SYSTEMS • CRM, Inventory & Billing Platform
            </span>
            <div className="flex items-center gap-4 text-xs">
              <Link to="/privacy-policy" className="hover:text-navy-900 hover:underline transition-colors font-medium">
                Privacy Policy
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/terms-of-service" className="hover:text-navy-900 hover:underline transition-colors font-medium">
                Terms of Service
              </Link>
              <span className="text-slate-300">•</span>
              <Link to="/delete-account" className="hover:text-navy-900 hover:underline transition-colors font-medium">
                Account Deletion
              </Link>
            </div>
          </footer>
        </main>
      </div>
    </div>
  );
};
