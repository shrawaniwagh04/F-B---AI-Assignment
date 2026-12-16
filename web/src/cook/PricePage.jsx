// COOK-S05 Price (COOK-T-15; COOK-WF-04, D-08, D-09, D-12): current price per meal, what the
// customer pays (cook price + 10% added on top, computed by the server), history, change form
// with the next-month note. Only the cook can change it (COOK-RL-01).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../shared/api.js';
import { formatDateTime, formatRupees } from '../shared/format.js';

export function PricePage() {
  const [data, setData] = useState(null);
  const [rupees, setRupees] = useState('');
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get('/cook/prices'));
    } catch (err) {
      setError(err.message);
    }
  }, []);
  useEffect(() => void load(), [load]);

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      const v = await api.post('/cook/prices', { priceRupees: Number(rupees) });
      setNotice(
        `New subscribers pay ${formatRupees(v.mealPricePaise)} a meal from now. Your current subscribers pay the new price from their next month.`,
      );
      setRupees('');
      await load();
    } catch (err) {
      setError(err.details?.problems?.map((p) => p.issue).join('; ') || err.message);
    } finally {
      setBusy(false);
    }
  }

  const current = data?.current;
  const valid = /^[1-9]\d*$/.test(rupees);
  return (
    <section className="narrow-wide stack">
      <h1>Your price</h1>
      {current ? (
        <div className="card">
          <p>
            You get <strong>{formatRupees(current.cookPricePaise, { paise: false })}</strong> per meal.
          </p>
          <p className="muted">
            Customers pay {formatRupees(current.mealPricePaise)} (your price + Dabba&apos;s{' '}
            {formatRupees(current.commissionPaise)}).
          </p>
        </div>
      ) : (
        <p className="muted">No price set yet.</p>
      )}
      <form className="card stack" onSubmit={save}>
        <label className="field">
          <span>New price per meal, in whole rupees</span>
          <input inputMode="numeric" value={rupees} onChange={(e) => setRupees(e.target.value)} placeholder="e.g. 120" required />
        </label>
        <p className="muted small">
          New subscribers pay the new price at once. Your current subscribers pay it from their next month; months
          already paid do not change.
        </p>
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <button type="submit" className="primary" disabled={busy || !valid}>
          Change price
        </button>
      </form>
      {data?.history.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th>Your price</th>
              <th>Customer pays</th>
              <th>From</th>
            </tr>
          </thead>
          <tbody>
            {data.history.map((v) => (
              <tr key={v.id}>
                <td>{formatRupees(v.cookPricePaise, { paise: false })}</td>
                <td>{formatRupees(v.mealPricePaise)}</td>
                <td className="small muted">{formatDateTime(v.effectiveAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
