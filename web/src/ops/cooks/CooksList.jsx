// COOK-S07 Ops cooks list (COOK-T-16; COOK design 5.2, 6, 8): status, capacity, price, menu
// published?, hide / show. Ops cannot change a cook's price, menu or capacity (COOK-RL-01).
// FINANCE can view (GET /ops/cooks); only OPS can hide or show.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { useAuth } from '../../shared/auth.jsx';
import { formatRupees } from '../../shared/format.js';

export function CooksList() {
  const { user } = useAuth();
  const [status, setStatus] = useState('');
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [busyId, setBusyId] = useState(null);

  const load = useCallback(async () => {
    try {
      setItems((await api.get('/ops/cooks', { query: { status: status || undefined } })).items);
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, [status]);
  useEffect(() => void load(), [load]);

  async function setCookStatus(c, next) {
    setBusyId(c.id);
    setError(null);
    try {
      await api.patch(`/ops/cooks/${c.id}/status`, { status: next });
      await load();
    } catch (err) {
      setError(err.details?.activationMissing ? `${err.message}: ${err.details.activationMissing.join(', ')}` : err.message);
    } finally {
      setBusyId(null);
    }
  }

  return (
    <section>
      <div className="row between">
        <h1>Cooks</h1>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Status">
          <option value="">All</option>
          <option value="ACTIVE">Live</option>
          <option value="INACTIVE">Hidden or not set up</option>
        </select>
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      <table className="list">
        <thead>
          <tr>
            <th>Cook</th>
            <th>Kitchen</th>
            <th>Status</th>
            <th>Meals a day</th>
            <th>Price (customer pays)</th>
            <th>Menu this / next week</th>
            {user?.role === 'OPS' && <th />}
          </tr>
        </thead>
        <tbody>
          {(items ?? []).map((c) => (
            <tr key={c.id}>
              <td>
                {c.displayName}
                {c.accountStatus !== 'ACTIVE' && <div className="small error">Account deactivated</div>}
              </td>
              <td className="small">
                {c.areaName ?? '—'}
                <div className="muted">{c.kitchenAddress ?? 'No address'}</div>
              </td>
              <td className={c.status === 'ACTIVE' ? 'status-ACTIVE' : 'muted'}>
                {c.status === 'ACTIVE' ? 'Live' : c.activationMissing.length ? 'Not set up' : 'Hidden'}
              </td>
              <td>{c.mealsPerDay ?? '—'}</td>
              <td>
                {c.price ? (
                  <>
                    {formatRupees(c.price.cookPricePaise, { paise: false })}{' '}
                    <span className="muted small">({formatRupees(c.price.mealPricePaise)})</span>
                  </>
                ) : (
                  '—'
                )}
              </td>
              <td>
                {c.menuPublishedThisWeek ? '✓' : '✗'} / {c.menuPublishedNextWeek ? '✓' : '✗'}
              </td>
              {user?.role === 'OPS' && (
                <td>
                  {c.status === 'ACTIVE' ? (
                    <button type="button" className="secondary" disabled={busyId === c.id} onClick={() => void setCookStatus(c, 'INACTIVE')}>
                      Hide from search
                    </button>
                  ) : (
                    !c.activationMissing.length && (
                      <button type="button" className="secondary" disabled={busyId === c.id} onClick={() => void setCookStatus(c, 'ACTIVE')}>
                        Show in search
                      </button>
                    )
                  )}
                </td>
              )}
            </tr>
          ))}
          {items && !items.length && (
            <tr>
              <td colSpan={7} className="muted">
                No cooks.
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </section>
  );
}
