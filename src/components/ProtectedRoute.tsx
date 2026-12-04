import React from "react";
import { Navigate, useLocation } from "react-router-dom";
import { ADMIN_HOME_PATH } from "../admin/adminRoutes";
import { useAuthContext } from "../contexts/AuthContext";
import { useUserDetailsContext } from "../contexts/UserDetailsContext";

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  redirectTo?: string;
}

/**
 * Protected Route Component
 * Wraps routes that require authentication.
 * When requireAuth is false (login/register), already-signed-in admins
 * go to the admin panel instead of the customer storefront.
 */
const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = true,
  redirectTo = "/login",
}) => {
  const { user, loading: authLoading } = useAuthContext();
  const { userDetails, loading: userDetailsLoading } = useUserDetailsContext();
  const location = useLocation();

  // Auth session still resolving
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
      </div>
    );
  }

  // If authentication is required but user is not logged in
  if (requireAuth && !user) {
    return <Navigate to={redirectTo} state={{ from: location }} replace />;
  }

  // Guest-only pages (login/register/reset): redirect signed-in users away
  if (!requireAuth && user) {
    // Wait for role so admins land on the admin panel, not the storefront
    if (userDetailsLoading) {
      return (
        <div className="min-h-screen flex items-center justify-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-indigo-600"></div>
        </div>
      );
    }

    const destination =
      userDetails?.role === "admin" ? ADMIN_HOME_PATH : redirectTo;
    return <Navigate to={destination} replace />;
  }

  return <>{children}</>;
};

export default ProtectedRoute;
