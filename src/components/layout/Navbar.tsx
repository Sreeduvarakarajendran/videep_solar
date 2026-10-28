import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { authService } from '@/services/authService';
import { NotificationBell } from '@/components/notifications/NotificationBell';
import { 
  Wifi, 
  WifiOff, 
  LogOut, 
  Building2, 
  UserCircle2, 
  Minus, 
  Square, 
  X
} from 'lucide-react';

export const Navbar: React.FC = () => {
  const { profile, organization, reset } = useAuthStore();
  const { isOnline } = useUIStore();
  const navigate = useNavigate();

  const handleSignOut = async () => {
    try {
      await authService.logout();
      reset();
      navigate('/login');
    } catch (err) {
      console.error('Sign out error:', err);
    }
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
    <header className="h-16 border-b border-slate-200 bg-white px-5 flex items-center justify-between select-none shadow-xs">
      {/* Organization and Tenant Indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs font-semibold text-navy-900">
          <Building2 className="h-3.5 w-3.5 text-solar-500" />
          <span>{organization?.name || 'Videep Solar Systems'}</span>
          <span className="text-[10px] uppercase tracking-wider px-2 py-0.5 rounded-full bg-navy-900 text-solar-400 font-bold ml-1">
            {profile?.role || 'ADMIN'}
          </span>
        </div>

        {/* Desktop Connectivity Status */}
        <div className={`flex items-center gap-1.5 text-xs px-2.5 py-1 rounded-full font-semibold ${
          isOnline 
            ? 'text-emerald-700 bg-emerald-50 border border-emerald-200' 
            : 'text-amber-800 bg-amber-50 border border-amber-300'
        }`}>
          {isOnline ? (
            <>
              <Wifi className="h-3.5 w-3.5 text-emerald-600" />
              <span>Online</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3.5 w-3.5 text-amber-600" />
              <span>Offline Cache Active</span>
            </>
          )}
        </div>
      </div>

      {/* User Actions & Electron Controls */}
      <div className="flex items-center gap-3">
        {/* Real-time Notification Bell */}
        <NotificationBell />

        {/* User Profile Pill */}
        <Link
          to="/profile"
          className="flex items-center gap-2 text-xs text-navy-900 bg-slate-50 hover:bg-slate-100 px-3 py-1.5 rounded-lg border border-slate-200 transition-colors"
          title="Manage Your Profile"
        >
          <UserCircle2 className="h-4 w-4 text-solar-600" />
          <span className="font-semibold">{profile?.name || 'Staff User'}</span>
        </Link>

        {/* Logout Button */}
        <button
          onClick={handleSignOut}
          title="Sign Out"
          className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg text-slate-600 hover:text-rose-600 hover:bg-rose-50 border border-slate-200 transition-colors cursor-pointer"
        >
          <LogOut className="h-3.5 w-3.5" />
          <span>Logout</span>
        </button>

        {/* Windows Desktop Native Controls if running in Electron */}
        {window.electronAPI && (
          <div className="flex items-center ml-2 border-l border-slate-200 pl-2 gap-1">
            <button
              onClick={handleMinimize}
              className="h-8 w-8 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition-colors cursor-pointer"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleMaximize}
              className="h-8 w-8 rounded flex items-center justify-center text-slate-500 hover:bg-slate-100 hover:text-navy-900 transition-colors cursor-pointer"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              onClick={handleClose}
              className="h-8 w-8 rounded flex items-center justify-center text-slate-500 hover:bg-rose-600 hover:text-white transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
