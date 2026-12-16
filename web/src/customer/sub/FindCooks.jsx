// SUB-S01 Find cooks (SUB-T-17, SUB-WF-01): pick a delivery address, see cooks nearby with
// distance, price per lunch, rating or "New", a diet match badge or warning, and "Full".
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatKm, formatRupees } from '../../shared/format.js';

export function FindCooks() {
  const [addresses, setAddresses] = useState(null);
  const [addressId, setAddressId] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/me/addresses').then((r) => {
      setAddresses(r.items);
      if (r.items[0]) setAddressId(String(r.items[0].id));
    }, (e) => setError(e.message));
  }, []);

  useEffect(() => {
    if (!addressId) return;
    setResult(null);
    api.get('/cooks/search', { query: { addressId } }).then(setResult, (e) => setError(e.message));
  }, [addressId]);

  if (!addresses) return <p className="muted">{error ?? 'Loading…'}</p>;
  if (!addresses.length) {
    return (
      <section className="stack">
        <h1>Find a cook</h1>
        <p>First <Link to="/customer/addresses">add the address</Link> where your lunch should come.</p>
      </section>
    );
  }
  return (
    <section className="stack">
      <h1>Find a cook</h1>
      <label className="field narrow">
        <span>Deliver to</span>
        <select value={addressId} onChange={(e) => setAddressId(e.target.value)}>
          {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.address}</option>)}
        </select>
      </label>
      {error && <p className="error">{error}</p>}
      {result && <p className="muted small">Cooks within {result.radiusKm} km. One lunch a day, Monday to Friday.</p>}
      {result?.items.length === 0 && <p>No cooks near this address yet.</p>}
      {result?.items.map((c) => (
        <Link key={c.cookId} to={`/customer/cooks/${c.cookId}?addressId=${addressId}`} className="card row between">
          <div>
            <strong>{c.displayName}</strong> <span className="muted small">{c.areaName} · {formatKm(c.distanceKm)}</span>
            <div className="small">
              {c.rating.count ? `★ ${c.rating.average} (${c.rating.count})` : 'New'}
              {' · '}
              {c.dietMatch ? <span className="status-ACTIVE">Suits your diet</span> : <span className="error">Does not list all your dietary needs</span>}
              {!c.menuPublished && <span className="muted"> · Menu coming soon</span>}
            </div>
          </div>
          <div style={{ textAlign: 'right' }}>
            <strong>{formatRupees(c.mealPricePaise, { paise: false })}</strong>
            <div className="small muted">per lunch</div>
            {c.full && <div className="error small">Full</div>}
          </div>
        </Link>
      ))}
    </section>
  );
}
