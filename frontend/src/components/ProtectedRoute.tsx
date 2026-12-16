import type { ReactNode } from "react";
import { Navigate, Link, useLocation } from "react-router-dom";
import { Loader2, ShieldAlert, Zap } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import {
  hasPermission,
  type PermissionAction,
  type PermissionModule,
  type UserRole,
} from "../types/auth";

interface ProtectedRouteProps {
  children: ReactNode;
  allowedRoles?: UserRole[];
  requiredPermission?: {
    module: PermissionModule;
    action: PermissionAction;
  };
}

function AccessDenied({ detail }: { detail?: string }) {
  return (
    <div className="min-h-[70vh] flex items-center justify-center px-4">
      <div className="text-center animate-in max-w-md">
        <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-red-500/10 mb-6">
          <ShieldAlert className="h-9 w-9 text-red-500" />
        </div>
        <h1 className="text-2xl font-bold text-navy-50 mb-2">Access Denied</h1>
        <p className="text-navy-400">
          You don&apos;t have permission to access this page.
        </p>
        {detail && <p className="text-sm text-navy-500 mt-1">{detail}</p>}
        <Link
          to="/"
          className="inline-flex items-center justify-center rounded-md bg-accent-600 px-4 h-10 mt-6 text-sm font-medium text-white hover:bg-accent-700 transition-colors"
        >
          Back to Dashboard
        </Link>
      </div>
    </div>
  );
}

export function ProtectedRoute({
  children,
  allowedRoles,
  requiredPermission,
}: ProtectedRouteProps) {
  const { is_authenticated, is_loading, user } = useAuth();
  const location = useLocation();

  if (is_loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-navy-950">
        <div className="text-center animate-in">
          <div className="inline-flex items-center justify-center h-16 w-16 rounded-2xl bg-accent-500/10 mb-6">
            <Zap className="h-10 w-10 text-accent-500" />
          </div>
          <Loader2 className="h-8 w-8 animate-spin text-accent-500 mx-auto mb-4" />
          <p className="text-navy-400">Loading...</p>
        </div>
      </div>
    );
  }

  if (!is_authenticated || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <AccessDenied detail={`Required role: ${allowedRoles.join(" or ")}`} />;
  }

  if (
    requiredPermission &&
    !hasPermission(user.role, requiredPermission.module, requiredPermission.action)
  ) {
    return (
      <AccessDenied
        detail={`Missing permission: ${requiredPermission.module}:${requiredPermission.action}`}
      />
    );
  }

  return <>{children}</>;
}
