// FIN-S03 Cook payouts (FIN-T-11, FIN-T-16; FR-24): weekly list, breakdown and bank details. The bank
// account comes back masked (FIN-SEC-04); a new number is sent once and never shown again in full.
import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { api } from '../../shared/api.js';
import { formatDate, formatRupees } from '../../shared/format.js';

const KIND = { MEAL_CHARGE: 'Lunches delivered or late-cancelled', TRIAL_COST: 'Trial lunches', COOK_EARNING_UNBILLED: 'Failed lunches (not your fault)' };

export function PayoutsPage() {
  const [items, setItems] = useState(null);
  useEffect(() => void api.get('/cook/payouts').then((r) => setItems(r.items)), []);
  return (
    <section className="stack">
      <h1>Payouts</h1>
      <p className="muted small">Paid every week for the Monday–Sunday before. If deductions are more than earnings, the week pays ₹0 and the rest is taken from the next week.</p>
      {!items ? <p className="muted">Loading…</p> : items.length === 0 ? <p className="muted">No payouts yet.</p> : (
        <table className="list">
          <thead><tr><th>Week</th><th>Earnings</th><th>Deductions</th><th>Net</th><th>Status</th></tr></thead>
          <tbody>
            {items.map((p) => (
              <tr key={p.id}>
                <td><Link to={`/cook/payouts/${p.id}`}>{formatDate(p.periodStart)} – {formatDate(p.periodEnd)}</Link></td>
                <td>{formatRupees(p.earningsPaise)}</td>
                <td>{formatRupees(p.deductionsPaise)}</td>
                <td><strong>{formatRupees(p.netPaise)}</strong></td>
                <td className={`status-${p.status}`}>{p.status === 'PAID' ? `Paid (${p.paymentReference})` : p.status === 'SKIPPED_ZERO' ? 'Nothing to pay' : 'To be paid'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <BankForm />
    </section>
  );
}

export function PayoutDetail() {
  const { id } = useParams();
  const [p, setP] = useState(null);
  const [error, setError] = useState(null);
  useEffect(() => void api.get(`/cook/payouts/${id}`).then(setP, (e) => setError(e.message)), [id]);
  if (error) return <p className="error">{error}</p>;
  if (!p) return <p className="muted">Loading…</p>;
  return (
    <section className="stack narrow">
      <Link to="/cook/payouts">← Payouts</Link>
      <h1>{formatDate(p.periodStart)} – {formatDate(p.periodEnd)}</h1>
      <table className="list">
        <tbody>
          {Object.entries(p.meals).map(([k, v]) => (
            <tr key={k}><td>{KIND[k] ?? k} ({v.count})</td><td>{formatRupees(v.amountPaise)}</td></tr>
          ))}
          <tr><td>Earnings</td><td>{formatRupees(p.earningsPaise)}</td></tr>
          {p.deductions.map((d) => (
            <tr key={d.txnId}><td>Deduction (complaint #{d.incidentId})</td><td>−{formatRupees(d.amountPaise)}</td></tr>
          ))}
          {p.carriedInPaise !== 0 && <tr><td>Carried from earlier weeks</td><td>{formatRupees(p.carriedInPaise)}</td></tr>}
          <tr><td><strong>Net payout</strong></td><td><strong>{formatRupees(p.netPaise)}</strong></td></tr>
        </tbody>
      </table>
      <p className="small muted">Customers also paid Dabba's 10% commission of {formatRupees(p.commissionPaidByCustomersPaise)} on top of your price. It is not taken from your earnings.</p>
      {p.bank && <p className="small">Paid to {p.bank.accountName}, account {p.bank.accountNumber}</p>}
    </section>
  );
}

function BankForm() {
  const [bank, setBank] = useState(null);
  const [form, setForm] = useState({ accountName: '', accountNumber: '', ifsc: '' });
  const [msg, setMsg] = useState(null);
  const load = useCallback(() => api.get('/cook/bank').then((r) => setBank(r.bank)), []);
  useEffect(() => void load(), [load]);
  async function save(e) {
    e.preventDefault();
    try {
      const r = await api.put('/cook/bank', { ...form, ifsc: form.ifsc.toUpperCase() });
      setBank(r.bank);
      setForm({ accountName: '', accountNumber: '', ifsc: '' });
      setMsg('Saved.');
    } catch (err) {
      setMsg(err.details?.problems?.map((p) => `${p.field}: ${p.issue}`).join('; ') || err.message);
    }
  }
  return (
    <form className="stack narrow" onSubmit={save}>
      <h2>Bank account</h2>
      {bank ? <p>{bank.accountName} · {bank.accountNumber} · {bank.ifsc}</p> : <p className="muted">No bank account yet. Add one so Dabba can pay you.</p>}
      <input placeholder="Account holder name" value={form.accountName} onChange={(e) => setForm({ ...form, accountName: e.target.value })} required />
      <input placeholder="Account number" inputMode="numeric" value={form.accountNumber} onChange={(e) => setForm({ ...form, accountNumber: e.target.value })} required />
      <input placeholder="IFSC" value={form.ifsc} onChange={(e) => setForm({ ...form, ifsc: e.target.value })} required />
      <button>{bank ? 'Change bank account' : 'Save bank account'}</button>
      {msg && <p className="small">{msg}</p>}
    </form>
  );
}
