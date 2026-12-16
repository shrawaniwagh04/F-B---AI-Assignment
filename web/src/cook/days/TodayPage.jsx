// ORD-S01 Cook today (ORD-T-16; ORD-WF-04, -05, Q-44, Q-57): final or forecast badge, the dish, a big
// "to cook" count, diet groups ("3 Jain", "2 no peanut"), meal codes for box labels, "Mark all ready".
// No names, phones or addresses are ever sent to the cook (ORD-SEC-01).
import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatTime } from '../../shared/format.js';

const DIET = { JAIN: 'Jain', VEG: 'veg', PEANUT: 'no peanut', TREE_NUT: 'no tree nut', DAIRY: 'no dairy', GLUTEN: 'no gluten', SOY: 'no soy', SESAME: 'no sesame', EGG: 'no egg' };
export const dietText = (codes) => (codes.length ? codes.map((c) => DIET[c] ?? c).join(', ') : 'no special needs');
const todayIst = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

export function TodayPage() {
  const { date = todayIst() } = useParams();
  const [day, setDay] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(() => api.get(`/cook/days/${date}`).then(setDay, (e) => setError(e.message)), [date]);
  useEffect(() => void load(), [load]);

  async function allReady() {
    setBusy(true);
    try {
      await api.post(`/cook/days/${date}/ready`, {});
      await load();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  }

  if (!day) return <p className="muted">{error ?? 'Loading…'}</p>;
  const locked = day.meals.filter((m) => m.status === 'LOCKED').length;
  return (
    <section className="narrow-wide stack">
      <h1>{formatDate(day.date)}</h1>
      <p>
        <span className={day.final ? 'status-ACTIVE' : 'muted'}>{day.final ? 'Final list' : `Forecast: final at ${formatTime(day.cutoffAt)}`}</span>
        {day.dish && <> · {day.dish}</>}
      </p>
      <div className="card center">
        <div style={{ fontSize: '3rem', fontWeight: 700 }}>{day.toCook}</div>
        <div className="muted">lunches to cook (of {day.capacity})</div>
      </div>
      {day.dietGroups.length > 0 && (
        <ul className="checklist">
          {day.dietGroups.map((g) => <li key={g.codes.join()}><strong>{g.count}</strong> {dietText(g.codes)}</li>)}
        </ul>
      )}
      {day.byStatus.CANCELLED_LATE > 0 && <p className="small muted">{day.byStatus.CANCELLED_LATE} cancelled late: paid to you, not collected.</p>}
      {locked > 0 && date === todayIst() && <button className="primary" disabled={busy} onClick={allReady}>Mark all ready ({locked})</button>}
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead><tr><th>Box label</th><th>Needs</th><th>Status</th></tr></thead>
        <tbody>
          {day.meals.map((m) => (
            <tr key={m.code}>
              <td><code>{m.code}</code>{m.backupFor && <div className="small muted">backup for {m.backupFor}</div>}</td>
              <td>{dietText(m.diet)}{m.note && <div className="small muted">{m.note}</div>}</td>
              <td>{m.status === 'READY' ? `Ready ${formatTime(m.readyAt)}` : m.status.replace(/_/g, ' ').toLowerCase()}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
