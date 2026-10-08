import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthStore } from '@/stores/useAuthStore';
import { PermissionKey } from '@/types';
import { ShieldAlert, Loader2 } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requiredPermission?: PermissionKey;
}

export const ProtectedRoute: React.FC<ProtectedRouteProps> = ({ children, requiredPermission }) => {
  const { user, isLoading, hasPermission } = useAuthStore();
  const location = useLocation();

  if (isLoading) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-background text-foreground">
        <div className="flex flex-col items-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-solar-500" />
          <p className="text-sm font-medium text-muted-foreground tracking-wide">
            Authenticating Videep Solar Systems...
          </p>
        </div>
      </div>
    );
  }

  // Not authenticated -> Redirect to Login
  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check Granular RBAC Permission
  if (requiredPermission && !hasPermission(requiredPermission)) {
    return (
      <div className="flex h-full min-h-[500px] w-full items-center justify-center p-8">
        <div className="max-w-md text-center p-8 rounded-xl border border-border bg-card/60 backdrop-blur-md shadow-2xl">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-destructive/10 text-destructive">
            <ShieldAlert className="h-7 w-7" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-foreground">Access Restricted</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            You do not possess the required permission (<code className="text-solar-400 font-mono text-xs">{requiredPermission}</code>) to view this module.
          </p>
          <p className="mt-4 text-xs text-muted-foreground">
            Contact your Videep Solar System Administrator to update your role permissions.
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
};
