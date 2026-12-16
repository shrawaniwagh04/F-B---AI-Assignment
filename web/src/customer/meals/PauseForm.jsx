// CHG-S04 Pause (CHG-T-13, CHG-WF-02, CHG-EC-02, Q-09 default): a date range; the result lists
// "Paused 8 days; 17 Dec not paused (past change time)".
import { useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate } from '../../shared/format.js';

const REASON = { AFTER_CUTOFF: 'past change time', NO_MEAL: 'no lunch that day', ALREADY_PAUSED: 'already paused' };

export function PauseForm({ subscriptionId, members, onChanged }) {
  const [form, setForm] = useState({ userId: members[0]?.userId ?? '', fromDate: '', toDate: '' });
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      const r = await api.post('/pauses', { subscriptionId, userId: Number(form.userId), fromDate: form.fromDate, toDate: form.toDate });
      setResult(r);
      await onChanged();
    } catch (err) {
      setError(err.details?.problems?.map((p) => p.issue).join('; ') || err.message);
    }
  }

  return (
    <form className="card stack" onSubmit={submit}>
      <h2>Pause</h2>
      {members.length > 1 && (
        <select value={form.userId} onChange={(e) => setForm({ ...form, userId: e.target.value })}>
          {members.map((m) => <option key={m.userId} value={m.userId}>{m.name}</option>)}
        </select>
      )}
      <div className="row">
        <input type="date" value={form.fromDate} onChange={(e) => setForm({ ...form, fromDate: e.target.value })} required aria-label="From" />
        <input type="date" value={form.toDate} onChange={(e) => setForm({ ...form, toDate: e.target.value })} required aria-label="To" />
        <button className="primary" type="submit">Pause</button>
      </div>
      <p className="muted small">Paused lunches go to your Dabba credit. The subscription still ends on the same day.</p>
      {error && <p className="error" role="alert">{error}</p>}
      {result && (
        <p role="status">
          Paused {result.paused.length} day{result.paused.length === 1 ? '' : 's'}
          {result.notPaused.map((n) => `; ${formatDate(n.date)} not paused (${REASON[n.reason] ?? n.reason.toLowerCase()})`).join('')}.
        </p>
      )}
    </form>
  );
}
