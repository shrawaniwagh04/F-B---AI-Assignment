// ORD-S03 Capacity board (ORD-T-17): cooks × next 5 working days, committed / capacity, red when full.
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate } from '../../shared/format.js';

export function CapacityBoard() {
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => void api.get('/ops/capacity', { query: { days: 5 } }).then(setData, (e) => setError(e.message)), []);
  if (!data) return <p className="muted">{error ?? 'Loading…'}</p>;
  return (
    <section>
      <h1>Capacity</h1>
      <table className="list">
        <thead><tr><th>Cook</th>{data.dates.map((d) => <th key={d}>{formatDate(d)}</th>)}</tr></thead>
        <tbody>
          {data.items.map((c) => (
            <tr key={c.cookId}>
              <td>{c.displayName}<div className="small muted">{c.areaName}</div></td>
              {c.days.map((d) => <td key={d.date} className={d.spare === 0 ? 'error' : ''}>{d.committed} / {d.capacity}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
