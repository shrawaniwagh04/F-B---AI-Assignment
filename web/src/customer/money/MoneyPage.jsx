// FIN-S02 My money (FIN-T-16, FIN design 8): paid this month, Dabba credit, credit history and the
// outcome of each lunch. All amounts come from the server (SEC-B10).
import { useEffect, useState } from 'react';
import { api } from '../../shared/api.js';
import { formatDate, formatDateTime, formatRupees } from '../../shared/format.js';

const HISTORY = {
  ADVANCE: 'Used on a purchase',
  NON_BILLABLE_CREDIT: 'Lunch not charged',
  COMPENSATION: 'Compensation',
  REFERRAL_REWARD: 'Referral reward',
  REFUND: 'Refunded to your payment method',
  REVERSAL: 'Correction',
};
const OUTCOME = { CHARGED: 'Charged', CREDITED: 'Credited to Dabba credit', TRIAL: 'Free trial', NOT_SETTLED: 'Not settled yet' };

export function MoneyPage() {
  const [m, setM] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => void api.get('/me/money').then(setM, (e) => setError(e.message)), []);
  if (error) return <p className="error">{error}</p>;
  if (!m) return <p className="muted">Loading…</p>;
  return (
    <section className="stack">
      <h1>My money</h1>
      <div className="cards">
        <div className="card"><div className="small muted">Paid this month</div><strong>{formatRupees(m.paidThisMonthPaise)}</strong></div>
        <div className="card"><div className="small muted">Dabba credit</div><strong>{formatRupees(m.creditPaise)}</strong>
          <div className="small muted">Used first on your next purchase. Ask us to refund it to your payment method.</div></div>
      </div>
      <h2>Credit history</h2>
      {m.creditHistory.length === 0 ? <p className="muted">No credit yet.</p> : (
        <table className="list">
          <thead><tr><th>When</th><th>What</th><th>Amount</th></tr></thead>
          <tbody>
            {m.creditHistory.map((h) => (
              <tr key={`${h.txnId}-${h.type}`}>
                <td className="small">{formatDateTime(h.at)}</td>
                <td>{HISTORY[h.type] ?? h.type}</td>
                <td className={h.amountPaise < 0 ? 'muted' : ''}>{h.amountPaise > 0 ? '+' : ''}{formatRupees(h.amountPaise)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <h2>This month's lunches</h2>
      <table className="list">
        <thead><tr><th>Day</th><th>Status</th><th>Price</th><th>Outcome</th></tr></thead>
        <tbody>
          {m.meals.map((x) => (
            <tr key={x.mealId}>
              <td>{formatDate(x.date)}</td>
              <td className={`status-${x.status}`}>{x.status}</td>
              <td>{formatRupees(x.pricePaise)}</td>
              <td>{OUTCOME[x.outcome]}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <h2>Payments</h2>
      <ul className="plain">
        {m.payments.map((p) => (
          <li key={p.id}>{formatDateTime(p.at)} · {formatRupees(p.amountPaise)} · <span className={`status-${p.status}`}>{p.status}</span></li>
        ))}
      </ul>
    </section>
  );
}
