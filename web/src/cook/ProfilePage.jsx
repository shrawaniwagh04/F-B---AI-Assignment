// COOK-S02 Profile (COOK-T-15; COOK-WF-01): name, bio, address, area, map pin, cooking start
// time (06:00–11:00, Q-11b default), dietary capabilities (fixed list, Q-05 default).
// Subscribers see only the area and distance, never the address (COOK-SEC-03).
import { useEffect, useState } from 'react';
import { api } from '../shared/api.js';
import { useCookProfile } from './useCookProfile.js';
import { MapPin } from './MapPin.jsx';

const DIET = [
  { code: 'JAIN', label: 'Jain (also counts as vegetarian)' },
  { code: 'VEG', label: 'Vegetarian' },
  { code: 'NO_PEANUT', label: 'No peanuts' },
  { code: 'NO_TREE_NUT', label: 'No tree nuts' },
  { code: 'NO_DAIRY', label: 'No dairy' },
  { code: 'NO_GLUTEN', label: 'No gluten' },
  { code: 'NO_SOY', label: 'No soy' },
  { code: 'NO_SESAME', label: 'No sesame' },
  { code: 'NO_EGG', label: 'No egg' },
];

export function ProfilePage() {
  const { profile, error: loadError, setProfile } = useCookProfile();
  const [form, setForm] = useState(null);
  const [codes, setCodes] = useState([]);
  const [error, setError] = useState(null);
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!profile || form) return;
    setForm({
      displayName: profile.displayName ?? '',
      bio: profile.bio ?? '',
      kitchenAddress: profile.kitchenAddress ?? '',
      areaName: profile.areaName ?? '',
      cookingStartTime: profile.cookingStartTime,
      pin: profile.lat !== null && profile.lng !== null ? { lat: profile.lat, lng: profile.lng } : null,
    });
    setCodes(profile.capabilities);
  }, [profile, form]);

  if (!form) return <section>{loadError ? <p className="error">{loadError}</p> : <p className="muted">Loading…</p>}</section>;

  const set = (k) => (e) => {
    setSaved(false);
    setForm((f) => ({ ...f, [k]: e.target.value }));
  };
  const toggle = (code) => {
    setSaved(false);
    setCodes((cs) => (cs.includes(code) ? cs.filter((c) => c !== code) : [...cs, code]));
  };

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const blank = (v) => (v.trim() === '' ? null : v.trim());
      await api.put('/cook/diet-capabilities', { codes });
      const p = await api.put('/cook/profile', {
        displayName: form.displayName.trim(),
        bio: blank(form.bio),
        kitchenAddress: blank(form.kitchenAddress),
        areaName: blank(form.areaName),
        cookingStartTime: form.cookingStartTime,
        lat: form.pin?.lat ?? null,
        lng: form.pin?.lng ?? null,
      });
      setProfile(p);
      setSaved(true);
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="narrow-wide">
      <h1>Your kitchen</h1>
      <form className="card stack" onSubmit={save}>
        <label className="field">
          <span>Name shown to subscribers</span>
          <input value={form.displayName} onChange={set('displayName')} maxLength={100} required />
        </label>
        <label className="field">
          <span>About your food</span>
          <textarea value={form.bio} onChange={set('bio')} maxLength={500} rows={3} />
        </label>
        <label className="field">
          <span>Kitchen address (only Dabba riders and operations see this)</span>
          <input value={form.kitchenAddress} onChange={set('kitchenAddress')} maxLength={300} />
        </label>
        <label className="field">
          <span>Area name (subscribers see this)</span>
          <input value={form.areaName} onChange={set('areaName')} maxLength={100} placeholder="e.g. Kothrud" />
        </label>
        <div className="field">
          <span>Kitchen location</span>
          <MapPin value={form.pin} onChange={(pin) => setForm((f) => ({ ...f, pin }))} />
        </div>
        <label className="field">
          <span>You start cooking at</span>
          <input type="time" min="06:00" max="11:00" value={form.cookingStartTime} onChange={set('cookingStartTime')} required />
          <span className="muted small">
            Between 06:00 and 11:00. Subscribers can change a day&apos;s meal until 15 minutes before this.
          </span>
        </label>
        <fieldset className="field">
          <legend>
            <span>Dietary needs you can always meet</span>
          </legend>
          {DIET.map((d) => (
            <label key={d.code} className="row">
              <input type="checkbox" checked={codes.includes(d.code)} onChange={() => toggle(d.code)} /> {d.label}
            </label>
          ))}
        </fieldset>
        {error && (
          <p className="error" role="alert">
            {error.message}
            {error.details?.problems?.map((p) => ` ${p.field}: ${p.issue}.`)}
          </p>
        )}
        {saved && <p role="status">Saved.</p>}
        <button type="submit" className="primary" disabled={busy}>
          Save
        </button>
      </form>
    </section>
  );
}
