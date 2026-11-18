import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { PermissionKey } from '@/types';
import { Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: PermissionKey;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredPermission }) => {
  const { user, profile, role, isLoading, hasPermission } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50 text-navy-900">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-solar-500" />
          <p className="text-xs font-semibold text-slate-500 tracking-wide uppercase">
            Loading Videep Solar Systems...
          </p>
        </div>
      </div>
    );
  }

  // 1. Unauthenticated or incomplete/inactive organization profile -> Redirect to Login
  if (!user || !profile || !role || !profile.organizationId || profile.active === false) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // 2. Authenticated but Unauthorized -> Redirect to Access Denied
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <Navigate 
        to="/unauthorized" 
        state={{ requiredPermission, from: location }} 
        replace 
      />
    );
  }

  return <>{children}</>;
};
