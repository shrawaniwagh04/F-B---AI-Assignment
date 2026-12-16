// One build, four route areas (DESIGN.md Section 1). After login a user goes to their role's area.
import { Navigate, Route, Routes } from 'react-router-dom';
import { useAuth } from './shared/auth.jsx';
import { areaFor } from './shared/roles.js';
import { LoginPage } from './shared/LoginPage.jsx';
import { customerRoutes } from './customer/routes.jsx';
import { cookRoutes } from './cook/routes.jsx';
import { riderRoutes } from './rider/routes.jsx';
import { opsRoutes } from './ops/routes.jsx';

function Home() {
  const { user, loading } = useAuth();
  if (loading) return <p className="muted center">Loading…</p>;
  return <Navigate to={user ? `/${areaFor(user.role)}` : '/login'} replace />;
}

export function App() {
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<LoginPage />} />
      {customerRoutes}
      {cookRoutes}
      {riderRoutes}
      {opsRoutes}
      <Route path="*" element={<p className="center">Page not found.</p>} />
    </Routes>
  );
}
