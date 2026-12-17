// CHG-S01 – S03 (CHG-T-13; CHG-WF-01, -04, -05, -06): one lunch's actions inside SUB-S05.
// Before the cut-off: Skip / Undo, Change address / Undo, with a "Change by 08:45" countdown.
// After it: only "Cancel (you will be charged)", with the warning (CHG-S03). The server re-checks
// every request on its own clock (CHG-RL-02).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatRupees, formatTime } from '../../shared/format.js';
import { BackupBanner } from './BackupBanner.jsx';

function useNow(ms = 30000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), ms);
    return () => clearInterval(id);
  }, [ms]);
  return now;
}

function left(ms) {
  if (ms <= 0) return null;
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  return h >= 24 ? null : h ? `${h} h ${m} min left` : `${m} min left`;
}

export function DaySheet({ meal, addresses, defaultAddressId, onChanged }) {
  const now = useNow();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [warn, setWarn] = useState(null);
  const open = meal.canChange && Date.parse(meal.cutoffAt) > now;
  const lateOk = ['SCHEDULED', 'LOCKED', 'READY'].includes(meal.status) && !open;

  async function act(fn) {
    setBusy(true);
    setError(null);
    try {
      await fn();
      setWarn(null);
      await onChanged();
    } catch (err) {
      if (err.code === 'AFTER_CUTOFF' && err.details.lateCancelAllowed) setWarn(err.details.chargePaise);
      else if (err.code === 'CAPACITY_FULL') setError('The cook is full that day now, so it cannot be put back.');
      else if (err.code === 'OUT_OF_AREA') setError('That address is too far from the cook.');
      else setError(err.message);
      await onChanged();
    } finally {
      setBusy(false);
    }
  }
  const post = (path, body = {}) => act(() => api.post(`/meals/${meal.id}/${path}`, body));

  return (
    <div className="stack small">
      <BackupBanner meal={meal} />
      {open && <span className="muted">Change by {formatTime(meal.cutoffAt)}{left(Date.parse(meal.cutoffAt) - now) ? ` · ${left(Date.parse(meal.cutoffAt) - now)}` : ''}</span>}
      <div className="row">
        {open && meal.status === 'SCHEDULED' && <button className="link" disabled={busy} onClick={() => post('skip')}>Skip</button>}
        {open && meal.status === 'SKIPPED' && <button className="link" disabled={busy} onClick={() => post('unskip')}>Undo skip</button>}
        {open && meal.status === 'SCHEDULED' && (
          <select
            aria-label="Deliver this day to"
            value={meal.deliveryAddressId}
            disabled={busy}
            onChange={(e) =>
              Number(e.target.value) === defaultAddressId
                ? act(() => api.delete(`/meals/${meal.id}/address`))
                : post('address', { addressId: Number(e.target.value) })
            }
          >
            {addresses.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}
          </select>
        )}
        {lateOk && !warn && <button className="link" disabled={busy} onClick={() => setWarn(meal.mealPricePaise)}>Cancel (you will be charged)</button>}
      </div>
      {warn && (
        <div className="card stack" role="alertdialog">
          <p>Your cook has already bought ingredients. You will be charged {formatRupees(warn)} for this lunch and it won’t be delivered.</p>
          <div className="row">
            <button className="danger" disabled={busy} onClick={() => post('late-cancel', { confirmCharge: true })}>Cancel and pay</button>
            <button className="secondary" onClick={() => setWarn(null)}>Keep lunch</button>
          </div>
        </div>
      )}
      {error && <p className="error" role="alert">{error}</p>}
    </div>
  );
}
