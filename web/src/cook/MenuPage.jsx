// COOK-S03 Weekly menu (COOK-T-15; COOK-WF-02, Q-14 default, D-16): week picker, one dish per
// day Monday–Friday, Save, Publish; rows are locked once the day's cut-off has passed (D-10).
// Menu text is shown as plain text: React escapes it (COOK-SEC-04).
import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { api } from '../shared/api.js';
import { formatDate } from '../shared/format.js';
import { useCookProfile } from './useCookProfile.js';
import { addDays, DAY_NAMES, weekDates } from './week.js';

const emptyRows = (weekStart) => weekDates(weekStart).map((date) => ({ date, dishName: '', description: '' }));

export function MenuPage() {
  const { profile } = useCookProfile();
  const [params, setParams] = useSearchParams();
  const thisWeek = profile?.menus.thisWeek.weekStart;
  const weekStart = params.get('week') ?? profile?.menus.nextWeek.weekStart;
  const [menu, setMenu] = useState(null);
  const [rows, setRows] = useState([]);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!weekStart) return;
    try {
      const m = await api.get(`/cook/menus/${weekStart}`);
      setMenu(m);
      const byDate = new Map(m.days.map((d) => [d.date, d]));
      setRows(emptyRows(weekStart).map((r) => ({ ...r, ...byDate.get(r.date), description: byDate.get(r.date)?.description ?? '' })));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, [weekStart]);

  useEffect(() => {
    setNotice(null);
    void load();
  }, [load]);

  if (!profile || !menu) return <section>{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</section>;

  const locked = new Set(menu.lockedDates);
  const published = menu.status === 'PUBLISHED';
  const pastWeek = weekStart < thisWeek;
  // A draft is saved whole until its week starts (the server refuses a week in the past);
  // after publishing, or once the week is under way, each unlocked day is saved on its own.
  const wholeWeek = !published && !pastWeek && (weekStart > thisWeek || !locked.size);
  const perDay = !pastWeek && !wholeWeek && Boolean(menu.id);
  const editable = wholeWeek || perDay;
  const filled = rows.filter((r) => r.dishName.trim());
  const weeks = [0, 7, 14, 21].map((n) => addDays(thisWeek, n));

  const setRow = (i, k) => (e) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, [k]: e.target.value } : r)));

  async function run(fn, done) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      await load();
      setNotice(done);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const payload = () =>
    filled.map((r) => ({ date: r.date, dishName: r.dishName.trim(), description: r.description.trim() || null }));

  const save = () => run(() => api.put(`/cook/menus/${weekStart}`, { days: payload() }), 'Saved.');
  const publish = () =>
    run(async () => {
      await api.put(`/cook/menus/${weekStart}`, { days: payload() });
      await api.post(`/cook/menus/${weekStart}/publish`);
    }, 'Published. Subscribers can now see this menu.');
  const saveDay = (r) =>
    run(
      () => api.patch(`/cook/menus/${weekStart}/days/${r.date}`, { dishName: r.dishName.trim(), description: r.description.trim() || null }),
      `${formatDate(r.date)} updated.`,
    );

  return (
    <section>
      <div className="row between">
        <h1>Weekly menu</h1>
        <select value={weekStart} onChange={(e) => setParams({ week: e.target.value })} aria-label="Week">
          {weeks.map((w) => (
            <option key={w} value={w}>
              Week of {formatDate(w)}
              {w === thisWeek ? ' (this week)' : ''}
            </option>
          ))}
        </select>
      </div>
      <p className="muted">
        {published ? 'Published. You can change a day until 15 minutes before you start cooking that day.' : 'Draft: subscribers cannot see it yet.'}
      </p>
      <div className="stack">
        {rows.map((r, i) => {
          const isLocked = locked.has(r.date);
          return (
            <div key={r.date} className="card stack">
              <div className="row between">
                <strong>
                  {DAY_NAMES[i]} <span className="muted small">{formatDate(r.date)}</span>
                </strong>
                {isLocked && <span className="muted small">Locked: cut-off passed</span>}
              </div>
              <input
                value={r.dishName}
                onChange={setRow(i, 'dishName')}
                maxLength={80}
                placeholder="Dish, e.g. Dal tadka, jeera rice, phulka"
                disabled={isLocked || !editable || busy}
                aria-label={`${DAY_NAMES[i]} dish`}
              />
              <input
                value={r.description}
                onChange={setRow(i, 'description')}
                maxLength={300}
                placeholder="Short description (optional)"
                disabled={isLocked || !editable || busy}
                aria-label={`${DAY_NAMES[i]} description`}
              />
              {perDay && !isLocked && (
                <div>
                  <button type="button" className="secondary" onClick={() => void saveDay(r)} disabled={busy || !r.dishName.trim()}>
                    Save {DAY_NAMES[i]}
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {wholeWeek && (
        <div className="row" style={{ marginTop: '1rem' }}>
          <button type="button" className="secondary" onClick={() => void save()} disabled={busy}>
            Save draft
          </button>
          <button type="button" className="primary" onClick={() => void publish()} disabled={busy || filled.length !== 5}>
            Publish
          </button>
          {filled.length !== 5 && <span className="muted small">Fill in all five days to publish.</span>}
        </div>
      )}
    </section>
  );
}
