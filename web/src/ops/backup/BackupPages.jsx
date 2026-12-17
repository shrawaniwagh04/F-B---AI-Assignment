// BKP-S04 Drop-outs today and BKP-S05 Assign by hand (BKP-T-13; BKP design 8, 5.3).
// Manual assignment still passes the server's capacity and diet checks (BKP-SEC-03); a full cook is
// refused with CAPACITY_FULL, a cook who cannot meet the diet with DIET_MISMATCH.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime } from '../../shared/format.js';

const todayIst = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date());

export function DropoutsPage() {
  const [date, setDate] = useState(todayIst);
  const [reports, setReports] = useState([]);
  const [decisions, setDecisions] = useState([]);
  const [error, setError] = useState(null);
  useEffect(() => {
    Promise.all([api.get('/ops/unavailability', { query: { date } }), api.get('/ops/backup-assignments', { query: { date } })]).then(
      ([r, d]) => (setReports(r.items), setDecisions(d.items), setError(null)),
      (e) => setError(e.message),
    );
  }, [date]);
  // A meal's latest decision is the one in force.
  const latest = new Map();
  for (const d of decisions) latest.set(d.mealId, d);
  const open = [...latest.values()].filter((d) => d.mealStatus === 'UNFULFILLED');

  return (
    <section className="stack">
      <h1>Drop-outs</h1>
      <input type="date" value={date} onChange={(e) => setDate(e.target.value)} aria-label="Day" />
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead><tr><th>Cook</th><th>Reason</th><th>Reported</th><th>Moved</th><th>Not placed</th><th>Status</th></tr></thead>
        <tbody>
          {reports.map((u) => (
            <tr key={u.id}>
              <td>{u.cookName}</td>
              <td>{u.reason}{u.note && <div className="small muted">{u.note}</div>}</td>
              <td className="small">{formatDateTime(u.reportedAt)}{u.byOps && ' (by ops)'}</td>
              <td>{u.moved}</td>
              <td className={u.unfulfilled ? 'error' : ''}>{u.unfulfilled}</td>
              <td>{u.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Lunches with no cook ({open.length})</h2>
      <ul className="plain">
        {open.map((d) => (
          <li key={d.mealId}>
            {d.mealCode} · {d.reasonNotAssigned} · <Link to={`/ops/backup/assign/${d.mealId}`}>Assign by hand</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function AssignPage() {
  const { id } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  const load = useCallback(() => api.get(`/ops/meals/${id}/candidates`).then(setData, (e) => setError(e.message)), [id]);
  useEffect(() => void load(), [load]);

  async function assign(c) {
    if (!window.confirm(`Give lunch ${data.meal.code} to ${c.displayName}?`)) return;
    setError(null);
    try {
      const m = await api.post(`/ops/meals/${id}/assign`, { cookId: c.cookId });
      setDone(`Assigned to ${c.displayName}; the lunch is now ${m.status}.`);
      await load();
    } catch (e) {
      setError(e.code === 'CAPACITY_FULL' ? `${c.displayName} is full that day.` : e.code === 'DIET_MISMATCH' ? `${c.displayName} cannot meet this diet.` : e.message);
    }
  }

  if (!data) return <p className="muted">{error ?? 'Loading…'}</p>;
  const { meal, candidates } = data;
  return (
    <section className="stack">
      <Link to="/ops/backup">← Drop-outs</Link>
      <h1>Assign lunch {meal.code}</h1>
      <p>{formatDate(meal.date)} · {meal.status} · diet: {meal.diet.codes?.length ? meal.diet.codes.join(', ') : 'none'}{meal.diet.note && ` (${meal.diet.note})`}</p>
      <p className="small muted">Delivery address #{meal.deliveryAddressId}. <Link to={`/ops/meals/${meal.id}`}>Meal detail</Link></p>
      {error && <p className="error">{error}</p>}
      {done && <p>{done}</p>}
      <table className="list">
        <thead><tr><th>Cook</th><th>Distance</th><th>Spare</th><th>Rank</th><th>Why not</th><th /></tr></thead>
        <tbody>
          {candidates.map((c) => (
            <tr key={c.cookId} className={c.dropped ? 'muted' : ''}>
              <td>{c.displayName}<div className="small muted">{c.areaName}</div></td>
              <td>{c.distanceKm} km</td>
              <td>{c.spare}</td>
              <td>{c.rank?.toFixed?.(2)}</td>
              <td className="small">{c.dropped ?? ''}</td>
              <td><button className="link" onClick={() => assign(c)}>Assign</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
