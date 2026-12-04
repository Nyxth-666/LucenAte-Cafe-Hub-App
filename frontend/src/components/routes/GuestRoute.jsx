import { Navigate, Outlet, useLocation } from "react-router-dom";

import { useAuth } from "../../context/useAuth";
import { homeFor } from "../../utils/auth";
import { FullPageSpinner } from "./ProtectedRoute";

// Login / register are for logged-out visitors. Logged-in users get sent
// onward (back to where they came from, or to their home page).
function GuestRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) return <FullPageSpinner />;

  if (user) {
    return <Navigate to={location.state?.from ?? homeFor(user)} replace />;
  }

  return <Outlet />;
}

export default GuestRoute;
