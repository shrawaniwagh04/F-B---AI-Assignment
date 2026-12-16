// COOK-S04 Capacity (COOK-T-15; COOK-WF-03, Q-15 default): meals per day from an effective date.
// A value below meals already committed is refused and the screen says where
// ("You already have 12 meals on Wed 23 Dec", COOK-AC-03).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../shared/api.js';
import { formatDate, formatDateTime } from '../shared/format.js';

export function CapacityPage() {
  const [data, setData] = useState(null);
  const [form, setForm] = useState({ mealsPerDay: '', effectiveFrom: '' });
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      setData(await api.get('/cook/capacity'));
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
      const body = { mealsPerDay: Number(form.mealsPerDay) };
      if (form.effectiveFrom) body.effectiveFrom = form.effectiveFrom;
      const v = await api.post('/cook/capacity', body);
      setNotice(`Saved: ${v.mealsPerDay} meals a day from ${formatDate(v.effectiveFrom)}.`);
      setForm({ mealsPerDay: '', effectiveFrom: '' });
      await load();
    } catch (err) {
      if (err.code === 'CAPACITY_BELOW_COMMITTED') {
        const top = err.details.days?.find((d) => d.committed === err.details.peak);
        setError(
          top
            ? `You already have ${err.details.peak} meals on ${formatDate(top.date)}. Choose ${err.details.peak} or more.`
            : `You already have ${err.details.peak} meals on one day. Choose ${err.details.peak} or more.`,
        );
      } else setError(err.details?.problems?.map((p) => p.issue).join('; ') || err.message);
    } finally {
      setBusy(false);
    }
  }

  const whole = /^\d+$/.test(form.mealsPerDay);
  return (
    <section className="narrow-wide stack">
      <h1>How many meals a day</h1>
      <p>
        Now: <strong>{data?.current ? `${data.current.mealsPerDay} meals a day` : 'not set'}</strong>
      </p>
      <form className="card stack" onSubmit={save}>
        <label className="field">
          <span>Meals per day (Monday–Friday)</span>
          <input
            inputMode="numeric"
            value={form.mealsPerDay}
            onChange={(e) => setForm((f) => ({ ...f, mealsPerDay: e.target.value }))}
            placeholder="e.g. 10"
            required
          />
        </label>
        <label className="field">
          <span>From (leave empty for today)</span>
          <input type="date" value={form.effectiveFrom} onChange={(e) => setForm((f) => ({ ...f, effectiveFrom: e.target.value }))} />
        </label>
        {form.mealsPerDay && !whole && <p className="error">Enter a whole number, 0 or more.</p>}
        {error && (
          <p className="error" role="alert">
            {error}
          </p>
        )}
        {notice && <p role="status">{notice}</p>}
        <button type="submit" className="primary" disabled={busy || !whole}>
          Save
        </button>
      </form>
      {data?.history.length > 0 && (
        <table className="list">
          <thead>
            <tr>
              <th>Meals a day</th>
              <th>From</th>
              <th>Changed</th>
            </tr>
          </thead>
          <tbody>
            {data.history.map((v) => (
              <tr key={v.id}>
                <td>{v.mealsPerDay}</td>
                <td>{formatDate(v.effectiveFrom)}</td>
                <td className="small muted">{formatDateTime(v.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
