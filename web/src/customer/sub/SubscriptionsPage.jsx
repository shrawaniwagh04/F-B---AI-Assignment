// SUB-S05 My subscription (SUB-T-17, SUB-WF-06, SUB-WF-07): cook, month, people, status, the
// month's lunches with their status (MOD-06), money (MOD-13) and "Renew" from day 25 (Q-40 default).
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatRupees } from '../../shared/format.js';
import { explain } from './errors.js';
import { DaySheet } from '../meals/DaySheet.jsx';
import { PauseForm } from '../meals/PauseForm.jsx';
import { useAuth } from '../../shared/auth.jsx';

const STATUS = {
  PENDING_PAYMENT: 'Waiting for payment', ACTIVE: 'Active', ENDED: 'Ended', CANCELLED: 'Cancelled',
  HELD: 'Held', SCHEDULED: 'Booked', SKIPPED: 'Skipped', PAUSED: 'Paused', LOCKED: 'Being cooked', READY: 'Ready',
  OUT_FOR_DELIVERY: 'On the way', DELIVERED: 'Delivered', FAILED: 'Not delivered', UNFULFILLED: 'Not made',
  CANCELLED_LATE: 'Cancelled late', CANCELLED_BY_OPS: 'Cancelled by Dabba',
};
export const statusLabel = (s) => STATUS[s] ?? s;

export function SubscriptionsList() {
  const [items, setItems] = useState(null);
  useEffect(() => void api.get('/subscriptions').then((r) => setItems(r.items)), []);
  if (!items) return <p className="muted">Loading…</p>;
  return (
    <section className="stack">
      <h1>My lunches</h1>
      {items.length === 0 && <p>No subscription yet. <Link to="/customer">Find a cook</Link>.</p>}
      {items.map((s) => (
        <Link key={s.id} to={`/customer/subscriptions/${s.id}`} className="card row between">
          <div>
            <strong>{s.cook.displayName}</strong> <span className="muted small">{s.cook.areaName}</span>
            <div className="small">{formatDate(s.startDate)} to {formatDate(s.endDate)} · Lunch</div>
          </div>
          <span className={`status-${s.status}`}>{statusLabel(s.status)}</span>
        </Link>
      ))}
    </section>
  );
}

export function SubscriptionDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const [s, setS] = useState(null);
  const [addresses, setAddresses] = useState([]);
  const [error, setError] = useState(null);
  const load = useCallback(() => api.get(`/subscriptions/${id}`).then(setS, (e) => setError(e.message)), [id]);
  useEffect(() => void load(), [load]);
  useEffect(() => void api.get('/me/addresses').then((r) => setAddresses(r.items)), []);

  async function renew() {
    setError(null);
    try {
      const out = await api.post(`/subscriptions/${id}/renew`, {});
      if (out.checkout) window.location.assign(out.checkout.url);
      else navigate(`/customer/subscriptions/${out.subscription.id}`);
    } catch (err) {
      setError(explain(err));
    }
  }

  if (!s) return <p className="muted">{error ?? 'Loading…'}</p>;
  return (
    <section className="narrow-wide stack">
      <h1>{s.cook.displayName}</h1>
      <dl className="facts">
        <dt>Status</dt><dd className={`status-${s.status}`}>{statusLabel(s.status)}</dd>
        <dt>Period</dt><dd>{formatDate(s.startDate)} to {formatDate(s.endDate)}</dd>
        <dt>Price</dt><dd>{formatRupees(s.mealPricePaise)} per lunch</dd>
        <dt>People</dt><dd>{s.members.map((m) => m.name).join(', ')}</dd>
      </dl>
      {s.money && (
        <div className="card">
          <p>Paid: {formatRupees(s.money.paidPaise)} · Credit used: {formatRupees(s.money.creditUsedPaise)}</p>
          <p className="small muted">Dabba credit available: {formatRupees(s.money.creditBalancePaise)}</p>
        </div>
      )}
      {s.canRenew && <button className="primary" onClick={renew}>Renew for next month</button>}
      {s.isOwner && s.status === 'ACTIVE' && <Link to="/customer/group">Add people</Link>}
      {error && <p className="error" role="alert">{error}</p>}
      {s.status === 'ACTIVE' && (
        <PauseForm subscriptionId={s.id} members={s.isOwner ? s.members : s.members.filter((m) => m.userId === user?.id)} onChanged={load} />
      )}
      <h2>Lunches</h2>
      <table className="list">
        <thead><tr><th>Day</th><th>For</th><th>Status</th><th>Change</th></tr></thead>
        <tbody>
          {s.meals.map((m) => (
            <tr key={m.id}>
              <td>{formatDate(m.date)}</td>
              <td>{s.members.find((x) => x.userId === m.subscriberId)?.name ?? ''}</td>
              <td>{statusLabel(m.status)}</td>
              <td>
                {(s.isOwner || m.subscriberId === user?.id) && (
                  <DaySheet meal={m} addresses={addresses.some((a) => a.id === s.addressId) ? addresses : [{ id: s.addressId, label: 'Usual address' }, ...addresses]} defaultAddressId={s.addressId} onChanged={load} />
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
