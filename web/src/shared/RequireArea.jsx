// Route guard for an area. This only steers the UI: the server's guard() is the control (SEC-B02).
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { AREA_ROLES, areaFor } from './roles.js';

export function RequireArea({ area, children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <p className="muted center">Loading…</p>;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!AREA_ROLES[area].includes(user.role)) return <Navigate to={`/${areaFor(user.role) ?? 'login'}`} replace />;
  return children;
}
