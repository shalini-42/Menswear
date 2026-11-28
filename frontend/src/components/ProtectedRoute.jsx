
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function ProtectedRoute({ allowedRole }) {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="page-loader">
        <div className="loader-ring" />
        <p>Loading ÉLAN MENSWEAR...</p>
      </div>
    );
  }

  if (!user) {
    return (
      <Navigate
        to={allowedRole === "admin" ? "/admin/login" : "/login"}
        replace
      />
    );
  }

  if (user.role !== allowedRole) {
    return (
      <Navigate
        to={user.role === "admin" ? "/admin/dashboard" : "/"}
        replace
      />
    );
  }

  return <Outlet />;
}
