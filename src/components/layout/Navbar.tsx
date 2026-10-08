import React from 'react';
import { useAuthStore } from '@/stores/useAuthStore';
import { useUIStore } from '@/stores/useUIStore';
import { signOut } from 'firebase/auth';
import { auth } from '@/lib/firebase';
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

  const handleSignOut = async () => {
    try {
      await signOut(auth);
      reset();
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
    <header className="h-14 border-b border-border bg-card/60 backdrop-blur-md px-4 flex items-center justify-between select-none">
      {/* Organization and Tenant Indicator */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-secondary text-xs font-medium text-foreground">
          <Building2 className="h-3.5 w-3.5 text-solar-400" />
          <span>{organization?.name || 'Videep Solar Systems'}</span>
          <span className="text-[10px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-solar-500/20 text-solar-400 font-bold">
            {profile?.role || 'ADMIN'}
          </span>
        </div>

        {/* Connectivity Status (Critical for Electron Desktop) */}
        <div className={`flex items-center gap-1.5 text-xs px-2 py-0.5 rounded-full font-medium ${
          isOnline 
            ? 'text-emerald-400 bg-emerald-500/10' 
            : 'text-amber-400 bg-amber-500/10 border border-amber-500/30'
        }`}>
          {isOnline ? (
            <>
              <Wifi className="h-3 w-3" />
              <span>Online</span>
            </>
          ) : (
            <>
              <WifiOff className="h-3 w-3" />
              <span>Offline (Cache Active)</span>
            </>
          )}
        </div>
      </div>

      {/* User Actions & Electron Window Controls */}
      <div className="flex items-center gap-3">
        {/* User Pill */}
        <div className="flex items-center gap-2 text-xs text-foreground bg-secondary/50 px-2.5 py-1 rounded-md border border-border/50">
          <UserCircle2 className="h-4 w-4 text-muted-foreground" />
          <span className="font-medium">{profile?.displayName || 'Admin'}</span>
          <button
            onClick={handleSignOut}
            title="Sign Out"
            className="text-muted-foreground hover:text-destructive transition-colors ml-1"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Windows Desktop Native Controls if running in Electron */}
        {window.electronAPI && (
          <div className="flex items-center ml-2 border-l border-border pl-2 gap-1">
            <button
              onClick={handleMinimize}
              className="h-8 w-8 rounded flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Minus className="h-3.5 w-3.5" />
            </button>
            <button
              onClick={handleMaximize}
              className="h-8 w-8 rounded flex items-center justify-center text-muted-foreground hover:bg-secondary hover:text-foreground transition-colors"
            >
              <Square className="h-3 w-3" />
            </button>
            <button
              onClick={handleClose}
              className="h-8 w-8 rounded flex items-center justify-center text-muted-foreground hover:bg-destructive hover:text-white transition-colors"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
