// FIN-S04 Ledger, FIN-S05 Payouts, FIN-S07 Refunds (FIN-T-16; FIN design 8; Q-29 default: on-screen
// and CSV). FINANCE only; the server guard() is the control (FIN-SEC-05). FIN-S06 Month end comes
// with reconciliation (FIN-T-14, slot 13).
import { useCallback, useEffect, useState } from 'react';
import { api, downloadCsv } from '../../shared/api.js';
import { formatDate, formatDateTime, formatRupees } from '../../shared/format.js';

const ACCOUNTS = ['CASH', 'SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE', 'REV_COMMISSION', 'BACKUP_DIFF', 'EXP_COMPENSATION', 'EXP_TRIAL', 'EXP_REFERRAL', 'EXP_FAILED_MEAL', 'REC_FAULT'];
const TYPES = ['ADVANCE', 'MEAL_CHARGE', 'NON_BILLABLE_CREDIT', 'COOK_EARNING_UNBILLED', 'TRIAL_COST', 'COMPENSATION', 'FAULT_DEDUCTION', 'REFERRAL_REWARD', 'PAYOUT', 'REFUND', 'REVERSAL'];
const clean = (o) => Object.fromEntries(Object.entries(o).filter(([, v]) => v !== ''));

function useList(path, query) {
  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const key = JSON.stringify(query);
  const load = useCallback(async () => {
    try {
      setItems((await api.get(path, { query: clean(JSON.parse(key)) })).items);
      setError(null);
    } catch (e) {
      setError(e.message);
    }
  }, [path, key]);
  useEffect(() => void load(), [load]);
  return { items, error, load, setError };
}

