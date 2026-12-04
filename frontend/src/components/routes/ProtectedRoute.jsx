import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../../context/useAuth";
import { homeFor } from "../../utils/auth";

function FullPageSpinner() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-background">
      <div
        role="status"
        aria-label="Loading"
        className="h-8 w-8 animate-spin rounded-full border-4 border-border border-t-accent"
      />
    </div>
  );
}

// <ProtectedRoute roles={["BUSINESS_OWNER"]}> ...child routes... </ProtectedRoute>
function ProtectedRoute({ roles }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  const allowed =
    !roles ||
    roles.includes(user.role) ||
    (roles.includes("ADMIN") && user.is_admin);

  if (!allowed) return <Navigate to={homeFor(user)} replace />;

  return <Outlet />;
}

export { FullPageSpinner };
export default ProtectedRoute;
