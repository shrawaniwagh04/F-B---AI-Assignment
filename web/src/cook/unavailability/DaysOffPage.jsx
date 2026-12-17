// BKP-S01 Can't cook and BKP-S02 My days off (BKP-T-12; BKP design 8; BKP-WF-01, -05).
// Pick one or more working days and a reason; the server moves the lunches at once and says how many
// went to other cooks and how many could not be placed. Withdrawing does not bring lunches back (Q-61).
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate } from '../../shared/format.js';

const REASONS = [
  ['SICK', 'Sick'],
  ['GAS_EMPTY', 'Gas empty'],
  ['FESTIVAL', 'Festival'],
  ['OTHER', 'Other'],
];
const LABEL = Object.fromEntries([...REASONS, ['DEACTIVATED', 'Account closed']]);

export function DaysOffPage() {
  const [dates, setDates] = useState([]);
  const [pick, setPick] = useState('');
  const [reason, setReason] = useState('SICK');
  const [note, setNote] = useState('');
  const [result, setResult] = useState(null);
  const [error, setError] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => api.get('/cook/unavailability').then((r) => setItems(r.items), (e) => setError(e.message)), []);
  useEffect(() => void load(), [load]);

  function add() {
    if (pick && !dates.includes(pick)) setDates([...dates, pick].sort());
    setPick('');
  }
  async function submit(e) {
    e.preventDefault();
    if (!dates.length) return;
    setBusy(true);
    setError(null);
    try {
      const r = await api.post('/cook/unavailability', { dates, reason, ...(note && { note }) });
      setResult(r);
      setDates([]);
      setNote('');
      await load();
    } catch (err) {
      setError(err.details?.problems?.map((p) => p.issue).join('; ') || err.message);
    } finally {
      setBusy(false);
    }
  }
  async function withdraw(u) {
    if (!window.confirm(`Withdraw your day off on ${formatDate(u.date)}? Lunches already moved stay with the other cooks.`)) return;
    try {
      await api.post(`/cook/unavailability/${u.id}/withdraw`);
      await load();
    } catch (err) {
      setError(err.message);
    }
  }

  return (
    <section className="stack narrow">
      <h1>Can't cook</h1>
      <form className="stack" onSubmit={submit}>
        <div className="row">
          <input type="date" value={pick} onChange={(e) => setPick(e.target.value)} aria-label="Day" />
          <button type="button" onClick={add} disabled={!pick}>Add day</button>
        </div>
        {dates.length > 0 && (
          <ul className="plain">
            {dates.map((d) => (
              <li key={d}>{formatDate(d)} <button type="button" className="link" onClick={() => setDates(dates.filter((x) => x !== d))}>Remove</button></li>
            ))}
          </ul>
        )}
        <div className="row" role="radiogroup" aria-label="Reason">
          {REASONS.map(([k, label]) => (
            <button type="button" key={k} className={reason === k ? 'selected' : ''} aria-pressed={reason === k} onClick={() => setReason(k)}>{label}</button>
          ))}
        </div>
        <textarea placeholder="Note (optional)" maxLength={300} value={note} onChange={(e) => setNote(e.target.value)} />
        <button disabled={busy || !dates.length}>Report {dates.length || ''} day{dates.length === 1 ? '' : 's'} off</button>
      </form>
      {error && <p className="error">{error}</p>}
      {result && (
        <p>
          {result.moved} lunch{result.moved === 1 ? '' : 'es'} moved to other cooks
          {result.unfulfilled > 0 && `, ${result.unfulfilled} could not be placed (those customers are not charged)`}.
        </p>
      )}
      <h2>My days off</h2>
      {items.length === 0 ? <p className="muted">None reported.</p> : (
        <table className="list">
          <thead><tr><th>Day</th><th>Reason</th><th>Moved</th><th>Not placed</th><th /></tr></thead>
          <tbody>
            {items.map((u) => (
              <tr key={u.id}>
                <td>{formatDate(u.date)}{u.byOps && <div className="small muted">reported by Dabba</div>}</td>
                <td>{LABEL[u.reason]}{u.note && <div className="small muted">{u.note}</div>}</td>
                <td>{u.moved}</td>
                <td>{u.unfulfilled}</td>
                <td>{u.status === 'ACTIVE' && u.reason !== 'DEACTIVATED' ? <button className="link" onClick={() => withdraw(u)}>Withdraw</button> : <span className="small muted">{u.status === 'WITHDRAWN' ? 'Withdrawn' : ''}</span>}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </section>
  );
}
