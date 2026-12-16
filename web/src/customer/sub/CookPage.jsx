// SUB-S02 Cook page (SUB-T-17, COOK-S06, SUB-WF-02, FR-04): bio, this and next week's menu, price
// per lunch, rating, diet capabilities and "Subscribe". Area only, never the kitchen address.
import { useEffect, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatRupees } from '../../shared/format.js';

const CAPS = { JAIN: 'Jain', VEG: 'Vegetarian' };
const capLabel = (c) => CAPS[c] ?? c.replace(/^NO_/, 'No ').replace('_', ' ').toLowerCase().replace(/^no/, 'No');

function mondayOf(d) {
  const x = new Date(`${d}T00:00:00Z`);
  const back = (x.getUTCDay() + 6) % 7;
  x.setUTCDate(x.getUTCDate() - back);
  return x.toISOString().slice(0, 10);
}
const todayIst = () => new Date(Date.now() + 330 * 60000).toISOString().slice(0, 10);

function Menu({ menu, title }) {
  return (
    <div className="card">
      <h2>{title}</h2>
      {!menu?.published ? (
        <p className="muted">Menu coming soon.</p>
      ) : (
        <dl className="facts">
          {menu.days.map((d) => (
            <div key={d.date} style={{ display: 'contents' }}>
              <dt>{formatDate(d.date)}</dt>
              <dd><strong>{d.dishName}</strong>{d.description && <div className="small muted">{d.description}</div>}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

export function CookPage() {
  const { id } = useParams();
  const [params] = useSearchParams();
  const [cook, setCook] = useState(null);
  const [menus, setMenus] = useState([]);
  const [error, setError] = useState(null);

  useEffect(() => {
    const thisWeek = mondayOf(todayIst());
    const next = new Date(`${thisWeek}T00:00:00Z`);
    next.setUTCDate(next.getUTCDate() + 7);
    Promise.all([
      api.get(`/cooks/${id}`),
      api.get(`/cooks/${id}/menu`, { query: { week: thisWeek } }),
      api.get(`/cooks/${id}/menu`, { query: { week: next.toISOString().slice(0, 10) } }),
    ]).then(([c, a, b]) => {
      setCook(c);
      setMenus([a, b]);
    }, (e) => setError(e.message));
  }, [id]);

  if (!cook) return <p className="muted">{error ?? 'Loading…'}</p>;
  return (
    <section className="narrow-wide stack">
      <h1>{cook.displayName}</h1>
      <p className="muted">{cook.areaName} · {cook.rating.count ? `★ ${cook.rating.average} from ${cook.rating.count} ratings` : 'New cook'}</p>
      {cook.bio && <p>{cook.bio}</p>}
      <p><strong>{formatRupees(cook.mealPricePaise, { paise: false })}</strong> per lunch, Monday to Friday</p>
      {cook.capabilities.length > 0 && <p className="small">Always: {cook.capabilities.map(capLabel).join(', ')}</p>}
      <Menu menu={menus[0]} title="This week" />
      <Menu menu={menus[1]} title="Next week" />
      <Link to={`/customer/subscribe/${cook.id}?${params.toString()}`}>
        <button className="primary">Subscribe</button>
      </Link>
    </section>
  );
}
