// SUB-S06 Dietary needs (SUB-T-17, SUB-WF-03, FR-05, Q-05 default): fixed checklist plus a short note.
// Jain includes vegetarian. Cooks see these only on this person's own meals (SUB-SEC-02).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { explain } from './errors.js';

const LABELS = {
  JAIN: 'Jain', VEG: 'Vegetarian', PEANUT: 'No peanuts', TREE_NUT: 'No tree nuts', DAIRY: 'No dairy',
  GLUTEN: 'No gluten', SOY: 'No soy', SESAME: 'No sesame', EGG: 'No egg',
};
export const dietLabel = (c) => LABELS[c] ?? c;

export function DietPage() {
  const [diet, setDiet] = useState(null);
  const [codes, setCodes] = useState(new Set());
  const [note, setNote] = useState('');
  const [msg, setMsg] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    api.get('/me/diet').then((d) => {
      setDiet(d);
      setCodes(new Set(d.codes));
      setNote(d.note ?? '');
    }, (e) => setError(e.message));
  }, []);

  function toggle(c) {
    const next = new Set(codes);
    if (next.has(c)) next.delete(c);
    else next.add(c);
    if (next.has('JAIN')) next.add('VEG');
    setCodes(next);
  }

  async function save(e) {
    e.preventDefault();
    setError(null);
    try {
      const d = await api.put('/me/diet', { codes: [...codes], note: note || null });
      setCodes(new Set(d.codes));
      setMsg('Saved. Your upcoming lunches will follow these needs.');
    } catch (err) {
      setError(explain(err));
    }
  }

  if (!diet) return <p className="muted">{error ?? 'Loading…'}</p>;
  return (
    <form className="narrow-wide stack" onSubmit={save}>
      <h1>Dietary needs</h1>
      <p className="muted small">Your cook sees these for your meals only.</p>
      <div className="card stack">
        {diet.allowedCodes.map((c) => (
          <label key={c} className="row">
            <input type="checkbox" checked={codes.has(c)} onChange={() => toggle(c)} disabled={c === 'VEG' && codes.has('JAIN')} />
            {dietLabel(c)}
          </label>
        ))}
      </div>
      <label className="field">
        <span>Anything else (optional, up to 200 characters)</span>
        <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={200} placeholder="Less spicy please" />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      {msg && <p role="status">{msg}</p>}
      <button className="primary" type="submit">Save</button>
    </form>
  );
}
