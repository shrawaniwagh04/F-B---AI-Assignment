// ORD-S02 Upcoming days (ORD-T-16, Q-44): the next 10 working days, forecast count against capacity.
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate } from '../../shared/format.js';

export function UpcomingPage() {
  const [items, setItems] = useState(null);
  useEffect(() => void api.get('/cook/days').then((r) => setItems(r.items)), []);
  if (!items) return <p className="muted">Loading…</p>;
  return (
    <section className="narrow-wide">
      <h1>Coming days</h1>
      <table className="list">
        <thead><tr><th>Day</th><th>Dish</th><th>Lunches</th><th /></tr></thead>
        <tbody>
          {items.map((d) => (
            <tr key={d.date}>
              <td><Link to={`/cook/days/${d.date}`}>{formatDate(d.date)}</Link></td>
              <td>{d.dish ?? <span className="muted">no dish yet</span>}</td>
              <td className={d.toCook >= d.capacity ? 'error' : ''}>{d.toCook} / {d.capacity}</td>
              <td className="small muted">{d.final ? 'final' : 'forecast'}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
