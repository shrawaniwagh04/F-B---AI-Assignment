// CHG-S05 Ops meal change log (CHG-T-14, CHG-RL-06): every change request, accepted or refused,
// filtered by date, type and result.
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime } from '../../shared/format.js';

const TYPES = ['SKIP', 'UNDO_SKIP', 'PAUSE', 'RESUME', 'ADDRESS_CHANGE', 'UNDO_ADDRESS', 'LATE_CANCEL'];

export function MealChanges() {
  const [f, setF] = useState({ date: '', type: '', accepted: '' });
  const [items, setItems] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    const query = Object.fromEntries(Object.entries(f).filter(([, v]) => v !== ''));
    api.get('/ops/meal-changes', { query }).then((r) => setItems(r.items), (e) => setError(e.message));
  }, [f]);
  return (
    <section>
      <h1>Meal changes</h1>
      <div className="filters">
        <input type="date" value={f.date} onChange={(e) => setF({ ...f, date: e.target.value })} aria-label="Lunch date" />
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}>
          <option value="">Any change</option>
          {TYPES.map((t) => <option key={t}>{t}</option>)}
        </select>
        <select value={f.accepted} onChange={(e) => setF({ ...f, accepted: e.target.value })}>
          <option value="">Accepted and refused</option>
          <option value="true">Accepted</option>
          <option value="false">Refused</option>
        </select>
      </div>
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead><tr><th>Asked at</th><th>Lunch</th><th>By</th><th>Change</th><th>Result</th><th>Cut-off</th></tr></thead>
        <tbody>
          {items.map((c) => (
            <tr key={c.id}>
              <td className="small">{formatDateTime(c.requestedAt)}</td>
              <td>{c.mealCode}<div className="small muted">{formatDate(c.mealDate)}</div></td>
              <td>{c.requestedByName}</td>
              <td>{c.type}</td>
              <td className={c.accepted ? 'status-ACTIVE' : 'error'}>{c.accepted ? `${c.fromStatus} → ${c.toStatus}` : c.refusalCode}</td>
              <td className="small">{formatDateTime(c.cutoffAt)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
