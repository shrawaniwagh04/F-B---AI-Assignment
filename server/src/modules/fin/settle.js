// MOD-13 FIN settlement (FIN-T-06, FIN design 4.2, 5.2; FIN-WF-02, FIN-RL-01, -03, D-11, D-14, D-19).
// Each meal with a final status is settled once (settled_at + idempotency key <TYPE>:meal:<id>):
//   billable (chg.billable)  → MEAL_CHARGE  SUB_ADVANCE +M · COOK_PAYABLE −B · REV_COMMISSION −K · BACKUP_DIFF +(B − P)
//   not billable             → NON_BILLABLE_CREDIT  SUB_ADVANCE +M · SUB_CREDIT −M   (fin.nonBillableMode = CREDIT, Q-13)
//   trial meal delivered     → TRIAL_COST  EXP_TRIAL +B · COOK_PAYABLE −B; other trial outcomes post nothing
// P = original cook price, K = commission, M = P + K (frozen on the meal), B = price of the cook who made it.
// The payer's party is the subscription owner (Q-04: one payer). FAILED gets its credit now; the cook's
// unbilled earning follows the incident decision (FIN-T-08, slot 10).

import { db, tx } from '../../core/db.js';
import { nowIso } from '../../core/clock.js';
import * as calendar from '../../core/calendar.js';
import * as settings from '../../core/settings.js';
import { billable } from '../chg/billable.js';
import { ord } from '../ord/service.js';
import { post } from './ledger.js';

export const FINAL = ['DELIVERED', 'CANCELLED_LATE', 'SKIPPED', 'PAUSED', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];
/** Statuses final before the day is over: a cancelled meal never changes again. */
const FINAL_EARLY = ['DELIVERED', 'CANCELLED_LATE', 'FAILED', 'UNFULFILLED', 'CANCELLED_BY_OPS'];

function payerOf(meal, conn) {
  if (!meal.subscription_id) return meal.subscriber_id;
  return conn.prepare('SELECT owner_id FROM subscription WHERE id = ?').get(meal.subscription_id).owner_id;
}

/** Post the settlement for one meal (in the caller's transaction or its own). Returns the txn type or null. */
export function settleMeal(mealId, conn) {
  return tx.immediate((c) => {
    const meal = ord.mealById(mealId, c);
    if (!meal || meal.settled_at || !FINAL.includes(meal.status)) return null;
    const at = nowIso();
    let type = null;
    if (meal.trial_id) {
      if (meal.status === 'DELIVERED') {
        type = 'TRIAL_COST';
        post(
          {
            type,
            sourceType: 'MEAL',
            sourceId: meal.id,
            idempotencyKey: `TRIAL_COST:meal:${meal.id}`,
            lines: [
              { account: 'EXP_TRIAL', amountPaise: meal.current_cook_price_paise },
              { account: 'COOK_PAYABLE', partyId: meal.cook_id, amountPaise: -meal.current_cook_price_paise },
            ],
          },
          c,
        );
      }
    } else if (billable(meal)) {
      type = 'MEAL_CHARGE';
      const B = meal.current_cook_price_paise;
      const P = meal.cook_price_paise;
      post(
        {
          type,
          sourceType: 'MEAL',
          sourceId: meal.id,
          idempotencyKey: `MEAL_CHARGE:meal:${meal.id}`,
          lines: [
            { account: 'SUB_ADVANCE', partyId: payerOf(meal, c), amountPaise: meal.meal_price_paise },
            { account: 'COOK_PAYABLE', partyId: meal.cook_id, amountPaise: -B },
            { account: 'REV_COMMISSION', amountPaise: -meal.commission_paise },
            { account: 'BACKUP_DIFF', amountPaise: B - P },
          ],
        },
        c,
      );
    } else {
      // fin.nonBillableMode has one value, CREDIT (Q-13 default).
      settings.get('fin.nonBillableMode');
      type = 'NON_BILLABLE_CREDIT';
      const payer = payerOf(meal, c);
      post(
        {
          type,
          sourceType: 'MEAL',
          sourceId: meal.id,
          idempotencyKey: `NON_BILLABLE_CREDIT:meal:${meal.id}`,
          lines: [
            { account: 'SUB_ADVANCE', partyId: payer, amountPaise: meal.meal_price_paise },
            { account: 'SUB_CREDIT', partyId: payer, amountPaise: -meal.meal_price_paise },
          ],
        },
        c,
      );
    }
    ord.setSettled(meal.id, at, c);
    return type;
  }, conn);
}

/** Job settleDay: every final, unsettled meal dated on or before `date` (catches up missed days). */
export function settleDay(date = calendar.today()) {
  const rows = db()
    .prepare(`SELECT id FROM meal WHERE settled_at IS NULL AND date <= ? AND status IN (${FINAL.map(() => '?').join(',')}) ORDER BY date, id`)
    .all(date, ...FINAL);
  let n = 0;
  for (const r of rows) if (settleMeal(r.id)) n++;
  return { date, settled: rows.length, posted: n };
}

/**
 * meal.statusChanged listener (FIN design 5.2): a meal that becomes final after its day's settlement
 * time (a rider synced late) is settled at once.
 */
export function onStatusChanged(event) {
  const { mealId, to, date } = event.payload;
  if (!FINAL_EARLY.includes(to)) return;
  const today = calendar.today();
  const pastSettlement = date < today || (date === today && nowIso() >= calendar.at(today, settings.get('fin.dailySettlementTime')).toISOString());
  if (pastSettlement) settleMeal(mealId);
}

export const settleJob = {
  name: 'fin.settleDay',
  schedule: { daily: () => settings.get('fin.dailySettlementTime') },
  run: (ctx) => settleDay(ctx.date),
};
