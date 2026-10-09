import React from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { ShieldAlert, ArrowLeft, Home } from 'lucide-react';
import { useAuthStore } from '@/stores/useAuthStore';

export const AccessDeniedPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const { profile, role } = useAuthStore();
  
  // Extract required permission passed via state if any
  const requiredPermission = (location.state as { requiredPermission?: string })?.requiredPermission;

  return (
    <div className="flex h-full min-h-[600px] w-full items-center justify-center p-6 bg-slate-50 select-none">
      <div className="max-w-md w-full text-center p-8 rounded-2xl border border-slate-200 bg-white shadow-xl relative overflow-hidden">
        {/* Top Accent */}
        <div className="absolute top-0 left-0 right-0 h-1.5 bg-rose-500" />

        <div className="mx-auto mb-5 flex h-16 w-16 items-center justify-center rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 shadow-sm">
          <ShieldAlert className="h-8 w-8" />
        </div>

        <h1 className="text-xl font-bold tracking-tight text-navy-900">
          Access Restricted
        </h1>
        
        <p className="mt-2 text-xs text-slate-600 leading-relaxed">
          You do not possess the required authorization to view or execute operations in this section of Videep Solar Systems.
        </p>

        <div className="my-5 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-left text-xs space-y-2">
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">Your Current Role:</span>
            <span className="px-2 py-0.5 rounded font-bold bg-navy-900 text-white text-[11px]">
              {role || profile?.role || 'GUEST'}
            </span>
          </div>
          {requiredPermission && (
            <div className="flex justify-between items-center">
              <span className="text-slate-500 font-medium">Required Permission:</span>
              <span className="font-mono font-semibold text-rose-600 bg-rose-50 px-2 py-0.5 rounded border border-rose-200 text-[10px]">
                {requiredPermission}
              </span>
            </div>
          )}
          <div className="flex justify-between items-center">
            <span className="text-slate-500 font-medium">Account Status:</span>
            <span className={`font-semibold ${profile?.active ? 'text-emerald-600' : 'text-rose-600'}`}>
              {profile?.active ? 'Active' : 'Deactivated'}
            </span>
          </div>
        </div>

        <p className="text-[11px] text-slate-400 mb-6">
          If you require access to this module, contact your System Administrator to adjust your role permissions.
        </p>

        <div className="flex items-center justify-center gap-3">
          <button
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-all cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Go Back</span>
          </button>
          <button
            onClick={() => navigate('/dashboard')}
            className="flex items-center gap-1.5 px-4 py-2 rounded-lg bg-navy-900 hover:bg-navy-800 text-white text-xs font-semibold shadow-md transition-all cursor-pointer"
          >
            <Home className="h-3.5 w-3.5 text-solar-400" />
            <span>Return to Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};