export function LedgerPage() {
  const [f, setF] = useState({ from: '', to: '', type: '', account: '', party: '' });
  const { items, error, load, setError } = useList('/fin/ledger', f);
  async function reverse(txnId) {
    const reason = window.prompt(`Reverse transaction ${txnId}? A new transaction with the opposite lines is posted. Reason:`);
    if (!reason) return;
    try {
      await api.post('/fin/reversals', { txnId, reason });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <section>
      <h1>Ledger</h1>
      <div className="filters">
        <input type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} aria-label="From" />
        <input type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} aria-label="To" />
        <select value={f.type} onChange={(e) => setF({ ...f, type: e.target.value })}><option value="">Any type</option>{TYPES.map((t) => <option key={t}>{t}</option>)}</select>
        <select value={f.account} onChange={(e) => setF({ ...f, account: e.target.value })}><option value="">Any account</option>{ACCOUNTS.map((a) => <option key={a}>{a}</option>)}</select>
        <input placeholder="Party id" inputMode="numeric" value={f.party} onChange={(e) => setF({ ...f, party: e.target.value })} />
        <button onClick={() => downloadCsv('/fin/ledger', clean(f), 'ledger.csv').catch((e) => setError(e.message))}>CSV</button>
      </div>
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead><tr><th>Txn</th><th>When</th><th>Type</th><th>Source</th><th>Account</th><th>Party</th><th>Amount</th><th /></tr></thead>
        <tbody>
          {(items ?? []).map((l, i) => {
            const first = i === 0 || items[i - 1].txnId !== l.txnId;
            return (
              <tr key={l.lineId}>
                <td>{first && l.txnId}</td>
                <td className="small">{first && formatDateTime(l.createdAt)}</td>
                <td>{first && l.type}{first && l.reversalOf && <div className="small muted">reverses {l.reversalOf}</div>}{first && l.note && <div className="small muted">{l.note}</div>}</td>
                <td className="small">{first && `${l.sourceType} ${l.sourceId}`}</td>
                <td>{l.account}</td>
                <td>{l.partyId ?? ''}</td>
                <td>{formatRupees(l.amountPaise)}</td>
                <td>{first && !l.reversalOf && l.type !== 'REVERSAL' && (l.reversedBy ? <span className="small muted">reversed by {l.reversedBy}</span> : <button className="link" onClick={() => reverse(l.txnId)}>Reverse</button>)}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </section>
  );
}

export function FinPayoutsPage() {
  const [f, setF] = useState({ week: '', status: '' });
  const { items, error, load, setError } = useList('/fin/payouts', f);
  async function paid(p) {
    const reference = window.prompt(`Mark ${formatRupees(p.netPaise)} to ${p.cookName} as paid. Bank reference (UTR):`);
    if (!reference) return;
    try {
      await api.post(`/fin/payouts/${p.id}/paid`, { reference });
      await load();
    } catch (e) {
      setError(e.message);
    }
  }
  return (
    <section>
      <h1>Payouts</h1>
      <div className="filters">
        <input type="date" value={f.week} onChange={(e) => setF({ ...f, week: e.target.value })} aria-label="Week" />
        <select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value })}><option value="">Any status</option>{['PENDING', 'PAID', 'SKIPPED_ZERO'].map((s) => <option key={s}>{s}</option>)}</select>
        <button onClick={() => downloadCsv('/fin/payouts', clean(f), 'payouts.csv').catch((e) => setError(e.message))}>CSV</button>
      </div>
      {error && <p className="error">{error}</p>}
      <table className="list">
        <thead><tr><th>Cook</th><th>Week</th><th>Earnings</th><th>Deductions</th><th>Carried in</th><th>Net</th><th>Bank</th><th>Status</th><th /></tr></thead>
        <tbody>
          {(items ?? []).map((p) => (
            <tr key={p.id}>
              <td>{p.cookName}</td>
              <td className="small">{formatDate(p.periodStart)} – {formatDate(p.periodEnd)}</td>
              <td>{formatRupees(p.earningsPaise)}</td>
              <td>{formatRupees(p.deductionsPaise)}</td>
              <td>{formatRupees(p.carriedInPaise)}</td>
              <td><strong>{formatRupees(p.netPaise)}</strong></td>
              <td className="small">{p.bank ? `${p.bank.accountName} ${p.bank.accountNumber} ${p.bank.ifsc}` : <span className="error">No bank account</span>}</td>
              <td className={`status-${p.status}`}>{p.status}{p.paymentReference && <div className="small muted">{p.paymentReference}</div>}</td>
              <td>{p.status === 'PENDING' && <button className="link" onClick={() => paid(p)}>Mark paid</button>}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}

export function RefundsPage() {
  const [id, setId] = useState('');
  const [c, setC] = useState(null);
  const [amount, setAmount] = useState('');
  const [key, setKey] = useState(() => crypto.randomUUID());
  const [error, setError] = useState(null);
  const [done, setDone] = useState(null);
  async function find(e) {
    e?.preventDefault();
    setDone(null);
    try {
      setC(await api.get(`/fin/subscribers/${id}/credit`));
      setError(null);
    } catch (err) {
      setC(null);
      setError(err.message);
    }
  }
  async function refund(e) {
    e.preventDefault();
    // Typed rupees are only turned into paise for the request; the server checks it against the credit.
    const paise = Math.round(Number(amount) * 100);
    if (!window.confirm(`Refund ${formatRupees(paise)} of Dabba credit to ${c.name}'s payment method?`)) return;
    try {
      const r = await api.post('/fin/refunds', { subscriberId: c.subscriberId, amountPaise: paise, idempotencyKey: key });
      setDone(r);
      setKey(crypto.randomUUID());
      setAmount('');
      await find();
    } catch (err) {
      setError(err.message);
    }
  }
  return (
    <section className="stack narrow">
      <h1>Refunds</h1>
      <form className="filters" onSubmit={find}>
        <input placeholder="Subscriber id" inputMode="numeric" value={id} onChange={(e) => setId(e.target.value)} required />
        <button>Find</button>
      </form>
      {error && <p className="error">{error}</p>}
      {done && <p>Refunded {formatRupees(done.amountPaise)} in {done.parts.length} gateway refund(s).</p>}
      {c && (
        <>
          <p><strong>{c.name}</strong> · {c.phone}</p>
          <p>Dabba credit: <strong>{formatRupees(c.creditPaise)}</strong></p>
          {c.creditPaise > 0 && (
            <form className="stack" onSubmit={refund}>
              <input type="number" min="0.01" step="0.01" max={c.creditPaise / 100} placeholder="Amount in ₹" value={amount} onChange={(e) => setAmount(e.target.value)} required />
              <button>Refund to payment method</button>
            </form>
          )}
          <h2>Past refunds</h2>
          <ul className="plain">
            {c.refunds.map((r) => (
              <li key={r.id}>{formatDateTime(r.at)} · {formatRupees(r.amountPaise)} · {r.status}{!r.byUserId && ' · automatic (late payment)'}</li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}
