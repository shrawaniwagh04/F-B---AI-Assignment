// ORD-S04 Meal detail (ORD-T-17): status history, prices, address, changes. Rider actions and
// incidents are added with MOD-08 and MOD-10. Also a list of a day's meals to open one from.
import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime, formatRupees } from '../../shared/format.js';

export function MealsList() {
  const [date, setDate] = useState(new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10));
  const [items, setItems] = useState([]);
  useEffect(() => void api.get('/ops/meals', { query: { date } }).then((r) => setItems(r.items)), [date]);
  return (
    <section>
      <h1>Meals</h1>
      <div className="filters"><input type="date" value={date} onChange={(e) => setDate(e.target.value)} /></div>
      <table className="list">
        <thead><tr><th>Code</th><th>Subscriber</th><th>Cook</th><th>Status</th></tr></thead>
        <tbody>
          {items.map((m) => (
            <tr key={m.id}>
              <td><Link to={`/ops/meals/${m.id}`}>{m.code}</Link></td>
              <td>{m.subscriberName}</td>
              <td>{m.cookName}{m.cookId !== m.originalCookId && <span className="small muted"> (backup)</span>}</td>
              <td>{m.status}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function MealDetail() {
  const { id } = useParams();
  const [m, setM] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => void api.get(`/ops/meals/${id}`).then(setM, (e) => setError(e.message)), [id]);
  if (!m) return <p className="muted">{error ?? 'Loading…'}</p>;
  return (
    <section className="narrow-wide stack">
      <h1>Meal {m.code}</h1>
      <dl className="facts">
        <dt>Day</dt><dd>{formatDate(m.date)}</dd>
        <dt>Status</dt><dd>{m.status}</dd>
        <dt>Subscriber</dt><dd>{m.subscriberName}</dd>
        <dt>Cook</dt><dd>{m.cookName}{m.cookId !== m.originalCookId && ' (backup)'}</dd>
        <dt>Customer pays</dt><dd>{formatRupees(m.mealPricePaise)} (cook {formatRupees(m.cookPricePaise)} + commission {formatRupees(m.commissionPaise)})</dd>
        <dt>Cook is paid</dt><dd>{formatRupees(m.currentCookPricePaise)}</dd>
        <dt>Address</dt><dd>{m.address?.label}: {m.address?.address}{m.address?.dropNote && <div className="small muted">{m.address.dropNote}</div>}</dd>
        <dt>Diet</dt><dd>{m.diet.codes.join(', ') || '—'}{m.diet.note && ` · ${m.diet.note}`}</dd>
        <dt>Cut-off</dt><dd>{formatDateTime(m.cutoffAt)}</dd>
        {m.readyAt && (<><dt>Ready</dt><dd>{formatDateTime(m.readyAt)}</dd></>)}
        {m.deliveredAt && (<><dt>Delivered</dt><dd>{formatDateTime(m.deliveredAt)} ({m.deliveredTo})</dd></>)}
      </dl>
      <h2>History</h2>
      <table className="list">
        <thead><tr><th>When</th><th>Change</th><th>By</th></tr></thead>
        <tbody>
          {m.events.map((e) => (
            <tr key={e.id}><td className="small">{formatDateTime(e.at)}</td><td>{e.from ?? '—'} → {e.to}{e.note && <div className="small muted">{e.note}</div>}</td><td className="small">{e.source}{e.actorId ? ` #${e.actorId}` : ''}</td></tr>
          ))}
        </tbody>
      </table>
      {m.changes.length > 0 && (
        <>
          <h2>Change requests</h2>
          <ul className="checklist">
            {m.changes.map((c) => <li key={c.id}>{formatDateTime(c.requestedAt)} · {c.type} · {c.accepted ? 'accepted' : `refused (${c.refusalCode})`}</li>)}
          </ul>
        </>
      )}
    </section>
  );
}
