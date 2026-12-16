// Shell for each route area: header with area name, notifications, user and log out.
import { Link, Outlet } from 'react-router-dom';
import { useAuth } from './auth.jsx';
import { NotificationBell } from './NotificationBell.jsx';

export function AreaLayout({ title, nav = [] }) {
  const { user, signOut } = useAuth();
  return (
    <div className="app">
      <header className="topbar">
        <Link to="." className="brand">
          Dabba <span className="muted">· {title}</span>
        </Link>
        <nav>
          {nav.map((n) => (
            <Link key={n.to} to={n.to}>
              {n.label}
            </Link>
          ))}
        </nav>
        <div className="row">
          <NotificationBell />
          <span className="muted small">{user?.name}</span>
          <button type="button" className="link" onClick={signOut}>
            Log out
          </button>
        </div>
      </header>
      <main className="content">
        <Outlet />
      </main>
    </div>
  );
}
