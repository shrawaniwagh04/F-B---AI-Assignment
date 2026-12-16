// SUB-S09 Ops subscriptions (SUB-T-18, Q-03 default): filter by cook, month and status; ops can end
// an active subscription (future lunches before their cut-off are cancelled and credited).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { useAuth } from '../../shared/auth.jsx';
import { formatDate, formatRupees } from '../../shared/format.js';

export function SubscriptionsList() {
  const { user } = useAuth();
  const [filters, setFilters] = useState({ cookId: '', month: '', status: '' });
  const [items, setItems] = useState([]);
  const [cooks, setCooks] = useState([]);
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    const query = Object.fromEntries(Object.entries(filters).filter(([, v]) => v));
    try {
      setItems((await api.get('/ops/subscriptions', { query })).items);
    } catch (e) {
      setError(e.message);
    }
  }, [filters]);
  useEffect(() => void load(), [load]);
  useEffect(() => void api.get('/ops/cooks').then((r) => setCooks(r.items)), []);

  async function end(s) {
    const reason = window.prompt(`End ${s.ownerName}'s subscription with ${s.cookName}? Give a reason:`);
    if (!reason) return;
    try {
      await api.post(`/ops/subscriptions/${s.id}/end`, { reason });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }

  return (
    <section>
      <h1>Subscriptions</h1>
      <div className="filters">
        <select value={filters.cookId} onChange={(e) => setFilters({ ...filters, cookId: e.target.value })}>
          <option value="">All cooks</option>
          {cooks.map((c) => <option key={c.id} value={c.id}>{c.displayName}</option>)}
        </select>
        <input type="month" value={filters.month} onChange={(e) => setFilters({ ...filters, month: e.target.value })} />
        <select value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
          <option value="">Any status</option>
          {['PENDING_PAYMENT', 'ACTIVE', 'ENDED', 'CANCELLED'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead>
          <tr><th>Subscriber</th><th>Cook</th><th>Period</th><th>People</th><th>Price</th><th>Status</th><th /></tr>
        </thead>
        <tbody>
          {items.map((s) => (
            <tr key={s.id}>
              <td>{s.ownerName}<div className="small muted">{s.ownerPhone}</div></td>
              <td>{s.cookName}</td>
              <td className="small">{formatDate(s.startDate)} – {formatDate(s.endDate)}</td>
              <td>{s.members}</td>
              <td>{formatRupees(s.mealPricePaise)}</td>
              <td className={`status-${s.status}`}>{s.status}{s.cancelReason && <div className="small muted">{s.cancelReason}</div>}</td>
              <td>{user?.role === 'OPS' && s.status === 'ACTIVE' && <button className="link" onClick={() => end(s)}>End</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
