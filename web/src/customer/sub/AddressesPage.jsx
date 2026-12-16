// SUB-S07 Addresses (SUB-T-17, FR-42): saved delivery addresses with a map pin, a drop note for
// the rider and "Reception only". An address used by a subscription cannot be deleted.
import { useCallback, useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { MapPin } from '../../cook/MapPin.jsx';
import { explain } from './errors.js';

const EMPTY = { label: '', address: '', dropNote: '', receptionOnly: false, point: null };

export function AddressesPage() {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(EMPTY);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState(null);

  const load = useCallback(async () => setItems((await api.get('/me/addresses')).items), []);
  useEffect(() => void load().catch((e) => setError(e.message)), [load]);

  async function save(e) {
    e.preventDefault();
    setError(null);
    const body = { label: form.label, address: form.address, dropNote: form.dropNote || null, receptionOnly: form.receptionOnly, ...form.point };
    try {
      if (editing) await api.put(`/me/addresses/${editing}`, body);
      else await api.post('/me/addresses', body);
      setForm(EMPTY);
      setEditing(null);
      await load();
    } catch (err) {
      setError(explain(err));
    }
  }

  async function remove(id) {
    setError(null);
    try {
      await api.delete(`/me/addresses/${id}`);
      await load();
    } catch (err) {
      setError(err.status === 409 ? 'This address is used by a subscription, so it cannot be deleted.' : explain(err));
    }
  }

  function edit(a) {
    setEditing(a.id);
    setForm({ label: a.label, address: a.address, dropNote: a.dropNote ?? '', receptionOnly: a.receptionOnly, point: { lat: a.lat, lng: a.lng } });
  }

  return (
    <section className="narrow-wide stack">
      <h1>Delivery addresses</h1>
      {items.length === 0 && <p className="muted">No addresses yet. Add where your lunch should come.</p>}
      {items.map((a) => (
        <div key={a.id} className="card row between">
          <div>
            <strong>{a.label}</strong>
            <div className="small">{a.address}</div>
            {a.dropNote && <div className="small muted">Note for the rider: {a.dropNote}</div>}
            {a.receptionOnly && <div className="small muted">Reception only</div>}
          </div>
          <div className="row">
            <button className="link" onClick={() => edit(a)}>Edit</button>
            <button className="link" onClick={() => remove(a.id)}>Delete</button>
          </div>
        </div>
      ))}
      <form className="card stack" onSubmit={save}>
        <h2>{editing ? 'Edit address' : 'Add an address'}</h2>
        <label className="field">
          <span>Name (e.g. Office)</span>
          <input value={form.label} onChange={(e) => setForm({ ...form, label: e.target.value })} maxLength={40} required />
        </label>
        <label className="field">
          <span>Address</span>
          <textarea value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} maxLength={300} required />
        </label>
        <MapPin value={form.point} onChange={(point) => setForm({ ...form, point })} hint="Click the map where the lunch should be delivered." />
        <label className="field">
          <span>Note for the rider (optional)</span>
          <input value={form.dropNote} onChange={(e) => setForm({ ...form, dropNote: e.target.value })} maxLength={200} placeholder="Leave at reception, 3rd floor" />
        </label>
        <label className="row">
          <input type="checkbox" checked={form.receptionOnly} onChange={(e) => setForm({ ...form, receptionOnly: e.target.checked })} />
          Riders may only go as far as reception
        </label>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row">
          <button className="primary" type="submit" disabled={!form.point}>{editing ? 'Save' : 'Add address'}</button>
          {editing && <button type="button" className="secondary" onClick={() => (setEditing(null), setForm(EMPTY))}>Cancel</button>}
        </div>
      </form>
    </section>
  );
}
