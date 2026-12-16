// In-app notification feed (DESIGN.md Section 7): GET /me/notifications, mark read.
import { useCallback, useEffect, useState } from 'react';
import { api } from './api.js';
import { formatDateTime } from './format.js';

export function NotificationBell() {
  const [open, setOpen] = useState(false);
  const [feed, setFeed] = useState({ items: [], unreadCount: 0 });
  const [error, setError] = useState(null);

  const load = useCallback(async () => {
    try {
      setFeed(await api.get('/me/notifications', { query: { limit: 20 } }));
      setError(null);
    } catch (err) {
      setError(err.message);
    }
  }, []);

  useEffect(() => {
    void load();
    const t = setInterval(load, 60_000);
    return () => clearInterval(t);
  }, [load]);

  async function markRead(id) {
    await api.post(`/me/notifications/${id}/read`);
    void load();
  }

  async function markAll() {
    await api.post('/me/notifications/read-all');
    void load();
  }

  return (
    <div className="bell">
      <button type="button" className="link" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        🔔{feed.unreadCount > 0 && <span className="badge">{feed.unreadCount}</span>}
        <span className="sr-only">Notifications</span>
      </button>
      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="row between">
            <strong>Notifications</strong>
            {feed.unreadCount > 0 && (
              <button type="button" className="link" onClick={markAll}>
                Mark all read
              </button>
            )}
          </div>
          {error && <p className="error">{error}</p>}
          {!error && feed.items.length === 0 && <p className="muted">Nothing yet.</p>}
          <ul>
            {feed.items.map((n) => (
              <li key={n.id} className={n.readAt ? 'read' : 'unread'}>
                <div>{n.title}</div>
                {n.body && <div className="muted small">{n.body}</div>}
                <div className="row between small muted">
                  <span>{formatDateTime(n.createdAt)}</span>
                  {!n.readAt && (
                    <button type="button" className="link" onClick={() => markRead(n.id)}>
                      Mark read
                    </button>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
