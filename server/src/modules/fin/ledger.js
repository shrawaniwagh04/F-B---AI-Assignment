// MOD-13 FIN ledger core (FIN-T-02, FIN design 4, 4.1, 5.6; FIN-RL-04, -05, -06, FIN-SEC-06, -07).
// Every money movement is one balanced transaction: lines sum to 0 (debit > 0, credit < 0).
// The same idempotency key returns the first transaction, so a retry never posts twice.
// ledger_txn and ledger_line are insert-only (triggers from 013_fin.sql).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import { assertPaise } from '../../core/money.js';
import { fail } from '../../core/errors.js';

export const ACCOUNTS = Object.freeze([
  'CASH', 'SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE', 'REV_COMMISSION', 'BACKUP_DIFF',
  'EXP_COMPENSATION', 'EXP_TRIAL', 'EXP_REFERRAL', 'EXP_FAILED_MEAL', 'REC_FAULT',
]);
/** Accounts kept per party (subscriber or cook). */
export const PARTY_ACCOUNTS = Object.freeze(['SUB_ADVANCE', 'SUB_CREDIT', 'COOK_PAYABLE']);

/**
 * Post a transaction. { type, sourceType, sourceId, lines: [{ account, partyId, amountPaise }],
 * idempotencyKey, createdBy, reversalOf }. Zero lines are dropped. Returns the txn id.
 */
export function post({ type, sourceType, sourceId, lines, idempotencyKey, createdBy = null, reversalOf = null, note = null }, conn) {
  if (!idempotencyKey) throw new Error('ledger.post needs an idempotency key (FIN-SEC-07)');
  const kept = lines.filter((l) => l.amountPaise !== 0);
  let total = 0;
  for (const l of kept) {
    if (!ACCOUNTS.includes(l.account)) throw new Error(`Unknown ledger account ${l.account}`);
    assertPaise(l.amountPaise, `${l.account} amount`);
    if (PARTY_ACCOUNTS.includes(l.account) && !l.partyId) throw new Error(`${l.account} needs a party`);
    total += l.amountPaise;
  }
  if (total !== 0) throw new Error(`Ledger transaction ${type} does not balance: lines sum to ${total} paise (FIN-RL-04)`);
  if (!kept.length) throw new Error(`Ledger transaction ${type} has no lines`);
  return tx.immediate((c) => {
    const existing = c.prepare('SELECT id FROM ledger_txn WHERE idempotency_key = ?').get(idempotencyKey);
    if (existing) return existing.id;
    const { lastInsertRowid } = c
      .prepare(
        `INSERT INTO ledger_txn (type, source_type, source_id, reversal_of, idempotency_key, note, created_at, created_by)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      )
      .run(type, sourceType, sourceId, reversalOf, idempotencyKey, note, nowIso(), createdBy);
    const txnId = Number(lastInsertRowid);
    const ins = c.prepare('INSERT INTO ledger_line (txn_id, account, party_id, amount_paise) VALUES (?, ?, ?, ?)');
    for (const l of kept) ins.run(txnId, l.account, l.partyId ?? null, l.amountPaise);
    return txnId;
  }, conn);
}

/** Σ amounts on an account (optionally for one party, optionally only txns created before `before`). */
export function balance(account, partyId = null, { before = null } = {}, conn = db()) {
  const where = ['l.account = ?'];
  const args = [account];
  if (partyId !== null) (where.push('l.party_id = ?'), args.push(partyId));
  if (before) (where.push('t.created_at < ?'), args.push(before));
  return conn
    .prepare(`SELECT COALESCE(SUM(l.amount_paise), 0) AS n FROM ledger_line l JOIN ledger_txn t ON t.id = l.txn_id WHERE ${where.join(' AND ')}`)
    .get(...args).n;
}

/** Dabba credit a subscriber holds = −Σ SUB_CREDIT lines (FIN design 5.6). */
export function creditBalance(subscriberId, conn = db()) {
  return 0 - balance('SUB_CREDIT', subscriberId, {}, conn);
}

export function txnById(id, conn = db()) {
  const t = conn.prepare('SELECT * FROM ledger_txn WHERE id = ?').get(id);
  if (!t) return null;
  return { ...t, lines: conn.prepare('SELECT * FROM ledger_line WHERE txn_id = ? ORDER BY id').all(id) };
}

export function txnByKey(key, conn = db()) {
  const t = conn.prepare('SELECT id FROM ledger_txn WHERE idempotency_key = ?').get(key);
  return t ? txnById(t.id, conn) : null;
}

export function txnsBySource(sourceType, sourceId, conn = db()) {
  return conn
    .prepare('SELECT id FROM ledger_txn WHERE source_type = ? AND source_id = ? ORDER BY id')
    .all(sourceType, sourceId)
    .map((r) => txnById(r.id, conn));
}

// ---------------------------------------------------------------------------
// Postings used by other modules (FIN design 4.2)

/**
 * ADVANCE when a purchase is paid (gross G, credit used C, cash D): CASH +D · SUB_CREDIT +C ·
 * SUB_ADVANCE −G. Source PAYMENT when money came through the gateway, PURCHASE when credit paid it all.
 */
export function postAdvance({ purchase, ownerId, paymentId = null, cashPaise }, conn) {
  const gross = purchase.gross_paise;
  const credit = purchase.credit_applied_paise;
  const cash = cashPaise ?? purchase.due_paise;
  if (cash + credit !== gross) throw new Error(`Purchase ${purchase.id}: cash ${cash} + credit ${credit} ≠ gross ${gross}`);
  return post(
    {
      type: 'ADVANCE',
      sourceType: paymentId ? 'PAYMENT' : 'PURCHASE',
      sourceId: paymentId ?? purchase.id,
      idempotencyKey: `ADVANCE:purchase:${purchase.id}`,
      lines: [
        { account: 'CASH', amountPaise: cash },
        { account: 'SUB_CREDIT', partyId: ownerId, amountPaise: credit },
        { account: 'SUB_ADVANCE', partyId: ownerId, amountPaise: -(cash + credit) },
      ],
    },
    conn,
  );
}

/**
 * REVERSAL (FIN-T-13, FIN-RL-05): a new transaction with every line of the original negated and
 * reversal_of set. A transaction is reversed at most once; a reversal is not itself reversed.
 */
export function reverse(txnId, { reason, createdBy }, conn) {
  return tx.immediate((c) => {
    const orig = txnById(txnId, c);
    if (!orig) throw fail('NOT_FOUND', 'Transaction not found', { txnId });
    if (orig.type === 'REVERSAL') throw fail('INVALID_STATE', 'A reversal cannot be reversed', { txnId });
    return post(
      {
        type: 'REVERSAL',
        sourceType: orig.source_type,
        sourceId: orig.source_id,
        reversalOf: orig.id,
        idempotencyKey: `REVERSAL:txn:${orig.id}`,
        createdBy,
        note: reason,
        lines: orig.lines.map((l) => ({ account: l.account, partyId: l.party_id, amountPaise: -l.amount_paise })),
      },
      c,
    );
  }, conn);
}

export const ledger = { post, balance, creditBalance, txnById, txnByKey, txnsBySource, postAdvance, reverse };
export default ledger;
