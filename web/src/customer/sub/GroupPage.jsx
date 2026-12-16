// SUB-S08 Group (SUB-T-17, SUB-WF-05, Q-04 default): invite people by phone, see pending and
// accepted invites, and add an accepted person to an active subscription (same address, own diet).
// JoinPage accepts an invite link /customer/join/<token>.
import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDateTime, formatRupees } from '../../shared/format.js';
import { explain } from './errors.js';

export function GroupPage() {
  const [invites, setInvites] = useState([]);
  const [subs, setSubs] = useState([]);
  const [phone, setPhone] = useState('');
  const [link, setLink] = useState(null);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const load = useCallback(async () => {
    setInvites((await api.get('/groups/invites')).items);
    setSubs((await api.get('/subscriptions')).items.filter((s) => s.isOwner && s.status === 'ACTIVE'));
  }, []);
  useEffect(() => void load(), [load]);

  async function sendInvite(e) {
    e.preventDefault();
    setError(null);
    try {
      const r = await api.post('/groups/invites', { phone });
      setLink(`${window.location.origin}${r.link}`);
      setPhone('');
      await load();
    } catch (err) {
      setError(explain(err));
    }
  }

  async function add(subscriptionId, userId) {
    setError(null);
    setNotice(null);
    try {
      const r = await api.post(`/subscriptions/${subscriptionId}/members`, { userId, dietMismatchAck: true });
      if (r.checkout) window.location.assign(r.checkout.url);
      else setNotice(`Added. ${formatRupees(r.purchase.creditAppliedPaise)} paid from credit.`);
    } catch (err) {
      setError(explain(err));
    }
  }

  return (
    <section className="narrow-wide stack">
      <h1>Group</h1>
      <p className="muted small">You pay for everyone. Each person gets one lunch a day at the same address and keeps their own dietary needs.</p>
      <form className="card row" onSubmit={sendInvite}>
        <input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone number" required />
        <button className="primary" type="submit">Invite</button>
      </form>
      {link && <p className="card small">Send this link (valid 72 hours): <code>{link}</code></p>}
      {error && <p className="error" role="alert">{error}</p>}
      {notice && <p role="status">{notice}</p>}
      <table className="list">
        <thead><tr><th>Phone</th><th>Status</th><th /></tr></thead>
        <tbody>
          {invites.map((i) => (
            <tr key={i.id}>
              <td>{i.acceptedName ?? i.phone}</td>
              <td>{i.status === 'PENDING' ? `Waiting (until ${formatDateTime(i.expiresAt)})` : i.status === 'ACCEPTED' ? 'Joined' : 'Expired'}</td>
              <td>
                {i.status === 'ACCEPTED' &&
                  subs.map((s) => (
                    <button key={s.id} className="link" onClick={() => add(s.id, i.acceptedBy)}>Add to {s.cook.displayName}</button>
                  ))}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function JoinPage() {
  const { token } = useParams();
  const navigate = useNavigate();
  const [error, setError] = useState(null);
  async function accept() {
    try {
      const r = await api.post(`/groups/invites/${encodeURIComponent(token)}/accept`, {});
      navigate('/customer/subscriptions', { state: { joined: r.ownerName } });
    } catch (err) {
      setError(err.status === 404 ? 'This invite link is not valid any more. Ask for a new one.' : err.message);
    }
  }
  return (
    <section className="narrow stack">
      <h1>Join a lunch group</h1>
      <p>Someone invited you to have lunch through Dabba with them. They pay; you keep your own dietary needs.</p>
      {error ? <p className="error">{error} <Link to="/customer">Home</Link></p> : <button className="primary" onClick={accept}>Join</button>}
    </section>
  );
}
