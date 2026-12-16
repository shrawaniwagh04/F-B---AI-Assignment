// SUB-S03 Subscribe (SUB-T-17, SUB-WF-04, D-08, D-09, Q-41 default): start date, who eats, delivery
// address, the server's quote (days × people × price = total, credit used, to pay) and the diet tick.
// Lunch only (SUB-AC-08). The amount always comes from the server (SUB-SEC-04).
import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatRupees } from '../../shared/format.js';
import { explain } from './errors.js';

export function SubscribePage() {
  const { cookId } = useParams();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [friends, setFriends] = useState([]);
  const [form, setForm] = useState({ addressId: params.get('addressId') ?? '', startDate: '', memberIds: [], ack: false });
  const [quote, setQuote] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    api.get('/me/addresses').then((r) => {
      setAddresses(r.items);
      setForm((f) => ({ ...f, addressId: f.addressId || String(r.items[0]?.id ?? '') }));
    });
    api.get('/groups/invites').then((r) => setFriends(r.items.filter((i) => i.status === 'ACCEPTED')));
  }, []);

  const members = form.memberIds.length + 1;
  useEffect(() => {
    const query = { cookId, members, ...(form.startDate && { startDate: form.startDate }) };
    api.get('/subscriptions/quote', { query }).then((q) => (setQuote(q), setError(null)), (e) => (setQuote(null), setError(explain(e))));
  }, [cookId, members, form.startDate]);

  const people = useMemo(() => [...new Map(friends.map((f) => [f.acceptedBy, f])).values()], [friends]);

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const body = { cookId: Number(cookId), addressId: Number(form.addressId), memberIds: form.memberIds, dietMismatchAck: form.ack };
      if (form.startDate) body.startDate = form.startDate;
      const out = await api.post('/subscriptions', body);
      if (out.checkout) window.location.assign(out.checkout.url);
      else navigate(`/customer/subscriptions/${out.subscription.id}`);
    } catch (err) {
      setError(explain(err));
    } finally {
      setBusy(false);
    }
  }

  const toggle = (id) =>
    setForm((f) => ({ ...f, memberIds: f.memberIds.includes(id) ? f.memberIds.filter((x) => x !== id) : [...f.memberIds, id] }));

  return (
    <form className="narrow-wide stack" onSubmit={submit}>
      <h1>Subscribe: Lunch</h1>
      <label className="field">
        <span>Start (leave empty for the first day you can)</span>
        <input type="date" value={form.startDate} onChange={(e) => setForm({ ...form, startDate: e.target.value })} />
      </label>
      <label className="field">
        <span>Deliver to</span>
        <select value={form.addressId} onChange={(e) => setForm({ ...form, addressId: e.target.value })} required>
          {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}: {a.address}</option>)}
        </select>
      </label>
      {people.length > 0 && (
        <fieldset className="field card">
          <span>Who else eats (one lunch each, same address)</span>
          {people.map((p) => (
            <label key={p.acceptedBy} className="row">
              <input type="checkbox" checked={form.memberIds.includes(p.acceptedBy)} onChange={() => toggle(p.acceptedBy)} />
              {p.acceptedName ?? p.phone}
            </label>
          ))}
        </fieldset>
      )}
      {quote && (
        <div className="card">
          <p>
            {formatDate(quote.startDate)} to {formatDate(quote.endDate)}: {quote.workingDays} working days × {quote.members}{' '}
            {quote.members === 1 ? 'person' : 'people'} × {formatRupees(quote.mealPricePaise)} = <strong>{formatRupees(quote.grossPaise)}</strong>
          </p>
          {quote.creditAppliedPaise > 0 && <p>Dabba credit used: −{formatRupees(quote.creditAppliedPaise)}</p>}
          <p>To pay now: <strong>{formatRupees(quote.duePaise)}</strong></p>
        </div>
      )}
      <label className="row">
        <input type="checkbox" checked={form.ack} onChange={(e) => setForm({ ...form, ack: e.target.checked })} />
        I understand if this cook does not list every dietary need of the people above
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button className="primary" type="submit" disabled={busy || !quote}>{quote?.duePaise === 0 ? 'Subscribe with credit' : 'Go to payment'}</button>
    </form>
  );
}
