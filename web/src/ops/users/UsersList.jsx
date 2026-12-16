// IAM-S04 Users list (IAM-T-18; IAM-WF-02, WF-05): filter by role and status, search by name
// or phone, "Add user" (OPS only). GET /admin/users is open to OPS and FINANCE (Q-30 default).
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { useAuth } from '../../shared/auth.jsx';
import { formatDateTime } from '../../shared/format.js';
import { displayPhone } from '../../shared/auth/apps.js';

const ROLES = ['SUBSCRIBER', 'COOK', 'RIDER', 'OPS', 'FINANCE'];

export function UsersList() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [filters, setFilters] = useState({ role: '', status: '', q: '' });
  const [items, setItems] = useState([]);
  const [nextCursor, setNextCursor] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

  const load = useCallback(
    async (cursor = null) => {
      setLoading(true);
      try {
        const res = await api.get('/admin/users', { query: { ...filters, limit: 50, cursor } });
        setItems((prev) => (cursor ? [...prev, ...res.items] : res.items));
        setNextCursor(res.nextCursor);
        setError(null);
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    const t = setTimeout(() => void load(), 250); // wait for typing to pause
    return () => clearTimeout(t);
  }, [load]);

  const set = (k) => (e) => setFilters((f) => ({ ...f, [k]: e.target.value }));

  return (
    <section>
      <div className="row between">
        <h1>Users</h1>
        {user?.role === 'OPS' && (
          <button type="button" className="primary" onClick={() => navigate('new')}>
            Add user
          </button>
        )}
      </div>
      <div className="filters">
        <select value={filters.role} onChange={set('role')} aria-label="Role">
          <option value="">All roles</option>
          {ROLES.map((r) => (
            <option key={r}>{r}</option>
          ))}
        </select>
        <select value={filters.status} onChange={set('status')} aria-label="Status">
          <option value="">Any status</option>
          <option>ACTIVE</option>
          <option>DEACTIVATED</option>
        </select>
        <input type="search" placeholder="Search name or phone" value={filters.q} onChange={set('q')} maxLength={100} />
      </div>
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead>
          <tr>
            <th>Name</th>
            <th>Phone</th>
            <th>Role</th>
            <th>Status</th>
            <th>Created</th>
          </tr>
        </thead>
        <tbody>
          {items.map((u) => (
            <tr key={u.id}>
              <td>
                <Link to={String(u.id)}>{u.name}</Link>
              </td>
              <td>{displayPhone(u.phone)}</td>
              <td>{u.role}</td>
              <td className={`status-${u.status}`}>{u.status}</td>
              <td className="small muted">{formatDateTime(u.createdAt)}</td>
            </tr>
          ))}
          {!items.length && !loading && (
            <tr>
              <td colSpan={5} className="muted">
                No users match.
              </td>
            </tr>
          )}
        </tbody>
      </table>
      {nextCursor && (
        <p>
          <button type="button" className="secondary" onClick={() => void load(nextCursor)} disabled={loading}>
            Show more
          </button>
        </p>
      )}
    </section>
  );
}
