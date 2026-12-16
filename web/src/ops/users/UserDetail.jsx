// IAM-S06 User detail (IAM-T-18; IAM-WF-05, IAM-SEC-05, IAM-SEC-07): status, live sessions,
// Deactivate and End sessions (OPS only; finance can view). Records are never deleted (IAM-AC-04).
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { useAuth } from '../../shared/auth.jsx';
import { formatDateTime } from '../../shared/format.js';
import { displayPhone } from '../../shared/auth/apps.js';

export function UserDetail() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const [user, setUser] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [busy, setBusy] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [reason, setReason] = useState('');
  const canAct = me?.role === 'OPS';

  const load = useCallback(async () => {
    try {
      setUser(await api.get(`/admin/users/${id}`));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, [id]);

  useEffect(() => void load(), [load]);

  async function act(fn) {
    setBusy(true);
    setError(null);
    setNotice(null);
    try {
      await fn();
      await load();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const deactivate = () =>
    act(async () => {
      await api.post(`/admin/users/${id}/deactivate`, reason.trim() ? { reason: reason.trim() } : {});
      setConfirming(false);
      setNotice('Account deactivated. All its sessions have ended; its records are kept.');
    });

  const endSessions = () =>
    act(async () => {
      const res = await api.post(`/admin/users/${id}/sessions/revoke`);
      setNotice(`${res.ended} session(s) ended. The account is still active and can log in again.`);
    });

  if (!user) return <section>{error ? <p className="error">{error}</p> : <p className="muted">Loading…</p>}</section>;
  const active = user.status === 'ACTIVE';

  return (
    <section>
      <p className="small">
        <Link to="..">← Users</Link>
      </p>
      <h1>{user.name}</h1>
      <dl className="facts">
        <dt>Role</dt>
        <dd>{user.role}</dd>
        <dt>Phone</dt>
        <dd>{displayPhone(user.phone)}</dd>
        {user.email && (
          <>
            <dt>Email</dt>
            <dd>{user.email}</dd>
          </>
        )}
        <dt>Status</dt>
        <dd className={`status-${user.status}`}>{user.status}</dd>
        <dt>Created</dt>
        <dd>{formatDateTime(user.createdAt)}</dd>
        {user.deactivatedAt && (
          <>
            <dt>Deactivated</dt>
            <dd>{formatDateTime(user.deactivatedAt)}</dd>
          </>
        )}
      </dl>

      <h2>Sessions</h2>
      {user.sessions.length ? (
        <table className="list">
          <thead>
            <tr>
              <th>App</th>
              <th>Started</th>
              <th>Last seen</th>
              <th>Expires</th>
            </tr>
          </thead>
          <tbody>
            {user.sessions.map((s) => (
              <tr key={s.id}>
                <td>{s.app}</td>
                <td>{formatDateTime(s.createdAt)}</td>
                <td>{formatDateTime(s.lastSeenAt)}</td>
                <td>{formatDateTime(s.expiresAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p className="muted">No open sessions.</p>
      )}

      {notice && <p role="status">{notice}</p>}
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}

      {canAct && active && (
        <div className="stack" style={{ marginTop: '1rem' }}>
          <div className="row">
            <button type="button" className="secondary" onClick={() => void endSessions()} disabled={busy || !user.sessions.length}>
              End sessions
            </button>
            {!confirming && (
              <button type="button" className="danger" onClick={() => setConfirming(true)} disabled={busy || me.id === user.id}>
                Deactivate
              </button>
            )}
          </div>
          {confirming && (
            <div className="card stack narrow">
              <p>
                Deactivate {user.name}? They can no longer log in and all their sessions end now. Their past records stay
                visible to ops and finance.
              </p>
              <label className="field">
                <span>Reason (optional)</span>
                <input value={reason} onChange={(e) => setReason(e.target.value)} maxLength={500} />
              </label>
              <div className="row">
                <button type="button" className="danger" onClick={() => void deactivate()} disabled={busy}>
                  Deactivate
                </button>
                <button type="button" className="link" onClick={() => setConfirming(false)}>
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
