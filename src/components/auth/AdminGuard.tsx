import { Navigate, Outlet, useLocation } from "react-router";
import { useAdminAuth } from "@/context/adminAuthStore";

export function AdminGuard() {
  const { isAdmin } = useAdminAuth();
  const location = useLocation();

  if (!isAdmin) {
    return (
      <Navigate
        to="/admin"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}
