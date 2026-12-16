// IAM-S05 Add user (IAM-T-18; IAM-WF-02, Q-37 default): ops create COOK, RIDER, OPS and
// FINANCE accounts. Subscribers sign themselves up. POST /admin/users (OPS only).
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../../shared/api.js';

const STAFF_ROLES = [
  { role: 'COOK', label: 'Cook' },
  { role: 'RIDER', label: 'Rider' },
  { role: 'OPS', label: 'Operations' },
  { role: 'FINANCE', label: 'Finance' },
];

export function AddUser() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ role: 'COOK', name: '', phone: '' });
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }));

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const user = await api.post('/admin/users', form);
      navigate(`../${user.id}`, { relative: 'path' });
    } catch (err) {
      setError(err);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="narrow">
      <p className="small">
        <Link to="..">← Users</Link>
      </p>
      <h1>Add user</h1>
      <form className="card stack" onSubmit={submit}>
        <label className="field">
          <span>Role</span>
          <select value={form.role} onChange={set('role')}>
            {STAFF_ROLES.map((r) => (
              <option key={r.role} value={r.role}>
                {r.label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span>Name</span>
          <input value={form.name} onChange={set('name')} maxLength={100} required />
        </label>
        <label className="field">
          <span>Mobile number (used to log in)</span>
          <input type="tel" value={form.phone} onChange={set('phone')} placeholder="98000 00000" required />
        </label>
        {error && (
          <p className="error" role="alert">
            {error.message}
            {error.details?.problems?.map((p) => ` ${p.field}: ${p.issue}.`)}
          </p>
        )}
        <button type="submit" className="primary" disabled={busy || !form.name.trim() || !form.phone.trim()}>
          Create account
        </button>
      </form>
    </section>
  );
}
